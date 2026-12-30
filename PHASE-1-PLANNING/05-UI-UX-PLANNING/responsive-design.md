# Responsive Design Strategy

The product is one responsive web application. Native iOS and Android apps are not included (brief §6; Q-08). An installable web app (PWA) is optional and should wait until the main journeys work.

| Range | Name | Navigation | Layout |
|---|---|---|---|
| 320 to 639 px | Mobile | Bottom module bar; tabs for module links | One column, 16 px margins |
| 640 to 1023 px | Tablet | Module names in header; tabs for module links | One column, or two for cards |
| 1024 to 1439 px | Laptop | Header and 220 px side menu | Two areas |
| 1440 px and above | Desktop | Same | Content stops at 1200 px |

Layouts are designed first at 375 px and 1280 px, then checked at 320, 768 and 1440 px.

| Element | On smaller screens |
|---|---|
| Side menu | Becomes tabs under the page title |
| Filters | Open as a full-height sheet with "Show 24 results"; chips stay on the page |
| Cards | Three columns, then two, then one |
| List rows | Facts wrap under the title; status stays visible |
| Tables (admin) | Scroll sideways inside their own area; first column stays in place |
| Forms | One column at every size; correct mobile keyboard for email |
| Action panel | Moves under the summary; main action stays reachable |
| Dashboard | One column in the order: welcome, quick actions, continue, modules, saved |
| Chat | List and conversation become separate pages |
| Modals | Fill the screen for posts; short confirmations stay as dialogs |

**Rules**

- No feature is missing on mobile. Only its arrangement changes.
- Main touch targets are 44 px; nothing is below the WCAG 2.2 AA minimum of 24 px.
- Nothing depends on hover.
- At 200% text size and 400% zoom, content reflows without loss.
- The message field stays visible above the on-screen keyboard.
