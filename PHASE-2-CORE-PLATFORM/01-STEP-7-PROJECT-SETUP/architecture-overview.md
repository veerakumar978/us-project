# Architecture Overview

```mermaid
flowchart LR
    B["Browser"] --> F["Vite server :5173<br/>React application"]
    F -->|"forwards /api"| A["NestJS :8080<br/>/api/v1"]
    A -->|"application account"| D[("PostgreSQL :5440")]
    M["Migrations"] -->|"owner account"| D
```

The browser sees one address. Hosting will work the same way, which keeps the Step 8 session cookie simple.

## Folders

```text
backend/
├── migrations/          database changes as plain SQL
├── src/platform/        shared technical services, no business rules
│   ├── audit/ limits/ session/ security/
│   └── config/ database/ errors/ health/ http/
├── src/identity/        accounts, sign-in, profiles, roles, demo people
└── test/                tests against the real application and PostgreSQL
frontend/
├── e2e/                 journeys in a real browser
└── src/
    ├── app/             routes, layout, error pages, data settings
    ├── design-system/   tokens and shared components
    ├── modules/home/    landing and system status pages
    ├── modules/identity/ account, profile and role screens
    └── shared/api/      API client and typed calls
scripts/                 database and smoke commands
```

Step 9 adds more to `home`. Business modules are added in Phase 3. There are no empty placeholder folders. A test fails if one backend module uses another's internal files.

## How a request works

1. A screen calls a typed function such as `getHealth`. Lint rules forbid calling `fetch` anywhere else.
2. `apiRequest` adds the base address, a 10-second limit and JSON handling.
3. The backend gives the request a reference and applies security. **Everything is refused unless a rule allows it.**
4. Errors return in one format, with no internal details.

```json
{ "code": "VALIDATION_FAILED", "message": "Check the highlighted fields.",
  "fieldErrors": [{ "field": "title", "message": "Enter a title." }], "traceId": "b67bf3d6-5f71" }
```

| Failure | What the screen receives |
|---|---|
| Server not reachable | `network` error, retried once |
| No answer in 10 seconds | `timeout` error |
| Refused or invalid request | `http` error with code, fields and reference; not retried |
| Answer is not valid | `format` error |

## Health endpoint

| Item | Detail |
|---|---|
| Address | `GET /api/v1/health`, public |
| Working | 200 `{"status":"UP","database":"UP"}` |
| Database down | 503 `{"status":"DEGRADED","database":"DOWN"}` |

## Versions

Node 22, NestJS 12, PostgreSQL 17, React 19, TypeScript 6, Vite 8. Exact versions are in each `package-lock.json`. The accessibility lint plugin does not yet declare support for ESLint 10, so `package.json` contains an override; its rules were checked and work.
