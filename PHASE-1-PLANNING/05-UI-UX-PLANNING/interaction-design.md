# Interaction Design Specification

| ID | Interaction | Behaviour |
|---|---|---|
| IX-01 | Button press | Immediate pressed state. If work takes over 300 ms, the label changes to "Publishing…" and a second press does nothing. |
| IX-02 | Form submission | Checked in the browser for speed and always again on the server. |
| IX-03 | Validation timing | A field is checked when the user leaves it after typing, and on submit. Errors clear when corrected. |
| IX-04 | Failed submission | Error summary receives focus and links to each field. Entered values remain. |
| IX-05 | Loading | Placeholders after 300 ms; after 10 seconds, a message and Try again. |
| IX-06 | Success | The result is visible in the page: the post appears, the button reads Saved. A toast adds confirmation when the result is elsewhere. |
| IX-07 | Error | Shown where the problem occurred, with what to do next. |
| IX-08 | Confirmation | Only for actions with consequences: accept proposal, withdraw, cancel project, close job, delete post. Buttons name the action, not "Yes". |
| IX-09 | Page change | Focus moves to the page title and the browser title updates. No decorative transition. |
| IX-10 | Search | Runs on Enter or button press. Terms stay in the box and page address. |
| IX-11 | Filters | Desktop: apply at once. Mobile: apply with one button. Both update result count, chips and page address. |
| IX-12 | Pagination | Moves to the top of results and announces the page. "Load more" keeps position and focus. |
| IX-13 | Modal | Escape and Close work. Typed text triggers "Discard draft?". |
| IX-14 | Save and react | Changes at once and returns to the old state with a message if the server refuses. |
| IX-15 | Connect | Connect, then Pending (can cancel), then Connected. |
| IX-16 | Send message | Appears as "Sending", then with its time. Enter sends; Shift+Enter adds a line. On mobile, Enter adds a line and the button sends. |
| IX-17 | Role switch | Opens the workspace's landing page and announces "Working as Client". |
| IX-18 | External link | Text says it opens another site. No interruption dialog. |
| IX-19 | Session ends | Explains that the user must sign in again and returns them to the same page. |

## Standard messages

| Case | Text |
|---|---|
| Required field | "Enter a project title." |
| Text too long | "Use 120 characters or fewer." |
| Server fault | "We could not save your project. Your text is still here. Try again. Reference: 7F3K2." |
| No permission | "You need the Client role to post a project." with "Add Client role" |
| Not found | "This page is not available. It may have been removed, or you may not have access." |
| Offline | "You appear to be offline. We will try again when you reconnect." |
