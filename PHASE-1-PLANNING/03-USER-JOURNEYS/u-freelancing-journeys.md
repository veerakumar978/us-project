# Journey C – U Freelancing (JC1 and JC2)

**Requirements:** FREE-001 to 011, CHAT-004, INT-001.

```mermaid
flowchart TD
    subgraph Client
        A["Create project"] --> B["Publish: OPEN"]
        F["Review proposals"] --> G{"Decision"}
    end
    subgraph Freelancer
        C["Search and open project"] --> D["Submit proposal"]
        J["View status"]
    end
    B --> C
    D --> F
    C -.->|Question| K["U Chat"]
    G -->|Decline| J
    G -->|Accept| H["Engagement created<br/>project IN_PROGRESS"]
    H --> I["Milestones and payment status<br/>SIMULATED"]
    I --> J
```

## Client journey (JC1)

**User:** Daniel, Client. **Starts:** Dashboard. **Ends:** project IN_PROGRESS with an engagement.

| Step | User action | System response | Screen | Data | Permission check |
|---|---|---|---|---|---|
| 1 | Opens U Freelancing as Client | Shows own projects | PG-FRE-06 | Project | Client role |
| 2 | Selects Create project | Opens form | PG-FRE-04 | Category, Skill | Client role |
| 3 | Enters title, description, category, skills | Validates; can save as DRAFT | PG-FRE-04 | Project, ProjectSkill | Owner |
| 4 | Previews and publishes | Status becomes OPEN | PG-FRE-04 | Project | Owner |
| 5 | Opens received proposals | Lists proposals | PG-FRE-07 | Proposal | Project owner |
| 6 | Opens a proposal and the freelancer profile | Shows both | PG-FRE-09, PG-CON-03 | Proposal, UserProfile | Project owner |
| 7 | Messages, declines or accepts | Accept asks for confirmation and creates an engagement | PG-FRE-09 | Engagement, Milestone | Project owner |
| 8 | Opens the engagement | Shows simulated progress and payment | PG-FRE-11, PG-FRE-12 | Milestone | Engagement party |

## Freelancer journey (JC2)

**User:** Maya, Freelancer. **Starts:** Dashboard. **Ends:** proposal decision and engagement visible.

| Step | User action | System response | Screen | Data | Permission check |
|---|---|---|---|---|---|
| 1 | Opens U Freelancing | Shows marketplace | PG-FRE-02 | Project | Signed in |
| 2 | Searches and filters | Updates results and shows chips | PG-FRE-02 | Project, ProjectSkill | OPEN only |
| 3 | Opens a project | Shows details and allowed actions | PG-FRE-03 | Project | Visible status |
| 4 | Asks a question (optional) | Opens project chat | PG-CHT-02 | Conversation | ACR-05 |
| 5 | Submits a proposal | Saves as SUBMITTED | PG-FRE-03 | Proposal | Freelancer role; not owner |
| 6 | Checks status | Shows current status | PG-FRE-08 | Proposal | Proposal owner |
| 7 | Opens an accepted engagement | Shows milestones and simulated payment | PG-FRE-11, PG-FRE-12 | Engagement | Engagement party |

## Demonstration-only elements

- Payment status is simulated. No payment details are requested and no money moves.
- An engagement is not a contract. The page says so.
- Milestones illustrate progress. They do not trigger payment.

## Alternative and failure paths

| Situation | Behaviour |
|---|---|
| User lacks the role | Explain it and offer to add Freelancer or Client |
| No proposals yet | Explain that the project is live; offer to view it as others see it |
| Second proposal to one project | Show the existing proposal instead |
| Project closes while a proposal is being written | Refuse submission, explain why, keep the text available to copy |
| Accepting one of several proposals | Confirmation states that the others will be declined |
| Two decisions at the same moment | First succeeds; second shows the updated status |
| Client cancels an OPEN project | Submitted proposals become DECLINED with the reason "Project cancelled" |
