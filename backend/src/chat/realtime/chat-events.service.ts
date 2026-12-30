import { Injectable } from '@nestjs/common';
import type { Response } from 'express';

export interface ChatRealtimeEvent {
  type:
    | 'connected'
    | 'message.created'
    | 'message.updated'
    | 'message.deleted'
    | 'message.reaction'
    | 'typing'
    | 'read'
    | 'presence'
    | 'call.invite'
    | 'call.updated'
    | 'meeting.updated';
  payload: Record<string, unknown>;
}

/**
 * Authenticated Server-Sent Events (SSE) realtime hub.
 * Uses native Express 5 HTTP streaming (zero extra dependencies).
 * Events are ONLY pushed to authorised user IDs — never broadcast globally.
 */
@Injectable()
export class ChatEventsService {
  private readonly streams = new Map<string, Set<Response>>();

  subscribe(userId: string, res: Response): () => void {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let set = this.streams.get(userId);
    if (!set) {
      set = new Set();
      this.streams.set(userId, set);
    }
    set.add(res);

    this.writeEvent(res, {
      type: 'connected',
      payload: { userId, at: new Date().toISOString() },
    });

    const heartbeat = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        // stream closed
      }
    }, 25_000);

    return () => {
      clearInterval(heartbeat);
      const current = this.streams.get(userId);
      if (current) {
        current.delete(res);
        if (current.size === 0) this.streams.delete(userId);
      }
    };
  }

  emitToUsers(userIds: Iterable<string>, event: ChatRealtimeEvent): void {
    for (const userId of userIds) {
      const sockets = this.streams.get(userId);
      if (!sockets) continue;
      for (const res of sockets) {
        this.writeEvent(res, event);
      }
    }
  }

  private writeEvent(res: Response, event: ChatRealtimeEvent): void {
    try {
      res.write(`event: ${event.type}\n`);
      res.write(`data: ${JSON.stringify(event.payload)}\n\n`);
    } catch {
      // ignore disconnected sockets
    }
  }
}
