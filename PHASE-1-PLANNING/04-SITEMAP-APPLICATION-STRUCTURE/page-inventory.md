# Page Inventory and POC Priority Matrix

The inventory covers 68 pages, panels and controls. Several are deliberately combined in the POC (for example, Connection Requests is a tab of Connections), so the number of separate layouts to design is smaller. The list to design first is in [clickable-prototype-plan.md](../05-UI-UX-PLANNING/clickable-prototype-plan.md).

Page classifications are RECOMMENDATIONS for client review.

| Classification | Count |
|---|---|
| Required for POC | 35 |
| Optional for POC | 17 |
| Future MVP | 11 |
| Requires client confirmation | 5 |

## POC priority matrix

| Area | Required for POC | Optional for POC | Future MVP | Requires client confirmation |
|---|---|---|---|---|
| A. Public website | PG-PUB-01 | – | PG-PUB-02, PG-PUB-03, PG-PUB-04 | PG-PUB-05 |
| B. Authentication | PG-AUTH-01, PG-AUTH-02, PG-AUTH-03, PG-AUTH-06 | – | PG-AUTH-04, PG-AUTH-05 | – |
| C. Common platform | PG-COM-01, PG-COM-02, PG-COM-03, PG-COM-09 | PG-COM-04, PG-COM-05, PG-COM-06, PG-COM-07 | – | PG-COM-08 |
| D. U Connect | PG-CON-01, PG-CON-02, PG-CON-03, PG-CON-04, PG-CON-05, PG-CON-07, PG-CON-08 | PG-CON-06, PG-CON-09 | – | – |
| E. U Freelancing | PG-FRE-02, PG-FRE-03, PG-FRE-04, PG-FRE-06, PG-FRE-07, PG-FRE-08, PG-FRE-09, PG-FRE-11, PG-FRE-12 | PG-FRE-01, PG-FRE-05, PG-FRE-10 | – | – |
| F. U Learn | PG-LRN-01, PG-LRN-02, PG-LRN-03, PG-LRN-06 | PG-LRN-04, PG-LRN-05, PG-LRN-07 | – | – |
| G. Unified Job Dashboard | PG-JOB-01, PG-JOB-02, PG-JOB-03, PG-JOB-04 | PG-JOB-05, PG-JOB-06, PG-JOB-07, PG-JOB-08 | – | – |
| H. U Chat | PG-CHT-01, PG-CHT-02 | PG-CHT-03 | – | – |
| I. Administration | – | – | PG-ADM-04, PG-ADM-05, PG-ADM-06, PG-ADM-07, PG-ADM-08, PG-ADM-09 | PG-ADM-01, PG-ADM-02, PG-ADM-03 |

## Page details

### A. Public website

#### PG-PUB-01 – Landing Page

Explain the concept and lead visitors to register or sign in. Includes short Features and How It Works sections.

| Field | Detail |
|---|---|
| User roles | Visitor |
| Main components | Public header, module summary, non-production notice |
| Main actions | Register; Sign in |
| Data displayed | Static content |
| Navigates to | PG-AUTH-01, PG-AUTH-02 |
| Access | Public |
| POC priority | Required for POC |
| Requirements | PLAT-004, PLAT-008 |
| Journeys | JA, JC1, JC2 |

#### PG-PUB-02 – About the Platform

Describe the platform and its owner.

| Field | Detail |
|---|---|
| User roles | Visitor |
| Main components | Text content |
| Main actions | Register |
| Data displayed | Static content |
| Navigates to | PG-AUTH-01 |
| Access | Public |
| POC priority | Future MVP |
| Requirements | None in the brief; listed in the master prompt |
| Journeys | None |

#### PG-PUB-03 – Features

Describe the modules in depth.

| Field | Detail |
|---|---|
| User roles | Visitor |
| Main components | Module sections |
| Main actions | Register |
| Data displayed | Static content |
| Navigates to | PG-AUTH-01 |
| Access | Public |
| POC priority | Future MVP |
| Requirements | None in the brief; listed in the master prompt |
| Journeys | None |

#### PG-PUB-04 – How It Works

Explain use by role.

| Field | Detail |
|---|---|
| User roles | Visitor |
| Main components | Step list |
| Main actions | Register |
| Data displayed | Static content |
| Navigates to | PG-AUTH-01 |
| Access | Public |
| POC priority | Future MVP |
| Requirements | None in the brief; listed in the master prompt |
| Journeys | None |

#### PG-PUB-05 – Contact

Give contact information.

| Field | Detail |
|---|---|
| User roles | Visitor |
| Main components | Contact details |
| Main actions | Contact |
| Data displayed | Static content |
| Navigates to | PG-PUB-01 |
| Access | Public |
| POC priority | Requires client confirmation |
| Requirements | None in the brief; listed in the master prompt |
| Journeys | None |

### B. Authentication

#### PG-AUTH-01 – Registration

Create the single account.

| Field | Detail |
|---|---|
| User roles | Visitor |
| Main components | Form, password guidance, error summary |
| Main actions | Create account |
| Data displayed | None |
| Navigates to | PG-AUTH-03, PG-AUTH-02 |
| Access | Public |
| POC priority | Required for POC |
| Requirements | AUTH-001, AUTH-005 |
| Journeys | JA |

#### PG-AUTH-02 – Login

Sign in.

| Field | Detail |
|---|---|
| User roles | Visitor |
| Main components | Form, demo account note |
| Main actions | Sign in |
| Data displayed | None |
| Navigates to | PG-COM-01, PG-AUTH-01 |
| Access | Public |
| POC priority | Required for POC |
| Requirements | AUTH-002 |
| Journeys | JA |

#### PG-AUTH-03 – Demo Verification

Show contact verification with a demo code.

| Field | Detail |
|---|---|
| User roles | Pending user |
| Main components | Code field, Simulated label |
| Main actions | Verify |
| Data displayed | Masked contact, demo code |
| Navigates to | PG-AUTH-06 |
| Access | Pending account |
| POC priority | Required for POC |
| Requirements | AUTH-004, INT-002 |
| Journeys | JA |

#### PG-AUTH-04 – Forgot Password

Request a reset.

| Field | Detail |
|---|---|
| User roles | Visitor |
| Main components | Form |
| Main actions | Request reset |
| Data displayed | None |
| Navigates to | PG-AUTH-05 |
| Access | Public |
| POC priority | Future MVP |
| Requirements | AUTH-007 |
| Journeys | None |

#### PG-AUTH-05 – Password Reset

Set a new password.

| Field | Detail |
|---|---|
| User roles | Visitor with reset link |
| Main components | Form |
| Main actions | Save password |
| Data displayed | None |
| Navigates to | PG-AUTH-02 |
| Access | Valid reset token |
| POC priority | Future MVP |
| Requirements | AUTH-007 |
| Journeys | None |

#### PG-AUTH-06 – Account Onboarding

Collect name, headline, skills, interests and role choices.

| Field | Detail |
|---|---|
| User roles | New user |
| Main components | Stepper, form, skill picker, role choices |
| Main actions | Continue; Skip optional step; Finish |
| Data displayed | Skill and interest lists |
| Navigates to | PG-COM-01 |
| Access | Own account |
| POC priority | Required for POC |
| Requirements | USER-002, USER-003, USER-004 |
| Journeys | JA, X4 |

### C. Common platform

#### PG-COM-01 – Main Dashboard

One starting point across modules.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Welcome, quick actions, module shortcuts, recent activity |
| Main actions | Open module; Finish profile |
| Data displayed | Profile progress, recent items |
| Navigates to | PG-CON-01, PG-FRE-02, PG-LRN-01, PG-JOB-01, PG-CHT-01 |
| Access | Own data |
| POC priority | Required for POC |
| Requirements | PLAT-001, PLAT-002, PLAT-003, PLAT-004, PLAT-005, AUTH-003, AUTH-006, USER-003 |
| Journeys | JA, JC1, JC2, JE2, JF, X4 |

#### PG-COM-02 – My Profile

View own common profile.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Profile header, skills, roles, recent posts |
| Main actions | Edit profile |
| Data displayed | Own profile |
| Navigates to | PG-COM-03 |
| Access | Own data |
| POC priority | Required for POC |
| Requirements | USER-001 |
| Journeys | JA, X4 |

#### PG-COM-03 – Edit Profile

Change profile details, skills and interests.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Form, skill picker, availability (freelancers) |
| Main actions | Save |
| Data displayed | Own profile |
| Navigates to | PG-COM-02 |
| Access | Owner |
| POC priority | Required for POC |
| Requirements | USER-001, USER-002, FREE-011 |
| Journeys | JA, JC2, X4 |

#### PG-COM-04 – Skills and Interests

Focused editor for skills and interests. In the POC this is a section of Edit Profile.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Skill picker |
| Main actions | Save |
| Data displayed | Own skills, lists |
| Navigates to | PG-COM-02 |
| Access | Owner |
| POC priority | Optional for POC |
| Requirements | USER-002 |
| Journeys | JA |

#### PG-COM-05 – Notifications

List sample events.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Event list, Sample label |
| Main actions | Open item; Mark read |
| Data displayed | Own events |
| Navigates to | PG-CON-05, PG-FRE-09, PG-JOB-05 |
| Access | Own data |
| POC priority | Optional for POC |
| Requirements | PLAT-006 |
| Journeys | X2, X3 |

#### PG-COM-06 – Saved Items

Combine saved jobs and resources.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Tabs, item rows |
| Main actions | Open; Remove |
| Data displayed | Own saved items |
| Navigates to | PG-JOB-02, PG-LRN-03 |
| Access | Own data |
| POC priority | Optional for POC |
| Requirements | PLAT-007 |
| Journeys | X5 |

#### PG-COM-07 – Account Settings

View account details and sign out.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Settings sections |
| Main actions | Sign out |
| Data displayed | Own account |
| Navigates to | PG-COM-08 |
| Access | Owner |
| POC priority | Optional for POC |
| Requirements | USER-007 |
| Journeys | None |

#### PG-COM-08 – Privacy Settings

Choose profile visibility.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Option groups |
| Main actions | Save |
| Data displayed | Own preferences |
| Navigates to | PG-COM-07 |
| Access | Owner |
| POC priority | Requires client confirmation |
| Requirements | USER-006 |
| Journeys | None |

#### PG-COM-09 – Role Switcher

Change workspace. It is a control in the shell, not a full page.

| Field | Detail |
|---|---|
| User roles | Users with 2+ roles |
| Main components | Menu |
| Main actions | Select workspace |
| Data displayed | Own roles |
| Navigates to | PG-FRE-02, PG-FRE-06, PG-JOB-06 |
| Access | Own roles |
| POC priority | Required for POC |
| Requirements | USER-004, USER-005 |
| Journeys | JA, JC1, JC2, X4 |

### D. U Connect

#### PG-CON-01 – Activity Feed (Connect Dashboard)

Read and interact with posts. The feed is the module landing page.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Composer entry, post list, people suggestions |
| Main actions | Create post; React; Comment |
| Data displayed | Posts |
| Navigates to | PG-CON-07, PG-CON-08, PG-CON-03 |
| Access | Signed in |
| POC priority | Required for POC |
| Requirements | CON-001, CON-002, CON-003, CON-004 |
| Journeys | JB |

#### PG-CON-02 – Discover People

Find users.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Search, person rows |
| Main actions | Search; Open profile |
| Data displayed | Public profile fields |
| Navigates to | PG-CON-03 |
| Access | Signed in |
| POC priority | Required for POC |
| Requirements | CON-006 |
| Journeys | JB |

#### PG-CON-03 – User Profile

View another user's profile and act.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Profile header, skills, availability (freelancers), posts |
| Main actions | Connect; Follow; Message |
| Data displayed | Permitted profile fields |
| Navigates to | PG-CHT-02, PG-CON-04 |
| Access | Signed in |
| POC priority | Required for POC |
| Requirements | USER-001, CON-007, CON-008, CON-010, CON-012, FREE-011, CHAT-006, INT-005 |
| Journeys | JA, JB, JC2, JF, X2, X3, X4, X6 |

#### PG-CON-04 – Connections

List own connections.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Person rows, tabs |
| Main actions | Open profile; Message |
| Data displayed | Own connections |
| Navigates to | PG-CON-03, PG-CON-05 |
| Access | Own data |
| POC priority | Required for POC |
| Requirements | CON-008 |
| Journeys | JB |

#### PG-CON-05 – Connection Requests

Answer received requests; see sent ones. A tab of Connections.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Request rows |
| Main actions | Accept; Decline; Cancel |
| Data displayed | Own requests |
| Navigates to | PG-CON-03 |
| Access | Sender or recipient |
| POC priority | Required for POC |
| Requirements | CON-009 |
| Journeys | JB |

#### PG-CON-06 – Followers

List followers and following.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Person rows |
| Main actions | Open profile; Unfollow |
| Data displayed | Own follows |
| Navigates to | PG-CON-03 |
| Access | Own data |
| POC priority | Optional for POC |
| Requirements | CON-010 |
| Journeys | JB |

#### PG-CON-07 – Create Post

Write a post. Modal on desktop, full page on mobile.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Text area, link field, resource card |
| Main actions | Publish |
| Data displayed | Attached resource |
| Navigates to | PG-CON-01 |
| Access | Signed in |
| POC priority | Required for POC |
| Requirements | CON-002, CON-011, LEARN-006, INT-003 |
| Journeys | JB, JD, X1 |

#### PG-CON-08 – Post Details and Comments

Read one post and its comments.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Post, comment list, comment form |
| Main actions | Comment; React |
| Data displayed | Post, comments |
| Navigates to | PG-CON-03, PG-LRN-03 |
| Access | Signed in |
| POC priority | Required for POC |
| Requirements | CON-003, CON-004, CON-005 |
| Journeys | JB |

#### PG-CON-09 – Shared Resources

Filter the feed to shared learning.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Post list |
| Main actions | Open resource |
| Data displayed | Posts with resources |
| Navigates to | PG-LRN-03 |
| Access | Signed in |
| POC priority | Optional for POC |
| Requirements | CON-011 |
| Journeys | JB, JD, X1 |

### E. U Freelancing

#### PG-FRE-01 – Freelancing Dashboard

Summarise proposals, projects and availability.

| Field | Detail |
|---|---|
| User roles | Freelancer, Client |
| Main components | Summary rows, availability control |
| Main actions | Set availability; Create project |
| Data displayed | Own activity |
| Navigates to | PG-FRE-02, PG-FRE-06, PG-FRE-08 |
| Access | Own data |
| POC priority | Optional for POC |
| Requirements | USER-005, FREE-001, FREE-011 |
| Journeys | JC1, JC2, X4 |

#### PG-FRE-02 – Project Marketplace and Search

Find OPEN projects.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Search, filters, applied filter chips, project rows |
| Main actions | Search; Filter; Open |
| Data displayed | Open projects |
| Navigates to | PG-FRE-03 |
| Access | Signed in |
| POC priority | Required for POC |
| Requirements | FREE-001, FREE-003 |
| Journeys | JC1, JC2 |

#### PG-FRE-03 – Project Details

Understand a project and act.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Description, skills, client summary, proposal form |
| Main actions | Submit proposal; Contact client |
| Data displayed | One project |
| Navigates to | PG-FRE-08, PG-CHT-02, PG-CON-03 |
| Access | Signed in; drafts owner only |
| POC priority | Required for POC |
| Requirements | FREE-004, FREE-005, CHAT-004 |
| Journeys | JC2, JF, X2 |

#### PG-FRE-04 – Create Project

Enter and publish a project.

| Field | Detail |
|---|---|
| User roles | Client |
| Main components | Form, preview |
| Main actions | Publish; Save draft |
| Data displayed | Skill and category lists |
| Navigates to | PG-FRE-06, PG-FRE-03 |
| Access | Client role |
| POC priority | Required for POC |
| Requirements | FREE-002 |
| Journeys | JC1 |

#### PG-FRE-05 – Edit Project

Change a DRAFT or OPEN project. Reuses the create form.

| Field | Detail |
|---|---|
| User roles | Client |
| Main components | Form |
| Main actions | Save; Cancel project |
| Data displayed | One project |
| Navigates to | PG-FRE-03 |
| Access | Project owner |
| POC priority | Optional for POC |
| Requirements | FREE-002 |
| Journeys | JC1 |

#### PG-FRE-06 – My Projects (Client Workspace)

Manage own projects.

| Field | Detail |
|---|---|
| User roles | Client |
| Main components | Project rows, status tabs |
| Main actions | Create project; Open proposals |
| Data displayed | Own projects |
| Navigates to | PG-FRE-04, PG-FRE-07, PG-FRE-11 |
| Access | Project owner |
| POC priority | Required for POC |
| Requirements | FREE-006 |
| Journeys | JC1 |

#### PG-FRE-07 – Received Proposals

Compare proposals for one project.

| Field | Detail |
|---|---|
| User roles | Client |
| Main components | Proposal rows |
| Main actions | Open proposal |
| Data displayed | Proposals for own project |
| Navigates to | PG-FRE-09 |
| Access | Project owner |
| POC priority | Required for POC |
| Requirements | FREE-006, FREE-007 |
| Journeys | JC1 |

#### PG-FRE-08 – Submitted Proposals

Track own proposals.

| Field | Detail |
|---|---|
| User roles | Freelancer |
| Main components | Proposal rows, status |
| Main actions | Open; Withdraw |
| Data displayed | Own proposals |
| Navigates to | PG-FRE-09, PG-FRE-11 |
| Access | Proposal owner |
| POC priority | Required for POC |
| Requirements | FREE-005, FREE-008 |
| Journeys | JC2 |

#### PG-FRE-09 – Proposal Details

Read one proposal and decide.

| Field | Detail |
|---|---|
| User roles | Client, Freelancer |
| Main components | Proposal, freelancer summary |
| Main actions | Accept; Decline; Withdraw; Message |
| Data displayed | One proposal |
| Navigates to | PG-CON-03, PG-FRE-11, PG-CHT-02 |
| Access | Proposal owner or project owner |
| POC priority | Required for POC |
| Requirements | FREE-006, FREE-007, FREE-008, CHAT-004, INT-005 |
| Journeys | JC1, JC2, JF, X2, X3, X6 |

#### PG-FRE-10 – Freelancer Profile

Show freelance details. In the POC this is a section of User Profile.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Profile header, availability, skills |
| Main actions | Message |
| Data displayed | Permitted profile fields |
| Navigates to | PG-CHT-02 |
| Access | Signed in |
| POC priority | Optional for POC |
| Requirements | FREE-011 |
| Journeys | JC2 |

#### PG-FRE-11 – Engagement and Milestones

Follow simulated progress.

| Field | Detail |
|---|---|
| User roles | Client, Freelancer |
| Main components | Milestone list, status, demonstration notice |
| Main actions | Update milestone status; Message |
| Data displayed | One engagement |
| Navigates to | PG-FRE-12, PG-CHT-02 |
| Access | Engagement parties |
| POC priority | Required for POC |
| Requirements | FREE-009 |
| Journeys | JC1, JC2 |

#### PG-FRE-12 – Simulated Payment Status

Illustrate a payment concept. A panel within the engagement page.

| Field | Detail |
|---|---|
| User roles | Client, Freelancer |
| Main components | Status list, Simulated label |
| Main actions | None |
| Data displayed | Simulated status |
| Navigates to | PG-FRE-11 |
| Access | Engagement parties |
| POC priority | Required for POC |
| Requirements | PLAT-004, FREE-010, FREE-012, INT-001 |
| Journeys | JA, JC1, JC2 |

### F. U Learn

#### PG-LRN-01 – Learning Dashboard and Browse

Discover resources.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Search, category filter, resource cards |
| Main actions | Search; Open; Save |
| Data displayed | Published resources |
| Navigates to | PG-LRN-03, PG-LRN-02 |
| Access | Signed in |
| POC priority | Required for POC |
| Requirements | LEARN-001, LEARN-002 |
| Journeys | JD |

#### PG-LRN-02 – Learning Categories

Browse one category. A filtered view of Browse.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Category list, resource cards |
| Main actions | Open category |
| Data displayed | Categories |
| Navigates to | PG-LRN-03 |
| Access | Signed in |
| POC priority | Required for POC |
| Requirements | LEARN-002 |
| Journeys | JD |

#### PG-LRN-03 – Resource Details

Decide whether to use a resource.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Description, creator, external link or embed |
| Main actions | Open resource; Save; Share to U Connect |
| Data displayed | One resource |
| Navigates to | PG-CON-07, PG-LRN-07 |
| Access | Signed in; drafts owner only |
| POC priority | Required for POC |
| Requirements | CON-011, LEARN-003, LEARN-004, LEARN-005, LEARN-006, INT-003 |
| Journeys | JB, JD, X1, X5 |

#### PG-LRN-04 – Create Resource

Publish a link-based resource.

| Field | Detail |
|---|---|
| User roles | Any signed-in user (ASM-10) |
| Main components | Form |
| Main actions | Publish; Save draft |
| Data displayed | Categories |
| Navigates to | PG-LRN-05 |
| Access | Signed in |
| POC priority | Optional for POC |
| Requirements | LEARN-007 |
| Journeys | JD |

#### PG-LRN-05 – My Resources

Manage own resources.

| Field | Detail |
|---|---|
| User roles | Resource publishers |
| Main components | Resource rows |
| Main actions | Create; Edit; Archive |
| Data displayed | Own resources |
| Navigates to | PG-LRN-04, PG-LRN-03 |
| Access | Resource owner |
| POC priority | Optional for POC |
| Requirements | LEARN-007 |
| Journeys | JD |

#### PG-LRN-06 – Saved Resources

Return to saved content.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Resource rows |
| Main actions | Open; Remove |
| Data displayed | Own saved resources |
| Navigates to | PG-LRN-03 |
| Access | Own data |
| POC priority | Required for POC |
| Requirements | LEARN-005 |
| Journeys | JD, X5 |

#### PG-LRN-07 – Creator Information

Show who published a resource. A panel in Resource Details for the POC.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Creator summary |
| Main actions | Open profile |
| Data displayed | Permitted profile fields |
| Navigates to | PG-CON-03 |
| Access | Signed in |
| POC priority | Optional for POC |
| Requirements | LEARN-003 |
| Journeys | JD |

### G. Unified Job Dashboard

#### PG-JOB-01 – Job Dashboard, Browse and Search

Find jobs.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Search, filters, applied filter chips, job rows |
| Main actions | Search; Filter; Open; Save |
| Data displayed | Published jobs |
| Navigates to | PG-JOB-02 |
| Access | Signed in |
| POC priority | Required for POC |
| Requirements | JOB-001, JOB-002, JOB-010, INT-004 |
| Journeys | JE1 |

#### PG-JOB-02 – Job Details

Understand a job and act.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Description, skills, employer, application form |
| Main actions | Apply; Save; Message recruiter |
| Data displayed | One job |
| Navigates to | PG-JOB-04, PG-CHT-02 |
| Access | Signed in; drafts owner only |
| POC priority | Required for POC |
| Requirements | JOB-003, JOB-004, JOB-005, CHAT-005 |
| Journeys | JE1, JE2, JF, X3, X5 |

#### PG-JOB-03 – Saved Jobs

Return to saved jobs.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Job rows |
| Main actions | Open; Remove |
| Data displayed | Own saved jobs |
| Navigates to | PG-JOB-02 |
| Access | Own data |
| POC priority | Required for POC |
| Requirements | JOB-004 |
| Journeys | JE1, X5 |

#### PG-JOB-04 – My Applications

Track own applications.

| Field | Detail |
|---|---|
| User roles | Applicants |
| Main components | Application rows, status |
| Main actions | Open; Withdraw |
| Data displayed | Own applications |
| Navigates to | PG-JOB-05, PG-JOB-02 |
| Access | Applicant |
| POC priority | Required for POC |
| Requirements | JOB-005, JOB-006 |
| Journeys | JE1 |

#### PG-JOB-05 – Application Details

See what was shared and its status.

| Field | Detail |
|---|---|
| User roles | Applicants |
| Main components | Application summary |
| Main actions | Withdraw; Message recruiter |
| Data displayed | One application |
| Navigates to | PG-CHT-02 |
| Access | Applicant or job owner |
| POC priority | Optional for POC |
| Requirements | JOB-006, INT-005 |
| Journeys | JE1, JF, X2, X3, X6 |

#### PG-JOB-06 – Recruiter Dashboard and Listings

Manage own jobs.

| Field | Detail |
|---|---|
| User roles | Recruiter |
| Main components | Job rows, status tabs |
| Main actions | Create job; Close job |
| Data displayed | Own jobs |
| Navigates to | PG-JOB-07, PG-JOB-08 |
| Access | Job owner |
| POC priority | Optional for POC |
| Requirements | JOB-007, JOB-009 |
| Journeys | JE2 |

#### PG-JOB-07 – Create or Edit Job

Enter and publish a job.

| Field | Detail |
|---|---|
| User roles | Recruiter |
| Main components | Form, preview |
| Main actions | Publish; Save draft |
| Data displayed | Skill list |
| Navigates to | PG-JOB-06 |
| Access | Recruiter role; owner for edit |
| POC priority | Optional for POC |
| Requirements | JOB-007 |
| Journeys | JE2 |

#### PG-JOB-08 – View Applicants

Review applicants to one job.

| Field | Detail |
|---|---|
| User roles | Recruiter |
| Main components | Applicant rows, status control |
| Main actions | Set status; Message |
| Data displayed | Applications to own job |
| Navigates to | PG-CON-03, PG-CHT-02 |
| Access | Job owner |
| POC priority | Optional for POC |
| Requirements | JOB-008, CHAT-005 |
| Journeys | JE1, JE2, JF, X3 |

### H. U Chat

#### PG-CHT-01 – Conversation List (Chat Dashboard)

Find a conversation.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Conversation rows |
| Main actions | Open conversation |
| Data displayed | Own conversations |
| Navigates to | PG-CHT-02, PG-CHT-03 |
| Access | Participant |
| POC priority | Required for POC |
| Requirements | CHAT-001 |
| Journeys | JF |

#### PG-CHT-02 – Conversation View

Read and send messages.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Context header, message list, message field |
| Main actions | Send |
| Data displayed | Messages |
| Navigates to | PG-CON-03, PG-FRE-03, PG-JOB-02 |
| Access | Participant |
| POC priority | Required for POC |
| Requirements | CON-012, CHAT-002, CHAT-003, CHAT-004, CHAT-005, CHAT-006, CHAT-007, INT-005 |
| Journeys | JC2, JE1, JE2, JF, X2, X3, X6 |

#### PG-CHT-03 – New Conversation and User Search

Choose a connection to message.

| Field | Detail |
|---|---|
| User roles | All signed-in |
| Main components | Search, person rows |
| Main actions | Start conversation |
| Data displayed | Own connections |
| Navigates to | PG-CHT-02 |
| Access | Own connections |
| POC priority | Optional for POC |
| Requirements | CHAT-006 |
| Journeys | JF, X6 |

### I. Administration

#### PG-ADM-01 – Admin Dashboard

Entry to administration.

| Field | Detail |
|---|---|
| User roles | Admin |
| Main components | Section links |
| Main actions | Open section |
| Data displayed | Counts |
| Navigates to | PG-ADM-02 |
| Access | Admin role |
| POC priority | Requires client confirmation |
| Requirements | ADMIN-002 |
| Journeys | None |

#### PG-ADM-02 – User Management

View and suspend users.

| Field | Detail |
|---|---|
| User roles | Admin |
| Main components | User table |
| Main actions | Suspend; Reinstate |
| Data displayed | User accounts |
| Navigates to | PG-ADM-01 |
| Access | Admin role |
| POC priority | Requires client confirmation |
| Requirements | ADMIN-002 |
| Journeys | None |

#### PG-ADM-03 – Role Management

Grant restricted roles.

| Field | Detail |
|---|---|
| User roles | Admin |
| Main components | Role assignment form |
| Main actions | Grant; Revoke |
| Data displayed | Role assignments |
| Navigates to | PG-ADM-02 |
| Access | Admin role |
| POC priority | Requires client confirmation |
| Requirements | ADMIN-003 |
| Journeys | None |

#### PG-ADM-04 – Content Management

Review posts and comments.

| Field | Detail |
|---|---|
| User roles | Admin |
| Main components | Content table |
| Main actions | Remove |
| Data displayed | Reported content |
| Navigates to | PG-ADM-01 |
| Access | Admin role |
| POC priority | Future MVP |
| Requirements | ADMIN-004 |
| Journeys | None |

#### PG-ADM-05 – Project Oversight

Review projects.

| Field | Detail |
|---|---|
| User roles | Admin |
| Main components | Project table |
| Main actions | Remove |
| Data displayed | Projects |
| Navigates to | PG-ADM-01 |
| Access | Admin role |
| POC priority | Future MVP |
| Requirements | ADMIN-004 |
| Journeys | None |

#### PG-ADM-06 – Job Listing Oversight

Review jobs.

| Field | Detail |
|---|---|
| User roles | Admin |
| Main components | Job table |
| Main actions | Remove |
| Data displayed | Jobs |
| Navigates to | PG-ADM-01 |
| Access | Admin role |
| POC priority | Future MVP |
| Requirements | ADMIN-004 |
| Journeys | None |

#### PG-ADM-07 – Learning Resource Oversight

Review resources.

| Field | Detail |
|---|---|
| User roles | Admin |
| Main components | Resource table |
| Main actions | Remove |
| Data displayed | Resources |
| Navigates to | PG-ADM-01 |
| Access | Admin role |
| POC priority | Future MVP |
| Requirements | ADMIN-004 |
| Journeys | None |

#### PG-ADM-08 – Basic Reports

Show usage measures.

| Field | Detail |
|---|---|
| User roles | Admin |
| Main components | Tables |
| Main actions | Filter |
| Data displayed | Aggregates |
| Navigates to | PG-ADM-01 |
| Access | Admin role |
| POC priority | Future MVP |
| Requirements | ADMIN-006 |
| Journeys | None |

#### PG-ADM-09 – Audit Information

Inspect audit events.

| Field | Detail |
|---|---|
| User roles | Admin |
| Main components | Event table |
| Main actions | Filter |
| Data displayed | Audit events |
| Navigates to | PG-ADM-01 |
| Access | Admin role |
| POC priority | Future MVP |
| Requirements | ADMIN-005 |
| Journeys | JA |
