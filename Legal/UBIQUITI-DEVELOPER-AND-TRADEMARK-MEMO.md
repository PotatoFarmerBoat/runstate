# Ubiquiti Developer Program & Trademark Use — Memo

> **Author:** Zachary Simandl (research assisted by Claude Code)
> **Date:** 2026-05-16
> **Version:** 1.0
> **Status:** Internal reference. Constraints adopted.
> **Document type:** Internal research and decision record. Not legal advice.

---

## Purpose

This memo answers two adjacent questions that came up during the active branding push (Sprint 5 — marketing website v1):

1. **Is there a Ubiquiti "developer program" RunState can join, and would joining grant any commercial or branding rights?**
2. **What can the RunState marketing website actually show — wordmark "UniFi", the UniFi logotype, the Ubiquiti "U" mark, a "Works with UniFi" badge, photos of UniFi hardware — without written permission?**

It is the companion document to [UBIQUITI-LICENSING-BRIEF.md](UBIQUITI-LICENSING-BRIEF.md), which covers the deeper ToS / EULA licensing position for the polled surface. That brief is about the legal posture of the *product*. This memo is about the legal posture of the *brand*.

---

## Summary

- **There is no formal Ubiquiti developer program for ISVs.** `developer.ui.com` is a public documentation portal — anyone with a `ui.com` account can self-issue an API key. No application, no vetting, no contract, no logo licence.
- **The API key only unlocks the Site Manager API** (`/hosts`, `/sites`, `/devices`) — monitoring data, read-only, none of the seven config endpoints RunState polls. Already ruled out in [OI-40](../CLAUDE.md).
- **Ubiquiti's trademark guidelines explicitly require written authorisation** for any use of the Ubiquiti name, "U" logo, or UniFi logotype as visual assets. This is non-negotiable on the published policy.
- **The wordmark "UniFi" is permitted in compatibility-descriptor form only** — "for UniFi networks", "built for UniFi", "compatible with UniFi" — as plain text. Not as a logotype, not adjacent to a badge, not with an endorsement implication.
- **Self-serve unlock does not exist.** The only path to using Ubiquiti marks on `runstate.one` is written authorisation from Ubiquiti — same channel as [LIC-02](UBIQUITI-LICENSING-BRIEF.md) commercial authorisation. Bundle the asks.

---

## 1. Is there a Ubiquiti developer program?

### What exists

| Surface | What it is | What it grants |
|---|---|---|
| [`developer.ui.com`](https://developer.ui.com/) | Public documentation portal for the Site Manager API | Read-only API documentation. No registration, no contract |
| API Key issuance via [`unifi.ui.com`](https://unifi.ui.com/) → Settings → API Keys | Personal API key bound to a UI cloud account | Authenticated access to the Site Manager API |
| [Site Manager API v1.0.0](https://developer.ui.com/site-manager/v1.0.0/gettingstarted) | Cloud API at `api.ui.com` | Read-only: `/hosts`, `/sites`, `/devices`. Currently no write methods |

### What does not exist

- **No ISV / software-partner / integration-certification program.** Multiple searches surface only the Enterprise Partner Program (hardware-reseller channel — Leader Systems in Australia) and the Professional Integrators program (installer credentialing). Neither applies to software vendors. There is no published programmatic membership tier for SaaS products built on the UniFi platform.
- **No "Works with UniFi" badge program** comparable to "Works with Nest" or the Apple MFi program. No marketplace listing, no certification logo.
- **No partner directory listing** for ISVs that surface integrations.

### Does registering grant anything material to RunState?

No.

1. The API key only exposes the cloud Site Manager API. None of the seven config endpoints RunState polls (`firewallrule`, `networkconf`, `wlanconf`, `portconf`, `routing`, `user`, `setting`) are available through it. The agent architecture exists precisely because this API does not meet the product's needs ([OI-40](../CLAUDE.md)).
2. The portal's terms do not grant logo, branding, or marketing rights of any kind. Holding an API key does not make the holder a Ubiquiti partner, authorised distributor, or licensee of any mark.
3. There is no commercial-use authorisation gained by signing up. The licensing posture documented in [UBIQUITI-LICENSING-BRIEF.md](UBIQUITI-LICENSING-BRIEF.md) is unchanged by API-key issuance.

### Action

**None.** There is nothing to register for that materially helps RunState. Do not list `developer.ui.com` registration as a milestone, dependency, or de-risking step.

---

## 2. Trademark and logo usage — the rules

### Authoritative source

[**Trademark Guidelines (v2)**](https://dl.ui.com/compliance/Trademark_Guidelines_v2.pdf) — Ubiquiti's published policy on third-party use of their marks. Hosted directly on Ubiquiti's own download domain.

### Key prohibitions (verbatim)

> "Do not use any Ubiquiti name, trademark or logo as part of your name or logo, whether for your company, product, service, solution, technology, or program."

> "Do not use the 'Ubiquiti Networks' name or any trademark and/or logo composed of 'Ubiquiti' and/or the Ubiquiti 'U' logo unless you have a written license from Ubiquiti."

> "Do not place the Ubiquiti name or any Ubiquiti trademark or logo next to products that are not made by Ubiquiti, or use them in any other way that suggests association with a third party product or service."

> "You must obtain prior written authorization from Ubiquiti in order to use any Ubiquiti trademark and/or logo in a manner that might suggest affiliation or association with Ubiquiti, including to identify your company as an authorized distributor or reseller of Ubiquiti."

> "Ubiquiti trademarks and logos should only be used with Ubiquiti products that you have procured through our authorized distribution channels."

### What this means in practice

- **Logotype-as-visual-asset is gated by written licence.** The UniFi stylised wordmark, the Ubiquiti "U" mark, and any partner-style badge are all off-limits without authorisation.
- **The plain-text word "UniFi" is permitted as a nominative / descriptive use.** Phrases like "for UniFi networks", "built for UniFi", "compatible with UniFi" fall inside accepted compatibility-descriptor usage — this is the same posture that resolved the product-name decision in [LIC-03](LICENSING.md).
- **Affiliation implication is the test.** Anything that *suggests* RunState is endorsed by, affiliated with, or in partnership with Ubiquiti requires authorisation — even when no logo is used. Words like "official", "certified", "authorised", "partner" cannot be applied to the RunState–Ubiquiti relationship as it stands today.
- **Photography of hardware procured through authorised channels** is the narrowest grey area. The guidelines permit truthful use; risk-averse posture for v1 is to avoid product photography in favour of illustration.

---

## 3. Implications for RunState's marketing surface

Applies to: `stage.runstate.one`, `runstate.one`, sales collateral, social posts, OG images, email signatures, demo videos, conference assets.

### Allowed without written permission

| Use case | Notes |
|---|---|
| The word "UniFi" in plain text as a compatibility descriptor | "for UniFi networks", "built for UniFi", "configuration control for MSPs on UniFi" — already used throughout [`Brand/WEBSITE-COPY.md`](../Brand/WEBSITE-COPY.md) |
| Naming a UniFi controller in a feature description or screenshot caption | Nominative use. No logo or stylised mark |
| Listing the seven controller endpoints in technical documentation | Documentation of the product's behaviour. Not a trademark use |
| Side-by-side comparison content that names UniFi as the platform | Truthful descriptive use; no implication of endorsement |
| Trademark attribution footnote / disclaimer (see §3 below) | Recommended, not strictly required, but signals good-faith respect of the marks |

### Not allowed without written permission

| Use case | Why |
|---|---|
| The stylised "UniFi" logotype as a visual element | Logotype = logo = written licence required |
| The Ubiquiti "U" mark anywhere | Written licence required |
| A "Works with UniFi" badge or any partner-style emblem | No such badge exists for ISVs; using one suggests unauthorised affiliation |
| A logo-grid "integrations" or "compatible with" strip that includes the UniFi or Ubiquiti mark | Logo adjacency suggests partnership |
| Calling RunState a "Ubiquiti partner", "UniFi partner", "authorised", "certified", or "official" anything | Explicit affiliation language requires authorisation |
| OG / social-preview images featuring Ubiquiti marks | Same trademark rules apply to image assets |
| Demo video / GIF (OI-48) that frames UniFi marks as part of the RunState brand | Side-by-side framing implies partnership |
| Product photography of UDM / USW / U7 hardware as marketing imagery | Borderline — defer until LIC-02 resolved; use illustration in v1 |

### Recommended trademark footer disclaimer

Add to the footer of every public marketing surface:

> "RunState is an independent product. RunState is not affiliated with, sponsored by, or endorsed by Ubiquiti Inc. UniFi and Ubiquiti are trademarks of Ubiquiti Inc., used here for descriptive purposes only."

Drop it in [`Brand/WEBSITE-COPY.md`](../Brand/WEBSITE-COPY.md) §Footer, beneath the copyright line. Mirror it in the about page (when [OI-51](../CLAUDE.md) lands), the email-signature template, and any sales one-pager.

---

## 4. Path to changing the position

### The only route is written authorisation

Logo rights, badge rights, and partnership-implication rights all require **written authorisation from Ubiquiti**. There is no self-serve unlock and no developer-program tier that grants them. The path is identical to the [LIC-02](UBIQUITI-LICENSING-BRIEF.md) commercial-authorisation pathway.

### Bundle the asks

When the [OI-12 / Ben Klason / Leader Systems](../CLAUDE.md) conversation matures into a substantive Ubiquiti engagement, frame it as a single conversation with three asks:

1. **Commercial authorisation for controller-local REST API use** — the structural ask. Frame inside the EULA's "owned or controlled" scope, not as a request to extend it. (LIC-02 in full.)
2. **Trademark licence for limited promotional use of the UniFi wordmark or logotype** — narrow, descriptive, on marketing surfaces only. Not a co-branded product.
3. **Listing in any internal ISV directory or "Works with UniFi" program**, if such a thing exists below the public-facing partner pages.

Doing all three in one engagement avoids burning the Ubiquiti-relations channel on a single narrow ask, and gives RunState multiple shots-on-goal from one interaction. Leader is the preferred broker (see [LIC-02 in LICENSING.md](LICENSING.md)).

### Anti-pattern

Do **not** approach Ubiquiti for a logo licence in isolation, before the commercial authorisation question is on the table. A "may we use your logo" ask in isolation surfaces the affiliation question without the substantive product context, and risks an early "no" that becomes the standing answer.

---

## 5. Do / Don't for current branding work

### Do

1. Use "UniFi" as a plain-text descriptor freely.
2. Add the §3 footer disclaimer to every public surface before launch.
3. Keep `runstate.one` hero / homepage typography-led and illustration-based, per [Brand/identity.md](../Brand/identity.md) §1 principles.
4. Reference UniFi behaviour and controller endpoints in documentation truthfully.
5. Treat all marks as if the Trademark Guidelines were enforceable today — they are.

### Don't

1. Do not put the Ubiquiti "U", UniFi logotype, or any partner-style badge on `runstate.one`, `stage.runstate.one`, or in any sales / social material.
2. Do not build the "integrations / compatible with" logo strip currently deferred under [OI-53](../CLAUDE.md). Keep it deferred until LIC-02 + a logo licence are both in hand.
3. Do not use the words "partner", "official", "certified", or "authorised" in the RunState–Ubiquiti context anywhere.
4. Do not use UDM / USW / U7 product photography in marketing hero imagery for v1. Defer to illustration; revisit when LIC-02 is resolved.
5. Do not list `developer.ui.com` registration as a milestone or de-risking step. It does not de-risk anything for RunState.

---

## Appendix A — Sources

- [Trademark Guidelines v2 (PDF) — Ubiquiti](https://dl.ui.com/compliance/Trademark_Guidelines_v2.pdf) — reviewed 2026-05-16
- [UniFi Developer Portal](https://developer.ui.com/) — reviewed 2026-05-16
- [Site Manager API v1.0.0 — Getting Started](https://developer.ui.com/site-manager/v1.0.0/gettingstarted) — reviewed 2026-05-16
- [Getting Started with the Official UniFi API — Ubiquiti Help Center](https://help.ui.com/hc/en-us/articles/30076656117655-Getting-Started-with-the-Official-UniFi-API) — reviewed 2026-05-16
- [Ubiquiti Terms of Service](https://www.ui.com/legal/termsofservice/) — already reviewed in [UBIQUITI-LICENSING-BRIEF.md](UBIQUITI-LICENSING-BRIEF.md)
- [Ubiquiti EULA](https://www.ui.com/eula/) — already reviewed in [UBIQUITI-LICENSING-BRIEF.md](UBIQUITI-LICENSING-BRIEF.md)

## Appendix B — Document history

| Date | Version | Author | Change |
|---|---|---|---|
| 2026-05-16 | 1.0 | Zachary Simandl (research assisted by Claude Code) | Initial memo. Developer program ruled non-material. Trademark constraints adopted. Footer disclaimer drafted. Logo-licence ask added to LIC-02 conversation scope. |
