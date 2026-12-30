# Journey B – U Connect (JB)

**Users:** Maya (sender) and Priya (recipient). **Starts:** Dashboard. **Ends:** Maya and Priya are connected, and a post has a reaction and comment.
**Requirements:** CON-001 to 011, INT-003.

```mermaid
sequenceDiagram
    actor M as Maya
    participant S as Platform
    actor P as Priya
    M->>S: Search people, open Priya's profile
    M->>S: Send connection request
    S-->>M: Pending
    P->>S: Open requests
    P->>S: Accept
    S-->>M: Connected
    M->>S: Publish post with learning link
    P->>S: React and comment
    S-->>M: Updated counts
```

| Step | User action | System response | Screen | Data | Permission check |
|---|---|---|---|---|---|
| 1 | Opens U Connect | Shows newest posts | PG-CON-01 | Post | Signed in |
| 2 | Searches a name or skill | Lists matching people | PG-CON-02 | UserProfile | Active users only |
| 3 | Opens a profile | Shows permitted fields | PG-CON-03 | UserProfile | Visibility rule |
| 4 | Selects Connect | Creates PENDING request | PG-CON-03 | ConnectionRequest | Not self; no existing link |
| 5 | Recipient accepts or declines | Creates connection, or closes request | PG-CON-05 | Connection | Recipient only |
| 5a | Either user opens Connections | Shows the new connection, with Message | PG-CON-04 | Connection | Own connections |
| 6 | Writes a post, adds a link | Checks link and shows preview | PG-CON-07 | Post | Allowed link host |
| 7 | Publishes | Adds post to feed | PG-CON-01 | Post | Signed in |
| 8 | Others react or comment | Updates counts | PG-CON-08 | Reaction, Comment | Signed in |

**Success:** the relationship and post remain after reload.

| Situation | Behaviour |
|---|---|
| No search results | Suggest fewer words or a skill search |
| Both users send requests | The second is not created; the user is offered Accept |
| Recipient declines | The sender sees that the request is no longer pending; no "declined" message is sent. This wording is a RECOMMENDATION. |
| Sender cancels first | The recipient sees that the request is no longer available |
| Unsupported link | Post cannot be published until it is fixed; text is kept |
| Post fails to save | Composer stays open with the text and Try again |
| Post deleted while being viewed | "This post is no longer available", with a link to the feed |
