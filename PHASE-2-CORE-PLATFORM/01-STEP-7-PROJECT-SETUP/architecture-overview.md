# Architecture Overview

```mermaid
flowchart LR
    B["Browser"] --> F["Vite server :5173<br/>React application"]
    F -->|"forwards /api"| A["Spring Boot :8080<br/>/api/v1"]
    A -->|"application account"| D[("PostgreSQL :5440")]
    M["Flyway migrations"] -->|"owner account"| D
```

The browser sees one address. Hosting will work the same way, which keeps the Step 8 session cookie simple.

## Folders

```text
backend/src/main/java/com/nova5/unified/
└── platform/            shared technical services
    ├── health/          health endpoint
    ├── security/        access rules, 401 and 403 answers
    └── web/             error format, error handler, request reference
frontend/src/
├── app/                 routes, layout, error pages, data settings
├── design-system/       tokens, base styles, Button, Message
├── modules/home/        system status page
└── shared/api/          API client and typed calls
scripts/                 database, backend, audit and smoke commands
```

Step 8 adds `identity` and Step 9 adds more to `home`. Business modules are added in Phase 3. There are no empty placeholder folders. A test fails if one backend module uses another's internal classes.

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

Spring Boot 4.2.1, Spring Modulith 2.2, Java 21, PostgreSQL 17, React 19, TypeScript 6, Vite 8. Exact frontend versions are in `package-lock.json`. The accessibility lint plugin does not yet declare support for ESLint 10, so `package.json` contains an override; its rules were checked and work.
