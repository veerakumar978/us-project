import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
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
import { actorOf, RequirePermission, ZodPipe } from '../platform/index.js';
import { FreelanceMarketplaceService } from './marketplace.service.js';
import { currencySchema, optionalHttpsUrl, uuidSchema } from './validation.js';
import { FreelanceWorkService } from './work.service.js';

const traceOf = (response: Response) => String(response.locals.traceId);

const boolFlag = z
  .enum(['true', 'false'])
  .optional()
  .transform((v) => v === 'true');

const coverThemeSchema = z.enum(['teal', 'navy', 'sky', 'emerald', 'indigo']);

const freelancersQuerySchema = z.strictObject({
  q: z.string().trim().max(120).optional(),
  skillId: z.coerce.number().int().positive().optional(),
  availability: z.enum(['AVAILABLE', 'BUSY', 'UNAVAILABLE']).optional(),
  maxRateCents: z.coerce.number().int().positive().optional(),
});

const servicesQuerySchema = z.strictObject({
  q: z.string().trim().max(120).optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  freelancerId: uuidSchema.optional(),
  maxPriceCents: z.coerce.number().int().positive().optional(),
  maxDeliveryDays: z.coerce.number().int().positive().optional(),
  includeOwn: boolFlag,
});

const projectsQuerySchema = z.strictObject({
  q: z.string().trim().max(120).optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  skillId: z.coerce.number().int().positive().optional(),
  budgetType: z.enum(['FIXED', 'RANGE', 'NEGOTIABLE']).optional(),
  experienceLevel: z.enum(['ENTRY', 'MID', 'SENIOR']).optional(),
  workMode: z.enum(['REMOTE', 'ONSITE', 'HYBRID']).optional(),
  ownOnly: boolFlag,
});

const freelancerProfileSchema = z.strictObject({
  availability: z.enum(['AVAILABLE', 'BUSY', 'UNAVAILABLE']),
  availableFrom: z
    .union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.literal(''), z.null()])
    .optional()
    .transform((v) => (v ? v : null)),
  hourlyRateCents: z.number().int().positive().max(10_000_000).nullable().optional(),
  startingPriceCents: z.number().int().positive().max(100_000_000).nullable().optional(),
  currency: currencySchema,
  experienceLevel: z.enum(['ENTRY', 'MID', 'SENIOR']).default('MID'),
  preferredLanguage: z.string().trim().min(2).max(40).default('English'),
});

const packageSchema = z.strictObject({
  tier: z.enum(['BASIC', 'STANDARD', 'PREMIUM']),
  name: z.string().trim().min(2).max(60),
  priceCents: z.number().int().positive().max(100_000_000),
  currency: currencySchema,
  description: z.string().trim().min(5).max(400),
  deliverables: z.array(z.string().trim().min(2).max(120)).min(1).max(12),
  deliveryDays: z.number().int().min(1).max(365),
  revisions: z.number().int().min(0).max(20),
  extras: z.array(z.string().trim().min(2).max(120)).max(8).optional(),
});

const createServiceSchema = z.strictObject({
  categoryId: z.number().int().positive(),
  title: z.string().trim().min(4).max(120),
  subcategory: z.string().trim().max(80).nullable().optional(),
  description: z.string().trim().min(15).max(2500),
  coverTheme: coverThemeSchema.optional(),
  packages: z.array(packageSchema).min(1).max(3),
});

const serviceStatusSchema = z.strictObject({
  status: z.enum(['DRAFT', 'ACTIVE', 'PAUSED', 'ARCHIVED']),
});

const createPortfolioSchema = z.strictObject({
  categoryId: z.number().int().positive().nullable().optional(),
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(1500),
  tools: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  coverTheme: coverThemeSchema.optional(),
  liveUrl: optionalHttpsUrl,
  durationLabel: z.string().trim().max(60).nullable().optional(),
  roleLabel: z.string().trim().max(80).nullable().optional(),
  clientRef: z.string().trim().max(120).nullable().optional(),
});

const createProjectSchema = z.strictObject({
  categoryId: z.number().int().positive(),
  title: z.string().trim().min(5).max(140),
  description: z.string().trim().min(20).max(4000),
  budgetType: z.enum(['FIXED', 'RANGE', 'NEGOTIABLE']).default('FIXED'),
  budgetMinCents: z.number().int().positive().max(100_000_000).nullable().optional(),
  budgetMaxCents: z.number().int().positive().max(100_000_000).nullable().optional(),
  currency: currencySchema,
  deadline: z
    .union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.literal(''), z.null()])
    .optional()
    .transform((v) => (v ? v : null)),
  experienceLevel: z.enum(['ENTRY', 'MID', 'SENIOR']).default('MID'),
  workMode: z.enum(['REMOTE', 'ONSITE', 'HYBRID']).default('REMOTE'),
  locationNote: z.string().trim().max(120).nullable().optional(),
  skillIds: z.array(z.number().int().positive()).max(15).default([]),
  status: z.enum(['DRAFT', 'OPEN']).default('OPEN'),
});

const projectStatusSchema = z.strictObject({
  status: z.enum(['OPEN', 'REVIEWING', 'CANCELLED', 'CLOSED', 'COMPLETED']),
});

const createProposalSchema = z.strictObject({
  coverMessage: z.string().trim().min(15).max(2500),
  proposedPriceCents: z.number().int().positive().max(100_000_000),
  currency: currencySchema,
  deliveryDays: z.number().int().min(1).max(365),
  clarificationQuestions: z.string().trim().max(1000).nullable().optional(),
});

const proposalDecisionSchema = z.strictObject({
  status: z.enum(['SHORTLISTED', 'ACCEPTED', 'REJECTED', 'WITHDRAWN']),
});

const createHiringRequestSchema = z.strictObject({
  freelancerId: uuidSchema,
  serviceId: uuidSchema.nullable().optional(),
  packageId: uuidSchema.nullable().optional(),
  sourceEngagementId: uuidSchema.nullable().optional(),
  requirements: z.string().trim().min(10).max(2500),
  proposedPriceCents: z.number().int().positive().max(100_000_000),
  currency: currencySchema,
  deliveryDays: z.number().int().min(1).max(365),
  notes: z.string().trim().max(1000).nullable().optional(),
});

const hiringDecisionSchema = z.strictObject({
  status: z.enum(['ACCEPTED', 'REJECTED', 'REVISION_REQUESTED', 'CANCELLED']),
});

const requestQuotationSchema = z.strictObject({
  freelancerId: uuidSchema,
  serviceId: uuidSchema.nullable().optional(),
  requestNotes: z.string().trim().min(10).max(2500),
  budgetHintCents: z.number().int().positive().max(100_000_000).nullable().optional(),
  expectedDeadline: z
    .union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.literal(''), z.null()])
    .optional()
    .transform((v) => (v ? v : null)),
});

const updateQuotationSchema = z.strictObject({
  action: z.enum(['SEND', 'ACCEPT', 'REJECT', 'REQUEST_CHANGES']),
  title: z.string().trim().min(3).max(120).optional(),
  scope: z.string().trim().min(10).max(3000).optional(),
  totalCents: z.number().int().positive().max(100_000_000).optional(),
  currency: z.enum(['USD', 'INR']).optional(),
  deliveryDays: z.number().int().min(1).max(365).optional(),
  revisions: z.number().int().min(0).max(20).optional(),
  conditions: z.string().trim().max(1000).optional(),
});

const stageSchema = z.strictObject({
  stage: z.enum(['IN_PROGRESS', 'SUBMITTED', 'REVISION_REQUESTED', 'APPROVED', 'COMPLETED']),
});

const deliverableSchema = z.strictObject({
  title: z.string().trim().min(3).max(120),
  notes: z.string().trim().max(2000).optional(),
  externalUrl: optionalHttpsUrl,
});

const reviewDeliverableSchema = z.strictObject({
  status: z.enum(['APPROVED', 'REVISION_REQUESTED']),
  reviewerNote: z.string().trim().max(1000).optional(),
});

const ratingField = z.number().int().min(1).max(5);
const createReviewSchema = z.strictObject({
  commRating: ratingField,
  qualityRating: ratingField,
  deliveryRating: ratingField,
  profRating: ratingField,
  overallRating: ratingField,
  comment: z.string().trim().max(1500).optional(),
});

const toggleSavedSchema = z.strictObject({
  itemType: z.enum(['FREELANCER', 'PROJECT', 'SERVICE']),
  targetId: uuidSchema,
});

const reportSchema = z.strictObject({
  targetType: z.enum(['SERVICE', 'PROJECT', 'REVIEW', 'PROFILE']),
  targetId: uuidSchema,
  reason: z.enum(['SPAM', 'MISLEADING', 'INAPPROPRIATE', 'FRAUD', 'OTHER']),
  details: z.string().trim().max(1000).optional(),
});

@Controller('freelance')
export class FreelanceController {
  constructor(
    @Inject(FreelanceMarketplaceService) private readonly marketplace: FreelanceMarketplaceService,
    @Inject(FreelanceWorkService) private readonly work: FreelanceWorkService,
  ) {}

  @Get('categories')
  @RequirePermission('FREELANCE_BROWSE')
  categories() {
    return this.marketplace.listCategories();
  }

  @Get('dashboard')
  @RequirePermission('FREELANCE_BROWSE')
  dashboard(@Req() request: Request) {
    return this.marketplace.dashboardStats(actorOf(request)!.userId);
  }

  @Get('freelancers')
  @RequirePermission('FREELANCE_BROWSE')
  freelancers(
    @Req() request: Request,
    @Query(new ZodPipe(freelancersQuerySchema)) query: z.infer<typeof freelancersQuerySchema>,
  ) {
    return this.marketplace.searchFreelancers(actorOf(request)!.userId, query);
  }

  @Get('freelancers/:id')
  @RequirePermission('FREELANCE_BROWSE')
  freelancerDetail(@Req() request: Request, @Param('id', new ZodPipe(uuidSchema)) id: string) {
    return this.marketplace.getFreelancerDetail(actorOf(request)!.userId, id);
  }

  @Get('profile/me')
  @RequirePermission('FREELANCE_BROWSE')
  ownProfile(@Req() request: Request) {
    return this.work.getOwnFreelancerProfile(actorOf(request)!.userId);
  }

  @Put('profile/me')
  @RequirePermission('FREELANCE_SERVICE_WRITE')
  saveOwnProfile(
    @Req() request: Request,
    @Body(new ZodPipe(freelancerProfileSchema)) body: z.infer<typeof freelancerProfileSchema>,
  ) {
    return this.work.saveFreelancerProfile(actorOf(request)!.userId, body);
  }

  @Get('services')
  @RequirePermission('FREELANCE_BROWSE')
  services(
    @Req() request: Request,
    @Query(new ZodPipe(servicesQuerySchema)) query: z.infer<typeof servicesQuerySchema>,
  ) {
    return this.marketplace.listServices(actorOf(request)!.userId, query);
  }

  @Get('services/:id')
  @RequirePermission('FREELANCE_BROWSE')
  serviceDetail(@Req() request: Request, @Param('id', new ZodPipe(uuidSchema)) id: string) {
    return this.marketplace.getServiceDetail(actorOf(request)!.userId, id);
  }

  @Post('services')
  @RequirePermission('FREELANCE_SERVICE_WRITE')
  createService(
    @Req() request: Request,
    @Body(new ZodPipe(createServiceSchema)) body: z.infer<typeof createServiceSchema>,
  ) {
    return this.work.createService(actorOf(request)!.userId, body);
  }

  @Patch('services/:id/status')
  @RequirePermission('FREELANCE_SERVICE_WRITE')
  updateServiceStatus(
    @Req() request: Request,
    @Param('id', new ZodPipe(uuidSchema)) id: string,
    @Body(new ZodPipe(serviceStatusSchema)) body: z.infer<typeof serviceStatusSchema>,
  ) {
    return this.work.updateServiceStatus(actorOf(request)!.userId, id, body.status);
  }

  @Delete('services/:id')
  @HttpCode(204)
  @RequirePermission('FREELANCE_SERVICE_WRITE')
  async deleteService(@Req() request: Request, @Param('id', new ZodPipe(uuidSchema)) id: string) {
    await this.work.deleteService(actorOf(request)!.userId, id);
  }

  @Post('portfolio')
  @RequirePermission('FREELANCE_SERVICE_WRITE')
  createPortfolio(
    @Req() request: Request,
    @Body(new ZodPipe(createPortfolioSchema)) body: z.infer<typeof createPortfolioSchema>,
  ) {
    return this.work.createPortfolio(actorOf(request)!.userId, body);
  }

  @Delete('portfolio/:id')
  @HttpCode(204)
  @RequirePermission('FREELANCE_SERVICE_WRITE')
  async deletePortfolio(@Req() request: Request, @Param('id', new ZodPipe(uuidSchema)) id: string) {
    await this.work.deletePortfolio(actorOf(request)!.userId, id);
  }

  @Get('projects')
  @RequirePermission('FREELANCE_BROWSE')
  projects(
    @Req() request: Request,
    @Query(new ZodPipe(projectsQuerySchema)) query: z.infer<typeof projectsQuerySchema>,
  ) {
    return this.marketplace.listProjects(actorOf(request)!.userId, query);
  }

  @Get('projects/:id')
  @RequirePermission('FREELANCE_BROWSE')
  projectDetail(@Req() request: Request, @Param('id', new ZodPipe(uuidSchema)) id: string) {
    return this.marketplace.getProjectDetail(actorOf(request)!.userId, id);
  }

  @Post('projects')
  @RequirePermission('FREELANCE_PROJECT_WRITE')
  createProject(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body(new ZodPipe(createProjectSchema)) body: z.infer<typeof createProjectSchema>,
  ) {
    return this.work.createProject(actorOf(request)!.userId, body, traceOf(response));
  }

  @Patch('projects/:id/status')
  @RequirePermission('FREELANCE_PROJECT_WRITE')
  changeProjectStatus(
    @Req() request: Request,
    @Param('id', new ZodPipe(uuidSchema)) id: string,
    @Body(new ZodPipe(projectStatusSchema)) body: z.infer<typeof projectStatusSchema>,
  ) {
    return this.work.changeProjectStatus(actorOf(request)!.userId, id, body.status);
  }

  @Post('projects/:id/proposals')
  @RequirePermission('FREELANCE_PROPOSAL_WRITE')
  submitProposal(
    @Req() request: Request,
    @Param('id', new ZodPipe(uuidSchema)) projectId: string,
    @Body(new ZodPipe(createProposalSchema)) body: z.infer<typeof createProposalSchema>,
  ) {
    return this.work.submitProposal(actorOf(request)!.userId, projectId, body);
  }

  @Get('projects/:id/proposals')
  @RequirePermission('FREELANCE_PROJECT_WRITE')
  projectProposals(
    @Req() request: Request,
    @Param('id', new ZodPipe(uuidSchema)) projectId: string,
  ) {
    return this.work.listProjectProposals(actorOf(request)!.userId, projectId);
  }

  @Get('proposals/me')
  @RequirePermission('FREELANCE_PROPOSAL_WRITE')
  myProposals(@Req() request: Request) {
    return this.work.listMyProposals(actorOf(request)!.userId);
  }

  @Patch('proposals/:id/status')
  @RequirePermission('FREELANCE_BROWSE')
  decideProposal(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('id', new ZodPipe(uuidSchema)) id: string,
    @Body(new ZodPipe(proposalDecisionSchema)) body: z.infer<typeof proposalDecisionSchema>,
  ) {
    return this.work.decideProposal(actorOf(request)!.userId, id, body.status, traceOf(response));
  }

  @Post('hiring-requests')
  @RequirePermission('FREELANCE_HIRE')
  createHiringRequest(
    @Req() request: Request,
    @Body(new ZodPipe(createHiringRequestSchema)) body: z.infer<typeof createHiringRequestSchema>,
  ) {
    return this.work.createHiringRequest(actorOf(request)!.userId, body);
  }

  @Get('hiring-requests/me')
  @RequirePermission('FREELANCE_BROWSE')
  hiringRequests(@Req() request: Request) {
    return this.work.listHiringRequests(actorOf(request)!.userId);
  }

  @Patch('hiring-requests/:id/status')
  @RequirePermission('FREELANCE_BROWSE')
  decideHiringRequest(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('id', new ZodPipe(uuidSchema)) id: string,
    @Body(new ZodPipe(hiringDecisionSchema)) body: z.infer<typeof hiringDecisionSchema>,
  ) {
    return this.work.decideHiringRequest(
      actorOf(request)!.userId,
      id,
      body.status,
      traceOf(response),
    );
  }

  @Post('quotations')
  @RequirePermission('FREELANCE_HIRE')
  requestQuotation(
    @Req() request: Request,
    @Body(new ZodPipe(requestQuotationSchema)) body: z.infer<typeof requestQuotationSchema>,
  ) {
    return this.work.requestQuotation(actorOf(request)!.userId, body);
  }

  @Get('quotations/me')
  @RequirePermission('FREELANCE_BROWSE')
  quotations(@Req() request: Request) {
    return this.work.listQuotations(actorOf(request)!.userId);
  }

  @Patch('quotations/:id')
  @RequirePermission('FREELANCE_BROWSE')
  updateQuotation(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('id', new ZodPipe(uuidSchema)) id: string,
    @Body(new ZodPipe(updateQuotationSchema)) body: z.infer<typeof updateQuotationSchema>,
  ) {
    return this.work.updateQuotation(actorOf(request)!.userId, id, body, traceOf(response));
  }

  @Get('engagements')
  @RequirePermission('FREELANCE_BROWSE')
  engagements(@Req() request: Request) {
    return this.work.listEngagements(actorOf(request)!.userId);
  }

  @Get('engagements/:id')
  @RequirePermission('FREELANCE_BROWSE')
  engagementDetail(@Req() request: Request, @Param('id', new ZodPipe(uuidSchema)) id: string) {
    return this.work.getEngagementDetail(actorOf(request)!.userId, id);
  }

  @Patch('engagements/:id/stage')
  @RequirePermission('FREELANCE_BROWSE')
  changeEngagementStage(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('id', new ZodPipe(uuidSchema)) id: string,
    @Body(new ZodPipe(stageSchema)) body: z.infer<typeof stageSchema>,
  ) {
    return this.work.changeEngagementStage(
      actorOf(request)!.userId,
      id,
      body.stage,
      traceOf(response),
    );
  }

  @Post('engagements/:id/deliverables')
  @RequirePermission('FREELANCE_BROWSE')
  submitDeliverable(
    @Req() request: Request,
    @Param('id', new ZodPipe(uuidSchema)) id: string,
    @Body(new ZodPipe(deliverableSchema)) body: z.infer<typeof deliverableSchema>,
  ) {
    return this.work.submitDeliverable(actorOf(request)!.userId, id, body);
  }

  @Patch('deliverables/:id')
  @RequirePermission('FREELANCE_BROWSE')
  reviewDeliverable(
    @Req() request: Request,
    @Param('id', new ZodPipe(uuidSchema)) id: string,
    @Body(new ZodPipe(reviewDeliverableSchema)) body: z.infer<typeof reviewDeliverableSchema>,
  ) {
    return this.work.reviewDeliverable(
      actorOf(request)!.userId,
      id,
      body.status,
      body.reviewerNote,
    );
  }

  @Post('engagements/:id/reviews')
  @RequirePermission('FREELANCE_BROWSE')
  createReview(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('id', new ZodPipe(uuidSchema)) id: string,
    @Body(new ZodPipe(createReviewSchema)) body: z.infer<typeof createReviewSchema>,
  ) {
    return this.work.createReview(actorOf(request)!.userId, id, body, traceOf(response));
  }

  @Get('saved')
  @RequirePermission('FREELANCE_BROWSE')
  saved(@Req() request: Request) {
    return this.work.listSaved(actorOf(request)!.userId);
  }

  @Post('saved/toggle')
  @RequirePermission('FREELANCE_BROWSE')
  toggleSaved(
    @Req() request: Request,
    @Body(new ZodPipe(toggleSavedSchema)) body: z.infer<typeof toggleSavedSchema>,
  ) {
    return this.work.toggleSaved(actorOf(request)!.userId, body.itemType, body.targetId);
  }

  @Post('reports')
  @RequirePermission('FREELANCE_BROWSE')
  report(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body(new ZodPipe(reportSchema)) body: z.infer<typeof reportSchema>,
  ) {
    return this.work.report(actorOf(request)!.userId, body, traceOf(response));
  }
}
