# MEMO — Data Location Ground Rules

> **Input for a future Venture Groundwork improvement session.**
> Drafted 2026-05-17 during the marketing-site v1 close-out, after privacy-drift surfaced in the OneDrive ↔ VM 108 ↔ GitHub sync.

---

## Background — what surfaced this question

Today's OneDrive → VM 108 → GitHub sync revealed **~18 files that had drifted** between OneDrive and the GitHub-tracked repo. Most were obviously safe to push (strategic Finance work, brand assets, plan files). Several contained PII (`Planning/Contacts.md`, `Planning/MSP-Prospect-Tracker.xlsx`, `Planning/MSP-Conversations.md`, `Planning/Outreach/`).

Zac's stated philosophy: *"all RunState content lives on GitHub because it's machine-readable by Claude and Claude Code."*

The tension that surfaced: **not all content is appropriate for GitHub even in a private repo.** PII, prospect data, and inter-personal outreach drafts have different exposure profiles than strategic-analysis docs. A single sync policy can't serve all of them.

---

## Proposed content categories

| Category | Examples | Primary store | Rationale |
|---|---|---|---|
| **Source code** | `packages/`, `infra/`, `.github/workflows/` | GitHub (private or public per repo) | CI/CD, code review, multi-machine sync |
| **Architecture & decisions** | `CLAUDE.md`, Decisions Log, ADRs | GitHub private repo | Machine-readable by Claude; permanent venture record |
| **Strategic planning** | `Finance/MARKET.md`, `GTM.md`, `FEASIBILITY.md`, `RISK-REGISTER.md`, `UNIT-ECONOMICS.md` | GitHub private repo | Foundational venture work; needs durability and machine-readability |
| **Brand assets (creative IP)** | `Brand/IDENTITY.md`, `Brand/assets/*.svg`, mockups | GitHub private repo | Source of truth; supports build pipelines |
| **Marketing copy & docs** | `Brand/WEBSITE-COPY.md`, future `docs/` | GitHub (private now, public when stable) | Machine-readable specs |
| **Build plans & sprint items** | `Planning/PLAN-*.md`, `CLAUDE.md` Current Sprint | GitHub private repo | Sprint discipline + traceability |
| **Customer / prospect PII** | `Contacts.md`, `MSP-Prospect-Tracker.xlsx` | **NOT GitHub.** Separate secure store — TBD | PII exposure; future legal review (Privacy Act, GDPR-equivalents) |
| **Outreach drafts (semi-private)** | `Planning/Outreach/*` | **Depends on PII content** — case by case | Often contain real names + email subject + recipient |
| **Discovery / conversation notes** | `Planning/Discovery/`, `MSP-Conversations.md` | **Depends on PII** | Often have specific person quotes |
| **Reference materials (large / binary)** | IRAP PDFs, `.docx`, `.pptx` | GitHub (consider LFS if grows) | Repro-able, sometimes large |
| **Credentials & secrets** | Tokens, API keys, env vars | Vaultwarden + `.env` (gitignored) | Already handled per OI-13 protocol |
| **Personal (non-venture) vault** | Banking, personal accounts | Personal Bitwarden vault | Already separate; do not mix |

---

## Open questions for the improvement session

1. **PII threshold** — what counts as PII for exclusion?
   - Any single email address?
   - Any name?
   - Only identifying combinations (name + email + employer)?

2. **Where does prospect / sales data live?**
   - Commercial CRM (HubSpot, Salesforce, Pipedrive)? Strong PII handling but vendor lock-in and ongoing $/mo.
   - Encrypted local vault (Vaultwarden secure note)? No vendor lock-in but loses CRM features.
   - Spreadsheet on encrypted disk + manual workflow? Cheapest, least leverage.

3. **How do we make PII content Claude-readable when needed?**
   - High value: "Draft a follow-up to Ben Klason based on `Outreach/Ben-Klason-Email-2026-05-13.md`."
   - But PII on GitHub even private = exposure risk (compromised account, accidental public-flip, contractor access).
   - **Possible patterns:**
     - (a) PII files local on VM 108 only (not synced anywhere). Claude reads via Bash + SSH.
     - (b) Encrypted file in repo (gpg or age) with key in Vaultwarden. Decrypt on read.
     - (c) PII in a separate private repo with stricter access controls.

4. **Multi-venture content** — where does work-not-RunState live?
   - `Finance/FEASIBILITY-BedrockVault.md` and the two siblings sit in the RunState repo today. **BedrockVault is a separate venture exploration** (AI-agent platforms; same "DNA" as RunState but different product). Three options:
     - Keep in RunState repo, labelled clearly (current default — easiest, no overhead)
     - Move to a separate `BedrockVault` private repo (cleaner separation, more overhead)
     - Move to a shared `venture-explorations` repo (one home for all not-yet-real ventures)

5. **Public vs. private GitHub posture per repo**
   - `PotatoFarmerBoat/unifi-config-guard` (will be `runstate-one/runstate` post-rebrand) — currently private; appropriate. Consider open-sourcing the agent later.
   - `runstate-one/marketing-site` — currently private; **should be public eventually** (it's the public marketing site source).
   - Future `runstate-one/docs` — should be public once docs site goes live.

6. **Backup / disaster recovery for not-on-GitHub items**
   - OneDrive sync is the current de facto backup. Multi-device, versioned by OneDrive, accessible across his stack.
   - Is that good enough? Probably yes for PII-light strategic work; **borderline for prospect PII** (account compromise risk).
   - Possible second copy: encrypted cold backup on Synology NAS (the homelab already runs Veeam).

---

## Items currently parked (not committed in this session — pending these decisions)

Added to VM 108 `.gitignore` 2026-05-17. They exist on OneDrive (primary store) and OneDrive cloud sync; they are *not* in the GitHub repo.

- `Planning/Contacts.md`
- `Planning/MSP-Conversations.md`
- `Planning/MSP-Prospect-Tracker.xlsx` (the modification was also reverted; only the committed-as-of-pre-sync version remains in GitHub)
- `Planning/Outreach/`
- `Planning/Discovery/`
- `Planning/Collateral/`

See **OI-60** in CLAUDE.md for tracking.

---

## What to decide in the improvement session

1. **Confirm or revise** the category table above
2. **Pick a primary store** for prospect/customer PII (single biggest open question)
3. **Decide** the fate of `Planning/Outreach/`, `Discovery/`, `Collateral/` — GitHub-OK or move out?
4. **Decide** BedrockVault placement (RunState repo / own repo / shared explorations repo)
5. **Update** `.gitignore` to reflect final policy
6. **Update** `CLAUDE.md` with the ground rules in a new section so future sessions follow them automatically

---

## Related references

- `OI-13` — Azure subscription hardening (the analogue for cloud-infra access posture)
- `OI-23` — Licensing / entitlement service (who-can-access-what once the platform has customers)
- `Brand/BRAND-BRIEF.md` §4 Voice Rules — already enforce "specific by name" in product copy; the corollary in docs is the same risk for PII
- `Legal/UBIQUITI-LICENSING-BRIEF.md` — the existing precedent for "draft a brief, defer formal review to a board agenda item"
