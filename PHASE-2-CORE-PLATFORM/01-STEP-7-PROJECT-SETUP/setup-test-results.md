# Step 7 Test Results

> This records the original test with the Spring Boot backend. The backend was then rebuilt in NestJS, and the same 20 tests and the smoke test passed before Step 8 began. Current evidence: [Step 8 test results](../02-STEP-8-IDENTITY-AND-PROFILE/step-8-test-results.md).

**Date:** December 30, 2026. **Computer:** Windows 11, Node 22.17.1, Temurin JDK 21.0.10, PostgreSQL 17.5.
**Result:** all 11 acceptance criteria pass. Tested by the development side only; no independent review yet.

| No. | Criterion | Result | Evidence |
|---|---|---|---|
| 1 | Frontend starts | Pass | Page opened in Microsoft Edge |
| 2 | Backend starts | Pass | Started with the `dev` profile in about 4 seconds |
| 3 | Database connection | Pass | Migration V1 applied; tests use real PostgreSQL |
| 4 | Frontend communicates with backend | Pass | Smoke test through the frontend address |
| 5 | Health check responds | Pass | 200 when working, 503 when the database is down |
| 6 | Environment variables | Pass | `.env.example` files; local file generated |
| 7 | Git configured | Pass | Branch `feature/step-7-setup`; nothing pushed |
| 8 | Structure documented | Pass | [architecture-overview.md](architecture-overview.md) |
| 9 | Builds complete | Pass | Backend package and frontend production build |
| 10 | Automated checks | Pass | 10 backend and 10 frontend tests; format, lint, types |
| 11 | No secrets in source control | Pass | Generated passwords searched for in the commit: none found |

## Failure tests on the running system

| Test | Result |
|---|---|
| Database stopped | Page says the database is not responding; API still answers |
| Database started again | Backend reconnected without a restart |
| Backend stopped | Page explains the service is not available |
| Request without sign-in | 401 in the standard format |
| Change without an anti-forgery token | Refused |
| Application account tries to create a table | Refused by PostgreSQL |

## Browser and dependency checks

| Check | Result |
|---|---|
| Width 1280 and 320 px | No sideways scrolling |
| Automated accessibility scan (axe) | No violations on this page; this is not proof of WCAG conformance |
| Frontend packages | 0 known vulnerabilities |
| Backend libraries | 73 checked, 0 known vulnerabilities |

## Problems found and corrected

1. The `dev` profile was ignored when set in `backend/.env`. The run command now sets it.
2. ESLint 9 was out of support; moved to version 10.
3. One version of `jsdom` had known vulnerabilities; replaced.
4. The demonstration notice was outside the page landmarks; moved into the header.

## Known limits

- Tested on one computer and in one browser. Safari and Firefox checks follow with the real screens in Step 8.
- No sign-in exists yet, so only the health address is open.
- Automated checks on GitHub are not configured, because nothing has been pushed.
- The team's Java capability still needs confirmation (P2-01).
