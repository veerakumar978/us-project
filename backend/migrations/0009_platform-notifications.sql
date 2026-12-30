-- Shared persistent notifications table in platform schema so all modules can reuse it.
create table platform.notification (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references identity.users (id) on delete cascade,
  module text not null default 'CAREER' check (module in ('PLATFORM', 'CONNECT', 'FREELANCING', 'LEARN', 'CAREER', 'CHAT')),
  category text not null check (length(btrim(category)) between 1 and 40),
  title text not null check (length(btrim(title)) between 1 and 140),
  body text not null check (length(btrim(body)) between 1 and 600),
  link_path text check (link_path is null or link_path ~ '^/'),
  source_type text check (source_type is null or length(btrim(source_type)) <= 50),
  source_id text check (source_id is null or length(btrim(source_id)) <= 80),
  is_read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notification_by_user_unread on platform.notification (user_id, is_read, created_at desc);
create index notification_by_user_time on platform.notification (user_id, created_at desc);
