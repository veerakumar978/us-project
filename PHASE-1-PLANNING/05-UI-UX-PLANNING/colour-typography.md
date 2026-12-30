# Colour and Typography Guide

All values are RECOMMENDATIONS until brand assets are supplied (Q-11). Contrast ratios were calculated with the WCAG formula. WCAG AA needs 4.5:1 for normal text and 3:1 for large text and control boundaries.

## Core colours

| Token | HEX | Use | Contrast on white | Contrast on page background |
|---|---|---|---|---|
| `primary` | #0B5D66 | Main buttons, links, active navigation | 7.58 | 7.05 |
| `primary-strong` | #084850 | Hover and pressed state | 10.23 | 9.52 |
| `secondary` | #22304A | Header, headings on public pages | 13.21 | 12.29 |
| `accent` | #6B3FA0 | **Only** for Simulated and Demo labels | 7.38 | 6.87 |
| `background` | #F6F7F5 | Page background | – | – |
| `surface` | #FFFFFF | Panels, inputs, rows | – | – |
| `border` | #D5DAD8 | Decorative separators only | 1.41 | 1.32 |
| `control-border` | #75817E | Input and checkbox outlines | 4.04 | 3.76 |
| `text` | #17201F | Main text | 16.63 | 15.47 |
| `text-secondary` | #4E5B59 | Supporting text, timestamps | 7.08 | 6.59 |

`border` is too faint to identify a control, so inputs must use `control-border`.

## Status colours

| Token | Text HEX | Tint HEX | Text on tint | Use |
|---|---|---|---|---|
| `success` | #1B6E3C | #E6F3EA | 5.50 | Completed, accepted |
| `warning` | #8A5300 | #FCF1DF | 5.66 | Needs attention |
| `error` | #B3261E | #FBEAE8 | 5.61 | Failed, invalid, destructive |
| `info` | #1F5FA8 | #E8F0FA | 5.61 | Neutral information |
| `accent` | #6B3FA0 | #F1EBF8 | 6.32 | Simulated |
| `primary` | #0B5D66 | #E3F0F1 | 6.49 | Selected item |

Status is always written in words as well. White text may be used on `primary`, `secondary`, `accent` and `error`. A dark theme is not in the POC.

**Why these colours:** deep teal suggests trust and avoids the blues strongly associated with the reference networks. Reserving purple for simulation makes demonstration-only elements easy to recognise on any page.

## Typography

**Font: Public Sans**, with `system-ui, sans-serif` as fallback. It is an open-source typeface created for US government digital services, reads well at small sizes and has clear numerals. Host the files with the application instead of calling an outside font service.

| Style | Size / line height | Weight | Use |
|---|---|---|---|
| Display | 40 / 48 px | 700 | Landing Page only |
| Heading 1 | 28 / 36 px | 700 | Page title |
| Heading 2 | 22 / 30 px | 600 | Section |
| Heading 3 | 18 / 26 px | 600 | Row or card title |
| Body | 16 / 24 px | 400 | Default |
| Small | 14 / 20 px | 400 | Timestamps, help text; the minimum size |
| Label | 14 / 20 px | 600 | Form labels |
| Button | 16 / 24 px | 600 | Buttons |

- Sizes are defined in `rem`, so browser text settings work.
- On mobile, Display becomes 32 px and Heading 1 becomes 24 px.
- Text columns stay under about 75 characters.
- Headings use sentence case. Text is left-aligned.
