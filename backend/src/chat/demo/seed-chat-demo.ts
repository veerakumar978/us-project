import pg from 'pg';
import { ownerConnection } from '../../platform/index.js';

const MAYA = '00000000-0000-4000-8000-000000000001';
const PRIYA = '00000000-0000-4000-8000-000000000003';
const INSTRUCTOR = '00000000-0000-4000-8000-000000000007';
const MENTOR = '00000000-0000-4000-8000-000000000008';

const DM_ID = '40000000-0000-4000-8000-000000000001';
const GROUP_ID = '40000000-0000-4000-8000-000000000002';
const WORKROOM_ID = '40000000-0000-4000-8000-000000000003';
const CHANNEL_ID = '40000000-0000-4000-8000-000000000004';
const MEETING_ID = '41000000-0000-4000-8000-000000000001';

export async function seedChatDemo(database: string): Promise<void> {
  const client = new pg.Client(ownerConnection(database));
  await client.connect();
  try {
    await client.query('begin');

    const users = await client.query(`select id from identity.users where id = any($1::uuid[])`, [
      [PRIYA, MAYA, INSTRUCTOR, MENTOR],
    ]);
    if (users.rowCount !== 4) {
      throw new Error('Run demo:reset before chat:demo.');
    }

    await client.query(`delete from chat.meeting where is_demo = true`);
    await client.query(`delete from chat.conversation where is_demo = true`);

    // 1. Direct message (context-linked to U CAREER)
    await client.query(
      `insert into chat.conversation
         (id, kind, priority_category, context_module, context_type, context_id, context_title, context_status, context_url, is_demo, created_by)
       values ($1,'DIRECT','PROFESSIONAL','U_CAREER','APPLICATION','demo-app-1','Frontend Engineer Role','INTERVIEW','/jobs/applications',true,$2)`,
      [DM_ID, PRIYA],
    );
    await client.query(
      `insert into chat.conversation_member (conversation_id, user_id, member_role, request_status, is_important) values
         ($1,$2,'MEMBER','ACCEPTED',true),
         ($1,$3,'MEMBER','ACCEPTED',false)`,
      [DM_ID, PRIYA, MAYA],
    );
    await client.query(
      `insert into chat.message (conversation_id, sender_id, client_id, body) values
         ($1,$2,'seed-dm-1','Hi Maya, sharing my portfolio walkthrough link before our technical discussion.'),
         ($1,$3,'seed-dm-2','Thanks Priya! Looking forward to reviewing your accessible React component architecture.')`,
      [DM_ID, PRIYA, MAYA],
    );

    // 2. Group chat
    await client.query(
      `insert into chat.conversation (id, kind, title, description, priority_category, is_demo, created_by)
       values ($1,'GROUP','Engineering Peer Group','Weekly study sync, code reviews and design critiques.', 'PROFESSIONAL', true, $2)`,
      [GROUP_ID, INSTRUCTOR],
    );
    await client.query(
      `insert into chat.conversation_member (conversation_id, user_id, member_role, request_status) values
         ($1,$2,'OWNER','ACCEPTED'),
         ($1,$3,'MEMBER','ACCEPTED'),
         ($1,$4,'MEMBER','ACCEPTED')`,
      [GROUP_ID, INSTRUCTOR, PRIYA, MENTOR],
    );
    await client.query(
      `insert into chat.message (conversation_id, sender_id, client_id, body) values
         ($1,$2,'seed-grp-1','Welcome everyone! Drop one topic you want to review this Friday.')`,
      [GROUP_ID, INSTRUCTOR],
    );

    // 3. Workroom (context-linked to U LEARN)
    await client.query(
      `insert into chat.conversation
         (id, kind, workroom_type, title, description, priority_category, context_module, context_type, context_id, context_title, context_status, context_url, is_demo, created_by)
       values ($1,'WORKROOM','LEARNING','Accessible Web Capstone Workroom','Shared collaboration space for tasks, milestones, files and mentor reviews.',
         'WORKROOM','U_LEARN','PROJECT','32000000-0000-4000-8000-000000000001','Accessible Study Planner Web App','IN_PROGRESS','/learn/projects/32000000-0000-4000-8000-000000000001',true,$2)`,
      [WORKROOM_ID, PRIYA],
    );
    await client.query(
      `insert into chat.conversation_member (conversation_id, user_id, member_role, request_status, is_pinned) values
         ($1,$2,'OWNER','ACCEPTED',true),
         ($1,$3,'ADMIN','ACCEPTED',false),
         ($1,$4,'MEMBER','ACCEPTED',false)`,
      [WORKROOM_ID, PRIYA, MENTOR, INSTRUCTOR],
    );
    const wrMsg = await client.query(
      `insert into chat.message (conversation_id, sender_id, client_id, message_type, body)
       values ($1,$2,'seed-wr-1','ACTION','[DOC_REVIEW] Review semantic HTML wireframe before milestone deadline') returning id`,
      [WORKROOM_ID, PRIYA],
    );
    await client.query(
      `insert into chat.action_message (conversation_id, message_id, creator_id, action_type, title, details, status)
       values ($1,$2,$3,'DOC_REVIEW','Review semantic HTML wireframe','Confirm landmarks, contrast and keyboard Tab order.','PENDING')`,
      [WORKROOM_ID, wrMsg.rows[0].id, PRIYA],
    );
    await client.query(
      `insert into chat.workroom_task (conversation_id, created_by, title, description, status) values
         ($1,$2,'Audit keyboard focus rings','Verify every interactive button and link has a visible focus outline.','IN_PROGRESS'),
         ($1,$2,'Document REST payload specs','Write concise contract notes for project review endpoints.','OPEN')`,
      [WORKROOM_ID, PRIYA],
    );

    // 4. Public Channel + Poll
    await client.query(
      `insert into chat.conversation (id, kind, channel_visibility, title, description, priority_category, is_demo, created_by)
       values ($1,'CHANNEL','PUBLIC','NOVA5 Announcements & Q&A','Public topic channel for platform updates, engineering tips and polls.','CHANNEL',true,$2)`,
      [CHANNEL_ID, INSTRUCTOR],
    );
    await client.query(
      `insert into chat.conversation_member (conversation_id, user_id, member_role, request_status) values
         ($1,$2,'OWNER','ACCEPTED'),
         ($1,$3,'MEMBER','ACCEPTED')`,
      [CHANNEL_ID, INSTRUCTOR, PRIYA],
    );
    await client.query(
      `insert into chat.channel_poll (conversation_id, created_by, question, options)
       values ($1,$2,'Preferred time for Friday live Q&A?', array['10:00 UTC','14:00 UTC','16:30 UTC'])`,
      [CHANNEL_ID, INSTRUCTOR],
    );

    // 5. Scheduled demo meeting
    const mStart = new Date(Date.now() + 2 * 86_400_000);
    const mEnd = new Date(mStart.getTime() + 45 * 60_000);
    await client.query(
      `insert into chat.meeting (id, conversation_id, host_id, title, description, starts_at, ends_at, timezone, meeting_url, status, is_demo)
       values ($1,$2,$3,'Capstone Design & Accessibility Check-in','Review milestone progress, tasks and open questions.',$4,$5,'UTC','https://example.com/chat-meeting-demo','SCHEDULED',true)`,
      [MEETING_ID, WORKROOM_ID, MENTOR, mStart, mEnd],
    );
    await client.query(
      `insert into chat.meeting_participant (meeting_id, user_id, rsvp_status) values ($1,$2,'ACCEPTED') on conflict do nothing`,
      [MEETING_ID, PRIYA],
    );

    await client.query('commit');
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    await client.end();
  }
}
