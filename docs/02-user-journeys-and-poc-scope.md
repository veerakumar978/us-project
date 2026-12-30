# 02 — User Journeys, Hybrid POC Layers & Scope

## 1. Recommended POC Experience and Demonstration Journeys

These five journeys represent the core end-to-end flows to demonstrate during Phase 1 validation.

| Journey | Title | Step-by-Step Flow |
| --- | --- | --- |
| **Journey A** | **Unified registration** | A new user registers, verifies a contact method (mock or sandbox), creates one profile, selects interests/skills, and lands on the unified home dashboard. |
| **Journey B** | **Connect and share** | The user views a feed, opens another profile, sends a connection request, publishes a post, and shares a learning/video link. |
| **Journey C** | **Freelance project** | A client creates a sample project; a freelancer discovers it, reviews details, submits a proposal, and views a simulated project status. Payment is shown as a **non-transactional placeholder**. |
| **Journey D** | **Learn** | A user browses learning resources, opens a resource detail page, saves it, and shares it to the **U Connect** feed. |
| **Journey E** | **Find a job and communicate** | A user filters job listings, saves or applies to a sample job, and starts a chat with the recruiter or project owner. |

```mermaid
flowchart LR
    A["Journey A: Unified Registration"] --> B["Journey B: Connect & Share (U Connect)"]
    A --> C["Journey C: Freelance Project (U Freelancing)"]
    A --> D["Journey D: Learn & Share (U Learn)"]
    A --> E["Journey E: Find Job & Chat (Jobs + U Chat)"]
    D -.->|"Share resource to feed"| B
    C -.->|"Message project owner"| E
```

---

## 2. Meaning of "Hybrid POC" — Recommended Interpretation

For this assignment, **"hybrid POC"** means a combination of:
1. High-fidelity UI/UX prototype
2. Working web application screens
3. Selected live backend capabilities
4. Simulated integrations (where external credentials, APIs, or commercial approvals are not yet available)

This gives stakeholders a realistic experience without prematurely building costly production-grade services.

| Layer | POC Expectation |
| --- | --- |
| **Prototype layer** | Clickable designs for all five modules, responsive layouts, and navigation. |
| **Working application layer** | Authentication or demo login, unified profile, sample feed, job/project/resource listings, and basic search/filter. |
| **Backend/data layer** | API-based services and a development database for selected entities; seeded demo data for the presentation. |
| **Simulation layer** | Mock payment status, sample notification events, sample job/project records, and simulated third-party integration responses. |
| **Cloud layer** | Development deployment using an agreed environment. Client may provide AWS account/access during the development stage; no AWS access is assumed during initial research. |

---

## 3. POC Scope — In Scope vs Out of Scope

| In Scope for Phase 1 POC | Not Assumed in Phase 1 POC |
| --- | --- |
| Product flow and responsive UI for all five modules | Production-scale social network or public launch |
| Common demo registration/profile and module navigation | Native mobile applications unless separately agreed |
| Sample feed, posts, and basic interactions | Live payment settlement, escrow, wallet, or payouts |
| Sample project listing and proposal submission | Production KYC/AML, financial, or regulatory workflows |
| Learning-resource catalogue and detail view | Full LMS, video streaming/hosting, or creator monetisation |
| Job listing, search/filter, and simulated application | Large-scale real-time chat, moderation, and anti-abuse operations |
| Basic one-to-one chat demonstration | Guaranteed third-party job-feed access or scraping |
| Seed/demo data, selected APIs, and technical architecture note | Production security certification, penetration test, or SLA |
| POC walkthrough, findings, and MVP recommendations | Final AWS infrastructure cost or production capacity commitment |

---

## 4. Proposed POC Acceptance Checklist

- [ ] A user can enter the POC and access a common profile/dashboard.
- [ ] All five modules are visible and navigable from a unified interface.
- [ ] At least one representative journey is demonstrable for each module.
- [ ] Cross-module hand-offs work in the agreed demo scenarios (for example: share learning content to feed; chat from job/project context).
- [ ] Demo data is clearly identified and simulated services are labelled.
- [ ] The technical team can explain the architecture, data model, dependencies, and known limitations.
- [ ] Client feedback and next-phase decisions are documented.
