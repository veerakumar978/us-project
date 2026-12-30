-- U LEARN Phase 2B: Mentorship, Revision Centre (SM-2), Organisation Workspace & Career Bridge settings.
-- Strictly zero AI/ML columns or services.

-- --- U LEARN MENTOR ---
create table learn.mentor_profile (
  user_id uuid primary key references identity.users (id) on delete cascade,
  headline text not null check (length(btrim(headline)) between 3 and 160),
  bio text check (bio is null or length(bio) <= 2000),
  expertise text[] not null default '{}',
  qualifications text check (qualifications is null or length(qualifications) <= 1000),
  experience_years smallint not null default 0 check (experience_years between 0 and 70),
  languages text[] not null default '{en}',
  session_modes text[] not null default '{ONLINE}',
  verification_status text not null default 'VERIFICATION_PENDING' check (
    verification_status in ('VERIFICATION_PENDING', 'VERIFIED', 'REJECTED', 'SUSPENDED')
  ),
  verified_by uuid references identity.users (id) on delete set null,
  verified_at timestamptz,
  verification_notes text check (verification_notes is null or length(verification_notes) <= 1000),
  updated_at timestamptz not null default now()
);

create table learn.mentor_availability (
  id uuid primary key default gen_random_uuid(),
  mentor_id uuid not null references identity.users (id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  session_mode text not null default 'ONLINE' check (session_mode in ('ONLINE', 'IN_PERSON')),
  meeting_note text check (meeting_note is null or length(meeting_note) <= 400),
  is_booked boolean not null default false,
  check (ends_at > starts_at),
  unique (mentor_id, starts_at, ends_at)
);
create index learn_mentor_avail_by_mentor on learn.mentor_availability (mentor_id, is_booked, starts_at);

create table learn.mentor_booking (
  id uuid primary key default gen_random_uuid(),
  slot_id uuid references learn.mentor_availability (id) on delete set null,
  mentor_id uuid not null references identity.users (id) on delete restrict,
  learner_id uuid not null references identity.users (id) on delete restrict,
  topic text not null check (length(btrim(topic)) between 3 and 200),
  learner_notes text check (learner_notes is null or length(learner_notes) <= 1500),
  scheduled_start timestamptz not null,
  scheduled_end timestamptz not null,
  session_mode text not null default 'ONLINE' check (session_mode in ('ONLINE', 'IN_PERSON')),
  meeting_link text check (meeting_link is null or meeting_link ~* '^https?://'),
  status text not null default 'REQUESTED' check (
    status in ('REQUESTED', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'DECLINED')
  ),
  mentor_notes text check (mentor_notes is null or length(mentor_notes) <= 1500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (scheduled_end > scheduled_start)
);
create index learn_booking_by_mentor on learn.mentor_booking (mentor_id, status, scheduled_start);
create index learn_booking_by_learner on learn.mentor_booking (learner_id, status, scheduled_start);

create table learn.mentor_feedback (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references learn.mentor_booking (id) on delete cascade,
  author_id uuid not null references identity.users (id) on delete cascade,
  author_role text not null check (author_role in ('LEARNER', 'MENTOR')),
  rating smallint not null check (rating between 1 and 5),
  comment text check (comment is null or length(comment) <= 1500),
  created_at timestamptz not null default now(),
  unique (booking_id, author_id)
);

-- --- U LEARN REVISION (Deterministic SM-2 spaced repetition) ---
create table learn.study_note (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references identity.users (id) on delete cascade,
  course_id uuid references learn.course (id) on delete set null,
  topic text not null check (length(btrim(topic)) between 2 and 120),
  title text not null check (length(btrim(title)) between 2 and 160),
  body text not null check (length(btrim(body)) between 1 and 8000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index learn_note_by_user on learn.study_note (user_id, updated_at desc);

create table learn.revision_card (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references identity.users (id) on delete cascade,
  topic text not null default 'General' check (length(btrim(topic)) between 2 and 100),
  front_text text not null check (length(btrim(front_text)) between 2 and 1000),
  back_text text not null check (length(btrim(back_text)) between 1 and 2000),
  -- Deterministic SM-2 state
  ease_factor numeric(4, 2) not null default 2.50 check (ease_factor >= 1.30),
  interval_days integer not null default 0 check (interval_days >= 0),
  repetitions integer not null default 0 check (repetitions >= 0),
  due_at timestamptz not null default now(),
  last_reviewed_at timestamptz,
  last_quality smallint check (last_quality is null or last_quality between 0 and 5),
  created_at timestamptz not null default now()
);
create index learn_card_by_user_due on learn.revision_card (user_id, due_at);

create table learn.revision_streak (
  user_id uuid primary key references identity.users (id) on delete cascade,
  current_streak_days integer not null default 0,
  longest_streak_days integer not null default 0,
  total_reviews integer not null default 0,
  last_study_date date
);

-- --- ORGANISATION WORKSPACE ---
create table learn.org_department (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references learn.organisation (id) on delete cascade,
  name text not null check (length(btrim(name)) between 2 and 120),
  code text check (code is null or length(btrim(code)) between 1 and 30),
  description text check (description is null or length(description) <= 600),
  created_at timestamptz not null default now(),
  unique (organisation_id, name)
);

create table learn.org_batch (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references learn.organisation (id) on delete cascade,
  department_id uuid references learn.org_department (id) on delete set null,
  name text not null check (length(btrim(name)) between 2 and 120),
  instructor_id uuid references identity.users (id) on delete set null,
  start_date date,
  end_date date,
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'COMPLETED', 'ARCHIVED')),
  created_at timestamptz not null default now(),
  unique (organisation_id, name)
);

create table learn.org_batch_member (
  batch_id uuid not null references learn.org_batch (id) on delete cascade,
  user_id uuid not null references identity.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (batch_id, user_id)
);

create table learn.org_course_assignment (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references learn.organisation (id) on delete cascade,
  batch_id uuid not null references learn.org_batch (id) on delete cascade,
  course_id uuid not null references learn.course (id) on delete cascade,
  assigned_by uuid references identity.users (id) on delete set null,
  due_date date,
  assigned_at timestamptz not null default now(),
  unique (batch_id, course_id)
);

-- --- CAREER BRIDGE (Learner-controlled visibility for future cross-module sharing) ---
create table learn.career_bridge_setting (
  user_id uuid primary key references identity.users (id) on delete cascade,
  share_courses boolean not null default false,
  share_projects boolean not null default false,
  share_assessments boolean not null default false,
  share_certificates boolean not null default true,
  share_badges boolean not null default true,
  public_portfolio_enabled boolean not null default false,
  updated_at timestamptz not null default now()
);
