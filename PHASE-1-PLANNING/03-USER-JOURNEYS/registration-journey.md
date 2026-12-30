# Journey A – Unified Registration (JA)

**User:** Visitor. **Starts:** Landing Page (PG-PUB-01). **Ends:** Main Dashboard (PG-COM-01) with an ACTIVE account.
**Requirements:** AUTH-001 to 006, USER-001 to 004, PLAT-003.

```mermaid
flowchart TD
    A["Landing"] --> B["Registration form"]
    B --> C{"Input valid?"}
    C -->|No| B
    C -->|Yes| D{"Email already used?"}
    D -->|Yes| E["Offer sign in"]
    D -->|No| F["Account created<br/>PENDING_VERIFICATION"]
    F --> G["Demo code (simulated)"]
    G --> H{"Correct?"}
    H -->|No| G
    H -->|Yes| I["ACTIVE"]
    I --> J["Onboarding: profile, skills, roles"]
    J --> K["Dashboard"]
```

| Step | User action | System response | Screen | Data | Permission check |
|---|---|---|---|---|---|
| 1 | Opens the platform | Shows concept and non-production notice | PG-PUB-01 | None | Public |
| 2 | Selects Register | Opens form | PG-AUTH-01 | None | Public |
| 3 | Enters name, email, password | Validates; creates the user and Professional role | PG-AUTH-01 | User, UserRole | Public |
| 4 | Enters the displayed demo code | Activates account | PG-AUTH-03 | User status | Own pending account |
| 5 | Confirms name, adds headline and location | Saves profile | PG-AUTH-06 | UserProfile | Own account |
| 6 | Picks skills and interests, or skips | Saves choices | PG-AUTH-06 | UserSkill, UserInterest | Own account |
| 7 | Chooses Freelancer, Client or Learner, or skips | Adds roles | PG-AUTH-06 | UserRole | Self-service roles only |
| 8 | Finishes | Opens the dashboard | PG-COM-01 | Dashboard data | Signed in |

**Success:** one active account with one profile, and five modules in view.

| Situation | Behaviour |
|---|---|
| Invalid input | Error beside each field, summary at the top, entered text kept (password cleared) |
| Duplicate email | No second account; "An account already uses this email. Sign in instead." |
| Wrong code | Error and another attempt; limited attempts |
| Leaves during onboarding | Next sign-in resumes at the first unfinished step |
| Profile incomplete | Dashboard works and shows one reminder; a name is always required |
| Server failure | Message with a reference; submitting again never creates two accounts |

## Returning user and profile editing

| Step | User action | System response | Screen | Data | Permission check |
|---|---|---|---|---|---|
| 1 | Signs in | Opens the dashboard, or resumes unfinished onboarding | PG-AUTH-02, PG-COM-01 | Session | ACTIVE account |
| 2 | Opens own profile | Shows the profile as others see it, plus missing sections | PG-COM-02 | UserProfile | Owner |
| 3 | Edits details, skills or, for freelancers, availability | Validates and saves; all modules show the change | PG-COM-03 | UserProfile, UserSkill, Availability | Owner |
| 4 | Changes workspace, if holding several roles | Opens the other workspace in the same session | PG-COM-09 | UserPreference | Role held |
| 5 | Signs out | Ends the session | PG-PUB-01 | Session | Signed in |

Wrong credentials give one generic message. A suspended user is told that the account is unavailable, but only after entering the correct password.

**For the MVP:** the duplicate message reveals that an email is registered. That is acceptable with synthetic data. A public service should show a neutral message and email the owner instead.
