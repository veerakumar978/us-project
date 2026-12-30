import { Inject, Injectable } from '@nestjs/common';
import { sql } from 'kysely';
import { APP_CONFIG, type AppConfig } from '../config/config.js';
import { DATABASE, type Database } from '../database/database.js';
import { AppError } from '../errors/app-error.js';
import { keyedHash } from '../security/keyed-hash.js';

export interface Limit {
  /** What is counted, for example ['sign-in-email', email]. Stored only as a keyed hash. */
  key: [purpose: string, ...parts: string[]];
  most: number;
  minutes: number;
}

/** Counts attempts in the database, so that limits survive a restart and cover every server. */
@Injectable()
export class AttemptLimiter {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /**
   * Records the attempt first and counts second. Many requests sent at the same moment therefore
   * see each other and cannot pass the limit together. Returns a function that forgets the attempt.
   */
  async take(limits: Limit[]): Promise<() => Promise<void>> {
    const keys = limits.map(({ key }) => keyedHash(this.config.APP_SECRET, ...key));
    const rows = await this.database
      .insertInto('platform.rate_limit_attempt')
      .values(keys.map((key_hash) => ({ key_hash })))
      .returning('id')
      .execute();
    const forget = async () => {
      const ids = rows.map(({ id }) => id);
      await this.database
        .deleteFrom('platform.rate_limit_attempt')
        .where('id', 'in', ids)
        .execute();
    };

    for (const [index, { most, minutes }] of limits.entries()) {
      const { count } = await this.database
        .selectFrom('platform.rate_limit_attempt')
        .select((eb) => eb.fn.countAll<string>().as('count'))
        .where('key_hash', '=', keys[index]!)
        .where('occurred_at', '>', sql<Date>`now() - make_interval(mins => ${minutes})`)
        .executeTakeFirstOrThrow();
      if (Number(count) > most) {
        await forget(); // a refused attempt must not lengthen the wait
        throw new AppError(
          429,
          'TOO_MANY_ATTEMPTS',
          'Too many attempts. Wait and try again later.',
        );
      }
    }
    await this.removeOld();
    return forget;
  }

  private async removeOld() {
    if (Math.random() > 0.02) return;
    await this.database
      .deleteFrom('platform.rate_limit_attempt')
      .where('occurred_at', '<', sql<Date>`now() - interval '1 day'`)
      .execute();
  }
}
