import { Inject, Injectable } from '@nestjs/common';
import {
  APP_CONFIG,
  type AppConfig,
  AppError,
  DATABASE,
  type Database,
  recordAudit,
} from '../../platform/index.js';
import { isUsable } from '../access/usable-account.js';
import type { ProfileChange } from './requests.js';

/** One profile per person, read by every module. */
@Injectable()
export class ProfileService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async own(userId: string) {
    const profile = await this.read(userId);
    if (!profile) throw AppError.notFound();
    return { ...profile.visible, version: profile.version };
  }

  /** What other people see. Contains no email, account status or version. */
  async ofPerson(userId: string) {
    const profile = await this.read(userId);
    if (
      !profile ||
      profile.account.status !== 'ACTIVE' ||
      !isUsable(this.config, profile.account)
    ) {
      throw AppError.notFound();
    }
    return { id: userId, ...profile.visible };
  }

  async change(userId: string, change: ProfileChange, traceId: string) {
    const { version, displayName, skillIds, interestIds, ...rest } = change;
    await this.database.transaction().execute(async (transaction) => {
      // The version check and the change are one statement, so two saves cannot both succeed.
      const saved = await transaction
        .updateTable('identity.user_profile')
        .set((eb) => ({
          ...rest,
          ...(displayName === undefined ? {} : { display_name: displayName }),
          version: eb('version', '+', 1),
          updated_at: new Date(),
        }))
        .where('user_id', '=', userId)
        .where('version', '=', version)
        .returning('version')
        .executeTakeFirst();
      if (!saved) {
        throw new AppError(
          409,
          'VERSION_CONFLICT',
          'Your profile was changed somewhere else. Load the latest version and try again.',
        );
      }
      if (skillIds) await this.replaceSkills(transaction, userId, skillIds);
      if (interestIds) await this.replaceInterests(transaction, userId, interestIds);
      await recordAudit(transaction, { action: 'PROFILE_CHANGED', actorId: userId, traceId });
    });
    return this.own(userId);
  }

  private async read(userId: string) {
    const row = await this.database
      .selectFrom('identity.user_profile as p')
      .innerJoin('identity.users as u', 'u.id', 'p.user_id')
      .select([
        'p.display_name',
        'p.headline',
        'p.summary',
        'p.city',
        'p.state',
        'p.version',
        'u.status',
        'u.is_demo',
        'u.verification_method',
      ])
      .where('p.user_id', '=', userId)
      .executeTakeFirst();
    if (!row) return null;
    const [skills, interests, roles] = await Promise.all([
      this.database
        .selectFrom('identity.user_skill as us')
        .innerJoin('identity.skill as s', 's.id', 'us.skill_id')
        .select(['s.id', 's.name'])
        .where('us.user_id', '=', userId)
        .orderBy('s.name')
        .execute(),
      this.database
        .selectFrom('identity.user_interest as ui')
        .innerJoin('identity.interest as i', 'i.id', 'ui.interest_id')
        .select(['i.id', 'i.name'])
        .where('ui.user_id', '=', userId)
        .orderBy('i.name')
        .execute(),
      this.database
        .selectFrom('identity.user_role as ur')
        .innerJoin('identity.role as r', 'r.code', 'ur.role_code')
        .select(['r.code', 'r.name'])
        .where('ur.user_id', '=', userId)
        .orderBy('r.name')
        .execute(),
    ]);
    const { display_name, headline, summary, city, state, version, ...account } = row;
    const visible = {
      displayName: display_name,
      headline,
      summary,
      city,
      state,
      skills,
      interests,
      roles,
      demoAccount: account.is_demo,
    };
    return { visible, version, account };
  }

  private async replaceSkills(transaction: Database, user_id: string, ids: number[]) {
    await transaction.deleteFrom('identity.user_skill').where('user_id', '=', user_id).execute();
    if (ids.length === 0) return;
    const added = await transaction
      .insertInto('identity.user_skill')
      .columns(['user_id', 'skill_id'])
      .expression((eb) =>
        eb
          .selectFrom('identity.skill')
          .select((e) => [e.val(user_id).$castTo<string>().as('user_id'), 'id as skill_id'])
          .where('id', 'in', ids),
      )
      .returning('skill_id')
      .execute();
    if (added.length !== ids.length) throw notInList('skillIds');
  }

  private async replaceInterests(transaction: Database, user_id: string, ids: number[]) {
    await transaction.deleteFrom('identity.user_interest').where('user_id', '=', user_id).execute();
    if (ids.length === 0) return;
    const added = await transaction
      .insertInto('identity.user_interest')
      .columns(['user_id', 'interest_id'])
      .expression((eb) =>
        eb
          .selectFrom('identity.interest')
          .select((e) => [e.val(user_id).$castTo<string>().as('user_id'), 'id as interest_id'])
          .where('id', 'in', ids),
      )
      .returning('interest_id')
      .execute();
    if (added.length !== ids.length) throw notInList('interestIds');
  }
}

const notInList = (field: string) =>
  AppError.invalid([{ field, message: 'Choose items from the list only.' }]);
