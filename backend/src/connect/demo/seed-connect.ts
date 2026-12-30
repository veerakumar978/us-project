import pg from 'pg';
import { ownerConnection } from '../../platform/index.js';

const userId = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const MAYA = userId(1);
const DANIEL = userId(2);
const PRIYA = userId(3);
const KAREN = userId(4);
const SAM = userId(5);

const CIRCLES = [
  {
    slug: 'developers-circle',
    name: 'Developers Circle',
    description:
      'Share architecture tips, code walkthroughs, debugging help, and modern web patterns.',
    category: 'Engineering',
    owner: MAYA,
  },
  {
    slug: 'startup-founders-circle',
    name: 'Startup Founders Circle',
    description:
      'Talk product discovery, early customers, pricing lessons, and building sustainably.',
    category: 'Entrepreneurship',
    owner: DANIEL,
  },
  {
    slug: 'digital-marketing-circle',
    name: 'Digital Marketing Circle',
    description: 'Practical SEO, content strategy, storytelling, and small-business growth ideas.',
    category: 'Marketing',
    owner: DANIEL,
  },
  {
    slug: 'designers-circle',
    name: 'Designers Circle',
    description: 'Critique UI/UX flows, design systems, accessibility, and interactive prototypes.',
    category: 'Design',
    owner: MAYA,
  },
  {
    slug: 'students-circle',
    name: 'Students Circle',
    description: 'First portfolios, career pivots, study plans, and peer encouragement.',
    category: 'Education',
    owner: PRIYA,
  },
  {
    slug: 'ai-technology-circle',
    name: 'AI and Technology Circle',
    description:
      'Discuss practical tooling, responsible engineering, and emerging industry shifts.',
    category: 'Technology',
    owner: SAM,
  },
];

const CHALLENGES = [
  {
    slug: 'build-a-portfolio-website',
    title: 'Build a personal portfolio website',
    description:
      'Design and publish a clean, accessible single-page portfolio showcasing two real projects and contact links.',
    category: 'Design',
    difficulty: 'BEGINNER',
    instructions:
      'Include a clear headline, 2–3 case studies explaining the problem and outcome, keyboard-friendly navigation, and a live HTTPS link or GitHub repo.',
  },
  {
    slug: 'create-a-react-application',
    title: 'Create an interactive React task board',
    description:
      'Build a responsive React + TypeScript app with filtering, form validation, and persistent state.',
    category: 'Engineering',
    difficulty: 'INTERMEDIATE',
    instructions:
      'Support adding, filtering, and completing items with inline validation errors. Share a GitHub repository URL and a short note about your state architecture.',
  },
  {
    slug: 'design-a-landing-page',
    title: 'Design a conversion-ready landing page',
    description:
      'Create a calm, high-trust landing page for a fictional local service business with strong visual hierarchy.',
    category: 'Design',
    difficulty: 'BEGINNER',
    instructions:
      'Focus on one clear primary CTA, readable typography, accessible contrast (WCAG AA), and a responsive mobile view.',
  },
  {
    slug: 'build-a-rest-api',
    title: 'Build a validated REST API endpoint',
    description:
      'Design and implement CRUD endpoints with schema validation, pagination, and clear error responses.',
    category: 'Engineering',
    difficulty: 'INTERMEDIATE',
    instructions:
      'Document your routes, enforce ownership checks, handle invalid IDs cleanly (400/404), and share a repo or API specification link.',
  },
  {
    slug: 'solve-a-business-problem',
    title: 'Solve a practical small-business problem',
    description:
      'Write a concise 1-page proposal or dashboard plan that helps a neighborhood business save 5 hours per week.',
    category: 'Operations',
    difficulty: 'ADVANCED',
    instructions:
      'Define the current bottleneck, proposed low-cost workflow, risks, and how success will be measured. Share a public doc or prototype link.',
  },
];

/** Idempotent demo seeder for U Connect. Runs via CLI with the owner DB role, never inside migrations. */
export async function seedConnectDemo(database: string): Promise<void> {
  const client = new pg.Client(ownerConnection(database));
  await client.connect();
  try {
    await client.query('begin');

    // Only proceed if the demo users exist (run demo:reset first if needed).
    const users = await client.query<{ id: string }>(
      `select id from identity.users where id = any($1::uuid[])`,
      [[MAYA, DANIEL, PRIYA, KAREN, SAM]],
    );
    if (users.rowCount !== 5) {
      throw new Error('Demo people are missing. Run `npm --prefix backend run demo:reset` first.');
    }

    // 1. Seed 6 U Circles
    const circleIds = new Map<string, string>();
    for (const c of CIRCLES) {
      const res = await client.query<{ id: string }>(
        `insert into connect.circle (slug, name, description, category, owner_id)
         values ($1, $2, $3, $4, $5)
         on conflict (slug) do update set description = excluded.description
         returning id`,
        [c.slug, c.name, c.description, c.category, c.owner],
      );
      circleIds.set(c.slug, res.rows[0]!.id);
    }

    // Circle memberships
    const memberships: [string, string, string][] = [
      ['designers-circle', MAYA, 'OWNER'],
      ['developers-circle', MAYA, 'MEMBER'],
      ['developers-circle', PRIYA, 'MEMBER'],
      ['developers-circle', SAM, 'MODERATOR'],
      ['startup-founders-circle', DANIEL, 'OWNER'],
      ['startup-founders-circle', SAM, 'MEMBER'],
      ['digital-marketing-circle', DANIEL, 'OWNER'],
      ['students-circle', PRIYA, 'OWNER'],
      ['students-circle', KAREN, 'MEMBER'],
      ['ai-technology-circle', SAM, 'OWNER'],
      ['ai-technology-circle', PRIYA, 'MEMBER'],
    ];
    for (const [slug, uid, role] of memberships) {
      await client.query(
        `insert into connect.circle_membership (circle_id, user_id, member_role)
         values ($1, $2, $3) on conflict do nothing`,
        [circleIds.get(slug), uid, role],
      );
    }

    // 2. Seed 5 Practical Challenges
    for (const ch of CHALLENGES) {
      await client.query(
        `insert into connect.challenge (slug, title, description, category, difficulty, instructions, is_demo)
         values ($1, $2, $3, $4, $5, $6, true)
         on conflict (slug) do nothing`,
        [ch.slug, ch.title, ch.description, ch.category, ch.difficulty, ch.instructions],
      );
    }

    // 3. Seed demo relationships (Connections + Follows)
    const conns: [string, string][] = [
      [MAYA, DANIEL],
      [MAYA, PRIYA],
      [KAREN, SAM],
      [DANIEL, SAM],
    ];
    for (const [a, b] of conns) {
      const [low, high] = a < b ? [a, b] : [b, a];
      await client.query(
        `insert into connect.connection (user_low_id, user_high_id)
         values ($1, $2) on conflict do nothing`,
        [low, high],
      );
    }
    const follows: [string, string][] = [
      [MAYA, SAM],
      [PRIYA, MAYA],
      [PRIYA, KAREN],
      [DANIEL, MAYA],
      [KAREN, PRIYA],
    ];
    for (const [f, t] of follows) {
      await client.query(
        `insert into connect.follow (follower_id, following_id)
         values ($1, $2) on conflict do nothing`,
        [f, t],
      );
    }

    // 4. Only seed sample posts, projects, skill proofs, and collaborations if empty.
    const postCount = await client.query<{ count: string }>('select count(*) from connect.post');
    if (Number(postCount.rows[0]!.count) === 0) {
      // Build in Public projects
      const proj1 = await client.query<{ id: string }>(
        `insert into connect.project_progress (owner_id, title, description, category, status, external_url, cover_theme)
         values ($1, 'Bakery Order Flow Redesign', 'Documenting a calm, mobile-first online ordering flow built with accessible components for a local bakery. (Demo project)', 'Design', 'BUILDING', 'https://example.com/bakery-case-study', 'teal')
         returning id`,
        [MAYA],
      );
      const proj2 = await client.query<{ id: string }>(
        `insert into connect.project_progress (owner_id, title, description, category, status, external_url, cover_theme)
         values ($1, 'SQL Habit Tracker for Career Switchers', 'A small public workbook tracking 30 daily SQL queries while moving from teaching into data analytics. (Demo project)', 'Education', 'BUILDING', 'https://github.com/example/sql-habit-tracker', 'indigo')
         returning id`,
        [PRIYA],
      );

      // Feed posts covering every type: UPDATE, BUILD_UPDATE, HELP_REQUEST, RESOURCE_SHARE
      const p1 = await client.query<{ id: string }>(
        `insert into connect.post (author_id, post_type, body, project_id, link_url, link_title, link_host_type)
         values ($1, 'BUILD_UPDATE', $2, $3, 'https://example.com/bakery-case-study', 'Bakery Checkout Wireframes (Demo)', 'OTHER')
         returning id`,
        [
          MAYA,
          'Week 2 update on the Bakery Order Flow Redesign: simplified checkout from 5 steps down to 2 screens with clearer pickup time slots. Would love quick feedback on the keyboard tab order! (Demo post)',
          proj1.rows[0]!.id,
        ],
      );
      const p2 = await client.query<{ id: string }>(
        `insert into connect.post (author_id, post_type, body, help_status)
         values ($1, 'HELP_REQUEST', $2, 'OPEN')
         returning id`,
        [
          PRIYA,
          'U Help question: When integrating a React form with a REST API that returns field-level validation errors, how do you keep focus management accessible for screen reader users without losing typed values? (Demo post)',
        ],
      );
      await client.query(
        `insert into connect.post (author_id, post_type, body, link_url, link_title, link_host_type)
         values ($1, 'RESOURCE_SHARE', $2, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'External Learning Video Link (Sample)', 'YOUTUBE')`,
        [
          KAREN,
          'Sharing a quick reminder for anyone interviewing for product or engineering roles this quarter: explain one trade-off you actually made, not just the happy path. Great primer linked below. (Demo post)',
        ],
      );
      await client.query(
        `insert into connect.post (author_id, post_type, body, project_id)
         values ($1, 'BUILD_UPDATE', $2, $3)`,
        [
          PRIYA,
          'Day 12 of SQL Habit Tracker: finally clicked on window functions (ROW_NUMBER vs RANK) using real attendance examples from my teaching days. (Demo post)',
          proj2.rows[0]!.id,
        ],
      );
      await client.query(
        `insert into connect.post (author_id, post_type, body)
         values ($1, 'UPDATE', $2)`,
        [
          SAM,
          'Simple rule that saves small teams hours every week: agree on "done" criteria before opening the first pull request. Clear expectations beat long status meetings. (Demo post)',
        ],
      );
      // Circle discussion post
      await client.query(
        `insert into connect.post (author_id, circle_id, post_type, body)
         values ($1, $2, 'UPDATE', $3)`,
        [
          MAYA,
          circleIds.get('designers-circle'),
          'Welcome to Designers Circle! Drop one accessibility tweak that immediately improved one of your recent interfaces. (Demo post)',
        ],
      );

      // Comments & reactions
      await client.query(
        `insert into connect.comment (post_id, author_id, body)
         values ($1, $2, 'Putting an ErrorSummary box above the form that receives focus on submit—with anchor links straight to each field—works wonderfully with screen readers!')`,
        [p2.rows[0]!.id, MAYA],
      );
      await client.query(
        `insert into connect.reaction (post_id, user_id, reaction_type)
         values ($1, $2, 'INSIGHTFUL'), ($1, $3, 'LIKE'), ($4, $5, 'HELPFUL')
         on conflict do nothing`,
        [p1.rows[0]!.id, DANIEL, SAM, p2.rows[0]!.id, KAREN],
      );
    }

    // 5. SkillProof samples
    const proofCount = await client.query<{ count: string }>(
      'select count(*) from connect.skill_proof',
    );
    if (Number(proofCount.rows[0]!.count) === 0) {
      await client.query(
        `insert into connect.skill_proof (user_id, skill_name, description, project_title, github_url, portfolio_url, status)
         values
           ($1, 'UX Design', 'Led responsive redesign and usability walkthroughs reducing order errors in checkout flows. (Demo entry)', 'Bakery Order Flow', 'https://github.com/example/bakery-ux', 'https://example.com/maya-portfolio', 'EVIDENCE_LINKED'),
           ($2, 'SQL & Data Analysis', 'Built weekly reporting queries and pivot summaries to track learner progress across 4 cohorts. (Demo entry)', 'SQL Habit Tracker', 'https://github.com/example/sql-habit-tracker', null, 'EVIDENCE_LINKED'),
           ($3, 'Project Management', 'Scoped and coordinated cross-functional milestones for small-business digital rollouts. (Demo entry)', 'Local Ops Rollout', null, null, 'SELF_REPORTED')`,
        [MAYA, PRIYA, SAM],
      );
    }

    // 6. Collaboration opportunities
    const collabCount = await client.query<{ count: string }>(
      'select count(*) from connect.collaboration',
    );
    if (Number(collabCount.rows[0]!.count) === 0) {
      const c1 = await client.query<{ id: string }>(
        `insert into connect.collaboration (owner_id, title, description, category, availability_note, status)
         values ($1, 'StudyBuddy Mini — Education Web Prototype', 'Looking for a UX designer and a beginner-friendly SQL contributor to collaborate on an open learning tracker prototype over 4 weekends. (Demo)', 'Education', '4–6 hrs/week, async', 'OPEN')
         returning id`,
        [PRIYA],
      );
      const c2 = await client.query<{ id: string }>(
        `insert into connect.collaboration (owner_id, title, description, category, availability_note, status)
         values ($1, 'Accessible Small-Business Component Kit', 'Collaborating on a clean set of WCAG AA buttons, forms, and menus tailored for neighborhood retail sites. (Demo)', 'Design', 'Flexible, 2–4 hrs/week', 'OPEN')
         returning id`,
        [MAYA],
      );
      await client.query(
        `insert into connect.collaboration_skill (collaboration_id, skill_id)
         select $1, id from identity.skill where name = any($2)`,
        [c1.rows[0]!.id, ['UX design', 'SQL']],
      );
      await client.query(
        `insert into connect.collaboration_skill (collaboration_id, skill_id)
         select $1, id from identity.skill where name = any($2)`,
        [c2.rows[0]!.id, ['UX design', 'Prototyping']],
      );
    }

    await client.query('commit');
  } catch (err) {
    await client.query('rollback');
    throw err;
  } finally {
    await client.end();
  }
}
