import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { actorOf, RequirePermission, ZodPipe } from '../../platform/index.js';
import type { Permission } from '../../identity/index.js';
import { ApplicationsService } from '../applications/applications.service.js';
import {
  assertUuid,
  isoDate,
  isoDateTime,
  optionalSafeUrl,
  optionalText,
} from '../common/validation.js';
import { DnaService } from '../dna/dna.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { RecruitmentOpsService } from '../recruitment-ops/recruitment-ops.service.js';
import { ReverseHiringService } from '../reverse-hiring/reverse-hiring.service.js';

const traceOf = (response: Response) => String(response.locals.traceId);

const visibilityEnum = z.enum([
  'PRIVATE',
  'EMPLOYER_INVITED',
  'DISCOVERABLE_EMPLOYERS',
  'SIGNED_IN_USERS',
]);

const careerProfileSchema = z.strictObject({
  targetRole: optionalText(120).optional(),
  yearsExperience: z.int().min(0).max(60).nullable().optional(),
  careerGoalSummary: optionalText(1200).optional(),
  availabilityStatus: z
    .enum(['ACTIVELY_LOOKING', 'OPEN_TO_OPPORTUNITIES', 'NOT_LOOKING'])
    .optional(),
  preferredArrangement: z.enum(['REMOTE', 'HYBRID', 'ONSITE', 'ANY']).nullable().optional(),
  desiredLocations: z.array(z.string().trim().min(1).max(80)).max(10).optional(),
  portfolioUrl: optionalSafeUrl.optional(),
  linkedinUrl: optionalSafeUrl.optional(),
  githubUrl: optionalSafeUrl.optional(),
  resumeUrl: optionalSafeUrl.optional(),
});

const visibilitySchema = z.strictObject({
  summaryVisibility: visibilityEnum.optional(),
  educationVisibility: visibilityEnum.optional(),
  experienceVisibility: visibilityEnum.optional(),
  skillsVisibility: visibilityEnum.optional(),
  evidenceVisibility: visibilityEnum.optional(),
  certificationsVisibility: visibilityEnum.optional(),
  goalsVisibility: visibilityEnum.optional(),
  locationVisibility: visibilityEnum.optional(),
  resumeVisibility: visibilityEnum.optional(),
});

const educationSchema = z.strictObject({
  institution: z.string().trim().min(2).max(140),
  degree: z.string().trim().min(2).max(120),
  fieldOfStudy: optionalText(120).optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: isoDate.optional(),
  isCurrent: z.boolean().optional(),
  description: optionalText(1500).optional(),
});

const experienceSchema = z.strictObject({
  company: z.string().trim().min(2).max(140),
  roleTitle: z.string().trim().min(2).max(120),
  employmentType: z
    .enum(['FULL_TIME', 'PART_TIME', 'INTERNSHIP', 'APPRENTICESHIP', 'CONTRACT', 'FREELANCE'])
    .nullable()
    .optional(),
  location: optionalText(100).optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: isoDate.optional(),
  isCurrent: z.boolean().optional(),
  description: optionalText(2000).optional(),
});

const certificationSchema = z.strictObject({
  name: z.string().trim().min(2).max(140),
  issuer: z.string().trim().min(2).max(140),
  issueDate: isoDate.optional(),
  expiryDate: isoDate.optional(),
  credentialId: optionalText(100).optional(),
  credentialUrl: optionalSafeUrl.optional(),
});

const goalSchema = z.strictObject({
  title: z.string().trim().min(3).max(160),
  targetRoleTitle: z.string().trim().min(2).max(120),
  horizonMonths: z.int().min(1).max(120).nullable().optional(),
  priority: z.enum(['PRIMARY', 'SECONDARY', 'EXPLORATORY']).optional(),
  status: z.enum(['ACTIVE', 'PAUSED', 'ACHIEVED', 'ARCHIVED']).optional(),
  notes: optionalText(1000).optional(),
});

const addSkillSchema = z.strictObject({
  skillId: z.int().positive(),
  proficiencyLevel: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT']).optional(),
  yearsExperience: z.number().min(0).max(50).nullable().optional(),
  isPrimary: z.boolean().optional(),
});

const projectSchema = z.strictObject({
  title: z.string().trim().min(2).max(140),
  summary: z.string().trim().min(5).max(2000),
  contribution: optionalText(1500).optional(),
  repoUrl: optionalSafeUrl.optional(),
  liveUrl: optionalSafeUrl.optional(),
  portfolioUrl: optionalSafeUrl.optional(),
  completedAt: isoDate.optional(),
});

const evidenceSchema = z.strictObject({
  projectEvidenceId: z.guid().nullable().optional(),
  evidenceType: z
    .enum([
      'PROJECT',
      'PORTFOLIO',
      'GITHUB_REPO',
      'LIVE_DEMO',
      'CERTIFICATION',
      'WORK_SAMPLE',
      'SKILL_PROOF_LINK',
    ])
    .optional(),
  title: z.string().trim().min(2).max(140),
  evidenceUrl: optionalSafeUrl.optional(),
  contributionNote: optionalText(1000).optional(),
});

const noteSchema = z.strictObject({ body: z.string().trim().min(1).max(2000) });
const contactRefSchema = z.strictObject({ recruiterContactRef: optionalText(200) });
const withdrawSchema = z.strictObject({ reason: optionalText(500).optional() });
const reminderSchema = z.strictObject({
  remindAt: isoDateTime,
  note: z.string().trim().min(1).max(300),
});
const reminderToggleSchema = z.strictObject({ completed: z.boolean() });
const assessmentSubmitSchema = z.strictObject({
  responseText: optionalText(6000).optional(),
  artifactUrl: optionalSafeUrl.optional(),
});

const discoverabilitySchema = z.strictObject({
  isDiscoverable: z.boolean(),
  allowedFields: z.record(z.string(), z.boolean()).optional(),
  targetRoles: z.array(z.string().trim().min(1).max(80)).max(10).optional(),
  preferredArrangements: z
    .array(z.enum(['REMOTE', 'HYBRID', 'ONSITE']))
    .max(3)
    .optional(),
  preferredLocations: z.array(z.string().trim().min(1).max(80)).max(10).optional(),
  opportunityTypes: z.array(z.string().trim().min(1).max(40)).max(8).optional(),
});

const invitationRespondSchema = z.strictObject({
  decision: z.enum(['ACCEPTED', 'DECLINED']),
  note: optionalText(1000).optional(),
});

const saveJobBodySchema = z.strictObject({ note: optionalText(500).optional() });

@Controller('career/me')
export class CandidateController {
  constructor(
    @Inject(DnaService) private readonly dna: DnaService,
    @Inject(ApplicationsService) private readonly apps: ApplicationsService,
    @Inject(ReverseHiringService) private readonly reverseHiring: ReverseHiringService,
    @Inject(RecruitmentOpsService) private readonly ops: RecruitmentOpsService,
    @Inject(NotificationsService) private readonly notifications: NotificationsService,
  ) {}

  @Get('dashboard')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  dashboard(@Req() req: Request) {
    return this.apps.getCandidateDashboard(actorOf(req)!.userId);
  }

  // --- Career DNA ---
  @Get('dna')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  getDna(@Req() req: Request) {
    return this.dna.getFullDna(actorOf(req)!.userId);
  }

  @Get('dna/preview')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  previewDna(@Req() req: Request, @Query('audience') audience?: string) {
    const level =
      audience === 'DISCOVERABLE_EMPLOYERS' || audience === 'SIGNED_IN_USERS'
        ? audience
        : 'EMPLOYER_INVITED';
    return this.dna.getVisibleDna(actorOf(req)!.userId, level);
  }

  @Put('profile')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  updateProfile(
    @Req() req: Request,
    @Body(new ZodPipe(careerProfileSchema)) body: z.output<typeof careerProfileSchema>,
  ) {
    return this.dna.upsertCareerProfile(actorOf(req)!.userId, body);
  }

  @Get('visibility')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  getVisibility(@Req() req: Request) {
    return this.dna.getVisibility(actorOf(req)!.userId);
  }

  @Put('visibility')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  updateVisibility(
    @Req() req: Request,
    @Body(new ZodPipe(visibilitySchema)) body: z.output<typeof visibilitySchema>,
  ) {
    return this.dna.upsertVisibility(actorOf(req)!.userId, body);
  }

  @Post('education')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  addEducation(
    @Req() req: Request,
    @Body(new ZodPipe(educationSchema)) body: z.output<typeof educationSchema>,
  ) {
    return this.dna.addEducation(actorOf(req)!.userId, body);
  }

  @Patch('education/:id')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  updateEducation(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodPipe(educationSchema.partial())) body: Partial<z.output<typeof educationSchema>>,
  ) {
    return this.dna.updateEducation(actorOf(req)!.userId, assertUuid(id), body);
  }

  @Delete('education/:id')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  deleteEducation(@Req() req: Request, @Param('id') id: string) {
    return this.dna.deleteEducation(actorOf(req)!.userId, assertUuid(id));
  }

  @Post('experience')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  addExperience(
    @Req() req: Request,
    @Body(new ZodPipe(experienceSchema)) body: z.output<typeof experienceSchema>,
  ) {
    return this.dna.addExperience(actorOf(req)!.userId, body);
  }

  @Patch('experience/:id')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  updateExperience(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodPipe(experienceSchema.partial())) body: Partial<z.output<typeof experienceSchema>>,
  ) {
    return this.dna.updateExperience(actorOf(req)!.userId, assertUuid(id), body);
  }

  @Delete('experience/:id')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  deleteExperience(@Req() req: Request, @Param('id') id: string) {
    return this.dna.deleteExperience(actorOf(req)!.userId, assertUuid(id));
  }

  @Post('certifications')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  addCertification(
    @Req() req: Request,
    @Body(new ZodPipe(certificationSchema)) body: z.output<typeof certificationSchema>,
  ) {
    return this.dna.addCertification(actorOf(req)!.userId, body);
  }

  @Delete('certifications/:id')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  deleteCertification(@Req() req: Request, @Param('id') id: string) {
    return this.dna.deleteCertification(actorOf(req)!.userId, assertUuid(id));
  }

  @Post('goals')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  addGoal(@Req() req: Request, @Body(new ZodPipe(goalSchema)) body: z.output<typeof goalSchema>) {
    return this.dna.addGoal(actorOf(req)!.userId, body);
  }

  @Patch('goals/:id')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  updateGoal(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodPipe(goalSchema.partial())) body: Partial<z.output<typeof goalSchema>>,
  ) {
    return this.dna.updateGoal(actorOf(req)!.userId, assertUuid(id), body);
  }

  @Delete('goals/:id')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  deleteGoal(@Req() req: Request, @Param('id') id: string) {
    return this.dna.deleteGoal(actorOf(req)!.userId, assertUuid(id));
  }

  @Post('skills')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  addSkill(
    @Req() req: Request,
    @Body(new ZodPipe(addSkillSchema)) body: z.output<typeof addSkillSchema>,
  ) {
    return this.dna.addSkill(actorOf(req)!.userId, body);
  }

  @Delete('skills/:id')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  deleteSkill(@Req() req: Request, @Param('id') id: string) {
    return this.dna.deleteSkill(actorOf(req)!.userId, assertUuid(id));
  }

  @Post('projects')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  addProject(
    @Req() req: Request,
    @Body(new ZodPipe(projectSchema)) body: z.output<typeof projectSchema>,
  ) {
    return this.dna.addProject(actorOf(req)!.userId, body);
  }

  @Patch('projects/:id')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  updateProject(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodPipe(projectSchema.partial())) body: Partial<z.output<typeof projectSchema>>,
  ) {
    return this.dna.updateProject(actorOf(req)!.userId, assertUuid(id), body);
  }

  @Delete('projects/:id')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  deleteProject(@Req() req: Request, @Param('id') id: string) {
    return this.dna.deleteProject(actorOf(req)!.userId, assertUuid(id));
  }

  @Post('skills/:id/evidence')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  addEvidence(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodPipe(evidenceSchema)) body: z.output<typeof evidenceSchema>,
  ) {
    return this.dna.addSkillEvidence(actorOf(req)!.userId, assertUuid(id), body);
  }

  @Delete('evidence/:id')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  deleteEvidence(@Req() req: Request, @Param('id') id: string) {
    return this.dna.deleteSkillEvidence(actorOf(req)!.userId, assertUuid(id));
  }

  @Post('evidence/:id/submit-review')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  submitEvidenceReview(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('id') id: string,
  ) {
    return this.dna.submitEvidenceForReview(actorOf(req)!.userId, assertUuid(id), traceOf(res));
  }

  // --- Saved Jobs ---
  @Get('saved-jobs')
  @RequirePermission('CAREER_JOB_DISCOVER' satisfies Permission)
  listSaved(@Req() req: Request) {
    return this.apps.listSavedJobs(actorOf(req)!.userId);
  }

  @Post('saved-jobs/:jobId')
  @RequirePermission('CAREER_JOB_DISCOVER' satisfies Permission)
  saveJob(
    @Req() req: Request,
    @Param('jobId') jobId: string,
    @Body(new ZodPipe(saveJobBodySchema)) body: z.output<typeof saveJobBodySchema>,
  ) {
    return this.apps.saveJob(actorOf(req)!.userId, assertUuid(jobId), body.note);
  }

  @Delete('saved-jobs/:jobId')
  @RequirePermission('CAREER_JOB_DISCOVER' satisfies Permission)
  unsaveJob(@Req() req: Request, @Param('jobId') jobId: string) {
    return this.apps.unsaveJob(actorOf(req)!.userId, assertUuid(jobId));
  }

  // --- Applications Command Center ---
  @Get('applications')
  @RequirePermission('CAREER_APPLY_OWN' satisfies Permission)
  listApplications(@Req() req: Request, @Query('status') status?: string) {
    return this.apps.listCandidateApplications(actorOf(req)!.userId, status);
  }

  @Get('applications/:id')
  @RequirePermission('CAREER_APPLY_OWN' satisfies Permission)
  getApplication(@Req() req: Request, @Param('id') id: string) {
    return this.apps.getCandidateApplication(actorOf(req)!.userId, assertUuid(id));
  }

  @Post('applications/:id/withdraw')
  @RequirePermission('CAREER_APPLY_OWN' satisfies Permission)
  withdrawApplication(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('id') id: string,
    @Body(new ZodPipe(withdrawSchema)) body: z.output<typeof withdrawSchema>,
  ) {
    return this.apps.withdrawApplication(
      actorOf(req)!.userId,
      assertUuid(id),
      body.reason ?? null,
      traceOf(res),
    );
  }

  @Patch('applications/:id/contact-ref')
  @RequirePermission('CAREER_APPLY_OWN' satisfies Permission)
  updateContactRef(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodPipe(contactRefSchema)) body: z.output<typeof contactRefSchema>,
  ) {
    return this.apps.updateContactRef(
      actorOf(req)!.userId,
      assertUuid(id),
      body.recruiterContactRef,
    );
  }

  @Post('applications/:id/notes')
  @RequirePermission('CAREER_APPLY_OWN' satisfies Permission)
  addNote(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodPipe(noteSchema)) body: z.output<typeof noteSchema>,
  ) {
    return this.apps.addCandidateNote(actorOf(req)!.userId, assertUuid(id), body.body);
  }

  @Delete('applications/:id/notes/:noteId')
  @RequirePermission('CAREER_APPLY_OWN' satisfies Permission)
  deleteNote(@Req() req: Request, @Param('id') id: string, @Param('noteId') noteId: string) {
    return this.apps.deleteCandidateNote(actorOf(req)!.userId, assertUuid(id), assertUuid(noteId));
  }

  @Post('applications/:id/reminders')
  @RequirePermission('CAREER_APPLY_OWN' satisfies Permission)
  addReminder(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodPipe(reminderSchema)) body: z.output<typeof reminderSchema>,
  ) {
    return this.apps.addReminder(actorOf(req)!.userId, assertUuid(id), body.remindAt, body.note);
  }

  @Patch('applications/:id/reminders/:reminderId')
  @RequirePermission('CAREER_APPLY_OWN' satisfies Permission)
  toggleReminder(
    @Req() req: Request,
    @Param('id') id: string,
    @Param('reminderId') reminderId: string,
    @Body(new ZodPipe(reminderToggleSchema)) body: z.output<typeof reminderToggleSchema>,
  ) {
    return this.apps.toggleReminder(
      actorOf(req)!.userId,
      assertUuid(id),
      assertUuid(reminderId),
      body.completed,
    );
  }

  @Post('assessments/:assignmentId/submit')
  @RequirePermission('CAREER_APPLY_OWN' satisfies Permission)
  submitAssessment(
    @Req() req: Request,
    @Param('assignmentId') assignmentId: string,
    @Body(new ZodPipe(assessmentSubmitSchema)) body: z.output<typeof assessmentSubmitSchema>,
  ) {
    return this.ops.submitCandidateAssessment(actorOf(req)!.userId, assertUuid(assignmentId), body);
  }

  // --- Reverse Hiring ---
  @Get('discoverability')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  getDiscoverability(@Req() req: Request) {
    return this.reverseHiring.getSettings(actorOf(req)!.userId);
  }

  @Put('discoverability')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  updateDiscoverability(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body(new ZodPipe(discoverabilitySchema)) body: z.output<typeof discoverabilitySchema>,
  ) {
    return this.reverseHiring.updateSettings(actorOf(req)!.userId, body, traceOf(res));
  }

  @Get('invitations')
  @RequirePermission('CAREER_INVITATION_RESPOND' satisfies Permission)
  listInvitations(@Req() req: Request) {
    return this.reverseHiring.listCandidateInvitations(actorOf(req)!.userId);
  }

  @Post('invitations/:id/respond')
  @RequirePermission('CAREER_INVITATION_RESPOND' satisfies Permission)
  respondInvitation(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('id') id: string,
    @Body(new ZodPipe(invitationRespondSchema)) body: z.output<typeof invitationRespondSchema>,
  ) {
    return this.reverseHiring.respondToInvitation(
      actorOf(req)!.userId,
      assertUuid(id),
      body.decision,
      body.note ?? null,
      traceOf(res),
    );
  }

  // --- Notifications ---
  @Get('notifications')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  listNotifications(@Req() req: Request) {
    return this.notifications.listForUser(actorOf(req)!.userId);
  }

  @Post('notifications/:id/read')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  markRead(@Req() req: Request, @Param('id') id: string) {
    return this.notifications.markRead(actorOf(req)!.userId, assertUuid(id));
  }

  @Post('notifications/read-all')
  @RequirePermission('CAREER_SELF_MANAGE' satisfies Permission)
  markAllRead(@Req() req: Request) {
    return this.notifications.markAllRead(actorOf(req)!.userId);
  }
}
