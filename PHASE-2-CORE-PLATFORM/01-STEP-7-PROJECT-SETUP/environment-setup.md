# Environment and Database Setup

## Requirements

| Tool | Version | Note |
|---|---|---|
| Node.js | 22.22 or newer in version 22 | Required by `react-router`. All tests also pass on 22.17.1, but with installation warnings. |
| PostgreSQL programs | 17 or newer | Set `PG_BIN` if they are not in `C:\Program Files\PostgreSQL` or on `PATH` |
| Microsoft Edge | Current | Only for browser tests. Set `E2E_BROWSER=chrome` to use Chrome. |

Java and Docker are not needed.

## First start (from the repository folder)

```bash
npm --prefix backend ci
npm --prefix frontend ci
npm run db:start
npm run db:migrate
npm run demo:reset
npm run backend      # terminal 1
npm run frontend     # terminal 2
```

Open **http://localhost:5173**. The password of the demo accounts is `DEMO_PASSWORD` in `backend/.env`.

## Commands

| Command | Result |
|---|---|
| `npm run db:start` / `db:stop` / `db:status` | Controls the development database |
| `npm run db:migrate` | Applies new database changes to `unified_dev` |
| `npm run demo:reset` | Creates the five demo people again. Other accounts are kept. |
| `npm run db:reset` | **Deletes** both local databases and creates them empty |
| `npm run backend:check` | Format, lint, types, tests and build. The database must be running. |
| `npm run frontend:check` | The same for the frontend |
| `npm run e2e` | Journeys in a real browser. Starts its own servers on ports 8091 and 5174. |
| `npm run smoke` | Checks a running system from browser address to database |
| `npm --prefix backend audit`, `npm --prefix frontend audit` | Known problems in libraries |

Do not run `backend:check` and `e2e` at the same time. Both empty the test database.

## Settings

The first `db:start` creates `backend/.env` with random passwords, and later adds missing settings without changing existing ones. Git ignores it. Templates are `backend/.env.example` and `frontend/.env.example`. Every `VITE_` value is visible in the browser, so it must never hold a secret.

| Setting | Meaning |
|---|---|
| `APP_ENV` | `development`, `test` or `production` |
| `APP_SECRET` | Protects cookies, tokens and stored codes. Changing it signs everyone out. |
| `DEMO_MODE` | Allows demo accounts and simulated verification. The application refuses to start with this on in production. |
| `DEMO_PASSWORD` | Used only by `demo:reset` |
| `SESSION_IDLE_MINUTES`, `SESSION_MAX_HOURS` | 30 and 8 unless changed |
| `TRUST_PROXY` | Which server may report the visitor's address and HTTPS. Must be set correctly when hosted. |

A hosted environment gets its values from the host's secret store. None is deployed or approved. With `DEMO_MODE` off, registration is closed until a real verification provider exists.

## Database

| Item | Detail |
|---|---|
| Location | `.local/pgdata`, port 5440, reachable from this computer only |
| Databases | `unified_dev`, `unified_test` |
| `unified_owner` | Owns tables, runs migrations and loads demo people |
| `unified_app` | Used by the application; reads and writes data, cannot change structure |
| Migrations | `backend/migrations`. Never edit one that was shared; add another. |
| Schemas | `identity` and `platform` now; one more with each business module |

**Backup:** development data can be recreated, so it is not backed up. A hosted environment needs managed backups and a tested restore before it holds anything important.

## Common problems

| Message | Action |
|---|---|
| Database is not responding | `npm run db:start`; the backend reconnects by itself |
| Service is not available | Start the backend |
| Sign-in seems to work, but you are signed out again | Open the site through `localhost`, not another address: the cookie needs a secure connection |
| "Check these settings" | Run `npm run db:start`, which adds missing settings |
| Port already in use | Stop the other program, or for the database set `DEV_DB_PORT` before the first start |
| Tests report "failed to find the current suite" | The terminal uses `c:` instead of `C:`. Open the folder again with a capital letter. |
| Formatting check fails | `npm --prefix backend run format`, or the same for `frontend` |
