import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Inject, Injectable } from '@nestjs/common';
import { AppError, DATABASE, type Database, recordAudit } from '../../platform/index.js';
import { validateAttachmentMeta } from '../common/validation.js';
import { ChatMessagingService } from '../messaging/chat-messaging.service.js';

const UPLOAD_ROOT = path.resolve(process.cwd(), '..', '.local', 'chat-uploads');

@Injectable()
export class ChatCollabService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(ChatMessagingService) private readonly messaging: ChatMessagingService,
  ) {}

  // --- Channels (discovery, join/leave, polls) ---
  async discoverChannels(userId: string) {
    const channels = await this.db
      .selectFrom('chat.conversation as c')
      .leftJoin('chat.conversation_member as cm', (j) =>
        j.onRef('cm.conversation_id', '=', 'c.id').on('cm.user_id', '=', userId),
      )
      .select([
        'c.id',
        'c.title',
        'c.description',
        'c.channel_visibility',
        'c.is_demo',
        'cm.removed_at',
        'cm.user_id as joined_user',
      ])
      .where('c.kind', '=', 'CHANNEL')
      .where('c.channel_visibility', '=', 'PUBLIC')
      .orderBy('c.created_at', 'desc')
      .execute();

    return {
      items: channels.map((c) => ({
        id: c.id,
        title: c.title,
        description: c.description,
        visibility: c.channel_visibility,
        isDemo: c.is_demo,
        joined: Boolean(c.joined_user && !c.removed_at),
      })),
    };
  }

  async joinChannel(channelId: string, userId: string) {
    const conv = await this.db
      .selectFrom('chat.conversation')
      .select(['id', 'kind', 'channel_visibility'])
      .where('id', '=', channelId)
      .executeTakeFirst();
    if (!conv || conv.kind !== 'CHANNEL') throw AppError.notFound();
    if (conv.channel_visibility !== 'PUBLIC') throw AppError.notAllowed();

    await this.db
      .insertInto('chat.conversation_member')
      .values({
        conversation_id: channelId,
        user_id: userId,
        member_role: 'MEMBER',
        request_status: 'ACCEPTED',
        removed_at: null,
      })
      .onConflict((oc) =>
        oc.columns(['conversation_id', 'user_id']).doUpdateSet({
          request_status: 'ACCEPTED',
          removed_at: null,
        }),
      )
      .execute();
    return { joined: true };
  }

  async createPoll(
    conversationId: string,
    userId: string,
    input: { question: string; options: string[] },
  ) {
    await this.messaging.requireMembership(conversationId, userId);
    const poll = await this.db
      .insertInto('chat.channel_poll')
      .values({
        conversation_id: conversationId,
        created_by: userId,
        question: input.question,
        options: input.options,
      })
      .returningAll()
      .executeTakeFirstOrThrow();

    await this.messaging.sendMessage(conversationId, userId, {
      clientId: `poll-${poll.id}`,
      messageType: 'POLL',
      body: `Poll: ${input.question}`,
    });
    return { id: poll.id, question: poll.question, options: poll.options };
  }

  async votePoll(pollId: string, userId: string, optionIndex: number) {
    const poll = await this.db
      .selectFrom('chat.channel_poll')
      .selectAll()
      .where('id', '=', pollId)
      .executeTakeFirst();
    if (!poll) throw AppError.notFound();
    await this.messaging.requireMembership(poll.conversation_id, userId);
    if (optionIndex < 0 || optionIndex >= poll.options.length) {
      throw AppError.invalid([{ field: 'optionIndex', message: 'Invalid poll option.' }]);
    }
    await this.db
      .insertInto('chat.channel_poll_vote')
      .values({ poll_id: pollId, user_id: userId, option_index: optionIndex })
      .onConflict((oc) =>
        oc.columns(['poll_id', 'user_id']).doUpdateSet({ option_index: optionIndex }),
      )
      .execute();

    const votes = await this.db
      .selectFrom('chat.channel_poll_vote')
      .select(['option_index'])
      .where('poll_id', '=', pollId)
      .execute();
    const counts = poll.options.map((_, i) => votes.filter((v) => v.option_index === i).length);
    return { pollId, counts, totalVotes: votes.length };
  }

  // --- Workroom Tasks & Activity ---
  async createWorkroomTask(
    conversationId: string,
    userId: string,
    input: { title: string; description?: string | null; dueDate?: string | null },
  ) {
    await this.messaging.requireMembership(conversationId, userId);
    const task = await this.db
      .insertInto('chat.workroom_task')
      .values({
        conversation_id: conversationId,
        created_by: userId,
        title: input.title,
        description: input.description ?? null,
        due_date: input.dueDate ?? null,
      })
      .returningAll()
      .executeTakeFirstOrThrow();

    await this.db
      .insertInto('chat.workroom_activity')
      .values({
        conversation_id: conversationId,
        actor_id: userId,
        event_type: 'TASK_CREATED',
        summary: `Added task: "${input.title}".`,
      })
      .execute();

    return task;
  }

  async updateWorkroomTask(
    taskId: string,
    userId: string,
    status: 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED',
  ) {
    const task = await this.db
      .selectFrom('chat.workroom_task')
      .selectAll()
      .where('id', '=', taskId)
      .executeTakeFirst();
    if (!task) throw AppError.notFound();
    await this.messaging.requireMembership(task.conversation_id, userId);

    await this.db
      .updateTable('chat.workroom_task')
      .set({ status, updated_at: new Date() })
      .where('id', '=', taskId)
      .execute();

    await this.db
      .insertInto('chat.workroom_activity')
      .values({
        conversation_id: task.conversation_id,
        actor_id: userId,
        event_type: 'TASK_UPDATED',
        summary: `Updated "${task.title}" → ${status}.`,
      })
      .execute();

    return { id: taskId, status };
  }

  // --- Structured Action Messages ---
  async createActionMessage(
    conversationId: string,
    userId: string,
    input: {
      actionType:
        | 'TASK'
        | 'MEETING_INVITE'
        | 'APPOINTMENT'
        | 'APPROVAL'
        | 'POLL'
        | 'DEADLINE'
        | 'EVENT'
        | 'DOC_REVIEW'
        | 'MILESTONE';
      title: string;
      details?: string | null;
      dueAt?: string | null;
    },
  ) {
    await this.messaging.requireMembership(conversationId, userId);
    const msg = await this.messaging.sendMessage(conversationId, userId, {
      clientId: `action-${randomUUID()}`,
      messageType: 'ACTION',
      body: `[${input.actionType}] ${input.title}`,
    });

    const action = await this.db
      .insertInto('chat.action_message')
      .values({
        conversation_id: conversationId,
        message_id: msg.id,
        creator_id: userId,
        action_type: input.actionType,
        title: input.title,
        details: input.details ?? null,
        due_at: input.dueAt ? new Date(input.dueAt) : null,
        status: 'PENDING',
      })
      .returningAll()
      .executeTakeFirstOrThrow();

    return action;
  }

  async respondAction(
    actionId: string,
    userId: string,
    response: 'ACCEPTED' | 'REJECTED' | 'COMPLETED',
    note?: string | null,
  ) {
    const action = await this.db
      .selectFrom('chat.action_message')
      .selectAll()
      .where('id', '=', actionId)
      .executeTakeFirst();
    if (!action) throw AppError.notFound();
    await this.messaging.requireMembership(action.conversation_id, userId);

    await this.db
      .insertInto('chat.action_response')
      .values({
        action_id: actionId,
        user_id: userId,
        response,
        note: note ?? null,
      })
      .onConflict((oc) =>
        oc.columns(['action_id', 'user_id']).doUpdateSet({
          response,
          note: note ?? null,
          responded_at: new Date(),
        }),
      )
      .execute();

    await this.db
      .updateTable('chat.action_message')
      .set({ status: response, updated_at: new Date() })
      .where('id', '=', actionId)
      .execute();

    return { id: actionId, status: response };
  }

  // --- File Vault (secure disk storage outside web root, membership checked on download) ---
  async uploadAttachment(
    conversationId: string,
    userId: string,
    input: { fileName: string; mimeType: string; contentBase64: string },
    traceId: string,
  ) {
    await this.messaging.requireMembership(conversationId, userId);
    const buffer = Buffer.from(input.contentBase64, 'base64');
    const { cleanName, ext } = validateAttachmentMeta(
      input.fileName,
      input.mimeType,
      buffer.byteLength,
    );

    const storageName = `${randomUUID()}${ext}`;
    await mkdir(UPLOAD_ROOT, { recursive: true });
    await writeFile(path.join(UPLOAD_ROOT, storageName), buffer);

    const msg = await this.messaging.sendMessage(conversationId, userId, {
      clientId: `file-${randomUUID()}`,
      messageType: 'FILE',
      body: `Shared file: ${cleanName}`,
    });

    const row = await this.db
      .insertInto('chat.attachment')
      .values({
        conversation_id: conversationId,
        message_id: msg.id,
        uploader_id: userId,
        original_name: cleanName,
        storage_name: storageName,
        mime_type: input.mimeType.toLowerCase(),
        size_bytes: buffer.byteLength,
      })
      .returning(['id', 'original_name', 'mime_type', 'size_bytes', 'created_at'])
      .executeTakeFirstOrThrow();

    await recordAudit(this.db, {
      actorId: userId,
      action: 'CHAT_FILE_UPLOADED',
      detail: ext,
      traceId,
    });
    return {
      id: row.id,
      originalName: row.original_name,
      mimeType: row.mime_type,
      sizeBytes: row.size_bytes,
      createdAt: row.created_at,
    };
  }

  async readAttachmentForDownload(attachmentId: string, userId: string) {
    const att = await this.db
      .selectFrom('chat.attachment')
      .selectAll()
      .where('id', '=', attachmentId)
      .where('deleted_at', 'is', null)
      .executeTakeFirst();
    if (!att) throw AppError.notFound();
    // Strict membership gate on EVERY download
    await this.messaging.requireMembership(att.conversation_id, userId);

    const resolved = path.resolve(UPLOAD_ROOT, att.storage_name);
    if (!resolved.startsWith(UPLOAD_ROOT)) throw AppError.notAllowed();
    const data = await readFile(resolved);
    return { fileName: att.original_name, mimeType: att.mime_type, data };
  }

  async deleteAttachment(attachmentId: string, userId: string, traceId: string) {
    const att = await this.db
      .selectFrom('chat.attachment')
      .selectAll()
      .where('id', '=', attachmentId)
      .where('deleted_at', 'is', null)
      .executeTakeFirst();
    if (!att) throw AppError.notFound();
    const member = await this.messaging.requireMembership(att.conversation_id, userId);
    if (att.uploader_id !== userId && !['OWNER', 'ADMIN'].includes(member.member_role)) {
      throw AppError.notAllowed();
    }

    await this.db
      .updateTable('chat.attachment')
      .set({ deleted_at: new Date() })
      .where('id', '=', attachmentId)
      .execute();

    const resolved = path.resolve(UPLOAD_ROOT, att.storage_name);
    if (resolved.startsWith(UPLOAD_ROOT)) {
      await unlink(resolved).catch(() => undefined);
    }

    await recordAudit(this.db, {
      actorId: userId,
      action: 'CHAT_FILE_DELETED',
      traceId,
    });
    return { deleted: true };
  }

  async listFileVault(userId: string, q?: string) {
    const term = q?.trim().toLowerCase() ?? '';
    const rows = await this.db
      .selectFrom('chat.attachment as a')
      .innerJoin('chat.conversation as c', 'c.id', 'a.conversation_id')
      .innerJoin('chat.conversation_member as cm', (j) =>
        j.onRef('cm.conversation_id', '=', 'c.id').on('cm.user_id', '=', userId),
      )
      .leftJoin('identity.user_profile as p', 'p.user_id', 'a.uploader_id')
      .select([
        'a.id',
        'a.conversation_id',
        'a.original_name',
        'a.mime_type',
        'a.size_bytes',
        'a.created_at',
        'c.title as conversation_title',
        'p.display_name as uploader_name',
      ])
      .where('a.deleted_at', 'is', null)
      .where('cm.removed_at', 'is', null)
      .where('cm.request_status', '=', 'ACCEPTED')
      .orderBy('a.created_at', 'desc')
      .limit(100)
      .execute();

    return {
      items: rows
        .filter((r) => !term || r.original_name.toLowerCase().includes(term))
        .map((r) => ({
          id: r.id,
          conversationId: r.conversation_id,
          conversationTitle: r.conversation_title ?? 'Direct Message',
          originalName: r.original_name,
          mimeType: r.mime_type,
          sizeBytes: r.size_bytes,
          uploaderName: r.uploader_name ?? 'Member',
          createdAt: r.created_at,
        })),
    };
  }

  // --- Global Authorised Search (zero AI, strictly scoped to active memberships) ---
  async searchAll(userId: string, q: string) {
    const term = q.trim().toLowerCase();
    if (term.length < 2) return { messages: [], files: [], conversations: [] };

    const [messages, files, convs] = await Promise.all([
      this.db
        .selectFrom('chat.message as m')
        .innerJoin('chat.conversation as c', 'c.id', 'm.conversation_id')
        .innerJoin('chat.conversation_member as cm', (j) =>
          j.onRef('cm.conversation_id', '=', 'c.id').on('cm.user_id', '=', userId),
        )
        .leftJoin('identity.user_profile as p', 'p.user_id', 'm.sender_id')
        .select([
          'm.id',
          'm.conversation_id',
          'm.body',
          'm.created_at',
          'c.title as conversation_title',
          'p.display_name as sender_name',
        ])
        .where('cm.removed_at', 'is', null)
        .where('cm.request_status', '=', 'ACCEPTED')
        .where('m.deleted_at', 'is', null)
        .where('m.body', 'ilike', `%${term}%`)
        .orderBy('m.created_at', 'desc')
        .limit(40)
        .execute(),
      this.listFileVault(userId, term),
      this.messaging.listConversations(userId, {}),
    ]);

    return {
      messages: messages.map((m) => ({
        id: m.id,
        conversationId: m.conversation_id,
        conversationTitle: m.conversation_title ?? 'Direct Message',
        senderName: m.sender_name ?? 'Member',
        body: m.body,
        createdAt: m.created_at,
      })),
      files: files.items,
      conversations: convs.items.filter(
        (c) =>
          c.title.toLowerCase().includes(term) ||
          (c.context?.title ?? '').toLowerCase().includes(term),
      ),
    };
  }
}
