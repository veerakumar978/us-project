# React Bits Animations — Reference Library (JS + CSS)

Saved React Bits components (`JavaScript + CSS` variant) for the Unified Social Networking Platform Phase 1 Hybrid POC.

## Recommended POC Mapping (US SaaS / Social Style)

Clean layout with quick, subtle motion:

| Where | Component | File | Dependencies | Why it fits |
|-------|-----------|------|--------------|-------------|
| Hero headline | **BlurText** | [blur-text.md](./blur-text.md) | `motion` | Looks modern; play it once, on load |
| Hero headline (alt) | **SplitText** | [split-text.md](./split-text.md) | `gsap`, `@gsap/react` | Looks modern; play it once, on load |
| Hero background | **Aurora** | [aurora.md](./aurora.md) | None | Looks premium if kept slow and low contrast (pick Aurora or Silk) |
| Hero background (alt) | **Silk** | [silk.md](./silk.md) | None | Looks premium if kept slow and low contrast (pick Aurora or Silk) |
| Feature section | **MagicBento** | [magic-bento.md](./magic-bento.md) | `@hugeicons/react`, `@hugeicons/core-free-icons` | Bento grids are common on US SaaS sites |
| Feature section (alt) | **SpotlightCard** | [spotlight-card.md](./spotlight-card.md) | None | Lightweight glowing cards common on US SaaS sites |
| Dashboard numbers | **CountUp** | [count-up.md](./count-up.md) | `motion` | Good for followers, reach and engagement |
| Feed or notifications | **AnimatedList** | [animated-list.md](./animated-list.md) | `@hugeicons/react`, `@hugeicons/core-free-icons` | Makes the app feel live |
| Connected platforms | **LogoLoop** | [logo-loop.md](./logo-loop.md) | None | Shows the supported social networks |
| Onboarding | **Stepper** | [stepper.md](./stepper.md) | `@hugeicons/react`, `@hugeicons/core-free-icons` | Good for a "connect your accounts" flow |
| Page sections | **FadeContent** | [fade-content.md](./fade-content.md) | `gsap` | Simple scroll reveal |

## Additional Saved Components

| Component | File | Dependencies | Purpose |
|-----------|------|--------------|---------|
| **GlowCursor** | [glow-cursor.md](./glow-cursor.md) | None (WebGL2) | Glowing fluid cursor trail with optional click burst |
| **PixelSwap** | [pixel-swap.md](./pixel-swap.md) | None | Pixel-grid reveal swap between two pieces of content |
| **AnimatedContent** | [animated-content.md](./animated-content.md) | `gsap` | Scroll/mount entrance wrapper with slide, scale, blur, tilt, wipe, and stagger |
| **StarBorder** | [star-border.md](./star-border.md) | None | Button/container border with orbiting starlight trail and click pulse |

## Quick Install Reminder

Once the frontend app is scaffolded, install any component directly via shadcn CLI (for example):

```bash
npx shadcn@latest add @react-bits/<ComponentName>-JS-CSS
```

Full library index: https://reactbits.dev/llms.txt
