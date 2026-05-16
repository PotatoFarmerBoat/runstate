# RunState — Visual Identity v1.1 (Draft)

> **Status:** Draft. Core identity locked — wordmark, favicon mark, typeface, colour. Component tokens (§6) pending dashboard refactor.
> **Last updated:** 2026-05-16
> **v1.2 changes:** Locked wordmark (ID-07: T2 treatment), favicon mark (ID-08: stack mark), and typeface (ID-01: Inter + JetBrains Mono).
> **Source of truth for:** dashboard (Next.js + Tailwind), marketing site (Astro + Tailwind), email templates, sales collateral
> **Consumed via:** shared design tokens package (`@runstate/design-tokens` — to be created)
> **Tests against:** `Brand/BRAND-BRIEF.md` §3 (Personality), §6 (North-Star Feelings)

---

## 1. Design Principles ✓

Four principles that resolve every visual decision:

| Principle | What it means |
|---|---|
| **Theme by audience** | Dashboard = operator-dark (daily technical users). Marketing site = approachable-light (first-time visitors, commercial buyers). Linear pattern. Same brand brief anchors, different visual treatment. |
| **Semantic, not decorative** | Colour carries meaning (critical = red, warning = amber, success = green). Never paint for paint's sake. |
| **Dense, not cluttered** | Datadog-level information density with breathing room. Whitespace earns its place by separating semantic groups. |
| **Type does the work** | Wordmark-first brand. Typography carries identity. Decoration is restraint. |

---

## 2. Colour System ✓

### Primary brand colour

**RunState Blue — `#006FFF`** (HSL: 215° 100% 50%)

- **Source:** UniFi family alignment (locked per memory: UniFi UX principle)
- **Use:** primary actions, links, focus states, brand mark, critical informational accents
- **Never:** background fills at >5% area, body text, decorative

### Surfaces (dark theme)

| Token | Hex | Use |
|---|---|---|
| `--surface-0` | `#0A0E14` | Page background — deepest layer |
| `--surface-1` | `#11161D` | Card / panel background |
| `--surface-2` | `#1A2028` | Elevated card / modal background |
| `--surface-3` | `#252D38` | Hover state on surface-2 |
| `--surface-border` | `#2A3340` | Hairline borders, dividers |

### Text

| Token | Hex | Use |
|---|---|---|
| `--text-primary` | `#E8ECF1` | Headings, primary body |
| `--text-secondary` | `#9BA5B4` | Secondary body, metadata, labels |
| `--text-tertiary` | `#6B7587` | De-emphasised, captions, timestamps |
| `--text-disabled` | `#4A5260` | Disabled states |

### Semantic (sourced from Radix Colors — hex values are not copyrightable)

| Token | Hex | Use |
|---|---|---|
| `--critical` | `#E5484D` | Critical alerts, destructive actions |
| `--critical-bg` | `#2A1416` | Critical alert background fill |
| `--warning` | `#F5A524` | Warning alerts, caution states |
| `--warning-bg` | `#2A1F11` | Warning alert background fill |
| `--success` | `#30A46C` | Success states, healthy status |
| `--success-bg` | `#0F2A1E` | Success alert background fill |
| `--info` | `#006FFF` | Informational (same as brand blue) |

### Light theme (Marketing) ✓

Used for runstate.one marketing site. Dashboard does NOT use this palette.

#### Surfaces

| Token | Hex | Use |
|---|---|---|
| `--surface-0` | `#FAFBFC` | Page background — off-white with slight cool tint |
| `--surface-1` | `#FFFFFF` | Card / panel — lifted above page via subtle shadow |
| `--surface-2` | `#F4F6F9` | Subtle background break (section accent, hover) |
| `--surface-3` | `#EBEEF3` | Deeper hover / accent fill |
| `--surface-border` | `#E5E9EF` | Hairline borders (very subtle on white) |

#### Text

| Token | Hex | Use |
|---|---|---|
| `--text-primary` | `#0F1419` | Headings, primary body |
| `--text-secondary` | `#4D5663` | Secondary body, metadata, labels |
| `--text-tertiary` | `#6B7587` | De-emphasised, captions, timestamps |
| `--text-disabled` | `#9BA5B4` | Disabled states |

#### Semantic (Radix Colors light variants)

Foreground colours are darker than the dark-theme equivalents to maintain WCAG contrast on white surfaces:

| Token | Hex | Use |
|---|---|---|
| `--critical` | `#CD2B31` | Critical alerts, destructive actions |
| `--critical-bg` | `#FEEBEC` | Critical background tint |
| `--warning` | `#AD5700` | Warning alerts, caution |
| `--warning-bg` | `#FFF8E0` | Warning background tint |
| `--success` | `#218358` | Success states, healthy status |
| `--success-bg` | `#E9F9EE` | Success background tint |
| `--info` | `#006FFF` | Same brand blue across both themes |

#### Elevation (light theme only)

Light theme separates surfaces via shadow, not borders. Dark theme uses borders, not shadows. Don't mix.

| Token | Value |
|---|---|
| `--shadow-sm` | `0 1px 2px rgba(15,20,25,0.04), 0 1px 3px rgba(15,20,25,0.06)` |
| `--shadow-md` | `0 4px 12px rgba(15,20,25,0.06), 0 2px 4px rgba(15,20,25,0.04)` |

---

### Status dot pattern (locked per memory)

8px filled circle, semantic colour, inline with text. Always paired with a text label — never the only indicator. Pattern:

```
● Healthy      (--success)
● Warning      (--warning)
● Critical     (--critical)
● Disconnected (--text-tertiary)
```

---

## 3. Typography — Decision deferred to Wordmark step

### Candidate stack

| Role | Candidate | Why considered |
|---|---|---|
| **Sans (UI + body)** | **Inter** | Most legible UI sans available. Used by Linear, Cal.com, Mozilla, GitHub. SIL OFL. |
| | **IBM Plex Sans** | Stronger technical character, slightly warmer. SIL OFL. Used by IBM, many infra brands. |
| | **Geist** | Modern, opinionated, used by Vercel. SIL OFL. |
| | **Space Grotesk** | More distinctive personality. SIL OFL. |
| **Monospace** | **JetBrains Mono** | Best-in-class technical monospace. Apache 2.0. |
| | **IBM Plex Mono** | Pairs natively with Plex Sans. SIL OFL. |

**Default recommendation:** Inter + JetBrains Mono. Strongest legibility, most defensive choice. Final lock in Wordmark Lockup step.

### Type scale (8-step)

| Step | Size | Line height | Use |
|---|---|---|---|
| xs | 12px / 0.75rem | 16px | Captions, timestamps |
| sm | 14px / 0.875rem | 20px | Secondary body, metadata |
| base | 16px / 1rem | 24px | Body |
| lg | 18px / 1.125rem | 28px | Emphasised body |
| xl | 20px / 1.25rem | 28px | Card titles |
| 2xl | 24px / 1.5rem | 32px | Section headings |
| 3xl | 30px / 1.875rem | 36px | Page titles |
| 4xl | 36px / 2.25rem | 40px | Marketing hero only |

### Pairing rules

- **Body:** sans, weight 400, `--text-secondary`
- **Heading:** sans, weight 600, `--text-primary`
- **Data / IDs / timestamps / hashes:** monospace, weight 400, `--text-secondary`
- **All-caps:** reserved for status badges only (e.g. `CRITICAL`, `RESTORED`), tracking +5%
- **Italic:** reserved for inline quotes only. Never decorative.

---

## 4. Spacing Scale ✓

4px base unit. Tailwind-compatible scale:

```
0, 1 (4px), 2 (8px), 3 (12px), 4 (16px), 6 (24px), 8 (32px),
12 (48px), 16 (64px), 24 (96px), 32 (128px)
```

Standard application:
- Component internal padding: `2`–`4`
- Card padding: `6`
- Section gap: `12`–`16`
- Page gutter (desktop): `24`

---

## 5. Iconography ✓

**Library: Lucide** (`lucide-react` for dashboard, `lucide` SVG for Astro)

- **Licence:** MIT (commercial-safe, no OI-36 concern)
- **Coverage:** 1500+ icons, actively maintained
- **Used by:** Linear, Cal.com, Resend, shadcn/ui — fits the brand DNA peer set

### Rules

- **Stroke only**, never filled — matches Tailscale, UniFi, Cloudflare modern infra aesthetic
- **1.5px stroke** at 16px, 20px, 24px sizes
- **Icon colour matches surrounding text colour** by default (use `currentColor`)
- **No icon-only buttons** without an accessible label or tooltip
- **Pair icons sparingly** — one per row in tables, never decorative in copy

---

## 6. Component Tokens (preview — locks during dashboard refactor)

Will be defined in §6 once we refactor the existing dashboard:

- **Button** — primary, secondary, ghost, destructive (3 sizes)
- **Input** — default, error, disabled (single size + textarea)
- **Card** — default, interactive
- **Badge** — critical, warning, success, neutral
- **Modal / drawer** — sizes sm/md/lg
- **Table** — default, hover, selected row, header
- **Status dot** — per §2

Implementation likely via **shadcn/ui** (copy-paste, no npm dependency, full control, MIT) — to be confirmed in dashboard refactor step.

---

## 7. Distribution

**Source of truth:** this file.

**Implementation plan:**
- `packages/design-tokens/` in the dashboard repo — exports CSS variables (`tokens.css`) and a Tailwind preset (`tailwind.preset.js`)
- Published to GitHub Packages or as a local workspace package (TBD when marketing repo exists)
- **Dashboard** (Next.js + Tailwind) imports preset → uses Tailwind classes (`bg-surface-1`, `text-critical`)
- **Marketing site** (Astro + Tailwind) imports same preset
- **Future:** Figma library when designer engagement begins (post-OI-36)

**Drift prevention rule:** any hardcoded hex value or magic spacing number in dashboard or marketing code is a bug. Token-only.

---

## 8. Open Decisions

| # | Decision | Owner | Status |
|---|---|---|---|
| ID-01 | Lock typeface stack (Inter + JetBrains Mono vs. alternatives) | Zac + Claude Code | ✅ Resolved 2026-05-16 — Inter + JetBrains Mono confirmed. Inter used in both mockups and wordmark. No alternative offers sufficient uplift to justify switching. |
| ID-02 | Light mode palette (marketing surfaces) | Claude Code | ✅ Resolved 2026-05-15 — defined in §2 |
| ID-03 | Brand secondary colour beyond `#006FFF` | Zac | Deferred — minimal palette for v1 |
| ID-04 | Custom illustration style | Zac | Deferred — not needed before design partner phase |
| ID-05 | Component library: shadcn/ui vs. Radix vs. custom | Claude Code | Pending — dashboard refactor decision |
| ID-06 | Tokens package — own repo vs. workspace package | Claude Code | Pending — marketing site repo creation |
| ID-07 | Wordmark treatment | Zac | ✅ Resolved 2026-05-16 — T2: "Run" weight 400 + "State" weight 700 in `#006FFF`. Letter-spacing `-0.035em`. Inter throughout. |
| ID-08 | Favicon / small-context mark | Zac | ✅ Resolved 2026-05-16 — Stack mark (three left-aligned bars, decreasing width 40/28/16, 4px height, 2px radius, brand blue) on a blue square background. Used for favicon, Slack app icon, browser tab, app icon. Wordmark is primary identity everywhere else. |

---

## 9. Maintenance

- Bump version on any palette, type, or spacing change (v1.0 → v1.1 minor, v2.0 major)
- All hex values must live in this file — never in component code
- When locked, add to CLAUDE.md Module Map: `B2 | Visual Identity | Brand/IDENTITY.md | Active | Colour, type, spacing, icons, tokens`

---

## 10. Ubiquiti Trademark Constraints (hard rule)

> **Full memo:** [`Legal/UBIQUITI-DEVELOPER-AND-TRADEMARK-MEMO.md`](../Legal/UBIQUITI-DEVELOPER-AND-TRADEMARK-MEMO.md) (2026-05-16)

The RunState brand operates inside Ubiquiti's published [trademark guidelines](https://dl.ui.com/compliance/Trademark_Guidelines_v2.pdf). The brand-aligned posture noted in §2 ("UniFi family alignment") is about *visual family* — colour, density, dark theme — not about borrowing Ubiquiti's marks. Two fixed rules:

**Allowed without written permission**
- The word "UniFi" in plain text, as a compatibility descriptor — "for UniFi networks", "built for UniFi", "configuration control for MSPs on UniFi"

**Not allowed without written permission from Ubiquiti**
- The stylised "UniFi" logotype as a visual element
- The Ubiquiti "U" mark, anywhere
- Any "Works with UniFi" badge, partner-style emblem, or integration logo strip that includes Ubiquiti marks
- The words "partner", "official", "certified", or "authorised" in the RunState–Ubiquiti context
- OG / social-preview images featuring Ubiquiti marks
- UDM / USW / U7 product photography in marketing hero imagery (defer to illustration in v1)

**Footer disclaimer** required on every public marketing surface — drafted language in memo §3.

The only route to changing this is written authorisation from Ubiquiti, bundled into the LIC-02 conversation per memo §4. Until then, treat the constraints as fixed.

When new visual or copy work is briefed (logo refinements, hero illustrations, OG cards, sales decks, conference assets), the briefer is responsible for confirming the work sits inside these constraints before any external asset is commissioned or published.
