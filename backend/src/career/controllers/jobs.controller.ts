import { Body, Controller, Get, Inject, Param, Post, Query, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { actorOf, RequirePermission, ZodPipe } from '../../platform/index.js';
import type { Permission } from '../../identity/index.js';
import { AdminService } from '../admin/admin.service.js';
import { ApplicationsService } from '../applications/applications.service.js';
import { assertUuid, optionalText } from '../common/validation.js';
import { PlatformIntegrationsService } from '../integrations/adapters.js';
import { JobsService } from '../jobs/jobs.service.js';
import { MatchingService } from '../matching/matching.service.js';

const traceOf = (response: Response) => String(response.locals.traceId);

const applySchema = z.strictObject({
  coverNote: optionalText(3000).optional(),
  skillEvidenceIds: z.array(z.guid()).max(30).optional(),
  projectEvidenceIds: z.array(z.guid()).max(20).optional(),
});

const reportSchema = z.strictObject({
  targetType: z.enum(['JOB', 'EMPLOYER', 'RECRUITER', 'CANDIDATE_EVIDENCE', 'OTHER']),
  targetId: z.guid(),
  reasonCode: z.enum([
    'MISLEADING_INFO',
    'SCAM_SUSPECTED',
    'DUPLICATE_SPAM',
    'HARASSMENT_ABUSE',
    'INAPPROPRIATE_CONTENT',
    'UNVERIFIED_CLAIM',
    'OTHER',
  ]),
  description: z.string().trim().min(10).max(2000),
});

@Controller('career')
export class JobsController {
  constructor(
    @Inject(JobsService) private readonly jobs: JobsService,
    @Inject(MatchingService) private readonly matching: MatchingService,
    @Inject(ApplicationsService) private readonly apps: ApplicationsService,
    @Inject(AdminService) private readonly admin: AdminService,
    @Inject(PlatformIntegrationsService) private readonly integrations: PlatformIntegrationsService,
  ) {}

  @Get('categories')
  @RequirePermission('CAREER_JOB_DISCOVER' satisfies Permission)
  categories() {
    return this.jobs.listCategories();
  }

  @Get('integrations')
  @RequirePermission('CAREER_JOB_DISCOVER' satisfies Permission)
  integrationStatuses() {
    return { items: this.integrations.getStatuses() };
  }

  @Get('jobs')
  @RequirePermission('CAREER_JOB_DISCOVER' satisfies Permission)
  search(@Req() req: Request, @Query() query: Record<string, unknown>) {
    return this.jobs.searchPublicJobs(query, actorOf(req)!.userId);
  }

  @Get('jobs/:id')
  @RequirePermission('CAREER_JOB_DISCOVER' satisfies Permission)
  detail(@Req() req: Request, @Param('id') id: string) {
    return this.jobs.getPublicJobDetail(assertUuid(id), actorOf(req)!.userId);
  }

  @Get('jobs/:id/match')
  @RequirePermission('CAREER_JOB_DISCOVER' satisfies Permission)
  match(@Req() req: Request, @Param('id') id: string) {
    return this.matching.evaluateAndPersist(assertUuid(id), actorOf(req)!.userId);
  }

  @Post('jobs/:id/applications')
  @RequirePermission('CAREER_APPLY_OWN' satisfies Permission)
  apply(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('id') id: string,
    @Body(new ZodPipe(applySchema)) body: z.output<typeof applySchema>,
  ) {
    return this.apps.submitApplication(actorOf(req)!.userId, assertUuid(id), body, traceOf(res));
  }

  @Post('reports')
  @RequirePermission('CAREER_REPORT_SUBMIT' satisfies Permission)
  report(
    @Req() req: Request,
    @Body(new ZodPipe(reportSchema)) body: z.output<typeof reportSchema>,
  ) {
    return this.admin.submitReport(actorOf(req)!.userId, body);
  }
}
