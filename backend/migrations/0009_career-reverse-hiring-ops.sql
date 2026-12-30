-- U CAREER reverse hiring, assessments, interviews & talent pool.
create table career.candidate_discoverability (
  user_id uuid primary key references identity.users (id) on delete cascade,
  -- Privacy by default: never exposed until explicitly enabled by the candidate.
  is_discoverable boolean not null default false,
  consent_recorded_at timestamptz,
  consent_version text,
  allowed_fields jsonb not null default '{"headline":true,"location":true,"skills":true,"experience":false,"education":false,"evidence":false,"certifications":false,"goals":false}'::jsonb,
  updated_at timestamptz not null default now()
);
create index candidate_discoverability_active on career.candidate_discoverability (is_discoverable) where is_discoverable = true;

create table career.candidate_discovery_preference (
  user_id uuid primary key references identity.users (id) on delete cascade,
  target_roles text[] not null default '{}',
  preferred_arrangements text[] not null default '{}',
  preferred_locations text[] not null default '{}',
  opportunity_types text[] not null default '{}',
  updated_at timestamptz not null default now()
);

create table career.employer_invitation (
  id uuid primary key default gen_random_uuid(),
  employer_id uuid not null references career.employer (id) on delete cascade,
  sender_id uuid references identity.users (id) on delete set null,
  candidate_id uuid not null references identity.users (id) on delete cascade,
  job_id uuid references career.job (id) on delete set null,
  message text not null check (length(btrim(message)) between 10 and 2000),
  status text not null default 'PENDING' check (status in ('PENDING', 'ACCEPTED', 'DECLINED', 'WITHDRAWN', 'EXPIRED')),
  candidate_response_note text check (candidate_response_note is null or length(candidate_response_note) <= 1000),
  responded_at timestamptz,
  expires_at timestamptz not null default (now() + interval '14 days'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index employer_invitation_by_candidate on career.employer_invitation (candidate_id, status, created_at desc);
create index employer_invitation_by_employer on career.employer_invitation (employer_id, status, created_at desc);

create table career.invitation_status_history (
  id bigint generated always as identity primary key,
  invitation_id uuid not null references career.employer_invitation (id) on delete cascade,
  previous_status text,
  new_status text not null,
  actor_id uuid references identity.users (id) on delete set null,
  reason text check (reason is null or length(reason) <= 500),
  occurred_at timestamptz not null default now()
);
create index invitation_history_by_inv on career.invitation_status_history (invitation_id, occurred_at asc);
revoke update, delete on career.invitation_status_history from unified_app;

create table career.assessment (
  id uuid primary key default gen_random_uuid(),
  employer_id uuid not null references career.employer (id) on delete cascade,
  job_id uuid references career.job (id) on delete set null,
  created_by uuid references identity.users (id) on delete set null,
  title text not null check (length(btrim(title)) between 3 and 140),
  instructions text not null check (length(btrim(instructions)) between 10 and 4000),
  submission_type text not null default 'TEXT_OR_LINK' check (submission_type in ('TEXT', 'LINK', 'TEXT_OR_LINK')),
  estimated_minutes smallint check (estimated_minutes is null or estimated_minutes between 5 and 600),
  accessibility_notes text check (accessibility_notes is null or length(accessibility_notes) <= 1000),
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'ARCHIVED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index assessment_by_employer on career.assessment (employer_id, status);

create table career.assessment_assignment (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references career.assessment (id) on delete cascade,
  application_id uuid not null references career.job_application (id) on delete cascade,
  assigned_by uuid references identity.users (id) on delete set null,
  deadline_at timestamptz not null,
  status text not null default 'ASSIGNED' check (status in ('ASSIGNED', 'SUBMITTED', 'REVIEWED', 'CANCELLED')),
  assigned_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (assessment_id, application_id)
);
create index assessment_assignment_by_app on career.assessment_assignment (application_id);

create table career.assessment_submission (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null unique references career.assessment_assignment (id) on delete cascade,
  candidate_id uuid not null references identity.users (id) on delete cascade,
  response_text text check (response_text is null or length(response_text) <= 6000),
  artifact_url text check (artifact_url is null or artifact_url ~* '^https?://'),
  submitted_at timestamptz not null default now()
);

create table career.assessment_review (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null unique references career.assessment_submission (id) on delete cascade,
  reviewer_id uuid references identity.users (id) on delete set null,
  outcome_label text not null check (outcome_label in ('STRONG_FIT', 'MEETS_EXPECTATIONS', 'NEEDS_DISCUSSION', 'INSUFFICIENT')),
  feedback_text text not null check (length(btrim(feedback_text)) between 3 and 2000),
  -- Employer-internal note: never exposed to candidate.
  internal_notes text check (internal_notes is null or length(internal_notes) <= 2000),
  reviewed_at timestamptz not null default now()
);

create table career.interview (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references career.job_application (id) on delete cascade,
  employer_id uuid not null references career.employer (id) on delete cascade,
  scheduled_by uuid references identity.users (id) on delete set null,
  title text not null check (length(btrim(title)) between 3 and 140),
  interview_mode text not null default 'VIDEO' check (interview_mode in ('VIDEO', 'PHONE', 'IN_PERSON', 'PANEL')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  timezone text not null default 'America/New_York' check (length(btrim(timezone)) between 2 and 64),
  location_or_link text check (location_or_link is null or length(location_or_link) <= 400),
  instructions text check (instructions is null or length(instructions) <= 2000),
  status text not null default 'SCHEDULED' check (status in ('SCHEDULED', 'RESCHEDULED', 'COMPLETED', 'CANCELLED', 'NO_SHOW')),
  cancellation_reason text check (cancellation_reason is null or length(cancellation_reason) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index interview_by_employer_time on career.interview (employer_id, starts_at desc);
create index interview_by_application on career.interview (application_id, starts_at desc);

create table career.interview_participant (
  id uuid primary key default gen_random_uuid(),
  interview_id uuid not null references career.interview (id) on delete cascade,
  user_id uuid not null references identity.users (id) on delete cascade,
  participant_role text not null check (participant_role in ('CANDIDATE', 'INTERVIEWER', 'OBSERVER')),
  response_status text not null default 'PENDING' check (response_status in ('PENDING', 'CONFIRMED', 'DECLINED')),
  unique (interview_id, user_id)
);
create index interview_participant_by_user on career.interview_participant (user_id);

-- Employer-internal feedback only: never returned to candidates.
create table career.interview_feedback (
  id uuid primary key default gen_random_uuid(),
  interview_id uuid not null references career.interview (id) on delete cascade,
  author_id uuid references identity.users (id) on delete set null,
  recommendation text not null check (recommendation in ('ADVANCE', 'HOLD', 'DO_NOT_ADVANCE')),
  strengths text check (strengths is null or length(strengths) <= 1500),
  concerns text check (concerns is null or length(concerns) <= 1500),
  notes text check (notes is null or length(notes) <= 2000),
  submitted_at timestamptz not null default now(),
  unique (interview_id, author_id)
);

create table career.talent_pool (
  id uuid primary key default gen_random_uuid(),
  employer_id uuid not null references career.employer (id) on delete cascade,
  name text not null check (length(btrim(name)) between 2 and 100),
  description text check (description is null or length(description) <= 600),
  created_by uuid references identity.users (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (employer_id, name)
);

create table career.talent_pool_candidate (
  id uuid primary key default gen_random_uuid(),
  pool_id uuid not null references career.talent_pool (id) on delete cascade,
  candidate_id uuid not null references identity.users (id) on delete cascade,
  added_by uuid references identity.users (id) on delete set null,
  tags text[] not null default '{}',
  availability_note text check (availability_note is null or length(availability_note) <= 200),
  added_at timestamptz not null default now(),
  unique (pool_id, candidate_id)
);

create table career.talent_pool_note (
  id uuid primary key default gen_random_uuid(),
  pool_candidate_id uuid not null references career.talent_pool_candidate (id) on delete cascade,
  author_id uuid references identity.users (id) on delete set null,
  body text not null check (length(btrim(body)) between 1 and 1500),
  created_at timestamptz not null default now()
);
