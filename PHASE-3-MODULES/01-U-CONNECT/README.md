# Phase 3 | Step 10 — U Connect Module

**Status:** Built and verified locally on `feature/step-10-u-connect` (non-production POC; no remote push).  
**Positioning:** *"Connect. Create. Prove. Grow."*

## 1. Delivered Scope

All **8 approved U Connect navigation sections** live inside the Level-2 `ConnectShell` (left rail on desktop, scrollable pill tabs on mobile), preserving the global 5-module top bar from Step 9:

1. **Home Feed (`/connect`)** — Tabs (`For You`, `Following`, `Latest`, `U Help`), tabbed `PostComposer` (`Update`, `U Help`, `Build update`, `Link / Video`), reactions, comments (`PostDetail`), repost/share, save, follow, report, and delete with inline confirmation.
2. **My Network (`/connect/network`)** — Separate **Connections**, **Requests** (Received/Sent), **Discover** (name/skill search), and **Following** tabs; bidirectional duplicate-request protection; mutual connection count; remove connection; block/unblock.
3. **Challenges (`/connect/challenges`)** — Practical seeded challenges (5), category/difficulty filters, join, HTTPS submission URL + description history, peer feedback, and profile completion display.
4. **Collaboration (`/connect/collaboration`)** — Peer team opportunities distinct from U Freelancing, create/close/delete, required skills, express interest, owner accept/decline, applicant withdraw.
5. **U Circles (`/connect/circles`)** — 6 seeded circles, search, join/leave, members tab, circle discussion feed with owner/moderator delete control.
6. **Opportunities (`/connect/opportunities`)** — Explainable rule-based relevance using profile skills/interests (never labelled AI), plus clearly labelled `Preview` cards linking to unbuilt sibling modules (U Freelancing, U Learn, Jobs).
7. **My Profile (`/connect/profile`)** — Shared `identity.user_profile` enriched with tabs for `Overview` (Experience, Education, Portfolio Links per `UC-Q02`), **SkillProof**, **Build in Public**, **Posts**, and **Challenges**.
8. **Saved (`/connect/saved`)** — Unified bookmarks (`POST`, `CHALLENGE`, `COLLABORATION`, `RESOURCE`, `EXTERNAL_LINK`) with category filters and custom external link saving.

## 2. Signature Differentiators

- **SkillProof:** Server computes `SELF_REPORTED` vs. `EVIDENCE_LINKED` strictly from valid `https://` URLs; `REVIEWED` cannot be self-assigned. UI states external links are not automatically verified.
- **U Help:** Structured `HELP_REQUEST` posts with `OPEN`/`RESOLVED` status; only the question author can mark resolved or highlight an accepted comment.
- **Build in Public:** Parent `connect.project_progress` projects with chronological progress updates linked from the feed composer.

## 3. Database & API

- **Migrations:** `0005_u-connect.sql` (career profile extensions + `connect` schema: projects, circles, posts, comments, reactions, requests, connections, follows, blocks, reports) and `0006_u-connect-community.sql` (skill_proof, challenges, collaboration, saved_item).
- **Seed command:** `npm --prefix backend run connect:seed` (idempotent demo data).
- **Backend module:** `backend/src/connect/` (strict Zod DTOs, `https://`-only link validation, `AttemptLimiter`, append-only `platform.audit_event`, `dependency-cruiser` boundary verified).

## 4. Known Limitations (POC)

- No file/photo uploads yet (monogram avatars + gradient cover presets).
- Reporting/blocking tables and actions are active, but no admin moderation UI exists (awaits `Q-17`).
- Cross-module opportunities for Freelancing, Learn, and Jobs are clearly labelled `Preview` placeholders until Steps 11–13 are built.
- Rule-based matching is used for `For You` and `Opportunities` (no AI/ML model claimed).
