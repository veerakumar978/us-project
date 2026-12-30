# Unified Social Networking Platform — Phase 1 Hybrid POC

> **Prepared by:** Nova5 Technologies  
> **Submission Date:** 30 December 2026  
> **Current Stage:** Idea Validation / Research Stage · Phase 1 – POC  
> **Reference Inputs:** U DOT Support (reference), Dice.com (job-discovery reference), LinkedIn & Facebook (interaction patterns)  
> **Status:** Non-production planning baseline and documentation repository (not security-certified)

---

## Overview

The **Unified Social Networking Platform** brings five connected experiences into one modular ecosystem under a **single user identity and profile**:

1. **U Connect** — Professional and social networking feed, profiles, connections, posts, and learning-link sharing.
2. **U Freelancing** — Project marketplace for posting projects, submitting proposals, tracking milestones, and viewing simulated payment status.
3. **U Learn** — Learning resource discovery, categories, saved content, creator publishing, and external video links.
4. **Unified Job Dashboard** — Consolidated job search/filtering, saving, basic applications, and employer/recruiter workflows.
5. **U Chat** — Basic one-to-one messaging and conversation history across connected users, recruiters, clients, and learners.

The goal of Phase 1 is to deliver a **Hybrid Proof of Concept (POC)** combining clickable UI/UX prototypes, working web application screens, selected live backend APIs, and simulated third-party integrations before approving full MVP development.

---

## Repository Structure

```text
us-project/
├── README.md                                        # Project overview, navigation & collaboration guide
├── .gitignore                                       # Standard ignores for future frontend/backend code
└── docs/
    ├── 01-product-overview-and-modules.md           # Executive summary, POC objectives & all 5 modules
    ├── 02-user-journeys-and-poc-scope.md            # Demo journeys A–E, Hybrid POC layers & scope matrix
    ├── 03-technical-architecture-and-data-model.md  # Architecture, core entities, diagrams & security
    └── 04-work-plan-risks-and-open-questions.md     # 5-stage plan, risks, client clarifications & deliverables
```

---

## Running the Application

Phase 2 is in progress. The project foundation (Step 7) and accounts, sign-in, profiles and roles (Step 8) are built. You need Node 22.13+ and PostgreSQL 17+ programs. From the repository folder:

```bash
npm --prefix backend ci    # first time, and after library changes
npm --prefix frontend ci
npm run db:start           # private development database on port 5440
npm run db:migrate         # creates or updates the tables
npm run demo:reset         # creates five invented demo people
npm run backend            # terminal 1
npm run frontend           # terminal 2, then open http://localhost:5173
```

Details: [environment-setup.md](PHASE-2-CORE-PLATFORM/01-STEP-7-PROJECT-SETUP/environment-setup.md) · Phase 1 plan: [overview](PHASE-1-PLANNING/00-PHASE-1-OVERVIEW.md)

---

## Recommended Engineering Principle

> **One platform, one identity, shared design system, and clearly separated module domains.**  
> Avoid building five disconnected apps or promising production-grade scalability from a Phase 1 POC.

### Suggested First Thin Vertical Slice

1. **Common login & unified profile** (demo/sandbox auth)
2. **U Connect feed** (sample posts, reactions, external video/learning links)
3. **Cross-module entry** (open a project, job, or learning resource)
4. **Basic U Chat** (initiate a 1-to-1 conversation from context)

---

## Collaboration Quick Start

Once added as a collaborator on `https://github.com/veerakumar978/us-project`:

```bash
git clone https://github.com/veerakumar978/us-project.git
cd us-project
git checkout -b feat/<your-module-or-task>
```

Suggested branch naming for parallel work:
- `docs/...` — Planning specs, wireframes, ERD updates, API contracts
- `feat/ui-shell` — Shared design system, auth flow, navigation & module switcher
- `feat/u-connect` — Feed, profiles, connections, comments/reactions
- `feat/u-freelancing` — Projects, proposals, milestones, mock payment status
- `feat/u-learn` — Courses/resources catalogue, categories, save & share
- `feat/u-jobs` — Job dashboard, filters, saved jobs, applications
- `feat/u-chat` — 1-to-1 chat threads and message history

---

## Proposed POC Acceptance Checklist

- [ ] A user can enter the POC and access a common profile/dashboard.
- [ ] All five modules are visible and navigable from a unified interface.
- [ ] At least one representative journey is demonstrable for each module.
- [ ] Cross-module hand-offs work in the agreed demo scenarios (e.g., share learning content to feed; chat from job/project context).
- [ ] Demo data is clearly identified and simulated services are labelled.
- [ ] The technical team can explain the architecture, data model, dependencies, and known limitations.
- [ ] Client feedback and next-phase decisions are documented.

---

*Confidential — Prepared for internal technical evaluation and client POC discussion.*
