-- One schema per module. Business module schemas are added when each module is built.
create schema identity;
create schema platform;

grant usage on schema identity, platform to ${appUser};

-- Tables created later by the owner are usable, but not changeable in structure, by the application.
alter default privileges in schema identity, platform
    grant select, insert, update, delete on tables to ${appUser};
alter default privileges in schema identity, platform
    grant usage, select on sequences to ${appUser};
