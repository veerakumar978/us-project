# 04 — Work Plan, Risks, Client Clarifications & Deliverables

## 1. Suggested POC Work Plan and Technical Team Outputs

| Stage | Activities | Expected Output |
| --- | --- | --- |
| **1. Discovery and clarification** | Confirm target users, primary problem, user roles, business rules, priority journeys, branding, and POC acceptance criteria. | Requirements brief, assumptions log, user-role matrix. |
| **2. Product structure and UX** | Prepare sitemap, module navigation, wireframes, and high-fidelity screens for desktop and mobile responsive views. | Sitemap, user flows, clickable prototype, UI component inventory. |
| **3. Architecture and data design** | Define application layers, module boundaries, API contracts, core entities, access model, and integration stubs. | Architecture diagram, ERD, API outline, security checklist. |
| **4. POC implementation** | Build the agreed demonstration journeys, seed data, basic APIs, and simulated external services. | Deployed POC build, source code, demo credentials, and test notes. |
| **5. Validation and handover** | Run scenario-based tests, demonstrate the platform, record client feedback, and identify MVP gaps. | POC demo, test results, issue list, MVP roadmap, and indicative estimates. |

---

## 2. Key Risks, Dependencies and Decisions

| Risk / Dependency | Required Action |
| --- | --- |
| **Product scope is broad** | Five substantial products are being combined. A limited set of journeys must be prioritised to avoid an oversized POC. |
| **Payment model is undefined** | Confirm whether the marketplace needs gateway checkout, escrow, milestone releases, invoicing, or only a payment-status record. Provider and compliance review are required. |
| **External content and job data** | Confirm permitted APIs, licences, and content ownership. Do **not** scrape third-party websites or assume external job feeds are available. |
| **AWS access** | Client is expected to provide AWS during development. Access timing, account owner, region, IAM roles, budget, and billing responsibility must be agreed. |
| **Chat complexity** | Clarify whether chat is one-to-one only for POC and whether attachments, read receipts, group chat, and moderation are MVP requirements. |
| **Brand and user model** | Confirm platform name, target market, user categories, employer/client verification, and whether one user can hold multiple roles. |

---

## 3. Clarifications Required from Client

1. What does **"U DOT Support"** refer to, and which specific screens or workflows should be treated as reference material?
2. Who are the primary user groups: professionals, students, freelancers, clients, employers/recruiters, trainers, or administrators?
3. Is **U Connect** intended to be public social networking, professional networking, or a combination with separate feed controls?
4. What does **"S grow"** mean in the freelancing availability/status requirement? Please confirm the intended feature and terminology.
5. Should users be able to **switch roles** (for example, freelancer and client) from one account?
6. Is the **payment requirement** a concept/demo only, or does the client expect a real gateway integration in a later phase?
7. Will **job listings** be posted directly by employers, sourced through licensed APIs, or both?
8. What is the preferred **POC platform**: responsive web only, or web plus mobile app demonstration?
9. Who will provide **AWS account access, branding, sample content, legal policies, and third-party API credentials**?

---

## 4. Recommended Deliverables for the POC Submission

- [ ] Product concept note and module-wise functional scope
- [ ] User personas, role matrix, and end-to-end user journeys
- [ ] Sitemap, wireframes, and clickable high-fidelity prototype
- [ ] High-level solution architecture and initial database/entity model
- [ ] POC web application with selected working functions and simulated integrations
- [ ] Test scenarios, known limitations, and demonstration guide
- [ ] MVP phase recommendation, dependencies, and high-level effort/cost estimation (after scope confirmation)

---

## 5. Immediate Next Steps for Collaborators

1. Review all four docs in `docs/` to align on scope and terminology.
2. Convert Journeys A–E into prioritised user stories and acceptance criteria.
3. Draft the initial sitemap, UI wireframes, and shared design tokens.
4. Design the initial ERD (shared `User ID` + domain ownership rules) and API contract stubs.
5. Track client responses to the 9 open questions above before locking MVP scope or third-party providers.
