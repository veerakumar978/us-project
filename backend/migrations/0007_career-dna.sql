-- U CAREER Career DNA & professional identity extension (extends identity.users & identity.user_profile).
create table career.career_profile (
  user_id uuid primary key references identity.users (id) on delete cascade,
  target_role text check (target_role is null or length(btrim(target_role)) <= 120),
  years_experience smallint check (years_experience is null or years_experience between 0 and 60),
  career_goal_summary text check (career_goal_summary is null or length(career_goal_summary) <= 1200),
  availability_status text not null default 'OPEN_TO_OPPORTUNITIES' check (
    availability_status in ('ACTIVELY_LOOKING', 'OPEN_TO_OPPORTUNITIES', 'NOT_LOOKING')
  ),
  preferred_arrangement text check (preferred_arrangement is null or preferred_arrangement in ('REMOTE', 'HYBRID', 'ONSITE', 'ANY')),
  desired_locations text[] not null default '{}',
  portfolio_url text check (portfolio_url is null or portfolio_url ~* '^https?://'),
  linkedin_url text check (linkedin_url is null or linkedin_url ~* '^https?://'),
  github_url text check (github_url is null or github_url ~* '^https?://'),
  resume_url text check (resume_url is null or resume_url ~* '^https?://'),
  version integer not null default 1,
  updated_at timestamptz not null default now()
);

create table career.profile_visibility (
  user_id uuid primary key references identity.users (id) on delete cascade,
  summary_visibility text not null default 'SIGNED_IN_USERS' check (summary_visibility in ('PRIVATE', 'EMPLOYER_INVITED', 'DISCOVERABLE_EMPLOYERS', 'SIGNED_IN_USERS')),
  education_visibility text not null default 'EMPLOYER_INVITED' check (education_visibility in ('PRIVATE', 'EMPLOYER_INVITED', 'DISCOVERABLE_EMPLOYERS', 'SIGNED_IN_USERS')),
  experience_visibility text not null default 'EMPLOYER_INVITED' check (experience_visibility in ('PRIVATE', 'EMPLOYER_INVITED', 'DISCOVERABLE_EMPLOYERS', 'SIGNED_IN_USERS')),
  skills_visibility text not null default 'DISCOVERABLE_EMPLOYERS' check (skills_visibility in ('PRIVATE', 'EMPLOYER_INVITED', 'DISCOVERABLE_EMPLOYERS', 'SIGNED_IN_USERS')),
  evidence_visibility text not null default 'EMPLOYER_INVITED' check (evidence_visibility in ('PRIVATE', 'EMPLOYER_INVITED', 'DISCOVERABLE_EMPLOYERS', 'SIGNED_IN_USERS')),
  certifications_visibility text not null default 'DISCOVERABLE_EMPLOYERS' check (certifications_visibility in ('PRIVATE', 'EMPLOYER_INVITED', 'DISCOVERABLE_EMPLOYERS', 'SIGNED_IN_USERS')),
  goals_visibility text not null default 'PRIVATE' check (goals_visibility in ('PRIVATE', 'EMPLOYER_INVITED', 'DISCOVERABLE_EMPLOYERS', 'SIGNED_IN_USERS')),
  location_visibility text not null default 'DISCOVERABLE_EMPLOYERS' check (location_visibility in ('PRIVATE', 'EMPLOYER_INVITED', 'DISCOVERABLE_EMPLOYERS', 'SIGNED_IN_USERS')),
  resume_visibility text not null default 'EMPLOYER_INVITED' check (resume_visibility in ('PRIVATE', 'EMPLOYER_INVITED', 'DISCOVERABLE_EMPLOYERS', 'SIGNED_IN_USERS')),
  updated_at timestamptz not null default now()
);

create table career.education (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references identity.users (id) on delete cascade,
  institution text not null check (length(btrim(institution)) between 2 and 140),
  degree text not null check (length(btrim(degree)) between 2 and 120),
  field_of_study text check (field_of_study is null or length(btrim(field_of_study)) <= 120),
  start_date date not null,
  end_date date,
  is_current boolean not null default false,
  description text check (description is null or length(description) <= 1500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or end_date >= start_date)
);
create index education_by_user on career.education (user_id, start_date desc);

create table career.experience (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references identity.users (id) on delete cascade,
  company text not null check (length(btrim(company)) between 2 and 140),
  role_title text not null check (length(btrim(role_title)) between 2 and 120),
  employment_type text check (employment_type is null or employment_type in ('FULL_TIME', 'PART_TIME', 'INTERNSHIP', 'APPRENTICESHIP', 'CONTRACT', 'FREELANCE')),
  location text check (location is null or length(btrim(location)) <= 100),
  start_date date not null,
  end_date date,
  is_current boolean not null default false,
  description text check (description is null or length(description) <= 2000),
  source_module text not null default 'U_CAREER' check (source_module in ('U_CAREER', 'U_FREELANCING')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or end_date >= start_date)
);
create index experience_by_user on career.experience (user_id, start_date desc);

create table career.candidate_skill (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references identity.users (id) on delete cascade,
  skill_id integer not null references identity.skill (id),
  proficiency_level text not null default 'INTERMEDIATE' check (proficiency_level in ('BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT')),
  years_experience numeric(4,1) check (years_experience is null or years_experience between 0 and 50),
  evidence_status text not null default 'SELF_REPORTED' check (
    evidence_status in ('SELF_REPORTED', 'EVIDENCE_LINKED', 'SUBMITTED_FOR_REVIEW', 'REVIEWED', 'VERIFIED')
  ),
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, skill_id)
);
create index candidate_skill_by_skill on career.candidate_skill (skill_id, evidence_status);

create table career.project_evidence (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references identity.users (id) on delete cascade,
  title text not null check (length(btrim(title)) between 2 and 140),
  summary text not null check (length(btrim(summary)) between 5 and 2000),
  contribution text check (contribution is null or length(contribution) <= 1500),
  repo_url text check (repo_url is null or repo_url ~* '^https?://'),
  live_url text check (live_url is null or live_url ~* '^https?://'),
  portfolio_url text check (portfolio_url is null or portfolio_url ~* '^https?://'),
  source_module text not null default 'U_CAREER' check (source_module in ('U_CAREER', 'U_CONNECT', 'U_FREELANCING')),
  external_ref_id text check (external_ref_id is null or length(external_ref_id) <= 100),
  completed_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index project_evidence_by_user on career.project_evidence (user_id, created_at desc);

create table career.skill_evidence (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references identity.users (id) on delete cascade,
  candidate_skill_id uuid not null references career.candidate_skill (id) on delete cascade,
  project_evidence_id uuid references career.project_evidence (id) on delete set null,
  evidence_type text not null default 'PROJECT' check (
    evidence_type in ('PROJECT', 'PORTFOLIO', 'GITHUB_REPO', 'LIVE_DEMO', 'CERTIFICATION', 'WORK_SAMPLE', 'SKILL_PROOF_LINK')
  ),
  title text not null check (length(btrim(title)) between 2 and 140),
  evidence_url text check (evidence_url is null or evidence_url ~* '^https?://'),
  contribution_note text check (contribution_note is null or length(contribution_note) <= 1000),
  -- Never automatically VERIFIED when a user adds a link.
  review_status text not null default 'EVIDENCE_LINKED' check (
    review_status in ('EVIDENCE_LINKED', 'SUBMITTED_FOR_REVIEW', 'REVIEWED', 'VERIFIED', 'REJECTED')
  ),
  reviewed_by uuid references identity.users (id) on delete set null,
  reviewed_at timestamptz,
  review_notes text check (review_notes is null or length(review_notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index skill_evidence_by_skill on career.skill_evidence (candidate_skill_id);
create index skill_evidence_by_review on career.skill_evidence (review_status, updated_at desc);

create table career.certification (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references identity.users (id) on delete cascade,
  name text not null check (length(btrim(name)) between 2 and 140),
  issuer text not null check (length(btrim(issuer)) between 2 and 140),
  issue_date date,
  expiry_date date,
  credential_id text check (credential_id is null or length(btrim(credential_id)) <= 100),
  credential_url text check (credential_url is null or credential_url ~* '^https?://'),
  verification_status text not null default 'SELF_REPORTED' check (
    verification_status in ('SELF_REPORTED', 'EVIDENCE_LINKED', 'VERIFIED')
  ),
  created_at timestamptz not null default now(),
  check (issue_date is null or expiry_date is null or expiry_date >= issue_date)
);
create index certification_by_user on career.certification (user_id, issue_date desc);

create table career.career_goal (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references identity.users (id) on delete cascade,
  title text not null check (length(btrim(title)) between 3 and 160),
  target_role_title text not null check (length(btrim(target_role_title)) between 2 and 120),
  horizon_months smallint check (horizon_months is null or horizon_months between 1 and 120),
  priority text not null default 'PRIMARY' check (priority in ('PRIMARY', 'SECONDARY', 'EXPLORATORY')),
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'PAUSED', 'ACHIEVED', 'ARCHIVED')),
  notes text check (notes is null or length(notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index career_goal_by_user on career.career_goal (user_id, status);
