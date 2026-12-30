# Integration Architecture

Each outside service is hidden behind an adapter: a small interface written in the platform's own terms. The POC uses a stub, and an approved provider can replace it later.

```mermaid
flowchart LR
    FRE["Freelancing"] --> P["Payment interface"]
    ID["Identity"] --> M["Messaging interface"]
    LC["Learn and Connect"] --> V["Video link interface"]
    JOB["Jobs"] -.-> J["Job feed interface"]
    P --> PS["POC: simulated status"]
    M --> MS["POC: demo code, nothing sent"]
    V --> VS["POC: check host, link or embed"]
    J -.-> JS["POC: not built, seeded jobs"]
    PS -.-> FP["Future: approved provider"]
    MS -.-> FM["Future: approved provider"]
    JS -.-> FJ["Future: licensed feed"]
```

| ID | Integration | Interface offers | POC | Before a real provider |
|---|---|---|---|---|
| IA-01 | Payment | Get status for a milestone | Simulated | Business model, provider, compliance and tax review (Q-06) |
| IA-02 | Email | Send a named message to a user | Simulated | Provider, sender domain, consent rules |
| IA-03 | SMS | Same as email | Simulated through the same stub | Provider, US consent and carrier registration review |
| IA-04 | WhatsApp | Same as email | Not demonstrated | Confirmed need, business account, approved templates |
| IA-05 | External video | Check link; give embed address | **Working** for allowed hosts | Provider terms and privacy review |
| IA-06 | Job feeds | Import jobs with source and licence | Documented only | Contract and licence; no scraping (Q-07) |
| IA-07 | Cloud storage | Store and retrieve a file | Not used | AWS access, scanning, retention rules |

## What is working, simulated or future

| Working in POC | Simulated in POC | Future |
|---|---|---|
| Accounts, profiles, feed, projects, proposals, learning, jobs, applications, chat, external video links | Contact verification, payment status, sample notifications, milestone progress | Real payments, email, SMS, WhatsApp, job feeds, uploads, identity provider |

## Adapter rules

1. Provider names and formats never appear outside the adapter.
2. Stub responses contain `simulated: true`, which causes the visible label.
3. The active adapter is chosen by configuration. A real provider cannot start without its credentials.
4. Real adapters need time limits, controlled retries and duplicate protection.
5. Incoming provider messages must have their signature checked.

**Video embeds:** use the provider's privacy-enhanced address where available, and load the player only after the user chooses to play. This limits third-party tracking and speeds up the page.
