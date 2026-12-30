# Project Understanding

This document explains what the client is asking for and what it means in practice. The source is the Nova5 POC brief dated 30 December 2026 ("the brief").

## What the platform is

The Unified Social Networking Platform brings five activities into one web product with one account and one profile:

| Module | Purpose | Main users |
|---|---|---|
| U Connect | Professional and social networking: profiles, connections, posts | All users |
| U Freelancing | Clients post projects; freelancers send proposals | Clients, freelancers |
| U Learn | Find, save and share learning resources | Learners, resource publishers |
| Unified Job Dashboard | Find, save and apply for jobs | Job seekers, recruiters |
| U Chat | One-to-one messages linked to a person, project or job | All users |

## What the client needs now

The client is validating an idea, not buying a finished platform. The hybrid POC must give stakeholders enough evidence to decide whether to fund an MVP. That evidence has four parts (brief §5):

1. High-fidelity clickable screens.
2. Working web screens.
3. A few live backend functions.
4. Simulated integrations where access or approval is missing.

## What the requirements mean in practice

| The brief says | Practical meaning |
|---|---|
| One user identity and profile (§2) | Every module points to the same user ID. This must be designed first, because changing it later affects everything. |
| Module-specific roles (§3) | "Freelancer" or "Recruiter" is something a user *has*, not a separate account. |
| Users can switch between experiences (§2) | Switching must be visible in the demonstration. It is the main proof of the concept. |
| Cross-module hand-offs (§16) | Sharing learning to the feed and starting a chat from a job or project matter more than extra features inside a module. |
| A connection does not grant access (§7) | Each private item checks its own parties. Social links are never used as a permission. |
| Payment as a placeholder (§4) | A labelled status only: no payment fields and no provider. |
| Adapter interfaces (§6) | The POC talks to a stand-in, so a real provider can replace it later. |
| Demo data clearly identified (§16) | Labelling is an acceptance condition, not decoration. |

## How the modules connect

```mermaid
flowchart LR
    ID["One account and profile"] --> CON["U Connect"]
    ID --> FRE["U Freelancing"]
    ID --> LRN["U Learn"]
    ID --> JOB["Job Dashboard"]
    ID --> CHT["U Chat"]
    LRN -->|share resource| CON
    FRE -->|contact about project| CHT
    JOB -->|contact about job| CHT
    CON -->|message a connection| CHT
```

The profile supplies skills to freelancing and jobs. U Chat depends on the other modules for context. U Learn depends on U Connect for sharing. The build order therefore starts with identity, then the feed, then an item to open, then chat. This matches the brief's thin vertical slice (§14).

## What is needed later, and what is not needed now

- **Later, if approved:** live payments, licensed job feeds, richer chat, moderation, production identity, native apps, full learning management.
- **Not needed for the POC:** production scale, security certification, service-level commitments and final cloud costs.

The full boundary is in [poc-scope.md](poc-scope.md).

## Main difficulty

The brief's first risk is that five substantial products are being combined (§11). Phase 1 controls this in three ways: every requirement has a POC status, every page has a priority, and the prototype plan names a minimum set of screens.

Conflicts between the brief and the Phase 1 master prompt are recorded in [assumptions-and-open-questions.md](assumptions-and-open-questions.md).
