-- U FREELANCING Phase 1 schema: categories, freelancer profiles, services, packages, projects,
-- proposals, hiring requests (Quick Hire / Rehire), and saved items.
-- Reuses identity.users(id) and identity.skill(id) — zero duplicated user or skill tables.

create schema freelance;
grant usage on schema freelance to unified_app;
alter default privileges in schema freelance
  grant select, insert, update, delete on tables to unified_app;
alter default privileges in schema freelance
  grant usage, select on sequences to unified_app;

create table freelance.category (
  id integer generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null unique check (length(btrim(name)) between 2 and 80),
  description text not null default '',
  sort_order integer not null default 0,
  is_active boolean not null default true
);

create table freelance.freelancer_profile (
  user_id uuid primary key references identity.users (id) on delete cascade,
  availability text not null default 'AVAILABLE' check (
    availability in ('AVAILABLE', 'BUSY', 'UNAVAILABLE')
  ),
  available_from date,
  hourly_rate_cents integer check (hourly_rate_cents is null or hourly_rate_cents >= 0),
  starting_price_cents integer check (starting_price_cents is null or starting_price_cents >= 0),
  currency char(3) not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  experience_level text not null default 'MID' check (
    experience_level in ('ENTRY', 'MID', 'SENIOR')
  ),
  preferred_language text not null default 'English' check (length(btrim(preferred_language)) between 1 and 60),
  updated_at timestamptz not null default now()
);

create table freelance.service (
  id uuid primary key default gen_random_uuid(),
  freelancer_id uuid not null references identity.users (id) on delete cascade,
  category_id integer not null references freelance.category (id),
  title text not null check (length(btrim(title)) between 4 and 120),
  subcategory text check (length(btrim(subcategory)) between 1 and 80),
  description text not null check (length(btrim(description)) between 10 and 3000),
  thumbnail_url text check (thumbnail_url ~ '^https://'),
  cover_theme text not null default 'teal' check (
    cover_theme in ('teal', 'navy', 'sky', 'emerald', 'indigo')
  ),
  status text not null default 'ACTIVE' check (status in ('DRAFT', 'ACTIVE', 'PAUSED', 'ARCHIVED')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index freelance_service_browse on freelance.service (status, category_id, updated_at desc);
create index freelance_service_by_owner on freelance.service (freelancer_id, updated_at desc);

create table freelance.service_package (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references freelance.service (id) on delete cascade,
  tier text not null check (tier in ('BASIC', 'STANDARD', 'PREMIUM')),
  name text not null check (length(btrim(name)) between 2 and 60),
  price_cents integer not null check (price_cents > 0),
  currency char(3) not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  description text not null check (length(btrim(description)) between 2 and 600),
  deliverables text[] not null default '{}',
  delivery_days integer not null check (delivery_days between 1 and 365),
  revisions integer not null default 1 check (revisions between 0 and 50),
  extras text[] not null default '{}',
  unique (service_id, tier)
);

create table freelance.project (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references identity.users (id) on delete cascade,
  category_id integer not null references freelance.category (id),
  title text not null check (length(btrim(title)) between 4 and 120),
  description text not null check (length(btrim(description)) between 10 and 4000),
  budget_type text not null default 'FIXED' check (budget_type in ('FIXED', 'RANGE', 'NEGOTIABLE')),
  budget_min_cents integer check (budget_min_cents is null or budget_min_cents > 0),
  budget_max_cents integer check (budget_max_cents is null or budget_max_cents > 0),
  currency char(3) not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  deadline date,
  experience_level text not null default 'MID' check (experience_level in ('ENTRY', 'MID', 'SENIOR')),
  work_mode text not null default 'REMOTE' check (work_mode in ('REMOTE', 'ONSITE', 'HYBRID')),
  location_note text check (length(btrim(location_note)) between 1 and 120),
  visibility text not null default 'PUBLIC' check (visibility in ('PUBLIC', 'INVITE_ONLY')),
  status text not null default 'OPEN' check (
    status in (
      'DRAFT',
      'OPEN',
      'REVIEWING',
      'IN_DISCUSSION',
      'HIRED',
      'IN_PROGRESS',
      'COMPLETED',
      'CANCELLED',
      'CLOSED'
    )
  ),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index freelance_project_browse on freelance.project (status, category_id, created_at desc);
create index freelance_project_by_client on freelance.project (client_id, created_at desc);

create table freelance.project_skill (
  project_id uuid not null references freelance.project (id) on delete cascade,
  skill_id integer not null references identity.skill (id),
  primary key (project_id, skill_id)
);

create table freelance.proposal (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references freelance.project (id) on delete cascade,
  freelancer_id uuid not null references identity.users (id) on delete cascade,
  cover_message text not null check (length(btrim(cover_message)) between 10 and 2500),
  proposed_price_cents integer not null check (proposed_price_cents > 0),
  currency char(3) not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  delivery_days integer not null check (delivery_days between 1 and 365),
  clarification_questions text check (length(clarification_questions) between 1 and 1000),
  status text not null default 'SUBMITTED' check (
    status in ('SUBMITTED', 'SHORTLISTED', 'ACCEPTED', 'REJECTED', 'WITHDRAWN')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index freelance_proposal_active_unique on freelance.proposal (project_id, freelancer_id)
  where status in ('SUBMITTED', 'SHORTLISTED', 'ACCEPTED');
create index freelance_proposal_by_freelancer on freelance.proposal (freelancer_id, created_at desc);

create table freelance.hiring_request (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references identity.users (id) on delete cascade,
  freelancer_id uuid not null references identity.users (id) on delete cascade,
  service_id uuid references freelance.service (id) on delete set null,
  package_id uuid references freelance.service_package (id) on delete set null,
  source_engagement_id uuid,
  requirements text not null check (length(btrim(requirements)) between 10 and 2500),
  proposed_price_cents integer not null check (proposed_price_cents > 0),
  currency char(3) not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  delivery_days integer not null check (delivery_days between 1 and 365),
  notes text check (length(notes) between 1 and 1000),
  status text not null default 'PENDING' check (
    status in ('PENDING', 'ACCEPTED', 'REJECTED', 'REVISION_REQUESTED', 'CANCELLED')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (client_id <> freelancer_id)
);
create index freelance_hiring_by_parties on freelance.hiring_request (client_id, freelancer_id, created_at desc);

create table freelance.saved_item (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references identity.users (id) on delete cascade,
  item_type text not null check (item_type in ('FREELANCER', 'PROJECT', 'SERVICE')),
  target_id uuid not null,
  created_at timestamptz not null default now(),
  unique (user_id, item_type, target_id)
);
