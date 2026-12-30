# Environment and Database Setup

## Requirements

| Tool | Version | Note |
|---|---|---|
| Node.js | 22.13 or newer | Runs the frontend and scripts |
| JDK | 21 or newer | Found through `JAVA_HOME`, usual folders, or the Java extension of VS Code or Antigravity |
| PostgreSQL programs | 17 or newer | Set `PG_BIN` if they are not in `C:\Program Files\PostgreSQL` or on `PATH` |

Maven is downloaded by the project. Docker is not needed.

On the first development computer nothing was installed: the editor's Java extension already contained JDK 21. An extension update may change that copy, so **a normal JDK installation is recommended for each developer**.

## Commands (from the repository folder)

| Command | Result |
|---|---|
| `npm --prefix frontend ci` | Installs frontend packages |
| `npm run db:start` / `db:stop` / `db:status` | Controls the development database |
| `npm run backend` | Runs the API with the `dev` profile |
| `npm run frontend` | Runs the web application at http://127.0.0.1:5173 |
| `npm run backend:test` | Checks format, runs tests, builds the package |
| `npm run frontend:check` | Checks format, lint, tests, types and build |
| `npm run smoke` | Checks the running system from browser address to database |
| `npm run backend:audit` | Looks up backend libraries in the public OSV database |
| `npm --prefix frontend audit` | Same for frontend packages |

## Settings

The first `db:start` creates `backend/.env` with random passwords. Git ignores it. Templates are `backend/.env.example` and `frontend/.env.example`. Every `VITE_` value is visible in the browser, so it must never hold a secret.

| Environment | How it is configured |
|---|---|
| Development | `application-dev.yml` and `backend/.env` |
| Test | `application-test.yml`; uses the `unified_test` database |
| Hosted | `application-prod.yml` is a template. Values come from the host's secret store. Not deployed or approved. |

## Database

| Item | Detail |
|---|---|
| Location | `.local/pgdata`, port 5440, reachable from this computer only |
| Databases | `unified_dev`, `unified_test` |
| `unified_owner` | Owns tables and runs migrations |
| `unified_app` | Used by the application; reads and writes data, cannot change structure |
| Migrations | `backend/src/main/resources/db/migration`, run at start. Never edit one that was shared; add another. |
| Schemas | `identity` and `platform` now; one more with each business module |
| Demo data | Arrives in Step 8, separate from migrations, synthetic only |

**Backup:** development data can be recreated, so it is not backed up. A hosted environment needs managed backups and a tested restore before it holds anything important.

**Start again from empty:** run `npm run db:stop`, delete `.local/pgdata`, then run `npm run db:start`. This permanently deletes local data.

## Common problems

| Message | Action |
|---|---|
| Database is not responding | `npm run db:start`; the backend reconnects by itself |
| Service is not available | Start the backend |
| Port already in use | Stop the other program, or for the database set `DEV_DB_PORT` before the first start |
| No JDK found | Install JDK 21 or newer and set `JAVA_HOME` |
| Spotless check fails | `npm run backend:format` |
