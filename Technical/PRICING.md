# Technical/PRICING.md — Pricing & Plan Limits

> **MASTER** — Single source of truth for all RunState plan limits and pricing. `Planning/GTM.md`, `Operations/OPS.md`, future pricing page (`marketing-site`), future evidence pack templates, and `packages/dashboard/src/lib/pricing.ts` (plan-limit enforcement code, when built) all derive from this file. Update this file first; sync derivations manually.
>
> See `Operations/MEMO-2026-05-18-ia-migration.md §Phase B (B.4)` for the SSoT migration context.

**Currency:** AUD (Australian Dollars), GST-exclusive.
**Effective date:** 2026-05-19 (Sprint 12 / Phase B.4). Pre-launch; not yet validated with paying customers (`Planning/GTM.md` design partner validation list still open).

---

## Plan Tiers

| Tier | Controllers | Monthly | Annual | Gross Margin (est.) | Notes |
|---|---|---|---|---|---|
| **Home (Free)** | **1** | **$0** | **—** | ~98% (marginal COGS ~$0.38/mo — blob only) | Personal/home use only; invite-only access; 60-min polling; 7-day retention; Slack alerts only (critical severity); no compliance evidence packs. See §Home Tier Restrictions. |
| Starter | 1–5 | $49 | $490 | ~80% | First paid tier |
| Growth | 6–20 | $149 | $1,490 | ~83% | Most common MSP entry point (estimated) |
| Pro | 21–50 | $349 | $3,490 | ~85% | Mid-sized MSPs |
| Scale | 51–100 | $599 | $5,990 | ~87% | Large MSPs; above 100 = enterprise sales conversation |

**Overage:** $0.50 per controller per month above tier ceiling.

**Annual pricing:** 10× monthly (≈ 2 months free).

---

## Home Tier Restrictions

Home (Free) tier is for personal / home UniFi setups. Restrictions encoded in the plan:

| Parameter | Home (Free) | Starter (Paid) |
|---|---|---|
| Controllers | 1 | 1–5 |
| Allowed use | Personal / home use only — NOT for client or commercial infrastructure | Any use |
| Access | Invite-only | Self-serve signup |
| Polling frequency | 60 min | 15 min |
| Retention | 7 days | 90 days |
| Alerts | Slack only, critical severity only | All channels, all severities |
| Compliance evidence packs | Not included | Included |
| Restore | **Included** (kept deliberately — most memorable feature; PLG-friendly) | Included |

**Why these specific cuts:** see `Planning/GTM.md §Product-Led Growth Strategy — Home Lab Tier` for rationale. Cuts are designed to surface natural upgrade prompts without crippling the wow moments.

---

## Validation Status — Open Questions

Pricing has NOT been validated with design partners. Open items to confirm with first 5 MSP conversations:

- [ ] Is $49 Starter right for 1–5 controller MSPs?
- [ ] Is the Growth → Pro jump too steep ($149 → $349 for 20 → 50 controllers)?
- [ ] Should overage be $0.50/controller/mo or a higher friction-rate to push tier upgrades?
- [ ] Compliance evidence packs as Pro+ only, or as paid add-on across all tiers?

Confirmed open in `Planning/GTM.md §Pricing Model` (open list); kept here as part of the master.

---

## Plan Limit Constants (machine-readable summary)

This section is the human-readable specification of the constants in `packages/dashboard/src/lib/pricing.ts`. **The TypeScript file is the canonical machine-readable form for code-level enforcement** (when plan-limit enforcement is built per OI-23). This markdown table mirrors the TypeScript file; update both when changing tiers.

| Key | Plan name | Controller limit | Monthly AUD |
|---|---|---|---|
| `home` | Home (Free) | 1 | 0 |
| `starter` | Starter | 5 | 49 |
| `growth` | Growth | 20 | 149 |
| `pro` | Pro | 50 | 349 |
| `scale` | Scale | 100 | 599 |

**Overage constant:** `0.50` AUD per controller per month above tier ceiling.

---

## Derivation map — where pricing references appear (and how they reference this master)

| File | Reference type | Note |
|---|---|---|
| `Planning/GTM.md` §Pricing Model | Pointer + brief summary | Strategic narrative, market context, validation questions — derived from this master |
| `Operations/OPS.md` §Revenue Tiers (formerly) | Pointer + brief summary | Financial modelling context — derived from this master |
| `packages/dashboard/src/lib/pricing.ts` | Code constants (TypeScript) | Machine-readable mirror; for plan-limit enforcement |
| Future pricing page on `RunState/marketing-site` | TBD (when built) — pointer at top + may pull constants via build step | Public-facing |
| Future evidence pack templates | TBD (when built) | If a template references tier limits, it derives from this master |
| Future compliance documentation | TBD | Same pattern |

---

## Change Log

| Date | Change | Reason |
|---|---|---|
| 2026-05-19 | Master created (Sprint 12 / Phase B.4) | Eliminate duplication between `Planning/GTM.md` + `Operations/OPS.md` pricing sections per Principle #9 |

---

## Related

- `Planning/GTM.md` §Pricing Model — derived
- `Operations/OPS.md` — pricing tier mentions in revenue model (derived)
- `packages/dashboard/src/lib/pricing.ts` — code-level mirror (NEW, skeleton)
- `Operations/MEMO-2026-05-18-ia-migration.md §Phase B (B.4)` — migration context
- `OI-23` — licensing / entitlement service (will consume these constants for plan-limit enforcement)
