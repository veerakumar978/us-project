# Design System Specification

Colour and type values are in [colour-typography.md](colour-typography.md). Component purposes are in [component-inventory.md](../04-SITEMAP-APPLICATION-STRUCTURE/component-inventory.md). All values are RECOMMENDATIONS.

## Layout tokens

| Group | Values |
|---|---|
| Spacing | 4, 8, 12, 16, 24, 32, 48, 64 px |
| Common use | 8 inside small items; 16 inside panels; 24 between groups; 32 between sections |
| Corner radius | 4 px inputs and buttons; 8 px panels and dialogs; full circle for avatars only |
| Elevation | None on panels (border only); one soft shadow for menus and dialogs |
| Content width | 1200 px maximum; 720 px for forms and reading |
| Control height | 44 px default; 36 px in dense desktop rows |
| Icons | One outline set, 20 px, with text for every important action |
| Motion | 150 to 200 ms; removed when the user prefers reduced motion |

## Component states

Every interactive component is designed in these states: default, hover, keyboard focus, pressed, disabled, loading and, where relevant, selected and error. Focus is a 3 px `primary` outline with a 2 px gap; on the dark header it is white.

| Component | Rules |
|---|---|
| Button | One primary per page. Labels use verbs: "Publish project". Destructive actions use `error` and ask for confirmation. |
| Input, select, textarea | Label above, help text below the label, error under the field. A placeholder never replaces a label. Optional fields are marked "(optional)". |
| Skill picker | Type to search; chosen skills appear as removable items; fully usable by keyboard. |
| Header and navigation | Current module marked with weight, underline and `aria-current`, not colour alone. |
| List row | Title first, then two or three facts, then status. One main link per row. |
| Resource card | Title, type, category, creator. No decorative image is required. |
| Table | Real table with column headings. Administration only. |
| Tabs | For related lists on one page, never for steps. |
| Modal | One task. Focus moves in, stays in and returns on close. Not opened from another modal. |
| Toast | Confirms success, remains at least 5 seconds. Errors never appear only in a toast. |
| Avatar | Photo or initials; decorative when the name is beside it. |
| Search bar | Submit with Enter or the button; clear button when filled. |
| Filters | Side panel on desktop, full-height sheet on mobile; chips and result count always above results. |
| Pagination | Numbered pages for searches; "Load more" for feed and messages. No endless automatic loading. |
| Status badge | Text plus tint. Same status, same colour in every module. |
| Simulated label | "Simulated" in `accent`, beside the item it describes. |
| Empty state | What this place is for, why it is empty, one next step. |
| Loading | Placeholder rows after 300 ms, so fast responses do not flicker. |
| Error message | What happened, what to do, reference code for faults. |

## Status colours by module

| Colour | Statuses |
|---|---|
| Neutral | DRAFT, CLOSED, CANCELLED, WITHDRAWN, ARCHIVED, NOT SELECTED, DECLINED |
| Info | OPEN, PUBLISHED, SUBMITTED, PENDING |
| Warning | IN REVIEW, action needed |
| Success | ACCEPTED, COMPLETED, APPROVED, SHORTLISTED |
| Primary tint | IN PROGRESS, ACTIVE |

"Declined" and "Not selected" are neutral, not red: they are outcomes, not errors.

## Writing style

US English, short sentences and everyday words. Use "Sign in", "Save" and "Withdraw proposal" consistently. Dates look like "Dec 30, 2026", and money like "$1,500". Avoid blame: "Enter a project title", not "You forgot the title".
