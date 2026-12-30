-- U LEARN Phase 3: Practical Lab (safe isolated boundary), Live Learning & Community.
-- Zero AI/ML columns. Untrusted code is NEVER executed on the primary application server.

-- --- U LEARN LAB ---
create table learn.lab_exercise (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references learn.course (id) on delete set null,
  created_by uuid references identity.users (id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$' and length(slug) between 3 and 120),
  title text not null check (length(btrim(title)) between 3 and 160),
  language text not null check (language in ('HTML', 'CSS', 'JAVASCRIPT', 'PYTHON', 'SQL')),
  difficulty text not null default 'BEGINNER' check (difficulty in ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')),
  instructions text not null check (length(btrim(instructions)) between 10 and 4000),
  starter_code text not null default '',
  sample_input text,
  expected_output text,
  test_cases jsonb not null default '[]'::jsonb,
  execution_mode text not null default 'BROWSER_SANDBOX' check (
    execution_mode in ('BROWSER_SANDBOX', 'CONTAINER_SANDBOX_REQUIRED')
  ),
  status text not null default 'PUBLISHED' check (status in ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index learn_lab_by_lang on learn.lab_exercise (language, status);

create table learn.lab_submission (
  id uuid primary key default gen_random_uuid(),
  exercise_id uuid not null references learn.lab_exercise (id) on delete cascade,
  user_id uuid not null references identity.users (id) on delete cascade,
  code text not null check (length(code) <= 30000),
  status text not null default 'SAVED' check (status in ('SAVED', 'COMPLETED', 'PENDING_SANDBOX')),
  self_check_notes text check (self_check_notes is null or length(self_check_notes) <= 1000),
  submitted_at timestamptz not null default now()
);
create index learn_lab_sub_by_user on learn.lab_submission (user_id, exercise_id, submitted_at desc);

create table learn.lab_execution_record (
  id bigint generated always as identity primary key,
  submission_id uuid references learn.lab_submission (id) on delete set null,
  exercise_id uuid not null references learn.lab_exercise (id) on delete cascade,
  user_id uuid not null references identity.users (id) on delete cascade,
  execution_mode text not null,
  outcome text not null check (outcome in ('CLIENT_PREVIEWED', 'SANDBOX_UNCONFIGURED', 'BLOCKED')),
  detail text,
  created_at timestamptz not null default now()
);
revoke update, delete on learn.lab_execution_record from unified_app;

-- --- U LEARN LIVE ---
create table learn.live_session (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references identity.users (id) on delete restrict,
  course_id uuid references learn.course (id) on delete set null,
  title text not null check (length(btrim(title)) between 3 and 160),
  description text not null check (length(btrim(description)) between 10 and 2000),
  session_type text not null default 'CLASS' check (session_type in ('CLASS', 'WEBINAR', 'WORKSHOP', 'DOUBT_CLEARING')),
  language_code text not null default 'en' check (language_code in ('en', 'te', 'hi')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  capacity smallint not null default 50 check (capacity between 1 and 500),
  meeting_url text check (meeting_url is null or meeting_url ~* '^https?://'),
  recording_url text check (recording_url is null or recording_url ~* '^https?://'),
  materials_url text check (materials_url is null or materials_url ~* '^https?://'),
  status text not null default 'SCHEDULED' check (status in ('SCHEDULED', 'LIVE', 'COMPLETED', 'CANCELLED')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index learn_live_by_start on learn.live_session (status, starts_at);

create table learn.session_registration (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references learn.live_session (id) on delete cascade,
  user_id uuid not null references identity.users (id) on delete cascade,
  registered_at timestamptz not null default now(),
  unique (session_id, user_id)
);

create table learn.session_attendance (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references learn.live_session (id) on delete cascade,
  user_id uuid not null references identity.users (id) on delete cascade,
  status text not null default 'PRESENT' check (status in ('PRESENT', 'ABSENT', 'LATE')),
  recorded_by uuid references identity.users (id) on delete set null,
  recorded_at timestamptz not null default now(),
  unique (session_id, user_id)
);

-- --- U LEARN COMMUNITY ---
create table learn.community (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$' and length(slug) between 3 and 100),
  name text not null check (length(btrim(name)) between 3 and 120),
  description text not null check (length(btrim(description)) between 5 and 1000),
  community_type text not null default 'SUBJECT' check (community_type in ('SUBJECT', 'COURSE', 'STUDY_GROUP')),
  course_id uuid references learn.course (id) on delete set null,
  category_id integer references learn.course_category (id) on delete set null,
  created_by uuid references identity.users (id) on delete set null,
  is_active boolean not null default true,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table learn.discussion (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references learn.community (id) on delete cascade,
  author_id uuid not null references identity.users (id) on delete cascade,
  post_type text not null default 'DISCUSSION' check (post_type in ('DISCUSSION', 'QUESTION', 'ANNOUNCEMENT', 'RESOURCE')),
  title text not null check (length(btrim(title)) between 3 and 180),
  body text not null check (length(btrim(body)) between 5 and 6000),
  resource_url text check (resource_url is null or resource_url ~* '^https?://'),
  is_pinned boolean not null default false,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index learn_disc_by_comm on learn.discussion (community_id, is_hidden, is_pinned desc, created_at desc);

create table learn.discussion_reply (
  id uuid primary key default gen_random_uuid(),
  discussion_id uuid not null references learn.discussion (id) on delete cascade,
  author_id uuid not null references identity.users (id) on delete cascade,
  body text not null check (length(btrim(body)) between 2 and 4000),
  is_instructor_answer boolean not null default false,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index learn_reply_by_disc on learn.discussion_reply (discussion_id, created_at asc);

create table learn.discussion_reaction (
  discussion_id uuid not null references learn.discussion (id) on delete cascade,
  user_id uuid not null references identity.users (id) on delete cascade,
  reaction text not null default 'LIKE' check (reaction in ('LIKE', 'HELPFUL')),
  created_at timestamptz not null default now(),
  primary key (discussion_id, user_id, reaction)
);

create table learn.community_report (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references identity.users (id) on delete set null,
  target_type text not null check (target_type in ('DISCUSSION', 'REPLY')),
  target_id uuid not null,
  reason text not null check (length(btrim(reason)) between 5 and 1000),
  status text not null default 'OPEN' check (status in ('OPEN', 'REVIEWED', 'HIDDEN', 'DISMISSED')),
  reviewed_by uuid references identity.users (id) on delete set null,
  resolution_notes text check (resolution_notes is null or length(resolution_notes) <= 1000),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
