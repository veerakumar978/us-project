# Handoff: where the project stands

Date: 2026-12-30. Branch: `feature/step-8-identity`. For whoever (or whichever AI tool) continues the work.

## Rules that still apply

- Work only in `us project`. Do not touch the BookAmigo or Rasapoorna folders.
- Commit locally only. **Never push to a remote.**
- Never commit `.env`, `.local/`, passwords, keys or tokens. Never log them either.
- All backend, frontend and browser tests must keep passing. Test each part before the next.
- Check permissions on the backend. Switching role must never grant access by itself.
- Ask before installing system software or changing system settings.
- Non-production POC with provisional branding; do not claim production readiness.
- PostgreSQL on ports 5432/5433 is not part of this project. This project uses port 5440 only.

## State

| Part | State |
|---|---|
| Phase 1 planning (Steps 1-6) | Done: `PHASE-1-PLANNING/`, the source of truth |
| Step 7 project setup | Done and approved; backend since moved from Spring Boot to NestJS |
| Step 8 accounts, sign-in, profile, roles | Built and tested; **waiting for Nova5 review** |
| Step 9 dashboard and module navigation | Not started. Begin only after the Step 8 review. |

## Read first

- How to run and test: `PHASE-2-CORE-PLATFORM/01-STEP-7-PROJECT-SETUP/environment-setup.md`
- What was built: `PHASE-2-CORE-PLATFORM/02-STEP-8-IDENTITY-AND-PROFILE/identity-design.md`
- Roles, and how to protect a new endpoint: `roles-and-permissions.md` in the same folder
- Decisions: `PHASE-2-CORE-PLATFORM/00-PHASE-2-OVERVIEW/decision-register.md`

## Next: Step 9

1. Write a short Step 9 plan from the Phase 1 sitemap and screen specifications, and get it approved.
2. Build the dashboard, the navigation for the five modules and the workspace views.
3. In `frontend/src/modules/identity/session/guards.tsx`, `homeOf` sends people to `/profile`. Change it to the dashboard.

## Code conventions

- Backend modules import each other only through `index.ts`; a test enforces this.
- Use explicit `@Inject(Token)`; decorator metadata is not enabled. Backend imports end in `.js`.
- `FallbackModule` must stay the last import in `app.module.ts`.
- Database changes are new SQL files in `backend/migrations/`; never edit one already applied. Update
  `src/platform/database/tables.ts` with them.
- Pages get the signed-in person from `useAccount()`. All requests go through `shared/api`.
