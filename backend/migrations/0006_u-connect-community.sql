-- U Connect signature & community tables: SkillProof, Challenges, Collaboration, and Saved items.

create table connect.skill_proof (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references identity.users (id) on delete cascade,
  skill_id integer references identity.skill (id) on delete set null,
  skill_name text not null check (length(btrim(skill_name)) between 1 and 80),
  description text not null check (length(btrim(description)) between 1 and 1000),
  project_title text check (length(btrim(project_title)) between 1 and 120),
  project_url text check (project_url ~ '^https://'),
  github_url text check (github_url ~ '^https://'),
  portfolio_url text check (portfolio_url ~ '^https://'),
  demo_video_url text check (demo_video_url ~ '^https://'),
  -- Server assigns SELF_REPORTED or EVIDENCE_LINKED. REVIEWED is reserved for a real review process.
  status text not null check (status in ('SELF_REPORTED', 'EVIDENCE_LINKED', 'REVIEWED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index skill_proof_by_user on connect.skill_proof (user_id, updated_at desc);

create table connect.challenge (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null check (length(btrim(title)) between 3 and 120),
  description text not null check (length(btrim(description)) between 1 and 1200),
  category text not null check (length(btrim(category)) between 2 and 60),
  difficulty text not null check (difficulty in ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')),
  instructions text not null check (length(btrim(instructions)) between 1 and 2000),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table connect.challenge_participation (
  challenge_id uuid not null references connect.challenge (id) on delete cascade,
  user_id uuid not null references identity.users (id) on delete cascade,
  status text not null default 'IN_PROGRESS' check (status in ('IN_PROGRESS', 'COMPLETED')),
  joined_at timestamptz not null default now(),
  completed_at timestamptz,
  primary key (challenge_id, user_id)
);
create index challenge_participation_by_user on connect.challenge_participation (user_id);

create table connect.challenge_submission (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references connect.challenge (id) on delete cascade,
  user_id uuid not null references identity.users (id) on delete cascade,
  submission_url text not null check (submission_url ~ '^https://'),
  description text not null check (length(btrim(description)) between 1 and 1200),
  created_at timestamptz not null default now()
);
create index challenge_submission_by_challenge on connect.challenge_submission (challenge_id, created_at desc);

create table connect.challenge_feedback (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references connect.challenge_submission (id) on delete cascade,
  author_id uuid not null references identity.users (id) on delete cascade,
  body text not null check (length(btrim(body)) between 1 and 800),
  created_at timestamptz not null default now()
);
create index challenge_feedback_by_submission on connect.challenge_feedback (submission_id, created_at asc);

-- Collaboration (forming peer teams; distinct from formal U Freelancing contracts & proposals).
create table connect.collaboration (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references identity.users (id) on delete cascade,
  title text not null check (length(btrim(title)) between 3 and 120),
  description text not null check (length(btrim(description)) between 1 and 2000),
  category text not null check (length(btrim(category)) between 2 and 60),
  availability_note text not null check (length(btrim(availability_note)) between 1 and 120),
  status text not null default 'OPEN' check (status in ('OPEN', 'CLOSED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index collaboration_by_status on connect.collaboration (status, created_at desc);

create table connect.collaboration_skill (
  collaboration_id uuid not null references connect.collaboration (id) on delete cascade,
  skill_id integer not null references identity.skill (id),
  primary key (collaboration_id, skill_id)
);

create table connect.collaboration_interest (
  id uuid primary key default gen_random_uuid(),
  collaboration_id uuid not null references connect.collaboration (id) on delete cascade,
  user_id uuid not null references identity.users (id) on delete cascade,
  message text not null check (length(btrim(message)) between 1 and 600),
  status text not null default 'PENDING' check (
    status in ('PENDING', 'ACCEPTED', 'DECLINED', 'WITHDRAWN')
  ),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  unique (collaboration_id, user_id)
);
create index collaboration_interest_by_user on connect.collaboration_interest (user_id);

-- Unified Saved items across U Connect.
create table connect.saved_item (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references identity.users (id) on delete cascade,
  item_type text not null check (
    item_type in ('POST', 'CHALLENGE', 'COLLABORATION', 'RESOURCE', 'EXTERNAL_LINK')
  ),
  target_id uuid,
  external_url text check (external_url ~ '^https://'),
  title text not null check (length(btrim(title)) between 1 and 140),
  note text check (length(note) between 1 and 400),
  created_at timestamptz not null default now()
);
create unique index saved_item_target_unique on connect.saved_item (user_id, item_type, target_id)
  where target_id is not null;
create index saved_item_by_user on connect.saved_item (user_id, created_at desc);
