# U FREELANCING — Phase 3 | Step 11

> **Find Talent. Get Hired. Finish Work.**

U Freelancing is the dual-mode freelance marketplace module of the Nova5 Unified Social Networking Hybrid POC. It reuses the platform's single `identity.users` / `identity.user_profile` account system, role-based access control (`FREELANCER`, `CLIENT`, or both on one account), and the Glacier Teal (`#06626E`) + Harbor Navy (`#12233D`) design system.

## Implemented Capabilities

### Marketplace Models
- **U Services** (fixed-price): Freelancers publish services backed by database-managed categories (`freelance.category`) with **U Price Card** tiers (`BASIC`, `STANDARD`, `PREMIUM`), delivery durations, revisions, and deliverables.
- **U Projects** (proposal-based): Clients publish `FIXED`, `RANGE`, or `NEGOTIABLE` projects with skills, work mode, experience level, and draft/open lifecycle.

### Differentiators
- **U Proposals**: Duplicate-active-proposal guard (`409 DUPLICATE_PROPOSAL`). Atomic client acceptance creates a `freelance.engagement` record and auto-rejects competing proposals.
- **U Quick Hire**: Direct hiring requests from profiles or services. No engagement exists until the freelancer accepts and confirms terms.
- **U Available**: Freelancers control `AVAILABLE` / `BUSY` / `UNAVAILABLE` status, starting rates, and hourly rates; clients filter by availability.
- **U Price Card**: Clear tier comparison grid with selected-package context carried into Quick Hire.
- **U Proof**: Portfolio gallery with safe `https://` URL validation (rejects `javascript:` and non-HTTPS schemes).
- **U Quote**: Request → Send Terms → Request Changes / Reject / Accept flow. Accepted quotations lock against direct edits (`409 QUOTE_LOCKED`) and open an engagement.
- **U Progress**: Shared stage tracker (`IN_PROGRESS` → `SUBMITTED` → `REVISION_REQUESTED` → `APPROVED` → `COMPLETED`) with deliverable submission and client review history.
- **U Rehire**: Rehire action on completed engagements opens a fresh Quick Hire modal with no automatic carryover of old contract terms.
- **Ratings & Reviews**: Unlocked strictly once work is `APPROVED` or `COMPLETED`, restricted to engagement participants, duplicate-blocked.
- **Saved & Reports**: Bookmark freelancers, services, and projects; flag inappropriate listings via `POST /api/v1/freelance/reports`.

### Architecture & Integration Ports
- **Database Schema (`freelance`)**:
  - `backend/migrations/0007_u-freelancing.sql`: `category`, `freelancer_profile`, `service`, `service_package`, `project`, `project_skill`, `proposal`, `hiring_request`, `saved_item`.
  - `backend/migrations/0008_u-freelancing-differentiators.sql`: `portfolio_item`, `quotation`, `engagement`, `deliverable`, `review`, `verification_badge`, `report`.
- **Backend Module**: `backend/src/freelance/` (`FreelanceController`, `FreelanceMarketplaceService`, `FreelanceWorkService`, `ports.ts`, `validation.ts`, `index.ts`).
- **Frontend Module**: `frontend/src/modules/freelancing/` (`FreelanceShell`, reusable cards & modals, 16 routes wired in `frontend/src/app/routes.tsx`).
- **Payment Port (`PaymentPort`)**: Returns `{ provider: 'NONE', simulated: true, status: 'SIMULATED_NOT_PAID' }`. Clearly badged in Violet (`#5B21B6`).
- **Chat Port (`ChatPort`)**: Returns `{ available: false, simulated: true, to: '/chat', label: 'Preview U Chat (arrives in Step 14)' }`.

## API Endpoints (`/api/v1/freelance/*`)

All endpoints enforce `@RequirePermission(...)` server-side:
- Public browsing for signed-in users (`FREELANCE_BROWSE`): `GET categories`, `dashboard`, `freelancers`, `freelancers/:id`, `profile/me`, `services`, `services/:id`, `projects`, `projects/:id`, `hiring-requests/me`, `quotations/me`, `engagements`, `engagements/:id`, `saved`, plus `POST saved/toggle`, `POST reports`, and participant-guarded `PATCH proposals/:id/status`, `PATCH hiring-requests/:id/status`, `PATCH quotations/:id`, `PATCH engagements/:id/stage`, `POST engagements/:id/deliverables`, `PATCH deliverables/:id`, `POST engagements/:id/reviews`.
- Freelancer (`FREELANCE_SERVICE_WRITE` / `FREELANCE_PROPOSAL_WRITE`): `PUT profile/me`, `POST services`, `PATCH services/:id/status`, `DELETE services/:id`, `POST portfolio`, `DELETE portfolio/:id`, `POST projects/:id/proposals`, `GET proposals/me`.
- Client (`FREELANCE_PROJECT_WRITE` / `FREELANCE_HIRE`): `POST projects`, `PATCH projects/:id/status`, `GET projects/:id/proposals`, `POST hiring-requests`, `POST quotations`.

## Demo Seed & Testing Guide

Run the idempotent demo seed inside `backend/`:
```powershell
npm run freelance:seed
```
Demo accounts (using `DEMO_PASSWORD` from `backend/.env`):
- `maya.torres@example.com` — Freelancer (services, U Proof, U Available)
- `daniel.brooks@example.com` — Client (posted projects, hiring & quote requests)
- `sam.okafor@example.com` — Dual-mode (Freelancer + Client on one account)

Key routes to verify in browser (`http://localhost:5173`):
1. `/freelancing` — Marketplace home, search, categories, services, freelancers, open projects
2. `/freelancing/services` & `/freelancing/services/:id` — U Price Card comparison & Quick Hire / U Quote
3. `/freelancing/freelancers` & `/freelancing/freelancers/:id` — U Available filtering, U Proof portfolio
4. `/freelancing/projects` & `/freelancing/projects/:id` — Submit proposal (Freelancer) / Accept proposal (Client)
5. `/freelancing/dashboard` — Live user-scoped totals (no fabricated stats)
6. `/freelancing/my-services` — Edit U Available, publish services, add U Proof
7. `/freelancing/requests` — Respond to Quick Hire requests and U Quotes
8. `/freelancing/engagements` & `/freelancing/engagements/:id` — U Progress tracker, deliverables, simulated payment status, reviews, U Rehire

## Known Limitations (Honest POC Boundaries)
- **No real payments, wallet, or escrow**: Agreed amounts are displayed with a permanent `Simulated — no money is moved` badge.
- **No binary file uploads**: Cover gradients and safe `https://` external URLs are used for deliverables and U Proof.
- **No live U Chat yet**: Contextual links point to the `/chat` Step 14 preview.
- **No admin review dashboard yet**: `verification_badge` and `report` tables exist; admin review UI awaits `Q-17`.
- **Password reset deferred**: Tracked under `P2-19`.
- **Zero AI features**: Matching and discovery use explicit SQL filters only.
