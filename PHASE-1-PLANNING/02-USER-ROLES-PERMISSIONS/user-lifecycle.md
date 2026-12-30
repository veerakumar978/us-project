# User Lifecycle

```mermaid
stateDiagram-v2
    [*] --> PENDING_VERIFICATION: Register
    PENDING_VERIFICATION --> ACTIVE: Demo code accepted
    ACTIVE --> SUSPENDED: Admin action
    SUSPENDED --> ACTIVE: Reinstated
    ACTIVE --> DEACTIVATED: User pauses account
    DEACTIVATED --> ACTIVE: User returns
    ACTIVE --> DELETED: User requests deletion
    DEACTIVATED --> DELETED: User requests deletion
    DELETED --> [*]
```

| Stage | What happens | Visibility to others | Release |
|---|---|---|---|
| Registration | Account created with name, email and password | Not visible | POC |
| Activation | Demo code confirms contact method | Visible | POC, simulated |
| Profile completion | Name is required; other steps can wait | Permitted fields | POC |
| Role assignment | Professional automatic; others by ASM-07 | Role shown where relevant | POC |
| Role switching | Workspace changes only | No change | POC |
| Suspension | Sign-in and activity stop | Hidden from search | Status exists in POC; screen depends on Q-17 |
| Deactivation | User pauses the account | Hidden | MVP |
| Deletion | Personal data removed or anonymised after an agreed period | "Former user" on shared records | MVP (Q-18) |
| Permission revocation | Role ends; past records remain | No change | POC through seed data; screen in MVP |

Deletion must respect the other person in a shared record. For example, a client's record of a finished engagement should not vanish when the freelancer leaves. The proposed approach is anonymisation, subject to legal advice.

## Unresolved role and permission decisions

| Question | Decision needed | Planned default |
|---|---|---|
| Q-05 | Several roles on one account? | Yes |
| Q-12 | Verification for clients and recruiters? | None for clients; recruiters seeded |
| Q-13 | Who can start a chat? | ACR-05 |
| Q-14 | Who can publish learning content? | Any signed-in user |
| Q-17 | Is administration in the POC? | No screens |
| Q-18 | Retention and deletion rules? | None implemented in the POC |
| Q-23 | Which profile fields are visible? | Name, headline, summary, location, skills and interests to signed-in users |
