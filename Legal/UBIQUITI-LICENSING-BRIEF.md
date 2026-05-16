# Ubiquiti ToS + EULA — Licensing Position Brief

> **Author:** Zachary Simandl (research assisted by Claude Code)
> **Date:** 2026-05-15
> **Version:** 1.0
> **Status:** Founder position adopted. Board agenda item for first board meeting.
> **Document type:** Internal research and decision record. Not legal advice.

---

## Purpose

This brief documents RunState's review of Ubiquiti's Terms of Service and End User License Agreement, and the founder's adopted position on proceeding with the current product architecture. It is the input artefact for the first board meeting's agenda item on whether to commission paid external legal review before first paying customer.

It supersedes the original "personal use" framing of LIC-01 / LIC-02 in [LICENSING.md](LICENSING.md) and the historical narrative in [../Reference/UCG-Licensing-Background.md](../Reference/UCG-Licensing-Background.md), both of which were written before the EULA had been read.

**Companion document:** [UBIQUITI-DEVELOPER-AND-TRADEMARK-MEMO.md](UBIQUITI-DEVELOPER-AND-TRADEMARK-MEMO.md) (2026-05-16) covers the adjacent questions of Ubiquiti's developer program (no ISV tier exists) and trademark / logo use on RunState's marketing surface (wordmark OK; logotypes require written licence). The logo-licence ask should be bundled into the LIC-02 commercial-authorisation conversation per memo §4.

---

## Decision status (2026-05-15)

- **Founder position:** Residual risk accepted. Proceed with the current agent-based architecture.
- **Board agenda item:** Should paid external legal review be commissioned before first paying customer? Conor McNair to decide at the first board meeting.
- **Commercial authorisation pathway (LIC-02):** Remains open and desirable. Not gating launch. To be pursued in parallel through the Leader Systems / OI-12 conversation.

---

## 1. RunState architecture — what touches Ubiquiti

The product has two material surfaces relative to Ubiquiti:

- **Agent (Sprint 6 — current build).** A small Node.js process installed by the MSP on their own LAN. Polls the MSP's UniFi controller over the LAN using MSP-issued admin credentials. Ships raw config payloads to RunState's cloud over outbound HTTPS. Never authenticates to a UI cloud account. Never touches `ui.com`, `unifi.ui.com`, or `api.ui.com`.
- **Direct cloud poller (legacy path, deprecated for agent controllers).** Polls the same controller endpoints over the internet using the same MSP-issued credentials. Also never touches Ubiquiti cloud services.

Both paths exclusively touch the controller's **local REST API** at `/api/s/default/rest/{firewallrule, networkconf, wlanconf, portconf, routing, user, setting}` plus `/stat/device`. Neither relies on Ubiquiti's cloud services for function.

---

## 2. Document hierarchy

Ubiquiti's legal stack distinguishes between three surfaces.

| Document | Governs | Material to RunState? |
|---|---|---|
| **Terms of Service** ([ui.com/legal/termsofservice](https://www.ui.com/legal/termsofservice/)) | "The Services" — `ui.com` and subdomains, `unifi.ui.com`, Site Manager, UI accounts, web/mobile apps, cloud subscription services | Indirect. Binds the MSP for their UI cloud-account use. Does not govern the agent's communication with the local controller |
| **End User License Agreement** ([ui.com/eula](https://www.ui.com/eula/)) | "The Software" embedded on the Product — the UniFi Network Application running on the UDM | **Direct.** This is the governing document for the surface RunState polls |
| **Site Manager API documentation** ([developer.ui.com](https://developer.ui.com/site-manager/v1.0.0/gettingstarted)) | The cloud API at `api.ui.com` | Not currently. Site Manager API is read-only and exposes only `/hosts`, `/sites`, `/devices`. The 7 config endpoints RunState requires are not exposed (see OI-40) |

The bifurcation between ToS and EULA is explicit in EULA §I(a):

> "Your use of (1) websites located at www.ui.com and ui.com sub-domains and any other websites hosted by Ubiquiti or its affiliates, (2) services accessible or downloadable through the Sites, (3) software that may be downloaded to Your smartphone or tablet to access services and (4) subscription services, including services that can be accessed using the Web Apps and Mobile Apps is governed by the Terms of Service."

The agent never engages those surfaces. The EULA is therefore the operative document for the RunState polling architecture. This is the central reframe of the licensing position.

---

## 3. Main ToS — material clauses (verbatim)

These clauses do not directly govern the agent architecture, but bind the MSP for their use of their own UI account and any cloud services they access. Quoted for completeness.

### §II(a) — Licence grant
> "a worldwide, non-sublicensable, non-transferable, non-exclusive, revocable, limited license to use the Services solely for Your personal use, to use, manage and monitor Your Products"

### §II(b)(ii) — Resale prohibition
> "You shall not directly or indirectly do any of the following: sell, offer for sale, lease, license, sublicense or distribute the Services or any Content"

### §II(b)(ii) — Anti-interference
> "interfere with, disrupt or attempt to gain unauthorized access to the Services or servers or networks connected to the Services"

### §V(b) — Termination
> "UBIQUITI MAY … TERMINATE OR SUSPEND YOUR ACCESS … WITHOUT NOTICE OR … TERMINATE THESE TERMS WITH RESPECT TO YOU IF UBIQUITI DETERMINES, IN ITS SOLE AND ABSOLUTE DISCRETION, THAT YOU HAVE VIOLATED THESE TERMS"

### §VI(g) — Third Party Providers
> "If You are a Third Party Provider, You agree and acknowledge that You shall be solely responsible for any Third Party Products and Services provided by You or Your affiliates"

This clause is material: the ToS contemplates the existence of third parties providing services in the Ubiquiti ecosystem and regulates them through indemnification rather than prohibiting their existence.

### §VII–§VIII — Liability and indemnity
- Liability cap: fees paid to Ubiquiti in the prior 12 months (zero, for RunState — we pay them nothing)
- Indemnity: unlimited, in favour of Ubiquiti

### §IX — Dispute resolution
- Governing law: New York
- Mandatory arbitration (ICDR), Manhattan venue
- Class-action waiver

### Preamble — Unilateral modification
> "Ubiquiti may, in its sole and absolute discretion, change these Terms from time to time"

---

## 4. EULA — material clauses (verbatim)

The EULA is the operative document. The key reframe versus the ToS is that the EULA's licence test is **"own or control"**, not "personal use."

### §II(a) — Licence grant
> "Subject to Your compliance at all times with the terms and restrictions set forth in this EULA, Ubiquiti grants You, under its rights in and to the Software, a worldwide, non-sublicensable, non-transferable, non-exclusive, revocable, limited license to download and use the Software in object code form only, **solely in connection with the Product that You own or control**."

No "personal use" restriction. The licence test is ownership or control of the Product.

### §II(b)(ii) — Use restrictions (first bullet, scope clause)
> "use the Software on any device other than a Product that is owned or controlled by You or Your business organization"

### §II(b)(ii) — Other restrictions (selected)
> "sell, offer for sale, lease, license, sublicense or distribute the Software or any Content in any form without the prior written consent of Ubiquiti"

> "copy, reproduce, broadcast, transmit, republish, distribute, modify, prepare derivative works of, perform, publicly perform or display the Software or any Content in any way without the prior written consent of Ubiquiti"

> "reverse engineer, decompile, translate, disassemble or otherwise attempt to (i) derive the source code or the underlying ideas, algorithms, structure or organization of any Software (except that the foregoing limitation does not apply to the extent that such activities may not be prohibited under applicable law)"

> "create a substantially similar software to the Software, or any component thereof"

### §I(a) — Authorized Users
> "The term 'You,' 'Your,' 'you' or 'your' as used in this EULA, means any person or entity who accesses or uses the Software and accepts the terms of this EULA, including any individuals that You authorize to use or access the Software, including Your independent contractors or employees"

### §III — Automatic updates
> "YOU HEREBY CONSENT TO ANY SUCH AUTOMATIC UPDATES. … If You do not consent, Your remedy is to stop using the Software."

### §VI(a) — Liability cap
> "THE LIABILITY OF UBIQUITI … IS LIMITED TO ONE HUNDRED DOLLARS ($100). THIS LIMITATION IS CUMULATIVE AND WILL NOT BE INCREASED BY THE EXISTENCE OF MORE THAN ONE INCIDENT OR CLAIM."

### §VII — Indemnification
Unlimited indemnity in favour of Ubiquiti for any breach of the EULA by the licensee.

### §IX(a) — Governing law and jurisdiction
> "This EULA shall … be governed by the laws of the State of New York … Any action or proceeding relating to this EULA must be brought in a federal or state court located in New York … except that **Ubiquiti may seek injunctive relief in any court having jurisdiction** to protect its confidential information or intellectual property."

No arbitration. Disputes go to court. The injunctive-relief carve-out is the operative practical risk surface.

### Silences
The EULA does not address: REST APIs, programmatic access, polling frequency, multi-tenant SaaS, managed-service-provider use, automation, or rate limits.

---

## 5. Defensible position

The founder proceeds on the following position:

1. **The EULA's "own or control" test is satisfied.** MSP customers either own the UniFi gear they manage or have been contracted to manage and configure it on the client's behalf. Either case qualifies as "owned or controlled by You or Your business organization" under EULA §II(b)(ii).

2. **The MSP is the licensee.** RunState is a tool the MSP uses to exercise their EULA rights against their own controllers. This is structurally identical to MSPs using Ansible, Terraform, PuTTY, curl, or PowerShell against the same controllers — none of which the EULA prohibits and many of which Ubiquiti tacitly accepts through long ecosystem tolerance.

3. **The agent does not engage the ToS surface.** The agent never authenticates to a UI cloud account, never calls `ui.com`, never makes use of the Site Manager API, and does not depend on any Ubiquiti cloud service for function. The ToS's "personal use" language governs the MSP's use of Ubiquiti's cloud surfaces — it does not govern the agent's communication with the customer's own controller software.

4. **RunState does not resell Ubiquiti's Software.** RunState sells its own SaaS — config management, alerting, restore. The product communicates with the customer's already-licensed Ubiquiti Software using the customer's own credentials. Ubiquiti's Software is not redistributed by RunState in any form.

5. **Third-party providers are contemplated, not prohibited.** ToS §VI(g) explicitly anticipates the existence of Third Party Providers offering services in the Ubiquiti ecosystem and regulates them through indemnification, not exclusion.

---

## 6. Residual risks

The position above is defensible but carries residual exposure. Five risks identified:

### Risk 1 — "Content" distribution (EULA §II(b)(ii))

"Content" is undefined in the EULA. An aggressive reading could capture the configuration JSON returned by the REST API and treat RunState's blob storage of those snapshots as redistribution.

- **Materiality:** Moderate.
- **Mitigation in design:** The snapshots are stored within the customer's tenant boundary and never redistributed outside RunState's platform. They are not made public or shared with parties outside the MSP and their authorised users.
- **Residual exposure:** Interpretive.

### Risk 2 — Undocumented endpoint discovery and reverse-engineering language (EULA §II(b)(ii))

The local REST endpoints RunState polls are not formally documented by Ubiquiti. RunState discovered them through observation of legitimate browser-to-controller admin traffic, not source-code extraction. The reverse-engineering prohibition includes the phrasing "underlying ideas, algorithms, structure or organization", which is broad enough that a hostile reading could capture undocumented-API use.

The Site Manager API's deliberate narrowness — Ubiquiti chose to expose `/hosts`, `/sites`, `/devices` and not the seven config endpoints RunState requires — is a factor that strengthens, rather than weakens, a hostile reading. The position is partly mitigated by the legal-prohibition carve-out in the clause itself, but that carve-out is jurisdiction-dependent.

- **Materiality:** Moderate.
- **Mitigation in design:** None directly addresses this. Course-of-dealing — Home Assistant's `aiounifi`, `go-unifi`, `ubiquiti-community` SDKs, and similar tooling have used the same endpoints publicly for years without Ubiquiti enforcement — is the practical mitigation.
- **Residual exposure:** Interpretive.

### Risk 3 — Write operations for restore (EULA §II(b)(ii))

Restore modifies controller configuration state, not the Software itself. Authorised admin users routinely modify state — that is the purpose of the admin interface. The risk is interpretive friction at the boundary between "modify state, which the admin is licensed to do" and "modify the Software, which the EULA forbids."

- **Materiality:** Low to moderate.
- **Mitigation in design:** Every restore takes a pre-restore auto-snapshot and requires preview-then-confirm in the UI. Restore is invoked by the MSP, not autonomously by RunState. The intent and effect are admin-equivalent.
- **Residual exposure:** Interpretive.

### Risk 4 — Authorised User definition is human-centred (EULA §I(a))

The EULA's "Authorized User" definition references "individuals." An automated agent acting under stored admin credentials is not an individual. The traditional contract reading is that tools used by authorised humans to exercise licence rights are permitted — otherwise no admin automation tool would be lawful — but the EULA does not state this explicitly.

- **Materiality:** Low.
- **Mitigation in design:** The agent is installed and authorised by the MSP, runs under the MSP's organisational authority, and is configurable and revocable by the MSP. The MSP's admin individual remains the principal.
- **Residual exposure:** Interpretive.

### Risk 5 — Unilateral Ubiquiti actions (structural)

Three structural levers Ubiquiti can pull regardless of legal correctness:

- **Firmware updates that alter or remove local REST API behaviour** (EULA §III: "YOU HEREBY CONSENT TO ANY SUCH AUTOMATIC UPDATES … If You do not consent, Your remedy is to stop using the Software")
- **Injunctive relief sought in any court having jurisdiction** (EULA §IX(a) carve-out)
- **Unilateral modification of either the ToS or the EULA**

The EULA's $100 liability cap protects RunState from damages, but not from an injunction or from a firmware change that breaks the local REST surface.

- **Materiality:** Structural and unavoidable through architecture or interpretation.
- **Mitigation:** Only commercial authorisation (LIC-02) addresses these levers. A signed arrangement with Ubiquiti or written non-objection from their developer/partner channel would convert risks 1–4 from interpretive to settled, and substantially reduce the practical likelihood of risk 5.
- **Residual exposure:** Carried.

---

## 7. Founder decision and reasoning (2026-05-15)

The founder accepts the residual risks identified in §6 and proceeds with the current agent-based architecture. The reasoning:

- The EULA's "own or control" framing materially reduces the legal exposure that the original "personal use" reading suggested. The original LIC-01 / LIC-02 framing was based on a clause that does not govern the surface RunState polls
- The agent architecture isolates RunState from the ToS surface entirely. The agent never touches any Ubiquiti cloud service
- Risks 1–4 are interpretive frictions, not clear breaches. They are workable in the design partner phase. The cost of waiting for legal certainty before validating the product with paying customers is higher than the cost of carrying the risks through validation
- Risk 5 is structural — it does not become smaller by waiting. Ubiquiti has not demonstrated a public pattern of enforcement against the broad ecosystem of third-party tools using the same local REST API. Home Assistant integrations and community SDKs have operated for years without action
- Commercial authorisation via Leader Systems (LIC-02) remains the durable mitigation for risk 5 and will be pursued in parallel through the OI-12 / Ben Klason conversation. It is not gating launch
- The household-governance framework requires this risk to be presented to the board. The board decides whether to commission paid external legal review before first paying customer

---

## 8. Board agenda item

**Question for the board:** Should RunState commission paid external legal review of the Ubiquiti ToS and EULA position documented in this brief before first paying customer?

**Founder recommendation:** No — proceed without paid legal review until and unless either (a) commercial discussions with Ubiquiti (via Leader Systems or directly) make the legal posture more contested, (b) Ubiquiti modifies the ToS or EULA in a way that materially affects this position, or (c) RunState's commercial footprint crosses a threshold where the unlimited indemnity in EULA §VII becomes a material balance-sheet exposure (e.g., approaching first $100k ARR).

**Rationale for delay rather than commissioning now:** The four interpretive risks (§6 risks 1–4) become more concrete with design partner usage data, not less concrete. A lawyer reviewing in isolation today would give a hedged opinion. A lawyer reviewing after 3–5 design partners have used the product, with the actual usage patterns and any Ubiquiti reactions on record, can give a sharper opinion at the same cost.

**Opportunity cost of legal review now:** Estimated $3,000–$6,000 AUD for a substantive AU technology lawyer opinion on this scope (estimate only; pending real quote). The same capital deployed into design partner conversion (deployment UX polish per OI-47, demo polish, MSP onboarding sessions) generates direct learning about whether the legal posture is even commercially relevant. The same capital invested in a globally diversified factor-weighted index fund returns roughly $5,200–$10,400 over 10 years at 6% real.

**Board options:**

1. **Accept founder recommendation.** Proceed without paid legal review. Revisit at the first of: commercial conversation with Ubiquiti, material ToS/EULA change, or first $100k ARR
2. **Commission targeted paid review now**, scoped tightly to the five residual risks in §6 — request a written opinion, not a long-form memo
3. **Commission paid review at a later defined gate** — e.g., before Pty Ltd incorporation, before second paying customer, or before a defined revenue threshold

---

## Appendix A — Sources

- [Ubiquiti Terms of Service](https://www.ui.com/legal/termsofservice/) — reviewed 2026-05-15
- [Ubiquiti End User License Agreement](https://www.ui.com/eula/) — reviewed 2026-05-15
- [Site Manager API — Getting Started](https://developer.ui.com/site-manager/v1.0.0/gettingstarted) — reviewed 2026-05-15 (context only — not material to current architecture)

## Appendix B — Document history

| Date | Version | Author | Change |
|---|---|---|---|
| 2026-05-15 | 1.0 | Zachary Simandl (research assisted by Claude Code) | Initial brief. Founder position adopted. Board agenda item logged for first board meeting. |
