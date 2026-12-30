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
import { NetworkService } from './network.service.js';
import { uuidSchema } from './validation.js';

const peopleQuery = z.strictObject({
  q: z.string().trim().max(80).optional(),
  skillId: z.coerce.number().int().positive().optional(),
  page: z.coerce.number().int().min(1).max(20).default(1),
});

const requestsQuery = z.strictObject({
  direction: z.enum(['received', 'sent']).default('received'),
});

const sendRequestSchema = z.strictObject({ recipientId: uuidSchema });
const respondRequestSchema = z.strictObject({
  status: z.enum(['ACCEPTED', 'DECLINED', 'CANCELLED']),
});
const reportSchema = z.strictObject({
  targetType: z.enum(['POST', 'COMMENT', 'USER', 'COLLABORATION', 'SUBMISSION']),
  targetId: uuidSchema,
  reason: z.enum(['SPAM', 'HARASSMENT', 'MISINFORMATION', 'INAPPROPRIATE', 'OTHER']),
  details: z.string().trim().max(500).optional(),
});

const traceOf = (response: Response) => String(response.locals.traceId);

@Controller('connect')
export class NetworkController {
  constructor(@Inject(NetworkService) private readonly network: NetworkService) {}

  @Get('people')
  @RequirePermission('CONNECT_USE')
  search(
    @Req() request: Request,
    @Query(new ZodPipe(peopleQuery)) query: z.infer<typeof peopleQuery>,
  ) {
    return this.network.searchPeople(actorOf(request)!.userId, query);
  }

  @Get('people/:id/summary')
  @RequirePermission('CONNECT_USE')
  summary(@Req() request: Request, @Param('id', new ZodPipe(uuidSchema)) id: string) {
    return this.network.personSummary(actorOf(request)!.userId, id);
  }

  @Get('connections')
  @RequirePermission('CONNECT_USE')
  connections(@Req() request: Request) {
    return this.network.listConnections(actorOf(request)!.userId);
  }

  @Delete('connections/:userId')
  @HttpCode(204)
  @RequirePermission('CONNECT_USE')
  async removeConnection(
    @Req() request: Request,
    @Param('userId', new ZodPipe(uuidSchema)) userId: string,
  ) {
    await this.network.removeConnection(actorOf(request)!.userId, userId);
  }

  @Get('requests')
  @RequirePermission('CONNECT_USE')
  requests(
    @Req() request: Request,
    @Query(new ZodPipe(requestsQuery)) query: z.infer<typeof requestsQuery>,
  ) {
    return this.network.listRequests(actorOf(request)!.userId, query.direction);
  }

  @Post('requests')
  @RequirePermission('CONNECT_USE')
  sendRequest(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body(new ZodPipe(sendRequestSchema)) body: z.infer<typeof sendRequestSchema>,
  ) {
    return this.network.sendRequest(actorOf(request)!.userId, body.recipientId, traceOf(response));
  }

  @Patch('requests/:id')
  @RequirePermission('CONNECT_USE')
  respond(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('id', new ZodPipe(uuidSchema)) id: string,
    @Body(new ZodPipe(respondRequestSchema)) body: z.infer<typeof respondRequestSchema>,
  ) {
    return this.network.respondRequest(
      actorOf(request)!.userId,
      id,
      body.status,
      traceOf(response),
    );
  }

  @Get('follows')
  @RequirePermission('CONNECT_USE')
  follows(@Req() request: Request) {
    return this.network.listFollowing(actorOf(request)!.userId);
  }

  @Put('follows/:userId')
  @RequirePermission('CONNECT_USE')
  follow(@Req() request: Request, @Param('userId', new ZodPipe(uuidSchema)) userId: string) {
    return this.network.follow(actorOf(request)!.userId, userId);
  }

  @Delete('follows/:userId')
  @RequirePermission('CONNECT_USE')
  unfollow(@Req() request: Request, @Param('userId', new ZodPipe(uuidSchema)) userId: string) {
    return this.network.unfollow(actorOf(request)!.userId, userId);
  }

  @Put('blocks/:userId')
  @RequirePermission('CONNECT_USE')
  block(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('userId', new ZodPipe(uuidSchema)) userId: string,
  ) {
    return this.network.block(actorOf(request)!.userId, userId, traceOf(response));
  }

  @Delete('blocks/:userId')
  @RequirePermission('CONNECT_USE')
  unblock(@Req() request: Request, @Param('userId', new ZodPipe(uuidSchema)) userId: string) {
    return this.network.unblock(actorOf(request)!.userId, userId);
  }

  @Post('reports')
  @RequirePermission('CONNECT_USE')
  report(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body(new ZodPipe(reportSchema)) body: z.infer<typeof reportSchema>,
  ) {
    return this.network.report(actorOf(request)!.userId, body, traceOf(response));
  }
}
