# Complete Application Sitemap

Marks: **R** required for POC, **O** optional for POC, **M** future MVP, **C** requires client confirmation. Details of every page are in [page-inventory.md](page-inventory.md).

```mermaid
flowchart TD
    PUB["Public pages"] --> AUTH["Register / Login"]
    AUTH --> ONB["Verify and onboard"]
    ONB --> DASH["Main Dashboard"]
    DASH --> CON["U Connect"]
    DASH --> FRE["U Freelancing"]
    DASH --> LRN["U Learn"]
    DASH --> JOB["Jobs"]
    DASH --> CHT["U Chat"]
    DASH --> ME["Profile and settings"]
    DASH -.-> ADM["Administration<br/>client decision"]
```

## Page hierarchy

```text
A. Public
├── Landing (R)  – includes short Features and How It Works sections
├── About (M) · Features (M) · How It Works (M)
└── Contact (C)

B. Authentication
├── Registration (R) → Demo Verification (R) → Onboarding (R)
├── Login (R)
└── Forgot Password (M) → Password Reset (M)

C. Common platform
├── Main Dashboard (R)
├── My Profile (R)
│   └── Edit Profile (R)
│       └── Skills and Interests (O, section of Edit Profile)
├── Role Switcher (R, control)
├── Saved Items (O) · Notifications (O)
└── Account Settings (O)
    └── Privacy Settings (C)

D. U Connect
├── Activity Feed (R, module landing page)
│   ├── Create Post (R) · Post Details and Comments (R)
│   └── Shared Resources (O, feed filter)
├── Discover People (R)
│   └── User Profile (R)
└── Connections (R)
    ├── Connection Requests (R, tab)
    └── Followers (O, tab)

E. U Freelancing
├── Freelancing Dashboard (O)
├── Marketplace and Search (R, freelancer landing page)
│   └── Project Details (R)
├── Submitted Proposals (R)
├── My Projects / Client Workspace (R, client landing page)
│   ├── Create Project (R) · Edit Project (O)
│   └── Received Proposals (R)
│       └── Proposal Details (R)
├── Engagement and Milestones (R)
│   └── Simulated Payment Status (R, panel)
└── Freelancer Profile (O, section of User Profile)

F. U Learn
├── Learning Dashboard and Browse (R, module landing page)
│   ├── Categories (R, filtered view)
│   └── Resource Details (R)
│       └── Creator Information (O, panel)
├── Saved Resources (R)
└── My Resources (O)
    └── Create Resource (O)

G. Jobs
├── Job Dashboard, Browse and Search (R, module landing page)
│   └── Job Details (R)
├── Saved Jobs (R)
├── My Applications (R)
│   └── Application Details (O)
└── Recruiter Dashboard and Listings (O)
    ├── Create or Edit Job (O)
    └── View Applicants (O)

H. U Chat
├── Conversation List (R, module landing page)
│   └── Conversation View (R)
└── New Conversation and User Search (O)

I. Administration
├── Admin Dashboard (C) · User Management (C) · Role Management (C)
└── Content (M) · Projects (M) · Jobs (M) · Resources (M) · Reports (M) · Audit (M)
```

## Changes from the starting list in the master prompt

| Starting items | Proposal | Reason |
|---|---|---|
| Connect Dashboard and Activity Feed | One page | A separate dashboard adds a click before the content |
| Project Marketplace and Search Projects | One page | Search and results belong together |
| Job Dashboard, Browse Jobs and Search Jobs | One page | Same reason |
| Learning Dashboard and Browse Resources | One page | Same reason |
| Comments and Post Details | One page | Comments have no meaning alone |
| Recruiter Dashboard and Manage Listings | One page | The listings are the dashboard |
| Conversation List and Chat Dashboard | One page | Same content |

Nothing was removed; each function has a home.
