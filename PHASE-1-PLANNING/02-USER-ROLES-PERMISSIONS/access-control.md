# Resource Ownership and Access Control

Each request to a protected item passes four checks on the server, in this order:

1. Is the user signed in with an ACTIVE account?
2. Does the user hold the required role?
3. Is the user the owner or a party to this item?
4. Does the item's status allow the action?

## Ownership

| Resource | Owner | Who else can see it | On account closure (proposal, Q-18) |
|---|---|---|---|
| Common profile | User | Signed-in users, permitted fields only | Removed or anonymised |
| Post, comment, reaction | Author | Signed-in users (ASM-08) | Posts removed; comments anonymised |
| Project | Client who created it | Signed-in users when OPEN; owner when DRAFT; parties once in progress | Open projects cancelled |
| Proposal | Freelancer who sent it | The project owner only | Anonymised if part of an engagement |
| Engagement, milestones | Client and freelancer jointly | Nobody else | Kept for the other party, anonymised |
| Learning resource | Publisher | Signed-in users when PUBLISHED | Client decision |
| Job | Employer, managed by the recruiter | Signed-in users when PUBLISHED | Client decision |
| Job application | Applicant | The recruiter who owns the job only | Client and legal decision |
| Conversation, message | Both participants; each message belongs to its sender | Nobody else | Kept for the other participant, sender anonymised |
| Saved items, preferences, notifications | User | Nobody else | Deleted |

## Access rules

| ID | Rule | Class |
|---|---|---|
| ACR-01 | A connection or follow never grants access to private projects, proposals, applications or conversations. | CONFIRMED §7 |
| ACR-02 | Only the freelancer and the project owner can read a proposal. Competing freelancers cannot see each other's proposals or how many exist. | RECOMMENDATION |
| ACR-03 | Only the applicant and the job owner can read an application. | RECOMMENDATION |
| ACR-04 | Only participants can read or send in a conversation. | RECOMMENDATION |
| ACR-05 | **Contact rule.** A conversation can start when (a) the two are accepted connections, (b) a user contacts the owner of a project they can view, (c) a project owner contacts someone who proposed, (d) a user contacts the recruiter of a PUBLISHED job, or (e) a recruiter contacts an applicant. | ASSUMPTION (Q-13) |
| ACR-06 | Only the publisher can edit or archive a learning resource. | RECOMMENDATION |
| ACR-07 | Saving, sharing or linking to an item never widens its visibility. | RECOMMENDATION |
| ACR-08 | Private items are reported as "not found" to non-parties. | RECOMMENDATION |
| ACR-09 | Hidden buttons are a convenience, not a control. The server checks every request. | CONFIRMED §10 |
| ACR-10 | Suspension or role removal takes effect at the next request. | RECOMMENDATION |
| ACR-11 | Email addresses and account status are never in another user's profile response. | RECOMMENDATION |
| ACR-12 | An administrator cannot change their own role or status. | RECOMMENDATION |

## After a relationship ends

| Event | Effect |
|---|---|
| Connection removed | Existing conversation stays readable by both; a new one needs another valid context |
| Project cancelled or job closed | Existing conversations continue; new contact from that item is refused |
| User blocked (MVP) | No new messages, requests or comments in either direction; history rule to be decided |
| User suspended | Cannot sign in; the other party keeps their own history |
