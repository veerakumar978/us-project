-- U FREELANCING Phase 2 differentiators: U Proof (portfolio), U Quote (quotations),
-- U Progress (engagements & deliverables), Reviews, U Verified foundation, and Reports.

create table freelance.portfolio_item (
  id uuid primary key default gen_random_uuid(),
  freelancer_id uuid not null references identity.users (id) on delete cascade,
  category_id integer references freelance.category (id) on delete set null,
  title text not null check (length(btrim(title)) between 3 and 120),
  description text not null check (length(btrim(description)) between 10 and 2000),
  tools text[] not null default '{}',
  cover_theme text not null default 'navy' check (
    cover_theme in ('teal', 'navy', 'sky', 'emerald', 'indigo')
  ),
  cover_url text check (cover_url ~ '^https://'),
  live_url text check (live_url ~ '^https://'),
  duration_label text check (length(btrim(duration_label)) between 1 and 60),
  role_label text check (length(btrim(role_label)) between 1 and 80),
  client_ref text check (length(btrim(client_ref)) between 1 and 120),
  created_at timestamptz not null default now()
);
create index freelance_portfolio_by_owner on freelance.portfolio_item (freelancer_id, created_at desc);

create table freelance.quotation (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references identity.users (id) on delete cascade,
  freelancer_id uuid not null references identity.users (id) on delete cascade,
  service_id uuid references freelance.service (id) on delete set null,
  revision_no integer not null default 1,
  request_notes text not null check (length(btrim(request_notes)) between 10 and 2000),
  budget_hint_cents integer check (budget_hint_cents is null or budget_hint_cents > 0),
  expected_deadline date,
  title text check (length(btrim(title)) between 3 and 120),
  scope text check (length(scope) between 1 and 3000),
  total_cents integer check (total_cents is null or total_cents > 0),
  currency char(3) not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  delivery_days integer check (delivery_days is null or delivery_days between 1 and 365),
  revisions integer check (revisions is null or revisions between 0 and 50),
  conditions text check (length(conditions) between 1 and 1000),
  expires_at date,
  status text not null default 'REQUESTED' check (
    status in ('REQUESTED', 'SENT', 'CHANGES_REQUESTED', 'ACCEPTED', 'REJECTED', 'EXPIRED')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (client_id <> freelancer_id)
);
create index freelance_quote_by_parties on freelance.quotation (client_id, freelancer_id, updated_at desc);

create table freelance.engagement (
  id uuid primary key default gen_random_uuid(),
  source_type text not null check (source_type in ('PROPOSAL', 'HIRING_REQUEST', 'QUOTATION')),
  source_id uuid not null,
  project_id uuid references freelance.project (id) on delete set null,
  client_id uuid not null references identity.users (id) on delete cascade,
  freelancer_id uuid not null references identity.users (id) on delete cascade,
  title text not null check (length(btrim(title)) between 3 and 140),
  scope text not null default '',
  agreed_amount_cents integer not null check (agreed_amount_cents > 0),
  currency char(3) not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  start_date date not null default current_date,
  due_date date,
  stage text not null default 'NOT_STARTED' check (
    stage in ('NOT_STARTED', 'IN_PROGRESS', 'SUBMITTED', 'REVISION_REQUESTED', 'APPROVED', 'COMPLETED')
  ),
  -- Non-transactional POC status only. Never claims a payment occurred.
  payment_status text not null default 'SIMULATED_NOT_PAID' check (
    payment_status in ('SIMULATED_NOT_PAID')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source_type, source_id),
  check (client_id <> freelancer_id)
);
create index freelance_engagement_by_client on freelance.engagement (client_id, updated_at desc);
create index freelance_engagement_by_freelancer on freelance.engagement (freelancer_id, updated_at desc);

create table freelance.deliverable (
  id uuid primary key default gen_random_uuid(),
  engagement_id uuid not null references freelance.engagement (id) on delete cascade,
  submitted_by uuid not null references identity.users (id) on delete cascade,
  title text not null check (length(btrim(title)) between 2 and 120),
  notes text not null default '' check (length(notes) <= 2000),
  external_url text check (external_url ~ '^https://'),
  status text not null default 'SUBMITTED' check (
    status in ('SUBMITTED', 'REVISION_REQUESTED', 'APPROVED')
  ),
  reviewer_note text check (length(reviewer_note) <= 1000),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index freelance_deliverable_by_eng on freelance.deliverable (engagement_id, created_at desc);

create table freelance.review (
  id uuid primary key default gen_random_uuid(),
  engagement_id uuid not null references freelance.engagement (id) on delete cascade,
  reviewer_id uuid not null references identity.users (id) on delete cascade,
  reviewee_id uuid not null references identity.users (id) on delete cascade,
  comm_rating smallint not null check (comm_rating between 1 and 5),
  quality_rating smallint not null check (quality_rating between 1 and 5),
  delivery_rating smallint not null check (delivery_rating between 1 and 5),
  prof_rating smallint not null check (prof_rating between 1 and 5),
  overall_rating smallint not null check (overall_rating between 1 and 5),
  comment text check (length(comment) between 1 and 1500),
  created_at timestamptz not null default now(),
  unique (engagement_id, reviewer_id),
  check (reviewer_id <> reviewee_id)
);
create index freelance_review_by_reviewee on freelance.review (reviewee_id, created_at desc);

-- Foundation for U VERIFIED badges; approval UI awaits client decision Q-17.
create table freelance.verification_badge (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references identity.users (id) on delete cascade,
  badge_type text not null check (badge_type in ('IDENTITY', 'CONTACT', 'PORTFOLIO')),
  status text not null default 'PENDING' check (status in ('PENDING', 'APPROVED', 'REJECTED')),
  note text check (length(note) <= 400),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, badge_type)
);

create table freelance.report (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references identity.users (id) on delete cascade,
  target_type text not null check (target_type in ('SERVICE', 'PROJECT', 'REVIEW', 'PROFILE')),
  target_id uuid not null,
  reason text not null check (reason in ('SPAM', 'MISLEADING', 'INAPPROPRIATE', 'FRAUD', 'OTHER')),
  details text check (length(details) between 1 and 500),
  status text not null default 'OPEN' check (status in ('OPEN')),
  created_at timestamptz not null default now()
);
