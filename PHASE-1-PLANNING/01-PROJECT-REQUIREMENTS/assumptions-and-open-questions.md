# Assumptions, Conflicts and Open Questions

This register is the single source for assumption (ASM), conflict (CF) and question (Q) IDs.

## Temporary assumptions

| ID | Assumption used for planning | If it is wrong | Question |
|---|---|---|---|
| ASM-01 | Responsive web only | A mobile design and build stream is added | Q-08 |
| ASM-02 | One user may hold several roles | Identity, menus and permissions change | Q-05 |
| ASM-03 | Payment is a labelled concept only | Large addition: provider, compliance, security | Q-06 |
| ASM-04 | Jobs are seeded or entered by recruiters | A licensed feed must be integrated | Q-07 |
| ASM-05 | Chat is one-to-one text with polling | Chat architecture and design change | Q-13 |
| ASM-06 | US audience: English, US dates, US dollars | Formats, content and legal review change | Q-11 |
| ASM-07 | Users add Freelancer, Client and Learner themselves; Recruiter and Admin are assigned by the team | Approval screens are needed | Q-12 |
| ASM-08 | One feed; posts are visible to all signed-in users | Feed queries and controls change | Q-03 |
| ASM-09 | Availability values are Available, Partly available, Not available | Labels and possibly behaviour change | Q-04 |
| ASM-10 | Any signed-in user may publish a learning resource in the POC | A creator approval flow is needed | Q-14 |
| ASM-11 | Users are aged 18 or over | Legal and design review for minors | Q-16 |
| ASM-12 | "Unified Social Networking Platform" is a working name | Brand update | Q-11 |
| ASM-13 | The team uses its own development environment until AWS access arrives | Hosting plan changes | Q-09 |
| ASM-14 | Projects may show a free-text budget note that triggers no payment | Field is removed or structured | Q-19 |

## Conflicts and ambiguities

| ID | Conflict | Handling for now |
|---|---|---|
| CF-01 | **"Phase 1" has two meanings.** In the brief it is the whole POC, including the build. In the master prompt it is planning only, and Phase 2 is prototype design. | This package uses the master prompt's meaning. It covers brief stage 1, the structural part of stage 2 and stage 3. Confirm the wording with the client before using "Phase 1 complete" (Q-10). |
| CF-02 | **Target market.** The master prompt says US; the brief lists the market as unconfirmed (§11). | ASM-06; confirm in Q-11. |
| CF-03 | **Payment reference.** The brief names Razorpay, which is mainly associated with India, while the stated audience is the US. | Treated as a concept reference only. No provider is recommended (Q-06). |
| CF-04 | **Administrator role.** The prompt includes it; the brief only asks whether administrators are a user group (§12) and puts moderation out of scope. | Admin screens are not in the required POC set (Q-17). |
| CF-05 | **Chat between connections.** The brief wants chat between connected users (§3) but says a connection must not open a private chat (§7). | A connection may *start its own* conversation, but never opens anyone else's. Confirm in Q-13. |
| CF-06 | **Who may publish learning content.** The brief says "users or approved creators" (§3). | ASM-10; confirm in Q-14. |
| CF-07 | **Module names vary:** "U Learn" and "U Learning"; "Unified Job Dashboard" and "U Jobs". | "U Learn" and "Unified Job Dashboard" are used, with "Jobs" as the menu label. |
| CF-08 | **Company name spelling.** The PDF brief uses "Techonologies"; other documents use "Technologies". | This package uses "Technologies". Nova5 should confirm its registered name. |
| CF-09 | **Public-sector expectations** appear in the prompt but not in the brief. | Used as a quality direction only, not as a legal requirement (Q-15). |

## Questions for the client

**P1** is needed before detailed design, **P2** before building, **P3** before the MVP. Q-01 to Q-09 are the brief's own questions (§12).

| ID | Priority | Question | What it affects |
|---|---|---|---|
| Q-01 | P1 | What is "U DOT Support", and which screens or workflows are reference material? | All modules |
| Q-02 | P1 | Who are the primary user groups, in order of importance? | Roles, dashboard, demonstration |
| Q-03 | P1 | Is U Connect public social, professional, or both with separate feed controls? | Feed, visibility |
| Q-04 | P1 | What does "S grow" mean in the availability requirement? | Freelancer status |
| Q-05 | P1 | Can one account hold and switch between several roles? | Identity, navigation |
| Q-06 | P2 | Is payment a concept only, or is a real gateway expected later? Which model, and how will the platform earn revenue? | Engagements, compliance |
| Q-07 | P2 | Are jobs posted by employers, supplied by licensed APIs, or both? | Job data |
| Q-08 | P1 | Is the POC web only, or web plus a mobile app demonstration? | Design effort |
| Q-09 | P2 | Who provides AWS access, branding, sample content, legal policies and API credentials, and when? | Hosting, content |
| Q-10 | P1 | Does the client use "Phase 1" for planning or for the whole POC, and what are the deadlines? | Schedule, acceptance |
| Q-11 | P1 | What are the approved name, brand assets and target market? | Visual design |
| Q-12 | P2 | Must employers, recruiters or clients be verified before posting? | Trust, roles |
| Q-13 | P1 | Who may start a chat with whom, and which chat features matter for the MVP? | Chat design |
| Q-14 | P2 | Who may publish learning content, and is approval needed? | U Learn |
| Q-15 | P2 | Will any government body, public institution or federal contract use or fund the platform? | Accessibility duties |
| Q-16 | P2 | What is the minimum age, and which US states or countries will be served? | Legal review, registration |
| Q-17 | P1 | Should administration appear in the demonstration? | Page set |
| Q-18 | P3 | How long is each type of data kept, and what happens when an account is deleted? | Data model |
| Q-19 | P2 | Should projects show a budget? If so, fixed, hourly or a range? | Project form |
| Q-20 | P2 | Which browsers and performance targets matter to the client? | Testing |
| Q-21 | P3 | Is there a preferred identity provider or single sign-on? | Authentication |
| Q-22 | P3 | Must data stay in the US? | Hosting |
| Q-23 | P1 | Which profile fields may other users see, and may users change this? | Profile design |
| Q-24 | P1 | Who signs off design and POC acceptance? | Governance |

## Risk register

| ID | Risk | Response | Source |
|---|---|---|---|
| RSK-01 | Scope is broad | Minimum screen set; optional items dropped first | §11 |
| RSK-02 | Payment model undefined | Placeholder and adapter only | §11 |
| RSK-03 | Job or content rights unclear | Synthetic data; external links only; no scraping | §11 |
| RSK-04 | AWS access late | Containerised build that runs without AWS | §11 |
| RSK-05 | Chat grows in complexity | Polling, text, one-to-one | §11 |
| RSK-06 | Brand or role model changes late | Design tokens; roles stored as data | §11 |
| RSK-07 | Stakeholders mistake simulation for product | Labels and presenter script | Team |
| RSK-08 | P1 answers arrive after design starts | Begin with screens that do not depend on them (see [phase-2-readiness.md](../07-PHASE-2-HANDOVER/phase-2-readiness.md)) | Team |
