# 03 — Technical Architecture, Data Model & Security

## 1. High-Level Technical Architecture

Recommended direction: a **responsive web-first application** with a **modular backend** and **API-driven integration**. The architecture should allow fast validation while keeping module boundaries clear for later scaling.

```mermaid
flowchart TB
    Client["Responsive Web App / PWA<br/>(React + TypeScript)"]
    Auth["Auth & RBAC<br/>(Shared Identity / Demo Sandbox)"]
    subgraph Backend["Modular Spring Boot REST APIs (Domain-Separated)"]
        ID["Identity / Profile"]
        CON["U Connect"]
        FRE["U Freelancing"]
        LRN["U Learn"]
        JOB["Unified Jobs"]
        CHT["U Chat"]
    end
    DB[("PostgreSQL<br/>(Core Relational Data)")]
    Obj["Asset / Object Storage<br/>(Controlled Samples for POC)"]
    subgraph Adapters["Adapter Interfaces (Mocked in POC)"]
        Pay["Payment Gateway"]
        Msg["Email / SMS / WhatsApp"]
        Vid["Video Hosting / YouTube"]
        ExtJob["External Job Feeds"]
    end

    Client --> Auth
    Auth --> Backend
    Backend --> DB
    Backend --> Obj
    Backend --> Adapters
```

| Component | Recommended POC Approach |
| --- | --- |
| **Client applications** | Responsive web app (desktop/tablet/mobile browser). Consider a progressive web app (PWA) for installable mobile-like access. Native iOS/Android apps are not required for this POC unless requested. |
| **Frontend** | React with TypeScript (or the team's established equivalent), reusable design system, role-aware navigation, and module switcher. |
| **Backend** | Spring Boot REST APIs (recommended if aligned with team's Java capability) organised by domain: `Identity/Profile`, `Connect`, `Freelance`, `Learn`, `Jobs`, and `Chat`. Avoid tightly coupling all module logic into one controller or database schema. |
| **Database** | Relational database such as PostgreSQL for users, profiles, projects, proposals, jobs, learning resources, and relationships. Use object storage for future media/file uploads; POC may use controlled sample assets. |
| **Authentication and access** | Secure session/token-based authentication, role-based access control (RBAC), and common identity across modules. Use demo/sandbox authentication for POC if production identity provider is not yet selected. |
| **Chat and notifications** | Basic message persistence and refresh/polling or a controlled real-time demonstration. WebSocket or managed messaging can be evaluated for MVP. Notifications can be simulated. |
| **Cloud and DevOps** | AWS is the anticipated client-provided cloud environment at the development stage. Confirm account ownership, region, IAM access, networking, budget limits, secrets handling, logging, and deployment responsibilities before deployment. |
| **Integrations** | Keep payment gateway, email/SMS/WhatsApp, video hosting, and external job feeds behind **adapter interfaces**. Do not hard-code a provider before credentials, API terms, and client approval are available. |

---

## 2. Core Data Entities to Consider

The technical team should create an initial Entity Relationship Diagram (ERD) before implementation. Suggested entities grouped by domain:

| Domain | Suggested Entities |
| --- | --- |
| **Identity & Profile** | `User`, `UserProfile`, `Skill`, `Interest`, `Role`, `UserPreference` |
| **U Connect (Social)** | `ConnectionRequest`, `Connection`, `Follow`, `Post`, `PostMedia`, `Comment`, `Reaction` |
| **U Freelancing** | `Project`, `ProjectSkill`, `Proposal`, `Milestone`, `Contract` / `Engagement`, `Availability` |
| **U Learn** | `LearningResource`, `LearningCategory`, `Creator`, `SavedResource`, `ResourceInteraction` |
| **Unified Job Dashboard** | `Job`, `Employer`, `JobSkill`, `SavedJob`, `JobApplication` |
| **U Chat & Notifications** | `Conversation`, `ConversationParticipant`, `Message`, `Notification` |
| **Governance & Privacy** | `AuditEvent`, `Consent` / `PrivacyPreference` |

### Key Data Design Rules
- Use a **shared `User ID`** across all modules.
- Define explicit **ownership, visibility, deletion, and access rules** for every entity.
- **Do not assume** that a social connection automatically grants access to a private chat, freelance project, or job application.

---

## 3. Quality, Security and Privacy Considerations

- Use **HTTPS** in any hosted environment; **never commit secrets, API keys, or AWS credentials** to source control.
- Apply **server-side validation**, **role-based authorization**, and **ownership checks** for projects, proposals, messages, and applications.
- Collect only the **minimum personal data** needed for the POC; use **synthetic/demo data** for presentations wherever possible.
- Define **profile visibility, consent, reporting/blocking, and account deletion** requirements during MVP discovery.
- Record key errors and actions in logs **without exposing passwords, tokens, or sensitive message content**.
- Use **dependency scanning** and basic security checks; **clearly label the POC as non-production and not security-certified**.

---

## 4. Engineering Guidance (Nova5 Technical Team)

Treat this document as a **solution-planning baseline**, not a final approved specification. Before coding, the technical lead should convert it into a prioritised backlog with user stories, acceptance criteria, and dependencies.

### Recommended Build Order (Thin Vertical Slice First)
1. Common login / profile
2. U Connect feed
3. Open a project / job / learning resource
4. Initiate a basic chat
5. Once the shared foundation works, add the remaining module demonstrations
6. Keep payment and external data integrations **mocked behind adapters** until the client confirms the business process and provides authorised access
