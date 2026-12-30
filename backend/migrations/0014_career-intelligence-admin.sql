-- U CAREER intelligence (Career Twin, Skill Gap, Interview Arena, Scenario Simulator) & admin moderation/audit.
create table career.role_blueprint (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9_]+$'),
  title text not null unique check (length(btrim(title)) between 2 and 120),
  category text not null check (length(btrim(category)) between 2 and 80),
  seniority text not null check (seniority in ('ENTRY', 'MID', 'SENIOR', 'LEAD')),
  summary text not null check (length(btrim(summary)) between 10 and 1000),
  next_roles text[] not null default '{}',
  suggested_projects text[] not null default '{}',
  is_illustrative boolean not null default true
);

create table career.role_skill_requirement (
  id uuid primary key default gen_random_uuid(),
  role_blueprint_id uuid not null references career.role_blueprint (id) on delete cascade,
  skill_id integer not null references identity.skill (id),
  importance text not null default 'CORE' check (importance in ('CORE', 'RECOMMENDED', 'OPTIONAL')),
  target_level text not null default 'INTERMEDIATE' check (target_level in ('BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT')),
  rationale text not null check (length(btrim(rationale)) between 5 and 300),
  unique (role_blueprint_id, skill_id)
);

create table career.career_roadmap (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references identity.users (id) on delete cascade,
  career_goal_id uuid references career.career_goal (id) on delete set null,
  role_blueprint_id uuid references career.role_blueprint (id) on delete set null,
  target_role_title text not null check (length(btrim(target_role_title)) between 2 and 120),
  horizon_months smallint not null default 12 check (horizon_months between 1 and 120),
  generated_by text not null default 'RULES_ENGINE' check (generated_by in ('RULES_ENGINE', 'USER')),
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'COMPLETED', 'ARCHIVED')),
  notes text check (notes is null or length(notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index career_roadmap_by_user on career.career_roadmap (user_id, status);

create table career.learning_resource_catalog (
  id uuid primary key default gen_random_uuid(),
  skill_id integer references identity.skill (id) on delete set null,
  title text not null check (length(btrim(title)) between 3 and 160),
  provider text not null check (length(btrim(provider)) between 2 and 80),
  resource_type text not null check (resource_type in ('COURSE', 'ARTICLE', 'VIDEO', 'PROJECT_GUIDE', 'DOCUMENTATION')),
  level text not null default 'INTERMEDIATE' check (level in ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')),
  url text not null check (url ~* '^https?://'),
  description text not null check (length(btrim(description)) between 10 and 600),
  -- Explicitly flags fallback items used before U Learn exposes live resources.
  is_fallback_catalog boolean not null default true,
  source_module text not null default 'FALLBACK_CATALOG' check (source_module in ('U_LEARN', 'FALLBACK_CATALOG'))
);
create index learning_catalog_by_skill on career.learning_resource_catalog (skill_id);

create table career.career_roadmap_step (
  id uuid primary key default gen_random_uuid(),
  roadmap_id uuid not null references career.career_roadmap (id) on delete cascade,
  skill_id integer references identity.skill (id) on delete set null,
  learning_resource_id uuid references career.learning_resource_catalog (id) on delete set null,
  step_order smallint not null,
  title text not null check (length(btrim(title)) between 3 and 160),
  description text not null check (length(btrim(description)) between 5 and 1000),
  rationale text not null check (length(btrim(rationale)) between 5 and 500),
  step_type text not null check (step_type in ('LEARN', 'BUILD_PROJECT', 'ADD_EVIDENCE', 'APPLY', 'PREPARE')),
  status text not null default 'NOT_STARTED' check (status in ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'SKIPPED')),
  completed_at timestamptz
);
create index roadmap_step_by_roadmap on career.career_roadmap_step (roadmap_id, step_order);

create table career.skill_gap_assessment (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references identity.users (id) on delete cascade,
  role_blueprint_id uuid references career.role_blueprint (id) on delete set null,
  job_id uuid references career.job (id) on delete set null,
  summary jsonb not null,
  created_at timestamptz not null default now()
);

create table career.learning_recommendation (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references identity.users (id) on delete cascade,
  skill_id integer references identity.skill (id) on delete set null,
  resource_id uuid not null references career.learning_resource_catalog (id) on delete cascade,
  source_module text not null default 'FALLBACK_CATALOG' check (source_module in ('U_LEARN', 'FALLBACK_CATALOG')),
  reason text not null check (length(btrim(reason)) between 5 and 400),
  status text not null default 'SUGGESTED' check (status in ('SUGGESTED', 'SAVED', 'IN_PROGRESS', 'COMPLETED', 'DISMISSED')),
  updated_at timestamptz not null default now(),
  unique (user_id, resource_id)
);

create table career.interview_question (
  id uuid primary key default gen_random_uuid(),
  role_blueprint_id uuid references career.role_blueprint (id) on delete set null,
  skill_id integer references identity.skill (id) on delete set null,
  category text not null check (category in ('TECHNICAL', 'BEHAVIOURAL', 'COMMUNICATION')),
  difficulty text not null default 'MID' check (difficulty in ('ENTRY', 'MID', 'SENIOR')),
  prompt text not null unique check (length(btrim(prompt)) between 10 and 600),
  guidance_notes text not null check (length(btrim(guidance_notes)) between 10 and 1200),
  learning_url text check (learning_url is null or learning_url ~* '^https?://'),
  is_demo_seed boolean not null default false
);
create index interview_question_by_cat on career.interview_question (category, difficulty);

create table career.interview_practice_entry (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references identity.users (id) on delete cascade,
  question_id uuid not null references career.interview_question (id) on delete cascade,
  saved boolean not null default false,
  self_rating smallint check (self_rating is null or self_rating between 1 and 5),
  response_notes text check (response_notes is null or length(response_notes) <= 3000),
  practice_count integer not null default 0,
  last_practiced_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (user_id, question_id)
);

create table career.career_scenario (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references identity.users (id) on delete cascade,
  title text not null check (length(btrim(title)) between 3 and 140),
  notes text check (notes is null or length(notes) <= 1000),
  created_at timestamptz not null default now()
);

create table career.career_scenario_comparison (
  id uuid primary key default gen_random_uuid(),
  scenario_id uuid not null references career.career_scenario (id) on delete cascade,
  role_blueprint_id uuid not null references career.role_blueprint (id) on delete cascade,
  skill_overlap_summary jsonb not null,
  unique (scenario_id, role_blueprint_id)
);

-- Moderation reports & append-only verification audit history.
create table career.moderation_report (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references identity.users (id) on delete set null,
  target_type text not null check (target_type in ('JOB', 'EMPLOYER', 'RECRUITER', 'CANDIDATE_EVIDENCE', 'OTHER')),
  target_id uuid not null,
  reason_code text not null check (reason_code in ('MISLEADING_INFO', 'SCAM_SUSPECTED', 'DUPLICATE_SPAM', 'HARASSMENT_ABUSE', 'INAPPROPRIATE_CONTENT', 'UNVERIFIED_CLAIM', 'OTHER')),
  description text not null check (length(btrim(description)) between 10 and 2000),
  status text not null default 'OPEN' check (status in ('OPEN', 'IN_REVIEW', 'ACTION_TAKEN', 'DISMISSED')),
  assigned_admin_id uuid references identity.users (id) on delete set null,
  resolution_notes text check (resolution_notes is null or length(resolution_notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index moderation_report_by_status on career.moderation_report (status, created_at desc);

create table career.verification_review (
  id bigint generated always as identity primary key,
  subject_type text not null check (subject_type in ('EMPLOYER', 'RECRUITER', 'JOB', 'SKILL_EVIDENCE')),
  subject_id uuid not null,
  reviewer_id uuid references identity.users (id) on delete set null,
  previous_status text,
  new_status text not null,
  checklist jsonb not null default '{}'::jsonb,
  review_notes text check (review_notes is null or length(review_notes) <= 2000),
  reviewed_at timestamptz not null default now()
);
create index verification_review_by_subject on career.verification_review (subject_type, subject_id, reviewed_at desc);
revoke update, delete on career.verification_review from unified_app;
