import { Controller, Get, Inject, Param } from '@nestjs/common';
import { z } from 'zod';
import { AppError, RequirePermission } from '../../platform/index.js';
import type { Permission } from '../access/roles.js';
import { ProfileService } from './profile.service.js';

@Controller('users')
export class UsersController {
  constructor(@Inject(ProfileService) private readonly profiles: ProfileService) {}

  @Get(':id')
  @RequirePermission('PROFILE_VIEW' satisfies Permission)
  person(@Param('id') id: string) {
    // The same answer for a malformed, unknown, unverified or suspended person.
    if (!z.guid().safeParse(id).success) throw AppError.notFound();
    return this.profiles.ofPerson(id);
  }
}
