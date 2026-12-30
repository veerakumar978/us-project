# Clickable Prototype Plan

The prototype must convince stakeholders that five modules form one product. It does not need every page.

## Minimum screen set

These 21 screens cover all five modules and the required cross-module journeys. Panels, tabs and states of the same page are not counted separately.

| Order | Screens | Pages | Journeys |
|---|---|---|---|
| 1 | Landing, Registration, Demo Verification, Onboarding | PG-PUB-01, PG-AUTH-01, 03, 06 | JA |
| 2 | Dashboard, User Profile | PG-COM-01, PG-CON-03 | JA, X4 |
| 3 | Feed, Create Post, Connections with Requests tab | PG-CON-01, 07, 04 (with 05) | JB |
| 4 | Learn Browse, Resource Details | PG-LRN-01 (with 02), 03 | JD, X1 |
| 5 | Job Search, Job Details with Apply, My Applications | PG-JOB-01, 02, 04 | JE1, X3 |
| 6 | Marketplace, Project Details with Proposal, My Projects, Create Project, Proposal Details, Engagement with Simulated Payment | PG-FRE-02, 03, 06, 04, 09, 11 (with 12) | JC1, JC2, X2 |
| 7 | Conversation with List | PG-CHT-02 (with 01) | JF, X2, X3, X6 |

**Second set:** Login, My Profile, Edit Profile, Discover People, Post Details, Received Proposals, Submitted Proposals, Saved Resources, Saved Jobs. These are required in the working POC but reuse layouts from the first set.

**Third set, if approved:** recruiter screens, Create Resource, Saved Items, Notifications.

## Clickable paths

| Path | Click sequence | Shows |
|---|---|---|
| CP-1 | Landing → Register → Verify → Onboard → Dashboard | One account |
| CP-2 | Learn → Resource → Share → Create Post → Feed | Learn to Connect |
| CP-3 | Jobs → Filter → Job → Apply → My Applications | Job application |
| CP-4 | Job → Message recruiter → Conversation | Job to Chat |
| CP-5 | Switch to Client → My Projects → Create → Proposal → Engagement | Role switch and marketplace |
| CP-6 | Marketplace → Project → Proposal → Message client → Conversation | Project to Chat |
| CP-7 | Feed → Profile → Connect → Connections | Networking |

## Fidelity

| Aspect | Requirement |
|---|---|
| Sizes | All 21 at 1280 px. Mobile (375 px) for Dashboard, Feed, Job Search, Job Details, Project Details and Conversation |
| States | One empty, loading and error example for list, form and chat layouts |
| Content | Fictional personas from [user-roles.md](../02-USER-ROLES-PERMISSIONS/user-roles.md); no placeholder Latin text |
| Labels | Non-production notice on every screen; Simulated label on payment and verification |
| Components | Built from the shared library, so changes apply everywhere |

## Order of work

1. Tokens and core components.
2. App shell and the five shared layouts.
3. Low-fidelity check of the 21 screens with Nova5 and the client.
4. High-fidelity screens in the order above.
5. Links, usability sessions, corrections and approval.

Screens that depend on open questions are named in [phase-2-readiness.md](../07-PHASE-2-HANDOVER/phase-2-readiness.md).
