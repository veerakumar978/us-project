# Functional Requirements

This is the full list of what the platform must do, with the source and Phase 1 POC status of each item. It contains 82 requirements.

**Priority** applies within the planned release: Must (the demonstration fails without it), Should (important, can be reduced), Could (only if time allows).

**Decision class** follows the project rules. CONFIRMED means the original brief supports it. Items that appear only in the Phase 1 master prompt are marked RECOMMENDATION, because the brief is the primary source.

Acceptance criteria are referred to elsewhere as `AC-` plus the requirement ID, for example `AC-AUTH-001`.

| POC status | Count |
|---|---|
| In POC | 56 |
| In POC, simulated | 6 |
| Optional for POC | 8 |
| Future MVP | 7 |
| Client decision required | 5 |

| Decision class | Count |
|---|---|
| CONFIRMED | 57 |
| RECOMMENDATION | 14 |
| CLIENT DECISION REQUIRED | 8 |
| ASSUMPTION | 3 |

## 1. Common platform functionality

### PLAT-001 – Unified application shell

One signed-in shell with header, module switcher, profile menu and content area, shared by all five modules.

| Field | Detail |
|---|---|
| Business reason | The product must feel like one platform, not five applications. |
| User type | All signed-in users |
| Priority | Must |
| Dependencies | AUTH-002 |
| Expected behaviour | Changing module changes the content area and local menu only; identity, header and session stay the same. |
| Acceptance criteria | Given a signed-in user, when they open each of the five modules in turn, then they are never asked to sign in again and the header is identical. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §2, §3, §16 |

### PLAT-002 – Module switcher

A persistent control listing U Connect, U Freelancing, U Learn, Jobs and U Chat.

| Field | Detail |
|---|---|
| Business reason | The brief requires all modules to be visible and navigable from one interface. |
| User type | All signed-in users |
| Priority | Must |
| Dependencies | PLAT-001 |
| Expected behaviour | Each entry opens that module's landing page and marks the current module. |
| Acceptance criteria | Given any signed-in page, when the user opens the switcher, then all five modules are listed and reachable in one selection. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §6, §16 |

### PLAT-003 – Unified home dashboard

Landing page after sign-in with module shortcuts, recent activity, saved items and quick actions.

| Field | Detail |
|---|---|
| Business reason | Gives users one starting point across modules. |
| User type | All signed-in users |
| Priority | Must |
| Dependencies | AUTH-002, USER-001 |
| Expected behaviour | Shows content for the roles held; each block has its own empty state. |
| Acceptance criteria | Given a newly onboarded user, when onboarding ends, then the dashboard opens and shows five module shortcuts and useful empty states. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §4 Journey A |

### PLAT-004 – Demo and simulation labelling

Visible labels for demo data, simulated services and the non-production status of the POC.

| Field | Detail |
|---|---|
| Business reason | Prevents stakeholders mistaking a simulation for a finished feature. |
| User type | All users |
| Priority | Must |
| Dependencies | PLAT-001 |
| Expected behaviour | A persistent non-production notice appears in the shell; each simulated element carries a "Simulated" label. |
| Acceptance criteria | Given any screen with simulated behaviour, when it is displayed, then a text label (not colour alone) identifies it as simulated. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §10, §16 |

### PLAT-005 – Responsive web layout

All POC pages work in desktop, tablet and mobile browsers.

| Field | Detail |
|---|---|
| Business reason | Web-first delivery without native apps. |
| User type | All users |
| Priority | Must |
| Dependencies | None |
| Expected behaviour | Layouts adapt at the breakpoints in the responsive strategy. |
| Acceptance criteria | Given a viewport 320 CSS px wide, when any POC page is opened, then its main task can be completed without two-dimensional scrolling (data tables excepted). |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §6, §8 |

### PLAT-006 – In-app notifications (sample)

A list of sample events such as a new request or proposal update.

| Field | Detail |
|---|---|
| Business reason | Shows how modules would call users back. |
| User type | All signed-in users |
| Priority | Could |
| Dependencies | PLAT-001 |
| Expected behaviour | Events are simulated or created inside the application; nothing is sent by email, SMS or push. |
| Acceptance criteria | Given seeded events, when the user opens notifications, then events are listed newest first, link to their source and are labelled as samples. |
| POC status | Optional for POC |
| Decision class | CONFIRMED |
| Source | Brief §5, §6 |

### PLAT-007 – Saved items view

One view of saved jobs and saved learning resources.

| Field | Detail |
|---|---|
| Business reason | Makes the shared identity visible across modules. |
| User type | All signed-in users |
| Priority | Should |
| Dependencies | LEARN-005, JOB-004 |
| Expected behaviour | Lists the current user's items only, grouped by type. |
| Acceptance criteria | Given one saved job and one saved resource, when Saved Items opens, then both appear and link to their detail pages. |
| POC status | Optional for POC |
| Decision class | RECOMMENDATION |
| Source | Master prompt §4.2; built on Brief §3 |

### PLAT-008 – Responsive landing page

Public page explaining the concept with Register and Sign in actions.

| Field | Detail |
|---|---|
| Business reason | Gives the demonstration a clear starting point. |
| User type | Visitor |
| Priority | Should |
| Dependencies | None |
| Expected behaviour | Public; displays no user data. |
| Acceptance criteria | Given a visitor, when the landing page opens, then the five modules, the non-production notice and both entry actions are visible. |
| POC status | In POC |
| Decision class | RECOMMENDATION |
| Source | Master prompt §4.2 |

## 2. Authentication and user identity

### AUTH-001 – Demo registration

Create one account from name, email and password.

| Field | Detail |
|---|---|
| Business reason | One account is the foundation of the platform. |
| User type | Visitor |
| Priority | Must |
| Dependencies | None |
| Expected behaviour | Validates input on the server, creates one user in PENDING_VERIFICATION state and moves to verification. |
| Acceptance criteria | Given an unused email and valid input, when the visitor submits, then exactly one account is created and the verification step opens. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §4 Journey A, §8 |

### AUTH-002 – Sign in

Sign in with registered or seeded demo credentials.

| Field | Detail |
|---|---|
| Business reason | Needed to reach a common identity. |
| User type | Registered user |
| Priority | Must |
| Dependencies | AUTH-001 |
| Expected behaviour | Starts a session; a failure message does not reveal whether the email exists. |
| Acceptance criteria | Given valid credentials, when submitted, then the dashboard opens; given invalid credentials, then one generic error appears. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §5, §6 |

### AUTH-003 – Sign out

End the current session.

| Field | Detail |
|---|---|
| Business reason | Basic account safety, especially on shared demo devices. |
| User type | All signed-in users |
| Priority | Must |
| Dependencies | AUTH-002 |
| Expected behaviour | Invalidates the session on the server and returns to the landing page. |
| Acceptance criteria | Given a signed-out user, when they use the browser Back button and act, then the server rejects the request. |
| POC status | In POC |
| Decision class | RECOMMENDATION |
| Source | Implied by Brief §6 |

### AUTH-004 – Demo contact verification

Simulated verification of a contact method.

| Field | Detail |
|---|---|
| Business reason | Shows the intended flow without a messaging provider. |
| User type | Visitor |
| Priority | Must |
| Dependencies | AUTH-001, INT-002 |
| Expected behaviour | A clearly labelled demo code is used; no message is sent. |
| Acceptance criteria | Given a pending account, when the correct demo code is entered, then the account becomes ACTIVE; a wrong code shows an error and leaves the status unchanged. |
| POC status | In POC, simulated |
| Decision class | CONFIRMED |
| Source | Brief §4 Journey A |

### AUTH-005 – Duplicate account prevention

One email maps to one account.

| Field | Detail |
|---|---|
| Business reason | Protects the one-identity rule. |
| User type | Visitor |
| Priority | Must |
| Dependencies | AUTH-001 |
| Expected behaviour | Emails are compared case-insensitively; a duplicate creates no account and the visitor is directed to sign in. |
| Acceptance criteria | Given an existing email in different letter case, when registration is attempted, then no second account is created. |
| POC status | In POC |
| Decision class | RECOMMENDATION |
| Source | Supports Brief §2 |

### AUTH-006 – Role-based access control

Server-side checks of role and ownership on every protected action.

| Field | Detail |
|---|---|
| Business reason | Protects private resources across modules. |
| User type | All signed-in users |
| Priority | Must |
| Dependencies | AUTH-002, USER-004 |
| Expected behaviour | Requests without permission are refused by the server even when the screen hides the action. |
| Acceptance criteria | Given a user without the Recruiter role, when they call the create-job service directly, then it is refused and no record is created. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §6, §10 |

### AUTH-007 – Password reset

Recover access through a verified contact method.

| Field | Detail |
|---|---|
| Business reason | Needed for real users, not for a controlled demo. |
| User type | Registered user |
| Priority | Could |
| Dependencies | AUTH-001, INT-002 |
| Expected behaviour | Sends a time-limited link through an approved provider. |
| Acceptance criteria | To be written once an identity and messaging provider is approved. |
| POC status | Future MVP |
| Decision class | RECOMMENDATION |
| Source | Master prompt §4.2 |

## 3. User profile

### USER-001 – Common profile

One profile (name, headline, summary, location, skills, interests) used by every module.

| Field | Detail |
|---|---|
| Business reason | Avoids repeated profile creation. |
| User type | All signed-in users |
| Priority | Must |
| Dependencies | AUTH-001 |
| Expected behaviour | All modules read the same profile; changes appear everywhere. |
| Acceptance criteria | Given a changed headline, when the profile is opened from a post, proposal or application, then the new headline appears. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §2, §5 |

### USER-002 – Skills and interests

Select skills and interests from a controlled list.

| Field | Detail |
|---|---|
| Business reason | Shared vocabulary connects people, projects, jobs and learning. |
| User type | All signed-in users |
| Priority | Must |
| Dependencies | USER-001 |
| Expected behaviour | Stored once per user and editable later. |
| Acceptance criteria | Given onboarding, when the user selects three skills and finishes, then those skills appear on their profile. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §4 Journey A, §7 |

### USER-003 – Resumable onboarding

Optional profile steps can be skipped and completed later.

| Field | Detail |
|---|---|
| Business reason | Reduces drop-off and avoids forcing data entry. |
| User type | All signed-in users |
| Priority | Should |
| Dependencies | USER-001 |
| Expected behaviour | Progress is saved by step; a missing profile name blocks completion. |
| Acceptance criteria | Given a user who leaves after step 1, when they sign in again, then onboarding resumes at step 2. |
| POC status | In POC |
| Decision class | RECOMMENDATION |
| Source | Supports Brief §4 |

### USER-004 – Multiple roles on one account

One user may hold several roles.

| Field | Detail |
|---|---|
| Business reason | Users move between networking, freelancing, learning and jobs. |
| User type | All signed-in users |
| Priority | Must |
| Dependencies | AUTH-001 |
| Expected behaviour | Roles are assignments on one user ID, never separate accounts. |
| Acceptance criteria | Given a user with Freelancer and Client roles, when they use both workspaces, then both show the same user and profile. |
| POC status | In POC |
| Decision class | ASSUMPTION |
| Source | Brief §2, §3; §12 Q5 still open |

### USER-005 – Workspace switching

Switch between workspaces such as Freelancer and Client without signing out.

| Field | Detail |
|---|---|
| Business reason | Makes multi-role use understandable. |
| User type | Users with two or more roles |
| Priority | Must |
| Dependencies | USER-004 |
| Expected behaviour | Changes the default view and menu; never grants a permission. |
| Acceptance criteria | Given a user with both roles, when they switch to Client, then the Client workspace opens in the same session. |
| POC status | In POC |
| Decision class | ASSUMPTION |
| Source | Brief §3 Module 2; §12 Q5 still open |

### USER-006 – Profile visibility settings

Control who sees profile fields.

| Field | Detail |
|---|---|
| Business reason | Users expect control over personal information. |
| User type | All signed-in users |
| Priority | Should |
| Dependencies | USER-001 |
| Expected behaviour | The POC uses one fixed rule (signed-in users only); choices arrive in the MVP. |
| Acceptance criteria | To be written after the client decides on visibility options. |
| POC status | Client decision required |
| Decision class | CLIENT DECISION REQUIRED |
| Source | Brief §10 |

### USER-007 – Account deactivation and deletion

Close an account and apply data-deletion rules.

| Field | Detail |
|---|---|
| Business reason | Privacy expectation and possible legal duty. |
| User type | All signed-in users |
| Priority | Should |
| Dependencies | USER-001 |
| Expected behaviour | Follows approved retention and deletion rules. |
| Acceptance criteria | To be written after the retention decision. |
| POC status | Future MVP |
| Decision class | CLIENT DECISION REQUIRED |
| Source | Brief §10 |

## 4. U Connect

### CON-001 – Activity feed

Paged list of posts, newest first.

| Field | Detail |
|---|---|
| Business reason | Core experience of the social module. |
| User type | All signed-in users |
| Priority | Must |
| Dependencies | USER-001 |
| Expected behaviour | Shows author, time, text, link preview, reaction and comment counts. |
| Acceptance criteria | Given seeded posts, when the feed opens, then posts appear newest first and more load on request. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §3, §8 |

### CON-002 – Create a post

Publish a text post with an optional external link.

| Field | Detail |
|---|---|
| Business reason | Lets users share information. |
| User type | All signed-in users |
| Priority | Must |
| Dependencies | CON-001 |
| Expected behaviour | The author owns the post; empty posts are refused. |
| Acceptance criteria | Given valid text, when Publish is selected, then the post appears at the top of the author's feed. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §4 Journey B |

### CON-003 – Edit or delete own post

The author can correct or remove a post.

| Field | Detail |
|---|---|
| Business reason | Basic content ownership. |
| User type | Post author |
| Priority | Should |
| Dependencies | CON-002 |
| Expected behaviour | Edited posts show "Edited"; deleted posts disappear from the feed. |
| Acceptance criteria | Given another user's post, when a non-author attempts deletion, then the server refuses. |
| POC status | Optional for POC |
| Decision class | RECOMMENDATION |
| Source | Brief §7 ownership rule |

### CON-004 – React to a post

Add or remove one reaction.

| Field | Detail |
|---|---|
| Business reason | Basic interaction. |
| User type | All signed-in users |
| Priority | Must |
| Dependencies | CON-001 |
| Expected behaviour | One reaction per user per post; selecting again removes it. |
| Acceptance criteria | Given a post without my reaction, when I react twice, then the count returns to its original value. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §3 |

### CON-005 – Comment on a post

Add a text comment.

| Field | Detail |
|---|---|
| Business reason | Basic interaction. |
| User type | All signed-in users |
| Priority | Must |
| Dependencies | CON-001 |
| Expected behaviour | Comments show author and time, oldest first. |
| Acceptance criteria | Given a valid comment, when submitted, then it appears and the count rises by one. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §3 |

### CON-006 – Discover people

Search users by name, headline or skill.

| Field | Detail |
|---|---|
| Business reason | Users need to find others to connect with. |
| User type | All signed-in users |
| Priority | Must |
| Dependencies | USER-001 |
| Expected behaviour | Returns active users only and never exposes email addresses. |
| Acceptance criteria | Given a seeded name, when searched, then the matching profile is listed. |
| POC status | In POC |
| Decision class | RECOMMENDATION |
| Source | Supports Brief §4 Journey B |

### CON-007 – View another profile

Open another user's common profile.

| Field | Detail |
|---|---|
| Business reason | Needed before connecting, hiring or messaging. |
| User type | All signed-in users |
| Priority | Must |
| Dependencies | USER-001 |
| Expected behaviour | Shows permitted fields and actions suited to the relationship. |
| Acceptance criteria | Given a non-connected user, when the profile opens, then Connect is offered and private data is absent. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §4 Journey B |

### CON-008 – Send a connection request

Ask another user to connect.

| Field | Detail |
|---|---|
| Business reason | Creates the professional network. |
| User type | All signed-in users |
| Priority | Must |
| Dependencies | CON-007 |
| Expected behaviour | One pending request per pair; self-requests are refused. |
| Acceptance criteria | Given no existing link, when Connect is selected, then the state becomes Pending for both users. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §4 Journey B |

### CON-009 – Accept or decline a request

The recipient answers a pending request.

| Field | Detail |
|---|---|
| Business reason | A connection requires consent. |
| User type | Request recipient |
| Priority | Must |
| Dependencies | CON-008 |
| Expected behaviour | Accept creates one connection; decline creates none. |
| Acceptance criteria | Given a pending request, when the recipient accepts, then both users see each other as connections. |
| POC status | In POC |
| Decision class | RECOMMENDATION |
| Source | Completes Brief §4 Journey B |

### CON-010 – Follow a user

One-way follow without approval.

| Field | Detail |
|---|---|
| Business reason | Named as connections/followers in the brief. |
| User type | All signed-in users |
| Priority | Could |
| Dependencies | CON-007 |
| Expected behaviour | Follow gives no additional access. |
| Acceptance criteria | Given a followed user, when Followers opens, then the relationship is listed. |
| POC status | Optional for POC |
| Decision class | CONFIRMED |
| Source | Brief §3, §7 |

### CON-011 – Share learning or video link

Post a U Learn resource or external YouTube link.

| Field | Detail |
|---|---|
| Business reason | Joins learning and networking. |
| User type | All signed-in users |
| Priority | Must |
| Dependencies | CON-002, LEARN-003 |
| Expected behaviour | Internal resources appear as cards; YouTube appears as a link or approved embed. |
| Acceptance criteria | Given a shared resource, when another user selects its card, then the resource detail page opens. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §3, §4 Journeys B and D |

### CON-012 – Report and block

Report content and block users.

| Field | Detail |
|---|---|
| Business reason | Needed for safety before any public launch. |
| User type | All signed-in users |
| Priority | Should |
| Dependencies | CON-001 |
| Expected behaviour | Blocking stops new contact in both directions. |
| Acceptance criteria | To be written with the client's safety policy. |
| POC status | Future MVP |
| Decision class | CLIENT DECISION REQUIRED |
| Source | Brief §10 |

## 5. U Freelancing

### FREE-001 – Freelancing workspace entry

Clear switch into the freelancing workspace.

| Field | Detail |
|---|---|
| Business reason | The brief asks for a clear toggle. |
| User type | Freelancer, Client |
| Priority | Must |
| Dependencies | USER-005 |
| Expected behaviour | Opens the marketplace for freelancers and My Projects for clients. |
| Acceptance criteria | Given a signed-in user, when U Freelancing is selected, then the workspace for the active role opens. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §3 Module 2 |

### FREE-002 – Create and publish a project

Client enters title, description, category, skills and optional budget note.

| Field | Detail |
|---|---|
| Business reason | Creates marketplace supply. |
| User type | Client |
| Priority | Must |
| Dependencies | USER-004 |
| Expected behaviour | Saved as DRAFT; publishing changes it to OPEN. |
| Acceptance criteria | Given the required fields, when Publish is selected, then the project is OPEN and visible in the marketplace. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §4 Journey C |

### FREE-003 – Browse and search projects

List OPEN projects with keyword, category and skill filters.

| Field | Detail |
|---|---|
| Business reason | Lets freelancers discover work. |
| User type | Freelancer |
| Priority | Must |
| Dependencies | FREE-002 |
| Expected behaviour | Results show applied filters and a result count. |
| Acceptance criteria | Given a skill filter, when applied, then every result has that skill and the filter can be removed. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §4 Journey C, §5 |

### FREE-004 – View project details

Full description, skills, client summary and actions.

| Field | Detail |
|---|---|
| Business reason | Informs the decision to propose. |
| User type | All signed-in users |
| Priority | Must |
| Dependencies | FREE-003 |
| Expected behaviour | Actions depend on role, ownership and project status. |
| Acceptance criteria | Given a DRAFT project, when a non-owner opens its address, then it is reported as not found. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §4 Journey C |

### FREE-005 – Submit a proposal

Freelancer sends a message, approach and optional estimate.

| Field | Detail |
|---|---|
| Business reason | Core marketplace transaction. |
| User type | Freelancer |
| Priority | Must |
| Dependencies | FREE-004 |
| Expected behaviour | One active proposal per freelancer per project; owners cannot propose to themselves. |
| Acceptance criteria | Given an OPEN project, when a valid proposal is sent, then its status is SUBMITTED and only the freelancer and project owner can read it. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §4 Journey C, §8 |

### FREE-006 – Review received proposals

Client lists and opens proposals for own projects.

| Field | Detail |
|---|---|
| Business reason | Supports selection. |
| User type | Client (project owner) |
| Priority | Must |
| Dependencies | FREE-005 |
| Expected behaviour | Links to the common profile of each freelancer. |
| Acceptance criteria | Given a project owned by another client, when its proposals are requested, then the server refuses. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §3 Module 2, §10 |

### FREE-007 – Accept or decline a proposal

Client records a decision.

| Field | Detail |
|---|---|
| Business reason | Completes the simulated engagement. |
| User type | Client (project owner) |
| Priority | Should |
| Dependencies | FREE-006 |
| Expected behaviour | Accepting creates one engagement and moves the project to IN_PROGRESS; it is not a legal contract. |
| Acceptance criteria | Given an accepted proposal, when either party opens the project, then both see IN_PROGRESS and the demonstration notice. |
| POC status | In POC |
| Decision class | RECOMMENDATION |
| Source | Supports simulated status in Brief §4 Journey C |

### FREE-008 – Track proposal status

Freelancer sees submitted proposals and their status.

| Field | Detail |
|---|---|
| Business reason | Gives feedback after submission. |
| User type | Freelancer |
| Priority | Must |
| Dependencies | FREE-005 |
| Expected behaviour | SUBMITTED proposals may be withdrawn. |
| Acceptance criteria | Given a declined proposal, when the freelancer opens the list, then it shows Declined. |
| POC status | In POC |
| Decision class | RECOMMENDATION |
| Source | Supports Brief §4 Journey C |

### FREE-009 – Milestones and project status

Show seeded or client-entered milestones and progress.

| Field | Detail |
|---|---|
| Business reason | Shows how work is managed. |
| User type | Client, Freelancer in the engagement |
| Priority | Must |
| Dependencies | FREE-007 |
| Expected behaviour | Visible to the two parties only. |
| Acceptance criteria | Given an engagement, when either party opens it, then the same milestones and statuses appear. |
| POC status | In POC, simulated |
| Decision class | CONFIRMED |
| Source | Brief §3 Module 2, §4 Journey C |

### FREE-010 – Payment status placeholder

Non-transactional display of a payment concept.

| Field | Detail |
|---|---|
| Business reason | Shows the idea without financial activity. |
| User type | Client, Freelancer in the engagement |
| Priority | Must |
| Dependencies | FREE-009, INT-001 |
| Expected behaviour | Collects no card, bank or tax data and moves no money. |
| Acceptance criteria | Given the payment panel, when displayed, then it says "Simulated - no money is moved" and contains no payment input field. |
| POC status | In POC, simulated |
| Decision class | CONFIRMED |
| Source | Brief §3 Module 2, §4 Journey C |

### FREE-011 – Freelancer availability

Set an availability status.

| Field | Detail |
|---|---|
| Business reason | Helps clients judge fit. |
| User type | Freelancer |
| Priority | Should |
| Dependencies | USER-004 |
| Expected behaviour | Proposed values: Available, Partly available, Not available. |
| Acceptance criteria | Given a changed status, when a client opens the freelancer profile, then the new status appears. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §3 Module 2; values are ASM-09, §12 Q4 open |

### FREE-012 – Real payments, escrow and payouts

Collect and release real funds.

| Field | Detail |
|---|---|
| Business reason | Possible commercial model. |
| User type | Client, Freelancer |
| Priority | Could |
| Dependencies | INT-001 |
| Expected behaviour | None in Phase 1. |
| Acceptance criteria | To be written after business, provider and compliance decisions. |
| POC status | Client decision required |
| Decision class | CLIENT DECISION REQUIRED |
| Source | Brief §8, §11 |

## 6. U Learn

### LEARN-001 – Browse learning resources

Catalogue of resource cards.

| Field | Detail |
|---|---|
| Business reason | Core discovery experience. |
| User type | All signed-in users |
| Priority | Must |
| Dependencies | PLAT-001 |
| Expected behaviour | Cards show title, type, category, level and creator. |
| Acceptance criteria | Given seeded resources, when U Learn opens, then published resources are listed and drafts are not. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §3 Module 3, §8 |

### LEARN-002 – Categories and search

Filter by category and keyword.

| Field | Detail |
|---|---|
| Business reason | Shortens discovery. |
| User type | All signed-in users |
| Priority | Must |
| Dependencies | LEARN-001 |
| Expected behaviour | Filters combine and can be cleared. |
| Acceptance criteria | Given a category, when selected, then only its resources are shown. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §3 Module 3, §5 |

### LEARN-003 – Resource details

Description, creator, category and source link.

| Field | Detail |
|---|---|
| Business reason | Informs the learner before leaving the platform. |
| User type | All signed-in users |
| Priority | Must |
| Dependencies | LEARN-001 |
| Expected behaviour | External links are identified as external. |
| Acceptance criteria | Given a resource, when its details open, then creator, category and external source are visible. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §4 Journey D |

### LEARN-004 – External video links

Open or embed an external YouTube video.

| Field | Detail |
|---|---|
| Business reason | Provides video without hosting. |
| User type | All signed-in users |
| Priority | Must |
| Dependencies | LEARN-003 |
| Expected behaviour | Only allow-listed hosts can be embedded; a plain link is always available. |
| Acceptance criteria | Given an unavailable embed, when the page loads, then the user can still open the external link. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §3 Modules 1 and 3 |

### LEARN-005 – Save a resource

Save and unsave.

| Field | Detail |
|---|---|
| Business reason | Lets learners return later. |
| User type | All signed-in users |
| Priority | Must |
| Dependencies | LEARN-003 |
| Expected behaviour | The saved list is private to the user. |
| Acceptance criteria | Given a saved resource, when Saved Resources opens, then it is listed once. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §4 Journey D |

### LEARN-006 – Share a resource to U Connect

Create a feed post from a resource.

| Field | Detail |
|---|---|
| Business reason | The clearest cross-module hand-off in the brief. |
| User type | All signed-in users |
| Priority | Must |
| Dependencies | LEARN-003, CON-002 |
| Expected behaviour | Opens the composer with the resource attached; the user confirms before publishing. |
| Acceptance criteria | Given a resource, when shared and published, then a post with its card appears in the feed. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §4 Journey D, §16 |

### LEARN-007 – Publish a resource

Submit title, description, category and external link.

| Field | Detail |
|---|---|
| Business reason | Lets the catalogue grow. |
| User type | Any signed-in user (ASM-10) |
| Priority | Should |
| Dependencies | LEARN-001 |
| Expected behaviour | The publisher owns the resource; file upload is not offered. |
| Acceptance criteria | Given valid fields and an https link, when published, then the resource appears in the catalogue. |
| POC status | Optional for POC |
| Decision class | CONFIRMED |
| Source | Brief §3 Module 3; publisher rule open (Q-14) |

### LEARN-008 – Full LMS functions

Assessments, certificates, revenue sharing.

| Field | Detail |
|---|---|
| Business reason | Possible future product direction. |
| User type | Learner, creator |
| Priority | Could |
| Dependencies | LEARN-001 |
| Expected behaviour | None in Phase 1. |
| Acceptance criteria | Not applicable to the POC. |
| POC status | Future MVP |
| Decision class | CONFIRMED |
| Source | Brief §3 Module 3 (excluded unless approved) |

## 7. Unified Job Dashboard

### JOB-001 – Browse job listings

List PUBLISHED jobs.

| Field | Detail |
|---|---|
| Business reason | Core job discovery. |
| User type | All signed-in users |
| Priority | Must |
| Dependencies | PLAT-001 |
| Expected behaviour | Shows title, employer, location, work arrangement and skills. |
| Acceptance criteria | Given seeded jobs, when the dashboard opens, then only PUBLISHED jobs are listed and all are marked as demo data. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §3 Module 4 |

### JOB-002 – Search and filter jobs

Filter by role keyword, skills and location.

| Field | Detail |
|---|---|
| Business reason | Named explicitly in the brief. |
| User type | All signed-in users |
| Priority | Must |
| Dependencies | JOB-001 |
| Expected behaviour | Different filters combine with AND; several skills combine with OR. |
| Acceptance criteria | Given role, skill and location filters, when applied together, then every result meets all three. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §3 Module 4, §4 Journey E |

### JOB-003 – View job details

Full job description and actions.

| Field | Detail |
|---|---|
| Business reason | Informs save, apply and contact decisions. |
| User type | All signed-in users |
| Priority | Must |
| Dependencies | JOB-001 |
| Expected behaviour | A CLOSED job explains that applications have ended. |
| Acceptance criteria | Given a CLOSED job, when opened, then Apply is unavailable and the reason is given in text. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §3 Module 4 |

### JOB-004 – Save a job

Save and unsave.

| Field | Detail |
|---|---|
| Business reason | Lets seekers compare and return. |
| User type | All signed-in users |
| Priority | Must |
| Dependencies | JOB-003 |
| Expected behaviour | The saved list is private to the user. |
| Acceptance criteria | Given a saved job, when Saved Jobs opens, then it is listed once. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §4 Journey E |

### JOB-005 – Submit a basic application

Send the common profile and a short note.

| Field | Detail |
|---|---|
| Business reason | Demonstrates the application flow. |
| User type | Any signed-in user except the job owner |
| Priority | Must |
| Dependencies | JOB-003, USER-001 |
| Expected behaviour | One active application per user per job; the user confirms which data is shared. |
| Acceptance criteria | Given a PUBLISHED job, when the user confirms, then one SUBMITTED application exists and only the applicant and job owner can read it. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §3 Module 4, §8 |

### JOB-006 – Track application status

Applicant sees own applications and status.

| Field | Detail |
|---|---|
| Business reason | Gives feedback after applying. |
| User type | Applicant |
| Priority | Should |
| Dependencies | JOB-005 |
| Expected behaviour | SUBMITTED and IN_REVIEW applications can be withdrawn. |
| Acceptance criteria | Given a status change, when the applicant opens My Applications, then the new status appears. |
| POC status | In POC |
| Decision class | RECOMMENDATION |
| Source | Master prompt §4 Module 4 |

### JOB-007 – Create and publish a job

Recruiter posts a job.

| Field | Detail |
|---|---|
| Business reason | Represents the employer perspective. |
| User type | Recruiter |
| Priority | Should |
| Dependencies | USER-004 |
| Expected behaviour | Saved as DRAFT; publishing makes it searchable. |
| Acceptance criteria | Given a Recruiter, when a valid job is published, then it can be found in job search. |
| POC status | Optional for POC |
| Decision class | CONFIRMED |
| Source | Brief §3 Module 4 ("can be represented") |

### JOB-008 – Review applicants

Recruiter views applicants to own jobs and sets a status.

| Field | Detail |
|---|---|
| Business reason | Completes the hiring perspective. |
| User type | Recruiter (job owner) |
| Priority | Should |
| Dependencies | JOB-005, JOB-007 |
| Expected behaviour | Shows only what the applicant agreed to share. |
| Acceptance criteria | Given another recruiter's job, when its applicants are requested, then the server refuses. |
| POC status | Optional for POC |
| Decision class | CONFIRMED |
| Source | Brief §3 Module 4, §10 |

### JOB-009 – Manage job listings

Edit and close own jobs.

| Field | Detail |
|---|---|
| Business reason | Keeps listings accurate. |
| User type | Recruiter (job owner) |
| Priority | Should |
| Dependencies | JOB-007 |
| Expected behaviour | Closing stops new applications and keeps existing ones. |
| Acceptance criteria | Given a closed job, when a user tries to apply through the service, then it is refused. |
| POC status | Optional for POC |
| Decision class | CONFIRMED |
| Source | Brief §3 Module 4 |

### JOB-010 – External job feeds

Import jobs from licensed providers.

| Field | Detail |
|---|---|
| Business reason | Could increase supply. |
| User type | System |
| Priority | Could |
| Dependencies | INT-004 |
| Expected behaviour | None in Phase 1; scraping is excluded. |
| Acceptance criteria | To be written after licence and provider approval. |
| POC status | Client decision required |
| Decision class | CLIENT DECISION REQUIRED |
| Source | Brief §8, §11, §12 Q7 |

## 8. U Chat

### CHAT-001 – Conversation list

List the user's one-to-one conversations.

| Field | Detail |
|---|---|
| Business reason | Entry point to messaging. |
| User type | All signed-in users |
| Priority | Must |
| Dependencies | PLAT-001 |
| Expected behaviour | Most recent first with the other person's name and context. |
| Acceptance criteria | Given two conversations, when a new message arrives in the older one, then it moves to the top after refresh. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §3 Module 5 |

### CHAT-002 – View message history

Show the messages of one conversation.

| Field | Detail |
|---|---|
| Business reason | Named explicitly in the brief. |
| User type | Conversation participant |
| Priority | Must |
| Dependencies | CHAT-001 |
| Expected behaviour | Messages show sender and time; older messages load on request. |
| Acceptance criteria | Given a non-participant, when they request the conversation, then the server reports not found. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §3 Module 5 |

### CHAT-003 – Send a message

Send and store a text message.

| Field | Detail |
|---|---|
| Business reason | Core messaging action. |
| User type | Conversation participant |
| Priority | Must |
| Dependencies | CHAT-002 |
| Expected behaviour | Stored before being shown as sent; on failure the text is kept for retry. |
| Acceptance criteria | Given two participants, when one sends a message, then the other sees it after the next poll and it remains after reload. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §3 Module 5, §6 |

### CHAT-004 – Start chat from a project

Contact the project owner, or the proposer, from project context.

| Field | Detail |
|---|---|
| Business reason | Cross-module hand-off in the brief. |
| User type | Freelancer, Client |
| Priority | Must |
| Dependencies | FREE-004, CHAT-003 |
| Expected behaviour | Opens the existing conversation for the same pair and project, or creates one. |
| Acceptance criteria | Given an OPEN project, when Contact is selected twice, then one conversation exists and shows the project title. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §4 Journey E, §16 |

### CHAT-005 – Start chat from a job

Contact the recruiter from job context.

| Field | Detail |
|---|---|
| Business reason | Cross-module hand-off in the brief. |
| User type | Job seeker, Recruiter |
| Priority | Must |
| Dependencies | JOB-003, CHAT-003 |
| Expected behaviour | Opens the existing conversation for the same pair and job, or creates one. |
| Acceptance criteria | Given a PUBLISHED job, when Message recruiter is selected, then a conversation opens showing the job title. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §4 Journey E, §16 |

### CHAT-006 – Start chat with a connection

Message an accepted connection from a profile.

| Field | Detail |
|---|---|
| Business reason | Covers networking use. |
| User type | All signed-in users |
| Priority | Should |
| Dependencies | CON-009, CHAT-003 |
| Expected behaviour | Offered for accepted connections only. |
| Acceptance criteria | Given no connection and no shared project or job context, when a conversation is requested, then the server refuses. |
| POC status | In POC |
| Decision class | ASSUMPTION |
| Source | Brief §3 Module 5; contact rule open (Q-13) |

### CHAT-007 – Advanced chat

Group chat, attachments, presence, read receipts, push.

| Field | Detail |
|---|---|
| Business reason | Possible MVP value. |
| User type | All signed-in users |
| Priority | Could |
| Dependencies | CHAT-003 |
| Expected behaviour | None in the POC. |
| Acceptance criteria | To be written after POC findings. |
| POC status | Future MVP |
| Decision class | CONFIRMED |
| Source | Brief §3 Module 5 (phased later) |

## 9. Administration

### ADMIN-001 – Manage demo data

Load and reset synthetic demo data.

| Field | Detail |
|---|---|
| Business reason | A repeatable demonstration needs a known starting state. |
| User type | Technical team |
| Priority | Must |
| Dependencies | None |
| Expected behaviour | Run by the team as an operational task; it is not a screen. |
| Acceptance criteria | Given a used demo environment, when reset runs, then the documented starting accounts and records are restored. |
| POC status | In POC |
| Decision class | RECOMMENDATION |
| Source | Supports seeded data in Brief §5 |

### ADMIN-002 – View users and account status

List users, suspend and reinstate.

| Field | Detail |
|---|---|
| Business reason | Basic operational control. |
| User type | Admin |
| Priority | Could |
| Dependencies | AUTH-006 |
| Expected behaviour | Suspension blocks sign-in and new activity. |
| Acceptance criteria | Given a suspended user, when they sign in, then access is refused with a clear message. |
| POC status | Client decision required |
| Decision class | CLIENT DECISION REQUIRED |
| Source | Master prompt §2.1; Brief §12 Q2 |

### ADMIN-003 – Assign restricted roles

Grant or revoke Recruiter and Admin.

| Field | Detail |
|---|---|
| Business reason | These roles reach other people's data. |
| User type | Admin |
| Priority | Could |
| Dependencies | AUTH-006 |
| Expected behaviour | Changes are recorded; the POC assigns these roles through seeded data. |
| Acceptance criteria | To be written with the verification policy. |
| POC status | Client decision required |
| Decision class | CLIENT DECISION REQUIRED |
| Source | Brief §11 (verification) |

### ADMIN-004 – Content and listing oversight

Review and remove posts, projects, jobs and resources.

| Field | Detail |
|---|---|
| Business reason | Needed for a public service. |
| User type | Admin |
| Priority | Could |
| Dependencies | AUTH-006, CON-012 |
| Expected behaviour | Actions are recorded with a reason. |
| Acceptance criteria | To be written with the moderation policy. |
| POC status | Future MVP |
| Decision class | CLIENT DECISION REQUIRED |
| Source | Brief §8 (moderation out of scope) |

### ADMIN-005 – Audit events

Record security-relevant actions.

| Field | Detail |
|---|---|
| Business reason | Accountability. |
| User type | System, Admin |
| Priority | Should |
| Dependencies | AUTH-006 |
| Expected behaviour | Records who, what, when and result, without passwords, tokens or message text. |
| Acceptance criteria | Given a refused access attempt, when the audit record is inspected, then actor, action and time are present and sensitive content is absent. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §7, §10 |

### ADMIN-006 – Reports

Basic usage reports.

| Field | Detail |
|---|---|
| Business reason | Management visibility. |
| User type | Admin |
| Priority | Could |
| Dependencies | ADMIN-005 |
| Expected behaviour | None in the POC. |
| Acceptance criteria | To be written with agreed measures. |
| POC status | Future MVP |
| Decision class | RECOMMENDATION |
| Source | Master prompt §4.2 |

## 10. Cross-module integration

### INT-001 – Payment adapter stub

Replaceable interface returning simulated payment states.

| Field | Detail |
|---|---|
| Business reason | Avoids tying the product to a provider. |
| User type | System |
| Priority | Must |
| Dependencies | None |
| Expected behaviour | Returns fixed simulated states; no network call. |
| Acceptance criteria | Given the POC, when payment status is requested, then the stub responds and no external service is contacted. |
| POC status | In POC, simulated |
| Decision class | CONFIRMED |
| Source | Brief §6 |

### INT-002 – Messaging adapter stub

Replaceable interface for email, SMS and WhatsApp.

| Field | Detail |
|---|---|
| Business reason | Same reason. |
| User type | System |
| Priority | Must |
| Dependencies | None |
| Expected behaviour | Records the intended message; sends nothing. |
| Acceptance criteria | Given a verification request, when processed, then no external message is sent. |
| POC status | In POC, simulated |
| Decision class | CONFIRMED |
| Source | Brief §6 |

### INT-003 – External video adapter

Validate and present external video links.

| Field | Detail |
|---|---|
| Business reason | Controls which hosts can appear in pages. |
| User type | System |
| Priority | Must |
| Dependencies | None |
| Expected behaviour | Accepts allow-listed https hosts only. |
| Acceptance criteria | Given a link using another scheme such as javascript:, when submitted, then it is refused. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §3, §6 |

### INT-004 – Job feed adapter boundary

Reserved interface for licensed job feeds.

| Field | Detail |
|---|---|
| Business reason | Allows later supply without redesign. |
| User type | System |
| Priority | Could |
| Dependencies | None |
| Expected behaviour | Documented only; seeded jobs are used. |
| Acceptance criteria | Given the POC, when jobs are listed, then all come from the platform database. |
| POC status | In POC, simulated |
| Decision class | CONFIRMED |
| Source | Brief §6, §8 |

### INT-005 – Access is never inherited

A relationship in one module never opens private data in another.

| Field | Detail |
|---|---|
| Business reason | Protects chats, proposals and applications. |
| User type | All signed-in users |
| Priority | Must |
| Dependencies | AUTH-006 |
| Expected behaviour | Each private resource checks its own parties. |
| Acceptance criteria | Given two connected users, when one requests the other's proposal, application or conversation with a third person, then the server refuses. |
| POC status | In POC |
| Decision class | CONFIRMED |
| Source | Brief §7 |
