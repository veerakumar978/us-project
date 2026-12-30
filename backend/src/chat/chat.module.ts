import { Module } from '@nestjs/common';
import { ChatAdminService } from './admin/chat-admin.service.js';
import { ChatCollabService } from './collaboration/chat-collab.service.js';
import { ChatController } from './controllers/chat.controller.js';
import { ChatContextAdapter } from './integrations/chat-context.adapter.js';
import { ChatMeetingsService } from './meetings/chat-meetings.service.js';
import { ChatMessagingService } from './messaging/chat-messaging.service.js';
import { ChatEventsService } from './realtime/chat-events.service.js';

@Module({
  controllers: [ChatController],
  providers: [
    ChatEventsService,
    ChatContextAdapter,
    ChatMessagingService,
    ChatCollabService,
    ChatMeetingsService,
    ChatAdminService,
  ],
})
export class ChatModule {}
