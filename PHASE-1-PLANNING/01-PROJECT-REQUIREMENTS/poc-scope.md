# POC Scope

The boundary below follows brief §8. A change to it needs a recorded client decision.

## In scope

| ID | Item | Delivered as | Requirements |
|---|---|---|---|
| SCP-01 | Responsive web interface for five modules | Prototype and working screens | PLAT-001, 002, 005 |
| SCP-02 | Demo registration and common profile | Working; verification simulated | AUTH-001 to 006, USER-001 to 005 |
| SCP-03 | Sample feed and basic interactions | Working | CON-001 to 011 |
| SCP-04 | Sample projects and proposals | Working | FREE-001 to 008, 011 |
| SCP-05 | Project status and payment concept | Simulated | FREE-009, 010 |
| SCP-06 | Learning catalogue and details | Working | LEARN-001 to 006 |
| SCP-07 | Job listing, search, filters and application | Working with sample jobs; no real employer receives anything | JOB-001 to 006 |
| SCP-08 | One-to-one chat | Working; new messages arrive by polling | CHAT-001 to 006 |
| SCP-09 | Selected APIs and development database | Working | All of the above |
| SCP-10 | Synthetic demo data | Seeded and resettable | ADMIN-001 |
| SCP-11 | Simulated integrations | Stubs | INT-001 to 004 |
| SCP-12 | Walkthrough, findings and MVP recommendations | Documents and demonstration | Brief §13 |

### Optional items

These are supported by the brief or useful to the demonstration, but should be dropped first if time is short:

- Recruiter posting and applicant review (JOB-007 to 009). **Recommended to include**, because the brief says it can be represented.
- Publishing a learning resource (LEARN-007).
- Saved Items view, sample notifications, follow, and edit or delete post (PLAT-007, PLAT-006, CON-010, CON-003).

## Out of scope

| ID | Item | Source |
|---|---|---|
| OOS-01 | Production-scale network or public launch | §8 |
| OOS-02 | Native mobile applications, unless separately agreed | §8 |
| OOS-03 | Live payments, escrow, wallet or payouts | §8 |
| OOS-04 | Production KYC/AML and regulated workflows | §8 |
| OOS-05 | Full LMS, video hosting, creator monetisation | §8 |
| OOS-06 | Large-scale real-time chat, moderation and anti-abuse | §8 |
| OOS-07 | Unapproved job feeds, and any scraping | §8, §11 |
| OOS-08 | Security certification, penetration test or SLA | §8 |
| OOS-09 | Final AWS cost or production capacity commitment | §8 |

## Working, simulated or prototype only

| Type | What the audience sees | How it is labelled |
|---|---|---|
| Working | Data is saved and still present after reload | "Demo data" where records are seeded |
| Simulated | A realistic response from a stand-in | "Simulated" beside the element |
| Prototype only | Linked images with no data behind them | "Prototype" on the presentation |

The presenter should state which type is being shown at each step.
