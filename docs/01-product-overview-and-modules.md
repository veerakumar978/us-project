# 01 — Product Overview & Proposed Modules

## Document Control

| Field | Value |
| --- | --- |
| **Document** | Unified Social Networking Platform — High-Level Hybrid POC Technical Planning Document |
| **Prepared by** | Nova5 Technologies |
| **Submission date** | 30 December 2026 |
| **Current stage** | Idea validation / research stage; Phase 1 – POC |
| **Reference inputs** | U DOT Support (reference); Dice.com (reference website); LinkedIn and Facebook (product patterns) |

---

## 1. Executive Summary

The proposed **Unified Social Networking Platform** is intended to bring professional networking, learning, freelance project opportunities, job discovery, and communication into one connected digital ecosystem. The concept draws on familiar interaction patterns from LinkedIn and Facebook, the job-discovery focus of Dice.com, and the client-provided U DOT Support reference.

Nova5 Technologies is expected to act as the technical partner for Phase 1. The immediate objective is **not** to build the complete production platform. It is to create a **high-level Hybrid POC** that demonstrates:

- The overall product concept
- Key end-to-end user journeys
- Cross-module integration
- Proposed technical architecture
- Technical feasibility

The POC should help the client validate the product direction and make informed decisions before approving full MVP development.

---

## 2. POC Objectives and Success Criteria

1. Validate whether the **five proposed modules** can operate as one unified platform with a **common user identity and profile**.
2. Demonstrate the end-to-end experience through **clickable screens and a limited number of working backend functions**.
3. Show how users can switch between **professional networking, freelancing, learning, and job-search experiences** without creating separate accounts.
4. Validate the **core data model, role permissions, integration boundaries, and cloud deployment approach**.
5. Identify **technical dependencies, delivery risks, cost drivers, and decisions** required before the MVP.

---

## 3. Proposed Product Structure

The platform should be designed as a **modular ecosystem**. A single registered user may participate in multiple areas, while module-specific roles and permissions control what the user can publish, access, or transact.

### Module 1 — U Connect
Professional and social networking experience inspired by LinkedIn and Facebook.
- User profiles, connections/followers
- Posts, reactions, comments, sharing, and a professional activity feed
- U Learning discovery entry points
- Ability to share or embed external YouTube links (**video hosting is not assumed for the POC**)

### Module 2 — U Freelancing
Project marketplace where clients can post projects and freelancers can discover opportunities, submit proposals, and manage work.
- Clear toggle or navigation switch into the freelancing workspace
- Availability/status indicators
- Project milestones
- Payment-account concept comparable to Upwork/Razorpay flows
- **Out of scope for POC:** actual payment collection, escrow, payouts, KYC, and payment-gateway activation (deferred until provider, compliance, and commercial decisions are confirmed)

### Module 3 — U Learn
Learning-content sharing and discovery.
- Users or approved creators can publish learning resources, share links, browse categories, and save content
- Course/resource cards, content detail pages, and external video links
- **Future scope (unless separately approved):** full LMS features such as assessments, certificates, and instructor revenue sharing

### Module 4 — Unified Job Dashboard
Consolidated job discovery and application workspace.
- View job listings
- Search/filter by role, skills, and location
- Save jobs and submit a basic application/profile
- Employer or recruiter posting and administration can be represented in the POC
- **Reference note:** Dice.com is a reference for technology-focused job discovery, not a specification to copy

### Module 5 — U Chat
Seamless communication between connected users, recruiters, clients, freelancers, and learning participants.
- Basic one-to-one conversation interface and message history
- **Phased based on POC findings:** real-time delivery, attachments, group chat, presence, push notifications, and moderation

---

## 4. Reference Positioning

References are **directional inputs only**:

- **LinkedIn & Facebook** inform professional/social interaction patterns.
- **Dice.com** informs technology job discovery and filtering.
- **U DOT Support** is a client-provided reference that requires clarification on exact functions to replicate or learn from.

> Nova5 Technologies should create an **original product experience** and must **not** copy third-party branding, proprietary content, source code, or protected interface assets.
