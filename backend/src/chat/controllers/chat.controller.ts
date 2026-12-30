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
import { ChatAdminService } from '../admin/chat-admin.service.js';
import { ChatCollabService } from '../collaboration/chat-collab.service.js';
import { assertUuid, optionalSafeLinkUrl, optionalText } from '../common/validation.js';
import { ChatContextAdapter } from '../integrations/chat-context.adapter.js';
import { ChatMeetingsService } from '../meetings/chat-meetings.service.js';
import { ChatMessagingService } from '../messaging/chat-messaging.service.js';
import { ChatEventsService } from '../realtime/chat-events.service.js';

const traceOf = (response: Response) => String(response.locals.traceId);

const contextSchema = z
  .strictObject({
    module: z
      .enum(['U_LEARN', 'U_CAREER', 'U_FREELANCING', 'U_CONNECT', 'ORGANISATION'])
      .optional(),
    type: z.string().trim().max(60).optional(),
    id: z.string().trim().max(120).optional(),
    title: z.string().trim().max(200).optional(),
    status: z.string().trim().max(60).optional(),
    url: optionalSafeLinkUrl.optional(),
  })
  .nullable()
  .optional();

const directSchema = z.strictObject({
  peerUserId: z.guid(),
  context: contextSchema,
});

const requestDecisionSchema = z.strictObject({
  decision: z.enum(['ACCEPTED', 'DECLINED']),
});

const createSpaceSchema = z.strictObject({
  kind: z.enum(['GROUP', 'WORKROOM', 'CHANNEL']),
  title: z.string().trim().min(2).max(140),
  description: optionalText(1500).optional(),
  workroomType: z
    .enum(['PROJECT', 'FREELANCE', 'LEARNING', 'HIRING', 'ORGANISATION', 'PROFESSIONAL'])
    .nullable()
    .optional(),
  channelVisibility: z.enum(['PUBLIC', 'PRIVATE', 'INVITE_ONLY']).nullable().optional(),
  memberIds: z.array(z.guid()).max(50).optional(),
  context: contextSchema,
});

const convPrefsSchema = z.strictObject({
  isMuted: z.boolean().optional(),
  isArchived: z.boolean().optional(),
  isPinned: z.boolean().optional(),
  isStarred: z.boolean().optional(),
  isImportant: z.boolean().optional(),
});

const memberSchema = z.strictObject({
  userId: z.guid(),
  role: z.enum(['ADMIN', 'MODERATOR', 'MEMBER']),
});

const sendMsgSchema = z.strictObject({
  clientId: z.string().trim().min(4).max(100),
  body: z.string().trim().min(1).max(8000),
  messageType: z.enum(['TEXT', 'FILE', 'ACTION', 'ANNOUNCEMENT', 'POLL', 'SYSTEM']).optional(),
  replyToId: z.guid().nullable().optional(),
  forwardedFromId: z.guid().nullable().optional(),
});

const editMsgSchema = z.strictObject({ body: z.string().trim().min(1).max(8000) });
const reactionSchema = z.strictObject({ emoji: z.string().trim().min(1).max(16) });
const readSchema = z.strictObject({ messageId: z.guid().optional() });

const pollSchema = z.strictObject({
  question: z.string().trim().min(4).max(300),
  options: z.array(z.string().trim().min(1).max(120)).min(2).max(8),
});
const voteSchema = z.strictObject({ optionIndex: z.int().min(0).max(7) });

const taskSchema = z.strictObject({
  title: z.string().trim().min(2).max(180),
  description: optionalText(1500).optional(),
  dueDate: optionalText(20).optional(),
});
const taskStatusSchema = z.strictObject({
  status: z.enum(['OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']),
});

const actionMsgSchema = z.strictObject({
  actionType: z.enum([
    'TASK',
    'MEETING_INVITE',
    'APPOINTMENT',
    'APPROVAL',
    'POLL',
    'DEADLINE',
    'EVENT',
    'DOC_REVIEW',
    'MILESTONE',
  ]),
  title: z.string().trim().min(3).max(180),
  details: optionalText(2000).optional(),
  dueAt: optionalText(40).optional(),
});
const actionRespSchema = z.strictObject({
  response: z.enum(['ACCEPTED', 'REJECTED', 'COMPLETED']),
  note: optionalText(500).optional(),
});

const uploadSchema = z.strictObject({
  fileName: z.string().trim().min(1).max(200),
  mimeType: z.string().trim().min(3).max(120),
  contentBase64: z.string().min(1).max(7_500_000),
});

const meetingSchema = z.strictObject({
  conversationId: z.guid().nullable().optional(),
  title: z.string().trim().min(3).max(180),
  description: optionalText(2000).optional(),
  startsAt: z.string().trim().min(10).max(60),
  endsAt: z.string().trim().min(10).max(60),
  timezone: z.string().trim().max(60).optional(),
  meetingUrl: optionalSafeLinkUrl.optional(),
  participantIds: z.array(z.guid()).max(50).optional(),
});
const rsvpSchema = z.strictObject({ status: z.enum(['ACCEPTED', 'DECLINED']) });

const callSchema = z.strictObject({
  conversationId: z.guid(),
  callType: z.enum(['AUDIO', 'VIDEO']),
});
const callActionSchema = z.strictObject({ action: z.enum(['ACCEPT', 'DECLINE', 'END']) });

const privacySchema = z.strictObject({
  showOnline: z.boolean(),
  showLastSeen: z.boolean(),
  sendReadReceipts: z.boolean(),
  sendTypingIndicators: z.boolean(),
  allowMessageRequests: z.boolean(),
  allowGroupInvites: z.boolean(),
});

const notifPrefsSchema = z.strictObject({
  directMessages: z.boolean(),
  mentions: z.boolean(),
  groupInvites: z.boolean(),
  workroomUpdates: z.boolean(),
  channelPosts: z.boolean(),
  actionRequests: z.boolean(),
  meetingReminders: z.boolean(),
});

const presenceSchema = z.strictObject({ status: z.enum(['ONLINE', 'AWAY', 'OFFLINE']) });
const blockSchema = z.strictObject({
  blockedUserId: z.guid(),
  reason: optionalText(400).optional(),
});

const reportSchema = z.strictObject({
  targetType: z.enum(['MESSAGE', 'USER', 'GROUP', 'CHANNEL', 'WORKROOM']),
  targetId: z.guid(),
  reason: z.string().trim().min(5).max(1000),
  reportedExcerpt: optionalText(1000).optional(),
});

const moderateSchema = z.strictObject({
  action: z.enum([
    'DISMISSED',
    'MESSAGE_HIDDEN',
    'MEMBER_RESTRICTED',
    'CONVERSATION_ARCHIVED',
    'WARNING_ISSUED',
  ]),
  notes: z.string().trim().min(3).max(1000),
});

@Controller('chat')
export class ChatController {
  constructor(
    @Inject(ChatMessagingService) private readonly messaging: ChatMessagingService,
    @Inject(ChatCollabService) private readonly collab: ChatCollabService,
    @Inject(ChatMeetingsService) private readonly meetings: ChatMeetingsService,
    @Inject(ChatAdminService) private readonly admin: ChatAdminService,
    @Inject(ChatEventsService) private readonly events: ChatEventsService,
    @Inject(ChatContextAdapter) private readonly context: ChatContextAdapter,
  ) {}

  // --- Authenticated SSE Realtime Stream ---
  @Get('events')
  @RequirePermission('CHAT_USE' satisfies Permission)
  stream(@Req() req: Request, @Res() res: Response): void {
    const userId = actorOf(req)!.userId;
    const unsubscribe = this.events.subscribe(userId, res);
    req.on('close', () => unsubscribe());
  }

  @Get('integrations')
  @RequirePermission('CHAT_USE' satisfies Permission)
  integrations() {
    return { items: this.context.getIntegrationStatuses() };
  }

  // --- Home & Directory ---
  @Get('home')
  @RequirePermission('CHAT_USE' satisfies Permission)
  home(@Req() req: Request) {
    return this.messaging.getHomeSummary(actorOf(req)!.userId);
  }

  @Get('directory')
  @RequirePermission('CHAT_USE' satisfies Permission)
  directory(@Req() req: Request, @Query('q') q?: string) {
    return this.messaging.listDirectory(actorOf(req)!.userId, q);
  }

  // --- Conversations (Direct, Group, Workroom, Channel) ---
  @Get('conversations')
  @RequirePermission('CHAT_USE' satisfies Permission)
  conversations(@Req() req: Request, @Query() query: Record<string, unknown>) {
    return this.messaging.listConversations(actorOf(req)!.userId, query);
  }

  @Post('conversations/direct')
  @RequirePermission('CHAT_USE' satisfies Permission)
  startDirect(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body(new ZodPipe(directSchema)) body: z.output<typeof directSchema>,
  ) {
    const ctx = body.context?.module
      ? {
          module: body.context.module,
          type: body.context.type,
          id: body.context.id,
          title: body.context.title,
          status: body.context.status,
          url: body.context.url ?? undefined,
        }
      : null;
    return this.messaging.createOrFindDirect(
      actorOf(req)!.userId,
      body.peerUserId,
      ctx,
      traceOf(res),
    );
  }

  @Post('conversations')
  @RequirePermission('CHAT_USE' satisfies Permission)
  createSpace(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body(new ZodPipe(createSpaceSchema)) body: z.output<typeof createSpaceSchema>,
  ) {
    const ctx = body.context?.module
      ? {
          module: body.context.module,
          type: body.context.type,
          id: body.context.id,
          title: body.context.title,
          status: body.context.status,
          url: body.context.url ?? undefined,
        }
      : null;
    return this.messaging.createGroupOrSpace(
      actorOf(req)!.userId,
      { ...body, context: ctx },
      traceOf(res),
    );
  }

  @Get('conversations/:id')
  @RequirePermission('CHAT_USE' satisfies Permission)
  conversationDetail(@Req() req: Request, @Param('id') id: string) {
    return this.messaging.getConversationDetail(assertUuid(id), actorOf(req)!.userId);
  }

  @Post('conversations/:id/request')
  @RequirePermission('CHAT_USE' satisfies Permission)
  respondRequest(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodPipe(requestDecisionSchema)) body: z.output<typeof requestDecisionSchema>,
  ) {
    return this.messaging.respondRequest(assertUuid(id), actorOf(req)!.userId, body.decision);
  }

  @Put('conversations/:id/prefs')
  @RequirePermission('CHAT_USE' satisfies Permission)
  updatePrefs(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodPipe(convPrefsSchema)) body: z.output<typeof convPrefsSchema>,
  ) {
    return this.messaging.updateConversationPrefs(assertUuid(id), actorOf(req)!.userId, body);
  }

  @Post('conversations/:id/members')
  @RequirePermission('CHAT_USE' satisfies Permission)
  addMember(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('id') id: string,
    @Body(new ZodPipe(memberSchema)) body: z.output<typeof memberSchema>,
  ) {
    return this.messaging.addOrUpdateMember(
      assertUuid(id),
      actorOf(req)!.userId,
      body.userId,
      body.role,
      traceOf(res),
    );
  }

  @Delete('conversations/:id/members/:userId')
  @RequirePermission('CHAT_USE' satisfies Permission)
  removeMember(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('id') id: string,
    @Param('userId') userId: string,
  ) {
    return this.messaging.removeMember(
      assertUuid(id),
      actorOf(req)!.userId,
      assertUuid(userId),
      traceOf(res),
    );
  }

  // --- Messages ---
  @Get('conversations/:id/messages')
  @RequirePermission('CHAT_USE' satisfies Permission)
  listMessages(@Req() req: Request, @Param('id') id: string, @Query('limit') limit?: string) {
    return this.messaging.listMessages(
      assertUuid(id),
      actorOf(req)!.userId,
      limit ? Number(limit) : 50,
    );
  }

  @Post('conversations/:id/messages')
  @RequirePermission('CHAT_USE' satisfies Permission)
  sendMessage(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodPipe(sendMsgSchema)) body: z.output<typeof sendMsgSchema>,
  ) {
    return this.messaging.sendMessage(assertUuid(id), actorOf(req)!.userId, body);
  }

  @Put('messages/:messageId')
  @RequirePermission('CHAT_USE' satisfies Permission)
  editMessage(
    @Req() req: Request,
    @Param('messageId') messageId: string,
    @Body(new ZodPipe(editMsgSchema)) body: z.output<typeof editMsgSchema>,
  ) {
    return this.messaging.editMessage(assertUuid(messageId), actorOf(req)!.userId, body.body);
  }

  @Delete('messages/:messageId')
  @RequirePermission('CHAT_USE' satisfies Permission)
  deleteMessage(@Req() req: Request, @Param('messageId') messageId: string) {
    return this.messaging.deleteMessage(assertUuid(messageId), actorOf(req)!.userId);
  }

  @Post('messages/:messageId/reactions')
  @RequirePermission('CHAT_USE' satisfies Permission)
  react(
    @Req() req: Request,
    @Param('messageId') messageId: string,
    @Body(new ZodPipe(reactionSchema)) body: z.output<typeof reactionSchema>,
  ) {
    return this.messaging.toggleReaction(assertUuid(messageId), actorOf(req)!.userId, body.emoji);
  }

  @Post('messages/:messageId/pin')
  @RequirePermission('CHAT_USE' satisfies Permission)
  pin(@Req() req: Request, @Param('messageId') messageId: string) {
    return this.messaging.togglePin(assertUuid(messageId), actorOf(req)!.userId);
  }

  @Post('messages/:messageId/save')
  @RequirePermission('CHAT_USE' satisfies Permission)
  saveMsg(@Req() req: Request, @Param('messageId') messageId: string) {
    return this.messaging.toggleSave(assertUuid(messageId), actorOf(req)!.userId);
  }

  @Get('saved')
  @RequirePermission('CHAT_USE' satisfies Permission)
  saved(@Req() req: Request) {
    return this.messaging.listSavedMessages(actorOf(req)!.userId);
  }

  @Post('conversations/:id/read')
  @RequirePermission('CHAT_USE' satisfies Permission)
  read(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodPipe(readSchema)) body: z.output<typeof readSchema>,
  ) {
    return this.messaging.markRead(assertUuid(id), actorOf(req)!.userId, body.messageId);
  }

  @Post('conversations/:id/typing')
  @RequirePermission('CHAT_USE' satisfies Permission)
  typing(@Req() req: Request, @Param('id') id: string) {
    return this.messaging.emitTyping(assertUuid(id), actorOf(req)!.userId);
  }

  // --- Channels & Polls ---
  @Get('channels/discover')
  @RequirePermission('CHAT_USE' satisfies Permission)
  discoverChannels(@Req() req: Request) {
    return this.collab.discoverChannels(actorOf(req)!.userId);
  }

  @Post('channels/:id/join')
  @RequirePermission('CHAT_USE' satisfies Permission)
  joinChannel(@Req() req: Request, @Param('id') id: string) {
    return this.collab.joinChannel(assertUuid(id), actorOf(req)!.userId);
  }

  @Post('conversations/:id/polls')
  @RequirePermission('CHAT_USE' satisfies Permission)
  createPoll(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodPipe(pollSchema)) body: z.output<typeof pollSchema>,
  ) {
    return this.collab.createPoll(assertUuid(id), actorOf(req)!.userId, body);
  }

  @Post('polls/:pollId/vote')
  @RequirePermission('CHAT_USE' satisfies Permission)
  votePoll(
    @Req() req: Request,
    @Param('pollId') pollId: string,
    @Body(new ZodPipe(voteSchema)) body: z.output<typeof voteSchema>,
  ) {
    return this.collab.votePoll(assertUuid(pollId), actorOf(req)!.userId, body.optionIndex);
  }

  // --- Workroom Tasks ---
  @Post('conversations/:id/tasks')
  @RequirePermission('CHAT_USE' satisfies Permission)
  createTask(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodPipe(taskSchema)) body: z.output<typeof taskSchema>,
  ) {
    return this.collab.createWorkroomTask(assertUuid(id), actorOf(req)!.userId, body);
  }

  @Put('tasks/:taskId')
  @RequirePermission('CHAT_USE' satisfies Permission)
  updateTask(
    @Req() req: Request,
    @Param('taskId') taskId: string,
    @Body(new ZodPipe(taskStatusSchema)) body: z.output<typeof taskStatusSchema>,
  ) {
    return this.collab.updateWorkroomTask(assertUuid(taskId), actorOf(req)!.userId, body.status);
  }

  // --- Structured Action Messages ---
  @Post('conversations/:id/actions')
  @RequirePermission('CHAT_USE' satisfies Permission)
  createAction(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodPipe(actionMsgSchema)) body: z.output<typeof actionMsgSchema>,
  ) {
    return this.collab.createActionMessage(assertUuid(id), actorOf(req)!.userId, body);
  }

  @Post('actions/:actionId/respond')
  @RequirePermission('CHAT_USE' satisfies Permission)
  respondAction(
    @Req() req: Request,
    @Param('actionId') actionId: string,
    @Body(new ZodPipe(actionRespSchema)) body: z.output<typeof actionRespSchema>,
  ) {
    return this.collab.respondAction(
      assertUuid(actionId),
      actorOf(req)!.userId,
      body.response,
      body.note ?? null,
    );
  }

  // --- File Vault ---
  @Get('files')
  @RequirePermission('CHAT_USE' satisfies Permission)
  vault(@Req() req: Request, @Query('q') q?: string) {
    return this.collab.listFileVault(actorOf(req)!.userId, q);
  }

  @Post('conversations/:id/files')
  @RequirePermission('CHAT_USE' satisfies Permission)
  upload(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('id') id: string,
    @Body(new ZodPipe(uploadSchema)) body: z.output<typeof uploadSchema>,
  ) {
    return this.collab.uploadAttachment(assertUuid(id), actorOf(req)!.userId, body, traceOf(res));
  }

  @Get('files/:fileId/download')
  @RequirePermission('CHAT_USE' satisfies Permission)
  async download(
    @Req() req: Request,
    @Res() res: Response,
    @Param('fileId') fileId: string,
  ): Promise<void> {
    const file = await this.collab.readAttachmentForDownload(
      assertUuid(fileId),
      actorOf(req)!.userId,
    );
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', `attachment; filename="${file.fileName}"`);
    res.send(file.data);
  }

  @Delete('files/:fileId')
  @RequirePermission('CHAT_USE' satisfies Permission)
  deleteFile(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('fileId') fileId: string,
  ) {
    return this.collab.deleteAttachment(assertUuid(fileId), actorOf(req)!.userId, traceOf(res));
  }

  // --- Global Authorised Search ---
  @Get('search')
  @RequirePermission('CHAT_USE' satisfies Permission)
  search(@Req() req: Request, @Query('q') q?: string) {
    return this.collab.searchAll(actorOf(req)!.userId, q ?? '');
  }

  // --- Meetings & Call Signaling ---
  @Get('meetings')
  @RequirePermission('CHAT_USE' satisfies Permission)
  listMeetings(@Req() req: Request) {
    return this.meetings.listMeetings(actorOf(req)!.userId);
  }

  @Post('meetings')
  @RequirePermission('CHAT_USE' satisfies Permission)
  createMeeting(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body(new ZodPipe(meetingSchema)) body: z.output<typeof meetingSchema>,
  ) {
    return this.meetings.createMeeting(actorOf(req)!.userId, body, traceOf(res));
  }

  @Post('meetings/:id/rsvp')
  @RequirePermission('CHAT_USE' satisfies Permission)
  rsvp(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodPipe(rsvpSchema)) body: z.output<typeof rsvpSchema>,
  ) {
    return this.meetings.rsvpMeeting(assertUuid(id), actorOf(req)!.userId, body.status);
  }

  @Post('meetings/:id/cancel')
  @RequirePermission('CHAT_USE' satisfies Permission)
  cancelMeeting(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('id') id: string,
  ) {
    return this.meetings.cancelMeeting(assertUuid(id), actorOf(req)!.userId, traceOf(res));
  }

  @Get('calls')
  @RequirePermission('CHAT_USE' satisfies Permission)
  calls(@Req() req: Request) {
    return this.meetings.listCallHistory(actorOf(req)!.userId);
  }

  @Post('calls')
  @RequirePermission('CHAT_USE' satisfies Permission)
  startCall(@Req() req: Request, @Body(new ZodPipe(callSchema)) body: z.output<typeof callSchema>) {
    return this.meetings.startCall(body.conversationId, actorOf(req)!.userId, body.callType);
  }

  @Post('calls/:callId/state')
  @RequirePermission('CHAT_USE' satisfies Permission)
  callState(
    @Req() req: Request,
    @Param('callId') callId: string,
    @Body(new ZodPipe(callActionSchema)) body: z.output<typeof callActionSchema>,
  ) {
    return this.meetings.updateCallState(assertUuid(callId), actorOf(req)!.userId, body.action);
  }

  // --- Settings, Presence & Blocks ---
  @Get('settings')
  @RequirePermission('CHAT_USE' satisfies Permission)
  settings(@Req() req: Request) {
    return this.meetings.getSettings(actorOf(req)!.userId);
  }

  @Put('settings/privacy')
  @RequirePermission('CHAT_USE' satisfies Permission)
  privacy(
    @Req() req: Request,
    @Body(new ZodPipe(privacySchema)) body: z.output<typeof privacySchema>,
  ) {
    return this.meetings.updatePrivacy(actorOf(req)!.userId, body);
  }

  @Put('settings/notifications')
  @RequirePermission('CHAT_USE' satisfies Permission)
  notifications(
    @Req() req: Request,
    @Body(new ZodPipe(notifPrefsSchema)) body: z.output<typeof notifPrefsSchema>,
  ) {
    return this.meetings.updateNotifications(actorOf(req)!.userId, body);
  }

  @Post('presence')
  @RequirePermission('CHAT_USE' satisfies Permission)
  presence(
    @Req() req: Request,
    @Body(new ZodPipe(presenceSchema)) body: z.output<typeof presenceSchema>,
  ) {
    return this.meetings.heartbeatPresence(actorOf(req)!.userId, body.status);
  }

  @Post('blocks')
  @RequirePermission('CHAT_USE' satisfies Permission)
  block(@Req() req: Request, @Body(new ZodPipe(blockSchema)) body: z.output<typeof blockSchema>) {
    return this.meetings.blockUser(actorOf(req)!.userId, body.blockedUserId, body.reason ?? null);
  }

  @Delete('blocks/:userId')
  @RequirePermission('CHAT_USE' satisfies Permission)
  unblock(@Req() req: Request, @Param('userId') userId: string) {
    return this.meetings.unblockUser(actorOf(req)!.userId, assertUuid(userId));
  }

  // --- Reports & Policy-Compliant Moderation / Admin ---
  @Post('reports')
  @RequirePermission('CHAT_USE' satisfies Permission)
  report(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body(new ZodPipe(reportSchema)) body: z.output<typeof reportSchema>,
  ) {
    return this.admin.submitReport(actorOf(req)!.userId, body, traceOf(res));
  }

  @Get('admin/overview')
  @RequirePermission('CHAT_ADMIN' satisfies Permission)
  adminOverview() {
    return this.admin.getOverview();
  }

  @Get('admin/reports')
  @RequirePermission('CHAT_MODERATE' satisfies Permission)
  reports() {
    return this.admin.listReports();
  }

  @Post('admin/reports/:reportId/moderate')
  @RequirePermission('CHAT_MODERATE' satisfies Permission)
  moderate(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('reportId') reportId: string,
    @Body(new ZodPipe(moderateSchema)) body: z.output<typeof moderateSchema>,
  ) {
    return this.admin.moderateReport(
      actorOf(req)!.userId,
      assertUuid(reportId),
      body.action,
      body.notes,
      traceOf(res),
    );
  }

  @Get('admin/audit-logs')
  @RequirePermission('CHAT_ADMIN' satisfies Permission)
  auditLogs() {
    return this.admin.listAuditLogs();
  }
}
