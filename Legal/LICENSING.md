# Legal/LICENSING.md — Licensing & Legal Reference

> Read this before any legal, licensing, or library selection work.
> Status: Active
> Last updated: 2026-05-15
> Not legal advice — all findings are internal research. Paid external legal review is a board-decided question.

---

## Summary of Issues

| Issue | Severity | Status |
|---|---|---|
| Ubiquiti ToS + EULA — third-party SaaS posture | 🟡 Residual risk carried | Founder-accepted 2026-05-15; board agenda item. See [UBIQUITI-LICENSING-BRIEF.md](UBIQUITI-LICENSING-BRIEF.md) |
| Ubiquiti commercial authorisation (LIC-02) | 🟠 High | Open — desirable, not gating. Pursue via Leader Systems / OI-12. Bundle with logo-licence ask per [UBIQUITI-DEVELOPER-AND-TRADEMARK-MEMO.md](UBIQUITI-DEVELOPER-AND-TRADEMARK-MEMO.md) §4 |
| Ubiquiti developer program — registration value | ✅ Ruled non-material 2026-05-16 | No ISV program exists; API key only unlocks Site Manager API (already ruled out in OI-40). See [UBIQUITI-DEVELOPER-AND-TRADEMARK-MEMO.md](UBIQUITI-DEVELOPER-AND-TRADEMARK-MEMO.md) §1 |
| Ubiquiti trademark / logo use on marketing surface | 🟡 Constrained | Wordmark "UniFi" in compatibility-descriptor form OK; logotype + "U" mark + partner badges require written licence. See [UBIQUITI-DEVELOPER-AND-TRADEMARK-MEMO.md](UBIQUITI-DEVELOPER-AND-TRADEMARK-MEMO.md) |
| Product name | ✅ Resolved | RunState chosen; LIC-03 cleared 2026-05-06 (Config Alert / Config Recover also clear) |
| Library selection | ✅ Resolved | Pure TypeScript connector, no third-party library — resolved 2026-05-04 (LIC-05) |
| aiounifi (MIT) — open source licence | ✅ Clear | No obligations beyond copyright notice retention |
| go-unifi (MPL-2.0) — open source licence | 🟡 Conditional | Usable with compliance discipline; SaaS reduces obligation |

---

## Open Source Connector Libraries

### aiounifi — RECOMMENDED

| Attribute | Detail |
|---|---|
| Maintainer | Robert Svensson (Kane610) |
| Licence | MIT |
| Latest release | v90, March 2026 |
| Language | Python |
| Notable use | Home Assistant UniFi integration — provides community regression testing |

**Licence obligations:** Retain copyright notice. Nothing else. Fully permissive.

---

### go-unifi — USABLE WITH DISCIPLINE

| Attribute | Detail |
|---|---|
| Maintainer | Paul Tyng |
| Licence | MPL-2.0 (Mozilla Public License 2.0) |
| Latest release | November 2024 |
| Language | Go |
| Coverage | Most complete Go UniFi library |

**MPL-2.0 mechanics:**
- Weak copyleft — applies at the **file level only**, not the whole project
- Obligation only triggers if **modified library files are distributed**
- SaaS deployment (code runs on server, never distributed to customers) **significantly reduces disclosure obligation**
- To use safely: keep all product code in separate files; wrap/extend the library rather than patching it

**If MPL-2.0 is undesirable, drop-in alternatives:**

| Library | Licence | Notes |
|---|---|---|
| ubiquiti-community Go SDK | Apache-2.0 | Newer community effort |
| unifi-poller/unifi | MIT | Less actively maintained |

---

## Ubiquiti ToS + EULA — Position

**Full brief:** [UBIQUITI-LICENSING-BRIEF.md](UBIQUITI-LICENSING-BRIEF.md) (2026-05-15)

The position is recorded in detail in the brief. This section is a summary for working reference.

### The reframe

The original framing of LIC-01 / LIC-02 — "Ubiquiti API ToS limits use to personal use of your own Products" — was based on the main ToS at [ui.com/legal/termsofservice](https://www.ui.com/legal/termsofservice/), which on close reading governs Ubiquiti's cloud services (`ui.com`, `unifi.ui.com`, Site Manager, UI accounts). The surface RunState actually polls — the controller's local REST API — is governed by the separate EULA at [ui.com/eula](https://www.ui.com/eula/).

The EULA's operative licence test is **"own or control"**, not "personal use." EULA §II(b)(ii):

> "use the Software on any device other than a Product that is owned or controlled by You or Your business organization"

MSPs satisfy this test. They either own the gear or are contracted to manage and configure it. RunState is a tool the MSP uses to exercise their EULA rights against controllers they own or control — structurally analogous to Ansible, Terraform, or PuTTY.

The agent architecture (Sprint 6) further isolates RunState from the ToS surface entirely — the agent never authenticates to a UI cloud account and never touches `ui.com`.

### Defensible position

1. The EULA's "own or control" test is satisfied by MSP customers
2. The MSP is the licensee; RunState is tooling the licensee uses
3. The agent does not engage the ToS-governed cloud surface
4. RunState does not resell Ubiquiti's Software — it sells its own SaaS
5. ToS §VI(g) explicitly contemplates Third Party Providers in the ecosystem

### Residual risks (carried)

Five interpretive and structural risks — detailed in §6 of the brief:

1. "Content" distribution — undefined; aggressive reading could capture stored config JSON
2. Undocumented endpoint discovery — reverse-engineering language is broad
3. Write operations for restore — modify state vs modify Software boundary
4. Authorised User definition is human-centred; agent is automated
5. Unilateral Ubiquiti levers — firmware updates, injunctive relief, ToS/EULA modification

### Founder decision (2026-05-15)

Residual risks accepted. Proceed with the current agent-based architecture. Board agenda item logged for first board meeting — Conor McNair to decide whether to commission paid external legal review before first paying customer. Founder recommendation: defer paid review until commercial discussions with Ubiquiti, material ToS/EULA change, or first $100k ARR.

### Commercial authorisation pathway (LIC-02 — still open)

- **Preferred:** Leader Systems (exclusive Australian Elite Ubiquiti distributor) — combined with the OI-12 / Ben Klason market conversation
- **Direct:** legal@ui.com

LIC-02 remains the durable mitigation for residual risk 5 (structural unilateral levers). Not gating launch.

### Framing for authorisation request

When contacting Ubiquiti, frame the use case as:
> "An MSP tool where MSPs authenticate using their own admin credentials against UniFi controllers they own or are contracted to manage, on behalf of those clients, for network configuration management, alerting, and compliance evidence."

This frames the request inside the EULA's "owned or controlled" licence scope, not as a request to extend it.

---

## Trademark — Product Name

> **✅ Resolved 2026-05-06** — product renamed to **RunState** (Config Alert + Config Recover). LIC-03 trademark search cleared all three names on the Australian Trade Marks Register. The analysis below is preserved as historical record of the rebrand decision.

### The Problem (historical)

Ubiquiti's trademark guidelines prohibit using the "UniFi" name adjacent to a product name in a way that implies association or endorsement.

| Use | Status |
|---|---|
| "UniFi Config Guard" (product name) | ❌ Not acceptable |
| "Config Guard for UniFi networks" | ✅ Acceptable |
| "compatible with UniFi" | ✅ Acceptable |

**~~The current provisional name "UniFi Config Guard" must change before any public-facing use.~~** ✅ Renamed to RunState 2026-05-06 — see Key Decisions Log in CLAUDE.md.

### Resolution Path (LIC-03)

1. Choose a distinct product name with no Ubiquiti trademark elements in the name itself
2. Use "for UniFi networks" or "compatible with UniFi" as a compatibility descriptor
3. Run an Australian trade marks register search before committing to a name
4. Register domain once name is confirmed (OI-02)

---

## Trademark — Logo and Wordmark Use on Marketing Surfaces

> **Full memo:** [UBIQUITI-DEVELOPER-AND-TRADEMARK-MEMO.md](UBIQUITI-DEVELOPER-AND-TRADEMARK-MEMO.md) (2026-05-16)

The product-name question (LIC-03) is settled. The adjacent question — what RunState can show on `runstate.one`, sales collateral, and social — is constrained:

- **Plain-text "UniFi" as compatibility descriptor** — allowed without permission ("for UniFi networks", "built for UniFi")
- **UniFi stylised logotype, Ubiquiti "U" mark, "Works with UniFi" badge, partner-style emblem** — requires written licence from Ubiquiti
- **"Partner", "official", "certified", "authorised"** language in the RunState–Ubiquiti context — requires written authorisation
- **Footer disclaimer recommended:** see memo §3 for the drafted language

The only path to logo rights is written authorisation. Bundle with LIC-02 in the Leader Systems / OI-12 conversation — do not approach Ubiquiti for a logo licence in isolation. See memo §4.

---

## Library Selection Decision (LIC-05) — RESOLVED 2026-05-04

**Decision: Pure TypeScript connector, raw HTTP. No third-party connector library.**

Rationale: Architecture is TypeScript throughout (fixed decision). aiounifi (Python) and go-unifi/ubiquiti-community SDK (Go) both require a language sidecar, adding a second deployment artefact and violating Simplicity First. The UniFi API is a simple authenticated REST API — cookie auth is already proven in TypeScript. Writing the connector directly eliminates all connector-layer licence complexity.

No MPL-2.0 or Apache-2.0 obligations apply. LIC-04 closed as not applicable.

---

## Memo Reference

A licensing memo (`unifi-config-guard-licensing-memo.docx`) was produced in May 2026 covering:
- Summary table: Issue | Severity | Notes
- Open source library analysis (aiounifi, go-unifi, alternatives)
- Ubiquiti API ToS problem, risk mitigations, required actions
- Trademark conflict resolution path
- Footer: internal use only, not legal advice

The memo is the shareable internal artefact for the wider project team. The content above is the authoritative working reference for Claude Code sessions.
