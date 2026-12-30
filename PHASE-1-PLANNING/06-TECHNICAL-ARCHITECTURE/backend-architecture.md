# Backend Architecture Plan

## Structure decision (TDR-05)

| Criterion | Unstructured monolith | **Modular monolith** | Microservices |
|---|---|---|---|
| Speed for a POC | Fast at first | Fast | Slow: several deployments and networks |
| Clear module boundaries | Weak | **Strong if checked automatically** | Strong |
| One transaction for one action | Yes | Yes | Difficult across services |
| Operations effort | Low | **Low** | High |
| Later separation | Costly | **Possible module by module** | Already separate |
| Fit with brief §6 and §14 | Poor | **Good** | Too much for a POC |

**Recommendation:** a modular monolith. Split out a module only when there is a measured reason, such as chat needing different scaling.

## Module responsibilities

| Module | Owns | Public interface to others |
|---|---|---|
| Identity and Profile | Users, credentials, roles, profiles, skills, interests | Current user, role check, profile summaries, skill lookup |
| Connect | Requests, connections, follows, posts, comments, reactions | "Are these users connected?" |
| Freelancing | Projects, proposals, engagements, milestones, availability | "May A contact B about project P?"; title |
| Learn | Resources, categories, saved resources | Resource card; "can this user view it?" |
| Jobs | Employers, jobs, saved jobs, applications | "May A contact B about job J?"; title |
| Chat | Conversations, participants, messages | None needed |
| Administration | No business data; calls other modules | None |
| Platform | Audit events, notifications, adapters | Record event; adapter interfaces |

## Inside each module

```text
backend/
└── src/main/java/<base package>/
    ├── identity/
    │   ├── api/          public interface for other modules
    │   ├── web/          REST endpoints, request and response shapes
    │   ├── application/  use cases, permission checks, transactions
    │   ├── domain/       business rules and lifecycles
    │   └── persistence/  database access
    ├── connect/  freelance/  learn/  jobs/  chat/
    ├── admin/            only if approved
    ├── home/             dashboard and saved-item summaries
    └── platform/         audit, notifications, adapters, errors, security
```

Only `api` may be used from outside a module. Spring Modulith or ArchUnit can check this on every build.

## How a request is handled

1. The security layer loads the session and confirms the account is ACTIVE.
2. The endpoint checks the request's shape and limits.
3. The use case checks role, ownership and status (see [access-control.md](../02-USER-ROLES-PERMISSIONS/access-control.md)).
4. Business rules run and data is saved in one transaction.
5. An audit event is recorded where required.
6. The response contains only approved fields. Database objects are never returned directly.

**Example: accept a proposal.** One transaction locks the project, confirms it is OPEN, accepts the proposal, declines the others, creates the engagement and moves the project to IN_PROGRESS. If any part fails, nothing changes.

## Shared rules

| Topic | Rule |
|---|---|
| Validation | Required, length, format, allowed links; business rules in the domain layer |
| Errors | One handler produces the format in [api-outline.md](api-outline.md) |
| Repeated requests | Database uniqueness prevents duplicates; chat uses a client message ID |
| Logging | Structured, with trace ID and user ID; never passwords, codes, cookies, message or proposal text |
| Text output | Stored as plain text; never displayed as HTML |
| Time | Stored in UTC; shown in the user's time zone |
| Testing | Domain unit tests; database tests on real PostgreSQL; a permission test for each ACR rule |
