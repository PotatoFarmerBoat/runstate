# RunState — Website Copy v1.0

> **Status:** Draft. Pricing section uses placeholders — lock after OI-06 (design partner validation).
> **Last updated:** 2026-05-16
> **Tests against:** Brand/BRAND-BRIEF.md — voice rules §4, audience map §2, north-star quote §7
> **Used by:** Marketing site build (Astro + Tailwind). Section labels map directly to page components.

---

## Meta

**Page title:**
RunState — Configuration control for MSPs on UniFi

**Meta description (155 chars max):**
Detect every UniFi config change, alert in real time, and restore any previous state. Built for Australian MSPs. Essential Eight ML3 audit-ready.

**OG title:**
RunState — Configuration control for MSPs on UniFi

**OG description:**
Detect every UniFi config change, alert in real time, and restore any previous state. Built for Australian MSPs. Essential Eight ML3 audit-ready.

**Canonical URL:**
https://runstate.one

---

## Announcement Bar

> Use during design partner programme only. Remove on public launch.

Nothing silent. Nothing permanent. — **Now in design partner programme. Australian MSPs, [request early access →](/request-access)**

---

## Navigation

| Item | Label | Destination |
|---|---|---|
| Logo | RunState wordmark | / |
| Link 1 | Product | /#product |
| Link 2 | Compliance | /#compliance |
| Link 3 | Pricing | /#pricing |
| CTA | Sign in | /dashboard |

---

## Hero

**Eyebrow (monospace, uppercase):**
Built for MSPs on UniFi

**H1:**
Configuration control for MSPs running UniFi networks.

**Subheadline:**
We catch every change, alert you in real time, and let you restore any previous state — nothing silent, nothing permanent, audit-ready by default.

**Primary CTA:**
Request access

**Secondary CTA:**
See how it works

**CTA footnote (optional):**
Design partner programme — Australian MSPs, priority onboarding.

---

## How It Works

**Section label (monospace, uppercase):**
How it works

**Section heading:**
Three steps to never miss a change.

**Section subheading:**
Cloud-direct for self-hosted controllers. Lightweight agent for Dream Machines behind NAT — installs in under a minute. RunState plugs into the UniFi you already run.

### Step 01 — Connect

**Step label:** 01 — Connect

**Heading:**
Link your controller in under a minute

**Body:**
Cloud-direct for self-hosted controllers. Lightweight agent for Dream Machines behind NAT. Your credentials are AES-256 encrypted at rest and never leave your environment.

---

### Step 02 — Detect

**Step label:** 02 — Detect

**Heading:**
Every change, picked up in real time

**Body:**
RunState polls your UniFi controller on a configurable schedule and produces plain-English diffs — rule by rule, SSID by SSID, network by network. Severity-routed delivery to Slack today, with email and Teams support in 2026 H2. Noise filtered by default.

---

### Step 03 — Restore

**Step label:** 03 — Restore

**Heading:**
Roll back in two clicks

**Body:**
Any previous state, any object, any site. Preview before you commit. Auto-snapshot before every restore. Full audit trail by user, timestamp, and hash — ready for your next compliance request.

---

## Product — Config Alert

**Section label (monospace, uppercase):**
Config Alert

**Heading:**
The change you missed — caught before it matters.

**Subheading:**
RunState watches your UniFi controllers around the clock and translates raw config diffs into alerts your team will actually read. Severity-routed. Audit-stamped. Restorable in two clicks.

**Feature list:**

- Real-time detection across firewall rules, wireless networks, VLANs, port profiles, and routing
- Human-readable diffs: exact field name, previous value, new value, timestamp
- Severity model: Critical / Warning / Info — only the signals worth acting on
- Delivery to Slack today, with email, Teams, and PagerDuty in 2026 H2 — per site, per severity threshold
- Change history searchable by object name, site, and time window

**Inline demo label (monospace, uppercase):**
Live alerts

**Inline demo heading:**
Every change, in plain English.

**Inline demo subheading:**
RunState turns raw UniFi configuration diffs into alerts your team will actually read. Severity-routed. Audit-stamped. Restorable in two clicks.

---

## Product — Config Recover

**Section label (monospace, uppercase):**
Config Recover

**Heading:**
Every previous state, one restore away.

**Subheading:**
Complete configuration snapshots at every change and on a schedule. Restore any object, any endpoint, or an entire site — with a preview before you commit and an auto-snapshot before you apply.

**Feature list:**

- Full snapshot history: event-triggered on every change, scheduled daily baseline
- Granular restore: full configuration section today, with single-object and complete-site restore in 2026 H2
- Preview before restore — see exactly what will change before it happens
- Auto-snapshot before every restore — you can always undo the undo
- SHA-256 integrity hash on every snapshot — tamper-evident by design
- Cross-controller restore for multi-site incidents — 2026 H2

---

## Compliance

**Section label (monospace, uppercase):**
Compliance

**Heading:**
Built for the frameworks your clients answer to.

**Subheading:**
RunState captures tamper-evident change history aligned to the compliance frameworks Australian MSPs increasingly need to evidence. Every snapshot is immutable. Every change carries a SHA-256 hash. Every action is tied to a timestamp.

**Available today:**

- Immutable per-change snapshot history
- SHA-256 integrity hash on every snapshot
- Site-level audit history accessible via dashboard
- Retention period stored per client site

**Coming 2026 H2:**

- Evidence pack export — downloadable archive of change history for a date range
- Per-site retention period UI — adjustable through dashboard
- Cross-controller restore for multi-site incidents

**Frameworks RunState is designed to support:**

### Essential Eight Maturity Level 3
Aligned to the ACSC Essential Eight maturity model. Supports application control evidence and system monitoring artefacts through tamper-evident change history.

### APRA CPS 234
Information security incident records and configuration change history for APRA-regulated entities — designed for the audit needs of financial services clients.

### SOCI Act
Critical infrastructure change management audit trail aligned to the Security of Critical Infrastructure Act 2018.

### ISO 27001
Operational security control records aligned to ISO/IEC 27001:2022. Supports change management and configuration baseline requirements.

### PCI-DSS v4.0
Change-detection mechanism (Requirement 11.5.1) and Network Security Control configuration history (Requirement 1.2) for retail merchants and the MSPs that support them. Aligned to PCI-DSS v4.0. RunState supports the merchant's compliance program; it is not a substitute for it.

**Data residency note:**
All data stored in Microsoft Azure Australia East. Suitable for Australian government, healthcare, and financial services clients.

**Compliance CTA:**
Talk to us about your compliance requirements

---

## Pricing

> ⚠️ Placeholder — do not publish until OI-06 (design partner pricing validation) is resolved.
> Replace [PRICE] tokens with validated figures before site goes live.

**Section label (monospace, uppercase):**
Pricing

**Heading:**
Per controller. No surprises.

**Subheading:**
RunState is priced per UniFi controller — the unit your team already manages. Buy Config Alert, Config Recover, or both.

### Config Alert

**Price:** $[PRICE] AUD / controller / month

**Description:**
Real-time change detection and alerting. Every change caught, every alert readable, every site audit-stamped.

**Included:**
- Real-time detection across all config endpoints
- Slack, email, Teams, PagerDuty delivery
- Plain-English semantic diffs
- Compliance evidence packs (Essential Eight, APRA, SOCI, ISO 27001, PCI-DSS)
- Change history retention (default 90 days, configurable)

**CTA:** Get Config Alert

---

### Config Recover

**Price:** $[PRICE] AUD / controller / month

**Description:**
Versioned config history and restore. Any previous state, two clicks away.

**Included:**
- Full snapshot at every change + daily scheduled baseline
- Object, endpoint, and full-site restore
- Preview before apply, auto-snapshot before restore
- Immutable blob storage (Azure Australia East)
- Retention period (default 90 days, configurable)

**CTA:** Get Config Recover

---

### RunState Bundle

**Price:** $[PRICE] AUD / controller / month
**Save:** $[SAVING] vs. buying separately

**Description:**
The complete platform. Detection, alerting, versioned history, and restore in one.

**Included:**
- Everything in Config Alert
- Everything in Config Recover
- Unified audit trail across alert and restore events

**CTA:** Get RunState Bundle
**Badge:** Best value

---

**Pricing footnote:**
Billed monthly. No lock-in. Volume discounts available for MSPs managing 20+ controllers — [contact us](#contact).

---

## Customer Quote

> **Status 2026-06-02:** No real customer testimonial exists (0 design-partner conversions — OI-49). Per OI-49's "omit, don't fake" ruling, this slot does **not** ship a testimonial. A real design-partner quote (e.g. Antony via OI-64, or a commercial partner) replaces this content when one exists. A brief forum quote from `community.ui.com` was used on the live site for a time and removed 2026-06-02 (implied-endorsement + no-consent risk).
>
> **Until then, the slot shows a RunState-authored *problem statement* (own copy, no attribution) — framed as "the problem", not social proof.** Rendered by `CustomerQuote.astro` in `RunState/marketing-site`.

**Eyebrow:** The problem

**Statement (live copy):**
"Most config changes on UniFi networks land silently — no alert, no diff, no record of who or when. The first anyone hears of it is when something breaks."

**North-star imagined testimonial** (from `Brand/BRAND-BRIEF.md §7` — aspirational target for the eventual *real* quote, NOT for publication):
"We had a junior tech accidentally widen a firewall rule on a council site last Tuesday. RunState pinged the Slack channel within 60 seconds with the exact diff, the restore was two clicks, and the audit trail was ready when the client's compliance officer asked the next morning. That's what we pay for." — *MSP Head of Service Delivery, Melbourne*

---

## Footer CTA

**Heading:**
Ready to see it on your network?

**Body:**
Request access during our design partner programme. Australian MSPs running UniFi — priority onboarding, direct line to the product team.

**Primary CTA:**
Request access

---

## Footer

**Tagline:**
Configuration control for MSPs on UniFi.

**Links — Product:**
- Config Alert
- Config Recover
- Pricing
- Changelog (placeholder)

**Links — Company:**
- About (placeholder)
- Contact

**Links — Legal:**
- Privacy Policy (placeholder)
- Terms of Service (placeholder)

**Data residency line:**
Built for MSPs · Hosted in Australia · Azure Australia East

**Copyright:**
© 2026 RunState · runstate.one

**Trademark disclaimer** (required on every public surface — see [`Legal/UBIQUITI-DEVELOPER-AND-TRADEMARK-MEMO.md`](../Legal/UBIQUITI-DEVELOPER-AND-TRADEMARK-MEMO.md) §3):
RunState is an independent product. RunState is not affiliated with, sponsored by, or endorsed by Ubiquiti Inc. UniFi and Ubiquiti are trademarks of Ubiquiti Inc., used here for descriptive purposes only.

---

## Access Request Form

> Used on the /request-access page.

**Heading:**
Request early access

**Subheading:**
We're opening up to a small number of Australian MSPs running UniFi. Tell us about your environment and we'll be in touch within 48 hours.

**Fields:**

| Field | Type | Placeholder | Required |
|---|---|---|---|
| Name | Text | Your name | Yes |
| Email | Email | you@yourcompany.com.au | Yes |
| Company | Text | MSP name | Yes |
| Controllers | Number | How many UniFi controllers do you manage? | Yes |
| Message | Textarea | Anything you'd like us to know | No |

**Submit CTA:**
Request access

**Post-submit message:**
Thanks — we'll be in touch within 48 hours.

---

## Voice Checklist

Before publishing any copy, verify against Brand/BRAND-BRIEF.md §4:

- [ ] Uses exact object names where relevant ("firewall rule 20006", not "a rule")
- [ ] Leads with what changed → who → when → impact
- [ ] No military clichés: battle-tested, fortify, secure your perimeter
- [ ] No AI buzzwords: intelligent, AI-powered, next-gen, smart
- [ ] No empty claims: industry-leading, world-class, best-in-class
- [ ] No exclamation marks in product copy
- [ ] No use of the word "solution"
- [ ] No stock metaphors: rockets, lightbulbs, shields, padlocks, jigsaw pieces
- [ ] Framework names cited in full on first reference (Essential Eight Maturity Level 3, not "E8")
