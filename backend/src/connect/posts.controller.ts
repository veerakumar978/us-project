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
import { PostsService } from './posts.service.js';
import { optionalHttpsUrl, uuidSchema } from './validation.js';

const feedQuerySchema = z.strictObject({
  tab: z.enum(['for-you', 'following', 'latest']).default('for-you'),
  type: z.enum(['UPDATE', 'HELP_REQUEST', 'BUILD_UPDATE', 'RESOURCE_SHARE', 'REPOST']).optional(),
  helpStatus: z.enum(['OPEN', 'RESOLVED']).optional(),
  circleId: uuidSchema.optional(),
  authorId: uuidSchema.optional(),
  cursor: z.string().max(64).optional(),
  limit: z.coerce.number().int().min(1).max(30).default(15),
});

const createPostSchema = z.strictObject({
  postType: z
    .enum(['UPDATE', 'HELP_REQUEST', 'BUILD_UPDATE', 'RESOURCE_SHARE', 'REPOST'])
    .default('UPDATE'),
  body: z.string().trim().min(1, 'Write something to share.').max(2500),
  linkUrl: optionalHttpsUrl,
  linkTitle: z.string().trim().max(140).nullable().optional(),
  projectId: uuidSchema.nullable().optional(),
  circleId: uuidSchema.nullable().optional(),
  sharedPostId: uuidSchema.nullable().optional(),
  resourceId: uuidSchema.nullable().optional(),
});

const updatePostSchema = z.strictObject({
  body: z.string().trim().min(1).max(2500).optional(),
  linkUrl: optionalHttpsUrl,
  linkTitle: z.string().trim().max(140).nullable().optional(),
  helpStatus: z.enum(['OPEN', 'RESOLVED']).optional(),
  acceptedCommentId: uuidSchema.nullable().optional(),
});

const reactionSchema = z.strictObject({
  reactionType: z.enum(['LIKE', 'INSIGHTFUL', 'HELPFUL', 'CELEBRATE']).default('LIKE'),
});

const commentSchema = z.strictObject({
  body: z.string().trim().min(1, 'Write a comment before posting.').max(1200),
});

const traceOf = (response: Response) => String(response.locals.traceId);

@Controller('connect/posts')
export class PostsController {
  constructor(@Inject(PostsService) private readonly posts: PostsService) {}

  @Get()
  @RequirePermission('CONNECT_USE')
  list(
    @Req() request: Request,
    @Query(new ZodPipe(feedQuerySchema)) query: z.infer<typeof feedQuerySchema>,
  ) {
    return this.posts.listFeed(actorOf(request)!.userId, query);
  }

  @Get(':id')
  @RequirePermission('CONNECT_USE')
  getOne(@Req() request: Request, @Param('id', new ZodPipe(uuidSchema)) id: string) {
    return this.posts.getById(actorOf(request)!.userId, id);
  }

  @Post()
  @RequirePermission('CONNECT_POST_WRITE')
  create(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body(new ZodPipe(createPostSchema)) body: z.infer<typeof createPostSchema>,
  ) {
    return this.posts.create(actorOf(request)!.userId, body, traceOf(response));
  }

  @Patch(':id')
  @RequirePermission('CONNECT_POST_WRITE')
  update(
    @Req() request: Request,
    @Param('id', new ZodPipe(uuidSchema)) id: string,
    @Body(new ZodPipe(updatePostSchema)) body: z.infer<typeof updatePostSchema>,
  ) {
    return this.posts.update(actorOf(request)!.userId, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  @RequirePermission('CONNECT_POST_WRITE')
  async remove(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('id', new ZodPipe(uuidSchema)) id: string,
  ) {
    await this.posts.remove(actorOf(request)!.userId, id, traceOf(response));
  }

  @Put(':id/reaction')
  @RequirePermission('CONNECT_USE')
  react(
    @Req() request: Request,
    @Param('id', new ZodPipe(uuidSchema)) id: string,
    @Body(new ZodPipe(reactionSchema)) body: z.infer<typeof reactionSchema>,
  ) {
    return this.posts.react(actorOf(request)!.userId, id, body.reactionType);
  }

  @Delete(':id/reaction')
  @RequirePermission('CONNECT_USE')
  unreact(@Req() request: Request, @Param('id', new ZodPipe(uuidSchema)) id: string) {
    return this.posts.unreact(actorOf(request)!.userId, id);
  }

  @Get(':id/comments')
  @RequirePermission('CONNECT_USE')
  comments(@Req() request: Request, @Param('id', new ZodPipe(uuidSchema)) id: string) {
    return this.posts.listComments(actorOf(request)!.userId, id);
  }

  @Post(':id/comments')
  @RequirePermission('CONNECT_POST_WRITE')
  addComment(
    @Req() request: Request,
    @Param('id', new ZodPipe(uuidSchema)) id: string,
    @Body(new ZodPipe(commentSchema)) body: z.infer<typeof commentSchema>,
  ) {
    return this.posts.addComment(actorOf(request)!.userId, id, body.body);
  }

  @Delete(':id/comments/:commentId')
  @HttpCode(204)
  @RequirePermission('CONNECT_POST_WRITE')
  async deleteComment(
    @Req() request: Request,
    @Param('id', new ZodPipe(uuidSchema)) id: string,
    @Param('commentId', new ZodPipe(uuidSchema)) commentId: string,
  ) {
    await this.posts.deleteComment(actorOf(request)!.userId, id, commentId);
  }
}
