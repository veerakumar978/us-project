# Journey E – Unified Job Dashboard (JE1 and JE2)

**Requirements:** JOB-001 to 009, CHAT-005, INT-004.

```mermaid
flowchart TD
    A["Search and filter"] --> B["Job details"]
    B --> C["Save"]
    B --> D["Apply: review shared profile"]
    B --> M["Message recruiter"]
    D --> E["Application SUBMITTED"]
    E --> F["My Applications"]
    E --> G["Recruiter: View applicants"]
    G --> H["Set status"] --> F
    G --> M
    M --> N["U Chat with job context"]
```

## Job seeker (JE1)

**User:** Priya. **Starts:** Dashboard. **Ends:** application submitted and recruiter chat open.

| Step | User action | System response | Screen | Data | Permission check |
|---|---|---|---|---|---|
| 1 | Opens Jobs | Lists PUBLISHED jobs | PG-JOB-01 | Job | Signed in |
| 2 | Searches by role | Updates list | PG-JOB-01 | Job | PUBLISHED only |
| 3 | Adds skill and location filters | Shows chips and result count | PG-JOB-01 | JobSkill | PUBLISHED only |
| 4 | Opens a job | Shows details | PG-JOB-02 | Job, Employer | Visible status |
| 5 | Saves the job; can return through Saved Jobs | Adds to private list | PG-JOB-02, PG-JOB-03 | SavedJob | Own list |
| 6 | Selects Apply and reviews what is shared | Shows profile snapshot and note field | PG-JOB-02 | UserProfile | Not job owner |
| 7 | Confirms | Creates one application | PG-JOB-02 | JobApplication | PUBLISHED job |
| 8 | Opens My Applications | Shows status | PG-JOB-04 | JobApplication | Applicant |
| 9 | Messages the recruiter | Opens chat with job title | PG-CHT-02 | Conversation | ACR-05 |

## Recruiter (JE2, optional but recommended)

**User:** Karen. **Starts:** Recruiter Dashboard. **Ends:** applicant status updated.

| Step | User action | System response | Screen | Data | Permission check |
|---|---|---|---|---|---|
| 1 | Opens workspace | Lists own jobs | PG-JOB-06 | Job | Recruiter role |
| 2 | Creates a job | Validates; saves DRAFT | PG-JOB-07 | Job, JobSkill | Recruiter role |
| 3 | Publishes | Job becomes searchable | PG-JOB-07 | Job | Job owner |
| 4 | Opens applicants | Lists applications | PG-JOB-08 | JobApplication | Job owner |
| 5 | Reviews a candidate | Shows shared snapshot | PG-JOB-08 | JobApplication | Job owner |
| 6 | Sets status or messages | Updates status or opens chat | PG-JOB-08, PG-CHT-02 | JobApplication | Job owner |
| 7 | Closes the job | Stops new applications | PG-JOB-06 | Job | Job owner |

## Search logic

- Role text searches the title and description.
- Several skills mean "any of these"; results matching more skills could rank higher in the MVP.
- Location matches city or state text. "Remote" is a separate work-arrangement choice. Distance search is an MVP option.
- Different filters combine, so results must satisfy all of them. Default order is newest first.

## Alternative and failure paths

| Situation | Behaviour |
|---|---|
| No results | Show active filters and offer to remove one or clear all |
| Already applied | Replace Apply with status and a link to the application |
| Job closes before submission | Refuse, explain, keep the note available to copy |
| Profile lacks a headline or skills | Point it out, but allow the application |
| Withdraw | Ask for confirmation; the recruiter sees WITHDRAWN |
| Another recruiter requests applicants | Refused and recorded |

**Recruiter decisions:** the platform does not score or rank candidates. Automated hiring decisions raise legal questions and are not in the brief.
