# Prompt — Direction E: Wordmark + Minimal Accent

> Copy the content between the `--- PROMPT START ---` and `--- PROMPT END ---` markers and paste into claude.ai.

---

--- PROMPT START ---

I need a horizontal logo lockup for a B2B SaaS company called RunState. This lockup is the primary brand mark — used on the website header, marketing collateral, and email signatures. It consists of a small geometric accent mark on the LEFT and the wordmark "RunState" on the right.

**The company:** RunState is a configuration management platform for MSPs (managed service providers) who run UniFi computer networks. The product detects every configuration change, alerts in real time, and lets users restore the network to any previous state.

**Brand personality:** precise, calm, audit-grade, technical, modern. Visual peers I want to belong with: Vercel, Linear, Stripe, Resend, Tailscale, Cloudflare. Look at their horizontal lockups — flat, geometric, restrained accent mark next to a clean sans-serif wordmark.

**The wordmark — fixed across all variations:**
- The word: "RunState" — one word, capital R, capital S — written exactly as "RunState" (NOT "RUNSTATE", NOT "run state", NOT "Runstate")
- Typeface: clean modern geometric sans-serif. Think Inter, Geist, or similar. Weight 600 (semibold).
- Tracking: tight (about -0.02em)
- Colour: near-black, hex #0F1419
- Vertically centred next to the accent

**The accent mark — what we're exploring:**
- Small geometric shape sitting immediately LEFT of the wordmark
- Single colour: hex #006FFF (RunState Blue)
- Vertical height: approximately matches the cap height of the wordmark (or 1.2x cap height maximum)
- Must function independently at 16x16px favicon size when cropped away from the wordmark
- Should suggest "preserved/versioned state" without being literal — references to think about: stacked frames, layered cards, offset rectangles, a small set of horizontal bars
- Max 2-3 shapes in the accent

**Composition:**
- Horizontal lockup: [accent mark] [12px gap] [wordmark "RunState"]
- Centred in the canvas with generous whitespace (about 30% padding all sides)
- Background: PURE WHITE (#FFFFFF)
- Aspect ratio: 4:1 horizontal

**Visual style — strict:**
- Flat single-colour accent (#006FFF only)
- Wordmark in flat #0F1419 only
- Geometric vector style — mathematically precise
- Subtle transparency in the accent is allowed (e.g. layered shapes at 100% / 60% / 30% opacity)
- No gradients, no shadows, no 3D, no photorealism, no textures, no noise
- No effects on the wordmark at all — pure flat type

**DO NOT include:**
- Shields, padlocks, keys, locks
- Rockets, lightbulbs, jigsaw pieces, hexagons
- Network routers, wifi symbols, antennas
- Faces, mascots, characters
- Multiple colours in the accent
- Drop shadows, glow, gradient, or outline on the wordmark
- Italic, slanted, or all-caps wordmark — must be regular weight, mixed case "RunState"

**Generate 6 distinct variations** — keep the wordmark identical across all 6, vary only the accent shape. Each accent should be a different interpretation of "preserved/versioned state" while staying minimal and geometric.

--- PROMPT END ---

---

## Iteration notes — if the first batch doesn't land

| Problem | Refinement to try |
|---|---|
| Wordmark wrong (caps, italics, weight) | "The wordmark is 'RunState' — capital R, capital S, mixed case, semibold weight, NO italics, NO all-caps. Re-generate keeping the same accent variations." |
| Accent too large | "Reduce accent to match cap height of the R in 'RunState' exactly. The accent must not dominate the wordmark." |
| Accent too generic | "The accent must suggest 'preserved versions of a state' — layered, stacked, offset. Pure circles or pure squares don't tell the story." |
| Spacing too tight or too loose | "The gap between accent and wordmark should be roughly the width of a lowercase 'n' from the wordmark." |
| Wordmark not centred against accent | "Vertically centre the wordmark cap height against the accent height. Optical centring, not mathematical." |
| Colour drift | "Single accent colour only — hex #006FFF exactly. Wordmark exactly #0F1419. No other colours anywhere." |

---

## After the accent is locked

The selected accent from this direction may double as the standalone Direction A mark (used at favicon size). If Direction A and Direction E converge on the same shape, that's a strong signal — that's the final mark.

---

## Sources

- `Brand/BRAND-BRIEF.md` §3 Personality, §4 Voice, §5 Competitive Frame
- `Brand/IDENTITY.md` §2 Colour System, §3 Typography (sans-serif candidates), §5 Iconography
