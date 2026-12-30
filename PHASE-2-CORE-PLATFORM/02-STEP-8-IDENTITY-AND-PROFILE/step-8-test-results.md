# Step 8 Test Results

**Date:** December 30, 2026. **Computer:** Windows 11, Node 22.17.1, PostgreSQL 17.5, Microsoft Edge.
**Result:** all 16 acceptance criteria pass. Tested by the development side only; no independent review yet.

| Set | Count | What it uses |
|---|---|---|
| Backend | 89 pass | The real application and a real PostgreSQL database |
| Frontend | 34 pass | The whole web application with a pretend server |
| Browser journeys | 8 pass | Edge, frontend, backend and database together |
| Smoke test | 5 of 5 pass | The running development system |

The 20 checks from Step 7 are included and pass.

## Acceptance criteria

| No. | Criterion | Result | Evidence |
|---|---|---|---|
| 1 | Register | Pass | Backend and browser journey |
| 2 | Duplicate registration | Pass | Different letter case; five submissions at the same moment create one account |
| 3 | Log in | Pass | Also by keyboard alone |
| 4 | Log out | Pass | A copied cookie stops working; the Back button shows nothing private |
| 5 | Demo authentication | Pass | Five people; refused when demo mode is off |
| 6–8 | Create, view and edit the common profile | Pass | Browser journey; two tabs cannot overwrite each other |
| 9 | Skills and interests | Pass | Chosen in onboarding, changed in Edit profile |
| 10 | Several roles on one account | Pass | Still one account and one profile |
| 11 | Role switching | Pass | Permissions identical before and after |
| 12 | Protected routes | Pass | Visitors go to sign-in and then return to the page they wanted |
| 13 | Backend permission checks | Pass | Every endpoint tested with a visitor and an unverified account |
| 14 | No access to unauthorized records | Pass | No address can change another person; unavailable people give one answer |
| 15 | Authentication and profile tests pass | Pass | See the counts above |
| 16 | Demo-only functions labelled | Pass | Page notice, simulated verification, demo accounts and account page |

## Security tests

| Attack or fault | Result |
|---|---|
| Session ID planted before sign-in | Ignored |
| Idle session, or one older than 8 hours | Refused |
| Twelve wrong passwords sent together | No more than five checked, then blocked |
| Eight code guesses sent together | Five counted, then refused |
| Anti-forgery token missing or from another session | Refused |
| Extra fields such as `roles` or `status` | Refused |
| Restricted role requested directly | Refused and recorded |
| Suspended during a session | Stopped at the next request |
| Reading cookies or storage from page code | Nothing secret visible |
| Audit events changed or deleted by the application | Refused by PostgreSQL |
| Demo mode in production | Application does not start |

## Accessibility and layout

Automated checks (axe) found no problems on the pages of the journeys, and nothing was wider than a 320-pixel screen. This is not proof of WCAG conformance. No test with a real screen reader has been done.

## Problems found and corrected

1. The page crashed when a session ended, before sign-in could be shown.
2. A fast double press sent registration twice. One account was created, but a wrong error could appear.
3. Signing out could lead to the sign-in page instead of the start page.
4. The error list did not follow the order of the fields.

## Known limits

- Tested on one computer and in Edge only. Firefox and Safari are not tested. Safari may need local HTTPS for the secure cookie.
- When a session ends while somebody edits a profile, unsaved text is lost.
- The main script is about 160 kB compressed. Splitting it by module is planned with the module pages.
- This computer has Node 22.17.1. `react-router` officially needs 22.22 or newer. Everything passed, but Node should be updated.
- Automated checks on GitHub are not configured, because nothing has been pushed.
