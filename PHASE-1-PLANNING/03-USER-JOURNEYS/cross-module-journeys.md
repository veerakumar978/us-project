# Cross-Module Journeys (X1 to X6)

These journeys carry the main message of the POC: five modules, one product.

```mermaid
flowchart LR
    PR["Common profile"]
    subgraph Modules
        CON["U Connect"]
        FRE["U Freelancing"]
        LRN["U Learn"]
        JOB["Jobs"]
        CHT["U Chat"]
    end
    PR -->|X4 enter any module| Modules
    LRN -->|X1 share| CON
    FRE -->|X2 contact| CHT
    JOB -->|X3 contact| CHT
    CON -->|X6 message connection| CHT
    LRN -->|X5 save| SV["Saved Items"]
    JOB -->|X5 save| SV
```

| ID | Path | POC status |
|---|---|---|
| X1 | PG-LRN-03 → PG-CON-07 → PG-CON-01 | Required |
| X2 | PG-FRE-03 or PG-FRE-09 → PG-CHT-02 | Required |
| X3 | PG-JOB-02 → PG-CHT-02 | Required |
| X4 | PG-COM-01 or module switcher → any module | Required |
| X5 | PG-LRN-03 or PG-JOB-02 → PG-COM-06 | Optional view; saving is required |
| X6 | PG-CON-03 → PG-CHT-02 | Required |

## Data flow and permissions

| ID | Data passed | Permission rule | Failure behaviour |
|---|---|---|---|
| X1 | Resource ID only. U Connect asks U Learn for the card each time, so changes appear. | The author must be able to view the resource; sharing does not reveal drafts (ACR-07). | Archived resource: the card says it is no longer available |
| X2 | Project ID and recipient. Chat asks Freelancing whether contact is allowed. | Project visible to the user, or user proposed (ACR-05). | Closed project: new contact refused; existing chat continues |
| X3 | Job ID and recipient. Chat asks Jobs whether contact is allowed. | PUBLISHED job, or an application exists. **Contact gives no access to applications.** | Closed job: same as X2 |
| X4 | User ID from the session. | Each module checks its own roles. | Missing role: explanation and a way to add it |
| X5 | Saved item IDs from two modules, combined for display. | Own items only. | One module fails: show the other's items and an error for the missing part |
| X6 | Recipient ID. Chat asks U Connect whether they are connected. | Accepted connection. Never opens another person's conversation (ACR-01). | Not connected: offer Connect |

## Alternate flow: X2 for a project that has closed

```mermaid
flowchart TD
    A["Select Contact client"] --> B{"Conversation already exists<br/>for this pair and project?"}
    B -->|Yes| C["Open it"]
    B -->|No| D{"Project still OPEN,<br/>or user has proposed?"}
    D -->|Yes| E["Create and open"]
    D -->|No| F["Explain: this project is no longer<br/>accepting contact"]
```

## Suggested demonstration story

One continuous story shows more than five separate module tours:

1. Priya registers and reaches her dashboard (JA).
2. She finds a course, saves it and shares it to the feed (JD, X1).
3. Maya sees the post, comments and connects (JB).
4. Priya applies for a job and messages Karen, the recruiter (JE1, X3).
5. Daniel posts a project; Maya proposes and they chat (JC1, JC2, X2).
6. Sam switches from Freelancer to Client in the same session (X4).

The presenter can use prepared accounts in separate browser windows. No screen needs to be rebuilt between steps.
