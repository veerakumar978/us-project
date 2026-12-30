-- Commercial access plans (simulated checkout for POC).
-- Accounts with no row default to UNIVERSAL (all 5 modules unlocked) for backwards compatibility.
create table identity.user_plan (
  user_id uuid primary key references identity.users (id) on delete cascade,
  plan_type text not null check (plan_type in ('UNIVERSAL', 'INDIVIDUAL')),
  allowed_modules text[] not null check (cardinality(allowed_modules) >= 1),
  price_cents integer not null check (price_cents >= 0),
  is_simulated boolean not null default true,
  created_at timestamptz not null default now()
);

grant select, insert, update, delete on identity.user_plan to unified_app;
