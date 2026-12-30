# Journey F – U Chat (JF)

**Users:** any two people allowed to talk under ACR-05. **Starts:** a project, job, profile or Conversation List. **Ends:** stored message seen by the other person.
**Requirements:** CHAT-001 to 006, INT-005.

```mermaid
sequenceDiagram
    actor A as Priya
    participant S as Platform
    actor B as Karen
    A->>S: Message recruiter (job)
    S->>S: Check contact rule
    alt Not allowed
        S-->>A: Refused with explanation
    else Allowed
        S->>S: Find or create conversation
        S-->>A: Conversation with job title
        A->>S: Send text and client message ID
        S->>S: Store message
        S-->>A: Sent
        loop While conversation is open
            B->>S: Any new messages?
            S-->>B: New message
        end
    end
```

| Step | User action | System response | Screen | Data | Permission check |
|---|---|---|---|---|---|
| 1 | Opens U Chat | Lists own conversations | PG-CHT-01 | Conversation | Participant |
| 2 | Opens one, or starts from context | Finds or creates it | PG-CHT-02 | ConversationParticipant | ACR-05 |
| 3 | Types and sends | Stores, then shows as sent | PG-CHT-02 | Message | Participant |
| 4 | Other person has the page open | Appears at next poll | PG-CHT-02 | Message | Participant |
| 5 | Scrolls up | Loads older messages | PG-CHT-02 | Message | Participant |

**Success:** both people see the same ordered history after reload.

## Design rules

- One conversation exists per pair of people **and** context. Talking about two jobs creates two conversations, each with a clear subject.
- Suggested polling is every 5 seconds while the conversation is visible, and stopped when it is not. The interval is a RECOMMENDATION to tune.
- "Sent" means stored. The POC does not claim delivery or reading.
- Messages are plain text and cannot be edited or deleted in the POC.

| State or failure | Behaviour |
|---|---|
| No conversations | Explain that chats start from a profile, project or job, with links |
| Loading | Placeholder rows; previous content stays visible on refresh |
| Send fails | Text remains, marked "Not sent", with Try again |
| Same message sent twice by retry | Client message ID prevents a duplicate |
| Not a participant | "Conversation not found" |
| Message empty or too long | Send unavailable or error with the limit |
| Other account closed | History stays; sending is disabled with a reason |

**Reporting and blocking** are MVP items (CON-012). They must exist before public launch.
