-- U CAREER applications, saved opportunities, notes, reminders & explainable Proof-to-Job matching.
create table career.saved_opportunity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references identity.users (id) on delete cascade,
  job_id uuid not null references career.job (id) on delete cascade,
  note text check (note is null or length(note) <= 500),
  saved_at timestamptz not null default now(),
  unique (user_id, job_id)
);
create index saved_opportunity_by_user on career.saved_opportunity (user_id, saved_at desc);

create table career.match_evaluation (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references career.job (id) on delete cascade,
  candidate_id uuid not null references identity.users (id) on delete cascade,
  rule_version text not null default 'v1-rules',
  summary_counts jsonb not null,
  evaluated_at timestamptz not null default now()
);
create index match_evaluation_by_job_cand on career.match_evaluation (job_id, candidate_id, evaluated_at desc);

create table career.match_requirement_result (
  id uuid primary key default gen_random_uuid(),
  evaluation_id uuid not null references career.match_evaluation (id) on delete cascade,
  skill_id integer references identity.skill (id) on delete set null,
  job_requirement_id uuid references career.job_requirement (id) on delete set null,
  requirement_label text not null,
  requirement_type text not null check (requirement_type in ('REQUIRED', 'PREFERRED')),
  support_level text not null check (
    support_level in ('SUPPORTED', 'PARTIALLY_SUPPORTED', 'SELF_REPORTED', 'NO_EVIDENCE', 'MISSING')
  ),
  explanation text not null
);
create index match_req_result_by_eval on career.match_requirement_result (evaluation_id);

create table career.match_evidence_reference (
  id uuid primary key default gen_random_uuid(),
  match_requirement_result_id uuid not null references career.match_requirement_result (id) on delete cascade,
  skill_evidence_id uuid references career.skill_evidence (id) on delete set null,
  project_evidence_id uuid references career.project_evidence (id) on delete set null,
  title_snapshot text not null,
  evidence_url_snapshot text,
  status_at_eval text not null
);

create sequence career.application_ref_seq start 1001;

create table career.job_application (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique check (length(reference_code) between 6 and 32),
  job_id uuid not null references career.job (id) on delete restrict,
  candidate_id uuid not null references identity.users (id) on delete restrict,
  status text not null default 'SUBMITTED' check (
    status in ('SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'ASSESSMENT', 'INTERVIEW', 'SELECTED', 'REJECTED', 'WITHDRAWN')
  ),
  cover_note text check (cover_note is null or length(cover_note) <= 3000),
  recruiter_contact_ref text check (recruiter_contact_ref is null or length(recruiter_contact_ref) <= 200),
  -- Immutable snapshot of the shared identity + Career DNA shared when applying.
  profile_snapshot jsonb not null,
  match_evaluation_id uuid references career.match_evaluation (id) on delete set null,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  withdrawn_at timestamptz,
  unique (job_id, candidate_id)
);
create index job_application_by_candidate on career.job_application (candidate_id, submitted_at desc);
create index job_application_by_job_status on career.job_application (job_id, status, submitted_at desc);

create table career.application_evidence (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references career.job_application (id) on delete cascade,
  skill_evidence_id uuid references career.skill_evidence (id) on delete set null,
  project_evidence_id uuid references career.project_evidence (id) on delete set null,
  evidence_snapshot jsonb not null
);
create index application_evidence_by_app on career.application_evidence (application_id);

-- Append-only application event timeline.
create table career.application_status_history (
  id bigint generated always as identity primary key,
  application_id uuid not null references career.job_application (id) on delete cascade,
  previous_status text,
  new_status text not null,
  actor_id uuid references identity.users (id) on delete set null,
  actor_scope text not null check (actor_scope in ('CANDIDATE', 'EMPLOYER', 'ADMIN', 'SYSTEM')),
  reason text check (reason is null or length(reason) <= 500),
  visible_to_candidate boolean not null default true,
  occurred_at timestamptz not null default now()
);
create index app_status_history_by_app on career.application_status_history (application_id, occurred_at asc);
revoke update, delete on career.application_status_history from unified_app;

-- Strictly scoped notes: EMPLOYER_INTERNAL notes must never be returned to candidates.
create table career.application_note (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references career.job_application (id) on delete cascade,
  author_id uuid not null references identity.users (id) on delete cascade,
  scope text not null check (scope in ('CANDIDATE_PRIVATE', 'EMPLOYER_INTERNAL')),
  body text not null check (length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index application_note_by_app_scope on career.application_note (application_id, scope, created_at desc);

create table career.application_reminder (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references career.job_application (id) on delete cascade,
  user_id uuid not null references identity.users (id) on delete cascade,
  remind_at timestamptz not null,
  note text not null check (length(btrim(note)) between 1 and 300),
  completed_at timestamptz,
  created_at timestamptz not null default now()
);
create index application_reminder_by_user on career.application_reminder (user_id, remind_at asc);
