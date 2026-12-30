# Identity Design

How accounts, sign-in, sessions and profiles work, as built in Step 8.

## One identity

```mermaid
erDiagram
    users ||--|| credential : "password hash"
    users ||--|| user_profile : "one profile"
    users ||--|| user_preference : "last view, onboarding"
    users ||--o| verification_code : "simulated code"
    users ||--o{ user_role : "holds"
    role ||--o{ user_role : ""
    users ||--o{ user_skill : ""
    skill ||--o{ user_skill : ""
    users ||--o{ user_interest : ""
    interest ||--o{ user_interest : ""
```

Every module refers to `identity.users.id`. No module may create its own user table or copy the profile.

## Registration to sign-in

| Moment | What happens |
|---|---|
| Register | Name, email, password. Creates one `PENDING_VERIFICATION` account with the Professional role and a limited session. |
| Verify (**simulated**) | A random 6-digit code appears on screen, valid for 15 minutes and 5 attempts. Nothing is sent. The account becomes `ACTIVE`. |
| Onboarding | Details, skills and interests, roles. Steps 2 and 3 can be skipped. The server remembers the step. |
| Sign in | One general message for a wrong email or password. Similar time is spent in both cases. |
| Sign out | Deletes the session on the server |

An unverified account can only verify, get a new code, read its own status and sign out.

## Session

| Topic | Design |
|---|---|
| Cookie | `__Host-sid`: random signed ID, HttpOnly, Secure, SameSite=Lax. No personal data. |
| Stored in | `platform.session` |
| Ends | After 30 idle minutes, after 8 hours in total, or at sign-out |
| New ID | At registration, verification and sign-in |
| Account and roles | Read from the database for every request. A suspension or role change applies at once. |

Each change also needs an anti-forgery token in a header. `GET /auth/session` supplies it, and it is tied to the session. The browser keeps it in memory, never in storage.

## Limits

| Action | Limit |
|---|---|
| Failed sign-in, same email and address | 5 in 15 minutes |
| Failed sign-in, same email | 20 in 15 minutes |
| Failed sign-in, same address | 50 in 15 minutes |
| Registration, same address | 20 per hour |
| New demo code, same account | 10 per hour |

Attempts are stored under keyed hashes, without emails or addresses. Known weakness: somebody could block another person's sign-in for up to 15 minutes by failing on purpose. A production identity provider should handle this better.

## API

All addresses start with `/api/v1`. Unknown fields are refused.

| Method and address | Purpose | Access |
|---|---|---|
| `GET /auth/session` | Token, demo mode, signed-in person or null | Public |
| `POST /auth/register` | `displayName`, `email`, `password` | Public |
| `POST /auth/login` | `email`, `password` | Public |
| `POST /auth/logout` | | Signed in |
| `POST /auth/verify` | `code` | Unverified account |
| `POST /auth/verification-code` | New simulated code | Unverified account |
| `GET /me` | Account, roles, permissions, workspaces, next step | Signed in |
| `GET`, `PATCH /me/profile` | Only sent fields change. `version` is required. | `PROFILE_EDIT_OWN` |
| `PUT /me/onboarding` | `completedStep` | `PROFILE_EDIT_OWN` |
| `POST /me/roles` | `role` | `ROLE_ADD_SELF` |
| `PUT /me/workspace` | `workspace` | `WORKSPACE_…` for that workspace |
| `GET /users/{id}` | Another person's profile, without email or status | `PROFILE_VIEW` |
| `GET /reference/skills`, `interests`, `states` | Lists to choose from | `PROFILE_VIEW` |

| Code | Status | Meaning |
|---|---|---|
| `VALIDATION_FAILED` | 400 | `fieldErrors` names each field |
| `CODE_INCORRECT`, `CODE_EXPIRED` | 400 | Demo code problem |
| `NOT_SIGNED_IN`, `SIGN_IN_FAILED` | 401 | No session; wrong details |
| `VERIFICATION_REQUIRED`, `NOT_ALLOWED`, `ROLE_RESTRICTED`, `ACCOUNT_UNAVAILABLE`, `CSRF_INVALID` | 403 | Refused |
| `NOT_FOUND` | 404 | Also for unverified or suspended people |
| `EMAIL_IN_USE`, `VERSION_CONFLICT`, `ALREADY_VERIFIED` | 409 | Conflict |
| `TOO_MANY_ATTEMPTS` | 429 | Limit reached |
| `VERIFICATION_UNAVAILABLE` | 503 | Demo mode is off |

## Audit events

Registration, verification, sign-in (also failed and refused), sign-out, profile change, role added, workspace change and refused access. Events hold the account ID, a fixed word and the request reference: no emails, passwords, codes or profile text. The application can add events but not change or delete them. There is no screen for them yet.

## Demo accounts

`npm run demo:reset` creates five invented people with `example.com` addresses. They sign in normally with a password generated on each computer. There is no bypass and no administrator. Demo accounts and accounts with simulated verification are refused when demo mode is off, and production refuses to start with it on.

## Differences from the plan

| Plan | Built |
|---|---|
| Table `sign_in_attempt` | `rate_limit_attempt`, because it also counts registrations and codes |
| React Aria components | Native browser controls (P2-23) |
| Three API additions | See P2-20 |

## Before public use

- Replace simulated verification with an approved provider.
- Give a neutral answer when an email is already registered.
- Add the future requirements listed in the [plan](step-8-plan.md#11-future-requirements), an independent security review and approved legal text.
- Agree how long audit events are kept.
