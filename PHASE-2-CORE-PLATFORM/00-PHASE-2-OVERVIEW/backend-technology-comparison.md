# Spring Boot and NestJS Compared

**Status:** Open Nova5 decision (P2-01). Spring Boot stays in place until Nova5 approves a change.

Both can build this platform well. The deciding factor is who will maintain it.

| Topic | Spring Boot (Java) | NestJS (TypeScript) |
|---|---|---|
| Maintenance by the team | Needs Java and Spring knowledge. No Java was found in the team's two other projects; one has 67 Kotlin files, which run on the same platform and may indicate related experience. | Same language as both projects (about 380 JavaScript/TypeScript files) |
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

The evidence comes from two repositories only. It cannot show skills that were not used there.
