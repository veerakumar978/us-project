import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { actorOf, RequirePermission, ZodPipe } from '../../platform/index.js';
import type { Permission } from '../../identity/index.js';
import {
  assertUuid,
  isoDateTime,
  optionalSafeUrl,
  optionalText,
  stateCode,
} from '../common/validation.js';
import { EmployersService } from '../employers/employers.service.js';
import { JobsService } from '../jobs/jobs.service.js';
import { PipelineService } from '../pipeline/pipeline.service.js';
import { RecruitmentOpsService } from '../recruitment-ops/recruitment-ops.service.js';
import { ReverseHiringService } from '../reverse-hiring/reverse-hiring.service.js';

const traceOf = (response: Response) => String(response.locals.traceId);

const employerSchema = z.strictObject({
  name: z.string().trim().min(2).max(120),
  description: optionalText(3000).optional(),
  websiteUrl: optionalSafeUrl.optional(),
  logoUrl: optionalSafeUrl.optional(),
  industry: optionalText(80).optional(),
  companySize: z.enum(['1_10', '11_50', '51_200', '201_1000', '1001_PLUS']).nullable().optional(),
  city: optionalText(80).optional(),
  state: stateCode.optional(),
  country: z.string().trim().min(2).max(60).optional(),
});

const memberSchema = z.strictObject({
  email: z.email().trim().toLowerCase(),
  orgRole: z.enum(['ADMIN', 'RECRUITER', 'HIRING_MANAGER', 'INTERVIEWER']),
  title: optionalText(80).optional(),
});

const jobSchema = z.strictObject({
  categoryId: z.int().positive().nullable().optional(),
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().min(20).max(8000),
  responsibilities: optionalText(5000).optional(),
  qualifications: optionalText(4000).optional(),
  opportunityType: z
    .enum([
      'FULL_TIME',
      'PART_TIME',
      'INTERNSHIP',
      'APPRENTICESHIP',
      'CONTRACT',
      'FREELANCE_LINK',
      'MENTORSHIP',
      'COLLABORATION',
    ])
    .optional(),
  employmentType: z
    .enum(['FULL_TIME', 'PART_TIME', 'INTERNSHIP', 'APPRENTICESHIP', 'CONTRACT'])
    .optional(),
  workArrangement: z.enum(['REMOTE', 'HYBRID', 'ONSITE']).optional(),
  experienceLevel: z.enum(['ENTRY', 'MID', 'SENIOR', 'LEAD', 'EXECUTIVE']).optional(),
  minYearsExp: z.int().min(0).max(50).nullable().optional(),
  maxYearsExp: z.int().min(0).max(50).nullable().optional(),
  salaryMin: z.int().min(0).nullable().optional(),
  salaryMax: z.int().min(0).nullable().optional(),
  salaryCurrency: z.string().trim().length(3).optional(),
  salaryPeriod: z.enum(['YEAR', 'HOUR', 'MONTH', 'PROJECT']).optional(),
  salaryDisclosed: z.boolean().optional(),
  locationCity: optionalText(80).optional(),
  locationState: stateCode.optional(),
  locationCountry: z.string().trim().min(2).max(60).optional(),
  openings: z.int().min(1).max(500).optional(),
  applicationDeadline: isoDateTime.nullable().optional(),
  applicationInstructions: optionalText(2000).optional(),
  externalDestinationUrl: optionalSafeUrl.optional(),
  requiredSkillIds: z.array(z.int().positive()).max(30).optional(),
  preferredSkillIds: z.array(z.int().positive()).max(30).optional(),
  requirements: z
    .array(
      z.strictObject({
        label: z.string().trim().min(2).max(180),
        requirementType: z.enum(['REQUIRED', 'PREFERRED']),
        skillId: z.int().positive().nullable().optional(),
      }),
    )
    .max(20)
    .optional(),
  publishNow: z.boolean().optional(),
});

const jobTransitionSchema = z.strictObject({
  status: z.enum(['DRAFT', 'PUBLISHED', 'CLOSED', 'ARCHIVED']),
  reason: optionalText(500).optional(),
});

const stageSchema = z.strictObject({
  status: z.enum([
    'SUBMITTED',
    'UNDER_REVIEW',
    'SHORTLISTED',
    'ASSESSMENT',
    'INTERVIEW',
    'SELECTED',
    'REJECTED',
  ]),
  reason: optionalText(500).optional(),
});

const noteSchema = z.strictObject({ body: z.string().trim().min(1).max(2000) });
const compareSchema = z.strictObject({ applicationIds: z.array(z.guid()).min(2).max(4) });
const inviteSchema = z.strictObject({
  candidateId: z.guid(),
  jobId: z.guid().nullable().optional(),
  message: z.string().trim().min(10).max(2000),
});

const assessmentSchema = z.strictObject({
  jobId: z.guid().nullable().optional(),
  title: z.string().trim().min(3).max(140),
  instructions: z.string().trim().min(10).max(4000),
  submissionType: z.enum(['TEXT', 'LINK', 'TEXT_OR_LINK']).optional(),
  estimatedMinutes: z.int().min(5).max(600).nullable().optional(),
  accessibilityNotes: optionalText(1000).optional(),
});

const assignAssessmentSchema = z.strictObject({
  applicationId: z.guid(),
  deadlineAt: isoDateTime,
});

const reviewSubmissionSchema = z.strictObject({
  outcomeLabel: z.enum(['STRONG_FIT', 'MEETS_EXPECTATIONS', 'NEEDS_DISCUSSION', 'INSUFFICIENT']),
  feedbackText: z.string().trim().min(3).max(2000),
  internalNotes: optionalText(2000).optional(),
});

const interviewSchema = z.strictObject({
  applicationId: z.guid(),
  title: z.string().trim().min(3).max(140),
  interviewMode: z.enum(['VIDEO', 'PHONE', 'IN_PERSON', 'PANEL']),
  startsAt: isoDateTime,
  endsAt: isoDateTime,
  timezone: z.string().trim().min(2).max(64),
  locationOrLink: optionalText(400).optional(),
  instructions: optionalText(2000).optional(),
  interviewerId: z.guid().nullable().optional(),
});

const updateInterviewSchema = z.strictObject({
  startsAt: isoDateTime.optional(),
  endsAt: isoDateTime.optional(),
  timezone: z.string().trim().min(2).max(64).optional(),
  locationOrLink: optionalText(400).optional(),
  instructions: optionalText(2000).optional(),
  status: z.enum(['SCHEDULED', 'RESCHEDULED', 'COMPLETED', 'CANCELLED', 'NO_SHOW']).optional(),
  cancellationReason: optionalText(500).optional(),
});

const feedbackSchema = z.strictObject({
  recommendation: z.enum(['ADVANCE', 'HOLD', 'DO_NOT_ADVANCE']),
  strengths: optionalText(1500).optional(),
  concerns: optionalText(1500).optional(),
  notes: optionalText(2000).optional(),
});

const poolSchema = z.strictObject({
  name: z.string().trim().min(2).max(100),
  description: optionalText(600).optional(),
});

const poolCandidateSchema = z.strictObject({
  candidateId: z.guid(),
  tags: z.array(z.string().trim().min(1).max(40)).max(10).optional(),
  availabilityNote: optionalText(200).optional(),
});

@Controller('career/employers')
export class EmployerController {
  constructor(
    @Inject(EmployersService) private readonly employers: EmployersService,
    @Inject(JobsService) private readonly jobs: JobsService,
    @Inject(PipelineService) private readonly pipeline: PipelineService,
    @Inject(ReverseHiringService) private readonly reverseHiring: ReverseHiringService,
    @Inject(RecruitmentOpsService) private readonly ops: RecruitmentOpsService,
  ) {}

  @Get()
  @RequirePermission('CAREER_EMPLOYER_ACCESS' satisfies Permission)
  listMine(@Req() req: Request) {
    return this.employers.listMine(actorOf(req)!.userId);
  }

  @Post()
  @RequirePermission('CAREER_EMPLOYER_TEAM_MANAGE' satisfies Permission)
  create(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body(new ZodPipe(employerSchema)) body: z.output<typeof employerSchema>,
  ) {
    return this.employers.create(actorOf(req)!.userId, body, traceOf(res));
  }

  @Get(':employerId')
  @RequirePermission('CAREER_EMPLOYER_ACCESS' satisfies Permission)
  get(@Req() req: Request, @Param('employerId') employerId: string) {
    return this.employers.getForMember(assertUuid(employerId), actorOf(req)!.userId);
  }

  @Patch(':employerId')
  @RequirePermission('CAREER_EMPLOYER_TEAM_MANAGE' satisfies Permission)
  update(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('employerId') employerId: string,
    @Body(new ZodPipe(employerSchema.partial())) body: Partial<z.output<typeof employerSchema>>,
  ) {
    return this.employers.update(assertUuid(employerId), actorOf(req)!.userId, body, traceOf(res));
  }

  @Get(':employerId/dashboard')
  @RequirePermission('CAREER_EMPLOYER_ACCESS' satisfies Permission)
  dashboard(@Req() req: Request, @Param('employerId') employerId: string) {
    return this.employers.getDashboard(assertUuid(employerId), actorOf(req)!.userId);
  }

  @Get(':employerId/members')
  @RequirePermission('CAREER_EMPLOYER_ACCESS' satisfies Permission)
  listMembers(@Req() req: Request, @Param('employerId') employerId: string) {
    return this.employers.listMembers(assertUuid(employerId), actorOf(req)!.userId);
  }

  @Post(':employerId/members')
  @RequirePermission('CAREER_EMPLOYER_TEAM_MANAGE' satisfies Permission)
  addMember(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('employerId') employerId: string,
    @Body(new ZodPipe(memberSchema)) body: z.output<typeof memberSchema>,
  ) {
    return this.employers.addMember(
      assertUuid(employerId),
      actorOf(req)!.userId,
      body,
      traceOf(res),
    );
  }

  @Delete(':employerId/members/:memberId')
  @RequirePermission('CAREER_EMPLOYER_TEAM_MANAGE' satisfies Permission)
  removeMember(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('employerId') employerId: string,
    @Param('memberId') memberId: string,
  ) {
    return this.employers.removeMember(
      assertUuid(employerId),
      actorOf(req)!.userId,
      assertUuid(memberId),
      traceOf(res),
    );
  }

  // --- Jobs ---
  @Get(':employerId/jobs')
  @RequirePermission('CAREER_JOB_MANAGE' satisfies Permission)
  listJobs(
    @Req() req: Request,
    @Param('employerId') employerId: string,
    @Query('status') status?: string,
  ) {
    return this.jobs.listEmployerJobs(assertUuid(employerId), actorOf(req)!.userId, status);
  }

  @Post(':employerId/jobs')
  @RequirePermission('CAREER_JOB_MANAGE' satisfies Permission)
  createJob(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('employerId') employerId: string,
    @Body(new ZodPipe(jobSchema)) body: z.output<typeof jobSchema>,
  ) {
    return this.jobs.createJob(assertUuid(employerId), actorOf(req)!.userId, body, traceOf(res));
  }

  @Get(':employerId/jobs/:jobId')
  @RequirePermission('CAREER_JOB_MANAGE' satisfies Permission)
  getJob(
    @Req() req: Request,
    @Param('employerId') employerId: string,
    @Param('jobId') jobId: string,
  ) {
    return this.jobs.getEmployerJob(
      assertUuid(employerId),
      actorOf(req)!.userId,
      assertUuid(jobId),
    );
  }

  @Patch(':employerId/jobs/:jobId')
  @RequirePermission('CAREER_JOB_MANAGE' satisfies Permission)
  updateJob(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('employerId') employerId: string,
    @Param('jobId') jobId: string,
    @Body(new ZodPipe(jobSchema.omit({ publishNow: true }).partial()))
    body: Partial<z.output<typeof jobSchema>>,
  ) {
    return this.jobs.updateJob(
      assertUuid(employerId),
      actorOf(req)!.userId,
      assertUuid(jobId),
      body,
      traceOf(res),
    );
  }

  @Post(':employerId/jobs/:jobId/transition')
  @RequirePermission('CAREER_JOB_MANAGE' satisfies Permission)
  transitionJob(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('employerId') employerId: string,
    @Param('jobId') jobId: string,
    @Body(new ZodPipe(jobTransitionSchema)) body: z.output<typeof jobTransitionSchema>,
  ) {
    return this.jobs.transitionJobStatus(
      assertUuid(employerId),
      actorOf(req)!.userId,
      assertUuid(jobId),
      body.status,
      body.reason ?? null,
      traceOf(res),
    );
  }

  // --- Pipeline & Comparison ---
  @Get(':employerId/applications')
  @RequirePermission('CAREER_PIPELINE_MANAGE' satisfies Permission)
  listApps(
    @Req() req: Request,
    @Param('employerId') employerId: string,
    @Query('jobId') jobId?: string,
    @Query('status') status?: string,
    @Query('q') q?: string,
  ) {
    return this.pipeline.listApplications(assertUuid(employerId), actorOf(req)!.userId, {
      jobId: jobId ? assertUuid(jobId) : undefined,
      status,
      q,
    });
  }

  @Get(':employerId/applications/:appId')
  @RequirePermission('CAREER_PIPELINE_MANAGE' satisfies Permission)
  getApp(
    @Req() req: Request,
    @Param('employerId') employerId: string,
    @Param('appId') appId: string,
  ) {
    return this.pipeline.getApplicationDetail(
      assertUuid(employerId),
      actorOf(req)!.userId,
      assertUuid(appId),
    );
  }

  @Post(':employerId/applications/:appId/stage')
  @RequirePermission('CAREER_PIPELINE_MANAGE' satisfies Permission)
  changeStage(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('employerId') employerId: string,
    @Param('appId') appId: string,
    @Body(new ZodPipe(stageSchema)) body: z.output<typeof stageSchema>,
  ) {
    return this.pipeline.changeStage(
      assertUuid(employerId),
      actorOf(req)!.userId,
      assertUuid(appId),
      body.status,
      body.reason ?? null,
      traceOf(res),
    );
  }

  @Post(':employerId/applications/:appId/notes')
  @RequirePermission('CAREER_PIPELINE_MANAGE' satisfies Permission)
  addNote(
    @Req() req: Request,
    @Param('employerId') employerId: string,
    @Param('appId') appId: string,
    @Body(new ZodPipe(noteSchema)) body: z.output<typeof noteSchema>,
  ) {
    return this.pipeline.addInternalNote(
      assertUuid(employerId),
      actorOf(req)!.userId,
      assertUuid(appId),
      body.body,
    );
  }

  @Post(':employerId/candidates/compare')
  @RequirePermission('CAREER_PIPELINE_MANAGE' satisfies Permission)
  compare(
    @Req() req: Request,
    @Param('employerId') employerId: string,
    @Body(new ZodPipe(compareSchema)) body: z.output<typeof compareSchema>,
  ) {
    return this.pipeline.compareApplications(
      assertUuid(employerId),
      actorOf(req)!.userId,
      body.applicationIds,
    );
  }

  // --- Talent Discovery & Invitations ---
  @Get(':employerId/talent-discovery')
  @RequirePermission('CAREER_TALENT_DISCOVER' satisfies Permission)
  discover(
    @Req() req: Request,
    @Param('employerId') employerId: string,
    @Query() query: Record<string, unknown>,
  ) {
    return this.reverseHiring.searchDiscoverableCandidates(
      assertUuid(employerId),
      actorOf(req)!.userId,
      query,
    );
  }

  @Get(':employerId/talent-discovery/:candidateId')
  @RequirePermission('CAREER_TALENT_DISCOVER' satisfies Permission)
  discoverDetail(
    @Req() req: Request,
    @Param('employerId') employerId: string,
    @Param('candidateId') candidateId: string,
  ) {
    return this.reverseHiring.getDiscoverableCandidateDetail(
      assertUuid(employerId),
      actorOf(req)!.userId,
      assertUuid(candidateId),
    );
  }

  @Get(':employerId/invitations')
  @RequirePermission('CAREER_TALENT_DISCOVER' satisfies Permission)
  listInvites(@Req() req: Request, @Param('employerId') employerId: string) {
    return this.reverseHiring.listEmployerInvitations(assertUuid(employerId), actorOf(req)!.userId);
  }

  @Post(':employerId/invitations')
  @RequirePermission('CAREER_TALENT_DISCOVER' satisfies Permission)
  sendInvite(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('employerId') employerId: string,
    @Body(new ZodPipe(inviteSchema)) body: z.output<typeof inviteSchema>,
  ) {
    return this.reverseHiring.sendInvitation(
      assertUuid(employerId),
      actorOf(req)!.userId,
      body,
      traceOf(res),
    );
  }

  // --- Assessments ---
  @Get(':employerId/assessments')
  @RequirePermission('CAREER_ASSESSMENT_MANAGE' satisfies Permission)
  listAssessments(@Req() req: Request, @Param('employerId') employerId: string) {
    return this.ops.listAssessments(assertUuid(employerId), actorOf(req)!.userId);
  }

  @Post(':employerId/assessments')
  @RequirePermission('CAREER_ASSESSMENT_MANAGE' satisfies Permission)
  createAssessment(
    @Req() req: Request,
    @Param('employerId') employerId: string,
    @Body(new ZodPipe(assessmentSchema)) body: z.output<typeof assessmentSchema>,
  ) {
    return this.ops.createAssessment(assertUuid(employerId), actorOf(req)!.userId, body);
  }

  @Post(':employerId/assessments/:assessmentId/assign')
  @RequirePermission('CAREER_ASSESSMENT_MANAGE' satisfies Permission)
  assignAssessment(
    @Req() req: Request,
    @Param('employerId') employerId: string,
    @Param('assessmentId') assessmentId: string,
    @Body(new ZodPipe(assignAssessmentSchema)) body: z.output<typeof assignAssessmentSchema>,
  ) {
    return this.ops.assignAssessment(
      assertUuid(employerId),
      actorOf(req)!.userId,
      assertUuid(assessmentId),
      body,
    );
  }

  @Post(':employerId/assessment-submissions/:submissionId/review')
  @RequirePermission('CAREER_ASSESSMENT_MANAGE' satisfies Permission)
  reviewSubmission(
    @Req() req: Request,
    @Param('employerId') employerId: string,
    @Param('submissionId') submissionId: string,
    @Body(new ZodPipe(reviewSubmissionSchema)) body: z.output<typeof reviewSubmissionSchema>,
  ) {
    return this.ops.reviewSubmission(
      assertUuid(employerId),
      actorOf(req)!.userId,
      assertUuid(submissionId),
      body,
    );
  }

  // --- Interviews ---
  @Get(':employerId/interviews')
  @RequirePermission('CAREER_INTERVIEW_MANAGE' satisfies Permission)
  listInterviews(@Req() req: Request, @Param('employerId') employerId: string) {
    return this.ops.listInterviews(assertUuid(employerId), actorOf(req)!.userId);
  }

  @Post(':employerId/interviews')
  @RequirePermission('CAREER_INTERVIEW_MANAGE' satisfies Permission)
  scheduleInterview(
    @Req() req: Request,
    @Param('employerId') employerId: string,
    @Body(new ZodPipe(interviewSchema)) body: z.output<typeof interviewSchema>,
  ) {
    return this.ops.scheduleInterview(assertUuid(employerId), actorOf(req)!.userId, body);
  }

  @Patch(':employerId/interviews/:interviewId')
  @RequirePermission('CAREER_INTERVIEW_MANAGE' satisfies Permission)
  updateInterview(
    @Req() req: Request,
    @Param('employerId') employerId: string,
    @Param('interviewId') interviewId: string,
    @Body(new ZodPipe(updateInterviewSchema)) body: z.output<typeof updateInterviewSchema>,
  ) {
    return this.ops.updateInterview(
      assertUuid(employerId),
      actorOf(req)!.userId,
      assertUuid(interviewId),
      body,
    );
  }

  @Post(':employerId/interviews/:interviewId/feedback')
  @RequirePermission('CAREER_INTERVIEW_MANAGE' satisfies Permission)
  interviewFeedback(
    @Req() req: Request,
    @Param('employerId') employerId: string,
    @Param('interviewId') interviewId: string,
    @Body(new ZodPipe(feedbackSchema)) body: z.output<typeof feedbackSchema>,
  ) {
    return this.ops.submitInterviewFeedback(
      assertUuid(employerId),
      actorOf(req)!.userId,
      assertUuid(interviewId),
      body,
    );
  }

  // --- Talent Pools ---
  @Get(':employerId/talent-pools')
  @RequirePermission('CAREER_PIPELINE_MANAGE' satisfies Permission)
  listPools(@Req() req: Request, @Param('employerId') employerId: string) {
    return this.ops.listPools(assertUuid(employerId), actorOf(req)!.userId);
  }

  @Post(':employerId/talent-pools')
  @RequirePermission('CAREER_PIPELINE_MANAGE' satisfies Permission)
  createPool(
    @Req() req: Request,
    @Param('employerId') employerId: string,
    @Body(new ZodPipe(poolSchema)) body: z.output<typeof poolSchema>,
  ) {
    return this.ops.createPool(assertUuid(employerId), actorOf(req)!.userId, body);
  }

  @Post(':employerId/talent-pools/:poolId/candidates')
  @RequirePermission('CAREER_PIPELINE_MANAGE' satisfies Permission)
  addPoolCandidate(
    @Req() req: Request,
    @Param('employerId') employerId: string,
    @Param('poolId') poolId: string,
    @Body(new ZodPipe(poolCandidateSchema)) body: z.output<typeof poolCandidateSchema>,
  ) {
    return this.ops.addCandidateToPool(
      assertUuid(employerId),
      actorOf(req)!.userId,
      assertUuid(poolId),
      body,
    );
  }

  @Delete(':employerId/talent-pools/:poolId/candidates/:candidateId')
  @RequirePermission('CAREER_PIPELINE_MANAGE' satisfies Permission)
  removePoolCandidate(
    @Req() req: Request,
    @Param('employerId') employerId: string,
    @Param('poolId') poolId: string,
    @Param('candidateId') candidateId: string,
  ) {
    return this.ops.removeCandidateFromPool(
      assertUuid(employerId),
      actorOf(req)!.userId,
      assertUuid(poolId),
      assertUuid(candidateId),
    );
  }

  @Post(':employerId/talent-pool-candidates/:poolCandidateId/notes')
  @RequirePermission('CAREER_PIPELINE_MANAGE' satisfies Permission)
  addPoolNote(
    @Req() req: Request,
    @Param('employerId') employerId: string,
    @Param('poolCandidateId') poolCandidateId: string,
    @Body(new ZodPipe(noteSchema)) body: z.output<typeof noteSchema>,
  ) {
    return this.ops.addPoolNote(
      assertUuid(employerId),
      actorOf(req)!.userId,
      assertUuid(poolCandidateId),
      body.body,
    );
  }

  // --- Analytics ---
  @Get(':employerId/analytics')
  @RequirePermission('CAREER_EMPLOYER_ACCESS' satisfies Permission)
  analytics(@Req() req: Request, @Param('employerId') employerId: string) {
    return this.ops.getAnalytics(assertUuid(employerId), actorOf(req)!.userId);
  }
}
