# Database Design Specification

One PostgreSQL database has one schema per module. The diagram is in [er-diagram.md](er-diagram.md). This is a logical design; no migration scripts are part of Phase 1.

## Design rules

| ID | Rule | Class |
|---|---|---|
| DBR-01 | Every person is referenced by `user_id`, a foreign key to `identity.user`. | CONFIRMED shared ID §7 |
| DBR-02 | Primary keys are UUIDs, so IDs cannot be guessed by counting. | RECOMMENDATION |
| DBR-03 | Foreign keys are used inside a module and towards Identity. Other cross-module links store an ID and are checked by the owning module. | RECOMMENDATION |
| DBR-04 | Every table has `created_at`; changeable tables also have `updated_at` and a version number to detect conflicting edits. | RECOMMENDATION |
| DBR-05 | Uniqueness rules are enforced by the database, not only by the application. | RECOMMENDATION |
| DBR-06 | User accounts are not physically deleted while shared records refer to them; they are anonymised. | RECOMMENDATION (Q-18) |

**Trade-off in DBR-03:** the database cannot guarantee that, for example, a post's `resource_id` still exists in U Learn. In return, modules stay separable. Resources, projects and jobs are therefore archived or closed, never physically deleted, so these links stay valid.

## Entities

**POC** column: Yes = required; Opt = only with the optional feature; Later = not created in the POC.

### Identity (`identity`)

| Entity | Main fields (* required) | Relationships and unique rules | On user deletion | POC |
|---|---|---|---|---|
| User | id*, email*, status* | Unique lower-case email | Anonymised | Yes |
| Credential | user_id*, password_hash or provider reference | 1:1 User | Deleted | Yes |
| UserProfile | user_id*, display_name*, headline, summary, location, avatar_ref | 1:1 User | Anonymised | Yes |
| Role | code*, name*, self_service* | Unique code | – | Yes |
| Permission | code*, description | M:N Role | – | Later; fixed role rules in code are enough for the POC |
| UserRole | user_id*, role_code*, status*, granted_by, granted_at* | Unique (user, role) | Deleted | Yes |
| Skill | id*, name* | Unique name; M:N User through UserSkill | – | Yes |
| Interest | id*, name* | Unique name; M:N User through UserInterest | – | Yes |
| UserSkill, UserInterest | user_id*, skill_id* or interest_id* | Unique pair | Deleted | Yes |
| UserPreference | user_id*, last_workspace, onboarding_step | 1:1 User | Deleted | Yes |
| Consent | user_id*, type*, version*, given_at*, withdrawn_at | N:1 User | Legal decision | Later |
| PrivacyPreference | user_id*, field*, audience* | Unique (user, field) | Deleted | Later (Q-23) |

### U Connect (`connect`)

| Entity | Main fields | Relationships and unique rules | On user deletion | POC |
|---|---|---|---|---|
| ConnectionRequest | id*, sender_id*, recipient_id*, status* | Sender ≠ recipient; one PENDING per unordered pair | Deleted | Yes |
| Connection | user_low_id*, user_high_id*, connected_at* | Unique pair, stored in fixed order | Deleted | Yes |
| Follow | follower_id*, followed_id* | Unique pair; not self | Deleted | Opt |
| Post | id*, author_id*, body, link_url, resource_id, edited_at, deleted_at | Needs body, link or resource; resource is a cross-module ID | Removed | Yes |
| PostMedia | id*, post_id*, media_ref* | N:1 Post | Removed | Later (no uploads) |
| Comment | id*, post_id*, author_id*, body* | N:1 Post | Anonymised | Yes |
| Reaction | post_id*, user_id*, type* | Unique (post, user) | Deleted | Yes |

### U Freelancing (`freelance`)

| Entity | Main fields | Relationships and unique rules | On user deletion | POC |
|---|---|---|---|---|
| Project | id*, client_id*, title*, description*, category*, budget_note, status* | N:1 User | Open projects cancelled | Yes |
| ProjectSkill | project_id*, skill_id* | Unique pair | With project | Yes |
| Proposal | id*, project_id*, freelancer_id*, message*, approach, estimate_note, status* | One non-withdrawn proposal per project and freelancer | Anonymised | Yes |
| Engagement | id*, project_id*, proposal_id*, client_id*, freelancer_id*, status* | 1:1 accepted Proposal; one per Project in the POC | Anonymised | Yes |
| Milestone | id*, engagement_id*, title*, sequence*, status*, simulated_payment_status* | N:1 Engagement; unique sequence | With engagement | Yes |
| Availability | user_id*, status*, updated_at* | 1:1 User | Deleted | Yes |

"Engagement" is used instead of "Contract", because the POC creates no legal contract.

### U Learn (`learn`)

| Entity | Main fields | Relationships and unique rules | On user deletion | POC |
|---|---|---|---|---|
| LearningCategory | id*, name* | Unique name | – | Yes |
| LearningResource | id*, publisher_id*, category_id*, title*, description*, type*, level, source_url*, status* | N:1 Category and User | Client decision | Yes |
| Creator | user_id*, bio, approval_status | 1:1 User | Deleted | Later (Q-14); publisher profile is used |
| SavedResource | user_id*, resource_id*, saved_at* | Unique pair | Deleted | Yes |
| ResourceInteraction | user_id*, resource_id*, type*, occurred_at* | N:1 Resource | Deleted | Later; collects behaviour data with no POC use |

### Jobs (`jobs`)

| Entity | Main fields | Relationships and unique rules | On user deletion | POC |
|---|---|---|---|---|
| Employer | id*, name*, description | 1:N Job | – | Yes, seeded |
| EmployerMember | employer_id*, user_id* | Unique pair; links recruiters | Deleted | Yes, seeded |
| Job | id*, employer_id*, recruiter_id*, title*, description*, city, state, arrangement*, status*, published_at | N:1 Employer | Client decision | Yes |
| JobSkill | job_id*, skill_id* | Unique pair | With job | Yes |
| SavedJob | user_id*, job_id*, saved_at* | Unique pair | Deleted | Yes |
| JobApplication | id*, job_id*, applicant_id*, note, profile_snapshot*, sharing_confirmed_at*, status* | One non-withdrawn application per job and applicant | Client and legal decision | Yes |

### Chat (`chat`) and Platform (`platform`)

| Entity | Main fields | Relationships and unique rules | On user deletion | POC |
|---|---|---|---|---|
| Conversation | id*, context_type* (DIRECT, PROJECT, JOB), context_id, pair_key*, last_message_at | Unique (pair, context type, context ID); an empty context ID counts as equal | Kept | Yes |
| ConversationParticipant | conversation_id*, user_id* | Exactly two per conversation, checked by the application | Anonymised | Yes |
| Message | id*, conversation_id*, sender_id*, body*, client_message_id*, sent_at* | Unique (conversation, sender, client message ID) | Sender anonymised | Yes |
| Notification | id*, user_id*, type*, target_ref*, read_at, sample* | N:1 User | Deleted | Opt |
| AuditEvent | id*, actor_id, action*, target_type, target_id, result*, occurred_at* | Add only; never edited | Retention decision | Yes |

`EmployerMember`, `UserSkill`, `UserInterest` and `Credential` are additions to the brief's entity list. They are needed for the many-to-many links, recruiter ownership and separate credentials.

## Lifecycles

| Item | Allowed status changes |
|---|---|
| Connection request | PENDING → ACCEPTED, DECLINED or CANCELLED |
| Project | DRAFT → OPEN or CANCELLED; OPEN → IN_PROGRESS or CANCELLED; IN_PROGRESS → COMPLETED or CANCELLED |
| Proposal | SUBMITTED → ACCEPTED, DECLINED or WITHDRAWN |
| Engagement | ACTIVE → COMPLETED or CANCELLED |
| Milestone | PLANNED → IN_PROGRESS → SUBMITTED → APPROVED; SUBMITTED → IN_PROGRESS if changes are needed |
| Simulated payment | NOT_FUNDED → FUNDED_SIMULATED → RELEASED_SIMULATED |
| Learning resource | DRAFT → PUBLISHED or ARCHIVED; PUBLISHED ↔ ARCHIVED |
| Job | DRAFT → PUBLISHED or CLOSED; PUBLISHED → CLOSED |
| Job application | SUBMITTED → IN_REVIEW, SHORTLISTED, NOT_SELECTED or WITHDRAWN; IN_REVIEW → SHORTLISTED, NOT_SELECTED or WITHDRAWN; SHORTLISTED → NOT_SELECTED |

Job applications stop at SHORTLISTED or NOT_SELECTED. Interviews, offers and hiring are outside the brief.

When the client marks the project COMPLETED, its engagement completes in the same transaction. In the POC the simulated payment status follows the milestone: IN_PROGRESS shows FUNDED_SIMULATED and APPROVED shows RELEASED_SIMULATED.

## Main indexes

| Need | Index |
|---|---|
| Feed, newest first | Post by created time and ID |
| Project and job search | Status with published or created time; skill link tables by skill |
| Conversation history | Message by conversation, sent time and ID |
| Own items | Project by client; Proposal by freelancer; Application by applicant and by job |
| People search | Lower-case display name |
