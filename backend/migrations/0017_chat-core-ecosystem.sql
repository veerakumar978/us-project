-- U CHAT Complete Schema (isolated `chat` schema, zero AI/ML, reuses identity.users).
create schema chat;

grant usage on schema chat to unified_app;
alter default privileges in schema chat
  grant select, insert, update, delete on tables to unified_app;
alter default privileges in schema chat
  grant usage, select on sequences to unified_app;

-- --- Presence, Privacy, Notification Settings & Blocks ---
create table chat.user_presence (
  user_id uuid primary key references identity.users (id) on delete cascade,
  status text not null default 'OFFLINE' check (status in ('ONLINE', 'AWAY', 'OFFLINE')),
  last_seen_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table chat.user_privacy_setting (
  user_id uuid primary key references identity.users (id) on delete cascade,
  show_online boolean not null default true,
  show_last_seen boolean not null default true,
  send_read_receipts boolean not null default true,
  send_typing_indicators boolean not null default true,
  allow_message_requests boolean not null default true,
  allow_group_invites boolean not null default true,
  updated_at timestamptz not null default now()
);

create table chat.user_notification_setting (
  user_id uuid primary key references identity.users (id) on delete cascade,
  direct_messages boolean not null default true,
  mentions boolean not null default true,
  group_invites boolean not null default true,
  workroom_updates boolean not null default true,
  channel_posts boolean not null default false,
  action_requests boolean not null default true,
  meeting_reminders boolean not null default true,
  updated_at timestamptz not null default now()
);

create table chat.user_block (
  blocker_id uuid not null references identity.users (id) on delete cascade,
  blocked_id uuid not null references identity.users (id) on delete cascade,
  reason text check (reason is null or length(reason) <= 400),
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index chat_block_by_blocked on chat.user_block (blocked_id);

-- --- Conversations (Personal, Groups, Workrooms, Channels) + Context Attachment ---
create table chat.conversation (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('DIRECT', 'GROUP', 'WORKROOM', 'CHANNEL')),
  workroom_type text check (
    workroom_type is null or workroom_type in ('PROJECT', 'FREELANCE', 'LEARNING', 'HIRING', 'ORGANISATION', 'PROFESSIONAL')
  ),
  channel_visibility text check (
    channel_visibility is null or channel_visibility in ('PUBLIC', 'PRIVATE', 'INVITE_ONLY')
  ),
  title text check (title is null or length(btrim(title)) between 2 and 140),
  description text check (description is null or length(description) <= 1500),
  priority_category text not null default 'PERSONAL' check (
    priority_category in ('PERSONAL', 'PROFESSIONAL', 'WORKROOM', 'CHANNEL')
  ),
  -- Reusable Context-Aware Communication reference (verified via adapters)
  context_module text check (
    context_module is null or context_module in ('U_LEARN', 'U_CAREER', 'U_FREELANCING', 'U_CONNECT', 'ORGANISATION')
  ),
  context_type text check (context_type is null or length(btrim(context_type)) <= 60),
  context_id text check (context_id is null or length(btrim(context_id)) <= 120),
  context_title text check (context_title is null or length(btrim(context_title)) <= 200),
  context_status text check (context_status is null or length(btrim(context_status)) <= 60),
  context_url text check (context_url is null or context_url ~* '^(/|https?://)'),
  is_archived boolean not null default false,
  is_demo boolean not null default false,
  created_by uuid references identity.users (id) on delete set null,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index chat_conv_by_kind on chat.conversation (kind, is_archived, last_message_at desc);
create index chat_conv_by_context on chat.conversation (context_module, context_type, context_id) where context_id is not null;

create table chat.conversation_member (
  conversation_id uuid not null references chat.conversation (id) on delete cascade,
  user_id uuid not null references identity.users (id) on delete cascade,
  member_role text not null default 'MEMBER' check (member_role in ('OWNER', 'ADMIN', 'MODERATOR', 'MEMBER')),
  request_status text not null default 'ACCEPTED' check (request_status in ('PENDING', 'ACCEPTED', 'DECLINED')),
  can_post boolean not null default true,
  is_muted boolean not null default false,
  is_archived boolean not null default false,
  is_pinned boolean not null default false,
  is_starred boolean not null default false,
  is_important boolean not null default false,
  last_read_message_id uuid,
  last_read_at timestamptz,
  joined_at timestamptz not null default now(),
  removed_at timestamptz,
  primary key (conversation_id, user_id)
);
create index chat_member_by_user on chat.conversation_member (user_id, request_status, is_archived) where removed_at is null;

-- --- Messages, Idempotency, Reactions, Pins & Saved ---
create table chat.message (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references chat.conversation (id) on delete cascade,
  sender_id uuid references identity.users (id) on delete set null,
  client_id text not null check (length(btrim(client_id)) between 4 and 100),
  message_type text not null default 'TEXT' check (
    message_type in ('TEXT', 'FILE', 'ACTION', 'ANNOUNCEMENT', 'POLL', 'SYSTEM')
  ),
  body text not null check (length(body) <= 8000),
  reply_to_id uuid references chat.message (id) on delete set null,
  forwarded_from_id uuid references chat.message (id) on delete set null,
  forwarded_label text check (forwarded_label is null or length(forwarded_label) <= 160),
  mentioned_user_ids uuid[] not null default '{}',
  edited_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  unique (conversation_id, client_id)
);
create index chat_msg_by_conv on chat.message (conversation_id, created_at desc);
create index chat_msg_search on chat.message using gin (to_tsvector('english', body)) where deleted_at is null;

create table chat.message_reaction (
  message_id uuid not null references chat.message (id) on delete cascade,
  user_id uuid not null references identity.users (id) on delete cascade,
  emoji text not null check (length(btrim(emoji)) between 1 and 16),
  created_at timestamptz not null default now(),
  primary key (message_id, user_id, emoji)
);

create table chat.message_pin (
  conversation_id uuid not null references chat.conversation (id) on delete cascade,
  message_id uuid not null references chat.message (id) on delete cascade,
  pinned_by uuid references identity.users (id) on delete set null,
  pinned_at timestamptz not null default now(),
  primary key (conversation_id, message_id)
);

create table chat.saved_message (
  user_id uuid not null references identity.users (id) on delete cascade,
  message_id uuid not null references chat.message (id) on delete cascade,
  note text check (note is null or length(note) <= 300),
  saved_at timestamptz not null default now(),
  primary key (user_id, message_id)
);
create index chat_saved_by_user on chat.saved_message (user_id, saved_at desc);

-- --- File Vault / Secure Attachments (membership checked on EVERY download) ---
create table chat.attachment (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references chat.conversation (id) on delete cascade,
  message_id uuid references chat.message (id) on delete set null,
  uploader_id uuid references identity.users (id) on delete set null,
  original_name text not null check (length(btrim(original_name)) between 1 and 200),
  storage_name text not null unique,
  mime_type text not null,
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 5242880),
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);
create index chat_attach_by_conv on chat.attachment (conversation_id, created_at desc) where deleted_at is null;

-- --- Workroom Tasks & Append-only Activity ---
create table chat.workroom_task (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references chat.conversation (id) on delete cascade,
  title text not null check (length(btrim(title)) between 2 and 180),
  description text check (description is null or length(description) <= 1500),
  assignee_id uuid references identity.users (id) on delete set null,
  created_by uuid references identity.users (id) on delete set null,
  status text not null default 'OPEN' check (status in ('OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index chat_task_by_conv on chat.workroom_task (conversation_id, status);

create table chat.workroom_activity (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references chat.conversation (id) on delete cascade,
  actor_id uuid references identity.users (id) on delete set null,
  event_type text not null,
  summary text not null check (length(summary) <= 400),
  created_at timestamptz not null default now()
);
revoke update, delete on chat.workroom_activity from unified_app;

-- --- Channel Polls ---
create table chat.channel_poll (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references chat.conversation (id) on delete cascade,
  message_id uuid references chat.message (id) on delete set null,
  created_by uuid references identity.users (id) on delete set null,
  question text not null check (length(btrim(question)) between 4 and 300),
  options text[] not null check (array_length(options, 1) between 2 and 8),
  is_closed boolean not null default false,
  created_at timestamptz not null default now()
);

create table chat.channel_poll_vote (
  poll_id uuid not null references chat.channel_poll (id) on delete cascade,
  user_id uuid not null references identity.users (id) on delete cascade,
  option_index smallint not null check (option_index >= 0),
  voted_at timestamptz not null default now(),
  primary key (poll_id, user_id)
);

-- --- Structured Action Messages ---
create table chat.action_message (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references chat.conversation (id) on delete cascade,
  message_id uuid references chat.message (id) on delete cascade,
  creator_id uuid references identity.users (id) on delete set null,
  action_type text not null check (
    action_type in ('TASK', 'MEETING_INVITE', 'APPOINTMENT', 'APPROVAL', 'POLL', 'DEADLINE', 'EVENT', 'DOC_REVIEW', 'MILESTONE')
  ),
  title text not null check (length(btrim(title)) between 3 and 180),
  details text check (details is null or length(details) <= 2000),
  due_at timestamptz,
  status text not null default 'PENDING' check (
    status in ('PENDING', 'ACCEPTED', 'REJECTED', 'COMPLETED', 'CANCELLED', 'EXPIRED')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index chat_action_by_conv on chat.action_message (conversation_id, status);

create table chat.action_response (
  action_id uuid not null references chat.action_message (id) on delete cascade,
  user_id uuid not null references identity.users (id) on delete cascade,
  response text not null check (response in ('ACCEPTED', 'REJECTED', 'COMPLETED')),
  note text check (note is null or length(note) <= 500),
  responded_at timestamptz not null default now(),
  primary key (action_id, user_id)
);

-- --- Meetings & Call Signaling Sessions ---
create table chat.meeting (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid references chat.conversation (id) on delete set null,
  host_id uuid not null references identity.users (id) on delete restrict,
  title text not null check (length(btrim(title)) between 3 and 180),
  description text check (description is null or length(description) <= 2000),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  timezone text not null default 'UTC',
  meeting_url text check (meeting_url is null or meeting_url ~* '^https?://'),
  status text not null default 'SCHEDULED' check (status in ('SCHEDULED', 'LIVE', 'COMPLETED', 'CANCELLED')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index chat_meeting_by_start on chat.meeting (status, starts_at);

create table chat.meeting_participant (
  meeting_id uuid not null references chat.meeting (id) on delete cascade,
  user_id uuid not null references identity.users (id) on delete cascade,
  rsvp_status text not null default 'INVITED' check (rsvp_status in ('INVITED', 'ACCEPTED', 'DECLINED')),
  responded_at timestamptz,
  primary key (meeting_id, user_id)
);

create table chat.call_session (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references chat.conversation (id) on delete cascade,
  initiator_id uuid not null references identity.users (id) on delete cascade,
  call_type text not null default 'AUDIO' check (call_type in ('AUDIO', 'VIDEO')),
  status text not null default 'RINGING' check (status in ('RINGING', 'ACTIVE', 'ENDED', 'DECLINED', 'MISSED')),
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

create table chat.call_participant (
  call_id uuid not null references chat.call_session (id) on delete cascade,
  user_id uuid not null references identity.users (id) on delete cascade,
  state text not null default 'INVITED' check (state in ('INVITED', 'JOINED', 'DECLINED', 'LEFT')),
  updated_at timestamptz not null default now(),
  primary key (call_id, user_id)
);

-- --- Moderation & Append-only Audit Decisions ---
create table chat.report (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references identity.users (id) on delete set null,
  target_type text not null check (target_type in ('MESSAGE', 'USER', 'GROUP', 'CHANNEL', 'WORKROOM')),
  target_id uuid not null,
  reason text not null check (length(btrim(reason)) between 5 and 1000),
  -- Policy-compliant optional excerpt provided by the reporter (moderators never browse all private chats)
  reported_excerpt text check (reported_excerpt is null or length(reported_excerpt) <= 1000),
  status text not null default 'OPEN' check (status in ('OPEN', 'IN_REVIEW', 'ACTION_TAKEN', 'DISMISSED')),
  assigned_moderator_id uuid references identity.users (id) on delete set null,
  resolution_notes text check (resolution_notes is null or length(resolution_notes) <= 1000),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index chat_report_by_status on chat.report (status, created_at desc);

create table chat.moderation_action (
  id bigint generated always as identity primary key,
  report_id uuid references chat.report (id) on delete set null,
  moderator_id uuid references identity.users (id) on delete set null,
  action text not null check (action in ('DISMISSED', 'MESSAGE_HIDDEN', 'MEMBER_RESTRICTED', 'CONVERSATION_ARCHIVED', 'WARNING_ISSUED')),
  notes text not null check (length(btrim(notes)) between 3 and 1000),
  created_at timestamptz not null default now()
);
revoke update, delete on chat.moderation_action from unified_app;
