# Phase 2 Decision Register

This continues the Phase 1 registers. Classes are the same: CONFIRMED, ASSUMPTION, RECOMMENDATION, CLIENT DECISION REQUIRED. "Nova5" means approved by the project owner at Nova5, not by the client.

| ID | Decision | Class | Reason or effect |
|---|---|---|---|
| P2-01 | Backend technology (TDR-04) | Awaiting Nova5 confirmation | Nova5's rule: Spring Boot if an owner and a reviewer are identified, otherwise NestJS. Neither was identified. See the [assessment](backend-technology-comparison.md). |
| P2-02 | No separate clickable prototype | CONFIRMED by Nova5 | Saves a stage; screens may need rework after client review |
| P2-03 | Provisional name, colours and type | ASSUMPTION (Q-11) | Changed in one file, `frontend/src/design-system/tokens.css` |
| P2-04 | Java 21, Spring Boot 4.2 | RECOMMENDATION | Spring Boot 4.2 supports Java 17 to 27; 21 is a long-term release and was available |
| P2-05 | TypeScript 6, not 7 | RECOMMENDATION | The linting tools do not support version 7 yet |
| P2-06 | One Identity module holds account and profile | CONFIRMED in Phase 1 | The Phase 2 prompt suggested two packages |
| P2-07 | Permissions checked through one role-to-permission map in code | RECOMMENDATION | Permission-based rules without an unnecessary table; built in Step 8 |
| P2-08 | No photo upload, phone, experience or education fields | RECOMMENDATION | Not in Phase 1; avoids extra personal data |
| P2-09 | Profile visible to signed-in users, no settings | CLIENT DECISION REQUIRED (Q-23) | Settings can be added when options are agreed |
| P2-10 | Sample notifications are included | CONFIRMED by Nova5 | Was optional in Phase 1 |
| P2-11 | Two database accounts: owner and application | RECOMMENDATION | A fault in the application cannot change table structure |
| P2-12 | `GET /api/v1/health` added to the API list | RECOMMENDATION | Needed to check the system; reveals no versions |
| P2-13 | `main` and short feature branches, no `develop` | RECOMMENDATION | Enough for a small team |
| P2-14 | Development database runs from `.local/` on port 5440 | RECOMMENDATION | Leaves existing PostgreSQL servers unchanged; no administrator password needed |
| P2-15 | Step 7 accepted | CONFIRMED by Nova5 | Based on the reported test results |
| P2-16 | Step 8 scope and order | CONFIRMED in principle by Nova5, with added requirements | [Step 8 plan](../02-STEP-8-IDENTITY-AND-PROFILE/step-8-plan.md). Coding waits for P2-01. |
| P2-17 | Session cookie is always Secure, including development | CONFIRMED by Nova5 | Development uses `http://localhost`, which main browsers treat as safe; to be tested |
| P2-18 | Assigned roles, active role and permissions are separate | CONFIRMED by Nova5 | The active role never affects an access decision |
| P2-19 | Password reset, phone verification, photos, account deletion and admin screens come later | CONFIRMED by Nova5 | Listed as future requirements in the Step 8 plan |

## Possible rework

| Area | Trigger | Expected effect |
|---|---|---|
| Colours, logo, name | Q-11 | Small: tokens and header |
| Role choices and switcher | Q-02, Q-05 | Medium: Step 8 and 9 screens |
| Profile fields and visibility | Q-23 | Medium: profile API and screens |
| Whole backend | P2-01 | Small now, large after Step 8. The database design, API contract and frontend remain usable with either choice. |
