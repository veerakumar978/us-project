# Accessibility Plan and Checklist

**Target:** design and test towards WCAG 2.2 Level AA (RECOMMENDATION). This is a quality target, not a claim of legal compliance. A claim would need a formal review of the finished product.

## Which US rules may apply

This is background for the client's legal team, not legal advice. Which rules apply depends on who owns, funds and uses the platform (Q-15).

| Rule | Mainly concerns | Technical standard | Relevance here |
|---|---|---|---|
| Section 508 | Technology developed, procured, maintained or used by federal agencies ([Access Board](https://www.access-board.gov/ict/about/)) | WCAG 2.0 AA by reference ([Section508.gov](https://www.section508.gov/develop/applicability-conformance/)) | Relevant if a federal agency buys or uses it |
| ADA Title II web rule | State and local government | WCAG 2.1 AA. In April 2026 compliance dates were extended to **April 26, 2027** (population 50,000 or more) and **April 26, 2028** (smaller entities and special districts) ([Federal Register](https://www.federalregister.gov/documents/2026/04/20/2026-07663/extension-of-compliance-dates-for-nondiscrimination-on-the-basis-of-disability-accessibility-of-web)) | Relevant if a public body offers its services through it |
| ADA Title III | Businesses open to the public | The Title II web rule does not cover them; counsel should advise | Possibly relevant to a commercial launch |

WCAG 2.2 AA is a sensible target because it builds on 2.0 and 2.1, so work towards it also supports the older standards. Dates should be checked again before the MVP.

## Checklist

| ID | Check | How to test | When |
|---|---|---|---|
| A11Y-01 | Everything works by keyboard, in a logical order, with no trap | Complete Journeys A to F without a mouse | Prototype notes; build |
| A11Y-02 | Focus is always visible and not hidden by fixed bars | Tab through each page | Design; build |
| A11Y-03 | One main heading, ordered headings, landmarks | Heading and landmark list | Build |
| A11Y-04 | Every field has a visible, linked label | Automated scan and review | Design; build |
| A11Y-05 | Errors are in text, linked to fields and announced | Screen reader on registration and project form | Build |
| A11Y-06 | Text contrast 4.5:1; controls and large text 3:1 | Values in [colour-typography.md](colour-typography.md) | Done for tokens; repeat on screens |
| A11Y-07 | Meaning never depends on colour alone | Greyscale review | Design |
| A11Y-08 | 200% text and 320 px width work | Browser zoom | Build |
| A11Y-09 | Useful images have alternative text; decorative ones are ignored | Review | Build |
| A11Y-10 | Status changes are announced, such as result count and "Message sent" | Screen reader | Build |
| A11Y-11 | New chat messages are announced politely, without reading the whole history | Screen reader | Build |
| A11Y-12 | Dialogs manage focus and close with Escape | Keyboard | Build |
| A11Y-13 | Targets are at least 24 px; main targets 44 px | Measure | Design |
| A11Y-14 | Reduced motion is respected | System setting | Build |
| A11Y-15 | Password managers and paste work; no memory puzzle at sign-in | Manual | Build |
| A11Y-16 | Help is in the same place on every page | Review | Design |
| A11Y-17 | Information already given is not asked for again in one process | Review onboarding and apply | Design |
| A11Y-18 | External videos: captions depend on the source; note when missing | Content review | Seed data |

**Test set:** automated scan on every POC page, keyboard test, NVDA with Firefox or Chrome, and VoiceOver with Safari. Automated scans find only part of the problems, so the manual tests are required.
