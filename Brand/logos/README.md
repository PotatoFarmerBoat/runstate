# RunState Logo Exploration

AI-generated logo explorations for RunState, sourced from claude.ai per OI-36 (Anthropic ToS reviewed 2026-05-15 — output IP assigned to user).

---

## Folder structure

```
Brand/logos/
├── README.md                                ← you are here
├── exploration/
│   ├── direction-a-state-stack/
│   │   ├── prompt.md                        ← prompt to paste into claude.ai
│   │   └── images/                          ← drop generated PNGs here
│   └── direction-e-wordmark-accent/
│       ├── prompt.md
│       └── images/
├── candidates/                              ← shortlisted explorations after review
└── final/                                   ← locked logo files only (post-decision)
```

---

## Workflow

1. **Open** `exploration/direction-a-state-stack/prompt.md` (or direction-e)
2. **Copy** the prompt content between the `--- PROMPT START ---` and `--- PROMPT END ---` markers
3. **Paste** into claude.ai → request image generation
4. **Download** each generated image as PNG
5. **Rename** following the convention below
6. **Save** into the corresponding `images/` subfolder
7. Notify Zac for review when a batch is ready

---

## Naming convention

`runstate-{direction-letter}-{NN}.png`

| File | Meaning |
|---|---|
| `runstate-a-01.png` | Direction A, exploration #1 |
| `runstate-a-02.png` | Direction A, exploration #2 |
| `runstate-e-05.png` | Direction E, exploration #5 |

Use two-digit numbers (`01`, not `1`) so files sort correctly.

If a generation session produces 6 images at once, name them `runstate-a-01.png` through `runstate-a-06.png` and save them all together.

---

## Selection process

1. **Exploration phase** (current) — generate many, no filter. Volume builds taste.
2. **Shortlist** — Zac picks 2–4 favourites per direction; these move to `candidates/`.
3. **Lockup test** — finalists tested at favicon (16x16), app icon (48x48), and full lockup size to validate scaling.
4. **Decision** — one direction locks. Winner moves to `final/` as the canonical logo.
5. **Reverse-image search** — the winning candidate is reverse-image-searched (Google Images, TinEye) before commercial use, to mitigate residual third-party infringement risk noted in OI-36.

---

## IP / Source

- All explorations generated via claude.ai
- Per Anthropic Consumer ToS (reviewed by Zac, 2026-05-15), output IP is assigned to the user
- **Residual risk:** AI image generation may incidentally reproduce protected works. Final candidates must be reverse-image-searched before being used commercially. Anthropic does not indemnify against third-party infringement claims for outputs.

---

## What grounds the prompts

Both prompt files derive from:

- [`Brand/BRAND-BRIEF.md`](../BRAND-BRIEF.md) — §3 Personality, §4 Voice, §5 Competitive Frame, §6 North-Star Feelings
- [`Brand/IDENTITY.md`](../IDENTITY.md) — §2 Colour System, §5 Iconography

If the brief or identity changes, the prompts should be updated to match.
