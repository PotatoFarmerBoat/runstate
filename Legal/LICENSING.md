# Legal/LICENSING.md — Licensing & Legal Reference

> Read this before any legal, licensing, or library selection work.
> Status: Active
> Last updated: May 2026
> Not legal advice — all findings require qualified Australian technology lawyer review.

---

## Summary of Issues

| Issue | Severity | Status |
|---|---|---|
| Ubiquiti API ToS — commercial use not authorised | 🔴 Critical | Open — pre-launch blocker (LIC-02) |
| Product name trademark conflict | 🟠 High | Open — rename required (LIC-03) |
| Library selection (Go vs Python) | 🟠 High | Open — pre-build blocker (LIC-05) |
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

## Ubiquiti API Terms of Service

### The Problem

Ubiquiti's API ToS contains a licence grant that is:
- Worldwide
- Non-sublicensable
- Non-transferable
- Non-exclusive
- **Revocable**

Scope is explicitly limited to **"personal use"** to manage and monitor **"your own Products"**.

Config Guard's commercial model — MSPs paying to poll their clients' controllers — falls outside this scope. There is no published developer/partner API programme for third-party commercial SaaS (unlike Cisco Meraki, which has an explicit partner programme).

### Risk

Ubiquiti could revoke API access for commercial use at any time. If not resolved pre-launch, this is an existential risk to the business.

### Framing for Authorisation Request

When contacting Ubiquiti, frame the use case as:
> "An MSP tool where MSPs authenticate using their own UniFi API credentials against their own clients' controllers, on behalf of those clients, for network management and compliance purposes."

This is the strongest available framing — MSPs have administrative authority over the controllers they manage; it is not Config Guard accessing controllers on its own behalf.

### Contact Path

- **Preferred:** Leader Systems (exclusive Australian Elite Ubiquiti distributor) — existing planned contact under OI-07. Use the channel relationship as the entry point.
- **Direct:** legal@ui.com

### Required Actions (LIC-01, LIC-02)

1. Include Ubiquiti API ToS question in the OI-01 external lawyer engagement (LIC-01)
2. Initiate contact with Ubiquiti via Leader Systems to seek commercial API use authorisation (LIC-02)

---

## Trademark — Product Name

### The Problem

Ubiquiti's trademark guidelines prohibit using the "UniFi" name adjacent to a product name in a way that implies association or endorsement.

| Use | Status |
|---|---|
| "UniFi Config Guard" (product name) | ❌ Not acceptable |
| "Config Guard for UniFi networks" | ✅ Acceptable |
| "compatible with UniFi" | ✅ Acceptable |

**The current provisional name "UniFi Config Guard" must change before any public-facing use.**

### Resolution Path (LIC-03)

1. Choose a distinct product name with no Ubiquiti trademark elements in the name itself
2. Use "for UniFi networks" or "compatible with UniFi" as a compatibility descriptor
3. Run an Australian trade marks register search before committing to a name
4. Register domain once name is confirmed (OI-02)

---

## Library Selection Decision (LIC-05)

Not yet made. Must be decided before connector build begins.

| Option | Language | Licence | Recommendation |
|---|---|---|---|
| aiounifi | Python | MIT | Recommended if TypeScript/Python interop is acceptable or Python microservice is used |
| go-unifi | Go | MPL-2.0 | Usable with compliance discipline |
| ubiquiti-community SDK | Go | Apache-2.0 | Alternative if MPL-2.0 is undesirable |

**Note:** The current architecture (TypeScript/Node.js on Azure Functions) does not use Go or Python natively. If aiounifi is selected, it would require either a Python microservice sidecar or a re-evaluation of whether a pure TypeScript connector (using the raw UniFi REST API directly) is preferable. This decision should be made explicitly — see LIC-05.

---

## Memo Reference

A licensing memo (`unifi-config-guard-licensing-memo.docx`) was produced in May 2026 covering:
- Summary table: Issue | Severity | Notes
- Open source library analysis (aiounifi, go-unifi, alternatives)
- Ubiquiti API ToS problem, risk mitigations, required actions
- Trademark conflict resolution path
- Footer: internal use only, not legal advice

The memo is the shareable internal artefact for the wider project team. The content above is the authoritative working reference for Claude Code sessions.
