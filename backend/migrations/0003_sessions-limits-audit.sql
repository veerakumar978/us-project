-- Layout expected by connect-pg-simple. The browser holds only the signed random sid.
create table platform.session (
  sid varchar primary key,
  sess json not null,
  expire timestamp(6) not null
);
create index session_by_expiry on platform.session (expire);

-- Recent attempts. key_hash is a keyed hash, so no email or network address is stored.
create table platform.rate_limit_attempt (
  id bigint generated always as identity primary key,
  key_hash text not null,
  occurred_at timestamptz not null default now()
);
create index rate_limit_attempt_by_key on platform.rate_limit_attempt (key_hash, occurred_at);
create index rate_limit_attempt_by_time on platform.rate_limit_attempt (occurred_at);

-- Who did what. Contains no passwords, codes, tokens, emails or profile content.
create table platform.audit_event (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  actor_id uuid references identity.users (id) on delete set null,
  action text not null check (action ~ '^[A-Z_]+$'),
  detail text check (length(detail) <= 100),
  trace_id text
);
create index audit_event_by_actor on platform.audit_event (actor_id, occurred_at);

-- The application may add events, but not change or remove them.
revoke update, delete on platform.audit_event from unified_app;
