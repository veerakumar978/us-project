-- U LEARN Phase 1 core schema (strictly isolated from career/connect/freelancing/chat).
-- Zero AI/ML columns or dependencies. Reuses identity.users and identity.skill.
create schema learn;

grant usage on schema learn to unified_app;
alter default privileges in schema learn
  grant select, insert, update, delete on tables to unified_app;
alter default privileges in schema learn
  grant usage, select on sequences to unified_app;

-- Additive U LEARN role codes in shared identity.role (existing roles untouched).
insert into identity.role (code, name, self_service) values
  ('INSTRUCTOR', 'Instructor', false),
  ('MENTOR', 'Mentor', false),
  ('ORG_ADMIN', 'Organisation Admin', false)
on conflict (code) do nothing;

create table learn.organisation (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 2 and 140),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$' and length(slug) between 2 and 100),
  org_type text not null default 'TRAINING_INSTITUTE' check (
    org_type in ('SCHOOL', 'COLLEGE', 'UNIVERSITY', 'TRAINING_INSTITUTE', 'CORPORATE')
  ),
  description text check (description is null or length(description) <= 2000),
  website_url text check (website_url is null or website_url ~* '^https?://'),
  country text not null default 'US' check (length(btrim(country)) between 2 and 60),
  verification_status text not null default 'VERIFICATION_PENDING' check (
    verification_status in ('VERIFICATION_PENDING', 'VERIFIED', 'REJECTED', 'SUSPENDED')
  ),
  is_demo boolean not null default false,
  created_by uuid references identity.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table learn.organisation_member (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references learn.organisation (id) on delete cascade,
  user_id uuid not null references identity.users (id) on delete cascade,
  org_role text not null check (org_role in ('ORG_ADMIN', 'COORDINATOR', 'INSTRUCTOR', 'LEARNER')),
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'REMOVED')),
  created_at timestamptz not null default now(),
  unique (organisation_id, user_id)
);
create index learn_org_member_by_user on learn.organisation_member (user_id, status);

create table learn.instructor_profile (
  user_id uuid primary key references identity.users (id) on delete cascade,
  bio text check (bio is null or length(bio) <= 2000),
  expertise_summary text check (expertise_summary is null or length(expertise_summary) <= 400),
  qualifications text check (qualifications is null or length(qualifications) <= 1000),
  website_url text check (website_url is null or website_url ~* '^https?://'),
  verification_status text not null default 'VERIFICATION_PENDING' check (
    verification_status in ('VERIFICATION_PENDING', 'VERIFIED', 'REJECTED', 'SUSPENDED')
  ),
  verified_by uuid references identity.users (id) on delete set null,
  verified_at timestamptz,
  verification_notes text check (verification_notes is null or length(verification_notes) <= 1000),
  updated_at timestamptz not null default now()
);

create table learn.course_category (
  id integer generated always as identity primary key,
  parent_id integer references learn.course_category (id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null check (length(btrim(name)) between 2 and 80),
  description text check (description is null or length(description) <= 400),
  sort_order smallint not null default 0,
  is_active boolean not null default true
);

create table learn.course (
  id uuid primary key default gen_random_uuid(),
  instructor_id uuid not null references identity.users (id) on delete restrict,
  organisation_id uuid references learn.organisation (id) on delete set null,
  category_id integer references learn.course_category (id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$' and length(slug) between 3 and 120),
  title text not null check (length(btrim(title)) between 3 and 160),
  subtitle text check (subtitle is null or length(subtitle) <= 240),
  description text not null check (length(btrim(description)) between 20 and 6000),
  language_code text not null default 'en' check (language_code in ('en', 'te', 'hi')),
  difficulty text not null default 'BEGINNER' check (difficulty in ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')),
  course_type text not null default 'TEXT' check (
    course_type in ('VIDEO', 'DOCUMENT', 'TEXT', 'RECORDED_CLASS', 'INTERACTIVE', 'EXTERNAL', 'PRACTICAL', 'PROJECT_BASED')
  ),
  estimated_minutes integer not null default 60 check (estimated_minutes between 5 and 20000),
  thumbnail_url text check (thumbnail_url is null or thumbnail_url ~* '^https?://'),
  preview_url text check (preview_url is null or preview_url ~* '^https?://'),
  learning_outcomes text[] not null default '{}',
  certificate_enabled boolean not null default false,
  price_cents integer check (price_cents is null or price_cents >= 0),
  currency text not null default 'USD' check (length(currency) = 3),
  status text not null default 'DRAFT' check (
    status in ('DRAFT', 'PENDING_REVIEW', 'APPROVED', 'REJECTED', 'PUBLISHED', 'ARCHIVED')
  ),
  is_demo boolean not null default false,
  published_at timestamptz,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index learn_course_by_status_pub on learn.course (status, published_at desc) where deleted_at is null;
create index learn_course_by_instructor on learn.course (instructor_id, updated_at desc);
create index learn_course_by_category on learn.course (category_id, status);
create index learn_course_by_lang on learn.course (language_code, difficulty, status);

-- Human-authored translations only (zero automatic machine translation).
create table learn.course_translation (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references learn.course (id) on delete cascade,
  language_code text not null check (language_code in ('en', 'te', 'hi')),
  title text not null check (length(btrim(title)) between 3 and 160),
  subtitle text check (subtitle is null or length(subtitle) <= 240),
  description text not null check (length(btrim(description)) between 10 and 6000),
  learning_outcomes text[] not null default '{}',
  source text not null default 'HUMAN_AUTHORED' check (source = 'HUMAN_AUTHORED'),
  unique (course_id, language_code)
);

create table learn.course_skill (
  course_id uuid not null references learn.course (id) on delete cascade,
  skill_id integer not null references identity.skill (id),
  primary key (course_id, skill_id)
);
create index learn_course_skill_by_skill on learn.course_skill (skill_id);

create table learn.course_prerequisite (
  course_id uuid not null references learn.course (id) on delete cascade,
  prerequisite_course_id uuid not null references learn.course (id) on delete cascade,
  primary key (course_id, prerequisite_course_id),
  check (course_id <> prerequisite_course_id)
);

create table learn.course_module (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references learn.course (id) on delete cascade,
  title text not null check (length(btrim(title)) between 2 and 140),
  description text check (description is null or length(description) <= 1000),
  sort_order smallint not null default 0,
  created_at timestamptz not null default now()
);
create index learn_module_by_course on learn.course_module (course_id, sort_order);

create table learn.lesson (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references learn.course_module (id) on delete cascade,
  title text not null check (length(btrim(title)) between 2 and 160),
  lesson_type text not null default 'TEXT' check (
    lesson_type in ('VIDEO', 'DOCUMENT', 'TEXT', 'RECORDED_CLASS', 'INTERACTIVE', 'EXTERNAL', 'PRACTICAL')
  ),
  content_text text check (content_text is null or length(content_text) <= 12000),
  media_url text check (media_url is null or media_url ~* '^https?://'),
  transcript_text text check (transcript_text is null or length(transcript_text) <= 12000),
  subtitle_url text check (subtitle_url is null or subtitle_url ~* '^https?://'),
  duration_minutes smallint not null default 10 check (duration_minutes between 1 and 600),
  is_preview boolean not null default false,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index learn_lesson_by_module on learn.lesson (module_id, sort_order);

create table learn.learning_resource (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references learn.course (id) on delete set null,
  lesson_id uuid references learn.lesson (id) on delete set null,
  category_id integer references learn.course_category (id) on delete set null,
  created_by uuid references identity.users (id) on delete set null,
  title text not null check (length(btrim(title)) between 3 and 160),
  description text not null check (length(btrim(description)) between 5 and 1200),
  resource_type text not null default 'ARTICLE' check (
    resource_type in ('ARTICLE', 'VIDEO', 'BOOK', 'DOCUMENTATION', 'REPO', 'SLIDES', 'EXTERNAL_COURSE')
  ),
  difficulty text not null default 'BEGINNER' check (difficulty in ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')),
  language_code text not null default 'en' check (language_code in ('en', 'te', 'hi')),
  url text not null check (url ~* '^https?://'),
  is_published boolean not null default true,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index learn_resource_by_cat on learn.learning_resource (category_id, is_published);

create table learn.saved_resource (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references identity.users (id) on delete cascade,
  target_type text not null check (target_type in ('COURSE', 'RESOURCE', 'PATH', 'PROJECT')),
  target_id uuid not null,
  note text check (note is null or length(note) <= 500),
  saved_at timestamptz not null default now(),
  unique (user_id, target_type, target_id)
);
create index learn_saved_by_user on learn.saved_resource (user_id, saved_at desc);

create table learn.course_enrolment (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references learn.course (id) on delete restrict,
  user_id uuid not null references identity.users (id) on delete restrict,
  organisation_id uuid references learn.organisation (id) on delete set null,
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'COMPLETED', 'DROPPED')),
  enrolled_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (course_id, user_id)
);
create index learn_enrolment_by_user on learn.course_enrolment (user_id, status, enrolled_at desc);
create index learn_enrolment_by_course on learn.course_enrolment (course_id, status);

-- Legitimate completion events only (never page-view inflation).
create table learn.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  enrolment_id uuid not null references learn.course_enrolment (id) on delete cascade,
  lesson_id uuid not null references learn.lesson (id) on delete cascade,
  status text not null default 'NOT_STARTED' check (status in ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED')),
  time_spent_seconds integer not null default 0 check (time_spent_seconds >= 0),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (enrolment_id, lesson_id)
);
create index learn_progress_by_enrolment on learn.lesson_progress (enrolment_id, status);

create table learn.course_review (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references learn.course (id) on delete cascade,
  user_id uuid not null references identity.users (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text check (comment is null or length(comment) <= 1500),
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (course_id, user_id)
);
create index learn_review_by_course on learn.course_review (course_id, is_visible);

create table learn.course_publishing_request (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references learn.course (id) on delete cascade,
  submitted_by uuid references identity.users (id) on delete set null,
  status text not null default 'PENDING' check (status in ('PENDING', 'APPROVED', 'REJECTED')),
  submission_notes text check (submission_notes is null or length(submission_notes) <= 1000),
  reviewer_id uuid references identity.users (id) on delete set null,
  review_notes text check (review_notes is null or length(review_notes) <= 1500),
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index learn_pub_req_by_status on learn.course_publishing_request (status, submitted_at desc);

-- Append-only course version snapshots on publishing approval.
create table learn.course_version (
  id bigint generated always as identity primary key,
  course_id uuid not null references learn.course (id) on delete cascade,
  version_number integer not null,
  snapshot jsonb not null,
  created_by uuid references identity.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index learn_course_version_by_course on learn.course_version (course_id, version_number desc);
revoke update, delete on learn.course_version from unified_app;
