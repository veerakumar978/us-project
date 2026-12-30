# Spring Boot and NestJS Compared

**Status:** Final assessment presented; awaiting Nova5 confirmation (P2-01). Spring Boot stays in place until then.

Both can build this platform well. The deciding factor is who will maintain it.

| Topic | Spring Boot (Java) | NestJS (TypeScript) |
|---|---|---|
| Maintenance by the team | Needs Java and Spring knowledge. No Java or Spring was found in the team's two other projects. The Kotlin in one of them is a mobile interface (see the assessment below). | Same language as both projects (about 380 JavaScript/TypeScript files) |
| Development complexity | More concepts to learn; many decisions are already made by the framework | Quicker start for this team; more libraries to choose and keep compatible |
| Security | Sessions, request protection, password hashing and access rules come from one maintained project | All achievable, but combined from several packages; more review is needed |
| Scalability | Strong; handles heavy processing well | Strong for request-and-response work like this; heavy processing needs separate workers |
| Module boundaries | Checked by an automated test now | Built-in modules; strict checks need extra lint rules |
| React and TypeScript | Works through the API contract; types can be generated | Works the same way; types and validation can also be shared directly |
| Client brief | Named choice, "if aligned with the team's Java capability" | Permitted if that condition is not met; tell the client |

## Cost of changing

| When | Work affected |
|---|---|
| Now | About 270 lines of Java, 160 lines of tests and some configuration. Database design, SQL migration, API contract, frontend and documents remain. |
| After Step 8 | All sign-in, session, role and permission code and its security tests |
| After Phase 3 | Effectively a new backend |

## Recommendation

- **Keep Spring Boot** if Nova5 can name one person who will own the Java code and a second who can review it.
- **Otherwise choose NestJS before Step 8 begins.** An identity system that nobody on the team can safely correct is a greater risk than either framework's weaknesses.

## Final maintainer assessment

**Question:** does the Kotlin in the other project show that someone can own Spring Boot code? **Answer: no.**

| Evidence | Finding |
|---|---|
| Type of Kotlin | Mobile application screens built with Compose for Android and iOS, with some API calls and sign-in state |
| Server-side Kotlin or Java | None. No Spring, no Java files, no server framework |
| Contributors | Two people committed Kotlin: one regularly, one in a single large commit |
| Named owner or reviewer | No document names one |

Kotlin and Java share a platform and tools, so the regular contributor might learn Spring Boot faster than others. That is potential, not proof. Mobile screens do not exercise server security, transactions, database access or Spring configuration. Commit history also cannot show who wrote the code or what skills people have outside these repositories.

| Nova5's condition for keeping Spring Boot | Met? |
|---|---|
| A developer who can own Java and Spring Boot | Not identified |
| A second person who can review it | Not identified |

**Result:** under Nova5's rule, the backend should move to **NestJS**, unless both people are named now.

## If the switch is confirmed

| Item | Plan |
|---|---|
| Kept | Frontend, API contract, error format, database design, two database accounts, schemas, development database script, smoke test |
| Rewritten in TypeScript | Health endpoint, security defaults, error handling, request reference, configuration |
| Tests | Each of the 10 backend tests is rewritten to check the same behaviour. The 10 frontend tests are unchanged. The total stays at 20 before Step 8 begins. |
| Old code | Removed in one separate commit after the replacement passes. It stays available in Git history. |
| Local database | Recreated, because the migration tool changes. It holds no data, only two empty schemas. |
| Client | Told that the brief's Java condition was not met |

| Need | Proposed library |
|---|---|
| Framework | NestJS 12 with Express |
| Sessions in PostgreSQL | `express-session`, `connect-pg-simple` |
| Password hashing | `@node-rs/argon2` (Argon2id) |
| Request protection | `csrf-csrf` or `csrf-sync`, chosen after review; `helmet` for headers |
| Validation | Zod, also used by the frontend forms |
| Database access and migrations | Kysely with `pg`; `node-pg-migrate` with plain SQL |
| Module boundary check | `dependency-cruiser` |

The published requirements of these libraries are compatible with the installed Node 22.17.1. They have not been installed or tested together yet. Sign-in attempt limits are kept in the database, so they also work with several application copies.
