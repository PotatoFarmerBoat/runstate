# CHANGELOG — UniFi Config Guard

> Claude Code updates this file at the end of every session.
> Format: newest entries at the top.
> This is the project memory — if you want to know what happened and why, read this.

---

## [2026-05-03] — Household governance framework integrated

### Documentation changes only — no code written this session

#### CLAUDE.md
- Added **Household Governance** section (new) — between Open Items table and "How Claude Code Maintains This File". Defines gate events, opportunity cost reference benchmarks, and Conor McNair's board member role and professional contribution scope.
- Added **Gate Behaviour** table to "How Claude Code Maintains This File" — six rules governing how Claude Code acts when a gate is approaching, triggered, approved, or vetoed.
- **OI-01** marked resolved — Conor McNair reviewed Veeam employment contract informally in her professional capacity. No IP conflicts with current Config Guard scope. Gate moved to Pty Ltd incorporation before first paying customer.
- Added **OI-09** — Gate 0 board pack (Pty Ltd incorporation), triggered before first paying customer.
- Added **OI-10** — Opportunity cost reference calculator, needed before Gate 1 board pack.
- Added **OI-11** — Conor McNair IP clause review, resolved May 2026.

#### Operations/OPS.md
- Added **Governance Gates** section (new) — after the Legal section. Contains the four Config Guard gates (Gate 0–3) with triggers and current status, plus the one-page board pack template.

### Source
ConfigGuard_Governance_Brief_v2.docx — implemented verbatim per brief instructions.

### Key decisions
- OI-01 is resolved. Design partner outreach and MSP conversations are unblocked.
- Gate 0 is now: Pty Ltd incorporation before accepting first payment.
- Clearance is scope-specific — re-engage Conor McNair if scope changes materially (different customer segment, use of Veeam contacts or tools).

### What was explicitly not changed
SOFTWARE.md, API.md, COMPLIANCE.md, PRODUCT.md, GTM.md — governance layer does not affect technical or product documents (per brief Section 8).

---

## [May 2026] — Project initialised

### Built
- Project folder structure created in Google Drive
- CLAUDE.md (master context) written
- All module documents written as wireframes:
  - Technical/SOFTWARE.md — dev framework
  - Technical/API.md — UniFi connector spec
  - Technical/COMPLIANCE.md — Essential Eight + APRA + SOCI mapping
  - Planning/PRODUCT.md — roadmap and phase gates
  - Planning/GTM.md — sales motion and channel strategy
  - Planning/OPS.md — finance, legal, admin
- HOW-TO-USE-THIS-SYSTEM.docx — meta-instructions for Zac

### Context loaded
- Full strategic context in Reference/ folder (market brief, platform strategy, TAM analysis)
- Home lab UDM at 192.168.0.1 is the test controller
- VM 108 (192.168.10.108) is the primary dev node
- Claude Code operates via VSCode SSH from Gaming PC (192.168.20.239)

### Key decisions made this session
- UniFi before Meraki (TAM analysis — founder advantage + complete white space)
- Azure serverless architecture (Australia East)
- TypeScript/Node.js throughout
- Per-controller pricing at launch
- BackupMeraki (Nexivity, Sydney) exists as Meraki competitor — validates market, not a blocker for UniFi

### Next session should start with
1. Open Claude Code (VSCode SSH to VM 108)
2. Say: "Read CLAUDE.md and tell me where we are"
3. Goal for first build session: set up repo structure + authenticate against UDM
4. Read Technical/SOFTWARE.md before writing any code
5. Read Technical/API.md before touching the connector
