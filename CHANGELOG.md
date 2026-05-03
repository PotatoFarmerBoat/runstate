# CHANGELOG — UniFi Config Guard

> Claude Code updates this file at the end of every session.
> Format: newest entries at the top.
> This is the project memory — if you want to know what happened and why, read this.

---

## [2026-05-03] — Session 2: Dev environment setup, financial assumptions, financial model attempted

### Documentation changes

#### CLAUDE.md
- Added venture ontology preamble at the very top (defines what the document is and why it exists)
- Added **R1** to Module Map — `Reference/UCG-Financial-Assumptions-Register-v1.0.docx`
- Added **OI-12** (Critical) — Ben Klason conversation, Leader Director of Enterprise; validates AUS MSP count and opens GTM channel
- Added `**Before financial modelling or board pack work** → read R1` to Module Map guidance

#### Operations/OPS.md
- Replaced stub finance section with full financial model data from assumptions register:
  - Startup capital table (~$2,000–5,000 AUD to first paying customer)
  - Per-controller COGS breakdown ($0.67–2.35/controller/month, weighted avg ~$1.00–1.50)
  - Azure infrastructure costs at 500 controllers (~$175–275/month)
  - Gross margin by tier (80% Starter → 90%+ Enterprise)
  - Revenue milestones (targets only — no acquisition model behind them yet)
  - Key modelling gaps table (AUS MSP count, acquisition rate, churn)
- Tooling stack updated — added HostiFi/UniHosted, Claude Pro costs, status updates

#### Planning/GTM.md
- Added market sizing section at top:
  - AUS SAM ~$536k (ESTIMATED — weakest assumption, needs Ben Klason validation)
  - Global UniFi SAM $15–30M (ESTIMATED)
  - Meraki Phase 3: AUS $2.2–7.2M, Global $18–57M (ESTIMATED)
  - Combined platform Phase 4: $80–200M+ (DIRECTIONAL)
  - Macro Ubiquiti signals: $2.97B TTM revenue, $56B market cap, 9.1% NCCM CAGR (all CONFIRMED)
  - AUS MSP count validation approaches in priority order

#### Reference/UCG-Financial-Assumptions-Register-v1.0.docx
- Moved from project root to `Reference/` folder

### Infrastructure setup
- GitHub private repo created: `github.com/PotatoFarmerBoat/unifi-config-guard`
- Git initialised in OneDrive folder, all strategy docs committed to `main`
- VM 108 cloned as active working copy (`~/unifi-config-guard`)
- SSH key registered: `unifi-config-guard-vm108` (ed25519)
- VM 108 renamed from `admin` to `dev` in Proxmox and via `hostnamectl`
- Both CLAUDE.md files updated to reflect new VM name

### New files created
- `SETUP_TASKS.md` — pre-code setup task tracker (S-01–S-06 all done, M-02–M-06 pending laptop setup)
- `.gitignore` — Word temp files, OS files, .env, node_modules, dist, coverage
- `.gitattributes` — LF line endings, .docx as binary
- `Finance/` folder created for financial model

### Attempted — incomplete
- **Excel financial model** (`Finance/UCG-Financial-Model-v1.xlsx`): Not yet built. PowerShell COM automation loses session state between tool calls — `$wb`, `$excel`, and helper functions reset to null on every new call. Fix: write complete ~400-line script as a single `.ps1` file. Alternative approach for next session: use `exceljs` Node.js library on VM 108 (more reliable, no session state problem). See CLAUDE.md F-01.

### Key open items added this session
- **OI-12** (Critical) — Ben Klason, Leader. AUS UniFi MSP count is the single most important unvalidated assumption.
- **F-01** (High) — Excel financial model build, deferred to next session.

---

## [2026-05-03] — Session 1: Household governance framework integrated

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
