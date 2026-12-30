-- U CAREER module schema: employers, recruiters, jobs, verification & job history.
create schema career;

grant usage on schema career to unified_app;
alter default privileges in schema career
  grant select, insert, update, delete on tables to unified_app;
alter default privileges in schema career
  grant usage, select on sequences to unified_app;

create table career.employer (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 2 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$' and length(slug) between 2 and 100),
  description text check (description is null or length(description) <= 3000),
  website_url text check (website_url is null or website_url ~* '^https?://'),
  logo_url text check (logo_url is null or logo_url ~* '^https?://'),
  industry text check (industry is null or length(btrim(industry)) <= 80),
  company_size text check (company_size is null or company_size in ('1_10', '11_50', '51_200', '201_1000', '1001_PLUS')),
  city text check (city is null or length(btrim(city)) <= 80),
  state text check (state is null or state ~ '^[A-Z]{2}$'),
  country text not null default 'US' check (length(btrim(country)) between 2 and 60),
  verification_status text not null default 'VERIFICATION_PENDING' check (
    verification_status in ('VERIFICATION_PENDING', 'EMPLOYER_REVIEWED', 'VERIFIED', 'REJECTED', 'SUSPENDED', 'REPORTED')
  ),
  is_demo boolean not null default false,
  created_by uuid references identity.users (id) on delete set null,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index employer_by_status on career.employer (verification_status);

create table career.employer_member (
  id uuid primary key default gen_random_uuid(),
  employer_id uuid not null references career.employer (id) on delete cascade,
  user_id uuid not null references identity.users (id) on delete cascade,
  org_role text not null check (org_role in ('OWNER', 'ADMIN', 'RECRUITER', 'HIRING_MANAGER', 'INTERVIEWER')),
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'INVITED', 'REMOVED')),
  title text check (title is null or length(btrim(title)) <= 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (employer_id, user_id)
);
create index employer_member_by_user on career.employer_member (user_id, status);

create table career.recruiter_profile (
  user_id uuid primary key references identity.users (id) on delete cascade,
  employer_id uuid references career.employer (id) on delete set null,
  job_title text check (job_title is null or length(btrim(job_title)) <= 80),
  department text check (department is null or length(btrim(department)) <= 80),
  verification_status text not null default 'VERIFICATION_PENDING' check (
    verification_status in ('VERIFICATION_PENDING', 'IDENTITY_VERIFIED', 'EMPLOYER_CONFIRMED', 'REJECTED', 'SUSPENDED')
  ),
  updated_at timestamptz not null default now()
);

create table career.employer_verification (
  employer_id uuid primary key references career.employer (id) on delete cascade,
  status text not null default 'VERIFICATION_PENDING' check (
    status in ('VERIFICATION_PENDING', 'EMPLOYER_REVIEWED', 'VERIFIED', 'REJECTED', 'SUSPENDED', 'REPORTED')
  ),
  domain_checked boolean not null default false,
  details_reviewed boolean not null default false,
  last_reviewed_by uuid references identity.users (id) on delete set null,
  last_reviewed_at timestamptz,
  notes text check (notes is null or length(notes) <= 1000)
);

create table career.recruiter_verification (
  user_id uuid primary key references identity.users (id) on delete cascade,
  status text not null default 'VERIFICATION_PENDING' check (
    status in ('VERIFICATION_PENDING', 'IDENTITY_VERIFIED', 'EMPLOYER_CONFIRMED', 'REJECTED', 'SUSPENDED')
  ),
  identity_verified boolean not null default false,
  employer_confirmed boolean not null default false,
  last_reviewed_by uuid references identity.users (id) on delete set null,
  last_reviewed_at timestamptz,
  notes text check (notes is null or length(notes) <= 1000)
);

create table career.job_category (
  id integer generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null unique check (length(btrim(name)) between 2 and 80)
);

create table career.job (
  id uuid primary key default gen_random_uuid(),
  employer_id uuid not null references career.employer (id) on delete cascade,
  created_by uuid references identity.users (id) on delete set null,
  category_id integer references career.job_category (id) on delete set null,
  title text not null check (length(btrim(title)) between 3 and 140),
  description text not null check (length(btrim(description)) between 20 and 8000),
  responsibilities text check (responsibilities is null or length(responsibilities) <= 5000),
  qualifications text check (qualifications is null or length(qualifications) <= 4000),
  opportunity_type text not null default 'FULL_TIME' check (
    opportunity_type in ('FULL_TIME', 'PART_TIME', 'INTERNSHIP', 'APPRENTICESHIP', 'CONTRACT', 'FREELANCE_LINK', 'MENTORSHIP', 'COLLABORATION')
  ),
  employment_type text not null default 'FULL_TIME' check (
    employment_type in ('FULL_TIME', 'PART_TIME', 'INTERNSHIP', 'APPRENTICESHIP', 'CONTRACT')
  ),
  work_arrangement text not null default 'REMOTE' check (
    work_arrangement in ('REMOTE', 'HYBRID', 'ONSITE')
  ),
  experience_level text not null default 'ENTRY' check (
    experience_level in ('ENTRY', 'MID', 'SENIOR', 'LEAD', 'EXECUTIVE')
  ),
  min_years_exp smallint check (min_years_exp is null or min_years_exp between 0 and 50),
  max_years_exp smallint check (max_years_exp is null or max_years_exp between 0 and 50),
  salary_min integer check (salary_min is null or salary_min >= 0),
  salary_max integer check (salary_max is null or salary_max >= 0),
  salary_currency text not null default 'USD' check (length(salary_currency) = 3),
  salary_period text not null default 'YEAR' check (salary_period in ('YEAR', 'HOUR', 'MONTH', 'PROJECT')),
  salary_disclosed boolean not null default false,
  location_city text check (location_city is null or length(btrim(location_city)) <= 80),
  location_state text check (location_state is null or location_state ~ '^[A-Z]{2}$'),
  location_country text not null default 'US' check (length(btrim(location_country)) between 2 and 60),
  openings smallint not null default 1 check (openings between 1 and 500),
  application_deadline timestamptz,
  application_instructions text check (application_instructions is null or length(application_instructions) <= 2000),
  external_destination_url text check (external_destination_url is null or external_destination_url ~* '^https?://'),
  status text not null default 'DRAFT' check (
    status in ('DRAFT', 'PUBLISHED', 'CLOSED', 'ARCHIVED', 'SUSPENDED')
  ),
  verification_status text not null default 'VERIFICATION_PENDING' check (
    verification_status in ('VERIFICATION_PENDING', 'DETAILS_CONFIRMED', 'REPORTED', 'SUSPENDED')
  ),
  is_demo boolean not null default false,
  last_confirmed_at timestamptz,
  published_at timestamptz,
  closed_at timestamptz,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (salary_min is null or salary_max is null or salary_max >= salary_min),
  check (min_years_exp is null or max_years_exp is null or max_years_exp >= min_years_exp)
);
create index job_by_status_published on career.job (status, published_at desc);
create index job_by_employer on career.job (employer_id, status, updated_at desc);
create index job_by_category on career.job (category_id, status);
create index job_by_filters on career.job (work_arrangement, employment_type, experience_level, opportunity_type);

create table career.job_skill (
  job_id uuid not null references career.job (id) on delete cascade,
  skill_id integer not null references identity.skill (id),
  requirement_type text not null default 'REQUIRED' check (requirement_type in ('REQUIRED', 'PREFERRED')),
  primary key (job_id, skill_id)
);
create index job_skill_by_skill on career.job_skill (skill_id);

create table career.job_requirement (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references career.job (id) on delete cascade,
  label text not null check (length(btrim(label)) between 2 and 180),
  requirement_type text not null default 'REQUIRED' check (requirement_type in ('REQUIRED', 'PREFERRED')),
  skill_id integer references identity.skill (id) on delete set null,
  sort_order smallint not null default 0
);
create index job_requirement_by_job on career.job_requirement (job_id, sort_order);

create table career.job_verification (
  job_id uuid primary key references career.job (id) on delete cascade,
  status text not null default 'VERIFICATION_PENDING' check (
    status in ('VERIFICATION_PENDING', 'DETAILS_CONFIRMED', 'REPORTED', 'SUSPENDED')
  ),
  employer_identity_status text not null default 'VERIFICATION_PENDING',
  recruiter_identity_status text not null default 'VERIFICATION_PENDING',
  last_confirmed_at timestamptz,
  last_reviewed_by uuid references identity.users (id) on delete set null,
  last_reviewed_at timestamptz,
  review_notes text check (review_notes is null or length(review_notes) <= 1000)
);

-- Append-only job lifecycle history.
create table career.job_status_history (
  id bigint generated always as identity primary key,
  job_id uuid not null references career.job (id) on delete cascade,
  previous_status text,
  new_status text not null,
  actor_id uuid references identity.users (id) on delete set null,
  reason text check (reason is null or length(reason) <= 500),
  occurred_at timestamptz not null default now()
);
create index job_status_history_by_job on career.job_status_history (job_id, occurred_at desc);
revoke update, delete on career.job_status_history from unified_app;
