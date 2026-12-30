# Decisions Register

This register lists what is settled, what Nova5 recommends and what the client must decide. Full question text is in [assumptions-and-open-questions.md](../01-PROJECT-REQUIREMENTS/assumptions-and-open-questions.md). Technology choices are in the TDR register in [solution-architecture.md](../06-TECHNICAL-ARCHITECTURE/solution-architecture.md).

## Confirmed by the brief

| ID | Decision | Brief |
|---|---|---|
| PD-01 | Five modules on one platform with one identity and profile | §2, §3 |
| PD-02 | Module-specific roles and permissions | §3 |
| PD-03 | Hybrid POC: prototype, working screens, some live functions, simulations | §5 |
| PD-04 | Responsive web first | §6 |
| PD-05 | Outside services behind adapters | §6 |
| PD-06 | Shared user ID; connections do not grant access to private items | §7 |
| PD-07 | No live payments, KYC, full LMS, video hosting, scraping or SLA | §8 |
| PD-08 | Build order: login and profile, feed, open an item, chat | §14 |
| PD-09 | Original design; no copied assets | §15 |
| PD-10 | Demo data and simulations are labelled | §16 |

## Recommended for team or client review

| ID | Recommendation | Reason |
|---|---|---|
| PD-11 | Roles are added to one account; Professional is the base | Avoids separate accounts |
| PD-12 | Switching workspace never changes permissions | Safer and easier to understand |
| PD-13 | Job seeker and Creator are not roles in the POC | Fewer rules, same demonstration |
| PD-14 | Contact rule ACR-05 for starting chats | Useful contact without open messaging |
| PD-15 | Combine pages that show the same content | Fewer screens and clicks |
| PD-16 | 21-screen first prototype | Covers all modules at controlled cost |
| PD-17 | Include simple recruiter screens if time allows | Shows both sides of hiring |
| PD-18 | No administration screens in the POC | Not requested by the brief |
| PD-19 | Target WCAG 2.2 AA without claiming compliance | Quality and lower later rework |
| PD-20 | Modular monolith with one schema per module | Speed with clear boundaries |
| PD-21 | Applications keep a snapshot of the shared profile | Fair and predictable for both sides |

## Client decisions, in the order to ask

### P1: before detailed design

| Question | Topic | Default used now | Cost of a late change |
|---|---|---|---|
| Q-10 | Meaning of "Phase 1", deadlines | Planning only | High: expectations |
| Q-01 | U DOT Support | Not used | High: may change screens |
| Q-02 | Main user groups | Six proposed roles | High |
| Q-05 | Several roles per account | Yes | High: identity and navigation |
| Q-08 | Web only or also mobile app | Web only | High: extra design stream |
| Q-11 | Name, brand, market | Working name, provisional colours, US | Medium: tokens limit the effect |
| Q-03 | Purpose of U Connect | One professional-social feed | Medium |
| Q-13 | Who may chat; MVP features | ACR-05, text only | Medium |
| Q-23 | Profile visibility | Signed-in users | Medium |
| Q-04 | "S grow" | Three availability values | Low |
| Q-17 | Administration in demonstration | No | Medium |
| Q-24 | Who approves | Not known | High: approvals can stall |

### P2: before building

Q-06 payment and revenue model, Q-07 job source, Q-09 AWS, content and credentials, Q-12 verification, Q-14 learning publishers, Q-15 public-sector use, Q-16 age and location, Q-19 budget format, Q-20 browsers and performance.

### P3: before the MVP

Q-18 retention and deletion, Q-21 identity provider, Q-22 US data location.

## For Nova5 to settle internally

| ID | Item |
|---|---|
| INT-A | Confirm team skills match React and Spring Boot (TDR-02, TDR-04) |
| INT-B | Confirm the company name spelling used in client documents (CF-08) |
| INT-C | Name the Phase 2 design lead and technical reviewer |
