# Navigation Architecture

Three levels answer three questions. Class: RECOMMENDATION, meeting the CONFIRMED need for a module switcher and role-aware navigation (brief §6).

| Level | Question it answers | Desktop | Mobile |
|---|---|---|---|
| Global | Which module am I in? | Header with the five module names | Bottom bar with the five modules |
| Module | Where am I in this module? | Left menu, up to six links | Tabs under the page title; scroll if needed |
| Page | What can I do here? | One primary button beside the title | Same button, full width where useful |

```text
Desktop
┌──────────────────────────────────────────────────────────────────┐
│ Non-production demonstration                                     │
├──────────────────────────────────────────────────────────────────┤
│ Logo   Connect  Freelancing  Learn  Jobs  Chat      Bell  Profile│
├──────────────┬───────────────────────────────────────────────────┤
│ Working as   │ My projects                      [Create project] │
│ Client  ▾    │                                                   │
│ My projects  │  Page content                                     │
│ Marketplace  │                                                   │
│ Engagements  │                                                   │
└──────────────┴───────────────────────────────────────────────────┘

Mobile
┌──────────────────────┐
│ Logo      Bell  Me   │
│ My projects          │
│ [tabs]               │
│ Content              │
├──────────────────────┤
│ Con Wrk Lrn Job Chat │  (full labels on the device)
└──────────────────────┘
```

On mobile, "Freelancing" is shortened to "Work" only if the full word does not fit. The accessible name remains "U Freelancing".

## Elements

| Element | Behaviour |
|---|---|
| Logo | Opens the Main Dashboard |
| Module switcher | Always visible with text labels. The five names are not hidden behind an icon, because the brief requires them to be visible. |
| Role switcher | At the top of the module menu, only where the role changes the view (Freelancing, Jobs). It reads "Working as: Client". |
| Profile menu | My Profile, Saved Items, Account Settings, Sign out |
| Notifications | Bell in header, if included; marked as sample events |
| Breadcrumbs | Only at three or more levels, for example My Projects / Website redesign / Proposals |
| Contextual action | One primary action per page; other actions are visually quieter |
| Skip link | First focusable item, leading to the main content |

## Module menus

| Module | Links |
|---|---|
| U Connect | Feed, Discover people, Connections |
| U Freelancing as Freelancer | Marketplace, My proposals, Engagements |
| U Freelancing as Client | My projects, Marketplace, Engagements |
| U Learn | Browse, Saved, My resources (if included) |
| Jobs | Find jobs, Saved, My applications |
| Jobs as Recruiter | My listings, Find jobs |
| U Chat | None; the conversation list takes this place |

"Engagements" opens a list of accepted work within My Projects or Submitted Proposals, not another page.

## Keeping identity and context

- Module changes happen inside one application, so the session and header never reload as a different product.
- Every page has its own address, so Back, refresh and bookmarks work.
- Signing in after opening a protected link returns the user to that link.
- Returning from a detail page restores the search, filters and scroll position.
- A chat opened from a job shows the job title as a link back.
