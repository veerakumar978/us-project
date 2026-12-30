-- Non-user reference data for U CAREER: extra skills, job categories, illustrative role blueprints,
-- fallback learning catalog (clearly flagged), and curated interview practice questions.

-- Add common engineering & career skills to shared identity.skill without touching 0004.
insert into identity.skill (name)
select v.name from (values
  ('PostgreSQL'), ('REST APIs'), ('System design'), ('Git'), ('Docker'),
  ('CI/CD'), ('Accessibility'), ('GraphQL'), ('Communication'), ('Agile')
) as v(name)
where not exists (select 1 from identity.skill s where lower(s.name) = lower(v.name));

insert into career.job_category (slug, name) values
  ('software-engineering', 'Software Engineering'),
  ('frontend-ui', 'Frontend & UI Engineering'),
  ('data-analytics', 'Data & Analytics'),
  ('product-design', 'Product & UX Design'),
  ('cloud-devops', 'Cloud & DevOps'),
  ('quality-testing', 'Quality & Testing'),
  ('project-product', 'Product & Project Management'),
  ('marketing-growth', 'Marketing & Growth'),
  ('operations-support', 'Operations & Support'),
  ('security', 'Cybersecurity')
on conflict (slug) do nothing;

-- Illustrative role blueprints for Career Twin, Skill Gap, Interview Arena & Scenario Simulator.
insert into career.role_blueprint (code, title, category, seniority, summary, next_roles, suggested_projects, is_illustrative) values
  ('FRONTEND_DEV', 'Frontend Developer', 'Frontend & UI Engineering', 'MID',
   'Builds accessible, responsive web interfaces using modern JavaScript, React, HTML/CSS and API integration.',
   array['UI Engineer', 'Full Stack Developer', 'Senior Frontend Developer'],
   array['Build a responsive accessible dashboard consuming a REST API', 'Publish a reusable component library with unit tests'],
   true),
  ('UI_ENGINEER', 'UI Engineer', 'Frontend & UI Engineering', 'MID',
   'Bridges design systems and frontend engineering with strong accessibility, layout, interaction and prototyping craft.',
   array['Senior Frontend Developer', 'Design Systems Lead', 'Frontend Developer'],
   array['Create an accessible design token & component system in React', 'Conduct a WCAG keyboard navigation audit and fix report'],
   true),
  ('FULL_STACK_DEV', 'Full Stack Developer', 'Software Engineering', 'MID',
   'Delivers end-to-end features across web UIs, backend APIs, relational databases, authentication and automated testing.',
   array['Senior Full Stack Developer', 'Software Engineer', 'Backend Lead'],
   array['Ship a full-stack task tracker with PostgreSQL migrations and auth', 'Add integration & E2E tests covering core user flows'],
   true),
  ('SENIOR_FULL_STACK', 'Senior Full Stack Developer', 'Software Engineering', 'SENIOR',
   'Architects maintainable distributed web systems, mentors peers, enforces security and guides CI/CD and reliability practices.',
   array['Staff Software Engineer', 'Engineering Manager', 'Solutions Architect'],
   array['Design and document a modular monolith architecture with threat model', 'Optimize slow SQL queries and measure before/after latency'],
   true),
  ('SOFTWARE_ENGINEER', 'Software Engineer', 'Software Engineering', 'MID',
   'Designs, builds, tests and maintains reliable software systems with strong engineering fundamentals and collaboration.',
   array['Senior Full Stack Developer', 'Backend Engineer', 'Technical Lead'],
   array['Build a typed REST service with automated integration tests', 'Implement rate limiting and structured error handling'],
   true),
  ('DATA_ANALYST', 'Data Analyst', 'Data & Analytics', 'ENTRY',
   'Turns structured business data into clear SQL queries, visualizations and actionable recommendations.',
   array['Senior Data Analyst', 'Analytics Engineer', 'Product Analyst'],
   array['Analyze a public dataset with SQL and publish an executive visual report', 'Build an automated data-quality validation spreadsheet'],
   true),
  ('PRODUCT_DESIGNER', 'Product Designer', 'Product & UX Design', 'MID',
   'Researches user needs, creates flows and interactive prototypes, and partners with engineers to ship usable products.',
   array['Senior Product Designer', 'Design Systems Lead', 'Product Manager'],
   array['Publish a 3-screen usability case study with before/after prototypes', 'Design a responsive mobile-first job search flow'],
   true)
on conflict (code) do nothing;

-- Role skill requirements (references shared identity.skill).
insert into career.role_skill_requirement (role_blueprint_id, skill_id, importance, target_level, rationale)
select rb.id, s.id, req.importance, req.target_level, req.rationale
from (values
  ('FRONTEND_DEV', 'JavaScript', 'CORE', 'ADVANCED', 'Core language for browser interactivity and state logic.'),
  ('FRONTEND_DEV', 'TypeScript', 'CORE', 'INTERMEDIATE', 'Reduces UI runtime bugs and scales component APIs.'),
  ('FRONTEND_DEV', 'React', 'CORE', 'INTERMEDIATE', 'Widely used component framework for modern web apps.'),
  ('FRONTEND_DEV', 'HTML and CSS', 'CORE', 'ADVANCED', 'Foundation for semantic markup and responsive layouts.'),
  ('FRONTEND_DEV', 'REST APIs', 'CORE', 'INTERMEDIATE', 'Connects frontend interfaces to backend data services.'),
  ('FRONTEND_DEV', 'Accessibility', 'RECOMMENDED', 'INTERMEDIATE', 'Ensures keyboard, screen reader and contrast usability.'),
  ('FRONTEND_DEV', 'Software testing', 'RECOMMENDED', 'INTERMEDIATE', 'Protects critical UI journeys against regressions.'),
  ('FRONTEND_DEV', 'Git', 'CORE', 'INTERMEDIATE', 'Essential for collaborative version control.'),

  ('UI_ENGINEER', 'HTML and CSS', 'CORE', 'EXPERT', 'Precision layout, tokens and responsive styling.'),
  ('UI_ENGINEER', 'Accessibility', 'CORE', 'ADVANCED', 'WCAG compliance and inclusive component behavior.'),
  ('UI_ENGINEER', 'React', 'CORE', 'INTERMEDIATE', 'Building composable design-system primitives.'),
  ('UI_ENGINEER', 'TypeScript', 'CORE', 'INTERMEDIATE', 'Strongly typed component props and tokens.'),
  ('UI_ENGINEER', 'UX design', 'RECOMMENDED', 'INTERMEDIATE', 'Shared vocabulary with designers for interaction polish.'),
  ('UI_ENGINEER', 'Prototyping', 'RECOMMENDED', 'INTERMEDIATE', 'Rapidly validate interactions before production code.'),

  ('FULL_STACK_DEV', 'JavaScript', 'CORE', 'ADVANCED', 'Used across both browser and Node.js runtimes.'),
  ('FULL_STACK_DEV', 'TypeScript', 'CORE', 'INTERMEDIATE', 'Shared end-to-end API and UI type safety.'),
  ('FULL_STACK_DEV', 'React', 'CORE', 'INTERMEDIATE', 'Frontend interface architecture and state handling.'),
  ('FULL_STACK_DEV', 'Node.js', 'CORE', 'INTERMEDIATE', 'Server-side API and business logic runtime.'),
  ('FULL_STACK_DEV', 'REST APIs', 'CORE', 'INTERMEDIATE', 'Clean HTTP contract design and error handling.'),
  ('FULL_STACK_DEV', 'PostgreSQL', 'CORE', 'INTERMEDIATE', 'Relational modeling, constraints and migrations.'),
  ('FULL_STACK_DEV', 'SQL', 'CORE', 'INTERMEDIATE', 'Querying, indexing and transactional data safety.'),
  ('FULL_STACK_DEV', 'Software testing', 'CORE', 'INTERMEDIATE', 'Automated unit, integration and E2E confidence.'),
  ('FULL_STACK_DEV', 'Git', 'CORE', 'INTERMEDIATE', 'Branching, reviews and safe releases.'),

  ('SENIOR_FULL_STACK', 'TypeScript', 'CORE', 'EXPERT', 'Leads architecture decisions in strongly typed codebases.'),
  ('SENIOR_FULL_STACK', 'React', 'CORE', 'ADVANCED', 'Frontend performance and design-system governance.'),
  ('SENIOR_FULL_STACK', 'Node.js', 'CORE', 'ADVANCED', 'Robust backend services and modularity.'),
  ('SENIOR_FULL_STACK', 'PostgreSQL', 'CORE', 'ADVANCED', 'Schema design, query tuning and transaction safety.'),
  ('SENIOR_FULL_STACK', 'System design', 'CORE', 'ADVANCED', 'Balances scalability, maintainability and tradeoffs.'),
  ('SENIOR_FULL_STACK', 'Cybersecurity', 'CORE', 'INTERMEDIATE', 'Auth, authorization, input validation and threat modeling.'),
  ('SENIOR_FULL_STACK', 'CI/CD', 'RECOMMENDED', 'INTERMEDIATE', 'Automates testing, checks and reliable deployments.'),
  ('SENIOR_FULL_STACK', 'Docker', 'RECOMMENDED', 'INTERMEDIATE', 'Reproducible runtime environments.'),
  ('SENIOR_FULL_STACK', 'Leadership', 'RECOMMENDED', 'INTERMEDIATE', 'Mentoring engineers and guiding technical decisions.'),
  ('SENIOR_FULL_STACK', 'Software testing', 'CORE', 'ADVANCED', 'Drives high-confidence automated test strategies.'),

  ('SOFTWARE_ENGINEER', 'TypeScript', 'CORE', 'INTERMEDIATE', 'Maintainable application code.'),
  ('SOFTWARE_ENGINEER', 'Java', 'OPTIONAL', 'INTERMEDIATE', 'Common enterprise backend language option.'),
  ('SOFTWARE_ENGINEER', 'Python', 'OPTIONAL', 'INTERMEDIATE', 'Useful for scripting, APIs and automation.'),
  ('SOFTWARE_ENGINEER', 'SQL', 'CORE', 'INTERMEDIATE', 'Working safely with relational stores.'),
  ('SOFTWARE_ENGINEER', 'REST APIs', 'CORE', 'INTERMEDIATE', 'Service interface design.'),
  ('SOFTWARE_ENGINEER', 'Software testing', 'CORE', 'INTERMEDIATE', 'Verification of business rules.'),
  ('SOFTWARE_ENGINEER', 'Git', 'CORE', 'INTERMEDIATE', 'Collaborative delivery.'),
  ('SOFTWARE_ENGINEER', 'Communication', 'RECOMMENDED', 'INTERMEDIATE', 'Clear technical specs and code review feedback.'),

  ('DATA_ANALYST', 'SQL', 'CORE', 'ADVANCED', 'Extracts, joins and aggregates relational datasets.'),
  ('DATA_ANALYST', 'Excel', 'CORE', 'INTERMEDIATE', 'Everyday spreadsheet analysis and pivot modeling.'),
  ('DATA_ANALYST', 'Data analysis', 'CORE', 'INTERMEDIATE', 'Structured problem framing and statistical checks.'),
  ('DATA_ANALYST', 'Data visualization', 'CORE', 'INTERMEDIATE', 'Communicates insights clearly to stakeholders.'),
  ('DATA_ANALYST', 'Python', 'RECOMMENDED', 'BEGINNER', 'Automation and exploratory analysis.'),
  ('DATA_ANALYST', 'Communication', 'CORE', 'INTERMEDIATE', 'Explains findings clearly to non-technical teams.'),

  ('PRODUCT_DESIGNER', 'UX design', 'CORE', 'ADVANCED', 'End-to-end user flow and information architecture.'),
  ('PRODUCT_DESIGNER', 'UX research', 'CORE', 'INTERMEDIATE', 'Validates assumptions with real user feedback.'),
  ('PRODUCT_DESIGNER', 'Prototyping', 'CORE', 'ADVANCED', 'Interactive flows for stakeholder and user testing.'),
  ('PRODUCT_DESIGNER', 'Accessibility', 'RECOMMENDED', 'INTERMEDIATE', 'Inclusive contrast, focus and hierarchy choices.'),
  ('PRODUCT_DESIGNER', 'Communication', 'CORE', 'INTERMEDIATE', 'Collaborates effectively across product and engineering.')
) as req(role_code, skill_name, importance, target_level, rationale)
join career.role_blueprint rb on rb.code = req.role_code
join identity.skill s on lower(s.name) = lower(req.skill_name)
on conflict (role_blueprint_id, skill_id) do nothing;

-- Fallback learning catalog (explicitly flagged until U Learn live integration exists).
insert into career.learning_resource_catalog (skill_id, title, provider, resource_type, level, url, description, is_fallback_catalog, source_module)
select s.id, item.title, item.provider, item.rtype, item.lvl, item.url, item.descr, true, 'FALLBACK_CATALOG'
from (values
  ('React', 'React Official Documentation & Learn Guide', 'react.dev', 'DOCUMENTATION', 'INTERMEDIATE', 'https://react.dev/learn', 'Interactive guide to components, hooks, state and data flow in modern React.'),
  ('TypeScript', 'TypeScript Handbook', 'typescriptlang.org', 'DOCUMENTATION', 'INTERMEDIATE', 'https://www.typescriptlang.org/docs/handbook/intro.html', 'Official reference covering types, narrowing, generics and strict mode.'),
  ('Node.js', 'Node.js Learn: Getting Started & Async Patterns', 'nodejs.org', 'DOCUMENTATION', 'INTERMEDIATE', 'https://nodejs.org/en/learn/getting-started/introduction-to-nodejs', 'Core runtime concepts, HTTP services, streams and security essentials.'),
  ('PostgreSQL', 'PostgreSQL Official Tutorial & Indexing Guide', 'postgresql.org', 'DOCUMENTATION', 'INTERMEDIATE', 'https://www.postgresql.org/docs/current/tutorial.html', 'Schema modeling, constraints, joins, transactions and query planning.'),
  ('SQL', 'SQLBolt Interactive SQL Lessons', 'SQLBolt', 'COURSE', 'BEGINNER', 'https://sqlbolt.com/', 'Hands-on exercises covering SELECT, JOIN, GROUP BY and data modification.'),
  ('REST APIs', 'MDN HTTP & REST API Basics', 'MDN Web Docs', 'ARTICLE', 'INTERMEDIATE', 'https://developer.mozilla.org/en-US/docs/Web/HTTP', 'Status codes, headers, caching, CORS and RESTful resource design.'),
  ('Software testing', 'Testing Library Guiding Principles', 'Testing Library', 'DOCUMENTATION', 'INTERMEDIATE', 'https://testing-library.com/docs/guiding-principles/', 'Write maintainable behavior-focused frontend tests.'),
  ('Accessibility', 'W3C WAI Tutorials & WCAG Overview', 'W3C WAI', 'DOCUMENTATION', 'INTERMEDIATE', 'https://www.w3.org/WAI/tutorials/', 'Practical guides for forms, tables, menus, headings and keyboard access.'),
  ('HTML and CSS', 'MDN Learn Web Development: HTML & CSS', 'MDN Web Docs', 'COURSE', 'BEGINNER', 'https://developer.mozilla.org/en-US/docs/Learn_web_development', 'Semantic HTML, Flexbox, Grid and responsive layout fundamentals.'),
  ('System design', 'System Design Primer (Open Guide)', 'GitHub Open Source', 'PROJECT_GUIDE', 'ADVANCED', 'https://github.com/donnemartin/system-design-primer', 'Tradeoffs around caching, sharding, queues and reliability patterns.'),
  ('Cybersecurity', 'OWASP Top 10 Web Application Security Risks', 'OWASP', 'DOCUMENTATION', 'INTERMEDIATE', 'https://owasp.org/www-project-top-ten/', 'Essential awareness for access control, injection, CSRF and misconfiguration.'),
  ('Docker', 'Docker Get Started Guide', 'docker.com', 'DOCUMENTATION', 'BEGINNER', 'https://docs.docker.com/get-started/', 'Build reproducible containers and local multi-service environments.'),
  ('Git', 'Pro Git Book (Free Online)', 'git-scm.com', 'DOCUMENTATION', 'BEGINNER', 'https://git-scm.com/book/en/v2', 'Branching, rebasing, pull requests and clean repository workflows.'),
  ('Data analysis', 'NIST Engineering Statistics & Exploratory Analysis', 'NIST', 'DOCUMENTATION', 'INTERMEDIATE', 'https://www.itl.nist.gov/div898/handbook/', 'Clear reference for statistical reasoning and data checks.'),
  ('UX design', 'Nielsen Norman Group UX Fundamentals Articles', 'NN/g', 'ARTICLE', 'INTERMEDIATE', 'https://www.nngroup.com/articles/', 'Evidence-based usability heuristics and interaction design research.'),
  ('CI/CD', 'GitHub Actions Quickstart', 'GitHub Docs', 'DOCUMENTATION', 'BEGINNER', 'https://docs.github.com/en/actions/get-started/quickstart', 'Automate lint, test and build pipelines on every pull request.')
) as item(skill_name, title, provider, rtype, lvl, url, descr)
join identity.skill s on lower(s.name) = lower(item.skill_name)
where not exists (
  select 1 from career.learning_resource_catalog c where c.title = item.title
);

-- Curated Interview Arena questions (flagged as demo seed).
insert into career.interview_question (role_blueprint_id, skill_id, category, difficulty, prompt, guidance_notes, learning_url, is_demo_seed)
select rb.id, s.id, q.cat, q.diff, q.prompt, q.guidance, q.url, true
from (values
  ('FRONTEND_DEV', 'React', 'TECHNICAL', 'MID',
   'How do you prevent unnecessary re-renders in a large React dashboard without over-engineering memoization?',
   'Explain state colocation, component composition, keys, profiling with React DevTools, and when memo/useMemo actually help.',
   'https://react.dev/reference/react/useMemo'),
  ('FRONTEND_DEV', 'Accessibility', 'TECHNICAL', 'MID',
   'How would you make a custom filter popover and job card list fully usable with a keyboard and screen reader?',
   'Cover focus management, Escape to close, aria-expanded, semantic buttons/lists, visible focus rings, and announcing live filter results.',
   'https://www.w3.org/WAI/tutorials/'),
  ('FULL_STACK_DEV', 'PostgreSQL', 'TECHNICAL', 'MID',
   'How do you prevent duplicate job applications when a user double-clicks Submit or sends two concurrent requests?',
   'Discuss unique database constraints on (job_id, candidate_id), transactional inserts, idempotent UX states, and returning 409 Conflict cleanly.',
   'https://www.postgresql.org/docs/current/ddl-constraints.html'),
  ('FULL_STACK_DEV', 'REST APIs', 'TECHNICAL', 'MID',
   'Why must backend authorization never rely on a userId passed in the request body or on hiding a frontend button?',
   'Explain server-side session derivation, IDOR prevention, default-deny guards, org-scoping for multi-tenant employers, and negative authorization tests.',
   'https://owasp.org/Top10/A01_2021-Broken_Access_Control/'),
  ('SENIOR_FULL_STACK', 'System design', 'TECHNICAL', 'SENIOR',
   'Design an explainable Proof-to-Job matching feature that can later evolve from rules-based to ML-assisted.',
   'Describe clean interfaces, versioned evaluations, storing evidence snapshots, auditability, avoiding single opaque scores, and handling missing data neutrally.',
   'https://github.com/donnemartin/system-design-primer'),
  ('FULL_STACK_DEV', null, 'BEHAVIOURAL', 'ENTRY',
   'Tell me about a time you shipped a project where a requirement was ambiguous or changed midway.',
   'Use STAR (Situation, Task, Action, Result): clarify how you surfaced tradeoffs, confirmed assumptions with stakeholders, and adapted cleanly.',
   null),
  ('SENIOR_FULL_STACK', null, 'BEHAVIOURAL', 'SENIOR',
   'Describe a technical disagreement you navigated with a teammate or product lead.',
   'Show empathy, objective data/evidence, clear risk framing, commitment to the agreed decision, and measurable follow-through.',
   null),
  ('FRONTEND_DEV', null, 'COMMUNICATION', 'ENTRY',
   'How would you explain the difference between a verified skill and a self-reported skill to a non-technical hiring manager?',
   'Keep it jargon-free: self-reported means claimed by the candidate; evidence-linked adds work samples; verified means independently reviewed through a recorded process.',
   null),
  ('DATA_ANALYST', 'SQL', 'TECHNICAL', 'ENTRY',
   'When should you use a LEFT JOIN instead of an INNER JOIN when reporting applications per job posting?',
   'Explain preserving jobs with zero applications, handling NULL counts properly with COUNT(app.id) rather than COUNT(*), and verifying totals.',
   'https://sqlbolt.com/')
) as q(role_code, skill_name, cat, diff, prompt, guidance, url)
left join career.role_blueprint rb on rb.code = q.role_code
left join identity.skill s on q.skill_name is not null and lower(s.name) = lower(q.skill_name)
on conflict (prompt) do nothing;
