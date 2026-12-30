import { Controller, Get, Inject } from '@nestjs/common';
import { DATABASE, type Database, RequirePermission } from '../../platform/index.js';
import type { Permission } from '../access/roles.js';
import { STATES } from './states.js';

/** Fixed lists to choose from. */
@Controller('reference')
@RequirePermission('PROFILE_VIEW' satisfies Permission)
export class ReferenceController {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  @Get('skills')
  async skills() {
    const items = await this.database
      .selectFrom('identity.skill')
      .select(['id', 'name'])
      .orderBy('name')
      .execute();
    return { items };
  }

  @Get('interests')
  async interests() {
    const items = await this.database
      .selectFrom('identity.interest')
      .select(['id', 'name'])
      .orderBy('name')
      .execute();
    return { items };
  }

  @Get('states')
  states() {
    return { items: Object.entries(STATES).map(([code, name]) => ({ code, name })) };
  }
}
