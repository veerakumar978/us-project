import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Post,
  Put,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { z } from 'zod';
import type { Permission } from '../../identity/index.js';
import { actorOf, Public, RequirePermission, ZodPipe } from '../../platform/index.js';
import { AssessService } from '../assess/assess.service.js';
import { CareerBridgeService } from '../bridge/career-bridge.service.js';
import { CertifyService } from '../certify/certify.service.js';
import { assertUuid, optionalSafeUrl, optionalText } from '../common/validation.js';
import { CommunityService } from '../community/community.service.js';
import { LabService } from '../lab/lab.service.js';
import { LiveService } from '../live/live.service.js';
import { MentorService } from '../mentor/mentor.service.js';
import { OrganisationService } from '../organisation/organisation.service.js';
import { PathsService } from '../paths/paths.service.js';
import { ProjectsService } from '../projects/projects.service.js';
import { RevisionService } from '../revision/revision.service.js';

const traceOf = (response: Response) => String(response.locals.traceId);

const createPathSchema = z.strictObject({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(4000),
  pathType: z
    .enum([
      'BEGINNER',
      'INTERMEDIATE',
      'ADVANCED',
      'SKILL',
      'ACADEMIC',
      'TECHNOLOGY',
      'BUSINESS',
      'COMMUNICATION',
    ])
    .optional(),
  difficulty: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional(),
  languageCode: z.enum(['en', 'te', 'hi']).optional(),
  estimatedHours: z.int().min(1).max(2000).optional(),
  learningObjectives: z.array(z.string().trim().min(2).max(240)).max(15).optional(),
  stages: z
    .array(
      z.strictObject({
        stageOrder: z.int().min(1).max(100),
        title: z.string().trim().min(2).max(160),
        description: optionalText(1000).optional(),
        stageType: z.enum(['COURSE', 'PRACTICAL', 'PROJECT', 'ASSESSMENT']).optional(),
        courseId: z.guid().nullable().optional(),
        dependsOnStageOrder: z.int().min(1).nullable().optional(),
      }),
    )
    .min(1)
    .max(30),
});

const toggleTaskSchema = z.strictObject({ done: z.boolean() });
const showcaseSchema = z.strictObject({ isPublic: z.boolean() });
const projectSubmitSchema = z.strictObject({
  milestoneId: z.guid().nullable().optional(),
  submissionType: z.enum(['MILESTONE', 'FINAL']),
  summary: z.string().trim().min(10).max(4000),
  repoUrl: optionalSafeUrl.optional(),
  liveUrl: optionalSafeUrl.optional(),
  attachmentUrl: optionalSafeUrl.optional(),
});
const projectReviewSchema = z.strictObject({
  decision: z.enum(['APPROVED', 'CHANGES_REQUESTED']),
  score: z.int().min(0).max(100).nullable().optional(),
  feedback: z.string().trim().min(5).max(3000),
});
const createProjectSchema = z.strictObject({
  title: z.string().trim().min(3).max(160),
  problemStatement: z.string().trim().min(15).max(4000),
  description: z.string().trim().min(15).max(4000),
  difficulty: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional(),
  requiredSkills: z.array(z.string().trim().min(1).max(60)).max(15).optional(),
  objectives: z.array(z.string().trim().min(2).max(240)).max(12).optional(),
  estimatedHours: z.int().min(1).max(500).optional(),
  tasks: z
    .array(
      z.strictObject({
        title: z.string().trim().min(2).max(160),
        description: optionalText(1000).optional(),
      }),
    )
    .max(20)
    .optional(),
});

const submitAttemptSchema = z.strictObject({
  answers: z
    .array(
      z.strictObject({
        questionId: z.guid(),
        selectedOptionIds: z.array(z.guid()).max(10).optional(),
        textAnswer: optionalText(8000).optional(),
      }),
    )
    .max(200),
});
const gradeManualSchema = z.strictObject({
  grades: z
    .array(
      z.strictObject({
        answerId: z.guid(),
        marksAwarded: z.number().min(0).max(100),
        feedback: optionalText(1500).optional(),
      }),
    )
    .min(1)
    .max(100),
});
const createAssessmentSchema = z.strictObject({
  courseId: z.guid().nullable().optional(),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(2000),
  assessmentType: z.enum(['QUIZ', 'TIMED_EXAM', 'MOCK_EXAM', 'ASSIGNMENT', 'PRACTICAL']).optional(),
  difficulty: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional(),
  durationMinutes: z.int().min(1).max(360).optional(),
  passingScorePercent: z.int().min(1).max(100).optional(),
  negativeMarkingPercent: z.number().min(0).max(100).optional(),
  attemptLimit: z.int().min(1).max(20).optional(),
  shuffleQuestions: z.boolean().optional(),
  questions: z
    .array(
      z.strictObject({
        questionType: z.enum([
          'MCQ',
          'MULTI_SELECT',
          'TRUE_FALSE',
          'SHORT_ANSWER',
          'LONG_ANSWER',
          'CODING_PROMPT',
        ]),
        prompt: z.string().trim().min(5).max(3000),
        marks: z.number().positive().max(100).optional(),
        explanation: optionalText(2000).optional(),
        options: z
          .array(
            z.strictObject({
              optionText: z.string().trim().min(1).max(500),
              isCorrect: z.boolean(),
            }),
          )
          .max(10)
          .optional(),
      }),
    )
    .min(1)
    .max(50),
});

const revokeCertSchema = z.strictObject({ reason: z.string().trim().min(5).max(600) });

const noteSchema = z.strictObject({
  courseId: z.guid().nullable().optional(),
  topic: z.string().trim().min(2).max(120),
  title: z.string().trim().min(2).max(160),
  body: z.string().trim().min(1).max(8000),
});
const cardSchema = z.strictObject({
  topic: z.string().trim().min(2).max(100),
  frontText: z.string().trim().min(2).max(1000),
  backText: z.string().trim().min(1).max(2000),
});
const reviewCardSchema = z.strictObject({ quality: z.int().min(0).max(5) });

const mentorProfileSchema = z.strictObject({
  headline: z.string().trim().min(3).max(160),
  bio: optionalText(2000).optional(),
  expertise: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  qualifications: optionalText(1000).optional(),
  experienceYears: z.int().min(0).max(70).optional(),
});
const mentorSlotSchema = z.strictObject({
  startsAt: z.string().trim().min(10).max(60),
  endsAt: z.string().trim().min(10).max(60),
  sessionMode: z.enum(['ONLINE', 'IN_PERSON']),
  meetingNote: optionalText(400).optional(),
});
const bookMentorSchema = z.strictObject({
  slotId: z.guid(),
  topic: z.string().trim().min(3).max(200),
  learnerNotes: optionalText(1500).optional(),
});
const bookingRespondSchema = z.strictObject({
  status: z.enum(['CONFIRMED', 'DECLINED', 'COMPLETED', 'CANCELLED']),
  meetingLink: optionalSafeUrl.optional(),
  mentorNotes: optionalText(1500).optional(),
});
const feedbackSchema = z.strictObject({
  rating: z.int().min(1).max(5),
  comment: optionalText(1500).optional(),
});
const verifyMentorSchema = z.strictObject({
  status: z.enum(['VERIFIED', 'REJECTED', 'SUSPENDED']),
  notes: z.string().trim().min(3).max(1000),
});

const createOrgSchema = z.strictObject({
  name: z.string().trim().min(2).max(140),
  orgType: z.enum(['SCHOOL', 'COLLEGE', 'UNIVERSITY', 'TRAINING_INSTITUTE', 'CORPORATE']),
  description: optionalText(2000).optional(),
  websiteUrl: optionalSafeUrl.optional(),
});
const deptSchema = z.strictObject({
  name: z.string().trim().min(2).max(120),
  code: optionalText(30).optional(),
  description: optionalText(600).optional(),
});
const batchSchema = z.strictObject({
  name: z.string().trim().min(2).max(120),
  departmentId: z.guid().nullable().optional(),
  startDate: optionalText(20).optional(),
  endDate: optionalText(20).optional(),
});
const assignCourseSchema = z.strictObject({
  batchId: z.guid(),
  courseId: z.guid(),
  dueDate: optionalText(20).optional(),
});

const bridgeSettingsSchema = z.strictObject({
  shareCourses: z.boolean(),
  shareProjects: z.boolean(),
  shareAssessments: z.boolean(),
  shareCertificates: z.boolean(),
  shareBadges: z.boolean(),
  publicPortfolioEnabled: z.boolean(),
});

const labSubmitSchema = z.strictObject({
  code: z.string().max(30000),
  markCompleted: z.boolean().optional(),
  selfCheckNotes: optionalText(1000).optional(),
});

const liveSessionSchema = z.strictObject({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(2000),
  sessionType: z.enum(['CLASS', 'WEBINAR', 'WORKSHOP', 'DOUBT_CLEARING']),
  languageCode: z.enum(['en', 'te', 'hi']),
  startsAt: z.string().trim().min(10).max(60),
  endsAt: z.string().trim().min(10).max(60),
  capacity: z.int().min(1).max(500),
  meetingUrl: optionalSafeUrl.optional(),
  materialsUrl: optionalSafeUrl.optional(),
});
const attendanceSchema = z.strictObject({
  userId: z.guid(),
  status: z.enum(['PRESENT', 'ABSENT', 'LATE']),
});

const discussionSchema = z.strictObject({
  postType: z.enum(['DISCUSSION', 'QUESTION', 'ANNOUNCEMENT', 'RESOURCE']),
  title: z.string().trim().min(3).max(180),
  body: z.string().trim().min(5).max(6000),
  resourceUrl: optionalSafeUrl.optional(),
});
const replySchema = z.strictObject({ body: z.string().trim().min(2).max(4000) });
const reportSchema = z.strictObject({
  targetType: z.enum(['DISCUSSION', 'REPLY']),
  targetId: z.guid(),
  reason: z.string().trim().min(5).max(1000),
});
const moderateReportSchema = z.strictObject({
  action: z.enum(['HIDDEN', 'DISMISSED']),
  notes: z.string().trim().min(3).max(1000),
});

@Controller('learn')
export class LearnEcosystemController {
  constructor(
    @Inject(PathsService) private readonly paths: PathsService,
    @Inject(ProjectsService) private readonly projects: ProjectsService,
    @Inject(AssessService) private readonly assess: AssessService,
    @Inject(CertifyService) private readonly certify: CertifyService,
    @Inject(RevisionService) private readonly revision: RevisionService,
    @Inject(MentorService) private readonly mentor: MentorService,
    @Inject(OrganisationService) private readonly org: OrganisationService,
    @Inject(CareerBridgeService) private readonly bridge: CareerBridgeService,
    @Inject(LabService) private readonly lab: LabService,
    @Inject(LiveService) private readonly live: LiveService,
    @Inject(CommunityService) private readonly community: CommunityService,
  ) {}

  // --- U LEARN PATH ---
  @Get('paths')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  listPaths(@Req() req: Request, @Query() query: Record<string, unknown>) {
    return this.paths.listPaths(query, actorOf(req)!.userId);
  }

  @Get('paths/:id')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  pathDetail(@Req() req: Request, @Param('id') id: string) {
    return this.paths.getPathDetail(assertUuid(id), actorOf(req)!.userId);
  }

  @Post('paths/:id/enrol')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  enrolPath(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('id') id: string,
  ) {
    return this.paths.enrolPath(assertUuid(id), actorOf(req)!.userId, traceOf(res));
  }

  @Post('paths/:id/stages/:stageId/complete')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  completeStage(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('id') id: string,
    @Param('stageId') stageId: string,
  ) {
    return this.paths.completeStage(
      assertUuid(id),
      assertUuid(stageId),
      actorOf(req)!.userId,
      traceOf(res),
    );
  }

  @Post('instructor/paths')
  @RequirePermission('LEARN_INSTRUCT' satisfies Permission)
  createPath(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body(new ZodPipe(createPathSchema)) body: z.output<typeof createPathSchema>,
  ) {
    return this.paths.createPath(actorOf(req)!.userId, body, traceOf(res));
  }

  // --- U LEARN PROJECT STUDIO ---
  @Get('projects')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  listProjects(@Req() req: Request, @Query() query: Record<string, unknown>) {
    return this.projects.listProjects(query, actorOf(req)!.userId);
  }

  @Get('projects/showcase')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  projectShowcase() {
    return this.projects.listShowcase();
  }

  @Get('projects/:id')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  projectDetail(@Req() req: Request, @Param('id') id: string) {
    return this.projects.getProjectDetail(assertUuid(id), actorOf(req)!.userId);
  }

  @Post('projects/:id/enrol')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  enrolProject(@Req() req: Request, @Param('id') id: string) {
    return this.projects.enrolProject(assertUuid(id), actorOf(req)!.userId);
  }

  @Put('projects/:id/tasks/:taskId')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  toggleTask(
    @Req() req: Request,
    @Param('id') id: string,
    @Param('taskId') taskId: string,
    @Body(new ZodPipe(toggleTaskSchema)) body: z.output<typeof toggleTaskSchema>,
  ) {
    return this.projects.toggleTask(
      assertUuid(id),
      assertUuid(taskId),
      actorOf(req)!.userId,
      body.done,
    );
  }

  @Post('projects/:id/submit')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  submitProject(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('id') id: string,
    @Body(new ZodPipe(projectSubmitSchema)) body: z.output<typeof projectSubmitSchema>,
  ) {
    return this.projects.submitProject(assertUuid(id), actorOf(req)!.userId, body, traceOf(res));
  }

  @Put('projects/:id/showcase')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  setShowcase(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodPipe(showcaseSchema)) body: z.output<typeof showcaseSchema>,
  ) {
    return this.projects.setShowcase(assertUuid(id), actorOf(req)!.userId, body.isPublic);
  }

  @Post('instructor/projects')
  @RequirePermission('LEARN_INSTRUCT' satisfies Permission)
  createProject(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body(new ZodPipe(createProjectSchema)) body: z.output<typeof createProjectSchema>,
  ) {
    return this.projects.createProject(actorOf(req)!.userId, body, traceOf(res));
  }

  @Get('instructor/project-submissions')
  @RequirePermission('LEARN_INSTRUCT' satisfies Permission)
  instructorSubmissions() {
    return this.projects.listPendingSubmissions();
  }

  @Post('instructor/project-submissions/:subId/review')
  @RequirePermission('LEARN_INSTRUCT' satisfies Permission)
  instructorReviewSubmission(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('subId') subId: string,
    @Body(new ZodPipe(projectReviewSchema)) body: z.output<typeof projectReviewSchema>,
  ) {
    return this.projects.reviewSubmission(
      actorOf(req)!.userId,
      'INSTRUCTOR',
      assertUuid(subId),
      body,
      traceOf(res),
    );
  }

  // --- U LEARN ASSESS ---
  @Get('assessments')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  listAssessments(@Req() req: Request) {
    return this.assess.listAssessments(actorOf(req)!.userId);
  }

  @Post('assessments/:id/attempts')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  startAttempt(@Req() req: Request, @Param('id') id: string) {
    return this.assess.startAttempt(assertUuid(id), actorOf(req)!.userId);
  }

  @Get('attempts/:attemptId')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  getAttempt(@Req() req: Request, @Param('attemptId') attemptId: string) {
    return this.assess.getAttemptPayload(assertUuid(attemptId), actorOf(req)!.userId);
  }

  @Post('attempts/:attemptId/submit')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  submitAttempt(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('attemptId') attemptId: string,
    @Body(new ZodPipe(submitAttemptSchema)) body: z.output<typeof submitAttemptSchema>,
  ) {
    return this.assess.submitAttempt(
      assertUuid(attemptId),
      actorOf(req)!.userId,
      body.answers,
      traceOf(res),
    );
  }

  @Post('instructor/assessments')
  @RequirePermission('LEARN_INSTRUCT' satisfies Permission)
  createAssessment(
    @Req() req: Request,
    @Body(new ZodPipe(createAssessmentSchema)) body: z.output<typeof createAssessmentSchema>,
  ) {
    return this.assess.createAssessment(actorOf(req)!.userId, body);
  }

  @Get('instructor/grading-queue')
  @RequirePermission('LEARN_INSTRUCT' satisfies Permission)
  gradingQueue() {
    return this.assess.listManualGradingQueue();
  }

  @Post('instructor/attempts/:attemptId/grade')
  @RequirePermission('LEARN_INSTRUCT' satisfies Permission)
  gradeAttempt(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('attemptId') attemptId: string,
    @Body(new ZodPipe(gradeManualSchema)) body: z.output<typeof gradeManualSchema>,
  ) {
    return this.assess.gradeManualAttempt(
      actorOf(req)!.userId,
      assertUuid(attemptId),
      body.grades,
      traceOf(res),
    );
  }

  // --- U LEARN CERTIFY (including @Public() verification) ---
  @Get('me/certificates')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  myCerts(@Req() req: Request) {
    return this.certify.listMyCertificatesAndBadges(actorOf(req)!.userId);
  }

  @Post('courses/:id/certificate')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  claimCourseCert(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('id') id: string,
  ) {
    return this.certify.claimCourseCertificate(actorOf(req)!.userId, assertUuid(id), traceOf(res));
  }

  @Get('certificates/verify/:code')
  @Public()
  verifyPublic(@Param('code') code: string) {
    return this.certify.verifyPublic(code);
  }

  @Get('admin/certificates')
  @RequirePermission('LEARN_ADMIN_MANAGE' satisfies Permission)
  adminCerts() {
    return this.certify.adminListCertificates();
  }

  @Post('admin/certificates/:id/revoke')
  @RequirePermission('LEARN_ADMIN_MANAGE' satisfies Permission)
  revokeCert(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('id') id: string,
    @Body(new ZodPipe(revokeCertSchema)) body: z.output<typeof revokeCertSchema>,
  ) {
    return this.certify.adminRevokeCertificate(
      actorOf(req)!.userId,
      assertUuid(id),
      body.reason,
      traceOf(res),
    );
  }

  // --- U LEARN REVISION (Deterministic SM-2) ---
  @Get('revision')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  revisionOverview(@Req() req: Request) {
    return this.revision.getOverview(actorOf(req)!.userId);
  }

  @Post('revision/notes')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  createNote(
    @Req() req: Request,
    @Body(new ZodPipe(noteSchema)) body: z.output<typeof noteSchema>,
  ) {
    return this.revision.createNote(actorOf(req)!.userId, body);
  }

  @Delete('revision/notes/:id')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  deleteNote(@Req() req: Request, @Param('id') id: string) {
    return this.revision.deleteNote(actorOf(req)!.userId, assertUuid(id));
  }

  @Post('revision/cards')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  createCard(
    @Req() req: Request,
    @Body(new ZodPipe(cardSchema)) body: z.output<typeof cardSchema>,
  ) {
    return this.revision.createCard(actorOf(req)!.userId, body);
  }

  @Post('revision/cards/:id/review')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  reviewCard(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodPipe(reviewCardSchema)) body: z.output<typeof reviewCardSchema>,
  ) {
    return this.revision.reviewCard(actorOf(req)!.userId, assertUuid(id), body.quality);
  }

  // --- U LEARN MENTOR ---
  @Get('mentors')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  listMentors() {
    return this.mentor.listMentors();
  }

  @Post('mentors/bookings')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  bookMentor(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body(new ZodPipe(bookMentorSchema)) body: z.output<typeof bookMentorSchema>,
  ) {
    return this.mentor.bookSlot(actorOf(req)!.userId, body, traceOf(res));
  }

  @Get('me/mentor-bookings')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  myBookings(@Req() req: Request) {
    return this.mentor.listLearnerBookings(actorOf(req)!.userId);
  }

  @Post('mentor-bookings/:id/respond')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  respondBooking(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('id') id: string,
    @Body(new ZodPipe(bookingRespondSchema)) body: z.output<typeof bookingRespondSchema>,
  ) {
    return this.mentor.respondBooking(actorOf(req)!.userId, assertUuid(id), body, traceOf(res));
  }

  @Post('mentor-bookings/:id/feedback')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  bookingFeedback(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodPipe(feedbackSchema)) body: z.output<typeof feedbackSchema>,
  ) {
    return this.mentor.leaveFeedback(actorOf(req)!.userId, assertUuid(id), body);
  }

  @Get('mentor/dashboard')
  @RequirePermission('LEARN_MENTOR' satisfies Permission)
  mentorDashboard(@Req() req: Request) {
    return this.mentor.getMentorDashboard(actorOf(req)!.userId);
  }

  @Put('mentor/profile')
  @RequirePermission('LEARN_MENTOR' satisfies Permission)
  saveMentorProfile(
    @Req() req: Request,
    @Body(new ZodPipe(mentorProfileSchema)) body: z.output<typeof mentorProfileSchema>,
  ) {
    return this.mentor.upsertMentorProfile(actorOf(req)!.userId, body);
  }

  @Post('mentor/availability')
  @RequirePermission('LEARN_MENTOR' satisfies Permission)
  addMentorSlot(
    @Req() req: Request,
    @Body(new ZodPipe(mentorSlotSchema)) body: z.output<typeof mentorSlotSchema>,
  ) {
    return this.mentor.addAvailability(actorOf(req)!.userId, body);
  }

  @Get('admin/mentors')
  @RequirePermission('LEARN_ADMIN_MANAGE' satisfies Permission)
  adminMentors() {
    return this.mentor.adminListMentors();
  }

  @Post('admin/mentors/:userId/verify')
  @RequirePermission('LEARN_ADMIN_MANAGE' satisfies Permission)
  verifyMentor(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('userId') userId: string,
    @Body(new ZodPipe(verifyMentorSchema)) body: z.output<typeof verifyMentorSchema>,
  ) {
    return this.mentor.adminVerifyMentor(
      actorOf(req)!.userId,
      assertUuid(userId),
      body.status,
      body.notes,
      traceOf(res),
    );
  }

  // --- ORGANISATION WORKSPACE ---
  @Get('org/dashboard')
  @RequirePermission('LEARN_ORG_MANAGE' satisfies Permission)
  orgDashboard(@Req() req: Request) {
    return this.org.getDashboard(actorOf(req)!.userId);
  }

  @Post('org')
  @RequirePermission('LEARN_ORG_MANAGE' satisfies Permission)
  createOrg(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body(new ZodPipe(createOrgSchema)) body: z.output<typeof createOrgSchema>,
  ) {
    return this.org.createOrganisation(actorOf(req)!.userId, body, traceOf(res));
  }

  @Post('org/departments')
  @RequirePermission('LEARN_ORG_MANAGE' satisfies Permission)
  createDept(
    @Req() req: Request,
    @Body(new ZodPipe(deptSchema)) body: z.output<typeof deptSchema>,
  ) {
    return this.org.createDepartment(actorOf(req)!.userId, body);
  }

  @Post('org/batches')
  @RequirePermission('LEARN_ORG_MANAGE' satisfies Permission)
  createBatch(
    @Req() req: Request,
    @Body(new ZodPipe(batchSchema)) body: z.output<typeof batchSchema>,
  ) {
    return this.org.createBatch(actorOf(req)!.userId, body);
  }

  @Post('org/assignments')
  @RequirePermission('LEARN_ORG_MANAGE' satisfies Permission)
  assignCourse(
    @Req() req: Request,
    @Body(new ZodPipe(assignCourseSchema)) body: z.output<typeof assignCourseSchema>,
  ) {
    return this.org.assignCourse(actorOf(req)!.userId, body);
  }

  // --- CAREER BRIDGE (Learner-controlled portfolio settings) ---
  @Get('me/portfolio')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  portfolio(@Req() req: Request) {
    return this.bridge.getPortfolioAndSettings(actorOf(req)!.userId);
  }

  @Put('me/portfolio/settings')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  updatePortfolioSettings(
    @Req() req: Request,
    @Body(new ZodPipe(bridgeSettingsSchema)) body: z.output<typeof bridgeSettingsSchema>,
  ) {
    return this.bridge.updateSettings(actorOf(req)!.userId, body);
  }

  // --- U LEARN LAB ---
  @Get('lab/exercises')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  labExercises(@Req() req: Request) {
    return this.lab.listExercises(actorOf(req)!.userId);
  }

  @Get('lab/exercises/:id/submissions')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  labSubmissions(@Req() req: Request, @Param('id') id: string) {
    return this.lab.getSubmissions(assertUuid(id), actorOf(req)!.userId);
  }

  @Post('lab/exercises/:id/submissions')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  submitLab(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodPipe(labSubmitSchema)) body: z.output<typeof labSubmitSchema>,
  ) {
    return this.lab.saveSubmission(assertUuid(id), actorOf(req)!.userId, body);
  }

  // --- U LEARN LIVE ---
  @Get('live')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  listLive(@Req() req: Request) {
    return this.live.listSessions(actorOf(req)!.userId);
  }

  @Post('live/:id/register')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  registerLive(@Req() req: Request, @Param('id') id: string) {
    return this.live.register(assertUuid(id), actorOf(req)!.userId);
  }

  @Post('instructor/live')
  @RequirePermission('LEARN_INSTRUCT' satisfies Permission)
  createLive(
    @Req() req: Request,
    @Body(new ZodPipe(liveSessionSchema)) body: z.output<typeof liveSessionSchema>,
  ) {
    return this.live.createSession(actorOf(req)!.userId, body);
  }

  @Post('instructor/live/:id/attendance')
  @RequirePermission('LEARN_INSTRUCT' satisfies Permission)
  markAttendance(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodPipe(attendanceSchema)) body: z.output<typeof attendanceSchema>,
  ) {
    return this.live.markAttendance(actorOf(req)!.userId, assertUuid(id), body.userId, body.status);
  }

  // --- U LEARN COMMUNITY ---
  @Get('communities')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  listCommunities() {
    return this.community.listCommunities();
  }

  @Get('communities/:id/discussions')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  listDiscussions(@Req() req: Request, @Param('id') id: string) {
    return this.community.listDiscussions(assertUuid(id), actorOf(req)!.userId);
  }

  @Post('communities/:id/discussions')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  createDiscussion(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodPipe(discussionSchema)) body: z.output<typeof discussionSchema>,
  ) {
    return this.community.createDiscussion(assertUuid(id), actorOf(req)!.userId, body);
  }

  @Post('discussions/:id/replies')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  addReply(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodPipe(replySchema)) body: z.output<typeof replySchema>,
  ) {
    const actor = actorOf(req)!;
    const isInstructor = actor.permissions.has('LEARN_INSTRUCT');
    return this.community.addReply(assertUuid(id), actor.userId, body.body, isInstructor);
  }

  @Post('discussions/:id/like')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  toggleLike(@Req() req: Request, @Param('id') id: string) {
    return this.community.toggleLike(assertUuid(id), actorOf(req)!.userId);
  }

  @Post('community/reports')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  reportCommunity(
    @Req() req: Request,
    @Body(new ZodPipe(reportSchema)) body: z.output<typeof reportSchema>,
  ) {
    return this.community.reportContent(actorOf(req)!.userId, body);
  }

  @Get('admin/community-reports')
  @RequirePermission('LEARN_ADMIN_MANAGE' satisfies Permission)
  adminReports() {
    return this.community.adminListReports();
  }

  @Post('admin/community-reports/:id/moderate')
  @RequirePermission('LEARN_ADMIN_MANAGE' satisfies Permission)
  moderateReport(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('id') id: string,
    @Body(new ZodPipe(moderateReportSchema)) body: z.output<typeof moderateReportSchema>,
  ) {
    return this.community.adminModerateReport(
      actorOf(req)!.userId,
      assertUuid(id),
      body.action,
      body.notes,
      traceOf(res),
    );
  }
}
