import pg from 'pg';
import { ownerConnection } from '../../platform/index.js';

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const MAYA = uid(1); // Freelancer (UX Design)
const DANIEL = uid(2); // Client (Bakery owner)
const SAM = uid(5); // Dual-mode (Freelancer + Client)

const CATEGORIES = [
  [
    'website-development',
    'Website Development',
    'Web apps, landing pages, and full-stack builds',
    1,
  ],
  ['ui-ux-design', 'UI/UX Design', 'Product design, wireframes, prototypes, and usability', 2],
  ['graphic-design', 'Graphic Design', 'Visual assets, marketing kits, and brand collateral', 3],
  ['logo-design', 'Logo Design', 'Brand marks, icons, and visual identity kits', 4],
  ['seo', 'SEO', 'Technical audits, keyword strategy, and search optimization', 5],
  ['digital-marketing', 'Digital Marketing', 'Campaigns, analytics, and customer growth', 6],
  ['video-editing', 'Video Editing', 'Product demos, reels, and post-production', 7],
  ['content-writing', 'Content Writing', 'Articles, UX copy, case studies, and documentation', 8],
  ['social-media', 'Social Media Management', 'Content calendars and audience engagement', 9],
  ['app-development', 'App Development', 'Mobile and cross-platform applications', 10],
  ['photography', 'Photography', 'Product, editorial, and local business photography', 11],
  [
    'business-consulting',
    'Business Consulting',
    'Operations, product discovery, and process design',
    12,
  ],
] as const;

/** Idempotent demo seeder for U FREELANCING. Runs via CLI only — never inside migrations. */
export async function seedFreelanceDemo(database: string): Promise<void> {
  const client = new pg.Client(ownerConnection(database));
  await client.connect();
  try {
    await client.query('begin');

    // 1. Seed DB-driven categories
    const catIds = new Map<string, number>();
    for (const [slug, name, description, order] of CATEGORIES) {
      const res = await client.query<{ id: number }>(
        `insert into freelance.category (slug, name, description, sort_order, is_active)
         values ($1, $2, $3, $4, true)
         on conflict (slug) do update set name = excluded.name, description = excluded.description
         returning id`,
        [slug, name, description, order],
      );
      catIds.set(slug, res.rows[0]!.id);
    }

    // 2. Check demo people exist before seeding user-owned rows
    const users = await client.query<{ id: string }>(
      `select id from identity.users where id = any($1::uuid[])`,
      [[MAYA, DANIEL, SAM]],
    );
    if (users.rowCount !== 3) {
      await client.query('commit');
      return;
    }

    // Freelancer profiles (availability + pricing)
    await client.query(
      `insert into freelance.freelancer_profile
         (user_id, availability, hourly_rate_cents, starting_price_cents, currency, experience_level, preferred_language)
       values
         ($1, 'AVAILABLE', 8500, 45000, 'USD', 'SENIOR', 'English'),
         ($2, 'BUSY', 9500, 60000, 'USD', 'SENIOR', 'English')
       on conflict (user_id) do nothing`,
      [MAYA, SAM],
    );

    // 3. Seed Services + Basic/Standard/Premium Price Cards if empty
    const svcCount = await client.query<{ count: string }>(
      'select count(*) from freelance.service',
    );
    if (Number(svcCount.rows[0]!.count) === 0) {
      const s1 = await client.query<{ id: string }>(
        `insert into freelance.service
           (freelancer_id, category_id, title, subcategory, description, cover_theme, status, is_demo)
         values
           ($1, $2, 'Responsive Website UX Audit & Redesign', 'Product Design',
            'Clear, accessible UX redesign for small-business websites and SaaS flows. Includes mobile layouts, component specs, and actionable usability fixes. (Demo service)',
            'teal', 'ACTIVE', true)
         returning id`,
        [MAYA, catIds.get('ui-ux-design')],
      );
      await client.query(
        `insert into freelance.service_package
           (service_id, tier, name, price_cents, currency, description, deliverables, delivery_days, revisions, extras)
         values
           ($1, 'BASIC', 'Basic', 45000, 'USD', 'Focused UX audit of up to 3 key screens with prioritized fixes.', ARRAY['Annotated UX audit PDF', 'Accessibility checklist', 'Actionable quick wins'], 4, 1, ARRAY['30-min walkthrough call']),
           ($1, 'STANDARD', 'Standard', 95000, 'USD', 'Redesign of up to 5 responsive pages with Figma component kit.', ARRAY['5 desktop + mobile layouts', 'Reusable component tokens', 'Developer handoff notes'], 7, 2, ARRAY['Interactive prototype']),
           ($1, 'PREMIUM', 'Premium', 180000, 'USD', 'End-to-end website UX redesign with usability test script and QA review.', ARRAY['Up to 10 responsive pages', 'Full design system', 'Clickable prototype', 'QA walkthrough'], 12, 3, ARRAY['Priority support'])`,
        [s1.rows[0]!.id],
      );

      const s2 = await client.query<{ id: string }>(
        `insert into freelance.service
           (freelancer_id, category_id, title, subcategory, description, cover_theme, status, is_demo)
         values
           ($1, $2, 'Small-Business Process & Launch Consulting', 'Operations',
            'Practical scoping, vendor evaluation, and milestone planning for founders launching digital tools without bloat. (Demo service)',
            'navy', 'ACTIVE', true)
         returning id`,
        [SAM, catIds.get('business-consulting')],
      );
      await client.query(
        `insert into freelance.service_package
           (service_id, tier, name, price_cents, currency, description, deliverables, delivery_days, revisions, extras)
         values
           ($1, 'BASIC', 'Basic', 60000, 'USD', 'Discovery workshop and concise 1-page action roadmap.', ARRAY['90-min discovery session', 'Prioritized roadmap doc'], 3, 1, ARRAY[]::text[]),
           ($1, 'STANDARD', 'Standard', 120000, 'USD', 'Complete scope specification, risk register, and sprint plan.', ARRAY['Scope brief', 'Risk & dependency register', '4-week execution plan'], 7, 2, ARRAY['Stakeholder review call'])`,
        [s2.rows[0]!.id],
      );
    }

    // 4. Seed Open Projects if empty
    const projCount = await client.query<{ count: string }>(
      'select count(*) from freelance.project',
    );
    if (Number(projCount.rows[0]!.count) === 0) {
      const p1 = await client.query<{ id: string }>(
        `insert into freelance.project
           (client_id, category_id, title, description, budget_type, budget_min_cents, budget_max_cents, currency, deadline, experience_level, work_mode, status, is_demo)
         values
           ($1, $2, 'Modern Pickup Ordering Page for Neighborhood Bakery',
            'We want a calm, mobile-friendly ordering flow where local customers can browse daily breads, choose a pickup slot, and confirm without confusion. (Demo project)',
            'RANGE', 80000, 140000, 'USD', current_date + 30, 'MID', 'REMOTE', 'OPEN', true)
         returning id`,
        [DANIEL, catIds.get('ui-ux-design')],
      );
      await client.query(
        `insert into freelance.project_skill (project_id, skill_id)
         select $1, id from identity.skill where name = any($2)`,
        [p1.rows[0]!.id, ['UX design', 'Prototyping']],
      );

      const p2 = await client.query<{ id: string }>(
        `insert into freelance.project
           (client_id, category_id, title, description, budget_type, budget_min_cents, budget_max_cents, currency, deadline, experience_level, work_mode, status, is_demo)
         values
           ($1, $2, 'Operations KPI Summary Dashboard Spec',
            'Looking for an analyst or consultant to define a simple weekly dashboard layout tracking customer orders, inventory waste, and repeat visits. (Demo project)',
            'FIXED', 90000, 90000, 'USD', current_date + 21, 'SENIOR', 'REMOTE', 'OPEN', true)
         returning id`,
        [SAM, catIds.get('business-consulting')],
      );
      await client.query(
        `insert into freelance.project_skill (project_id, skill_id)
         select $1, id from identity.skill where name = any($2)`,
        [p2.rows[0]!.id, ['Business analysis', 'Project management']],
      );
    }

    // 5. Seed U Proof portfolio items if empty
    const portCount = await client.query<{ count: string }>(
      'select count(*) from freelance.portfolio_item',
    );
    if (Number(portCount.rows[0]!.count) === 0) {
      await client.query(
        `insert into freelance.portfolio_item
           (freelancer_id, category_id, title, description, tools, cover_theme, live_url, duration_label, role_label, client_ref)
         values
           ($1, $2, 'Harbor Clinic Patient Booking UX',
            'Redesigned appointment scheduling for mobile accessibility, reducing drop-offs by clarifying insurance step copy. (Demo portfolio entry)',
            ARRAY['Figma', 'WCAG AA', 'Prototyping'], 'teal', 'https://example.com/harbor-ux', '4 weeks', 'Lead UX Designer', 'Harbor Clinic (fictional)'),
           ($3, $4, 'Retail Inventory Rollout Playbook',
            'Structured vendor selection and onboarding checklist for three neighborhood retail shops. (Demo portfolio entry)',
            ARRAY['Notion', 'Excel', 'Process Mapping'], 'navy', 'https://example.com/retail-ops', '3 weeks', 'Operations Consultant', 'Midtown Supply (fictional)')`,
        [MAYA, catIds.get('ui-ux-design'), SAM, catIds.get('business-consulting')],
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
