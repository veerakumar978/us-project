# Roles and Permissions

Four separate questions are answered for every protected action:

| Question | Answered by |
|---|---|
| Who is it? | The session |
| Which roles are held? | `identity.user_role` |
| What may they do? | The role-to-permission map in `backend/src/identity/access/roles.ts` |
| Is it their own record? | "Own data" addresses take the person from the session, never from the request |

## Matrix

| Permission | Professional | Freelancer | Client | Learner | Recruiter | Administrator |
|---|---|---|---|---|---|---|
| `PROFILE_VIEW` | Yes | | | | | |
| `PROFILE_EDIT_OWN` | Yes | | | | | |
| `ROLE_ADD_SELF` | Yes | | | | | |
| `WORKSPACE_PROFESSIONAL` | Yes | | | | | |
| `WORKSPACE_FREELANCER` | | Yes | | | | |
| `WORKSPACE_CLIENT` | | | Yes | | | |
| `WORKSPACE_RECRUITER` | | | | | Yes | |

Everybody holds Professional, so other roles add to it.

| Role | How it is obtained |
|---|---|
| Professional | Automatically at registration |
| Freelancer, Client, Learner | Added by the person, after confirmation |
| Recruiter | Demo data only, until verification rules are agreed (Q-12) |
| Administrator | Defined but held by nobody (Q-17) |

Roles cannot be removed yet. The effect on existing projects and proposals must be agreed first.

## Switching workspace

The chosen workspace is a **viewing preference**. The server never uses it to decide what is allowed. A test switches through every workspace and confirms that permissions, roles, account and session stay identical. The database also refuses a workspace for a role that is not held.

In Step 8 the switch is remembered and shown. The pages of each workspace arrive in Step 9 and Phase 3.

## Adding a protected endpoint

1. Add a permission to `PERMISSIONS` and give it to roles in `ROLE_PERMISSIONS`.
2. Put `@RequirePermission('…')` on the endpoint. **An endpoint without a rule is refused.**
3. If the record belongs to somebody, also check the owner in the service. A permission alone never proves ownership.
4. Add a test for each refusal. A general test already checks that every endpoint refuses visitors and unverified accounts.
