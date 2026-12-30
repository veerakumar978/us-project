# Step 8 Plan: Registration, Sign-in, Profile and Roles

**Status:** Approved in principle by Nova5, with the added requirements included below. No Step 8 code exists. Coding starts only after the backend choice (P2-01) is confirmed.
The design, tables and API are the same for Spring Boot and NestJS.

## 1. Authentication

```mermaid
flowchart TD
    A["Register"] --> B["Account PENDING_VERIFICATION<br/>limited session"]
    B --> C["Demo code shown on screen<br/>labelled Simulated"]
    C -->|Correct| D["ACTIVE, new session ID"]
    D --> E["Onboarding: profile, skills, roles"]
    L["Sign in"] --> S{"Attempts, password<br/>and status valid?"}
    S -->|No| G["One general message"]
    S -->|Yes| D2["New session"]
```

| Topic | Design |
|---|---|
| Session | Stored in PostgreSQL; the browser holds only a random ID in a cookie marked HttpOnly, Secure and SameSite=Lax. Secure is never switched off: development uses `http://localhost`, which main browsers treat as safe. Safari testing may need local HTTPS. |
| Length | 30 minutes idle, 8 hours maximum, both enforced on the server |
| Sign-out | Deletes the session on the server. A copied cookie stops working at once. |
| Cross-site protection | Anti-forgery token in a header for every change, including sign-in |
| Passwords | Argon2id hash; 12 to 128 characters; common passwords refused; paste allowed |
| Attempts | Limited by account and by network address; counts kept in the database |
| Error text | Sign-in never says whether the email or the password was wrong, and takes similar time in both cases |
| Pending account | Can only verify, read its own status or sign out |
| Demo code | Random, stored as a hash, expires after 15 minutes, five attempts. Nothing is sent. |

**Duplicate registration** says that the email is already used, as planned in Phase 1. This helps the demonstration but reveals that an account exists. It must change before public use.

## 2. Demo accounts

- Five fictional people from Phase 1: Maya (Freelancer), Daniel (Client), Priya (Learner), Karen (Recruiter) and Sam (Freelancer and Client). Addresses use `example.com`.
- They use the **normal sign-in**. There is no bypass or universal password in the code.
- Their password is generated locally in `backend/.env` and is never committed.
- They exist only when demo mode is on. The application refuses to start if demo mode is on with the `prod` profile.
- No administrator account is created, because no administration screen is planned.

## 3. Database changes

| Migration | Tables |
|---|---|
| V2 identity | `users`, `credential`, `verification_code`, `user_profile`, `role`, `user_role`, `skill`, `interest`, `user_skill`, `user_interest`, `user_preference` |
| V3 platform | `audit_event`, `sign_in_attempt`, session tables |
| V4 reference data | Roles, skills and interests |

- Every link uses one `users.id` (UUID). Email is unique without regard to letter case.
- The database prevents duplicate roles, skills and interests.
- Profiles have a version number, so two open tabs cannot silently overwrite each other.
- The application may add audit events but not change or delete them.
- Demo people are loaded separately, never by a migration.
- Consent and visibility tables wait for Q-16 and Q-23.

## 4. Roles and permissions

| Role | How it is obtained | Step 8 effect |
|---|---|---|
| Professional | Automatic | Own profile, view profiles |
| Freelancer, Client | User adds it | Workspace available |
| Learner | User adds it | Personalisation only |
| Recruiter | Demo data only | Workspace available |
| Administrator | Defined, not assigned | None |

Three things are kept separate:

| Concept | Meaning | Stored in | Used for access decisions |
|---|---|---|---|
| Assigned roles | What the account holds | `user_role` | Yes, to work out permissions |
| Active role | The workspace being viewed | `user_preference` | **Never** |
| Permissions | What the account may do | One role-to-permission map in the code | Yes, on every protected operation |

- Every protected operation checks permission **and** ownership on the server. The request cannot state an active role to gain access.
- A test signs in with several roles, changes the active role and confirms that permissions are identical before and after.
- A role change takes effect without a new account, and is recorded in the audit events.
- Roles and account status are read on each request, so a change applies at once.
- Users cannot remove roles in Step 8. The effect on future projects and proposals must be agreed first.

## 5. API

| Method and address | Purpose | Access |
|---|---|---|
| `POST /auth/register` | Create account | Public |
| `POST /auth/verify` | Enter demo code | Pending account |
| `POST /auth/verification-code` | Get a new demo code | Pending account |
| `POST /auth/login`, `POST /auth/logout` | Start or end a session | Public; signed in |
| `GET /me` | Identity, roles, permissions, next step | Signed in |
| `GET`, `PATCH /me/profile` | Read or edit own profile, skills, interests | Own data only |
| `POST /me/roles` | Add a self-service role | Restricted roles refused |
| `PUT /me/workspace` | Switch workspace | Role held |
| `GET /users/{id}` | View another profile | Signed in; no email or status returned |
| `GET /reference/skills`, `/reference/interests` | Lists for selection | Signed in |

New compared with Phase 1: a fresh demo code and workspace switching. People search stays in Phase 3.
"Own data" addresses contain no user ID, so there is nothing to alter to reach another person.

## 6. Security controls

| Risk | Control |
|---|---|
| Password guessing | Attempt limits, slow hash, minimum length |
| Stolen or fixed session | HttpOnly cookie, new ID at sign-in, server-side end at sign-out |
| Forged request from another site | Anti-forgery token, SameSite |
| Self-promotion to a restricted role | Server accepts three named roles only |
| Extra fields sent in a request | Fixed request formats; unknown fields refused |
| Script in profile text | Plain text only; length limits |
| Private data exposure | Separate response formats for own and other profiles |
| Hidden misuse | Audit of registration, sign-in, failure, sign-out, role and profile changes, without content or secrets |

## 7. Screens

Landing, Register, Demo Verification, Sign in, Onboarding (three steps), My Profile, Edit Profile, User Profile, a basic Account page with sign-out, and a simple role switcher. The full navigation and dashboard belong to Step 9; until then sign-in leads to My Profile. The system status page moves to `/status`.

## 8. Order of work

| Part | Work | Must pass before continuing |
|---|---|---|
| 8A | Migrations, registration, verification | Duplicate, validation and expiry tests |
| 8B | Sign-in, sign-out, sessions, limits, audit | Session and attack tests |
| 8C | Profile, skills, interests | Ownership and conflict tests |
| 8D | Roles, permissions, workspace | Refusal test for each rule |
| 8E | Screens | Component, keyboard and accessibility tests |
| 8F | Full journey in a browser, documents | All 16 criteria and every Step 7 test |

Work happens on `feature/step-8-identity`, with local commits only. The 20 existing tests must keep passing. If the backend changes, its 10 tests are first rewritten to check the same behaviour, and all 20 must pass before part 8A begins.

Main tests: registration (valid, duplicate, different letter case, double submission), sign-in (wrong password, unknown email, suspended, limited), session (expired, ended, fixed), profile (validation, simultaneous edits, another user's data), roles (add, duplicate, restricted, unheld workspace), and the complete journey in a browser.

## 9. New libraries

Backend libraries depend on P2-01. For Spring Boot they are Spring Session JDBC and Bouncy Castle; for NestJS see the [comparison](../00-PHASE-2-OVERVIEW/backend-technology-comparison.md). Frontend: React Hook Form and Zod (forms), React Aria Components (accessible skill picker and menu), Playwright (browser tests using the installed Edge). Versions and vulnerabilities are checked before use.

## 10. Provisional defaults

None of these is approved by the client.

| Default | Question | If the client disagrees |
|---|---|---|
| Several roles on one account | Q-05 | Restrict role adding; small change |
| Six proposed roles | Q-02 | Reference data and permission map |
| Profile visible to all signed-in users | Q-23 | Add visibility table and settings |
| No verification of clients or recruiters | Q-12 | Add an approval state |
| Notice that users must be 18 or over; no age stored | Q-16 | Registration and legal text |
| Fields: name, headline, summary, city and state, skills, interests | Q-23 | Small form and table change |
| Demo privacy notice instead of legal terms | Q-09 | Client supplies text; add a consent record |
| Session lengths and password rules | Q-20 | Settings only |

## 11. Future requirements

These are outside the POC and must not appear as working features.

| Requirement | Needed first |
|---|---|
| Password reset | Approved email provider, safe reset links |
| Phone verification | Approved SMS provider, consent wording, reason for collecting numbers |
| Profile photos | File storage, scanning, size limits, moderation |
| Account deletion | Retention rules and legal advice (Q-18) |
| Administration screens | Client decision (Q-17), audited access, restricted accounts |
| Role removal | Agreed effect on existing projects and proposals |
| Neutral message for duplicate registration | Approved email provider |
| Multi-factor sign-in, data export, experience and education fields | Client decision |
