-- U LEARN Phase 2A: Learning Paths, Project Studio, Assessments & Certificates.
-- Strictly zero AI/ML columns or logic. Append-only certificate_verification.

-- --- U LEARN PATH ---
create table learn.learning_path (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references identity.users (id) on delete set null,
  category_id integer references learn.course_category (id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$' and length(slug) between 3 and 120),
  title text not null check (length(btrim(title)) between 3 and 160),
  description text not null check (length(btrim(description)) between 10 and 4000),
  path_type text not null default 'SKILL' check (
    path_type in ('BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'SKILL', 'ACADEMIC', 'TECHNOLOGY', 'BUSINESS', 'COMMUNICATION')
  ),
  difficulty text not null default 'BEGINNER' check (difficulty in ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')),
  language_code text not null default 'en' check (language_code in ('en', 'te', 'hi')),
  learning_objectives text[] not null default '{}',
  estimated_hours smallint not null default 10 check (estimated_hours between 1 and 2000),
  completion_criteria text not null default 'Complete all required stages in order.',
  status text not null default 'DRAFT' check (status in ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index learn_path_by_status on learn.learning_path (status, language_code);

create table learn.learning_path_stage (
  id uuid primary key default gen_random_uuid(),
  path_id uuid not null references learn.learning_path (id) on delete cascade,
  stage_order smallint not null check (stage_order >= 1),
  title text not null check (length(btrim(title)) between 2 and 160),
  description text check (description is null or length(description) <= 1000),
  stage_type text not null default 'COURSE' check (stage_type in ('COURSE', 'PRACTICAL', 'PROJECT', 'ASSESSMENT')),
  course_id uuid references learn.course (id) on delete set null,
  required_skill_id integer references identity.skill (id) on delete set null,
  is_required boolean not null default true,
  depends_on_stage_order smallint,
  unique (path_id, stage_order)
);
create index learn_path_stage_by_path on learn.learning_path_stage (path_id, stage_order);

create table learn.learning_path_enrolment (
  id uuid primary key default gen_random_uuid(),
  path_id uuid not null references learn.learning_path (id) on delete cascade,
  user_id uuid not null references identity.users (id) on delete cascade,
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'COMPLETED', 'DROPPED')),
  completed_stage_ids uuid[] not null default '{}',
  enrolled_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (path_id, user_id)
);
create index learn_path_enrol_by_user on learn.learning_path_enrolment (user_id, status);

-- --- U LEARN PROJECT STUDIO ---
create table learn.project (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references identity.users (id) on delete set null,
  category_id integer references learn.course_category (id) on delete set null,
  course_id uuid references learn.course (id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$' and length(slug) between 3 and 120),
  title text not null check (length(btrim(title)) between 3 and 160),
  problem_statement text not null check (length(btrim(problem_statement)) between 15 and 4000),
  description text not null check (length(btrim(description)) between 15 and 4000),
  difficulty text not null default 'BEGINNER' check (difficulty in ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')),
  language_code text not null default 'en' check (language_code in ('en', 'te', 'hi')),
  required_skills text[] not null default '{}',
  objectives text[] not null default '{}',
  estimated_hours smallint not null default 8 check (estimated_hours between 1 and 500),
  deadline_days smallint not null default 14 check (deadline_days between 1 and 365),
  status text not null default 'PUBLISHED' check (status in ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index learn_project_by_status on learn.project (status, difficulty);

create table learn.project_task (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references learn.project (id) on delete cascade,
  task_order smallint not null check (task_order >= 1),
  title text not null check (length(btrim(title)) between 2 and 160),
  description text check (description is null or length(description) <= 1200),
  unique (project_id, task_order)
);

create table learn.project_milestone (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references learn.project (id) on delete cascade,
  milestone_order smallint not null check (milestone_order >= 1),
  title text not null check (length(btrim(title)) between 2 and 160),
  deliverable_note text check (deliverable_note is null or length(deliverable_note) <= 800),
  due_day smallint not null default 7 check (due_day between 1 and 365),
  unique (project_id, milestone_order)
);

create table learn.project_enrolment (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references learn.project (id) on delete cascade,
  user_id uuid not null references identity.users (id) on delete cascade,
  status text not null default 'IN_PROGRESS' check (
    status in ('IN_PROGRESS', 'SUBMITTED', 'UNDER_REVIEW', 'CHANGES_REQUESTED', 'COMPLETED', 'DROPPED')
  ),
  completed_task_ids uuid[] not null default '{}',
  is_public_showcase boolean not null default false,
  enrolled_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (project_id, user_id)
);
create index learn_project_enrol_by_user on learn.project_enrolment (user_id, status);

create table learn.project_submission (
  id uuid primary key default gen_random_uuid(),
  enrolment_id uuid not null references learn.project_enrolment (id) on delete cascade,
  milestone_id uuid references learn.project_milestone (id) on delete set null,
  submission_type text not null default 'FINAL' check (submission_type in ('MILESTONE', 'FINAL')),
  summary text not null check (length(btrim(summary)) between 10 and 4000),
  repo_url text check (repo_url is null or repo_url ~* '^https?://'),
  live_url text check (live_url is null or live_url ~* '^https?://'),
  attachment_url text check (attachment_url is null or attachment_url ~* '^https?://'),
  status text not null default 'SUBMITTED' check (
    status in ('SUBMITTED', 'UNDER_REVIEW', 'CHANGES_REQUESTED', 'APPROVED')
  ),
  submitted_at timestamptz not null default now()
);
create index learn_proj_sub_by_enrol on learn.project_submission (enrolment_id, submitted_at desc);

create table learn.project_review (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references learn.project_submission (id) on delete cascade,
  reviewer_id uuid not null references identity.users (id) on delete restrict,
  reviewer_role text not null default 'INSTRUCTOR' check (reviewer_role in ('INSTRUCTOR', 'MENTOR', 'ADMIN')),
  decision text not null check (decision in ('APPROVED', 'CHANGES_REQUESTED')),
  score smallint check (score is null or score between 0 and 100),
  feedback text not null check (length(btrim(feedback)) between 5 and 3000),
  reviewed_at timestamptz not null default now()
);
create index learn_proj_rev_by_sub on learn.project_review (submission_id, reviewed_at desc);

-- --- U LEARN ASSESS (Zero AI grading: deterministic objective + human subjective) ---
create table learn.assessment (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references learn.course (id) on delete set null,
  organisation_id uuid references learn.organisation (id) on delete set null,
  created_by uuid references identity.users (id) on delete set null,
  title text not null check (length(btrim(title)) between 3 and 160),
  description text not null check (length(btrim(description)) between 10 and 2000),
  assessment_type text not null default 'QUIZ' check (
    assessment_type in ('QUIZ', 'TIMED_EXAM', 'MOCK_EXAM', 'ASSIGNMENT', 'PRACTICAL')
  ),
  difficulty text not null default 'BEGINNER' check (difficulty in ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')),
  duration_minutes smallint not null default 30 check (duration_minutes between 1 and 360),
  passing_score_percent smallint not null default 60 check (passing_score_percent between 1 and 100),
  negative_marking_percent numeric(5, 2) not null default 0 check (negative_marking_percent between 0 and 100),
  attempt_limit smallint not null default 3 check (attempt_limit between 1 and 20),
  shuffle_questions boolean not null default false,
  publish_results_immediately boolean not null default true,
  status text not null default 'PUBLISHED' check (status in ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index learn_assess_by_status on learn.assessment (status, course_id);

create table learn.question (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid references learn.assessment (id) on delete cascade,
  created_by uuid references identity.users (id) on delete set null,
  category text not null default 'General' check (length(btrim(category)) between 2 and 80),
  question_type text not null check (
    question_type in ('MCQ', 'MULTI_SELECT', 'TRUE_FALSE', 'SHORT_ANSWER', 'LONG_ANSWER', 'CODING_PROMPT')
  ),
  difficulty text not null default 'BEGINNER' check (difficulty in ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')),
  prompt text not null check (length(btrim(prompt)) between 5 and 3000),
  explanation text check (explanation is null or length(explanation) <= 2000),
  marks numeric(6, 2) not null default 1 check (marks > 0 and marks <= 100),
  sort_order smallint not null default 0,
  created_at timestamptz not null default now()
);
create index learn_question_by_assess on learn.question (assessment_id, sort_order);

create table learn.question_option (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references learn.question (id) on delete cascade,
  option_text text not null check (length(btrim(option_text)) between 1 and 500),
  is_correct boolean not null default false,
  sort_order smallint not null default 0
);
create index learn_q_opt_by_q on learn.question_option (question_id, sort_order);

create table learn.assessment_attempt (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references learn.assessment (id) on delete cascade,
  user_id uuid not null references identity.users (id) on delete cascade,
  attempt_number smallint not null check (attempt_number >= 1),
  question_order uuid[] not null default '{}',
  status text not null default 'IN_PROGRESS' check (
    status in ('IN_PROGRESS', 'SUBMITTED', 'PENDING_MANUAL_REVIEW', 'GRADED')
  ),
  started_at timestamptz not null default now(),
  expires_at timestamptz,
  submitted_at timestamptz,
  unique (assessment_id, user_id, attempt_number)
);
create index learn_attempt_by_user on learn.assessment_attempt (user_id, assessment_id, started_at desc);

create table learn.answer (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references learn.assessment_attempt (id) on delete cascade,
  question_id uuid not null references learn.question (id) on delete cascade,
  selected_option_ids uuid[] not null default '{}',
  text_answer text check (text_answer is null or length(text_answer) <= 8000),
  is_correct boolean,
  marks_awarded numeric(6, 2),
  reviewer_feedback text check (reviewer_feedback is null or length(reviewer_feedback) <= 1500),
  graded_by uuid references identity.users (id) on delete set null,
  graded_at timestamptz,
  unique (attempt_id, question_id)
);

create table learn.assessment_result (
  attempt_id uuid primary key references learn.assessment_attempt (id) on delete cascade,
  total_marks numeric(8, 2) not null,
  earned_marks numeric(8, 2) not null,
  percentage numeric(5, 2) not null,
  passed boolean not null,
  published boolean not null default false,
  finalized_at timestamptz not null default now()
);

-- --- U LEARN CERTIFY ---
create table learn.certificate_template (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null check (length(btrim(name)) between 2 and 100),
  issuing_authority text not null default 'NOVA5 U LEARN (Internal Completion Record)',
  disclaimer text not null default 'This is an internal platform completion certificate and is not a government-recognised or externally accredited academic qualification.',
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table learn.certificate (
  id uuid primary key default gen_random_uuid(),
  certificate_code text not null unique,
  user_id uuid not null references identity.users (id) on delete restrict,
  template_id uuid references learn.certificate_template (id) on delete set null,
  certificate_type text not null check (certificate_type in ('COURSE_COMPLETION', 'ASSESSMENT_PASS', 'PROJECT_COMPLETION', 'PATH_COMPLETION')),
  source_id uuid not null,
  title text not null check (length(btrim(title)) between 3 and 180),
  criteria_summary text not null,
  issuing_organisation text not null default 'NOVA5 U LEARN',
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'REVOKED')),
  revocation_reason text check (revocation_reason is null or length(revocation_reason) <= 600),
  revoked_by uuid references identity.users (id) on delete set null,
  revoked_at timestamptz,
  issued_at timestamptz not null default now(),
  unique (user_id, certificate_type, source_id)
);
create index learn_cert_by_user on learn.certificate (user_id, issued_at desc);

create table learn.certificate_verification (
  id bigint generated always as identity primary key,
  certificate_code text not null,
  certificate_id uuid references learn.certificate (id) on delete set null,
  outcome text not null check (outcome in ('VALID', 'REVOKED', 'NOT_FOUND')),
  verified_at timestamptz not null default now()
);
revoke update, delete on learn.certificate_verification from unified_app;

create table learn.achievement_badge (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null check (length(btrim(name)) between 2 and 80),
  description text not null check (length(btrim(description)) between 5 and 400),
  icon_name text not null default 'award',
  criteria_rule text not null
);

create table learn.user_achievement (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references identity.users (id) on delete cascade,
  badge_id uuid not null references learn.achievement_badge (id) on delete cascade,
  source_reference text,
  awarded_at timestamptz not null default now(),
  unique (user_id, badge_id)
);

-- Seed default certificate template & deterministic badges
insert into learn.certificate_template (slug, name, is_default)
values ('standard-completion', 'Standard U LEARN Completion Record', true)
on conflict (slug) do nothing;

insert into learn.achievement_badge (slug, name, description, icon_name, criteria_rule) values
  ('first-course-complete', 'First Course Completed', 'Completed all required lessons in a published U LEARN course.', 'book', 'COURSE_COMPLETED >= 1'),
  ('first-assessment-pass', 'Assessment Passed', 'Passed a published U LEARN assessment meeting the required score threshold.', 'check', 'ASSESSMENT_PASSED >= 1'),
  ('first-project-approved', 'Project Builder', 'Submitted a practical project approved through human instructor or mentor review.', 'layers', 'PROJECT_APPROVED >= 1'),
  ('first-path-complete', 'Path Finisher', 'Completed every required stage in a structured U LEARN learning path.', 'map', 'PATH_COMPLETED >= 1')
on conflict (slug) do nothing;
