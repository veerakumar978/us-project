-- U Connect core schema and optional profile career records (UC-Q02).
-- Keeps all identity references pointing to identity.users(id) with zero duplicated user tables.

-- Optional profile enrichments approved for Step 10 (no file/photo uploads yet).
create table identity.user_experience (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references identity.users (id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 100),
  organization text not null check (length(btrim(organization)) between 1 and 120),
  period_label text not null check (length(btrim(period_label)) between 1 and 60),
  summary text check (length(summary) between 1 and 600),
  created_at timestamptz not null default now()
);
create index user_experience_by_user on identity.user_experience (user_id, created_at desc);

create table identity.user_education (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references identity.users (id) on delete cascade,
  institution text not null check (length(btrim(institution)) between 1 and 120),
  credential text not null check (length(btrim(credential)) between 1 and 120),
  period_label text not null check (length(btrim(period_label)) between 1 and 60),
  created_at timestamptz not null default now()
);
create index user_education_by_user on identity.user_education (user_id, created_at desc);

create table identity.user_portfolio_link (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references identity.users (id) on delete cascade,
  label text not null check (length(btrim(label)) between 1 and 60),
  url text not null check (url ~ '^https://'),
  created_at timestamptz not null default now()
);
create index user_portfolio_link_by_user on identity.user_portfolio_link (user_id, created_at desc);

create schema connect;
grant usage on schema connect to unified_app;
alter default privileges in schema connect
  grant select, insert, update, delete on tables to unified_app;
alter default privileges in schema connect
  grant usage, select on sequences to unified_app;

-- Build in Public projects (parent for longitudinal progress updates).
create table connect.project_progress (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references identity.users (id) on delete cascade,
  title text not null check (length(btrim(title)) between 2 and 120),
  description text not null check (length(btrim(description)) between 1 and 1500),
  category text not null check (length(btrim(category)) between 2 and 60),
  status text not null default 'BUILDING' check (
    status in ('IDEA', 'BUILDING', 'LAUNCHED', 'PAUSED')
  ),
  external_url text check (external_url ~ '^https://'),
  cover_theme text not null default 'teal' check (
    cover_theme in ('teal', 'navy', 'sky', 'emerald', 'indigo')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index project_progress_by_owner on connect.project_progress (owner_id, updated_at desc);

-- U Circles (created before posts so circle discussions share connect.post).
create table connect.circle (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null unique check (length(btrim(name)) between 2 and 80),
  description text not null check (length(btrim(description)) between 1 and 600),
  category text not null check (length(btrim(category)) between 2 and 60),
  owner_id uuid references identity.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table connect.circle_membership (
  circle_id uuid not null references connect.circle (id) on delete cascade,
  user_id uuid not null references identity.users (id) on delete cascade,
  member_role text not null default 'MEMBER' check (member_role in ('MEMBER', 'MODERATOR', 'OWNER')),
  joined_at timestamptz not null default now(),
  primary key (circle_id, user_id)
);
create index circle_membership_by_user on connect.circle_membership (user_id);

-- Posts power Home Feed, U Help, Build in Public updates, Learning shares, Reposts, and Circle discussions.
create table connect.post (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references identity.users (id) on delete cascade,
  circle_id uuid references connect.circle (id) on delete cascade,
  post_type text not null default 'UPDATE' check (
    post_type in ('UPDATE', 'HELP_REQUEST', 'BUILD_UPDATE', 'RESOURCE_SHARE', 'REPOST')
  ),
  body text not null check (length(btrim(body)) between 1 and 2500),
  link_url text check (link_url ~ '^https://'),
  link_title text check (length(btrim(link_title)) between 1 and 140),
  link_host_type text check (link_host_type in ('YOUTUBE', 'GITHUB', 'ARTICLE', 'OTHER')),
  resource_id uuid,
  project_id uuid references connect.project_progress (id) on delete set null,
  shared_post_id uuid references connect.post (id) on delete set null,
  help_status text check (help_status in ('OPEN', 'RESOLVED')),
  accepted_comment_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (post_type <> 'HELP_REQUEST' or help_status is not null)
);
create index post_feed_latest on connect.post (created_at desc, id desc) where circle_id is null;
create index post_by_author on connect.post (author_id, created_at desc);
create index post_by_circle on connect.post (circle_id, created_at desc) where circle_id is not null;
create index post_by_project on connect.post (project_id, created_at desc) where project_id is not null;

create table connect.comment (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references connect.post (id) on delete cascade,
  author_id uuid not null references identity.users (id) on delete cascade,
  body text not null check (length(btrim(body)) between 1 and 1200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index comment_by_post on connect.comment (post_id, created_at asc);

create table connect.reaction (
  post_id uuid not null references connect.post (id) on delete cascade,
  user_id uuid not null references identity.users (id) on delete cascade,
  reaction_type text not null default 'LIKE' check (
    reaction_type in ('LIKE', 'INSIGHTFUL', 'HELPFUL', 'CELEBRATE')
  ),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- Relationships: mutually-accepted connections are kept distinct from one-way follows.
create table connect.connection_request (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references identity.users (id) on delete cascade,
  recipient_id uuid not null references identity.users (id) on delete cascade,
  status text not null default 'PENDING' check (
    status in ('PENDING', 'ACCEPTED', 'DECLINED', 'CANCELLED')
  ),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check (sender_id <> recipient_id)
);
create unique index connection_request_pending_pair on connect.connection_request (
  least(sender_id, recipient_id),
  greatest(sender_id, recipient_id)
) where status = 'PENDING';
create index connection_request_by_recipient on connect.connection_request (recipient_id, status);
create index connection_request_by_sender on connect.connection_request (sender_id, status);

create table connect.connection (
  user_low_id uuid not null references identity.users (id) on delete cascade,
  user_high_id uuid not null references identity.users (id) on delete cascade,
  connected_at timestamptz not null default now(),
  primary key (user_low_id, user_high_id),
  check (user_low_id < user_high_id)
);
create index connection_by_high on connect.connection (user_high_id);

create table connect.follow (
  follower_id uuid not null references identity.users (id) on delete cascade,
  following_id uuid not null references identity.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);
create index follow_by_following on connect.follow (following_id);

-- Safety foundations: block hiding + report logging (admin review UI deferred per Q-17).
create table connect.user_block (
  blocker_id uuid not null references identity.users (id) on delete cascade,
  blocked_id uuid not null references identity.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index user_block_by_blocked on connect.user_block (blocked_id);

create table connect.content_report (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references identity.users (id) on delete cascade,
  target_type text not null check (target_type in ('POST', 'COMMENT', 'USER', 'COLLABORATION', 'SUBMISSION')),
  target_id uuid not null,
  reason text not null check (reason in ('SPAM', 'HARASSMENT', 'MISINFORMATION', 'INAPPROPRIATE', 'OTHER')),
  details text check (length(details) between 1 and 500),
  status text not null default 'OPEN' check (status in ('OPEN')),
  created_at timestamptz not null default now()
);
