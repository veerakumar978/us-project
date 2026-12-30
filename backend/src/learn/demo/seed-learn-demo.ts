import pg from 'pg';
import { ownerConnection } from '../../platform/index.js';

const INSTRUCTOR_ID = '00000000-0000-4000-8000-000000000007';
const MENTOR_ID = '00000000-0000-4000-8000-000000000008';
const ORG_ADMIN_ID = '00000000-0000-4000-8000-000000000009';
const ADMIN_ID = '00000000-0000-4000-8000-000000000006';

const C1_ID = '30000000-0000-4000-8000-000000000001';
const C2_ID = '30000000-0000-4000-8000-000000000002';
const C3_ID = '30000000-0000-4000-8000-000000000003';
const C4_ID = '30000000-0000-4000-8000-000000000004';
const PATH_ID = '31000000-0000-4000-8000-000000000001';
const PROJ_ID = '32000000-0000-4000-8000-000000000001';
const ASSESS_OBJ_ID = '33000000-0000-4000-8000-000000000001';
const ASSESS_MIX_ID = '33000000-0000-4000-8000-000000000002';
const ORG_ID = '34000000-0000-4000-8000-000000000001';
const LAB_HTML_ID = '35000000-0000-4000-8000-000000000001';
const LAB_PY_ID = '35000000-0000-4000-8000-000000000002';
const LIVE_ID = '36000000-0000-4000-8000-000000000001';
const COMM_ID = '37000000-0000-4000-8000-000000000001';

/** Clears demo U LEARN records so demo:reset can recreate restricted demo users cleanly. */
export async function clearLearnDemo(database: string): Promise<void> {
  const client = new pg.Client(ownerConnection(database));
  await client.connect();
  try {
    await client.query('begin');
    await client.query(
      `delete from learn.course_enrolment where course_id in (select id from learn.course where is_demo = true)`,
    );
    await client.query(`delete from learn.certificate where user_id = any($1::uuid[])`, [
      [INSTRUCTOR_ID, MENTOR_ID, ORG_ADMIN_ID, ADMIN_ID],
    ]);
    await client.query(`delete from learn.mentor_booking where mentor_id = $1`, [MENTOR_ID]);
    await client.query(`delete from learn.learning_path where is_demo = true`);
    await client.query(`delete from learn.project where is_demo = true`);
    await client.query(`delete from learn.assessment where is_demo = true`);
    await client.query(`delete from learn.lab_exercise where is_demo = true`);
    await client.query(`delete from learn.live_session where is_demo = true`);
    await client.query(`delete from learn.community where is_demo = true`);
    await client.query(`delete from learn.organisation where is_demo = true`);
    await client.query(`delete from learn.learning_resource where is_demo = true`);
    await client.query(`delete from learn.course where is_demo = true`);
    await client.query('commit');
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    await client.end();
  }
}

/** Seeds demo instructor, courses (en/te/hi), modules, lessons, resources & pending review request. */
export async function seedLearnDemo(database: string): Promise<void> {
  const client = new pg.Client(ownerConnection(database));
  await client.connect();
  try {
    await client.query('begin');

    const users = await client.query(`select id from identity.users where id = any($1::uuid[])`, [
      [INSTRUCTOR_ID, MENTOR_ID, ORG_ADMIN_ID, ADMIN_ID],
    ]);
    if (users.rowCount !== 4) {
      throw new Error('Run demo:reset before learn:demo.');
    }

    await client.query(`delete from learn.course_enrolment where course_id = any($1::uuid[])`, [
      [C1_ID, C2_ID, C3_ID, C4_ID],
    ]);
    await client.query(`delete from learn.learning_path where is_demo = true`);
    await client.query(`delete from learn.project where is_demo = true`);
    await client.query(`delete from learn.assessment where is_demo = true`);
    await client.query(`delete from learn.lab_exercise where is_demo = true`);
    await client.query(`delete from learn.live_session where is_demo = true`);
    await client.query(`delete from learn.community where is_demo = true`);
    await client.query(`delete from learn.organisation where is_demo = true`);
    await client.query(`delete from learn.learning_resource where is_demo = true`);
    await client.query(`delete from learn.course where is_demo = true`);

    await client.query(
      `insert into learn.instructor_profile
         (user_id, bio, expertise_summary, qualifications, website_url, verification_status, verified_by, verified_at, verification_notes)
       values
         ($1, 'Fictional instructor demonstrating structured web engineering and database courses in U LEARN.',
          'React, TypeScript, PostgreSQL & Accessibility', 'M.S. Computer Science (Demo)',
          'https://example.com/meera-rao', 'VERIFIED', $2, now(), 'Seeded demo instructor.')
       on conflict (user_id) do update set verification_status = 'VERIFIED'`,
      [INSTRUCTOR_ID, ADMIN_ID],
    );

    const catRes = await client.query(`select id, slug from learn.course_category`);
    const catMap = new Map<string, number>(catRes.rows.map((r) => [r.slug, r.id]));

    const courses = [
      {
        id: C1_ID,
        slug: 'accessible-react-typescript-demo',
        title: 'Accessible React & TypeScript Fundamentals',
        sub: 'Build clean, keyboard-friendly component interfaces without relying on heavy frameworks.',
        desc: 'Learn semantic HTML, focus management, typed React components, state colocation, and automated behavior testing with real hands-on exercises.',
        lang: 'en',
        diff: 'BEGINNER',
        type: 'PRACTICAL',
        mins: 180,
        cat: catMap.get('web-development') ?? null,
        outcomes: [
          'Build semantic accessible forms and navigation landmarks',
          'Apply strict TypeScript props and discriminated unions in React',
          'Write behavior-focused component tests',
        ],
        status: 'PUBLISHED',
        cert: true,
        skills: ['React', 'TypeScript', 'Accessibility'],
        modules: [
          {
            title: 'Foundations of Accessible Components',
            lessons: [
              {
                title: 'Semantic HTML before ARIA',
                type: 'TEXT',
                mins: 15,
                preview: true,
                text: 'Native HTML controls (<button>, <a href>, <label>, <fieldset>) ship keyboard interaction, focus rings, and screen reader roles automatically. Only reach for ARIA when native semantics cannot express the pattern.',
              },
              {
                title: 'Keyboard navigation & visible focus',
                type: 'VIDEO',
                mins: 20,
                preview: false,
                url: 'https://www.w3.org/WAI/tutorials/',
                text: 'Ensure every interactive control is reachable via Tab, supports Enter/Space activation, and renders a clear high-contrast :focus-visible ring.',
              },
            ],
          },
          {
            title: 'Strict TypeScript Patterns',
            lessons: [
              {
                title: 'Typing component state & API responses',
                type: 'TEXT',
                mins: 25,
                preview: false,
                text: 'Eliminate explicit any across API clients by defining shared DTO interfaces and handling loading, empty, and error states deterministically.',
              },
            ],
          },
        ],
      },
      {
        id: C2_ID,
        slug: 'postgresql-relational-design-te-demo',
        title: 'PostgreSQL Relational Modeling (Telugu Edition)',
        sub: 'తెలుగులో డేటాబేస్ డిజైన్, జాయిన్స్ మరియు ట్రాన్సాక్షన్లు నేర్చుకోండి.',
        desc: 'Hands-on guide to primary/foreign keys, normalization, indexing, least-privilege roles, and append-only audit tables using PostgreSQL. Human-authored multilingual sample.',
        lang: 'te',
        diff: 'INTERMEDIATE',
        type: 'DOCUMENT',
        mins: 150,
        cat: catMap.get('sql-reporting') ?? null,
        outcomes: [
          'Design normalized relational schemas with constraints',
          'Write safe parameterized queries and joins',
          'Protect append-only history tables with PostgreSQL grants',
        ],
        status: 'PUBLISHED',
        cert: true,
        skills: ['PostgreSQL', 'SQL', 'Database design'],
        modules: [
          {
            title: 'Schema Normalization & Constraints',
            lessons: [
              {
                title: 'Keys, unique indexes and CHECK constraints',
                type: 'DOCUMENT',
                mins: 20,
                preview: true,
                text: 'Always enforce invariants (like unique enrolments and non-negative scores) in PostgreSQL itself so concurrent requests cannot corrupt data.',
              },
              {
                title: 'Transactions & safe migrations',
                type: 'TEXT',
                mins: 25,
                preview: false,
                text: 'Wrap multi-step business workflows in ACID transactions and never edit a migration that has already been shared or applied.',
              },
            ],
          },
        ],
      },
      {
        id: C3_ID,
        slug: 'technical-communication-hi-demo',
        title: 'Clear Technical Writing & API Specs (Hindi Edition)',
        sub: 'स्पष्ट डॉक्यूमेंटेशन, एपीआई कॉन्ट्रैक्ट्स और समीक्षा नोट्स लिखें।',
        desc: 'Structured curriculum for writing concise architecture reviews, API specifications, bug reports, and stakeholder summaries in engineering teams.',
        lang: 'hi',
        diff: 'BEGINNER',
        type: 'TEXT',
        mins: 90,
        cat: catMap.get('technical-writing') ?? null,
        outcomes: [
          'Draft unambiguous API error and payload specifications',
          'Document risks and assumptions transparently',
        ],
        status: 'PUBLISHED',
        cert: false,
        skills: ['Communication'],
        modules: [
          {
            title: 'Structuring Engineering Documents',
            lessons: [
              {
                title: 'Audience, scope and explicit non-goals',
                type: 'TEXT',
                mins: 15,
                preview: true,
                text: 'State what is in scope, what is explicitly out of scope, and which decisions require stakeholder approval before writing code.',
              },
            ],
          },
        ],
      },
      {
        id: C4_ID,
        slug: 'rest-security-pending-demo',
        title: 'REST API Security Essentials (Pending Review)',
        sub: 'Draft submitted for Administrator publishing approval.',
        desc: 'Practical walkthrough covering CSRF double-submit protection, default-deny authorization guards, rate limiting, and safe audit logging without external AI dependencies.',
        lang: 'en',
        diff: 'ADVANCED',
        type: 'PRACTICAL',
        mins: 120,
        cat: catMap.get('backend-databases') ?? null,
        outcomes: ['Implement default-deny guards', 'Prevent IDOR and cross-tenant data leaks'],
        status: 'PENDING_REVIEW',
        cert: true,
        skills: ['REST APIs', 'Cybersecurity'],
        modules: [
          {
            title: 'Default-Deny Access Control',
            lessons: [
              {
                title: 'Deriving identity strictly from server sessions',
                type: 'TEXT',
                mins: 20,
                preview: true,
                text: 'Never trust userId or role claims passed from client payloads. Resolve identity and permissions from the database on every request.',
              },
            ],
          },
        ],
      },
    ];

    for (const c of courses) {
      await client.query(
        `insert into learn.course
           (id, instructor_id, category_id, slug, title, subtitle, description, language_code,
            difficulty, course_type, estimated_minutes, learning_outcomes, certificate_enabled,
            status, is_demo, published_at)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,true,$15)`,
        [
          c.id,
          INSTRUCTOR_ID,
          c.cat,
          c.slug,
          c.title,
          c.sub,
          c.desc,
          c.lang,
          c.diff,
          c.type,
          c.mins,
          c.outcomes,
          c.cert,
          c.status,
          c.status === 'PUBLISHED' ? new Date() : null,
        ],
      );

      if (c.skills.length > 0) {
        await client.query(
          `insert into learn.course_skill (course_id, skill_id)
           select $1, id from identity.skill where name = any($2::text[])
           on conflict do nothing`,
          [c.id, c.skills],
        );
      }

      let modOrd = 1;
      for (const m of c.modules) {
        const modRow = await client.query(
          `insert into learn.course_module (course_id, title, sort_order) values ($1, $2, $3) returning id`,
          [c.id, m.title, modOrd++],
        );
        const modId = modRow.rows[0].id as string;
        let lOrd = 1;
        for (const l of m.lessons) {
          await client.query(
            `insert into learn.lesson (module_id, title, lesson_type, content_text, media_url, duration_minutes, is_preview, sort_order)
             values ($1,$2,$3,$4,$5,$6,$7,$8)`,
            [modId, l.title, l.type, l.text, 'url' in l ? l.url : null, l.mins, l.preview, lOrd++],
          );
        }
      }

      if (c.status === 'PENDING_REVIEW') {
        await client.query(
          `insert into learn.course_publishing_request (course_id, submitted_by, status, submission_notes)
           values ($1, $2, 'PENDING', 'Demo course awaiting administrator approval.')`,
          [c.id, INSTRUCTOR_ID],
        );
      }
    }

    // Standalone curated resources (external HTTPS references)
    await client.query(
      `insert into learn.learning_resource (category_id, created_by, title, description, resource_type, difficulty, language_code, url, is_published, is_demo)
       values
         ($1, $4, 'MDN Web Docs — Accessibility Guide', 'Practical documentation on semantic HTML, ARIA and keyboard access.', 'DOCUMENTATION', 'BEGINNER', 'en', 'https://developer.mozilla.org/en-US/docs/Web/Accessibility', true, true),
         ($2, $4, 'PostgreSQL Official Tutorial', 'Hands-on SQL modeling, joins, views and transaction concepts.', 'DOCUMENTATION', 'INTERMEDIATE', 'en', 'https://www.postgresql.org/docs/current/tutorial.html', true, true),
         ($3, $4, 'Google Technical Writing Courses', 'Concise self-paced guide for clear engineering specs and docs.', 'EXTERNAL_COURSE', 'BEGINNER', 'en', 'https://developers.google.com/tech-writing', true, true)`,
      [
        catMap.get('web-development') ?? null,
        catMap.get('sql-reporting') ?? null,
        catMap.get('technical-writing') ?? null,
        INSTRUCTOR_ID,
      ],
    );

    // --- Phase 2: Demo Learning Path ---
    await client.query(
      `insert into learn.learning_path
         (id, created_by, category_id, slug, title, description, path_type, difficulty, language_code, learning_objectives, estimated_hours, status, is_demo)
       values ($1,$2,$3,'full-stack-foundations-demo','Full-Stack Web Engineering Foundations',
         'Structured rule-based progression from accessible React interfaces through PostgreSQL design and technical communication.',
         'TECHNOLOGY','BEGINNER','en',
         array['Build accessible TypeScript UIs','Design normalized PostgreSQL schemas','Write clear API specifications'],
         24,'PUBLISHED',true)`,
      [PATH_ID, INSTRUCTOR_ID, catMap.get('web-development') ?? null],
    );
    await client.query(
      `insert into learn.learning_path_stage (path_id, stage_order, title, description, stage_type, course_id, is_required, depends_on_stage_order) values
         ($1, 1, 'Accessible React & TypeScript', 'Complete semantic UI foundations first.', 'COURSE', $2, true, null),
         ($1, 2, 'PostgreSQL Relational Design', 'Learn normalized schemas, keys and ACID transactions.', 'COURSE', $3, true, 1),
         ($1, 3, 'Capstone Task Tracker Project', 'Deliver a full-stack project reviewed by a human instructor.', 'PROJECT', null, true, 2)`,
      [PATH_ID, C1_ID, C2_ID],
    );

    // --- Phase 2: Demo Project Studio Project ---
    await client.query(
      `insert into learn.project
         (id, created_by, category_id, course_id, slug, title, problem_statement, description, difficulty, required_skills, objectives, estimated_hours, deadline_days, status, is_demo)
       values ($1,$2,$3,$4,'accessible-study-planner-demo','Accessible Study Planner Web App',
         'Learners need a keyboard-friendly planner to organize courses, deadlines and revision intervals without complex setup.',
         'Build a responsive study planner using semantic HTML, accessible forms, strict TypeScript state and documented schema design.',
         'INTERMEDIATE', array['React','TypeScript','Accessibility'],
         array['Implement semantic form controls','Support keyboard-only navigation','Document REST payload contracts'],
         12, 14, 'PUBLISHED', true)`,
      [PROJ_ID, INSTRUCTOR_ID, catMap.get('web-development') ?? null, C1_ID],
    );
    await client.query(
      `insert into learn.project_task (project_id, task_order, title, description) values
         ($1, 1, 'Draft semantic HTML layout & landmarks', 'Use header, nav, main, section and labelled form controls.'),
         ($1, 2, 'Add accessible task creation & status toggle', 'Verify keyboard Tab/Enter behavior and clear error states.'),
         ($1, 3, 'Publish README with architecture notes', 'Document assumptions, known limits and test checklist.')`,
      [PROJ_ID],
    );
    await client.query(
      `insert into learn.project_milestone (project_id, milestone_order, title, deliverable_note, due_day) values
         ($1, 1, 'UI Wireframe & Semantic Prototype', 'Share repo link with accessible page skeleton.', 7),
         ($1, 2, 'Final Tested Submission', 'Include live demo link (optional) and completed checklist.', 14)`,
      [PROJ_ID],
    );

    // --- Phase 2: Demo Assessments (Objective + Mixed w/ Manual Review) ---
    await client.query(
      `insert into learn.assessment
         (id, course_id, created_by, title, description, assessment_type, difficulty, duration_minutes, passing_score_percent, negative_marking_percent, attempt_limit, is_demo)
       values
         ($1, $3, $4, 'Accessibility & Semantic HTML Quiz', 'Deterministic objective quiz verifying native HTML, focus rings and ARIA fundamentals.', 'QUIZ', 'BEGINNER', 15, 60, 0, 3, true),
         ($2, $3, $4, 'PostgreSQL Design Check (Manual Review)', 'Includes an objective question plus a short design answer graded by a human instructor.', 'ASSIGNMENT', 'INTERMEDIATE', 25, 60, 0, 2, true)`,
      [ASSESS_OBJ_ID, ASSESS_MIX_ID, C1_ID, INSTRUCTOR_ID],
    );
    const q1 = await client.query(
      `insert into learn.question (assessment_id, created_by, category, question_type, prompt, explanation, marks, sort_order)
       values ($1,$2,'Accessibility','MCQ','Which element should you use first for an action that submits a form without navigating?','Native <button type="submit"> includes keyboard Enter/Space support and screen reader semantics automatically.',2,1) returning id`,
      [ASSESS_OBJ_ID, INSTRUCTOR_ID],
    );
    await client.query(
      `insert into learn.question_option (question_id, option_text, is_correct, sort_order) values
         ($1,'<button type="submit">',true,1),
         ($1,'<div onClick={...}>',false,2),
         ($1,'<span role="text">',false,3)`,
      [q1.rows[0].id],
    );
    const q2 = await client.query(
      `insert into learn.question (assessment_id, created_by, category, question_type, prompt, explanation, marks, sort_order)
       values ($1,$2,'Accessibility','TRUE_FALSE','Native HTML labels and headings should generally be used before adding ARIA attributes.','First rule of ARIA: prefer native semantic HTML whenever possible.',1,2) returning id`,
      [ASSESS_OBJ_ID, INSTRUCTOR_ID],
    );
    await client.query(
      `insert into learn.question_option (question_id, option_text, is_correct, sort_order) values
         ($1,'True',true,1),
         ($1,'False',false,2)`,
      [q2.rows[0].id],
    );
    const mq1 = await client.query(
      `insert into learn.question (assessment_id, created_by, category, question_type, prompt, explanation, marks, sort_order)
       values ($1,$2,'PostgreSQL','MCQ','Which constraint prevents duplicate enrolments for the same user and course inside PostgreSQL?','A UNIQUE(course_id, user_id) constraint guarantees integrity even under concurrent writes.',2,1) returning id`,
      [ASSESS_MIX_ID, INSTRUCTOR_ID],
    );
    await client.query(
      `insert into learn.question_option (question_id, option_text, is_correct, sort_order) values
         ($1,'UNIQUE (course_id, user_id)',true,1),
         ($1,'DEFAULT now()',false,2),
         ($1,'CHECK (true)',false,3)`,
      [mq1.rows[0].id],
    );
    await client.query(
      `insert into learn.question (assessment_id, created_by, category, question_type, prompt, marks, sort_order)
       values ($1,$2,'PostgreSQL','SHORT_ANSWER','Explain briefly why append-only audit tables revoke UPDATE and DELETE permissions from the app database role.',3,2)`,
      [ASSESS_MIX_ID, INSTRUCTOR_ID],
    );

    // --- Phase 2: Verified Demo Mentor + Future Slots ---
    await client.query(
      `insert into learn.mentor_profile (user_id, headline, bio, expertise, qualifications, experience_years, languages, session_modes, verification_status, verified_by, verified_at, verification_notes)
       values ($1,'Staff Engineer & SQL Mentor (Demo)','Fictional mentor guiding learners on clean TypeScript architecture, code reviews and PostgreSQL.',
         array['TypeScript','React','PostgreSQL','System Design'],'B.Tech CS (Demo)',9,array['en','te'],array['ONLINE'],
         'VERIFIED',$2,now(),'Seeded demo mentor.')
       on conflict (user_id) do update set verification_status = 'VERIFIED'`,
      [MENTOR_ID, ADMIN_ID],
    );
    await client.query(`delete from learn.mentor_availability where mentor_id = $1`, [MENTOR_ID]);
    const slot1Start = new Date(Date.now() + 2 * 86_400_000);
    const slot1End = new Date(slot1Start.getTime() + 45 * 60_000);
    const slot2Start = new Date(Date.now() + 4 * 86_400_000);
    const slot2End = new Date(slot2Start.getTime() + 45 * 60_000);
    await client.query(
      `insert into learn.mentor_availability (mentor_id, starts_at, ends_at, session_mode, meeting_note) values
         ($1,$2,$3,'ONLINE','Code review or database schema walkthrough.'),
         ($1,$4,$5,'ONLINE','Career roadmap & project planning Q&A.')`,
      [MENTOR_ID, slot1Start, slot1End, slot2Start, slot2End],
    );

    // --- Phase 2: Demo Organisation + Department + Batch + Assignment ---
    await client.query(
      `insert into learn.organisation (id, name, slug, org_type, description, website_url, verification_status, is_demo, created_by)
       values ($1,'Nova5 Training Institute (Demo)','nova5-training-demo','TRAINING_INSTITUTE',
         'Demo organisation showcasing institutional departments, batches and course assignments.','https://example.com/nova5-training','VERIFIED',true,$2)`,
      [ORG_ID, ORG_ADMIN_ID],
    );
    await client.query(
      `insert into learn.organisation_member (organisation_id, user_id, org_role, status)
       values ($1,$2,'ORG_ADMIN','ACTIVE') on conflict do nothing`,
      [ORG_ID, ORG_ADMIN_ID],
    );
    const dept = await client.query(
      `insert into learn.org_department (organisation_id, name, code, description)
       values ($1,'Software Engineering','SWE','Full-stack and database cohorts.') returning id`,
      [ORG_ID],
    );
    const batch = await client.query(
      `insert into learn.org_batch (organisation_id, department_id, name, instructor_id, status)
       values ($1,$2,'Cohort 2026-A',$3,'ACTIVE') returning id`,
      [ORG_ID, dept.rows[0].id, INSTRUCTOR_ID],
    );
    await client.query(
      `insert into learn.org_course_assignment (organisation_id, batch_id, course_id, assigned_by)
       values ($1,$2,$3,$4)`,
      [ORG_ID, batch.rows[0].id, C1_ID, ORG_ADMIN_ID],
    );

    // --- Phase 3: Lab Exercises ---
    await client.query(
      `insert into learn.lab_exercise (id, course_id, created_by, slug, title, language, difficulty, instructions, starter_code, expected_output, execution_mode, status, is_demo) values
         ($1,$3,$4,'semantic-profile-card-html','Semantic Profile Card (HTML/CSS Sandbox)','HTML','BEGINNER',
          'Create an accessible profile card using <article>, <h2>, and a semantic <button> with high contrast styling. Preview runs in an isolated sandboxed iframe.',
          '<article style="font-family:sans-serif;padding:16px;border:1px solid #cbd5e1;border-radius:12px;max-width:320px">\n  <h2>Priya Nair</h2>\n  <p>Building accessible React apps.</p>\n  <button type="button" onclick="alert(''Connected!'')">Connect</button>\n</article>',
          'Accessible card with heading, paragraph and keyboard-focusable button.',
          'BROWSER_SANDBOX','PUBLISHED',true),
         ($2,$5,$4,'sql-join-enrolments-py','PostgreSQL Enrolment Join Query','SQL','INTERMEDIATE',
          'Write a SELECT query counting ACTIVE enrolments per published course. Remote SQL sandbox execution is not configured yet, so submissions are stored safely for review.',
          'select c.title, count(e.id) as active_learners\nfrom learn.course c\nleft join learn.course_enrolment e on e.course_id = c.id and e.status = ''ACTIVE''\nwhere c.status = ''PUBLISHED''\ngroup by c.title;',
          'Grouped count per published course title.',
          'CONTAINER_SANDBOX_REQUIRED','PUBLISHED',true)`,
      [LAB_HTML_ID, LAB_PY_ID, C1_ID, INSTRUCTOR_ID, C2_ID],
    );

    // --- Phase 3: Live Session ---
    const liveStart = new Date(Date.now() + 3 * 86_400_000);
    const liveEnd = new Date(liveStart.getTime() + 60 * 60_000);
    await client.query(
      `insert into learn.live_session (id, host_id, course_id, title, description, session_type, language_code, starts_at, ends_at, capacity, meeting_url, status, is_demo)
       values ($1,$2,$3,'Live Workshop: Semantic Forms & Accessibility','Interactive walkthrough building accessible React forms and keyboard navigation patterns. External link placeholder (demo).',
         'WORKSHOP','en',$4,$5,50,'https://example.com/live-demo-room','SCHEDULED',true)`,
      [LIVE_ID, INSTRUCTOR_ID, C1_ID, liveStart, liveEnd],
    );

    // --- Phase 3: Community + Starter Discussion ---
    await client.query(
      `insert into learn.community (id, slug, name, description, community_type, course_id, created_by, is_demo)
       values ($1,'web-engineering-hub','Web Engineering & SQL Community','Ask questions, share learning resources and discuss practical projects without spam.','SUBJECT',$2,$3,true)`,
      [COMM_ID, C1_ID, INSTRUCTOR_ID],
    );
    await client.query(
      `insert into learn.discussion (community_id, author_id, post_type, title, body, is_pinned)
       values ($1,$2,'ANNOUNCEMENT','Welcome to U LEARN Community','Introduce your current learning goal and share one practical project or concept you are practicing this week.',true)`,
      [COMM_ID, INSTRUCTOR_ID],
    );

    await client.query('commit');
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    await client.end();
  }
}
