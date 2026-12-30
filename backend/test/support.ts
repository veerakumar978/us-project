import 'reflect-metadata';
import type { AddressInfo } from 'node:net';
import type { DynamicModule, INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import pg from 'pg';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.js';
import { type AppConfig, loadConfig, ownerConnection } from '../src/platform/index.js';

export interface TestServer {
  app: INestApplication;
  url: string;
  close(): Promise<void>;
}

export async function startServer(
  options: {
    change?: (module: DynamicModule) => void;
    beforeConfigure?: (app: INestApplication) => void;
    config?: Partial<AppConfig>;
  } = {},
): Promise<TestServer> {
  const config = { ...loadConfig(), ...options.config };
  const module = AppModule.forConfig(config);
  options.change?.(module);
  const app = await NestFactory.create(module, { bodyParser: false, logger: false });
  options.beforeConfigure?.(app);
  configureApp(app, config);
  await app.listen(0, '127.0.0.1');
  const { port } = app.getHttpServer().address() as AddressInfo;
  return { app, url: `http://127.0.0.1:${port}/api/v1`, close: () => app.close() };
}

/** Removes what tests created. Refuses any database that is not for tests. */
export async function clearAccounts(): Promise<void> {
  const database = loadConfig().DB_NAME;
  if (!database.endsWith('_test')) throw new Error('Only a test database may be cleared.');
  const client = new pg.Client(ownerConnection(database));
  await client.connect();
  try {
    await client.query(
      `truncate chat.moderation_action, chat.report, chat.call_session, chat.meeting,
        chat.action_message, chat.channel_poll, chat.workroom_activity, chat.workroom_task,
        chat.attachment, chat.saved_message, chat.message_pin, chat.message_reaction,
        chat.message, chat.conversation_member, chat.conversation,
        chat.user_block, chat.user_notification_setting, chat.user_privacy_setting,
        chat.user_presence,
        learn.course_enrolment, learn.course, learn.learning_resource,
        learn.saved_resource, learn.learning_path, learn.project, learn.assessment,
        learn.certificate, learn.certificate_verification, learn.user_achievement,
        learn.mentor_booking, learn.mentor_availability, learn.mentor_profile,
        learn.study_note, learn.revision_card, learn.revision_streak,
        learn.lab_execution_record, learn.lab_submission, learn.lab_exercise,
        learn.live_session, learn.community_report, learn.community,
        learn.career_bridge_setting, learn.organisation, learn.instructor_profile,
        career.job_application, career.job, career.employer, career.moderation_report,
        career.verification_review, career.career_roadmap, career.career_scenario,
        platform.notification, identity.users, platform.session, platform.rate_limit_attempt,
        platform.audit_event cascade`,
    );
  } finally {
    await client.end();
  }
}
