-- One account per person. Every module refers to identity.users(id).
create table identity.users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and length(email) between 3 and 254),
  status text not null default 'PENDING_VERIFICATION' check (
    status in ('PENDING_VERIFICATION', 'ACTIVE', 'SUSPENDED', 'DEACTIVATED', 'DELETED')
  ),
  -- Loaded by the demo command. Refused when demo mode is off.
  is_demo boolean not null default false,
  -- SIMULATED means that nobody checked the address. Also refused when demo mode is off.
  verification_method text check (verification_method in ('SIMULATED', 'PROVIDER')),
  created_at timestamptz not null default now(),
  verified_at timestamptz,
  check (status <> 'ACTIVE' or (verified_at is not null and verification_method is not null))
);

-- Kept apart from the account, so that ordinary queries cannot return a password hash.
create table identity.credential (
  user_id uuid primary key references identity.users (id) on delete cascade,
  password_hash text not null check (password_hash like '$argon2id$%'),
  updated_at timestamptz not null default now()
);

create table identity.verification_code (
  user_id uuid primary key references identity.users (id) on delete cascade,
  code_hash text not null,
  attempts smallint not null default 0 check (attempts between 0 and 5),
  expires_at timestamptz not null
);

create table identity.user_profile (
  user_id uuid primary key references identity.users (id) on delete cascade,
  display_name text not null check (length(btrim(display_name)) between 1 and 80),
  headline text check (length(headline) between 1 and 120),
  summary text check (length(summary) between 1 and 2000),
  city text check (length(city) between 1 and 80),
  state text check (state ~ '^[A-Z]{2}$'),
  -- Two open tabs cannot silently overwrite each other.
  version integer not null default 1,
  updated_at timestamptz not null default now()
);

create table identity.role (
  code text primary key check (code ~ '^[A-Z_]+$'),
  name text not null unique,
  self_service boolean not null
);

create table identity.user_role (
  user_id uuid not null references identity.users (id) on delete cascade,
  role_code text not null references identity.role (code),
  source text not null check (source in ('REGISTRATION', 'SELF_SERVICE', 'DEMO')),
  assigned_at timestamptz not null default now(),
  primary key (user_id, role_code)
);

create table identity.skill (
  id integer generated always as identity primary key,
  name text not null
);
create unique index skill_name_unique on identity.skill (lower(name));

create table identity.interest (
  id integer generated always as identity primary key,
  name text not null
);
create unique index interest_name_unique on identity.interest (lower(name));

create table identity.user_skill (
  user_id uuid not null references identity.users (id) on delete cascade,
  skill_id integer not null references identity.skill (id),
  primary key (user_id, skill_id)
);
create index user_skill_by_skill on identity.user_skill (skill_id);

create table identity.user_interest (
  user_id uuid not null references identity.users (id) on delete cascade,
  interest_id integer not null references identity.interest (id),
  primary key (user_id, interest_id)
);
create index user_interest_by_interest on identity.user_interest (interest_id);

-- What the person last chose to see. Never used to decide what they may do.
create table identity.user_preference (
  user_id uuid primary key references identity.users (id) on delete cascade,
  workspace text not null default 'PROFESSIONAL',
  -- The next onboarding step. 4 means finished.
  onboarding_step smallint not null default 1 check (onboarding_step between 1 and 4),
  -- The database refuses a workspace for a role that the person does not hold.
  foreign key (user_id, workspace) references identity.user_role (user_id, role_code)
    on delete cascade
);
