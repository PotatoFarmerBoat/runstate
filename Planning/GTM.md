# P2 — GTM & Sales

> Status: Wireframe — populate as design partner conversations happen
> Last updated: May 2026
> Source for market sizing: Financial-Assumptions-Register-v1.0 (Reference/). Confidence ratings per that document.

## Market Sizing — Australian and Global

### Summary

| Market scenario | Addressable MSPs | SAM (AUD ARR) | Confidence | Key caveat |
|---|---|---|---|---|
| UniFi — Australia | ~300–500 MSPs | ~$536k | ESTIMATED | MSP count is weakest assumption — needs Leader validation |
| UniFi — Global | 5k–15k MSPs | $15–30M | ESTIMATED | 100k–300k business deployments globally |
| ~~Meraki — Australia (Phase 3)~~ | ~~500–1,500 MSPs~~ | ~~$2.2–7.2M~~ | **CANCELLED** | **2026-05-13: Meraki declining (→ Cisco Catalyst). Config managed natively by Cisco — no MSP tooling gap. Source: Sunny Arora, ex-Country Manager Meraki India.** |
| ~~Meraki — Global (Phase 3)~~ | ~~40k–80k MSPs~~ | ~~$18–57M~~ | **CANCELLED** | **Same rationale as above. Removed from TAM model.** |
| ~~Combined platform (Phase 4)~~ | ~~65k MSPs total~~ | ~~$80–200M+~~ | **CANCELLED** | **Dependent on Meraki Phase 3 which is cancelled. Multi-vendor expansion, if pursued, requires a different platform.** |

### The Critical Unvalidated Assumption

The Australian UniFi MSP count drives the entire Phase 1 revenue model. "Several hundred active UniFi MSPs" is an inference from the Leader channel structure — not a confirmed figure. It determines whether AUS SAM is $500k or $5M+.

**Validation approaches (priority order):**
1. **Ben Klason, Director of Enterprise, Leader** — holds the registered partner count. One call closes this gap. Also step 3 in GTM sequence. (OI-12)
2. UWC expo attendance as proxy — Perth ~1,000 attendees, ~30–40% estimated MSP = 300–400
3. LinkedIn: 'UniFi' + 'managed services' + 'Australia' — 20 minutes, floor figure only
4. First 5 design partner conversations — each will name other MSPs they know
5. Enlyft Australia filter, company type 'managed services'

### Macro Market Signal — Ubiquiti

| Metric | Value | Confidence |
|---|---|---|
| Ubiquiti FY2025 total revenue | $2.574B | CONFIRMED |
| Ubiquiti TTM revenue (Dec 2025) | $2.972B (38% YoY growth) | CONFIRMED |
| Ubiquiti market cap (Apr 2026) | $56.02B | CONFIRMED |
| Global NCCM market size (2024) | $2.73B → $6.02B by 2033 (9.1% CAGR) | CONFIRMED |
| NCCM incumbent gap | All incumbents (SolarWinds, ManageEngine, Auvik) are SSH/CLI-based — none read UniFi or Meraki controller API layer | CONFIRMED |

---

## Pricing Model

| Tier | Controllers | AUD/month | Annual (2mo free) | Gross margin |
|---|---|---|---|---|
| **Home (Free)** | **1** | **$0** | **—** | **~98% (marginal COGS ~$0.38/mo — blob only)** |
| Starter | 1–5 | $49 | $490 | ~80% |
| Growth | 6–20 | $149 | $1,490 | ~83% |
| Pro | 21–50 | $349 | $3,490 | ~85% |
| Scale | 51–100 | $599 | $5,990 | ~87% |
| Enterprise | 100+ | Custom | Custom | ~90%+ |

Overage: $0.50/controller/month above tier ceiling.

**Home tier restrictions:** personal/home use only (not for client or commercial infrastructure), invite-only access, 1 controller, 60-min polling, 7-day retention, Slack alerts only (critical severity), no compliance evidence packs. See PLG section below.

Pricing to validate with design partners:
- [ ] Is $49 Starter right for 1–5 controller MSPs?
- [ ] Per-controller vs per-site preference?
- [ ] Annual prepay attractiveness at 2-month discount?
- [ ] Is Growth → Pro jump too steep?

---

## Product-Led Growth Strategy — Home Lab Tier

> **Core philosophy:** Build a tool end users genuinely love. Start at the bottom end of the market and move upward. The home lab user today is the MSP buyer or internal champion tomorrow. This is how Grafana, Atlassian, and Figma grew — not by selling down from enterprise, but by earning trust from the ground up.

### Why Home Labs Are the Right Entry Point

The UniFi community skews heavily toward technically sophisticated home users who are also IT professionals — sysadmins, MSP engineers, network architects. These are the exact people who evaluate tooling at work. A home lab user who installs RunState, gets their first change alert at 11pm when they didn't touch anything, and successfully restores a config with two clicks — that person becomes a credible internal advocate the moment they walk into their MSP on Monday morning.

The home lab tier is not charity. It is the cheapest distribution channel available:
- **No sales motion required** — the product sells itself on first use
- **No marketing spend** — the UniFi community does the word of mouth
- **No support overhead** — home users are self-sufficient by nature
- **Cost per free user is ~$0.38/month in blob storage** — essentially rounding error

### Free Home Lab Tier — Specification

| Parameter | Home (Free) | Starter (Paid) |
|---|---|---|
| Controllers | 1 | 1–5 |
| Access | Invite-only (waitlist) | Open |
| Use | Personal/home only (EULA) | Commercial |
| Polling frequency | Every 60 minutes | Every 15 minutes |
| Retention | 7 days | 90 days |
| Alert channels | Slack only | Slack + email |
| Alert severity | Critical only | Critical + warning |
| Restore | Yes — endpoint restore | Yes — endpoint + object |
| Compliance evidence packs | No | Yes |
| Dashboard | Full (change history, diffs) | Full |

**Keep restore in the free tier.** It is the most memorable experience in the product. A home user who restores a misconfigured SSID in 30 seconds will talk about it. Do not cripple the feature that creates the "holy shit" moment.

**The natural upgrade triggers:**
- "You have 2 days of retention remaining. Upgrade to Starter to keep 90 days of history."
- "Add a second controller to monitor your friend's / client's network. Upgrade to Starter."
- "Connect email alerts — upgrade to Starter."
- "Your polling frequency is 60 minutes. Upgrade for 15-minute detection." (This one is concrete: "A firewall rule was added to your network. We detected it 53 minutes later. On Starter, you'd know in under 15 minutes.")

### Invite Mechanic — Gmail Stealth Launch Style

- **No public signup.** Waitlist form only. Email collected, invite codes dripped out manually.
- **Each invite generates one spare invite.** The invited user can invite one person. Creates controlled word-of-mouth without a public flood.
- **Waitlist positioning:** "RunState Home — free for personal UniFi setups. Limited access while we keep the service fast." No engineering justification needed — scarcity is honest and creates demand.
- **Launch sequence:**
  1. Post to r/homelab, r/Ubiquiti, r/selfhosted: genuine "I built a thing" post, no marketing language. Show a real screenshot of a config change alert. Include a waitlist link.
  2. Drip 20–30 invites per week. Read their feedback. Fix problems before scaling.
  3. Let the community posts accumulate. r/homelab posts with good screenshots get thousands of upvotes — one good post is worth months of SEO.
- **EULA enforcement:** Self-reported on signup. Flag accounts that connect more than 1 controller or show controller hostnames that look like client sites (e.g. "ClientName-Site" patterns). Enforce on honour during home lab phase; add automated checks pre-commercial launch.

### The PLG Growth Loop

```
Home user installs RunState
        ↓
Gets first change alert on personal UDM
        ↓
Restores a config without panic
        ↓
Tells r/homelab / r/Ubiquiti / a colleague
        ↓
That colleague is an MSP engineer
        ↓
MSP engineer wants it at work → design partner or paid signup
        ↓
MSP buys Starter/Growth/Pro
        ↓
Home user becomes internal champion, validates pricing, shortens sales cycle
```

The same loop generates SEO: community posts link to runstate.one. UniFi forums reference it. The product appears in search results for "UniFi config backup" and "UniFi change alert" organically.

### Community & Reputation Building

> The goal is to be known as **the** tool the UniFi community trusts — not the tool that showed up in their ads. Trust is built before RunState is ever mentioned. Be genuinely useful first.

**Channels (in priority order):**

1. **r/Ubiquiti** — largest English-language UniFi community (~500k members). Answer firewall questions, VLAN questions, config recovery questions. Never pitch RunState unless directly relevant ("I built a tool for this"). Link to it only in your profile or when directly asked.

2. **r/homelab** — ~2.5M members. Skews toward infrastructure professionals. A good "I built this for my home lab" post with a real screenshot can hit the front page. Timing matters — Friday afternoon US time.

3. **r/msp** — ~70k members, high signal. MSP owners and senior engineers. More commercial conversations acceptable here. "Built a config change alert tool for UniFi MSPs — looking for design partners" is appropriate after the product is solid.

4. **r/selfhosted** — ~600k members. Technically sophisticated. Will stress-test the product and file detailed bug reports. Good early user base.

5. **UniFi Community forums** (community.ui.com) — Ubiquiti's own platform. High risk, high reward. A tool that fills a gap they won't build themselves is usually well received. Tread carefully re: API ToS (LIC-02) — do not draw Ubiquiti's legal attention before OI-36/LIC-02 are resolved.

6. **YouTube** — one well-produced "I built a config audit tool for UniFi" video with a real demo can drive sustained traffic. Not a priority until product is polished enough that the UX speaks for itself. Target: Month 6+.

7. **GitHub presence** — even if RunState is not open source, a public GitHub org with a professional README signals legitimacy to technical buyers. MSP engineers check GitHub before signing up for anything.

**What not to do:**
- Do not post "check out my product" without context. Communities ban this.
- Do not engage in comparison threads unless you have something genuinely useful to add.
- Do not launch on Product Hunt until the product is polished and you have 10+ happy users ready to upvote on day one.

**Reputation metric to track:** Unsolicited mentions. When someone posts "has anyone tried RunState?" in a community you didn't seed — that is the signal that organic reputation is working.

---

## GTM Phases

### Phase 0 — Home Lab Stealth (Concurrent with design partners)

Goal: 50–100 home lab users on the free tier, actively using the product. Waitlist of 200+.
Channel: r/homelab, r/Ubiquiti, r/selfhosted — genuine "I built this" posts.
Timing: After invite-code gate (OI-25) is built and the product is stable enough that a non-technical home user can onboard in under 10 minutes without help.
Success signal: Unsolicited community posts about RunState that Zac didn't write.

### Phase 1 — Design Partners (Now → Month 6)

Goal: 5–10 MSPs using the product free. At least 1 willing to pay at Phase 2 launch.
Channel: Zac's Veeam network (2-degrees).

Outreach: Direct personal 1:1. Frame: "I'm building something for MSPs managing UniFi. Can I get your feedback?"
Lead with pain: "Have you ever had a client call you because someone changed a firewall rule and took the network down?"
Do NOT lead with price or compliance yet.

Design partner criteria:
- MSP managing 5+ UniFi controllers for clients
- At least one client in healthcare, education, or government
- Willing to connect to a real (or test) controller
- Willing to give honest feedback

Target: 5 conversations booked within 30 days of MVP being demoable.

### Phase 2 — Community + Consultant Channel (Month 6–18)

- r/Ubiquiti, r/homelab, r/msp, r/selfhosted — answer questions, be genuinely useful before mentioning RunState
- Home lab stealth launch enters public phase: open waitlist post, invite drip accelerated
- Cyber consultants: CyberCX, Tesserent, Cliffside, Sekuro — get on their Essential Eight tooling recommendation list
- SEO targets: "UniFi config backup", "UniFi change management MSP", "Essential Eight network backup"
- YouTube demo video (only when UX is polished enough that the product sells itself on screen)

#### Phase 2 — International Beachhead (Month 12–18, concurrent)

> **This lane is required for the $500k ARR Phase 3 gate.** The AUS SAM
> ceiling is ~$485k ARR at full penetration — international expansion is
> not a stretch goal, it is a structural necessity. Added 2026-05-11
> following Finance/FEASIBILITY.md PROCEED decision.

**Target markets (priority order):**
1. **New Zealand** — same language, same Essential Eight compliance framework
   (NCSC NZ aligns closely with ACSC ASD), same UniFi MSP dynamics, no
   additional localisation required. Lowest-friction international market.
2. **United Kingdom** — large MSP market, Cyber Essentials compliance angle
   (analog to Essential Eight), strong UniFi adoption in SMB. Language match.
3. **Canada** — similar compliance landscape (CCCS), large MSP market, time
   zone advantage for US-adjacent future expansion.

**Gate:** Validate AUS product-market fit with first 5 paying AUS customers
before investing GTM time in international markets. Do not begin international
outreach before this gate — the product story must be proven locally first.

**GTM motion (international):** Same as AUS Phase 1. Zac's professional
network (Veeam Presidents Club contacts are global). r/msp is international
and already in the community plan. No localisation required for Phase 1
international markets — product, dashboard, and billing are already
English-only.

**Success signal:** First paying non-AUS customer by Month 18.

### Phase 3 — Leader Channel (Post 10 paying customers)

Leader = exclusive Elite Ubiquiti distributor in Australia. Launched formal UniFi MSP channel July 2025.
Do NOT approach until 10+ paying customers. Offer revenue share on referrals.

## Sales Motion

1. Discovery call (~30 min): How many controllers? Regulated clients? Any config incidents?
2. Demo (~20 min): Live change detection, diff, alert
3. Design partner offer: Free access for 6 weeks in exchange for weekly feedback
4. Convert to paid: 30% founding customer discount at Phase 2 launch

## Customer Pain Narrative

> Use this section to inform all commercial conversations: design partner outreach, channel pitches, pricing justification, and marketing copy. These are working hypotheses — validate or contradict with design partner conversations and update accordingly.
> Last updated: 2026-05-09
> See `Planning/MSP-Conversations.md` for raw elicitation results behind these hypotheses.

### Pain 1 — No Visibility Into Config Changes

When a config change happens on a UniFi controller, nothing fires. No alert, no notification, no log that surfaces to the MSP. A firewall rule gets added or deleted — silence. A VLAN gets misconfigured, an SSID disappears, a port profile changes — silence.

The MSP finds out one of three ways: a client calls complaining, they notice it during a site visit, or something breaks badly enough to generate a ticket. By that point the change has been live for hours or days. Root cause investigation starts from zero.

In a multi-client MSP environment, no one is watching the controllers between incidents. They are set-and-forget until something goes wrong. The MSP is structurally reactive.

**The business cost:** Every incident that could have been a 5-minute config rollback becomes a 2-hour investigation. The senior engineer gets pulled from billable work. The client loses confidence.

> **Field calibration (2026-05-09 — ADITS):** L2 technician reported ~10 UniFi incidents/year. Initial read: low frequency = low pain. Reframe: low frequency means nobody is practiced. Every investigation starts cold with no muscle memory, no history to compare against, and no way to know if a config change is even the cause. The tool's value at lower-frequency MSPs is faster resolution of the rare incident — not reducing incident volume. *See MSP-Conversations.md #001.*

---

### Pain 2 — No Recovery Path

When something does go wrong, there is no native version history in UniFi. A config backup exists — if it was taken — but it is a full site restore. All or nothing.

If a junior tech fat-fingered one firewall rule three days ago and a client just noticed, the options are: manually hunt through the current config to find the change, or restore the entire site config and hope nothing else changed in the interim.

Most small MSPs do not have a disciplined backup cadence for UniFi configs. It is not like VM backups where a tool enforces the schedule — it is manual, so it either does not happen or the backup is stale when needed.

No audit trail means no accountability. If a client asks "who changed this and when?" there is no answer.

---

### Pain 3 — Operational Bottleneck at Scale (the Growth Ceiling)

This is the deepest pain for the MSP as a business, not just as a technical team.

Small MSPs run lean — one or two senior engineers who know every client environment. When something breaks, that person gets the call because they are the only one who knows what "normal" looks like. There is no documentation, no change history, no baseline to compare against. The knowledge lives in someone's head.

This creates a hard ceiling on how the business can grow:

**Key person dependency.** The engineer who built the client network is the only one who can safely touch it. You cannot hand a junior tech a ticket and say "investigate the firewall config on Client X" — there is no history to review, no safety net if they make it worse. The senior engineer stays trapped in operational work.

**Onboarding new staff is slow and risky.** A new technician has no way to get up to speed on what a client's config should look like or what changed recently. Every site is tribal knowledge. Training takes longer, mistakes are more likely, and the cost of a config error on a live client site is real — UniFi has no undo button.

> **Field calibration (2026-05-09 — ADITS):** At a structured multi-team MSP, config ownership sits with a dedicated projects team (provisioning), not the helpdesk (troubleshooting). The operational bottleneck manifests as a cold-start penalty: the troubleshooting team sees symptoms but has no visibility into what the projects team last changed. The two teams operate without a shared config history. *See MSP-Conversations.md #001.*

**Adding clients increases risk, not just revenue.** Every new UniFi site added to the portfolio is another environment the senior engineer has to carry in their head. Growth stops feeling like opportunity and starts feeling like exposure. Rational MSPs either stop taking on UniFi clients or start cutting corners on the ones they have.

**Manual processes accumulate, not compound.** A manual backup process for one client is fine. For 20 clients it is a chore. For 50 clients it either does not happen or it consumes meaningful time every week. The MSP does not get more efficient as they grow — they just do more of the same manual work with no leverage.

**The channel implication:** Ubiquiti's natural market is exactly this segment — smaller MSPs, SMB deployments, price-sensitive clients. But the tooling gap caps Ubiquiti's own addressable market. MSPs hit the operational wall and stop growing their UniFi practice. The ones who scale migrate clients to Meraki — not because the hardware is better, but because the management platform reduces key person risk. A tool that removes the operational ceiling lets the same MSP manage 2–3x the UniFi sites with the same team. That is a channel multiplier for Ubiquiti hardware, not just a product feature.

---

### Pain 4 — Compliance and Client Accountability

Regulated clients — healthcare, education, government — require evidence of change control on network infrastructure. Essential Eight, ACSC hardening guides, APRA CPS 234, and ISO 27001 all demand config audit trails. Without one, an MSP cannot put UniFi in front of a compliance-conscious client and credibly say "we have config governance." The deal goes to Cisco or Meraki instead, or the MSP avoids pitching Ubiquiti altogether.

Even outside regulated sectors, enterprise procurement increasingly requires evidence packs: quarterly change logs, audit trails for internal reviews, incident reports with a clear timeline. No MSP can produce that from UniFi today without building it themselves.

**Confidence rating:** WORKING — this is the compliance story. Validate with design partners whether their clients are UDM-as-firewall (strongest compliance angle) or mixed-stack (secondary angle). See ASSUMPTION-MKT-04.

---

## Market Positioning — RunState in the Wider Network Management Toolchain

> These are documented assumptions derived from market research (May 2026). Each carries a confidence rating. Update as design partner conversations validate or contradict them.

### The Structural Gap Assumption

**ASSUMPTION-MKT-01 (CONFIRMED)**
The enterprise network management toolchain — RANCID, Oxidized, NAPALM, Batfish, SolarWinds NCM, ManageEngine NCM, Tufin, AlgoSec — was built for devices with a CLI, NETCONF/YANG support, and SNMP. Cisco and Juniper are first-class citizens. UniFi uses a proprietary controller REST API with no CLI, no NETCONF, no published schema, and no SNMP parity. This is not a feature gap incumbents will eventually close — it is a structural mismatch. Purpose-built tooling is the only viable path.

**Implication for build:** RunState is not competing with SolarWinds NCM or ManageEngine. It is filling a category that does not exist for UniFi. The connector architecture (packages/connector) must remain native to the UniFi controller API — do not attempt CLI/SSH scraping as a shortcut.

---

### Tool Category Assumptions

**ASSUMPTION-MKT-02 — Config backup, version control, and diff (CONFIRMED)**
RANCID and Oxidized do not meaningfully support UniFi. Oxidized has a community-contributed SSH scraper for UniFi switches — fragile, incomplete, not controller-aware. SolarWinds NCM and ManageEngine NCM have partial CLI templates for UniFi switches but have no understanding of the controller API layer (VLANs, firewall rules, SSIDs, port profiles). No incumbent reads UniFi config as structured, restorable state.

**Implication:** Config Alert (change detection + diff) and Config Recover (versioned snapshots + restore) address a genuinely unserved need. BackupMeraki's commercial existence confirms the same structural gap applies to Meraki — and that MSPs will pay for purpose-built tooling when the generic tools fail them.

---

**ASSUMPTION-MKT-03 — Pre-change validation (CONFIRMED — not relevant to RunState's market)**
Batfish-style pre-change validation solves a complexity problem: simulating the blast radius of a change on a large, multi-vendor network before deploying it. This requires topological complexity — BGP policy, multi-path routing, complex ACL chains — that does not exist at SMB scale. A 20-person office with one UDM, three switches, and five VLANs does not need mathematical pre-change modelling. MSPs managing 50 sites are managing 50 simple networks, not one complex one.

**Implication:** Pre-change validation is not a build priority at any phase. Do not position RunState against Batfish or frame the product as a pre-change tool. The MSP pain is post-change: *something changed, I didn't know, it caused a problem*. Config Alert addresses that directly.

Exception to watch: ISPs and WISPs using Ubiquiti EdgeRouter hardware operate networks with real routing complexity (BGP, OSPF). This is a different buyer persona — not Phase 1 scope, but a potential expansion market.

---

**ASSUMPTION-MKT-04 — NSPM / compliance audit tools (WORKING — validate with design partners)**
Enterprise NSPM platforms (Tufin, AlgoSec, Skybox, FireMon) support Cisco, Juniper, Palo Alto, Fortinet, and Check Point. They do not support UniFi. However, most MSP-managed SMB clients use a dedicated third-party firewall (SonicWall, Fortinet, Palo Alto) alongside UniFi switching and wireless — meaning the primary compliance-critical firewall layer may already be covered by other tools.

The compliance angle for RunState is strongest in two specific scenarios:
1. Sites where the UDM/UDM Pro IS the firewall (common at SMB — dental practices, small offices, sub-50-staff clients). In these cases, UniFi firewall rule and VLAN config IS the perimeter, and change detection on it carries direct Essential Eight network segmentation weight.
2. The network infrastructure layer that NSPM tools never cover even when they handle the firewall — VLAN drift, rogue SSID creation, port profile changes that bypass segmentation. No NSPM tool watches this layer regardless of what firewall the client runs.

**Implication:** Lead with the operational pain story (change detection, rollback, audit trail for client reporting) ahead of the compliance story. The compliance angle is a value amplifier for MSPs with regulated clients, not the primary hook. Validate firewall topology with design partners — if most SMB clients are UDM-as-firewall, lean harder on compliance. If most are mixed-stack, keep compliance as secondary.

---

**ASSUMPTION-MKT-05 — Network automation abstraction (CONFIRMED — market context only)**
NAPALM (Python network automation library) has no core support for UniFi. The only UniFi driver is an unmaintained community project. Ansible has no certified collection for UniFi network devices. This means MSPs managing UniFi at scale have no automation toolchain at all — no golden config push, no drift detection, no state validation via standard tools.

**Implication:** RunState is not an automation platform and Phase 1/2 do not build one. However, this gap validates the severity of the market's tooling deficit and creates a longer-term opportunity: as RunState owns the structured config state and change history, it becomes the natural anchor point for future automation features (golden config enforcement, drift remediation). Store structured data now; automation logic can be built later without schema changes.

---

### Competitive Positioning

vs DIY scripts: "Scripts don't wake you up at 2am when a firewall rule changes. We do."
vs SolarWinds NCM: "$1,700/month and reads switch CLI — doesn't understand UniFi's controller layer."
vs BackupMeraki (Meraki conversations): "Backup + diff + change alerts + compliance packs. Same price."

## Config Recover — Design Partner Qualification: Restore Capability Scope

> This section exists so Zac is never blindsided in a design partner conversation about Config Recover restore scope.
> Read before any outreach mentioning restore/rollback.
> Last updated: 2026-05-09 — restore flow (preview → apply) verified end-to-end on live UDM (2026-05-09)

### What Is Confirmed Working (Empirically Tested)

The following UniFi endpoints have been empirically tested against a live UDM controller — PUT (update), POST (create), and DELETE confirmed:

| Endpoint | What It Covers | Restore Status |
|---|---|---|
| `/rest/firewallrule` | Firewall rules (LAN In, LAN Local, WAN In, etc.) | **Confirmed** — PUT/POST/DELETE verified. Full restore flow (preview → apply) end-to-end verified 2026-05-09: test rule added, preview identified it in `toDelete`, apply deleted it, auto-snapshot captured, UDM confirmed clean. |
| `/rest/firewallgroup` | Address groups and port groups used in rules | **Confirmed** — PUT/POST/DELETE all verified |
| `/rest/networkconf` | VLANs, subnets, DHCP ranges, network segments | **Confirmed** — PUT/POST/DELETE all verified |
| `/rest/wlanconf` | SSIDs, wireless security, VLAN assignment | **Confirmed** — PUT/POST/DELETE all verified |
| `/rest/setting` | System settings (NTP, management, connectivity) | **Confirmed** — PUT only (key-based URL); settings cannot be deleted via API |
| `/stat/device` | Switch/AP device state | **Read-only** — not restorable (computed live state) |

### What Is Unconfirmed (Code Written, Not Live-Tested)

| Endpoint | What It Covers | Restore Status |
|---|---|---|
| `/rest/routing` | Static routes | **Unconfirmed write** — preview flow confirmed working (auth + fetch + diff); `noChanges: true` on lab UDM because it has no static routes. Write path not testable without a controller with configured routes. |
| `/rest/portconf` | Switch port profiles | **Unconfirmed write** — preview flow confirmed working (auth + fetch + diff); `noChanges: true` on lab UDM because it has no custom port profiles. Write path not testable without a controller with configured port profiles. |

**Why these are unconfirmed:** The lab UDM has no custom static routes or port profiles. The read path (preview) is fully confirmed — the engine authenticates, fetches, and diffs these endpoints correctly. The write path code is identical to other confirmed endpoints. The gap is live test coverage on a representative controller, not a known technical blocker.

### How to Handle This in Design Partner Conversations

**If a prospect asks whether Config Recover can restore static routes or switch port profiles:**

> "We support restore for those endpoints, and the code is written. We haven't had the chance to validate it against a customer controller with those objects configured yet — that's one of the things we'd want to do together in the design partner phase. If you have static routes or custom port profiles in your environment, it would be really useful to test restore end-to-end with you."

**What to avoid:**
- Don't claim full restore capability without qualifying it
- Don't decline to mention restore at all — that undersells the product
- Don't promise a specific SLA for confirming these endpoints — say "design partner phase"

**If a prospect's environment only uses firewall rules, VLANs, and SSIDs:** Present full restore as confirmed. Most SMB MSP sites will fall into this category.

**Escalation path:** Once a design partner confirms routing/portconf restore works (or surfaces a failure), update this section and the restore package documentation accordingly. If there is a failure, diagnose via the error returned in `RestoreResult.errors` — the `untestedEndpoint: true` flag in the preview will already be visible to the operator.

### The Pre-Restore Safety Net

Every restore operation automatically captures a "pre-restore snapshot" of the current live state before making any changes. This is the undo point. If a restore of an unconfirmed endpoint produces unexpected results, the operator can restore to the pre-restore snapshot (which was captured from a confirmed read operation) to return to the state immediately before the restore was attempted.

---

## Target Customer Profiles

Primary — Compliance-Pressured MSP:
- 2–10 staff, $500k–$3M revenue, 10–50 UniFi client sites
- At least one healthcare/education/gov client
- Has received Essential Eight assessment
- Pain: "I need to prove configs are protected and auditable" (see Pain 4)

Secondary — Incident-Scarred MSP:
- Had a config change cause outage or security event — a client called them before they knew
- Pain: "I need to know the moment something changes, not when a client tells me" (see Pain 1)

Tertiary — Scale-Building MSP:
- 1–3 senior engineers carrying the knowledge of 10–30+ client UniFi environments in their heads
- Adding new clients but feeling the operational weight compound, not amortise
- Recognises that growing the team does not solve the problem — the problem is the absence of tooling
- Pain: "My best engineer is trapped doing work a junior could do if we had the right systems" (see Pain 3)
- This is the channel growth story for Leader — removing the operational ceiling extends how many UniFi sites a lean MSP team can competently manage

## Metrics

| Metric | Target | Current |
|---|---|---|
| Design partners onboarded | 10 | 0 |
| Controllers connected | 50 | 0 |
| Paying customers (Phase 2) | 10 | 0 |
| MRR | $5,000 | $0 |
| NPS (design partners) | >50 | N/A |
| Churn rate | <5%/mo | N/A |

## Brand Identity

> Status: Not started — address via OI-35, OI-36, OI-37.
> Sequence: brand feelings → differentiators → colour theory/symbology research → logo design/commission → trade mark registration.

### Brand Feelings (to establish)

What should an MSP feel when they encounter RunState? Draft prompts — validate before brief:
- **Calm under pressure** — the product exists so the MSP never gets surprised
- **Precision** — diffs are exact, restore is exact, evidence packs are exact
- **Professional trust** — a peer tool built by someone who understands MSP work, not a Silicon Valley product

### Differentiators to Encode in Visual Identity

- MSP-native (not adapted from enterprise tooling)
- Compliance-ready without being regulatory-heavy in tone
- Dark-first UI aesthetic (UniFi-aligned — see [feedback-unifi-ux.md])
- Restore confidence — the undo button that didn't exist

### Open Actions

- [ ] OI-35: Establish brand feelings → research colour theory/symbology → logo brief
- [ ] OI-36: Confirm AI-generated content IP position before using any AI tool for commercial assets
- [ ] OI-37: Register RunState, Config Alert, Config Recover with IP Australia (class 42)

---

## PLACEHOLDER — Populate After Design Partner Conversations

- [ ] Common objections and responses
- [ ] Pricing sensitivity findings
- [ ] Feature requests not in Phase 1
- [ ] Industries with strongest interest
- [ ] Decision-maker title