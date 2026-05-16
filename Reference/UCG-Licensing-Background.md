# UCG Licensing Background

> Source: Dedicated licensing review conversation, May 2026.
> Purpose: Background context on how the licensing issues were identified and why they matter.
> Not legal advice.

> ⚠️ **SUPERSEDED IN PART — 2026-05-15.** The Ubiquiti ToS section below was written before the EULA had been read. Its core thesis (that the ToS's "personal use" clause governs RunState's polling architecture) has been revised. The EULA at [ui.com/eula](https://www.ui.com/eula/) — not the ToS — governs the controller-local REST API, and its operative test is "own or control" not "personal use." Founder has accepted the residual risk and proceeded; board agenda item logged. The authoritative artefact is [../Legal/UBIQUITI-LICENSING-BRIEF.md](../Legal/UBIQUITI-LICENSING-BRIEF.md). The narrative below is retained as a historical record of how the issue was first identified.

---

## How This Issue Was Identified

The licensing review was initiated because the project brief (v0.3) referenced two connector library candidates — `go-unifi` and `aiounifi` — without analysing their licence obligations or the upstream API terms of service. The review identified three distinct issues that were not previously flagged as open items:

1. Ubiquiti API ToS — commercial use is out of scope of the licence grant
2. Product name "UniFi Config Guard" — violates Ubiquiti trademark guidelines
3. Library licence obligations — MPL-2.0 requires file-level compliance discipline if modified files are distributed

Only OI-01 (employment IP clause) existed in the project brief as a legal open item. The Ubiquiti API ToS and trademark issues were gaps.

---

## Why the Ubiquiti ToS Is a Serious Issue

Ubiquiti has not published a developer/partner API programme for third-party commercial SaaS. Cisco Meraki has one; Ubiquiti does not. The existing API ToS grants a revocable, non-transferable, non-sublicensable licence for personal use to manage "your own Products."

Config Guard's model — MSPs paying a SaaS subscription to poll their clients' controllers — is plainly outside that scope as written. The licence is revocable, which means Ubiquiti could shut down API access for commercial use at any point.

This does not mean the business cannot proceed. It means the risk must be actively managed:
- Seek commercial authorisation from Ubiquiti before launch
- Use Leader Systems as the channel relationship entry point (they are the exclusive AUS Elite distributor and a planned channel partner under OI-07)
- Get a qualified Australian technology lawyer to assess the ToS exposure in the same engagement as the OI-01 employment IP review

---

## Why the Trademark Issue Is Straightforward to Fix

Ubiquiti's trademark guidelines are standard. "UniFi Config Guard" as a product name implies an official Ubiquiti product or endorsement. The fix is a name change — which was already an open item (OI-02, product name and domain registration). The solution is a distinct name with "for UniFi networks" or "compatible with UniFi" used as a compatibility descriptor.

No trademark search has been done for any candidate names. This must happen before committing to a name and registering a domain.

---

## Why Library Licensing Is Low Risk (With Care)

`aiounifi` (MIT) is clean — retain the copyright notice and use it freely.

`go-unifi` (MPL-2.0) requires more care but is not a blocker. MPL-2.0 copyleft is file-level, not project-level. As long as modified library files are not distributed — and in a SaaS model, code is never distributed to customers — the disclosure obligation does not meaningfully trigger. The safe approach: wrap/extend the library in separate files rather than patching library files directly.

The more significant question is whether to use Go or Python at all, given the architecture is TypeScript/Node.js. A pure TypeScript connector hitting the UniFi REST API directly may be simpler than introducing a Python or Go dependency. This is LIC-05 — an open decision that must be made before connector build begins.

---

## Relationship to Existing Open Items

| Licensing item | Maps to |
|---|---|
| Ubiquiti API ToS lawyer review | LIC-01 (consolidate with OI-01) |
| Ubiquiti commercial authorisation | LIC-02 |
| Trademark-safe product name | LIC-03 (linked to OI-02) |
| MPL-2.0 compliance procedure | LIC-04 (conditional on LIC-05) |
| Library selection (Go/Python/TypeScript) | LIC-05 |

---

## What Happens If This Is Not Resolved

- **Pre-launch without Ubiquiti authorisation:** Risk of API access revocation after launch. MSP customers would lose the product they are paying for. Unacceptable.
- **Launching with "UniFi Config Guard" as the name:** Risk of trademark dispute with Ubiquiti. Name change post-launch is costly (rebranding, customer comms, domain changes).
- **Library choice deferred past connector build start:** Technical debt — the connector may need to be rewritten if the wrong language/library is chosen.

---

## Timing Guidance

These are pre-launch blockers, not current-sprint blockers. The MVP build can proceed while legal items are in motion. The hard gate is: **no first paying customer before LIC-01 and LIC-02 are resolved.**

LIC-05 (library selection) is a pre-build blocker for the connector package specifically — it must be resolved before `packages/connector` development begins.
