# User Role Switching

Switching changes the **view**, not the **permissions**. A user with Freelancer and Client roles always holds both; the switcher decides which workspace and menu are shown.

This matters for safety. If the browser could say "I am now a Client" and gain rights, that message could be forged. The server always checks the assigned roles.

```mermaid
flowchart TD
    A["Open role switcher"] --> B{"Role already held?"}
    B -->|Yes| C["Open that workspace<br/>remember the choice"]
    B -->|No| D{"Self-service role?"}
    D -->|"Freelancer, Client, Learner"| E["Explain role; user confirms"]
    E --> F["Role added and recorded"] --> C
    D -->|"Recruiter, Admin"| G["Not offered in POC<br/>approval rule needed: Q-12"]
```

| Move | Extra step in the POC | Possible MVP step |
|---|---|---|
| Professional to Learner | None | None |
| Professional to Freelancer | Confirm; set availability | Skills check, identity or tax details if payments are approved |
| Professional to Client | Confirm | Business or payment verification |
| Professional to Recruiter | Seeded only | Employer verification |
| Any to Admin | Seeded only | Internal approval |

## Rules

| ID | Rule |
|---|---|
| RSW-01 | Switching never ends the session or changes the user ID. |
| RSW-02 | The switcher appears only for users with a second workspace. |
| RSW-03 | A page for a role the user lacks explains how to obtain it, instead of showing a blank page. |
| RSW-04 | A user cannot act on both sides of one transaction: no proposal to one's own project and no application to one's own job. |
| RSW-05 | Unsaved form text triggers a warning before switching. |
| RSW-06 | Removing a role stops new actions. Existing records stay readable to their parties. |

Open questions: Q-05 (several roles), Q-12 (verification), Q-04 (availability meaning).
