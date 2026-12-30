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
import { CommunityService } from './community.service.js';
import { httpsUrl, optionalHttpsUrl, uuidSchema } from './validation.js';

const challengeQuery = z.strictObject({
  category: z.string().trim().max(60).optional(),
  difficulty: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional(),
});
const submitChallengeSchema = z.strictObject({
  submissionUrl: httpsUrl,
  description: z.string().trim().min(1).max(1200),
});
const feedbackSchema = z.strictObject({
  body: z.string().trim().min(1).max(800),
});

const collabQuery = z.strictObject({
  q: z.string().trim().max(80).optional(),
  category: z.string().trim().max(60).optional(),
  skillId: z.coerce.number().int().positive().optional(),
  status: z.enum(['OPEN', 'CLOSED']).optional(),
});
const createCollabSchema = z.strictObject({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(1).max(2000),
  category: z.string().trim().min(2).max(60),
  availabilityNote: z.string().trim().min(1).max(120),
  skillIds: z.array(z.number().int().positive()).max(10).default([]),
});
const updateCollabSchema = z.strictObject({
  title: z.string().trim().min(3).max(120).optional(),
  description: z.string().trim().min(1).max(2000).optional(),
  status: z.enum(['OPEN', 'CLOSED']).optional(),
});
const interestSchema = z.strictObject({
  message: z.string().trim().min(1, 'Write a short note on how you can help.').max(600),
});
const respondInterestSchema = z.strictObject({
  status: z.enum(['ACCEPTED', 'DECLINED', 'WITHDRAWN']),
});

const circleQuery = z.strictObject({ q: z.string().trim().max(80).optional() });
const savedQuery = z.strictObject({
  type: z.enum(['POST', 'CHALLENGE', 'COLLABORATION', 'RESOURCE', 'EXTERNAL_LINK']).optional(),
});
const saveItemSchema = z.strictObject({
  itemType: z.enum(['POST', 'CHALLENGE', 'COLLABORATION', 'RESOURCE', 'EXTERNAL_LINK']),
  targetId: uuidSchema.nullable().optional(),
  externalUrl: optionalHttpsUrl,
  title: z.string().trim().min(1).max(140),
  note: z.string().trim().max(400).nullable().optional(),
});

const traceOf = (response: Response) => String(response.locals.traceId);

@Controller('connect')
export class CommunityController {
  constructor(@Inject(CommunityService) private readonly community: CommunityService) {}

  /* ── Challenges ── */
  @Get('challenges')
  @RequirePermission('CONNECT_USE')
  challenges(
    @Req() request: Request,
    @Query(new ZodPipe(challengeQuery)) query: z.infer<typeof challengeQuery>,
  ) {
    return this.community.listChallenges(actorOf(request)!.userId, query);
  }

  @Get('challenges/:id')
  @RequirePermission('CONNECT_USE')
  challenge(@Req() request: Request, @Param('id', new ZodPipe(uuidSchema)) id: string) {
    return this.community.getChallenge(actorOf(request)!.userId, id);
  }

  @Post('challenges/:id/join')
  @RequirePermission('CONNECT_USE')
  joinChallenge(@Req() request: Request, @Param('id', new ZodPipe(uuidSchema)) id: string) {
    return this.community.joinChallenge(actorOf(request)!.userId, id);
  }

  @Post('challenges/:id/submissions')
  @RequirePermission('CONNECT_POST_WRITE')
  submitChallenge(
    @Req() request: Request,
    @Param('id', new ZodPipe(uuidSchema)) id: string,
    @Body(new ZodPipe(submitChallengeSchema)) body: z.infer<typeof submitChallengeSchema>,
  ) {
    return this.community.submitChallenge(actorOf(request)!.userId, id, body);
  }

  @Post('submissions/:id/feedback')
  @RequirePermission('CONNECT_POST_WRITE')
  feedback(
    @Req() request: Request,
    @Param('id', new ZodPipe(uuidSchema)) id: string,
    @Body(new ZodPipe(feedbackSchema)) body: z.infer<typeof feedbackSchema>,
  ) {
    return this.community.addSubmissionFeedback(actorOf(request)!.userId, id, body.body);
  }

  @Get('users/:userId/completed-challenges')
  @RequirePermission('CONNECT_USE')
  completed(@Param('userId', new ZodPipe(uuidSchema)) userId: string) {
    return this.community.completedChallengesOf(userId);
  }

  /* ── Collaboration ── */
  @Get('collaborations')
  @RequirePermission('CONNECT_USE')
  collabs(
    @Req() request: Request,
    @Query(new ZodPipe(collabQuery)) query: z.infer<typeof collabQuery>,
  ) {
    return this.community.listCollaborations(actorOf(request)!.userId, query);
  }

  @Get('collaborations/:id')
  @RequirePermission('CONNECT_USE')
  collab(@Req() request: Request, @Param('id', new ZodPipe(uuidSchema)) id: string) {
    return this.community.getCollaboration(actorOf(request)!.userId, id);
  }

  @Post('collaborations')
  @RequirePermission('CONNECT_POST_WRITE')
  createCollab(
    @Req() request: Request,
    @Body(new ZodPipe(createCollabSchema)) body: z.infer<typeof createCollabSchema>,
  ) {
    return this.community.createCollaboration(actorOf(request)!.userId, body);
  }

  @Patch('collaborations/:id')
  @RequirePermission('CONNECT_POST_WRITE')
  updateCollab(
    @Req() request: Request,
    @Param('id', new ZodPipe(uuidSchema)) id: string,
    @Body(new ZodPipe(updateCollabSchema)) body: z.infer<typeof updateCollabSchema>,
  ) {
    return this.community.updateCollaboration(actorOf(request)!.userId, id, body);
  }

  @Delete('collaborations/:id')
  @HttpCode(204)
  @RequirePermission('CONNECT_POST_WRITE')
  async deleteCollab(@Req() request: Request, @Param('id', new ZodPipe(uuidSchema)) id: string) {
    await this.community.deleteCollaboration(actorOf(request)!.userId, id);
  }

  @Post('collaborations/:id/interests')
  @RequirePermission('CONNECT_POST_WRITE')
  expressInterest(
    @Req() request: Request,
    @Param('id', new ZodPipe(uuidSchema)) id: string,
    @Body(new ZodPipe(interestSchema)) body: z.infer<typeof interestSchema>,
  ) {
    return this.community.expressInterest(actorOf(request)!.userId, id, body.message);
  }

  @Patch('collaborations/:id/interests/:interestId')
  @RequirePermission('CONNECT_USE')
  respondInterest(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('id', new ZodPipe(uuidSchema)) id: string,
    @Param('interestId', new ZodPipe(uuidSchema)) interestId: string,
    @Body(new ZodPipe(respondInterestSchema)) body: z.infer<typeof respondInterestSchema>,
  ) {
    return this.community.respondInterest(
      actorOf(request)!.userId,
      id,
      interestId,
      body.status,
      traceOf(response),
    );
  }

  /* ── U Circles ── */
  @Get('circles')
  @RequirePermission('CONNECT_USE')
  circles(
    @Req() request: Request,
    @Query(new ZodPipe(circleQuery)) query: z.infer<typeof circleQuery>,
  ) {
    return this.community.listCircles(actorOf(request)!.userId, query.q);
  }

  @Get('circles/:id')
  @RequirePermission('CONNECT_USE')
  circle(@Req() request: Request, @Param('id', new ZodPipe(uuidSchema)) id: string) {
    return this.community.getCircle(actorOf(request)!.userId, id);
  }

  @Put('circles/:id/membership')
  @RequirePermission('CONNECT_USE')
  joinCircle(@Req() request: Request, @Param('id', new ZodPipe(uuidSchema)) id: string) {
    return this.community.joinCircle(actorOf(request)!.userId, id);
  }

  @Delete('circles/:id/membership')
  @RequirePermission('CONNECT_USE')
  leaveCircle(@Req() request: Request, @Param('id', new ZodPipe(uuidSchema)) id: string) {
    return this.community.leaveCircle(actorOf(request)!.userId, id);
  }

  /* ── Opportunities ── */
  @Get('opportunities')
  @RequirePermission('CONNECT_USE')
  opportunities(@Req() request: Request) {
    return this.community.listOpportunities(actorOf(request)!.userId);
  }

  /* ── Saved Items ── */
  @Get('saved')
  @RequirePermission('CONNECT_USE')
  saved(
    @Req() request: Request,
    @Query(new ZodPipe(savedQuery)) query: z.infer<typeof savedQuery>,
  ) {
    return this.community.listSaved(actorOf(request)!.userId, query.type);
  }

  @Post('saved')
  @RequirePermission('CONNECT_USE')
  saveItem(
    @Req() request: Request,
    @Body(new ZodPipe(saveItemSchema)) body: z.infer<typeof saveItemSchema>,
  ) {
    return this.community.saveItem(actorOf(request)!.userId, body);
  }

  @Delete('saved/:id')
  @HttpCode(204)
  @RequirePermission('CONNECT_USE')
  async deleteSaved(@Req() request: Request, @Param('id', new ZodPipe(uuidSchema)) id: string) {
    await this.community.deleteSaved(actorOf(request)!.userId, id);
  }
}
