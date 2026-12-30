# Requirement Traceability Matrix

Each requirement is linked to its users, pages, journeys, APIs and acceptance criteria. Use it to see what a change affects.

- Requirement text and acceptance criteria: [functional-requirements.md](functional-requirements.md)
- Pages: [page-inventory.md](../04-SITEMAP-APPLICATION-STRUCTURE/page-inventory.md)
- Journeys: [03-USER-JOURNEYS](../03-USER-JOURNEYS/)
- APIs: [api-outline.md](../06-TECHNICAL-ARCHITECTURE/api-outline.md)

A dash means the link does not apply. "Shell" behaviour (AUTH-003, AUTH-006, PLAT-001 to 005) applies to every signed-in page, even where only the dashboard is listed. Requirements that are enforced inside every service, or run as an operational task, have no API of their own.

## Common platform functionality

| Requirement | User | Pages | Journeys | APIs | Acceptance | Priority | POC status |
|---|---|---|---|---|---|---|---|
| PLAT-001 Unified application shell | All signed-in users | PG-COM-01 | JA, X4 | API-AUTH-05 | AC-PLAT-001 | Must | In POC |
| PLAT-002 Module switcher | All signed-in users | PG-COM-01 | JA, X4 | – | AC-PLAT-002 | Must | In POC |
| PLAT-003 Unified home dashboard | All signed-in users | PG-COM-01 | JA, X4 | API-COM-01 | AC-PLAT-003 | Must | In POC |
| PLAT-004 Demo and simulation labelling | All users | PG-PUB-01, PG-COM-01, PG-FRE-12 | JA, JC1, JC2 | – | AC-PLAT-004 | Must | In POC |
| PLAT-005 Responsive web layout | All users | PG-COM-01 | JA | – | AC-PLAT-005 | Must | In POC |
| PLAT-006 In-app notifications (sample) | All signed-in users | PG-COM-05 | X2, X3 | API-COM-03, API-COM-04 | AC-PLAT-006 | Could | Optional for POC |
| PLAT-007 Saved items view | All signed-in users | PG-COM-06 | X5 | API-COM-02 | AC-PLAT-007 | Should | Optional for POC |
| PLAT-008 Responsive landing page | Visitor | PG-PUB-01 | JA | – | AC-PLAT-008 | Should | In POC |

## Authentication and user identity

| Requirement | User | Pages | Journeys | APIs | Acceptance | Priority | POC status |
|---|---|---|---|---|---|---|---|
| AUTH-001 Demo registration | Visitor | PG-AUTH-01 | JA | API-AUTH-01 | AC-AUTH-001 | Must | In POC |
| AUTH-002 Sign in | Registered user | PG-AUTH-02 | JA | API-AUTH-03 | AC-AUTH-002 | Must | In POC |
| AUTH-003 Sign out | All signed-in users | PG-COM-01 | JA | API-AUTH-04 | AC-AUTH-003 | Must | In POC |
| AUTH-004 Demo contact verification | Visitor | PG-AUTH-03 | JA | API-AUTH-02 | AC-AUTH-004 | Must | In POC, simulated |
| AUTH-005 Duplicate account prevention | Visitor | PG-AUTH-01 | JA | API-AUTH-01 | AC-AUTH-005 | Must | In POC |
| AUTH-006 Role-based access control | All signed-in users | PG-COM-01 | JA, JC1, JE2, JF | API-USER-03 | AC-AUTH-006 | Must | In POC |
| AUTH-007 Password reset | Registered user | PG-AUTH-04, PG-AUTH-05 | – | – | AC-AUTH-007 | Could | Future MVP |

## User profile

| Requirement | User | Pages | Journeys | APIs | Acceptance | Priority | POC status |
|---|---|---|---|---|---|---|---|
| USER-001 Common profile | All signed-in users | PG-COM-02, PG-COM-03, PG-CON-03 | JA, X4 | API-USER-01, API-USER-02, API-USER-05 | AC-USER-001 | Must | In POC |
| USER-002 Skills and interests | All signed-in users | PG-AUTH-06, PG-COM-03, PG-COM-04 | JA | API-USER-02, API-USER-06 | AC-USER-002 | Must | In POC |
| USER-003 Resumable onboarding | All signed-in users | PG-AUTH-06, PG-COM-01 | JA | API-AUTH-05, API-USER-02 | AC-USER-003 | Should | In POC |
| USER-004 Multiple roles on one account | All signed-in users | PG-AUTH-06, PG-COM-09 | JA, X4 | API-AUTH-05, API-USER-03 | AC-USER-004 | Must | In POC |
| USER-005 Workspace switching | Users with two or more roles | PG-COM-09, PG-FRE-01 | JC1, JC2, X4 | – | AC-USER-005 | Must | In POC |
| USER-006 Profile visibility settings | All signed-in users | PG-COM-08 | – | – | AC-USER-006 | Should | Client decision required |
| USER-007 Account deactivation and deletion | All signed-in users | PG-COM-07 | – | – | AC-USER-007 | Should | Future MVP |

## U Connect

| Requirement | User | Pages | Journeys | APIs | Acceptance | Priority | POC status |
|---|---|---|---|---|---|---|---|
| CON-001 Activity feed | All signed-in users | PG-CON-01 | JB | API-CON-01, API-CON-03 | AC-CON-001 | Must | In POC |
| CON-002 Create a post | All signed-in users | PG-CON-01, PG-CON-07 | JB | API-CON-02 | AC-CON-002 | Must | In POC |
| CON-003 Edit or delete own post | Post author | PG-CON-01, PG-CON-08 | JB | API-CON-04, API-CON-05 | AC-CON-003 | Should | Optional for POC |
| CON-004 React to a post | All signed-in users | PG-CON-01, PG-CON-08 | JB | API-CON-06, API-CON-07 | AC-CON-004 | Must | In POC |
| CON-005 Comment on a post | All signed-in users | PG-CON-08 | JB | API-CON-08, API-CON-09 | AC-CON-005 | Must | In POC |
| CON-006 Discover people | All signed-in users | PG-CON-02 | JB | API-USER-04 | AC-CON-006 | Must | In POC |
| CON-007 View another profile | All signed-in users | PG-CON-03 | JB, X4 | API-USER-05 | AC-CON-007 | Must | In POC |
| CON-008 Send a connection request | All signed-in users | PG-CON-03, PG-CON-04 | JB | API-CON-11, API-CON-12 | AC-CON-008 | Must | In POC |
| CON-009 Accept or decline a request | Request recipient | PG-CON-05 | JB | API-CON-10, API-CON-11, API-CON-13 | AC-CON-009 | Must | In POC |
| CON-010 Follow a user | All signed-in users | PG-CON-03, PG-CON-06 | JB | API-CON-14 | AC-CON-010 | Could | Optional for POC |
| CON-011 Share learning or video link | All signed-in users | PG-CON-07, PG-CON-09, PG-LRN-03 | JB, JD, X1 | API-CON-01, API-CON-02 | AC-CON-011 | Must | In POC |
| CON-012 Report and block | All signed-in users | PG-CON-03, PG-CHT-02 | – | – | AC-CON-012 | Should | Future MVP |

## U Freelancing

| Requirement | User | Pages | Journeys | APIs | Acceptance | Priority | POC status |
|---|---|---|---|---|---|---|---|
| FREE-001 Freelancing workspace entry | Freelancer, Client | PG-FRE-01, PG-FRE-02 | JC1, JC2 | API-FRE-01 | AC-FREE-001 | Must | In POC |
| FREE-002 Create and publish a project | Client | PG-FRE-04, PG-FRE-05 | JC1 | API-FRE-02, API-FRE-04 | AC-FREE-002 | Must | In POC |
| FREE-003 Browse and search projects | Freelancer | PG-FRE-02 | JC2 | API-FRE-01 | AC-FREE-003 | Must | In POC |
| FREE-004 View project details | All signed-in users | PG-FRE-03 | JC2, X2 | API-FRE-03 | AC-FREE-004 | Must | In POC |
| FREE-005 Submit a proposal | Freelancer | PG-FRE-03, PG-FRE-08 | JC2 | API-FRE-06 | AC-FREE-005 | Must | In POC |
| FREE-006 Review received proposals | Client (project owner) | PG-FRE-06, PG-FRE-07, PG-FRE-09 | JC1 | API-FRE-05, API-FRE-07, API-FRE-09 | AC-FREE-006 | Must | In POC |
| FREE-007 Accept or decline a proposal | Client (project owner) | PG-FRE-07, PG-FRE-09 | JC1 | API-FRE-10 | AC-FREE-007 | Should | In POC |
| FREE-008 Track proposal status | Freelancer | PG-FRE-08, PG-FRE-09 | JC2 | API-FRE-08, API-FRE-09, API-FRE-10 | AC-FREE-008 | Must | In POC |
| FREE-009 Milestones and project status | Client, Freelancer in the engagement | PG-FRE-11 | JC1, JC2 | API-FRE-11, API-FRE-12 | AC-FREE-009 | Must | In POC, simulated |
| FREE-010 Payment status placeholder | Client, Freelancer in the engagement | PG-FRE-12 | JC1, JC2 | API-FRE-11 | AC-FREE-010 | Must | In POC, simulated |
| FREE-011 Freelancer availability | Freelancer | PG-COM-03, PG-CON-03, PG-FRE-01, PG-FRE-10 | JC2 | API-FRE-13 | AC-FREE-011 | Should | In POC |
| FREE-012 Real payments, escrow and payouts | Client, Freelancer | PG-FRE-12 | – | – | AC-FREE-012 | Could | Client decision required |

## U Learn

| Requirement | User | Pages | Journeys | APIs | Acceptance | Priority | POC status |
|---|---|---|---|---|---|---|---|
| LEARN-001 Browse learning resources | All signed-in users | PG-LRN-01 | JD | API-LRN-01 | AC-LEARN-001 | Must | In POC |
| LEARN-002 Categories and search | All signed-in users | PG-LRN-01, PG-LRN-02 | JD | API-LRN-01, API-LRN-02 | AC-LEARN-002 | Must | In POC |
| LEARN-003 Resource details | All signed-in users | PG-LRN-03, PG-LRN-07 | JD | API-LRN-03 | AC-LEARN-003 | Must | In POC |
| LEARN-004 External video links | All signed-in users | PG-LRN-03 | JD | API-LRN-03 | AC-LEARN-004 | Must | In POC |
| LEARN-005 Save a resource | All signed-in users | PG-LRN-03, PG-LRN-06 | JD, X5 | API-LRN-04, API-LRN-05 | AC-LEARN-005 | Must | In POC |
| LEARN-006 Share a resource to U Connect | All signed-in users | PG-LRN-03, PG-CON-07 | JD, X1 | API-CON-02 | AC-LEARN-006 | Must | In POC |
| LEARN-007 Publish a resource | Any signed-in user (ASM-10) | PG-LRN-04, PG-LRN-05 | JD | API-LRN-06, API-LRN-07, API-LRN-08 | AC-LEARN-007 | Should | Optional for POC |
| LEARN-008 Full LMS functions | Learner, creator | – | – | – | AC-LEARN-008 | Could | Future MVP |

## Unified Job Dashboard

| Requirement | User | Pages | Journeys | APIs | Acceptance | Priority | POC status |
|---|---|---|---|---|---|---|---|
| JOB-001 Browse job listings | All signed-in users | PG-JOB-01 | JE1 | API-JOB-01 | AC-JOB-001 | Must | In POC |
| JOB-002 Search and filter jobs | All signed-in users | PG-JOB-01 | JE1 | API-JOB-01 | AC-JOB-002 | Must | In POC |
| JOB-003 View job details | All signed-in users | PG-JOB-02 | JE1, X3 | API-JOB-02 | AC-JOB-003 | Must | In POC |
| JOB-004 Save a job | All signed-in users | PG-JOB-02, PG-JOB-03 | JE1, X5 | API-JOB-03, API-JOB-04 | AC-JOB-004 | Must | In POC |
| JOB-005 Submit a basic application | Any signed-in user except the job owner | PG-JOB-02, PG-JOB-04 | JE1 | API-JOB-05 | AC-JOB-005 | Must | In POC |
| JOB-006 Track application status | Applicant | PG-JOB-04, PG-JOB-05 | JE1 | API-JOB-06, API-JOB-07, API-JOB-08 | AC-JOB-006 | Should | In POC |
| JOB-007 Create and publish a job | Recruiter | PG-JOB-06, PG-JOB-07 | JE2 | API-JOB-09, API-JOB-10 | AC-JOB-007 | Should | Optional for POC |
| JOB-008 Review applicants | Recruiter (job owner) | PG-JOB-08 | JE2 | API-JOB-08, API-JOB-12 | AC-JOB-008 | Should | Optional for POC |
| JOB-009 Manage job listings | Recruiter (job owner) | PG-JOB-06 | JE2 | API-JOB-10, API-JOB-11 | AC-JOB-009 | Should | Optional for POC |
| JOB-010 External job feeds | System | PG-JOB-01 | – | – | AC-JOB-010 | Could | Client decision required |

## U Chat

| Requirement | User | Pages | Journeys | APIs | Acceptance | Priority | POC status |
|---|---|---|---|---|---|---|---|
| CHAT-001 Conversation list | All signed-in users | PG-CHT-01 | JF | API-CHT-01 | AC-CHAT-001 | Must | In POC |
| CHAT-002 View message history | Conversation participant | PG-CHT-02 | JF | API-CHT-03 | AC-CHAT-002 | Must | In POC |
| CHAT-003 Send a message | Conversation participant | PG-CHT-02 | JF | API-CHT-04 | AC-CHAT-003 | Must | In POC |
| CHAT-004 Start chat from a project | Freelancer, Client | PG-FRE-03, PG-FRE-09, PG-CHT-02 | JC2, JF, X2 | API-CHT-02 | AC-CHAT-004 | Must | In POC |
| CHAT-005 Start chat from a job | Job seeker, Recruiter | PG-JOB-02, PG-JOB-08, PG-CHT-02 | JE1, JE2, JF, X3 | API-CHT-02 | AC-CHAT-005 | Must | In POC |
| CHAT-006 Start chat with a connection | All signed-in users | PG-CON-03, PG-CHT-03, PG-CHT-02 | JF, X6 | API-CHT-02 | AC-CHAT-006 | Should | In POC |
| CHAT-007 Advanced chat | All signed-in users | PG-CHT-02 | – | – | AC-CHAT-007 | Could | Future MVP |

## Administration

| Requirement | User | Pages | Journeys | APIs | Acceptance | Priority | POC status |
|---|---|---|---|---|---|---|---|
| ADMIN-001 Manage demo data | Technical team | – | – | – | AC-ADMIN-001 | Must | In POC |
| ADMIN-002 View users and account status | Admin | PG-ADM-01, PG-ADM-02 | – | API-ADM-01, API-ADM-02 | AC-ADMIN-002 | Could | Client decision required |
| ADMIN-003 Assign restricted roles | Admin | PG-ADM-03 | – | API-ADM-03 | AC-ADMIN-003 | Could | Client decision required |
| ADMIN-004 Content and listing oversight | Admin | PG-ADM-04, PG-ADM-05, PG-ADM-06, PG-ADM-07 | – | – | AC-ADMIN-004 | Could | Future MVP |
| ADMIN-005 Audit events | System, Admin | PG-ADM-09 | JA | – | AC-ADMIN-005 | Should | In POC |
| ADMIN-006 Reports | Admin | PG-ADM-08 | – | – | AC-ADMIN-006 | Could | Future MVP |

## Cross-module integration

| Requirement | User | Pages | Journeys | APIs | Acceptance | Priority | POC status |
|---|---|---|---|---|---|---|---|
| INT-001 Payment adapter stub | System | PG-FRE-12 | JC1, JC2 | API-FRE-11 | AC-INT-001 | Must | In POC, simulated |
| INT-002 Messaging adapter stub | System | PG-AUTH-03 | JA | API-AUTH-02 | AC-INT-002 | Must | In POC, simulated |
| INT-003 External video adapter | System | PG-LRN-03, PG-CON-07 | JB, JD | API-CON-02, API-LRN-06 | AC-INT-003 | Must | In POC |
| INT-004 Job feed adapter boundary | System | PG-JOB-01 | JE1 | API-JOB-01 | AC-INT-004 | Could | In POC, simulated |
| INT-005 Access is never inherited | All signed-in users | PG-CON-03, PG-CHT-02, PG-FRE-09, PG-JOB-05 | JF, X2, X3, X6 | API-FRE-09, API-JOB-07, API-CHT-03 | AC-INT-005 | Must | In POC |
