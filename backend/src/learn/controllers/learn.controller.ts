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
import { actorOf, RequirePermission, ZodPipe } from '../../platform/index.js';
import { AcademyService } from '../academy/academy.service.js';
import { LearnAdminService } from '../admin/learn-admin.service.js';
import { assertUuid, optionalSafeUrl, optionalText } from '../common/validation.js';
import { CreatorService } from '../creator/creator.service.js';
import { LearnIntegrationsService } from '../integrations/adapters.js';

const traceOf = (response: Response) => String(response.locals.traceId);

const progressSchema = z.strictObject({
  status: z.enum(['IN_PROGRESS', 'COMPLETED']),
});

const reviewSchema = z.strictObject({
  rating: z.int().min(1).max(5),
  comment: optionalText(1500).optional(),
});

const saveItemSchema = z.strictObject({
  targetType: z.enum(['COURSE', 'RESOURCE']),
  targetId: z.guid(),
  note: optionalText(500).optional(),
});

const instructorProfileSchema = z.strictObject({
  bio: optionalText(2000).optional(),
  expertiseSummary: optionalText(400).optional(),
  qualifications: optionalText(1000).optional(),
  websiteUrl: optionalSafeUrl.optional(),
});

const courseSchema = z.strictObject({
  categoryId: z.int().positive().nullable().optional(),
  title: z.string().trim().min(3).max(160),
  subtitle: optionalText(240).optional(),
  description: z.string().trim().min(20).max(6000),
  languageCode: z.enum(['en', 'te', 'hi']).optional(),
  difficulty: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional(),
  courseType: z
    .enum([
      'VIDEO',
      'DOCUMENT',
      'TEXT',
      'RECORDED_CLASS',
      'INTERACTIVE',
      'EXTERNAL',
      'PRACTICAL',
      'PROJECT_BASED',
    ])
    .optional(),
  estimatedMinutes: z.int().min(5).max(20000).optional(),
  previewUrl: optionalSafeUrl.optional(),
  learningOutcomes: z.array(z.string().trim().min(2).max(240)).max(15).optional(),
  certificateEnabled: z.boolean().optional(),
  skillIds: z.array(z.int().positive()).max(20).optional(),
});

const moduleSchema = z.strictObject({
  title: z.string().trim().min(2).max(140),
  description: optionalText(1000).optional(),
});

const lessonSchema = z.strictObject({
  title: z.string().trim().min(2).max(160),
  lessonType: z
    .enum(['VIDEO', 'DOCUMENT', 'TEXT', 'RECORDED_CLASS', 'INTERACTIVE', 'EXTERNAL', 'PRACTICAL'])
    .optional(),
  contentText: optionalText(12000).optional(),
  mediaUrl: optionalSafeUrl.optional(),
  transcriptText: optionalText(12000).optional(),
  subtitleUrl: optionalSafeUrl.optional(),
  durationMinutes: z.int().min(1).max(600).optional(),
  isPreview: z.boolean().optional(),
});

const submitReviewSchema = z.strictObject({ notes: optionalText(1000).optional() });
const adminReviewCourseSchema = z.strictObject({
  decision: z.enum(['APPROVED', 'REJECTED']),
  reviewNotes: z.string().trim().min(3).max(1500),
});
const adminVerifyInstructorSchema = z.strictObject({
  status: z.enum(['VERIFIED', 'REJECTED', 'SUSPENDED']),
  notes: z.string().trim().min(3).max(1000),
});
const categorySchema = z.strictObject({
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(80),
  description: optionalText(400).optional(),
  parentId: z.int().positive().nullable().optional(),
});

@Controller('learn')
export class LearnController {
  constructor(
    @Inject(AcademyService) private readonly academy: AcademyService,
    @Inject(CreatorService) private readonly creator: CreatorService,
    @Inject(LearnAdminService) private readonly admin: LearnAdminService,
    @Inject(LearnIntegrationsService) private readonly integrations: LearnIntegrationsService,
  ) {}

  // --- Learner / Academy ---
  @Get('me/dashboard')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  dashboard(@Req() req: Request) {
    return this.academy.getLearnerDashboard(actorOf(req)!.userId);
  }

  @Get('integrations')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  integrationStatuses() {
    return { items: this.integrations.getStatuses() };
  }

  @Get('categories')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  categories() {
    return this.academy.listCategories();
  }

  @Get('courses')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  courses(@Req() req: Request, @Query() query: Record<string, unknown>) {
    return this.academy.searchCourses(query, actorOf(req)!.userId);
  }

  @Get('courses/:id')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  courseDetail(@Req() req: Request, @Param('id') id: string) {
    return this.academy.getCourseDetail(assertUuid(id), actorOf(req)!.userId);
  }

  @Post('courses/:id/enrol')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  enrol(@Req() req: Request, @Res({ passthrough: true }) res: Response, @Param('id') id: string) {
    return this.academy.enrol(assertUuid(id), actorOf(req)!.userId, traceOf(res));
  }

  @Post('courses/:id/reviews')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  review(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodPipe(reviewSchema)) body: z.output<typeof reviewSchema>,
  ) {
    return this.academy.addReview(
      assertUuid(id),
      actorOf(req)!.userId,
      body.rating,
      body.comment ?? null,
    );
  }

  @Get('me/enrolments')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  myEnrolments(@Req() req: Request) {
    return this.academy.listMyEnrolments(actorOf(req)!.userId);
  }

  @Put('enrolments/:enrolmentId/lessons/:lessonId/progress')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  updateProgress(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('enrolmentId') enrolmentId: string,
    @Param('lessonId') lessonId: string,
    @Body(new ZodPipe(progressSchema)) body: z.output<typeof progressSchema>,
  ) {
    return this.academy.updateLessonProgress(
      assertUuid(enrolmentId),
      assertUuid(lessonId),
      actorOf(req)!.userId,
      body.status,
      traceOf(res),
    );
  }

  @Get('resources')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  resources(@Req() req: Request, @Query() query: Record<string, unknown>) {
    return this.academy.listResources(query, actorOf(req)!.userId);
  }

  @Get('me/saved')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  saved(@Req() req: Request) {
    return this.academy.listSaved(actorOf(req)!.userId);
  }

  @Post('me/saved')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  saveItem(
    @Req() req: Request,
    @Body(new ZodPipe(saveItemSchema)) body: z.output<typeof saveItemSchema>,
  ) {
    return this.academy.saveItem(
      actorOf(req)!.userId,
      body.targetType,
      body.targetId,
      body.note ?? null,
    );
  }

  @Delete('me/saved/:targetType/:targetId')
  @RequirePermission('LEARN_STUDY' satisfies Permission)
  removeSaved(
    @Req() req: Request,
    @Param('targetType') targetType: string,
    @Param('targetId') targetId: string,
  ) {
    const kind = targetType === 'RESOURCE' ? 'RESOURCE' : 'COURSE';
    return this.academy.removeSaved(actorOf(req)!.userId, kind, assertUuid(targetId));
  }

  // --- Instructor / Creator Studio ---
  @Get('instructor/profile')
  @RequirePermission('LEARN_INSTRUCT' satisfies Permission)
  instructorProfile(@Req() req: Request) {
    return this.creator.getProfile(actorOf(req)!.userId);
  }

  @Put('instructor/profile')
  @RequirePermission('LEARN_INSTRUCT' satisfies Permission)
  updateInstructorProfile(
    @Req() req: Request,
    @Body(new ZodPipe(instructorProfileSchema)) body: z.output<typeof instructorProfileSchema>,
  ) {
    return this.creator.updateProfile(actorOf(req)!.userId, body);
  }

  @Get('instructor/dashboard')
  @RequirePermission('LEARN_INSTRUCT' satisfies Permission)
  instructorDashboard(@Req() req: Request) {
    return this.creator.getDashboard(actorOf(req)!.userId);
  }

  @Get('instructor/courses')
  @RequirePermission('LEARN_INSTRUCT' satisfies Permission)
  instructorCourses(@Req() req: Request) {
    return this.creator.listMyCourses(actorOf(req)!.userId);
  }

  @Post('instructor/courses')
  @RequirePermission('LEARN_INSTRUCT' satisfies Permission)
  createCourse(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body(new ZodPipe(courseSchema)) body: z.output<typeof courseSchema>,
  ) {
    return this.creator.createCourse(actorOf(req)!.userId, body, traceOf(res));
  }

  @Get('instructor/courses/:id')
  @RequirePermission('LEARN_INSTRUCT' satisfies Permission)
  ownedCourse(@Req() req: Request, @Param('id') id: string) {
    return this.creator.getOwnedCourse(actorOf(req)!.userId, assertUuid(id));
  }

  @Post('instructor/courses/:id/modules')
  @RequirePermission('LEARN_INSTRUCT' satisfies Permission)
  addModule(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodPipe(moduleSchema)) body: z.output<typeof moduleSchema>,
  ) {
    return this.creator.addModule(actorOf(req)!.userId, assertUuid(id), body);
  }

  @Post('instructor/modules/:moduleId/lessons')
  @RequirePermission('LEARN_INSTRUCT' satisfies Permission)
  addLesson(
    @Req() req: Request,
    @Param('moduleId') moduleId: string,
    @Body(new ZodPipe(lessonSchema)) body: z.output<typeof lessonSchema>,
  ) {
    return this.creator.addLesson(actorOf(req)!.userId, assertUuid(moduleId), body);
  }

  @Post('instructor/courses/:id/submit-review')
  @RequirePermission('LEARN_INSTRUCT' satisfies Permission)
  submitCourseReview(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('id') id: string,
    @Body(new ZodPipe(submitReviewSchema)) body: z.output<typeof submitReviewSchema>,
  ) {
    return this.creator.submitForReview(
      actorOf(req)!.userId,
      assertUuid(id),
      body.notes ?? null,
      traceOf(res),
    );
  }

  @Get('instructor/courses/:id/students')
  @RequirePermission('LEARN_INSTRUCT' satisfies Permission)
  courseStudents(@Req() req: Request, @Param('id') id: string) {
    return this.creator.listCourseStudents(actorOf(req)!.userId, assertUuid(id));
  }

  // --- Platform Administration (U LEARN) ---
  @Get('admin/overview')
  @RequirePermission('LEARN_ADMIN_MANAGE' satisfies Permission)
  adminOverview() {
    return this.admin.getOverview();
  }

  @Get('admin/publishing-requests')
  @RequirePermission('LEARN_ADMIN_MANAGE' satisfies Permission)
  pubRequests() {
    return this.admin.listPublishingRequests();
  }

  @Post('admin/publishing-requests/:id/review')
  @RequirePermission('LEARN_ADMIN_MANAGE' satisfies Permission)
  reviewPubRequest(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('id') id: string,
    @Body(new ZodPipe(adminReviewCourseSchema)) body: z.output<typeof adminReviewCourseSchema>,
  ) {
    return this.admin.reviewPublishingRequest(
      actorOf(req)!.userId,
      assertUuid(id),
      body,
      traceOf(res),
    );
  }

  @Get('admin/instructors')
  @RequirePermission('LEARN_ADMIN_MANAGE' satisfies Permission)
  instructors() {
    return this.admin.listInstructors();
  }

  @Post('admin/instructors/:userId/verify')
  @RequirePermission('LEARN_ADMIN_MANAGE' satisfies Permission)
  verifyInstructor(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('userId') userId: string,
    @Body(new ZodPipe(adminVerifyInstructorSchema))
    body: z.output<typeof adminVerifyInstructorSchema>,
  ) {
    return this.admin.verifyInstructor(
      actorOf(req)!.userId,
      assertUuid(userId),
      body,
      traceOf(res),
    );
  }

  @Post('admin/categories')
  @RequirePermission('LEARN_ADMIN_MANAGE' satisfies Permission)
  createCategory(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body(new ZodPipe(categorySchema)) body: z.output<typeof categorySchema>,
  ) {
    return this.admin.createCategory(actorOf(req)!.userId, body, traceOf(res));
  }

  @Get('admin/audit-logs')
  @RequirePermission('LEARN_ADMIN_MANAGE' satisfies Permission)
  auditLogs() {
    return this.admin.listAuditLogs();
  }
}
