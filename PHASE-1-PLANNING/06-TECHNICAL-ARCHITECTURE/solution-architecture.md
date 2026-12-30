# High-Level Technical Architecture and Decision Register

The recommended POC is one React web application, one Spring Boot application divided into strict modules, and one PostgreSQL database. It is small enough to build quickly and keeps the boundaries needed to grow.

```mermaid
flowchart TB
    UI["Responsive web app<br/>React + TypeScript"] -->|"HTTPS, /api/v1"| SEC["Session, permission and validation checks"]
    subgraph APP["Spring Boot modular monolith"]
        SEC --> ID["Identity and Profile"]
        SEC --> CON["Connect"]
        SEC --> FRE["Freelancing"]
        SEC --> LRN["Learn"]
        SEC --> JOB["Jobs"]
        SEC --> CHT["Chat"]
        SEC --> ADM["Administration<br/>if approved"]
        AUD["Audit and notifications"]
        ADP["Integration adapters"]
    end
    APP --> DB[("PostgreSQL<br/>one schema per module")]
    ADP -.-> STUB["Stubs: payment, messaging, job feed"]
    UI -.-> VID["External video links"]
```

## Principles

1. A module owns its data. Others ask it through a small public interface.
2. Identity is the one shared dependency.
3. Every permission is checked on the server.
4. An outside service is reached only through an adapter.
5. Simulated responses identify themselves.
6. Nothing is added to the POC only for possible future scale.

## Which modules depend on which

| Module | May ask | For |
|---|---|---|
| All | Identity | User, roles, public profile |
| Connect | Learn | Resource card in a post |
| Chat | Connect, Freelancing, Jobs | "May these two people talk about this?" |
| Dashboard (application layer) | All | Short summaries |
| Freelancing, Learn, Jobs | Identity only | – |

No circular dependency exists. Audit and notifications listen for events published by modules.

## Technology decision register

| ID | Decision | Choice | Alternatives considered | Reason | Class |
|---|---|---|---|---|---|
| TDR-01 | Client type | Responsive web | Native apps, PWA first | Named in the brief | CONFIRMED §6 |
| TDR-02 | Frontend | React with TypeScript | Angular, Vue | Named in the brief; "team's established equivalent" is allowed | CONFIRMED §6 |
| TDR-03 | Build tool | Vite, single-page application | Next.js | Signed-in application with little need for server rendering; keeps one backend | RECOMMENDATION |
| TDR-04 | Backend | Spring Boot REST | Node.js, .NET | Named in the brief if it matches team skills; Nova5 to confirm | CONFIRMED conditional §6 |
| TDR-05 | Structure | Modular monolith | Microservices, unstructured monolith | See [backend-architecture.md](backend-architecture.md) | RECOMMENDATION |
| TDR-06 | Database | PostgreSQL, one schema per module | MySQL, document database | Relational data; meets "avoid one coupled schema" | CONFIRMED type §6; schemas RECOMMENDATION |
| TDR-07 | Sign-in | Server session in a secure cookie | Browser-stored tokens | Simple to revoke; script cannot read it | RECOMMENDATION |
| TDR-08 | Chat updates | Polling | WebSocket, managed messaging | Enough for the demonstration | CONFIRMED option §6 |
| TDR-09 | Search | PostgreSQL queries and indexes | Search engine | Demo-sized data | RECOMMENDATION |
| TDR-10 | Files | No uploads; bundled sample images | Object storage | Avoids storage, scanning and moderation work | CONFIRMED option §6 |
| TDR-11 | Styling | CSS Modules with design tokens | Utility CSS, complete UI kit | Easy rebranding and original look | RECOMMENDATION |
| TDR-12 | Hosting | Containers; AWS later | Direct server install | Runs before AWS access arrives | RECOMMENDATION |
| TDR-13 | Payment provider | None | – | Not approved | CLIENT DECISION REQUIRED (Q-06) |
| TDR-14 | Identity provider | None; demo sign-in | – | Not selected | CLIENT DECISION REQUIRED (Q-21) |

## Version note

Use versions that are in open-source support on the day implementation starts. Published reports say free support for Spring Boot 3.5 ended on June 30, 2026, and that 4.0 is close to its end, which points to 4.1 or later. Spring Boot 4 needs Java 17 as a minimum ([Spring Boot 4.0 release notes](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.0-Release-Notes)). Confirm dates on spring.io first. **Developer computers still using Java 8 cannot run it and need a newer JDK.**
