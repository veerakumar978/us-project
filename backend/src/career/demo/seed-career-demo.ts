import pg from 'pg';
import { ownerConnection } from '../../platform/index.js';

const KAREN_ID = '00000000-0000-4000-8000-000000000004';
const MAYA_ID = '00000000-0000-4000-8000-000000000001';
const PRIYA_ID = '00000000-0000-4000-8000-000000000003';
const ADMIN_ID = '00000000-0000-4000-8000-000000000006';

const EMP_NORTHLAKE_ID = '10000000-0000-4000-8000-000000000001';
const EMP_HARBORVIEW_ID = '10000000-0000-4000-8000-000000000002';

const JOB_IDS = [
  '20000000-0000-4000-8000-000000000001',
  '20000000-0000-4000-8000-000000000002',
  '20000000-0000-4000-8000-000000000003',
  '20000000-0000-4000-8000-000000000004',
  '20000000-0000-4000-8000-000000000005',
];

/**
 * Seeds clearly labelled fictional U CAREER demo employers, jobs, Career DNA & discoverability.
 * Only runs when DEMO_MODE=true and never in production.
 */
export async function seedCareerDemo(database: string): Promise<void> {
  const client = new pg.Client(ownerConnection(database));
  await client.connect();
  try {
    await client.query('begin');

    // Verify demo users exist first
    const users = await client.query(`select id from identity.users where id = any($1::uuid[])`, [
      [KAREN_ID, MAYA_ID, PRIYA_ID, ADMIN_ID],
    ]);
    if (users.rowCount !== 4) {
      throw new Error('Run demo:reset for identity demo people before career:demo.');
    }

    // Clear previous demo employers/jobs safely (idempotent)
    await client.query(`delete from career.job_application where job_id = any($1::uuid[])`, [
      JOB_IDS,
    ]);
    await client.query(`delete from career.job where is_demo = true`);
    await client.query(`delete from career.employer where is_demo = true`);

    // 1. Fictional employers
    await client.query(
      `insert into career.employer
         (id, name, slug, description, website_url, industry, company_size, city, state, country, verification_status, is_demo, created_by)
       values
         ($1, 'Northlake Systems (Demo)', 'northlake-systems-demo',
          'Fictional software and cloud systems company used to demonstrate U CAREER recruitment workflows.',
          'https://example.com/northlake', 'Software & Cloud', '51_200', 'Minneapolis', 'MN', 'US',
          'VERIFIED', true, $3),
         ($2, 'Harborview Digital (Demo)', 'harborview-digital-demo',
          'Fictional product design and web engineering studio. Verification pending review.',
          'https://example.com/harborview', 'Digital Product Studio', '11_50', 'Austin', 'TX', 'US',
          'VERIFICATION_PENDING', true, $3)`,
      [EMP_NORTHLAKE_ID, EMP_HARBORVIEW_ID, KAREN_ID],
    );

    await client.query(
      `insert into career.employer_member (employer_id, user_id, org_role, status, title)
       values
         ($1, $2, 'OWNER', 'ACTIVE', 'Lead Technical Recruiter (Demo)'),
         ($3, $2, 'OWNER', 'ACTIVE', 'Talent Partner (Demo)')
       on conflict (employer_id, user_id) do nothing`,
      [EMP_NORTHLAKE_ID, KAREN_ID, EMP_HARBORVIEW_ID],
    );

    await client.query(
      `insert into career.employer_verification (employer_id, status, domain_checked, details_reviewed, last_reviewed_by, last_reviewed_at, notes)
       values
         ($1, 'VERIFIED', true, true, $3, now(), 'Demo verification seeded for POC testing.'),
         ($2, 'VERIFICATION_PENDING', false, false, null, null, 'Pending administrator review.')`,
      [EMP_NORTHLAKE_ID, EMP_HARBORVIEW_ID, ADMIN_ID],
    );

    // 2. Demo Jobs across opportunity types
    const catRes = await client.query(`select id, slug from career.job_category`);
    const catBySlug = new Map<string, number>(catRes.rows.map((r) => [r.slug, r.id]));

    const demoJobs = [
      {
        id: JOB_IDS[0],
        emp: EMP_NORTHLAKE_ID,
        cat: catBySlug.get('software-engineering') ?? null,
        title: 'Full Stack Developer (React & Node.js)',
        desc: 'Join our fictional platform team to build accessible React interfaces, RESTful Node.js APIs, and PostgreSQL data workflows. We evaluate practical evidence and clear engineering communication.',
        resp: 'Build and test end-to-end features; review pull requests; maintain database migrations and API contracts.',
        qual: 'Experience with TypeScript, React, Node.js and relational databases. Portfolio or project links welcomed.',
        opp: 'FULL_TIME',
        empType: 'FULL_TIME',
        arr: 'REMOTE',
        lvl: 'MID',
        minY: 2,
        maxY: 5,
        sMin: 105000,
        sMax: 135000,
        city: 'Minneapolis',
        state: 'MN',
        verif: 'DETAILS_CONFIRMED',
        reqSkills: ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'REST APIs'],
        prefSkills: ['Software testing', 'Accessibility', 'Git'],
      },
      {
        id: JOB_IDS[1],
        emp: EMP_NORTHLAKE_ID,
        cat: catBySlug.get('frontend-ui') ?? null,
        title: 'UI Engineer – Design Systems',
        desc: 'Partner with designers and frontend engineers to craft accessible, high-contrast React components and CSS design tokens across our web suite.',
        resp: 'Maintain component primitives; run keyboard and axe accessibility audits; document usage patterns.',
        qual: 'Strong HTML/CSS, React, TypeScript and WCAG accessibility awareness.',
        opp: 'FULL_TIME',
        empType: 'FULL_TIME',
        arr: 'HYBRID',
        lvl: 'MID',
        minY: 2,
        maxY: 4,
        sMin: 98000,
        sMax: 125000,
        city: 'Minneapolis',
        state: 'MN',
        verif: 'DETAILS_CONFIRMED',
        reqSkills: ['React', 'HTML and CSS', 'TypeScript', 'Accessibility'],
        prefSkills: ['UX design', 'Prototyping'],
      },
      {
        id: JOB_IDS[2],
        emp: EMP_HARBORVIEW_ID,
        cat: catBySlug.get('product-design') ?? null,
        title: 'Product Designer (Contract)',
        desc: 'Collaborate on a 6-month fictional SaaS redesign creating clear flows, interactive prototypes and usability test plans.',
        resp: 'Lead user interviews; prototype responsive screens; collaborate with frontend engineers.',
        qual: 'Strong UX portfolio demonstrating end-to-end research and prototyping.',
        opp: 'CONTRACT',
        empType: 'CONTRACT',
        arr: 'REMOTE',
        lvl: 'MID',
        minY: 3,
        maxY: 6,
        sMin: 65,
        sMax: 85,
        period: 'HOUR',
        city: 'Austin',
        state: 'TX',
        verif: 'VERIFICATION_PENDING',
        reqSkills: ['UX design', 'UX research', 'Prototyping'],
        prefSkills: ['Accessibility', 'Communication'],
      },
      {
        id: JOB_IDS[3],
        emp: EMP_NORTHLAKE_ID,
        cat: catBySlug.get('data-analytics') ?? null,
        title: 'Junior Data Analyst Apprenticeship',
        desc: 'Structured 12-month apprenticeship designed for career changers building real SQL reporting, data quality checks and stakeholder storytelling.',
        resp: 'Write SQL queries; clean datasets; build weekly visual summaries with mentorship.',
        qual: 'Curiosity for data, basic SQL or Excel familiarity, and clear communication.',
        opp: 'APPRENTICESHIP',
        empType: 'APPRENTICESHIP',
        arr: 'REMOTE',
        lvl: 'ENTRY',
        minY: 0,
        maxY: 1,
        sMin: 58000,
        sMax: 68000,
        city: 'Raleigh',
        state: 'NC',
        verif: 'DETAILS_CONFIRMED',
        reqSkills: ['SQL', 'Excel', 'Data analysis'],
        prefSkills: ['Data visualization', 'Python', 'Communication'],
      },
      {
        id: JOB_IDS[4],
        emp: EMP_HARBORVIEW_ID,
        cat: catBySlug.get('software-engineering') ?? null,
        title: 'Frontend Accessibility Audit Collaboration',
        desc: 'Short collaborative mentorship/project opportunity reviewing responsive web flows. Formal contracts handled in U Freelancing once live.',
        resp: 'Audit pages for keyboard navigation and screen reader labels; share actionable fixes.',
        qual: 'Interest in WCAG accessibility and semantic HTML.',
        opp: 'MENTORSHIP',
        empType: 'PART_TIME',
        arr: 'REMOTE',
        lvl: 'ENTRY',
        minY: 0,
        maxY: 2,
        sMin: null,
        sMax: null,
        city: 'Austin',
        state: 'TX',
        verif: 'VERIFICATION_PENDING',
        reqSkills: ['HTML and CSS', 'Accessibility'],
        prefSkills: ['React'],
      },
    ];

    for (const j of demoJobs) {
      await client.query(
        `insert into career.job
           (id, employer_id, created_by, category_id, title, description, responsibilities, qualifications,
            opportunity_type, employment_type, work_arrangement, experience_level, min_years_exp, max_years_exp,
            salary_min, salary_max, salary_currency, salary_period, salary_disclosed,
            location_city, location_state, location_country, openings, status, verification_status,
            is_demo, last_confirmed_at, published_at)
         values
           ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,'USD',$17,$18,$19,$20,'US',2,
            'PUBLISHED',$21,true,now(),now())`,
        [
          j.id,
          j.emp,
          KAREN_ID,
          j.cat,
          j.title,
          j.desc,
          j.resp,
          j.qual,
          j.opp,
          j.empType,
          j.arr,
          j.lvl,
          j.minY,
          j.maxY,
          j.sMin,
          j.sMax,
          j.period ?? 'YEAR',
          j.sMin !== null,
          j.city,
          j.state,
          j.verif,
        ],
      );
      await client.query(
        `insert into career.job_verification (job_id, status, employer_identity_status, recruiter_identity_status, last_confirmed_at)
         values ($1, $2, $3, 'EMPLOYER_CONFIRMED', now())`,
        [j.id, j.verif, j.emp === EMP_NORTHLAKE_ID ? 'VERIFIED' : 'VERIFICATION_PENDING'],
      );
      await client.query(
        `insert into career.job_status_history (job_id, previous_status, new_status, actor_id, reason)
         values ($1, null, 'PUBLISHED', $2, 'Demo listing published')`,
        [j.id, KAREN_ID],
      );
      await client.query(
        `insert into career.job_skill (job_id, skill_id, requirement_type)
         select $1, id, 'REQUIRED' from identity.skill where name = any($2::text[])`,
        [j.id, j.reqSkills],
      );
      await client.query(
        `insert into career.job_skill (job_id, skill_id, requirement_type)
         select $1, id, 'PREFERRED' from identity.skill where name = any($2::text[])
         on conflict do nothing`,
        [j.id, j.prefSkills],
      );
    }

    // 3. Seed demo Career DNA & discoverability for Maya Torres & Priya Nair
    await client.query(
      `insert into career.career_profile (user_id, target_role, years_experience, availability_status, preferred_arrangement, portfolio_url, github_url)
       values
         ($1, 'UI Engineer / Product Designer', 4, 'OPEN_TO_OPPORTUNITIES', 'REMOTE', 'https://example.com/maya-portfolio', 'https://github.com/example-maya'),
         ($2, 'Junior Data Analyst', 1, 'ACTIVELY_LOOKING', 'REMOTE', 'https://example.com/priya-sql', null)
       on conflict (user_id) do nothing`,
      [MAYA_ID, PRIYA_ID],
    );

const SAM_ID = '00000000-0000-4000-8000-000000000005';
    await client.query(
      `insert into career.candidate_discoverability (user_id, is_discoverable, consent_recorded_at, consent_version, allowed_fields)
       values
         ($1, true, now(), 'v1-poc', '{"headline":true,"location":true,"skills":true,"experience":true,"education":true,"evidence":true,"certifications":true,"goals":true}'::jsonb),
         ($2, true, now(), 'v1-poc', '{"headline":true,"location":true,"skills":true,"experience":true,"education":true,"evidence":true,"certifications":false,"goals":true}'::jsonb),
         ($3, true, now(), 'v1-poc', '{"headline":true,"location":true,"skills":true,"experience":true,"education":true,"evidence":true,"certifications":false,"goals":true}'::jsonb)
       on conflict (user_id) do update set allowed_fields = excluded.allowed_fields`,
      [MAYA_ID, PRIYA_ID, SAM_ID],
    );

    const mayaSkills = await client.query(
      `insert into career.candidate_skill (user_id, skill_id, proficiency_level, years_experience, evidence_status, is_primary)
       select $1, id, 'ADVANCED', 3, 'SELF_REPORTED', true from identity.skill
       where name = any($2::text[])
       on conflict (user_id, skill_id) do nothing
       returning id, skill_id`,
      [MAYA_ID, ['UX design', 'UX research', 'Prototyping', 'React', 'Accessibility']],
    );

    const mayaProject = await client.query(
      `insert into career.project_evidence (user_id, title, summary, contribution, live_url, source_module)
       select $1, 'Small Team Design System (Demo)', 'Built reusable accessible React components and prototypes for local SMB websites.',
              'Led user research, Figma prototypes and React component tokens.', 'https://example.com/maya-ds', 'U_CAREER'
       where not exists (select 1 from career.project_evidence where user_id = $1 and title = 'Small Team Design System (Demo)')
       returning id`,
      [MAYA_ID],
    );

    if (mayaSkills.rows.length > 0 && mayaProject.rows.length > 0) {
      const projId = mayaProject.rows[0].id;
      for (const s of mayaSkills.rows.slice(0, 2)) {
        await client.query(
          `insert into career.skill_evidence (user_id, candidate_skill_id, project_evidence_id, evidence_type, title, evidence_url, contribution_note, review_status)
           values ($1, $2, $3, 'PORTFOLIO', 'Design System Case Study (Demo)', 'https://example.com/maya-ds', 'Primary designer and prototype lead.', 'EVIDENCE_LINKED')`,
          [MAYA_ID, s.id, projId],
        );
        await client.query(
          `update career.candidate_skill set evidence_status = 'EVIDENCE_LINKED' where id = $1`,
          [s.id],
        );
      }
    }

    await client.query(
      `insert into career.candidate_skill (user_id, skill_id, proficiency_level, years_experience, evidence_status, is_primary)
       select $1, id, 'INTERMEDIATE', 1, 'SELF_REPORTED', true from identity.skill
       where name = any($2::text[])
       on conflict (user_id, skill_id) do nothing`,
      [PRIYA_ID, ['SQL', 'Excel', 'Data analysis', 'Teaching']],
    );

    const priyaSkills = await client.query(
      `select cs.id, s.name from career.candidate_skill cs
       join identity.skill s on s.id = cs.skill_id
       where cs.user_id = $1 and s.name = any($2::text[])`,
      [PRIYA_ID, ['SQL', 'Excel', 'Data analysis']],
    );

    let priyaProjId: string | null = null;
    const priyaProjExisting = await client.query(
      `select id from career.project_evidence where user_id = $1 and title = 'School Attendance & Grades SQL Dashboard (Demo)' limit 1`,
      [PRIYA_ID],
    );
    if (priyaProjExisting.rows.length > 0) {
      priyaProjId = priyaProjExisting.rows[0].id;
    } else {
      const priyaProjIns = await client.query(
        `insert into career.project_evidence (user_id, title, summary, contribution, live_url, source_module)
         values ($1, 'School Attendance & Grades SQL Dashboard (Demo)', 'Cleaned 1,200+ classroom rows in Excel and wrote SQL aggregations to flag at-risk cohorts.',
                 'Built schema, SQL CTEs, pivot charts and stakeholder summary deck.', 'https://example.com/priya-sql-dashboard', 'U_CAREER')
         returning id`,
        [PRIYA_ID],
      );
      priyaProjId = priyaProjIns.rows[0].id;
    }

    for (const s of priyaSkills.rows) {
      await client.query(
        `insert into career.skill_evidence (user_id, candidate_skill_id, project_evidence_id, evidence_type, title, evidence_url, contribution_note, review_status)
         select $1, $2, $3, 'PORTFOLIO', $4, 'https://example.com/priya-sql-dashboard', 'Verified query notebook & Excel workbook sample.', 'EVIDENCE_LINKED'
         where not exists (select 1 from career.skill_evidence where candidate_skill_id = $2 and title = $4)`,
        [PRIYA_ID, s.id, priyaProjId, `${s.name} Practical Case Study (Demo)`],
      );
      await client.query(
        `insert into career.skill_evidence (user_id, candidate_skill_id, evidence_type, title, evidence_url, contribution_note, review_status)
         select $1, $2, 'PORTFOLIO', $3, 'https://github.com/example-priya/sql-practice', 'Second linked sample demonstrating practical competence.', 'EVIDENCE_LINKED'
         where not exists (select 1 from career.skill_evidence where candidate_skill_id = $2 and title = $3)`,
        [PRIYA_ID, s.id, `${s.name} GitHub Practice Repo (Demo)`],
      );
      await client.query(
        `update career.candidate_skill set evidence_status = 'EVIDENCE_LINKED' where id = $1`,
        [s.id],
      );
    }

    // Seed Sam Okafor Career DNA & linked evidence so matching shows Supported skills
    await client.query(
      `insert into career.career_profile (user_id, target_role, years_experience, availability_status, preferred_arrangement, portfolio_url, github_url)
       values ($1, 'Business & Data Consultant', 5, 'OPEN_TO_OPPORTUNITIES', 'REMOTE', 'https://example.com/sam-portfolio', null)
       on conflict (user_id) do nothing`,
      [SAM_ID],
    );
    await client.query(
      `insert into career.candidate_skill (user_id, skill_id, proficiency_level, years_experience, evidence_status, is_primary)
       select $1, id, 'INTERMEDIATE', 3, 'SELF_REPORTED', true from identity.skill
       where name = any($2::text[])
       on conflict (user_id, skill_id) do nothing`,
      [SAM_ID, ['SQL', 'Excel', 'Data analysis', 'Project management', 'Business analysis']],
    );
    const samSkills = await client.query(
      `select cs.id, s.name from career.candidate_skill cs
       join identity.skill s on s.id = cs.skill_id
       where cs.user_id = $1 and s.name = any($2::text[])`,
      [SAM_ID, ['SQL', 'Excel', 'Data analysis']],
    );
    let samProjId: string | null = null;
    const samProjExisting = await client.query(
      `select id from career.project_evidence where user_id = $1 and title = 'SMB Operations Analytics Workbook (Demo)' limit 1`,
      [SAM_ID],
    );
    if (samProjExisting.rows.length > 0) {
      samProjId = samProjExisting.rows[0].id;
    } else {
      const samProjIns = await client.query(
        `insert into career.project_evidence (user_id, title, summary, contribution, live_url, source_module)
         values ($1, 'SMB Operations Analytics Workbook (Demo)', 'Built KPI SQL views and Excel margin models for three regional consulting clients.',
                 'Owned SQL reporting, data QA and executive KPI dashboards.', 'https://example.com/sam-ops-analytics', 'U_CAREER')
         returning id`,
        [SAM_ID],
      );
      samProjId = samProjIns.rows[0].id;
    }
    for (const s of samSkills.rows) {
      await client.query(
        `insert into career.skill_evidence (user_id, candidate_skill_id, project_evidence_id, evidence_type, title, evidence_url, contribution_note, review_status)
         select $1, $2, $3, 'PORTFOLIO', $4, 'https://example.com/sam-ops-analytics', 'Client reporting workbook (anonymized demo).', 'EVIDENCE_LINKED'
         where not exists (select 1 from career.skill_evidence where candidate_skill_id = $2 and title = $4)`,
        [SAM_ID, s.id, samProjId, `${s.name} Operations Case Study (Demo)`],
      );
      await client.query(
        `insert into career.skill_evidence (user_id, candidate_skill_id, evidence_type, title, evidence_url, contribution_note, review_status)
         select $1, $2, 'PORTFOLIO', $3, 'https://github.com/example-sam/ops-reporting', 'Second linked sample demonstrating practical competence.', 'EVIDENCE_LINKED'
         where not exists (select 1 from career.skill_evidence where candidate_skill_id = $2 and title = $3)`,
        [SAM_ID, s.id, `${s.name} GitHub Reporting Queries (Demo)`],
      );
      await client.query(
        `update career.candidate_skill set evidence_status = 'EVIDENCE_LINKED' where id = $1`,
        [s.id],
      );
    }

    await client.query('commit');
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    await client.end();
  }
}
