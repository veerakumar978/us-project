import { Inject, Injectable } from '@nestjs/common';
import { AppError, DATABASE, type Database } from '../../platform/index.js';

export interface NotificationInput {
  userId: string;
  module?: 'PLATFORM' | 'CONNECT' | 'FREELANCING' | 'LEARN' | 'CAREER' | 'CHAT';
  category: string;
  title: string;
  body: string;
  linkPath?: string | null;
  sourceType?: string | null;
  sourceId?: string | null;
}

export async function createNotification(
  database: Database,
  input: NotificationInput,
): Promise<void> {
  await database
    .insertInto('platform.notification')
    .values({
      user_id: input.userId,
      module: input.module ?? 'CAREER',
      category: input.category,
      title: input.title.slice(0, 140),
      body: input.body.slice(0, 600),
      link_path: input.linkPath?.startsWith('/') ? input.linkPath : null,
      source_type: input.sourceType ?? null,
      source_id: input.sourceId ?? null,
    })
    .execute();
}

@Injectable()
export class NotificationsService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  async listForUser(userId: string, limit = 30) {
    const items = await this.database
      .selectFrom('platform.notification')
      .select([
        'id',
        'module',
        'category',
        'title',
        'body',
        'link_path',
        'source_type',
        'source_id',
        'is_read',
        'read_at',
        'created_at',
      ])
      .where('user_id', '=', userId)
      .orderBy('created_at', 'desc')
      .limit(Math.min(Math.max(limit, 1), 100))
      .execute();

    const unreadRow = await this.database
      .selectFrom('platform.notification')
      .select((eb) => eb.fn.count<string>('id').as('count'))
      .where('user_id', '=', userId)
      .where('is_read', '=', false)
      .executeTakeFirst();

    return {
      unreadCount: Number(unreadRow?.count ?? 0),
      items: items.map((n) => ({
        id: n.id,
        module: n.module,
        category: n.category,
        title: n.title,
        body: n.body,
        linkPath: n.link_path,
        sourceType: n.source_type,
        sourceId: n.source_id,
        isRead: n.is_read,
        readAt: n.read_at,
        createdAt: n.created_at,
      })),
    };
  }

  async markRead(userId: string, notificationId: string) {
    const updated = await this.database
      .updateTable('platform.notification')
      .set({ is_read: true, read_at: new Date() })
      .where('id', '=', notificationId)
      .where('user_id', '=', userId)
      .returning('id')
      .executeTakeFirst();
    if (!updated) throw AppError.notFound();
    return { id: updated.id, isRead: true };
  }

  async markAllRead(userId: string) {
    await this.database
      .updateTable('platform.notification')
      .set({ is_read: true, read_at: new Date() })
      .where('user_id', '=', userId)
      .where('is_read', '=', false)
      .execute();
    return { unreadCount: 0 };
  }
}
