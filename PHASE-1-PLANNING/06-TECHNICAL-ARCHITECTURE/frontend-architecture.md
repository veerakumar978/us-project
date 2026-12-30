# Frontend Architecture Plan

One React and TypeScript application contains all five modules. This keeps one session, one header and one design system. All choices except React and TypeScript are RECOMMENDATIONS.

| Concern | Choice | Reason |
|---|---|---|
| Build | Vite | Fast development and simple static output |
| Routing | React Router, one route group per module, loaded when first opened | Real addresses; smaller first load |
| Server data | TanStack Query | Handles loading, caching, retry and polling for chat |
| Shared client state | React context for current user and workspace only | A large state library is not needed |
| Page state | Filters and page number in the address | Back, refresh and sharing work |
| Forms | React Hook Form with a schema validator | Consistent validation and error display |
| Styling | CSS Modules and CSS custom properties | Tokens in one file; no style leakage |
| Accessible behaviour | An established unstyled library, such as React Aria Components | Menus, dialogs and pickers are hard to make accessible by hand |
| API types | Generated from the OpenAPI document | Frontend and backend cannot drift unnoticed |
| Testing | Vitest, Testing Library, Playwright, axe checks | Covers logic, screens, journeys and accessibility |

**Vite or Next.js?** Next.js helps when many public pages need search ranking or server rendering. This POC has one public page and an existing Java backend, so Next.js would add a second server. Reconsider it if the MVP needs public job or profile pages that search engines can index.

## Proposed folders

```text
frontend/
├── src/
│   ├── app/            routes, providers, app shell, error pages
│   ├── design-system/  tokens, base styles, shared components
│   ├── shared/         API client, session, formatting, permission helpers
│   └── modules/
│       ├── identity/   registration, sign-in, onboarding, profile
│       ├── home/       dashboard, saved items
│       ├── connect/
│       ├── freelance/
│       ├── learn/
│       ├── jobs/
│       └── chat/
└── tests/              end-to-end journeys
```

Inside a module: `pages`, `components`, `api` and a public `index`. A lint rule stops one module from importing another module's internal files. Links between modules use addresses.

## Error handling

| Level | Behaviour |
|---|---|
| Field | Server `fieldErrors` are shown beside the matching input |
| Block | A failed dashboard block shows its own message |
| Module | An error boundary keeps the shell working |
| Session | A 401 leads to sign-in, then back to the same page |

## Permissions on screen

Detail responses include `allowedActions`, for example `["PROPOSE", "CONTACT"]`. The screen shows those actions and does not repeat permission logic. The server still checks every request.

## Efficiency

Load modules on demand, reserve image space, lazy-load images and embeds, host fonts locally and pause chat polling in hidden tabs.
