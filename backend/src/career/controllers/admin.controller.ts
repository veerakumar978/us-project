import { Body, Controller, Get, Inject, Param, Post, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { actorOf, RequirePermission, ZodPipe } from '../../platform/index.js';
import { type Permission, ROLES } from '../../identity/index.js';
import { AdminService } from '../admin/admin.service.js';
import { assertUuid } from '../common/validation.js';

const traceOf = (response: Response) => String(response.locals.traceId);

const employerReviewSchema = z.strictObject({
  newStatus: z.enum([
    'VERIFICATION_PENDING',
    'EMPLOYER_REVIEWED',
    'VERIFIED',
    'REJECTED',
    'SUSPENDED',
    'REPORTED',
  ]),
  domainChecked: z.boolean().optional(),
  detailsReviewed: z.boolean().optional(),
  notes: z.string().trim().min(3).max(1000),
});

const evidenceReviewSchema = z.strictObject({
  newStatus: z.enum(['REVIEWED', 'VERIFIED', 'REJECTED']),
  notes: z.string().trim().min(3).max(1000),
});

const moderateJobSchema = z.strictObject({
  action: z.enum(['CONFIRM_DETAILS', 'FLAG_REPORTED', 'SUSPEND', 'RESTORE']),
  notes: z.string().trim().min(3).max(1000),
});

const resolveReportSchema = z.strictObject({
  status: z.enum(['IN_REVIEW', 'ACTION_TAKEN', 'DISMISSED']),
  resolutionNotes: z.string().trim().min(3).max(2000),
});

const roleChangeSchema = z.strictObject({
  roleCode: z.enum(ROLES),
  action: z.enum(['GRANT', 'REVOKE']),
});

@Controller('career/admin')
export class AdminController {
  constructor(@Inject(AdminService) private readonly admin: AdminService) {}

  @Get('overview')
  @RequirePermission('ADMIN_AUDIT_VIEW' satisfies Permission)
  overview() {
    return this.admin.getOverview();
  }

  @Get('verifications/employers')
  @RequirePermission('ADMIN_VERIFICATION_MANAGE' satisfies Permission)
  listEmployers() {
    return this.admin.listEmployersForVerification();
  }

  @Post('verifications/employers/:id/review')
  @RequirePermission('ADMIN_VERIFICATION_MANAGE' satisfies Permission)
  reviewEmployer(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('id') id: string,
    @Body(new ZodPipe(employerReviewSchema)) body: z.output<typeof employerReviewSchema>,
  ) {
    return this.admin.reviewEmployer(actorOf(req)!.userId, assertUuid(id), body, traceOf(res));
  }

  @Get('verifications/evidence')
  @RequirePermission('ADMIN_VERIFICATION_MANAGE' satisfies Permission)
  listEvidence() {
    return this.admin.listEvidenceForReview();
  }

  @Post('verifications/evidence/:id/review')
  @RequirePermission('ADMIN_VERIFICATION_MANAGE' satisfies Permission)
  reviewEvidence(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('id') id: string,
    @Body(new ZodPipe(evidenceReviewSchema)) body: z.output<typeof evidenceReviewSchema>,
  ) {
    return this.admin.reviewEvidence(actorOf(req)!.userId, assertUuid(id), body, traceOf(res));
  }

  @Get('jobs')
  @RequirePermission('ADMIN_MODERATION_MANAGE' satisfies Permission)
  listJobs() {
    return this.admin.listJobsForModeration();
  }

  @Post('jobs/:id/moderate')
  @RequirePermission('ADMIN_MODERATION_MANAGE' satisfies Permission)
  moderateJob(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('id') id: string,
    @Body(new ZodPipe(moderateJobSchema)) body: z.output<typeof moderateJobSchema>,
  ) {
    return this.admin.moderateJob(actorOf(req)!.userId, assertUuid(id), body, traceOf(res));
  }

  @Get('reports')
  @RequirePermission('ADMIN_MODERATION_MANAGE' satisfies Permission)
  listReports() {
    return this.admin.listReports();
  }

  @Post('reports/:id/resolve')
  @RequirePermission('ADMIN_MODERATION_MANAGE' satisfies Permission)
  resolveReport(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('id') id: string,
    @Body(new ZodPipe(resolveReportSchema)) body: z.output<typeof resolveReportSchema>,
  ) {
    return this.admin.resolveReport(actorOf(req)!.userId, assertUuid(id), body, traceOf(res));
  }

  @Get('users')
  @RequirePermission('ADMIN_ROLE_MANAGE' satisfies Permission)
  listUsers() {
    return this.admin.listUsersWithRoles();
  }

  @Post('users/:id/roles')
  @RequirePermission('ADMIN_ROLE_MANAGE' satisfies Permission)
  changeRole(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('id') id: string,
    @Body(new ZodPipe(roleChangeSchema)) body: z.output<typeof roleChangeSchema>,
  ) {
    return this.admin.changeUserRole(actorOf(req)!.userId, assertUuid(id), body, traceOf(res));
  }

  @Get('audit-logs')
  @RequirePermission('ADMIN_AUDIT_VIEW' satisfies Permission)
  auditLogs() {
    return this.admin.listAuditLogs();
  }
}
