# Unified Identity Model

Every person has one user ID, and every module refers to it. No module keeps its own copy of a person.

```mermaid
flowchart TB
    U["User<br/>ID, email, status"] --> C["Credential<br/>password hash or provider reference"]
    U --> P["Common profile<br/>name, headline, skills, interests"]
    U --> R["Role assignments<br/>role, status, who granted it"]
    R --> PM["Permissions"]
    U --> PR["Preferences"]
    P --> M["Shown in all five modules"]
    PM --> M
```

| Element | Rule | Class |
|---|---|---|
| User ID | Random unique value; never reused; never based on email | CONFIRMED shared ID §7; format RECOMMENDATION |
| Email | One account per email, compared without letter case; never shown to other users | RECOMMENDATION |
| Credential | Stored apart from the profile, so an identity provider can replace it later | RECOMMENDATION |
| Profile | Exactly one per user, read by all modules | CONFIRMED §2 |
| Role assignment | Zero or more in addition to Professional; each has a status and history | ASSUMPTION (ASM-02) |
| Permissions | Derived from roles on the server | CONFIRMED approach §6 |
| Account status | PENDING_VERIFICATION, ACTIVE, SUSPENDED, DEACTIVATED, DELETED | RECOMMENDATION |
| Preferences | Last workspace and display choices; hold no permissions | RECOMMENDATION |

## How modules use identity

1. The server reads the user ID from the session.
2. The module asks the identity module for that user's roles and public profile.
3. The module stores only the user ID on its own records.
4. When a name or headline changes, all modules show the new value because none has copied it.

Freelancer availability belongs to U Freelancing, not the common profile, because only that module uses it. It is still keyed by the same user ID.

## Exception: job applications

An application stores a small snapshot of the profile at the time of applying: name, headline, skills and note. Otherwise a later profile edit would change what the recruiter had already reviewed. The user sees and confirms the snapshot before sending it (JOB-005).
