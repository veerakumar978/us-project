# Permission Matrix

**Reading the matrix:** `Yes` allowed; `Own` only on items the user owns or is a party to; `–` not allowed; `Q-nn` needs that client decision. Columns show what each role *adds*. Every user also has the Professional column, so a freelancer can do everything a professional can.

All cells are RECOMMENDATIONS except where the brief is explicit. The server enforces every rule.

| Feature | Action | Professional (base) | Freelancer | Client | Learner | Recruiter | Admin |
|---|---|---|---|---|---|---|---|
| Common profile | View others | Yes (Q-23) | Yes | Yes | Yes | Yes | Yes |
| Common profile | Edit | Own | Own | Own | Own | Own | Own |
| Feed | View | Yes (Q-03) | Yes | Yes | Yes | Yes | Yes |
| Post | Create, publish | Yes | Yes | Yes | Yes | Yes | Yes |
| Post | Edit, delete | Own | Own | Own | Own | Own | Own; removing others' posts: MVP |
| Comment, reaction | Create | Yes | Yes | Yes | Yes | Yes | Yes |
| Connection request | Create | Yes | Yes | Yes | Yes | Yes | Yes |
| Connection request | Approve, reject | Own (recipient) | Own | Own | Own | Own | Own |
| Project | View OPEN | Yes | Yes | Yes | Yes | Yes | Yes |
| Project | Create, publish | – | – | Yes (Q-12) | – | – | – |
| Project | Edit, cancel | – | – | Own | – | – | – |
| Proposal | Create | – | Yes | – | – | – | – |
| Proposal | View | – | Own | Own projects | – | – | – |
| Proposal | Approve, reject | – | – | Own projects | – | – | – |
| Engagement, simulated payment | View | – | Own | Own | – | – | – |
| Milestone | Manage | – | Own (submit) | Own (approve) | – | – | – |
| Availability | Edit | – | Own | – | – | – | – |
| Learning resource | View | Yes | Yes | Yes | Yes | Yes | Yes |
| Learning resource | Save, share | Yes | Yes | Yes | Yes | Yes | Yes |
| Learning resource | Create, publish | Yes (Q-14) | Yes | Yes | Yes | Yes | Yes |
| Learning resource | Edit, archive | Own | Own | Own | Own | Own | Own; others: MVP |
| Job | View PUBLISHED | Yes | Yes | Yes | Yes | Yes | Yes |
| Job | Save, apply | Yes | Yes | Yes | Yes | Yes, except own jobs | Yes |
| Job | Create, publish | – | – | – | – | Yes (Q-12) | – |
| Job | Edit, close | – | – | – | – | Own | – (oversight: MVP) |
| Job application | View | Own | Own | Own | Own | Own jobs | – |
| Job application | Manage status | Own (withdraw) | Own | Own | Own | Own jobs | – |
| Chat | Access, communicate | Own conversations | Own | Own | Own | Own | Own |
| Chat | Start | Contact rule ACR-05 (Q-13) | Same | Same | Same | Same | Same |
| User accounts | View, manage | – | – | – | – | – | Q-17 |
| Restricted roles | Approve, manage | – | – | – | – | – | Q-17 |
| Audit events | View | – | – | – | – | – | MVP |

## Points to notice

- **Administrators cannot read private messages, proposals or applications.** If support or legal staff ever need this, it should be a separate, recorded process approved by the client.
- A person who is both Client and Freelancer has both columns, except on both sides of one transaction (RSW-04).
- Permission to do something is not enough: ownership and item status are checked too. See [access-control.md](access-control.md).
