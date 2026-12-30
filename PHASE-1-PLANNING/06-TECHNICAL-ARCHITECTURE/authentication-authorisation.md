# Authentication and Authorisation Plan

## Sign-in for the POC

The POC uses its own demo sign-in with synthetic accounts, because no production identity provider is selected (Q-21). This is allowed by brief §6.

| Topic | Plan | Class |
|---|---|---|
| Session | Random session ID in a cookie marked HttpOnly, Secure and SameSite=Lax; session data on the server | RECOMMENDATION |
| Session length | Proposed 30 minutes idle and 8 hours maximum, to be reviewed | RECOMMENDATION |
| New session ID | Issued at sign-in to prevent session fixation | RECOMMENDATION |
| Cross-site protection | Anti-forgery token on every state-changing request | RECOMMENDATION |
| Passwords | Hashed with Argon2id or bcrypt through the framework; at least 12 characters; paste allowed; no forced symbol rules | RECOMMENDATION |
| Attempts | Limited by account and address; generic error text | RECOMMENDATION |
| Demo passwords | Supplied outside the repository and changed after each external presentation | RECOMMENDATION |

**Why not store a token in the browser?** Tokens in browser storage can be read by injected scripts and are harder to cancel at once. With one web application and one server, a session cookie is simpler and safer. If native apps or outside clients are approved, token-based access through an identity provider should be added.

```mermaid
sequenceDiagram
    actor U as User
    participant W as Web app
    participant S as Server
    U->>W: Email and password
    W->>S: Sign in
    S->>S: Check attempts, password, ACTIVE status
    S-->>W: Secure session cookie
    W->>S: Request a protected item
    S->>S: 1 Session  2 Role  3 Ownership  4 Status
    alt All pass
        S-->>W: Data and allowed actions
    else Not a party
        S-->>W: 404 and audit event
    end
```

## Authorisation

| Layer | Question | Example |
|---|---|---|
| Account | Is it ACTIVE? | Suspended users are refused at the next request |
| Role | May this kind of user do this at all? | Only Clients create projects |
| Ownership | Is it theirs? | Only the project owner reads its proposals |
| Status | Is it possible now? | No proposal to a cancelled project |

- Checks live in the use-case layer, so every route to an action is covered.
- Access is refused unless a rule allows it.
- Lists are filtered in the query. Private rows are never loaded and then hidden.
- The rules are ACR-01 to ACR-12 in [access-control.md](../02-USER-ROLES-PERMISSIONS/access-control.md); each needs an automated test.
- Role changes are read from the database on each request, not kept in the session.

## Path to production

Identity sits behind one module with a separate Credential record. A managed provider can therefore replace password handling without changing the user ID used by the other modules. Multi-factor sign-in, password reset, single sign-on and account recovery belong to that step.
