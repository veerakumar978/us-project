-- One schema per module. Business module schemas are added when each module is built.
-- unified_app is the account used by the running application (see scripts/dev-db.mjs).
create schema identity;
create schema platform;

grant usage on schema identity, platform to unified_app;

-- Tables created later by the owner are usable, but not changeable in structure, by the application.
alter default privileges in schema identity, platform
  grant select, insert, update, delete on tables to unified_app;
alter default privileges in schema identity, platform
  grant usage, select on sequences to unified_app;
