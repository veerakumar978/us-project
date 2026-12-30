# Module-Wise API Outline

This outline sets the boundary between frontend and backend. It is a planning contract, not a final specification; the team should turn it into an OpenAPI document at the start of implementation. All paths and fields are RECOMMENDATIONS.

## Conventions

| Topic | Convention |
|---|---|
| Base path | `/api/v1` before every endpoint below |
| Format | JSON over HTTPS in any hosted environment |
| Authentication | Every endpoint needs a session, except where the role is Visitor or Pending user |
| Cross-site request protection | State-changing requests carry an anti-forgery token |
| Identity | The server takes the current user from the session, never from the request body |
| Lists | `page` and `size` for searches; `cursor` for the feed and messages; the server caps the size |
| Changes | Status changes are checked against the lifecycles in [database-design.md](database-design.md) |
| Simulated data | Responses from a stub contain `"simulated": true`, so screens can label them |
| Error body | `code`, `message`, `fieldErrors`, `traceId`; never stack traces or internal details |

## Standard errors

| Status | Meaning |
|---|---|
| 400 | Input is invalid; field errors are listed |
| 401 | Not signed in, or the session ended |
| 403 | The user can know the item exists but may not do this |
| 404 | The item does not exist, **or** it is private and the user is not a party to it |
| 409 | Conflict with current state, such as a duplicate or an invalid status change |
| 429 | Too many attempts |
| 500 | Unexpected fault; the trace ID helps support staff find it |

For private items (conversations, proposals, applications, engagements, drafts) the server returns 404 to non-parties, so that it does not confirm the item exists. Listing endpoints under a public parent, such as the proposals of a visible project, return 403.

## Authentication and profile

| ID | Method and endpoint | Purpose | Role | Request | Response | Permission check | Specific errors | Requirements |
|---|---|---|---|---|---|---|---|---|
| API-AUTH-01 | `POST /auth/register` | Create an account | Visitor | name, email, password | user id, PENDING_VERIFICATION | None | 400, 409 | AUTH-001, AUTH-005 |
| API-AUTH-02 | `POST /auth/verify` | Verify with the demo code | Pending user | demo code | ACTIVE status | Own pending account | 400, 429 | AUTH-004, INT-002 |
| API-AUTH-03 | `POST /auth/login` | Start a session | Visitor | email, password | session cookie, user summary | None | 400, 401, 429 | AUTH-002 |
| API-AUTH-04 | `POST /auth/logout` | End the session | Signed in | none | empty | Own session | 401 | AUTH-003 |
| API-AUTH-05 | `GET /me` | Current user, roles and onboarding state | Signed in | none | user summary, roles, next onboarding step | Own data | 401 | PLAT-001, USER-003, USER-004 |
| API-USER-01 | `GET /me/profile` | Read own profile | Signed in | none | full own profile | Own data | 401 | USER-001 |
| API-USER-02 | `PATCH /me/profile` | Update own profile, skills and interests | Signed in | changed fields, skill ids, interest ids | updated profile | Own data | 400, 401 | USER-001, USER-002, USER-003 |
| API-USER-03 | `POST /me/roles` | Add a self-service role (Freelancer, Client, Learner) | Signed in | role code | role list | Restricted roles refused | 400, 403, 409 | USER-004, AUTH-006 |
| API-USER-04 | `GET /users` | Search people | Signed in | q, skill, page | public profile summaries | Active users only | 400, 401 | CON-006 |
| API-USER-05 | `GET /users/{id}` | View another profile | Signed in | none | permitted fields, relationship state | Visibility rule | 401, 404 | CON-007, USER-001 |
| API-USER-06 | `GET /reference/skills` | List skills; /reference/interests works the same way | Signed in | q | id and name list | None beyond sign-in | 401 | USER-002 |
| API-COM-01 | `GET /me/dashboard` | Data for the home dashboard | Signed in | none | recent items by module | Own data | 401 | PLAT-003 |
| API-COM-02 | `GET /me/saved-items` | Saved jobs and resources together | Signed in | type, page | saved items | Own data | 401 | PLAT-007 |
| API-COM-03 | `GET /me/notifications` | List sample events | Signed in | page | events | Own data | 401 | PLAT-006 |
| API-COM-04 | `PATCH /me/notifications/{id}` | Mark an event as read | Signed in | read flag | event | Own event | 401, 404 | PLAT-006 |

## U Connect

| ID | Method and endpoint | Purpose | Role | Request | Response | Permission check | Specific errors | Requirements |
|---|---|---|---|---|---|---|---|---|
| API-CON-01 | `GET /connect/posts` | Read the feed; filter for shared resources | Signed in | cursor, hasResource | posts, next cursor | Visible posts | 401 | CON-001, CON-011 |
| API-CON-02 | `POST /connect/posts` | Publish a post | Signed in | text, link or resource id | post | Attached resource must be visible to author | 400, 401, 404 | CON-002, CON-011, LEARN-006, INT-003 |
| API-CON-03 | `GET /connect/posts/{id}` | Read one post | Signed in | none | post | Visible post | 401, 404 | CON-001 |
| API-CON-04 | `PATCH /connect/posts/{id}` | Edit own post | Author | text | post | Ownership | 400, 403, 404 | CON-003 |
| API-CON-05 | `DELETE /connect/posts/{id}` | Delete own post | Author | none | empty | Ownership | 403, 404 | CON-003 |
| API-CON-06 | `PUT /connect/posts/{id}/reaction` | Add own reaction | Signed in | none | count | Visible post | 401, 404 | CON-004 |
| API-CON-07 | `DELETE /connect/posts/{id}/reaction` | Remove own reaction | Signed in | none | count | Own reaction | 401, 404 | CON-004 |
| API-CON-08 | `GET /connect/posts/{id}/comments` | List comments | Signed in | cursor | comments | Visible post | 401, 404 | CON-005 |
| API-CON-09 | `POST /connect/posts/{id}/comments` | Add a comment | Signed in | text | comment | Visible post | 400, 401, 404 | CON-005 |
| API-CON-10 | `GET /connect/connections` | List own connections | Signed in | page | people | Own data | 401 | CON-009 |
| API-CON-11 | `GET /connect/requests` | List received or sent requests | Signed in | direction | requests | Own data | 401 | CON-008, CON-009 |
| API-CON-12 | `POST /connect/requests` | Send a request | Signed in | recipient id | PENDING request | Not self; no existing link | 400, 404, 409 | CON-008 |
| API-CON-13 | `PATCH /connect/requests/{id}` | Accept, decline or cancel | Recipient or sender | new status | request | Recipient answers; sender cancels | 403, 404, 409 | CON-009 |
| API-CON-14 | `PUT /connect/follows/{userId}` | Follow; DELETE on the same path unfollows | Signed in | none | follow state | Not self | 400, 404 | CON-010 |

## U Freelancing

| ID | Method and endpoint | Purpose | Role | Request | Response | Permission check | Specific errors | Requirements |
|---|---|---|---|---|---|---|---|---|
| API-FRE-01 | `GET /freelance/projects` | Search OPEN projects | Signed in | q, category, skill, page | projects, total | OPEN only | 400, 401 | FREE-003, FREE-001 |
| API-FRE-02 | `POST /freelance/projects` | Create a DRAFT project | Client | title, description, category, skills, budget note | project | Client role | 400, 403 | FREE-002 |
| API-FRE-03 | `GET /freelance/projects/{id}` | Read a project | Signed in | none | project, allowed actions | Drafts owner only | 401, 404 | FREE-004 |
| API-FRE-04 | `PATCH /freelance/projects/{id}` | Edit, publish, cancel or complete | Owner | changed fields, status | project | Ownership; valid status change | 400, 403, 404, 409 | FREE-002 |
| API-FRE-05 | `GET /me/projects` | List own projects | Client | status, page | projects | Own data | 401, 403 | FREE-006 |
| API-FRE-06 | `POST /freelance/projects/{id}/proposals` | Submit a proposal | Freelancer | message, approach, estimate | SUBMITTED proposal | Freelancer role; not owner; project OPEN | 400, 403, 404, 409 | FREE-005 |
| API-FRE-07 | `GET /freelance/projects/{id}/proposals` | List received proposals | Owner | page | proposals | Project ownership | 403, 404 | FREE-006 |
| API-FRE-08 | `GET /me/proposals` | List own proposals | Freelancer | status, page | proposals | Own data | 401, 403 | FREE-008 |
| API-FRE-09 | `GET /freelance/proposals/{id}` | Read one proposal | Party | none | proposal, allowed actions | Proposal owner or project owner | 401, 404 | FREE-006, FREE-008, INT-005 |
| API-FRE-10 | `PATCH /freelance/proposals/{id}` | Accept, decline or withdraw | Party | new status | proposal, engagement id if accepted | Project owner decides; freelancer withdraws | 403, 404, 409 | FREE-007, FREE-008 |
| API-FRE-11 | `GET /freelance/engagements/{id}` | Read status, milestones and simulated payment | Party | none | engagement, milestones, payment with simulated flag | Engagement party | 401, 404 | FREE-009, FREE-010, INT-001 |
| API-FRE-12 | `PATCH /freelance/milestones/{id}` | Change milestone status | Party | status | milestone | Freelancer submits; client approves | 403, 404, 409 | FREE-009 |
| API-FRE-13 | `PUT /me/availability` | Set availability | Freelancer | status | availability | Freelancer role | 400, 403 | FREE-011 |

## U Learn

| ID | Method and endpoint | Purpose | Role | Request | Response | Permission check | Specific errors | Requirements |
|---|---|---|---|---|---|---|---|---|
| API-LRN-01 | `GET /learn/resources` | Search the catalogue | Signed in | q, category, page | resources, total | PUBLISHED only | 400, 401 | LEARN-001, LEARN-002 |
| API-LRN-02 | `GET /learn/categories` | List categories | Signed in | none | categories | None beyond sign-in | 401 | LEARN-002 |
| API-LRN-03 | `GET /learn/resources/{id}` | Read a resource | Signed in | none | resource, creator summary, saved flag | Drafts owner only | 401, 404 | LEARN-003, LEARN-004 |
| API-LRN-04 | `PUT /learn/resources/{id}/save` | Save; DELETE on the same path removes | Signed in | none | saved flag | Own saved item | 401, 404 | LEARN-005 |
| API-LRN-05 | `GET /me/saved-resources` | List saved resources | Signed in | page | resources | Own data | 401 | LEARN-005 |
| API-LRN-06 | `POST /learn/resources` | Create a resource | Signed in (ASM-10) | title, description, category, level, https link | resource | Allowed publisher | 400, 403 | LEARN-007, INT-003 |
| API-LRN-07 | `PATCH /learn/resources/{id}` | Edit, publish or archive | Owner | changed fields, status | resource | Ownership | 400, 403, 404 | LEARN-007 |
| API-LRN-08 | `GET /me/resources` | List own resources | Signed in | page | resources | Own data | 401 | LEARN-007 |

## Jobs

| ID | Method and endpoint | Purpose | Role | Request | Response | Permission check | Specific errors | Requirements |
|---|---|---|---|---|---|---|---|---|
| API-JOB-01 | `GET /jobs` | Search PUBLISHED jobs | Signed in | q, skill, location, page | jobs, total | PUBLISHED only | 400, 401 | JOB-001, JOB-002, INT-004 |
| API-JOB-02 | `GET /jobs/{id}` | Read a job | Signed in | none | job, saved flag, applied flag | Drafts owner only | 401, 404 | JOB-003 |
| API-JOB-03 | `PUT /jobs/{id}/save` | Save; DELETE on the same path removes | Signed in | none | saved flag | Own saved item | 401, 404 | JOB-004 |
| API-JOB-04 | `GET /me/saved-jobs` | List saved jobs | Signed in | page | jobs | Own data | 401 | JOB-004 |
| API-JOB-05 | `POST /jobs/{id}/applications` | Apply | Signed in | note, sharing confirmation | SUBMITTED application | Not job owner; job PUBLISHED | 400, 403, 404, 409 | JOB-005 |
| API-JOB-06 | `GET /me/applications` | List own applications | Signed in | status, page | applications | Own data | 401 | JOB-006 |
| API-JOB-07 | `GET /jobs/applications/{id}` | Read one application | Party | none | application | Applicant or job owner | 401, 404 | JOB-006, INT-005 |
| API-JOB-08 | `PATCH /jobs/applications/{id}` | Withdraw or set review status | Party | new status | application | Applicant withdraws; job owner reviews | 403, 404, 409 | JOB-006, JOB-008 |
| API-JOB-09 | `POST /jobs` | Create a DRAFT job | Recruiter | title, description, location, arrangement, skills | job | Recruiter role | 400, 403 | JOB-007 |
| API-JOB-10 | `PATCH /jobs/{id}` | Edit, publish or close | Owner | changed fields, status | job | Ownership | 400, 403, 404, 409 | JOB-007, JOB-009 |
| API-JOB-11 | `GET /me/jobs` | List own jobs | Recruiter | status, page | jobs | Own data | 401, 403 | JOB-009 |
| API-JOB-12 | `GET /jobs/{id}/applications` | List applicants | Owner | status, page | applications | Job ownership | 403, 404 | JOB-008 |

## U Chat

| ID | Method and endpoint | Purpose | Role | Request | Response | Permission check | Specific errors | Requirements |
|---|---|---|---|---|---|---|---|---|
| API-CHT-01 | `GET /chat/conversations` | List own conversations | Signed in | cursor | conversations | Participant | 401 | CHAT-001 |
| API-CHT-02 | `POST /chat/conversations` | Open or create a conversation | Signed in | recipient id, context type, context id | conversation (existing or new) | Contact rule ACR-05 | 400, 403, 404 | CHAT-004, CHAT-005, CHAT-006 |
| API-CHT-03 | `GET /chat/conversations/{id}/messages` | Read history or poll for new messages | Participant | before, after | messages | Participant | 401, 404 | CHAT-002, INT-005 |
| API-CHT-04 | `POST /chat/conversations/{id}/messages` | Send a message | Participant | text, client message id | stored message | Participant | 400, 404, 429 | CHAT-003 |

## Administration (only if Q-17 is approved)

| ID | Method and endpoint | Purpose | Role | Request | Response | Permission check | Specific errors | Requirements |
|---|---|---|---|---|---|---|---|---|
| API-ADM-01 | `GET /admin/users` | List users | Admin | q, status, page | users | Admin role | 401, 403 | ADMIN-002 |
| API-ADM-02 | `PATCH /admin/users/{id}/status` | Suspend or reinstate | Admin | status, reason | user | Admin role; not self | 400, 403, 404 | ADMIN-002 |
| API-ADM-03 | `PUT /admin/users/{id}/roles/{role}` | Grant; DELETE on the same path revokes | Admin | reason | role list | Admin role; not self | 403, 404 | ADMIN-003 |
