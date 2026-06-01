# MEMO — Global PLG pivot sketch

**Date:** 2026-05-18
**Status:** Hypothesis / incubating — NOT committed. Strategic capture only.
**Trigger:** Session discussion 2026-05-18 following MSP pain language research delivery.
**Author:** Zac (direction-setting) + Claude (drafting)
**Audience:** Future Zac, Conor McNair (board), and any agent picking up this thread next session.

> **Reading guide:** This is a sketch of a strategic direction change we may or may not commit to. The decision is not made. Nothing here changes the current sprint (Sprint 7 — Onboard Antony) or the current GTM.md plan of record. Treat as a fork the project could take, with the dependency chain and trade-offs honestly named so the decision later is informed, not impulsive.

---

## TL;DR

**The hypothesis:** Switch RunState's GTM motion from *AUS-direct + founder-led + Leader-channel-eventual* to *global + product-led + self-serve + AI-discoverable*. Skip the channel. Sell direct via Stripe/Paddle. Make the product polished enough that customers onboard, activate, and convert without ever speaking to Zac.

**Why this is interesting:** The product fits the motion (technical buyer, universal pain, active DIY workaround ecosystem). The TAM goes from ~$485k AUD ARR ceiling to $15–30M AUD. Zac's time stops being the binding constraint.

**Why we're not committing yet:** The product is not ready for self-serve at scale (OI-47 still blocks deployment for most AUS MSPs; onboarding has no in-app guidance; no Stripe; no tax MoR; no email drip). Antony pilot will reveal the real gap. After Antony, we'll know enough to decide.

**Decision target date:** After Antony pilot completes (mid-late 2026-05). Decision criteria below.

---

## What changes if we commit

| Dimension | Current (AUS-direct) | Global-PLG |
|---|---|---|
| Target market | ~300–500 AUS MSPs | 5k–15k global MSPs |
| SAM ceiling | ~$485k AUD ARR | $15–30M AUD ARR |
| Primary motion | Founder cold outreach + warm intros | Community posts + AI-agent referrals + organic search |
| Channel | Leader Systems (Phase 3 eventual) | None — direct |
| Auth/buyer | MSP economic buyer met via call | MSP technical lead self-serves |
| Onboarding | Hand-held by Zac, 30-min discovery call first | <10 min unattended, no human contact required |
| Differentiator | Australian sovereignty + Essential Eight ML3 | Accountability + rollback (universal pain); compliance regional |
| Pricing | AUD per controller, monthly invoice | USD primary, multi-currency, Stripe-subscribed |
| Support | DM Zac directly | Docs site + in-app widget + status page |
| Brand voice | AUS-anchored, Veeam-founder credibility | Globally-neutral, product-first, founder visible but not central |
| Currency | AUD only | USD primary, AUD/GBP/EUR/CAD secondary |
| Tax | GST only | Multi-jurisdiction VAT + sales tax via Paddle (MoR) or Stripe Tax |

**The compliance angle does not disappear — it gets repositioned.** PCI-DSS 4.0 becomes the strongest cross-border framework. Essential Eight / APRA CPS 234 / SOCI become *regional modules* for AUS buyers, not the primary hook. Research already shows global community users lead with accountability, not compliance — so this aligns with how the audience actually thinks.

---

## Dependency chain — what has to be true

If any of these are false, the pivot fails. They must be true *before* we flip the switch, not after.

| Dependency | Current state | Gap |
|---|---|---|
| 1. Agent deploys in one command | Linux + CLI required (OI-47 Critical) | Install script + token paste; ~1 sprint of work |
| 2. Onboarding has zero blockers for self-serve | Hand-held design partner flow only | Empty states, tooltips, product tour, error recovery, in-app guidance |
| 3. Payment + tax handled | Nothing built | Stripe + (Paddle MoR OR Stripe Tax) + multi-currency + dunning |
| 4. Documentation exists | OI-52 backlog | Full docs site, knowledge base, troubleshooting guide |
| 5. Privacy + ToS published | OI-63 open | External lawyer engagement OR template + counsel review |
| 6. Marketing automation runs the funnel | Nothing built | Email platform + behavioural triggers + lifecycle drips + funnel tracking |
| 7. Support model exists | DM Zac directly | In-app widget + status page + automated escalation |
| 8. Ubiquiti commercial authorisation OR risk-accepted at scale | Risk-accepted at design partner scale | LIC-02 becomes higher-priority at global volume |
| 9. AI-friendly + SEO discoverable | Stage site only, no schema.org, no llms.txt | Comparison content, FAQ, structured data, AI crawler allowlist |
| 10. Antony pilot completes | In progress | Need real-world friction map to know what else is missing |

**Realistic effort:** 3–6 months of focused product + content + ops work. This is a sprint sequence, not a single sprint.

---

## The "Self-Serve Readiness" sprint structure

If we commit, the work breaks into seven workstreams. Roughly parallelizable, but ordering matters at the workstream level.

### Workstream A — Onboarding UX

- Agent install one-liner (resolves OI-47): `curl https://runstate.one/install.sh | bash` + paste token
- Onboarding wizard polish: empty states, tooltips, contextual help, "what's this?" inline
- Interactive product tour on first dashboard load (Userpilot, Userflow, or custom)
- Welcome video — 90s product walkthrough embedded in onboarding success screen
- Activation event tracking: controller connected, first poll, first alert, first restore-preview
- Re-engagement triggers for stalled onboarding (24h no activity → email nudge with specific next step)

### Workstream B — Billing & Pricing

- **Decision:** Stripe direct + Stripe Tax (1% fee, you handle VAT registrations) vs Paddle as Merchant of Record (7–10% fee, they handle everything globally)
  - **Lean Paddle for v1** — Zac is one person; MoR fee buys back the multi-jurisdiction tax burden, refund handling, dunning, and chargebacks. Switch to Stripe direct at scale when the 5–8% delta funds a finance hire.
- Subscription model: per-controller, monthly + annual prepay (2 months free)
- Trial design: **14-day free trial, no card required at start, card required to continue past day 14** — friction-balanced against fraud risk; revisit if free-trial abuse appears
- Self-serve plan changes: upgrade/downgrade/cancel without contact
- Dunning + grace period for failed payments
- Invoicing for Scale tier (50+ controllers) and Enterprise

### Workstream C — Sales Funnel & Marketing Automation

> Zac specifically called this out. Worth its own structured breakdown.

**Funnel stages and instrumentation:**

| Stage | Trigger | Tool | Owner |
|---|---|---|---|
| 1. Awareness | Community post / AI agent referral / organic search | Plausible / Posthog event tracking | Marketing |
| 2. Site visit | Page view on runstate.one | Plausible (privacy-friendly, AUS-aware) | — |
| 3. Lead | Email captured (request-access form, newsletter, content download) | HubSpot Free or Loops.so | Marketing |
| 4. Trial signup | Entra External ID auth completed | Internal `users` table + Posthog `user_identified` | Product |
| 5. Onboarding start | Profile step completed | Posthog event | Product |
| 6. Controller connected | First successful poll | Posthog event + `controllers.status = 'connected'` | Product |
| 7. Activation | First alert received OR first restore previewed | Posthog event (defines "activated user") | Product |
| 8. Engagement | 2nd controller added OR alert acknowledged in app | Posthog event | Product |
| 9. Conversion | Trial → paid plan selected | Stripe/Paddle webhook | Sales |
| 10. Expansion | Tier upgrade OR feature add-on | Stripe/Paddle webhook | Sales |
| 11. Retention | Recurring usage, NPS surveys at 30/60/90 days | Customer.io or in-app survey | Customer Success |

**Marketing automation primitives:**

- **Email platform.** Options: Customer.io (~$100 USD/mo, behavioural-heavy, best fit), Loops.so (cheaper, simpler, SaaS-native), ConvertKit / MailerLite (cheapest, less behavioural). **Lean Loops.so for v1** — built for SaaS, simple API, sufficient for 0→100 customers.
- **Behavioural triggers:**
  - `user.signed_up` → 0min: "welcome + first step"
  - `user.signed_up` AND NOT `controller.connected` after 24h → "stuck on connection? here's a 2-min video"
  - `controller.connected` → "your first alert is coming — what to expect"
  - `alert.first_received` → "what just happened, and how to set up Slack"
  - `restore.first_previewed` AND NOT `restore.applied` → "what preview means, what apply means"
  - `trial.day_12` → "trial expires in 2 days — here's what you'd lose"
  - `trial.expired` → "still want to try? extend 7 days"
  - `subscription.created` → "paid welcome, founder personal note from Zac"
  - `subscription.canceled` → exit interview survey (1 question: "what was missing?")
- **Lifecycle drips:**
  - Day 0–14 trial onboarding sequence (8 emails, behavioural-gated)
  - Day 14–28 first-month paid (4 emails, feature education)
  - Monthly product tips (after month 1)
  - Quarterly "what changed in RunState" updates
- **Lead nurture (pre-signup):**
  - Newsletter sign-up from blog → 5-email "UniFi config management 101" series
  - Whitepaper download → 3-email follow-up sequence
  - Comparison page visit → exit-intent CTA + retargeting pixel
- **CRM lite for inbound conversations:**
  - HubSpot Free (CRM + email integration) OR Notion/Airtable for first 50 leads
  - Track lead source, last touch, next action
  - Auto-create from request-access form submissions via Web3Forms → Zapier → HubSpot

**Attribution & analytics:**
- Plausible (privacy-first, GDPR-compliant by default, ~$9 USD/mo)
- Posthog (product analytics, free tier covers 1M events/mo, self-hostable for paranoia)
- UTM tagging convention for all outbound links (community posts, AI-friendly content, paid ads if any)
- Conversion funnel reporting weekly during launch, monthly steady state

**Content production cadence:**
- 1 blog post / 2 weeks (anchored on community verbatim queries from research)
- 1 comparison page / month ("RunState vs DIY scripts", "RunState vs UniFi Time Machine", etc.)
- 1 case study / quarter (after first paying customers)
- Monthly product changelog (transparent, dev-friendly)

### Workstream D — Content / SEO / AI Discovery

- `llms.txt` file at root (emerging standard for guiding AI crawlers — `Anthropic`, `OpenAI`, `Perplexity` adopters)
- Schema.org markup: `SoftwareApplication`, `FAQPage`, `Product`, `Organization`, `Review` (once testimonials exist)
- robots.txt explicit allow for `GPTBot`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`, etc.
- FAQ section using community verbatim queries as exact headings — research provides ~12 ready-to-use questions
- Comparison pages indexed by long-tail query intent
- Sitemap submitted to Google Search Console, Bing Webmaster Tools
- Documentation site (resolves OI-52) — Mintlify or Docusaurus
- "Built with RunState" referral badge — bottom-of-dashboard, opt-in, drives backlinks
- Open-source presence: GitHub org with sample integrations, status page repo, public roadmap

### Workstream E — Support & Success

- In-app support widget: Plain.com (premium developer UX, ~$50 USD/mo), Crisp (cheap, $25 USD/mo), or Intercom (overkill until 100+ customers)
- Status page: statuspage.io (~$30 USD/mo) or Better Stack (~$30 USD/mo bundled with monitoring) — incident transparency builds trust
- Knowledge base: 20 most-likely-asked questions written before launch, embedded in docs site
- Welcome sequence (paid customer): 4-email series + founder personal note
- NPS survey at 30/60/90 day mark, in-app (single-question, low friction)
- Public roadmap (Productboard, Canny, or even GitHub Projects) — invites feature requests, signals momentum

### Workstream F — Legal & Compliance

- Privacy policy (resolves OI-63) — needs counsel review
- Terms of Service (resolves OI-63) — needs counsel review
- DPA template for enterprise (Scale+ tier) — counsel review
- Stripe Tax / Paddle MoR setup (decision per Workstream B)
- Subprocessor list public (Azure, Neon, Stripe/Paddle, Loops, Posthog, etc.)
- GDPR + CCPA cookie compliance (cookie banner + consent management)
- Ubiquiti commercial authorisation (LIC-02 escalates from "desirable" to "should pursue actively" at global volume — bigger commercial visibility, bigger risk surface)

### Workstream G — Operations

- Customer accounts & billing back-office: invoices, refunds, chargebacks, plan changes
- On-call / incident response: even at low scale, a 24/7 user base means *something* needs to answer
- Financial reporting: MRR, ARR, churn, LTV, CAC (where measurable)
- Quarterly review cadence: pricing, conversion funnel, content performance, churn drivers

---

## Trade-offs — what we give up

**Lost:**
- Australian sovereignty as primary wedge — becomes regional differentiation
- Leader channel relationship potential — abandoned (probably small loss; Ben Klason hasn't engaged in 2 months)
- Founder-led qualitative discovery — Sunny-on-Meraki / ADITS-style intelligence stops
- Veeam-network warm intros — Templates 1, 5, 6 in Cold-Outreach-Templates.md become irrelevant
- 30% founding customer discount narrative — replaced by trial + standard pricing
- "Personal touch" close on ambivalent prospects

**Gained:**
- Market size ~30x bigger SAM
- Time leverage — product carries the load, not Zac
- Founder time freed for product work (the binding constraint)
- Compounding distribution — every blog post, AI answer, community mention is permanent inventory
- Capital efficiency — no salesperson hire needed to scale
- Removes Zac as the bottleneck for new customer onboarding
- Aligns with the audience's actual behaviour (technical buyer, online research, self-serve preference)
- Better fit with the research findings — accountability pain is universal, not AUS-specific

**Neutral but worth naming:**
- The compliance buyer (vCISO, compliance officer) still won't self-serve. They get told about tools by consultants or peer recommendation. PLG captures the technical lead; compliance buyer is a separate motion that still needs founder-led work *for that segment specifically* — but at global scale, that's a tiny fraction of the funnel, not the centre of gravity.

---

## Decision criteria

**Commit to global PLG if:**
1. Antony pilot completes successfully (agent deploys cleanly, alerts fire on real config, restore works against routing/portconf)
2. Antony's friction map shows gaps that are *fixable* — not deep product redesigns
3. OI-47 (agent deployment UX) has a clear 2-sprint fix path
4. Conor McNair input received — no fundamental objection
5. Direct outreach to Tier-1 leads in the next 4 weeks does NOT produce a paying customer (i.e., the AUS-direct motion is empirically not converting)

**Do NOT commit (stay AUS-direct) if:**
1. Antony pilot reveals deep product gaps requiring 6+ months of rework
2. A Tier-1 AUS lead (Meraki migrator, healthcare MSP, or Ben Klason intro) converts to paid
3. Ubiquiti ships a competing feature that closes the wedge (audit log + config diff + restore in their native UI)
4. A government / regulated AUS opportunity emerges that requires AUS-direct positioning
5. Conor McNair flags a structural concern (legal, financial, governance)

**Defer decision (continue incubating) if:**
1. Antony pilot reveals medium gaps (fixable in 2–3 sprints) but no urgent commercial signal either way
2. The AI-friendly content experiment in Workstream D hasn't been started yet and we have no data

---

## What this changes in existing docs (if committed)

If we pull the trigger on this pivot, the following docs need material updates:

| Doc | Change |
|---|---|
| [`Planning/GTM.md`](GTM.md) | Phase 0/1/2/3 collapse into "Global PLG from day 1." Phase 2 International Beachhead becomes irrelevant (we're global from day 1). Leader channel (Phase 3) is cancelled. Compliance moves from primary to regional. Discovery script + cold outreach templates become low-priority. |
| [`Brand/WEBSITE-COPY.md`](../Brand/WEBSITE-COPY.md) | Compliance section deprioritised (still present, regional flavouring). Hero confirmed (already updated 2026-05-18). Add "free trial" CTA alongside "request access." Pricing section unhidden — show real USD prices. New trust elements: customer logos, NPS score, status page link, change log. |
| [`Brand/BRAND-BRIEF.md`](../Brand/BRAND-BRIEF.md) | Audience map §2 shifts — MSP technical lead becomes the *buyer*, not just the champion. Economic buyer becomes secondary persona except in Enterprise tier. Voice rules unchanged. North-star quote should shift from "Melbourne MSP Head of Service Delivery" to globally-neutral framing. |
| [`Brand/SALES-ONE-PAGER.md`](../Brand/SALES-ONE-PAGER.md) | "Talk to us" CTA replaced with "Start free trial." Founder credibility (Veeam Enterprise AM) downplayed — product credibility (X customers, Y MSPs trust us) elevated. AUS-specific framing softened. |
| [`Planning/Outreach/Cold-Outreach-Templates.md`](Outreach/Cold-Outreach-Templates.md) | Templates 1, 5, 6 retired. Templates 2 (Meraki migrator) and 3 (Compliance-pressured) kept as Tier-1-only manual touches. Template 4 LinkedIn replaced with social-content templates. |
| [`Finance/COSTS.md`](../Finance/COSTS.md) | New cost lines: Loops.so (~$30 USD/mo at 1k contacts), Paddle (7–10% revenue), Plain.com (~$50 USD/mo), Plausible (~$9 USD/mo), Posthog (free → ~$50/mo at scale), status page (~$30 USD/mo), documentation hosting ($0 on Cloudflare Pages free tier). |
| [`Finance/FEASIBILITY.md`](../Finance/FEASIBILITY.md) | Revisit PROCEED decision under global TAM assumption. The $485k AUS ceiling that drove the international-beachhead-required logic is removed (we're global day 1). |
| [`Technical/SOFTWARE.md`](../Technical/SOFTWARE.md) | Add: payment integration (Stripe SDK), analytics (Posthog SDK), email triggers (Loops API), feature flags for trial/paid plan gating. |
| `Legal/` | Privacy + ToS commissioned (OI-63). LIC-02 (Ubiquiti commercial authorisation) escalated from "desirable" to "active pursuit." |
| `CLAUDE.md §Architecture` | "Region: Australia East (primary)" gets a caveat — primary remains AUS East for the *product database + blob*, but consider whether dashboard CDN should be multi-region. Probably no change short-term; Azure SWA/Container Apps already global edge. |

---

## Governance flag

This is a strategic direction change, not a tactical one. Per the Household Entrepreneurial Governance framework ([`Operations/OPS.md`](../Operations/OPS.md)):

- Not a formal gate trigger (no capital commitment >$500, no first-revenue event, no Pty Ltd dependency)
- But the kind of strategic decision Conor McNair should see *before* commitment
- **Recommended format:** present this memo to Conor as a 30-min review. Key questions: (1) any legal risk in the global tax / DPA / consumer protection space we're underestimating? (2) any structural reason the AUS-direct motion should be retained as primary? (3) is the 3–6 month investment defensible at this stage?
- Decision documented in CLAUDE.md Key Decisions Log if committed
- If committed, Sprint 8 becomes "Self-Serve Readiness — Phase 1" rather than the current "Pre-public-launch readiness" framing

---

## Open questions to resolve before commitment

1. **Trial design.** Free tier (forever-free Home) + paid tiers, or 14-day free trial → paid? Or both (free Home + 14-day Pro trial)? Most SaaS this size go free trial; freemium is a separate strategy with very different metrics.
2. **Pricing currency.** USD primary with AUD/GBP/EUR conversion vs single-currency simplicity. Stripe/Paddle handle currency presentation; the question is whether to *price differently per region* (purchasing power parity) or use a single global price.
3. **AUS sovereignty as an enterprise upsell.** Could we keep AUS-East hosting as a default but offer it as a "data residency feature" priced into the Scale/Enterprise tier? Many global SaaS do this for EU/AUS/CA sovereignty.
4. **The Antony pilot dependency.** If Antony pilot reveals the agent is harder to deploy than thought, what's the fallback for Dream Machines behind NAT in a self-serve world? Pre-built Docker image? Cloud-hosted agent (we run the agent for them)?
5. **Marketing automation tool selection.** Loops vs Customer.io vs ConvertKit — depends on volume forecast and team size (Zac is one person now; outsourced help later?).
6. **Pricing model — per controller or per site or flat.** Per controller is simplest but doesn't capture value when an MSP manages 1 controller for 50 clients via UniFi OS Server multi-site (uncommon today but Ubiquiti is pushing it).
7. **The compliance buyer motion.** Even in a PLG-first world, compliance buyers don't self-serve. How do we handle the AUS Essential Eight buyer who lands on the site but needs a 30-min call before signing? An "Enterprise" tier with a "Talk to sales" CTA captures it; we just want to be honest that this is a separate slow funnel, not the centre of gravity.

---

## Maintenance

- Update at session end with any new thinking from Zac
- If Antony pilot completes — revisit decision criteria
- If a Tier-1 AUS lead converts — note here as a counter-signal
- If we commit, this memo gets archived to `Planning/MEMOS/` and a `PLAN-self-serve-readiness.md` replaces it with the actual sprint plan

---

> *"The AUS-direct + Leader plan was a 'make the founder's network do the work' strategy; the global-PLG plan is a 'make the product do the work' strategy — and the product isn't ready yet."* — session reasoning, 2026-05-18
