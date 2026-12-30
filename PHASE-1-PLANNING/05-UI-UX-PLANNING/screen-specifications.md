# Screen-by-Screen UI Specifications

Each specification covers a screen family. Component IDs refer to [component-inventory.md](../04-SITEMAP-APPLICATION-STRUCTURE/component-inventory.md). All signed-in screens share the shell in [navigation-architecture.md](../04-SITEMAP-APPLICATION-STRUCTURE/navigation-architecture.md), so "Header" is described only where it differs. Specifications are RECOMMENDATIONS and avoid brand choices still waiting for Q-11.

## 1. Landing Page

| Item | Specification |
|---|---|
| Pages | PG-PUB-01 |
| Purpose | Explain the concept in one screen and start registration. |
| Layout and main content | Single column: headline and one sentence, five module summaries, How It Works in three steps, footer |
| Header and navigation | Public header with Sign in; no side menu |
| Components | Display heading, CMP-05, CMP-19 notice |
| Primary action | Create account |
| Secondary actions | Sign in |
| Small screens | Module summaries stack; button becomes full width |
| Empty state | Not applicable |
| Loading state | Static page; none |
| Error state | Not applicable; a generic error page exists |

## 2. Registration

| Item | Specification |
|---|---|
| Pages | PG-AUTH-01, PG-AUTH-03 |
| Purpose | Create one account with the fewest fields, then verify with a demo code. |
| Layout and main content | Centred 480 px form: name, email, password; then the code step |
| Header and navigation | Logo and link to Sign in |
| Components | CMP-06, CMP-10, CMP-19 |
| Primary action | Create account; then Verify |
| Secondary actions | Sign in instead |
| Small screens | Same order, full width |
| Empty state | Not applicable |
| Loading state | Button shows progress and cannot be pressed twice |
| Error state | Summary at top and message by field; duplicate email offers sign in |

## 3. Login

| Item | Specification |
|---|---|
| Pages | PG-AUTH-02 |
| Purpose | Return to the account. |
| Layout and main content | Centred 480 px form: email, password; demo account note |
| Header and navigation | Logo and link to Register |
| Components | CMP-06, CMP-23 |
| Primary action | Sign in |
| Secondary actions | Create account |
| Small screens | Full width |
| Empty state | Not applicable |
| Loading state | Button shows progress |
| Error state | One generic message for wrong email or password |

## 4. Onboarding

| Item | Specification |
|---|---|
| Pages | PG-AUTH-06 |
| Purpose | Collect only what makes the modules useful. |
| Layout and main content | Three steps: About you; Skills and interests; How will you use the platform? |
| Header and navigation | Logo and progress; no module menu yet |
| Components | CMP-28, CMP-06, CMP-08, CMP-09 |
| Primary action | Continue; Finish |
| Secondary actions | Back; Skip on steps 2 and 3 |
| Small screens | One question group per screen |
| Empty state | Skill search with no match suggests another word |
| Loading state | Skill list placeholder |
| Error state | Entered data kept; Try again |

## 5. Common Profile

| Item | Specification |
|---|---|
| Pages | PG-COM-02, PG-COM-03, PG-CON-03 |
| Purpose | Present one person consistently to every module. |
| Layout and main content | Header (avatar, name, headline, location), then summary, skills, roles and recent posts. Edit is a separate form |
| Header and navigation | Standard header; no side menu on own profile, U Connect menu on another person's |
| Components | CMP-16, CMP-17, CMP-08, CMP-15 |
| Primary action | Own: Edit profile. Other: Connect, or Message when connected |
| Secondary actions | Follow (optional); accept request |
| Small screens | Actions sit below the name |
| Empty state | Own profile: prompt per missing section. Other profile: missing sections are hidden |
| Loading state | Header and section placeholders |
| Error state | Not found, or unavailable, without saying why |

## 6. Main Dashboard

| Item | Specification |
|---|---|
| Pages | PG-COM-01 |
| Purpose | Show where to continue and prove that the modules are connected. |
| Layout and main content | See the dashboard plan below |
| Header and navigation | Global header; no side menu |
| Components | CMP-04, CMP-13, CMP-24 |
| Primary action | Depends on role; for example, Create project |
| Secondary actions | Open a module; finish profile |
| Small screens | Single column; quick actions first |
| Empty state | New user: one suggested action for each module |
| Loading state | Each block loads alone |
| Error state | Failed block shows its own message; others still work |

## 7. U Connect

| Item | Specification |
|---|---|
| Pages | PG-CON-01, 02, 04, 05, 07, 08 |
| Purpose | Read, share and connect. |
| Layout and main content | Feed column of 640 px with composer entry at top; people suggestions on the right on wide screens |
| Header and navigation | Feed, Discover people, Connections |
| Components | CMP-15, CMP-14, CMP-16, CMP-20, CMP-21 |
| Primary action | Create post |
| Secondary actions | React, comment, connect |
| Small screens | Suggestions move to Discover people; composer becomes a full page |
| Empty state | Feed: suggest people to connect with and a first post |
| Loading state | Three post placeholders |
| Error state | Unsent text kept; Try again |

## 8. U Freelancing

| Item | Specification |
|---|---|
| Pages | PG-FRE-02 to 04, 06 to 09, 11, 12 |
| Purpose | Match a project to a freelancer and show progress. |
| Layout and main content | Marketplace: filters left, rows right. Details: description left, action panel right. Engagement: milestones left, simulated payment right |
| Header and navigation | Role switcher and links for the active role |
| Components | CMP-03, CMP-11 to 13, CMP-18, CMP-19, CMP-29 |
| Primary action | Client: Create project. Freelancer: Submit proposal |
| Secondary actions | Message, save draft, withdraw, decline |
| Small screens | Filters open as a sheet; action panel follows the summary |
| Empty state | No projects: create one. No results: remove filters |
| Loading state | Row placeholders; filters stay usable |
| Error state | Project closed: explain and keep proposal text |

## 9. U Learn

| Item | Specification |
|---|---|
| Pages | PG-LRN-01 to 03, 06 |
| Purpose | Find a useful resource and keep or share it. |
| Layout and main content | Search and categories above a card grid of up to three columns. Details: description left, actions right |
| Header and navigation | Browse, Saved, My resources if included |
| Components | CMP-11, CMP-12, CMP-14, CMP-22 |
| Primary action | Open resource |
| Secondary actions | Save; Share to U Connect |
| Small screens | One column; categories scroll in a row |
| Empty state | Empty category: show all. No saved items: browse |
| Loading state | Card placeholders |
| Error state | Embed fails: plain external link |

## 10. Unified Job Dashboard

| Item | Specification |
|---|---|
| Pages | PG-JOB-01 to 04, 06 to 08 |
| Purpose | Find a suitable job and apply with confidence. |
| Layout and main content | Role and location search on top, filters left, rows right. Details: description left, action panel right. Apply shows the exact information to be shared |
| Header and navigation | Role switcher for recruiters; Find jobs, Saved, My applications |
| Components | CMP-11 to 13, CMP-18, CMP-21 |
| Primary action | Apply; recruiter: Create job |
| Secondary actions | Save; Message recruiter; Withdraw |
| Small screens | Filters open as a sheet; Apply and Save stay at the bottom of the screen |
| Empty state | No results: list active filters. No applications: find jobs |
| Loading state | Row placeholders |
| Error state | Job closed: explain and keep the note |

## 11. U Chat

| Item | Specification |
|---|---|
| Pages | PG-CHT-01, PG-CHT-02 |
| Purpose | Hold a conversation with its context visible. |
| Layout and main content | Two panes: conversation list of 320 px and messages. The context header links to the project or job |
| Header and navigation | Global header; the list replaces the side menu |
| Components | CMP-27, CMP-06, CMP-24 |
| Primary action | Send |
| Secondary actions | Open context; open profile |
| Small screens | List and conversation become separate pages with Back |
| Empty state | Explain how chats start |
| Loading state | Message placeholders; no flicker while polling |
| Error state | Message marked Not sent, with Try again |

## 12. Account Settings

| Item | Specification |
|---|---|
| Pages | PG-COM-07, PG-COM-08 |
| Purpose | Review account details; later, manage privacy. |
| Layout and main content | 720 px column of simple sections |
| Header and navigation | Global header |
| Components | CMP-04, CMP-09, CMP-23 |
| Primary action | Save, if anything can be changed |
| Secondary actions | Sign out |
| Small screens | Same order |
| Empty state | Not applicable |
| Loading state | Section placeholders |
| Error state | Message in the affected section |

## 13. Administration screens

| Item | Specification |
|---|---|
| Pages | PG-ADM-01 to 09 |
| Purpose | Manage users and oversight. Designed only if Q-17 is approved. |
| Layout and main content | Filter bar above a full-width table; details in a side panel |
| Header and navigation | Separate admin menu, clearly marked |
| Components | CMP-30, CMP-11, CMP-21 |
| Primary action | View user |
| Secondary actions | Suspend with a reason; reinstate |
| Small screens | Desktop first; table scrolls inside its area |
| Empty state | No matching records; clear filters |
| Loading state | Table row placeholders |
| Error state | Refused access is explained; no private content is shown |

## Optional pages and controls

These reuse the layouts above, so only the differences are listed. Their loading, empty and error states follow the same family.

| Page | Follows | Main content | Primary action | Empty state |
|---|---|---|---|---|
| PG-COM-04 Skills and Interests | Common Profile | Section of Edit Profile with the skill picker | Save | "Add skills to help people find you." |
| PG-COM-05 Notifications | My items list | Sample events, newest first, each linked to its source | Open item | "No updates yet." |
| PG-COM-06 Saved Items | My items list | Tabs for jobs and resources | Open item | Links to Jobs and U Learn |
| PG-COM-09 Role Switcher (required control) | Shell | Menu of held workspaces; current one marked | Select workspace | Hidden when there is only one workspace |
| PG-CON-06 Followers | U Connect | Tabs for followers and following | Open profile | Link to Discover people |
| PG-CON-09 Shared Resources | U Connect | Feed filtered to posts with resources | Open resource | Link to U Learn |
| PG-FRE-01 Freelancing Dashboard | Main Dashboard | Counts and latest items for the active role | Find projects or Create project | One suggested first step |
| PG-FRE-05 Edit Project | U Freelancing | Create form with saved values; Cancel project kept apart | Save changes | Not applicable |
| PG-FRE-10 Freelancer Profile | Common Profile | Section with availability and freelance skills | Message, when ACR-05 allows | Hidden when not filled in |
| PG-LRN-04 Create Resource | Form layout | Title, description, category, level, https link, rights confirmation | Publish resource | Not applicable |
| PG-LRN-05 My Resources | My items list | Own resources with status | Create resource | "Share a resource others could learn from." |
| PG-LRN-07 Creator Information | U Learn | Panel with name, headline and profile link | View profile | Not applicable |
| PG-JOB-05 Application Details | Unified Job Dashboard | The shared snapshot, note and status | Message recruiter | Not applicable |
| PG-CHT-03 New Conversation | U Chat | Search within own connections | Start conversation | Link to Discover people |

## Main Dashboard plan

The dashboard shows at most five blocks. A block with nothing useful is hidden once the user is established.

| Order | Block | Content | Limit |
|---|---|---|---|
| 1 | Welcome | Name and one sentence; profile reminder only while incomplete | 1 reminder |
| 2 | Quick actions | Actions for the roles held | 3 |
| 3 | Modules | Five shortcuts, each with one live fact such as "2 new proposals" | 5 |
| 4 | Continue | Latest proposals, applications, conversations | 5 rows |
| 5 | Saved | Latest saved jobs and resources | 3 rows |

| Role | Quick actions | Continue shows first |
|---|---|---|
| Professional | Create post, Discover people | Connection requests |
| Freelancer | Find projects, Set availability | Proposal status |
| Client | Create project, Review proposals | New proposals |
| Learner | Browse learning, Open saved | Saved resources |
| Recruiter | Create job, Review applicants | New applications |

A user with several roles sees the actions for the last workspace used. Recommendations are left out: the brief does not ask for them, and useful ones need real activity data. The POC may label a seeded list "Sample suggestions" if the client wants to see the idea.

## Content rules for sensitive screens

| Screen | Required sentence (draft) |
|---|---|
| Submit proposal | "Only the project owner will see this proposal." |
| Apply | "Only the recruiter for this job will see this application." |
| Create post | "Everyone signed in to the platform can see this post." |
| Simulated payment | "Simulated - no money is moved." |
| Accept proposal | "This is a demonstration and does not create a legal contract." |
