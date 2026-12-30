# Security and Privacy Checklist

The POC is non-production and not security-certified. These controls are suitable for a demonstration with synthetic data. More work is needed before real users are invited.

## Security controls

| ID | Control | POC | Before public launch |
|---|---|---|---|
| SEC-01 | HTTPS for every hosted address | Yes | Yes |
| SEC-02 | Secure session, hashed passwords, attempt limits | Yes | Identity provider, multi-factor |
| SEC-03 | Role, ownership and status checks on the server | Yes, with tests | Independent test |
| SEC-04 | Input checked on the server; parameterised database queries | Yes | Yes |
| SEC-05 | User text shown as plain text; content security policy | Yes | Yes |
| SEC-06 | Links limited to https; embeds limited to allowed hosts | Yes | Harmful-link checks |
| SEC-07 | Secrets outside source control; secret scan | Yes | Rotation |
| SEC-08 | Dependency scan | Yes | Continuous, with response times |
| SEC-09 | Audit events for sign-in, role change, refused access, proposal decision, application status | Yes | Review and alerts |
| SEC-10 | Logs without passwords, codes, cookies or private text | Yes | Yes |
| SEC-11 | Request limits on sign-in, verification and messages | Basic | Full anti-abuse design |
| SEC-12 | Reporting and blocking | No | **Required** |
| SEC-13 | Penetration test and incident plan | No (out of scope §8) | Recommended |

## Main threats considered

| Threat | Example | Response |
|---|---|---|
| Reading another person's item | Changing an ID in the address | SEC-03, ACR-08 |
| Gaining a role | Sending "ADMIN" in a request | Restricted roles refused by the server |
| Harmful content | Script in a post or link | SEC-05, SEC-06 |
| Taking over an account | Guessing passwords | SEC-02, SEC-11 |
| Confidential data in a demo | Real CV or client data entered | Synthetic data rule and visible notice |

## Personal data collected

| Field | Why | Who sees it | Required |
|---|---|---|---|
| Name | Identify the person | Signed-in users | Yes |
| Email | Sign in, one account | The user only | Yes |
| Password | Sign in | Nobody; stored as a hash | Yes |
| Headline, summary, skills | Professional identity and matching | Signed-in users (Q-23) | No |
| Location (city, state) | Job and project context | Signed-in users (Q-23) | No |
| Interests | Learning and people discovery | Signed-in users (Q-23) | No |
| Proposal and application content | The transaction | The two parties | When used |
| Messages | Communication | The participants | When used |

**Not collected:** date of birth, phone number, home address, government ID, payment or tax details, race, gender, disability or veteran status, CV files, exact location.

## Privacy approach

- Use synthetic data in demonstrations. Do not import real contacts or CVs.
- Show a short demo privacy notice at registration, asking people not to enter confidential information.
- Tell applicants exactly what will be shared before they apply.
- Use no advertising or third-party analytics in the POC.

## Questions for the client's legal or compliance team

These are prompts, not statements that a law applies.

| ID | Question |
|---|---|
| LEG-01 | Which state privacy laws may apply, given expected users, revenue and data use? |
| LEG-02 | What minimum age is allowed? If users under 13 are possible, does COPPA apply? (Q-16) |
| LEG-03 | Do employment rules affect job posts, application records or their retention? |
| LEG-04 | Would automated ranking of candidates or projects create legal duties? None is planned. |
| LEG-05 | If payments are approved, what licensing, tax reporting and identity checks apply? |
| LEG-06 | What terms, copyright complaint process and moderation policy are needed for user content? |
| LEG-07 | What consent is needed for email and SMS? |
| LEG-08 | How long is data kept, and what deletion rights are offered? (Q-18) |
| LEG-09 | Which accessibility duties apply? (Q-15) |
