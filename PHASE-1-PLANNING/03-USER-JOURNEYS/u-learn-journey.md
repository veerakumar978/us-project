# Journey D – U Learn (JD)

**User:** Priya. **Starts:** Dashboard. **Ends:** resource saved and shared to the U Connect feed.
**Requirements:** LEARN-001 to 007, CON-011, INT-003.

```mermaid
flowchart LR
    A["Browse"] --> B["Choose category"] --> C["Resource details"]
    C --> D["Save"]
    C --> E["Open external link"]
    C --> F["Share"] --> G["Composer with card"] --> H["Post in feed"]
    H --> I["Another user opens card"] --> C
```

## Learner

| Step | User action | System response | Screen | Data | Permission check |
|---|---|---|---|---|---|
| 1 | Opens U Learn | Shows published resources | PG-LRN-01 | LearningResource | Signed in |
| 2 | Chooses a category or searches | Filters list | PG-LRN-02 | LearningCategory | Signed in |
| 3 | Opens a resource | Shows description, creator, source | PG-LRN-03 | LearningResource | PUBLISHED or owner |
| 4 | Selects Save | Changes to Saved | PG-LRN-03 | SavedResource | Own list |
| 5 | Opens the link | Opens source and identifies it as external | External | None sent | – |
| 6 | Selects Share to U Connect | Opens composer with resource attached | PG-CON-07 | Post draft | Resource visible to user |
| 7 | Adds a comment, publishes | Post appears in feed | PG-CON-01 | Post | Signed in |
| 8 | Returns later to Saved Resources | Lists the resource; it can be opened or removed | PG-LRN-06 | SavedResource | Own list |

## Resource publisher (optional for POC)

1. Opens Create Resource (PG-LRN-04).
2. Enters title, description, category, level and an https link.
3. Saves as DRAFT, or publishes. The publisher confirms they have the right to share the link.
4. Manages the resource in My Resources (PG-LRN-05): edit or archive.

| Resource status | Visible to | Can move to |
|---|---|---|
| DRAFT | Owner | PUBLISHED, ARCHIVED |
| PUBLISHED | Signed-in users | ARCHIVED |
| ARCHIVED | Owner; saved lists show "No longer available" | PUBLISHED |

## Alternative and failure paths

| Situation | Behaviour |
|---|---|
| Category is empty | Say so and offer all categories |
| Video cannot be embedded | Show the plain external link |
| External page has gone | The platform cannot detect this reliably; "Report a problem" is an MVP option |
| Shared resource is later archived | The post remains; the card says the resource is no longer available |
| Unsafe or unsupported link | Refused, with accepted formats explained |
| Save fails | Button returns to its earlier state with a message |

**Moderation:** the POC uses team-reviewed content. Before public launch the client must decide on approval, reporting and copyright complaints (Q-14).
