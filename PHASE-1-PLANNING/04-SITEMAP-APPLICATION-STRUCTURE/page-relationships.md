# Page Relationships

"Navigates to" for each page is in [page-inventory.md](page-inventory.md). This document shows the main paths and groups pages by shared behaviour.

```mermaid
flowchart LR
    COM01["PG-COM-01<br/>Dashboard"] --> CON01["PG-CON-01<br/>Feed"]
    COM01 --> FRE02["PG-FRE-02<br/>Marketplace"]
    COM01 --> LRN01["PG-LRN-01<br/>Learn"]
    COM01 --> JOB01["PG-JOB-01<br/>Jobs"]
    COM01 --> CHT01["PG-CHT-01<br/>Conversations"]
    CON01 --> CON03["PG-CON-03<br/>User Profile"]
    FRE02 --> FRE03["PG-FRE-03<br/>Project"]
    LRN01 --> LRN03["PG-LRN-03<br/>Resource"]
    JOB01 --> JOB02["PG-JOB-02<br/>Job"]
    LRN03 --> CON07["PG-CON-07<br/>Create Post"] --> CON01
    CON03 --> CHT02["PG-CHT-02<br/>Conversation"]
    FRE03 --> CHT02
    JOB02 --> CHT02
    CHT01 --> CHT02
```

```mermaid
flowchart LR
    FRE06["PG-FRE-06<br/>My Projects"] --> FRE04["PG-FRE-04<br/>Create Project"]
    FRE06 --> FRE07["PG-FRE-07<br/>Received Proposals"] --> FRE09["PG-FRE-09<br/>Proposal"]
    FRE08["PG-FRE-08<br/>Submitted Proposals"] --> FRE09
    FRE09 --> FRE11["PG-FRE-11<br/>Engagement"] --> FRE12["PG-FRE-12<br/>Simulated Payment"]
    FRE09 --> CON03["PG-CON-03<br/>Freelancer profile"]
    JOB06["PG-JOB-06<br/>Recruiter"] --> JOB07["PG-JOB-07<br/>Create Job"]
    JOB06 --> JOB08["PG-JOB-08<br/>Applicants"] --> CON03
```

## Page groups

| Group | Pages |
|---|---|
| No login needed | PG-PUB-01 to 05, PG-AUTH-01, 02, 04, 05 |
| Pending account only | PG-AUTH-03 |
| Login needed | All other pages |
| Client role | PG-FRE-04, 05, 06, 07 |
| Freelancer role | PG-FRE-08; proposal form in PG-FRE-03 |
| Client or freelancer who is a party | PG-FRE-09, 11, 12 |
| Recruiter role | PG-JOB-06, 07, 08 |
| Admin role | PG-ADM-01 to 09 |
| Contains a form | PG-AUTH-01 to 06, PG-COM-03, PG-CON-07, PG-CON-08, PG-FRE-03, 04, 05, PG-LRN-04, PG-JOB-02, 07, PG-CHT-02 |
| Uses API data | All signed-in pages; public pages are static |
| Needs an empty state | PG-COM-01, 05, 06; PG-CON-01, 02, 04 to 06, 08, 09; PG-FRE-01, 02, 06 to 08; PG-LRN-01, 02, 05, 06; PG-JOB-01, 03, 04, 06, 08; PG-CHT-01, 02, 03 |

## Shared layouts

Most required pages use one of five layouts, which limits design and build effort.

| Layout | Used by |
|---|---|
| Search and list | PG-CON-02, PG-FRE-02, PG-LRN-01, PG-LRN-02, PG-JOB-01 |
| Detail with action panel | PG-FRE-03, PG-LRN-03, PG-JOB-02, PG-FRE-09, PG-FRE-11 |
| My items list | PG-CON-04, PG-FRE-06, 07, 08, PG-LRN-06, PG-JOB-03, 04, 06, 08 |
| Form | PG-AUTH-01 to 03, 06, PG-COM-03, PG-FRE-04, PG-LRN-04, PG-JOB-07 |
| Two-pane | PG-CHT-01 with PG-CHT-02 |

The Landing Page, Dashboard, Feed, Post and Profile pages have their own layouts.
