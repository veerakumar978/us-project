import { Controller, Get, Header, Inject, Logger, Res } from '@nestjs/common';
import type { Response } from 'express';
import { sql } from 'kysely';
import { DATABASE, type Database } from '../database/database.js';
import { Public } from '../security/access.js';

/** Public check that the API and database respond. It reveals no versions or addresses. */
@Controller('health')
export class HealthController {
  private readonly log = new Logger('Health');

  constructor(@Inject(DATABASE) private readonly database: Database) {}

  @Get()
  @Public()
  @Header('Cache-Control', 'no-store')
  async health(@Res({ passthrough: true }) response: Response) {
    const up = await this.databaseResponds();
    response.status(up ? 200 : 503);
    return { status: up ? 'UP' : 'DEGRADED', database: up ? 'UP' : 'DOWN' };
  }

  private async databaseResponds(): Promise<boolean> {
    try {
      await sql`select 1`.execute(this.database);
      return true;
    } catch (error) {
      this.log.warn(`Database check failed: ${error instanceof Error ? error.name : 'unknown'}`);
      return false;
    }
  }
}
