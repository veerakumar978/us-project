# Handoff: where the project stands

Date: 2026-12-30. Branch: `feature/step-8-identity`. For whoever (or whichever AI tool) continues the work.

## Rules that still apply

- Work only in `us project`. Do not touch the BookAmigo or Rasapoorna folders.
- Commit locally only. **Never push to a remote.**
- Never commit `.env`, `.local/`, passwords, keys or tokens. Never log them either.
- Keep Step 7 working: all 20 tests (10 backend, 10 frontend) must keep passing.
- Build in order and test each part before the next. Do not start module features early.
- Check permissions on the backend. Switching role must never grant access by itself.
- Ask before installing system software or changing system settings.
- Non-production POC with provisional branding; do not claim production readiness.
- PostgreSQL on ports 5432/5433 is not part of this project. This project uses port 5440 only.

## Done

| Part | State |
|---|---|
| Phase 1 planning (Steps 1-6) | Done: `PHASE-1-PLANNING/`, 50 documents, the source of truth |
| Step 7 project setup | Done and approved, originally with a Spring Boot backend |
| Step 8 plan | Approved: `PHASE-2-CORE-PLATFORM/02-STEP-8-IDENTITY-AND-PROFILE/step-8-plan.md` |
| Backend move to NestJS | Code done; backend and frontend checks and the live check (5/5) pass. Clean-up below remains |
| Step 8 features | **Not started**: no registration, login, profile or roles yet |
| Step 9 dashboard | Not started; needs review of Step 8 first |

The move to NestJS follows the rule agreed for Step 8: keep Spring Boot only if a Java owner and a
reviewer are named. None was named before "start step 8", so that was read as confirmation.

## Run it

```
npm ci --prefix backend
npm ci --prefix frontend
npm run db:start
npm run db:migrate
npm run backend          (terminal 1, port 8080)
npm run frontend         (terminal 2, port 5173)
npm run backend:check    (format, lint, types, tests, build; needs the database running)
npm run frontend:check
npm run smoke            (needs both servers running)
```

`npm run db:reset` **deletes** and recreates the local `unified_dev` and `unified_test` databases.

## Next, in this order

1. Finish the backend move:
   - Remove the old Java files in their own commit: `backend/pom.xml`, `backend/mvnw*`, `backend/.mvn/`,
     `backend/src/main/`, `backend/src/test/`, `scripts/backend.mjs`,
     `scripts/java-home.mjs`, `scripts/audit-backend.mjs`. Keep `backend/test/` (new tests).
   - Then drop the `src/main` line from `backend/.prettierignore`.
   - Update `README.md` and `PHASE-2-CORE-PLATFORM/`, which still describe Spring Boot
     (decision P2-01, environment setup, architecture, commands).
2. **8A** registration and verification; test before login.
3. **8B** sign-in, sign-out, sessions, rate limits, audit events.
4. **8C** profile, skills, interests.
5. **8D** roles, permissions, workspace.
6. **8E** screens.
7. **8F** full browser journey tests, documentation, results against the acceptance criteria.
8. Stop for review before Step 9.

## Step 8 design decisions

These add detail to the plan. They are designs, not existing code.

- **Sessions:** `express-session` with `connect-pg-simple`, table `platform.session`; cookie with `__Host-`
  prefix, HttpOnly, Secure, SameSite=Lax; 30 minutes idle, 8 hours maximum; new ID on verification and
  login; logout destroys the server session. Secure cookies in development need the Vite proxy to send
  `X-Forwarded-Proto: https`, and `http://localhost:5173` as the address.
- **CSRF:** `csrf-csrf`, already in place; tie it to the session ID when signed in. A public
  `GET /auth/session` returns the token and the current user or null.
- **Passwords:** Argon2id (`@node-rs/argon2`; memory 19456, time 2, parallelism 1), 12-128 characters,
  common-password list, dummy check for unknown emails.
- **Login limits:** stored in the database under hashed keys; failures per 15 minutes: 5 per email+IP,
  20 per email, 50 per IP.
- **Verification:** simulated and labelled as such; 6 digits, stored hashed, 15 minutes, 5 attempts.
- **Demo mode:** the app must refuse to start with `APP_ENV=production` and demo mode on. Demo accounts
  come from a seed command, never a migration. No admin account.
- **Roles:** assigned roles, active role (a display preference only) and permissions are separate.
  Freelancer, Client and Learner are self-service; Recruiter is seeded; Admin is defined, not assigned.
- **Audit:** `platform.audit_event`, insert and select only for the application account.
- **Future only:** password reset, phone verification, profile photos, account deletion, admin screens.

## Backend conventions

- `backend/src/platform/` is the shared base. Other modules import it only through
  `src/platform/index.ts`; a test enforces this.
- Use explicit `@Inject(Token)`; decorator metadata is not enabled. Imports end in `.js`.
- Every endpoint needs sign-in unless marked `@Public()`. `ACTOR_RESOLVER` in `app.module.ts` returns null
  until sign-in is built in 8B.
- `FallbackModule` must stay the last import in `app.module.ts`.
- Database changes are new SQL files in `backend/migrations/`; never edit one already applied.
