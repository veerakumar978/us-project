import pg from 'pg';
import { ownerConnection } from '../../platform/index.js';

const MAYA = '00000000-0000-4000-8000-000000000001';
const DANIEL = '00000000-0000-4000-8000-000000000002';
const PRIYA = '00000000-0000-4000-8000-000000000003';
const KAREN = '00000000-0000-4000-8000-000000000004';
const SAM = '00000000-0000-4000-8000-000000000005';
const ADMIN = '00000000-0000-4000-8000-000000000006';
const INSTRUCTOR = '00000000-0000-4000-8000-000000000007';
const MENTOR = '00000000-0000-4000-8000-000000000008';
const ORG_ADMIN = '00000000-0000-4000-8000-000000000009';

const DM_ID = '40000000-0000-4000-8000-000000000001';
const GROUP_ID = '40000000-0000-4000-8000-000000000002';
const WORKROOM_ID = '40000000-0000-4000-8000-000000000003';
const CHANNEL_ID = '40000000-0000-4000-8000-000000000004';
const DM_SAM_DANIEL_ID = '40000000-0000-4000-8000-000000000005';
const DM_PRIYA_KAREN_ID = '40000000-0000-4000-8000-000000000006';
const DM_ADMIN_SARAH_ID = '40000000-0000-4000-8000-000000000007';
const MEETING_ID = '41000000-0000-4000-8000-000000000001';

export async function seedChatDemo(database: string): Promise<void> {
  const client = new pg.Client(ownerConnection(database));
  await client.connect();
  try {
    await client.query('begin');

    const users = await client.query(`select id from identity.users where id = any($1::uuid[])`, [
      [MAYA, DANIEL, PRIYA, KAREN, SAM, ADMIN, INSTRUCTOR, MENTOR, ORG_ADMIN],
    ]);
    if (users.rowCount !== 9) {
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

    // 2. Group chat (includes Sam, Maya, Daniel, Priya, Instructor, Mentor)
    await client.query(
      `insert into chat.conversation (id, kind, title, description, priority_category, is_demo, created_by)
       values ($1,'GROUP','Engineering Peer Group','Weekly study sync, code reviews and design critiques.', 'PROFESSIONAL', true, $2)`,
      [GROUP_ID, INSTRUCTOR],
    );
    await client.query(
      `insert into chat.conversation_member (conversation_id, user_id, member_role, request_status) values
         ($1,$2,'OWNER','ACCEPTED'),
         ($1,$3,'MEMBER','ACCEPTED'),
         ($1,$4,'MEMBER','ACCEPTED'),
         ($1,$5,'MEMBER','ACCEPTED'),
         ($1,$6,'MEMBER','ACCEPTED'),
         ($1,$7,'MEMBER','ACCEPTED')`,
      [GROUP_ID, INSTRUCTOR, PRIYA, MENTOR, SAM, MAYA, DANIEL],
    );
    await client.query(
      `insert into chat.message (conversation_id, sender_id, client_id, body) values
         ($1,$2,'seed-grp-1','Welcome everyone! Drop one topic you want to review this Friday.'),
         ($1,$3,'seed-grp-2','Happy to share our project scoping checklist for small teams!')`,
      [GROUP_ID, INSTRUCTOR, SAM],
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

    // 4. Public Channel + Poll (all 9 demo users joined so every account has live content)
    await client.query(
      `insert into chat.conversation (id, kind, channel_visibility, title, description, priority_category, is_demo, created_by)
       values ($1,'CHANNEL','PUBLIC','Platform Announcements & Q&A','Public topic channel for platform updates, engineering tips and polls.','CHANNEL',true,$2)`,
      [CHANNEL_ID, INSTRUCTOR],
    );
    await client.query(
      `insert into chat.conversation_member (conversation_id, user_id, member_role, request_status)
       select $1, unnest($2::uuid[]), 'MEMBER', 'ACCEPTED'
       on conflict do nothing`,
      [CHANNEL_ID, [INSTRUCTOR, PRIYA, MAYA, DANIEL, KAREN, SAM, ADMIN, MENTOR, ORG_ADMIN]],
    );
    await client.query(
      `update chat.conversation_member set member_role = 'OWNER' where conversation_id = $1 and user_id = $2`,
      [CHANNEL_ID, INSTRUCTOR],
    );
    await client.query(
      `insert into chat.message (conversation_id, sender_id, client_id, body) values
         ($1,$2,'seed-ch-1','Welcome to Platform Announcements & Q&A! Vote in this week''s live session poll below.')`,
      [CHANNEL_ID, INSTRUCTOR],
    );
    await client.query(
      `insert into chat.channel_poll (conversation_id, created_by, question, options)
       values ($1,$2,'Preferred time for Friday live Q&A?', array['10:00 UTC','14:00 UTC','16:30 UTC'])`,
      [CHANNEL_ID, INSTRUCTOR],
    );

    // 5. Freelance project DM: Sam Okafor <-> Daniel Brooks
    await client.query(
      `insert into chat.conversation
         (id, kind, priority_category, context_module, context_type, context_id, context_title, context_status, context_url, is_demo, created_by)
       values ($1,'DIRECT','PROFESSIONAL','U_FREELANCING','PROJECT','demo-proj-1','Bakery Website Refresh','OPEN','/freelancing/projects',true,$2)`,
      [DM_SAM_DANIEL_ID, DANIEL],
    );
    await client.query(
      `insert into chat.conversation_member (conversation_id, user_id, member_role, request_status, is_important) values
         ($1,$2,'MEMBER','ACCEPTED',true),
         ($1,$3,'MEMBER','ACCEPTED',true)`,
      [DM_SAM_DANIEL_ID, DANIEL, SAM],
    );
    await client.query(
      `insert into chat.message (conversation_id, sender_id, client_id, body) values
         ($1,$2,'seed-sd-1','Hi Sam! Would love your help scoping the mobile menu refresh for our bakery site.'),
         ($1,$3,'seed-sd-2','Hi Daniel — glad to help! I will share a concise milestone outline here today.')`,
      [DM_SAM_DANIEL_ID, DANIEL, SAM],
    );

    // 6. Recruiter DM: Priya Nair <-> Karen Whitfield (context-linked to Junior Data Analyst Apprenticeship)
    await client.query(
      `insert into chat.conversation
         (id, kind, priority_category, context_module, context_type, context_id, context_title, context_status, context_url, is_demo, created_by)
       values ($1,'DIRECT','PROFESSIONAL','U_CAREER','JOB','demo-job-data','Junior Data Analyst Apprenticeship','OPEN','/jobs/explore',true,$2)`,
      [DM_PRIYA_KAREN_ID, KAREN],
    );
    await client.query(
      `insert into chat.conversation_member (conversation_id, user_id, member_role, request_status, is_important) values
         ($1,$2,'MEMBER','ACCEPTED',true),
         ($1,$3,'MEMBER','ACCEPTED',true)`,
      [DM_PRIYA_KAREN_ID, KAREN, PRIYA],
    );
    await client.query(
      `insert into chat.message (conversation_id, sender_id, client_id, body) values
         ($1,$2,'seed-pk-1','Hi Priya, thanks for linking your SQL and Excel evidence on your Career DNA profile!'),
         ($1,$3,'seed-pk-2','Thanks Karen! Happy to walk through the school attendance analysis workbook anytime.')`,
      [DM_PRIYA_KAREN_ID, KAREN, PRIYA],
    );

    // 7. Operations DM: Alex Chen (Admin) <-> Sarah Patel (Org Admin)
    await client.query(
      `insert into chat.conversation
         (id, kind, priority_category, context_module, context_type, context_id, context_title, context_status, context_url, is_demo, created_by)
       values ($1,'DIRECT','PROFESSIONAL','U_LEARN','ORG','demo-org-1','Partner Cohort Onboarding','ACTIVE','/learn',true,$2)`,
      [DM_ADMIN_SARAH_ID, ADMIN],
    );
    await client.query(
      `insert into chat.conversation_member (conversation_id, user_id, member_role, request_status) values
         ($1,$2,'MEMBER','ACCEPTED'),
         ($1,$3,'MEMBER','ACCEPTED')`,
      [DM_ADMIN_SARAH_ID, ADMIN, ORG_ADMIN],
    );
    await client.query(
      `insert into chat.message (conversation_id, sender_id, client_id, body) values
         ($1,$2,'seed-as-1','Hi Sarah, the Spring cohort courses are approved and ready for learners.'),
         ($1,$3,'seed-as-2','Great — thanks Alex! I will announce the schedule in the public channel.')`,
      [DM_ADMIN_SARAH_ID, ADMIN, ORG_ADMIN],
    );

    // 8. Scheduled demo meeting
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
