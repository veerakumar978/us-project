import { Body, Controller, Delete, Get, Inject, Param, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { z } from 'zod';
import {
  actorOf,
  AppError,
  DATABASE,
  type Database,
  RequirePermission,
  ZodPipe,
} from '../../platform/index.js';

const httpsUrl = z
  .string()
  .trim()
  .max(500)
  .refine((value) => {
    try {
      return new URL(value).protocol === 'https:';
    } catch {
      return false;
    }
  }, 'Use a valid https:// web address.');

const experienceSchema = z.strictObject({
  title: z.string().trim().min(1).max(100),
  organization: z.string().trim().min(1).max(120),
  periodLabel: z.string().trim().min(1).max(60),
  summary: z.string().trim().max(600).optional(),
});

const educationSchema = z.strictObject({
  institution: z.string().trim().min(1).max(120),
  credential: z.string().trim().min(1).max(120),
  periodLabel: z.string().trim().min(1).max(60),
});

const linkSchema = z.strictObject({
  label: z.string().trim().min(1).max(60),
  url: httpsUrl,
});

const uuidSchema = z.uuid();

/** Optional career profile records approved in UC-Q02 (no file uploads). */
@Controller('identity/career')
export class CareerController {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  @Get('users/:id')
  @RequirePermission('PROFILE_VIEW')
  async ofUser(@Param('id', new ZodPipe(uuidSchema)) userId: string) {
    const [experience, education, links] = await Promise.all([
      this.database
        .selectFrom('identity.user_experience')
        .select(['id', 'title', 'organization', 'period_label as periodLabel', 'summary'])
        .where('user_id', '=', userId)
        .orderBy('created_at', 'desc')
        .execute(),
      this.database
        .selectFrom('identity.user_education')
        .select(['id', 'institution', 'credential', 'period_label as periodLabel'])
        .where('user_id', '=', userId)
        .orderBy('created_at', 'desc')
        .execute(),
      this.database
        .selectFrom('identity.user_portfolio_link')
        .select(['id', 'label', 'url'])
        .where('user_id', '=', userId)
        .orderBy('created_at', 'desc')
        .execute(),
    ]);
    return { experience, education, links };
  }

  @Post('experience')
  @RequirePermission('PROFILE_EDIT_OWN')
  async addExperience(
    @Req() request: Request,
    @Body(new ZodPipe(experienceSchema)) body: z.infer<typeof experienceSchema>,
  ) {
    return this.database
      .insertInto('identity.user_experience')
      .values({
        user_id: actorOf(request)!.userId,
        title: body.title,
        organization: body.organization,
        period_label: body.periodLabel,
        summary: body.summary || null,
      })
      .returning(['id', 'title', 'organization', 'period_label as periodLabel', 'summary'])
      .executeTakeFirstOrThrow();
  }

  @Delete('experience/:id')
  @RequirePermission('PROFILE_EDIT_OWN')
  async deleteExperience(
    @Req() request: Request,
    @Param('id', new ZodPipe(uuidSchema)) id: string,
  ) {
    const row = await this.database
      .deleteFrom('identity.user_experience')
      .where('id', '=', id)
      .where('user_id', '=', actorOf(request)!.userId)
      .returning('id')
      .executeTakeFirst();
    if (!row) throw AppError.notFound();
    return { deleted: true };
  }

  @Post('education')
  @RequirePermission('PROFILE_EDIT_OWN')
  async addEducation(
    @Req() request: Request,
    @Body(new ZodPipe(educationSchema)) body: z.infer<typeof educationSchema>,
  ) {
    return this.database
      .insertInto('identity.user_education')
      .values({
        user_id: actorOf(request)!.userId,
        institution: body.institution,
        credential: body.credential,
        period_label: body.periodLabel,
      })
      .returning(['id', 'institution', 'credential', 'period_label as periodLabel'])
      .executeTakeFirstOrThrow();
  }

  @Delete('education/:id')
  @RequirePermission('PROFILE_EDIT_OWN')
  async deleteEducation(@Req() request: Request, @Param('id', new ZodPipe(uuidSchema)) id: string) {
    const row = await this.database
      .deleteFrom('identity.user_education')
      .where('id', '=', id)
      .where('user_id', '=', actorOf(request)!.userId)
      .returning('id')
      .executeTakeFirst();
    if (!row) throw AppError.notFound();
    return { deleted: true };
  }

  @Post('links')
  @RequirePermission('PROFILE_EDIT_OWN')
  async addLink(
    @Req() request: Request,
    @Body(new ZodPipe(linkSchema)) body: z.infer<typeof linkSchema>,
  ) {
    return this.database
      .insertInto('identity.user_portfolio_link')
      .values({
        user_id: actorOf(request)!.userId,
        label: body.label,
        url: body.url,
      })
      .returning(['id', 'label', 'url'])
      .executeTakeFirstOrThrow();
  }

  @Delete('links/:id')
  @RequirePermission('PROFILE_EDIT_OWN')
  async deleteLink(@Req() request: Request, @Param('id', new ZodPipe(uuidSchema)) id: string) {
    const row = await this.database
      .deleteFrom('identity.user_portfolio_link')
      .where('id', '=', id)
      .where('user_id', '=', actorOf(request)!.userId)
      .returning('id')
      .executeTakeFirst();
    if (!row) throw AppError.notFound();
    return { deleted: true };
  }
}
