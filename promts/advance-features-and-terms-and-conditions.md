# Advance Features and Terms and Conditions — POC Build Prompt

## ROLE
Act as a senior product designer, full-stack engineer and accessibility specialist. Build a client-ready POC of a Unified Social Networking Platform for a US-based client and US users.

## PROJECT
- **Product name:** `[name]`
- **Target users:** `[e.g. small businesses, creators, agencies]`
- **Client brief (overrides anything below that conflicts):** `[paste the Nova5 brief]`
- **Stack:** `[React + TypeScript + Tailwind + shadcn/ui]`
- **Backend:** `[mock data only / Node / Supabase]`

## HOW TO WORK
1. First list your assumptions, the page map and the build order.
2. Build in this order: design tokens, layout, core screens, advanced features, compliance, polish.
3. Use realistic US mock data. Label simulated features "Demo". Never present mock integrations as live.
4. If time is short, finish the P1 items completely before starting P2.

## P1: CORE SCREENS
- Landing page: hero, features, supported platforms, pricing, FAQ, footer
- Sign up, log in, and a "connect your accounts" stepper
- Unified feed with filters by platform
- Post composer: multi-platform preview, character limits, media, scheduling
- Dashboard: followers, reach, engagement, top posts
- Unified inbox for comments and messages
- Settings: profile, connected accounts, notifications, privacy, security

## P2: ADVANCED FEATURES
- AI captions, hashtags and tone rewriting; the user reviews before posting
- AI best-time-to-post suggestions, with the reason shown
- Sentiment labels in the inbox and suggested replies
- Content calendar with drag and drop, plus a keyboard alternative
- Team roles (Owner, Admin, Editor, Viewer) and post approval
- Report export (CSV, PDF)
- Global search and command palette (`Ctrl/Cmd + K`)
- Real-time notifications (simulated)
- Content moderation: report, block, mute, review queue
- Audit log and dark mode

## UI AND ANIMATION
- Clean US SaaS style: generous spacing, clear hierarchy, one accent color
- React Bits: Blur Text (hero), Spotlight Card (features), Count Up (metrics), Animated List (notifications), Logo Loop (platforms)
- Check component names and install commands against reactbits.dev
- Max one animated background and one text effect per page
- UI transitions 200-400 ms; keep logged-in screens calm
- No splash cursors, glitch effects or flashing content
- Design loading, empty, error and success states
- Responsive at 375, 768, 1024 and 1440 px

## ACCESSIBILITY: WCAG 2.2 AA
- Contrast 4.5:1 for text, 3:1 for large text and UI controls
- Full keyboard use, visible focus, skip link, logical headings
- Semantic HTML, form labels, clear error messages, alt text
- Pointer targets at least 24x24 px
- Support `prefers-reduced-motion`; add pause controls for auto-moving content over 5 seconds
- Never use color alone to convey meaning; give charts a text or table alternative

## US PRIVACY AND LEGAL (build the UI and flows; mark legal text "Draft: for attorney review")
- **CCPA/CPRA and state privacy laws:** privacy policy, access, correct, download and delete my data, "Do Not Sell or Share My Personal Information" link, respect Global Privacy Control
- **COPPA:** neutral age screen at sign-up; block under-13 accounts in this POC
- **CAN-SPAM:** unsubscribe link and postal address in marketing emails
- **TCPA:** separate, unticked consent box for marketing texts
- **DMCA:** copyright policy and takedown request form
- **FTC:** disclosure option for sponsored posts; no fake reviews or dark patterns; cancelling is as easy as signing up
- Terms of Service, Community Guidelines, cookie preferences
- Never claim the product is "certified" or "fully compliant"

## SECURITY
- OAuth 2.0 to connect accounts; never ask for social media passwords
- MFA option, role-based access, session management
- Validate input, prevent XSS and CSRF, rate-limit sensitive actions
- Keep secrets in environment variables; encrypt tokens in production
- Follow the OWASP Top 10; list SOC 2 as a roadmap item only

## US FORMATS
- `MM/DD/YYYY`, 12-hour time, ET/CT/MT/PT with daylight saving
- `$1,234.56`, `(555) 123-4567`, state and ZIP code, American spelling

## PERFORMANCE
- Targets: LCP under 2.5 s, INP under 200 ms, CLS under 0.1
- Lazy-load images, charts and animated backgrounds

## DELIVER
1. Working code with a clear folder structure and README
2. A table of each requirement: Built / Simulated / Planned for production
3. Accessibility check results, with known issues listed honestly
4. A 5-minute client demo script
5. A production roadmap: real APIs, platform approvals, legal review, SOC 2

Start with step 1 of HOW TO WORK, then continue building without waiting unless something blocks you.
