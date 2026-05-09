# Process Retrospective — 2026-05-09
## Feature Requirements Falling Through the Sprint→Implementation Gap

---

## What Happened

At sprint close, a comparison of the built product against the module specs (ALERTS.md, BACKUP.md) revealed several requirements that were specified but never built and never explicitly deferred:

| Requirement | Source | Status |
|---|---|---|
| Slack webhook URL configurable per client site, stored in DB | ALERTS.md | Never built — hardcoded as Azure env var |
| Email delivery channel (Phase 1) | ALERTS.md | Never built |
| Per-client-site severity threshold (e.g. "critical only") | ALERTS.md | Never built |
| Azure Service Bus decoupling alerts from poller | ALERTS.md + Architecture | Never built — alerts fire inline from poller |
| Blob immutability policy on snapshot containers | BACKUP.md | Never enabled |
| Retention period configurable via UI | BACKUP.md | Schema exists, no UI |

None of these were surprises in the spec. All were explicitly described in the module documents. They were not logged as conscious deferrals — they simply didn't happen.

---

## Root Causes

### 1. Sprint items were too coarse

The sprint item read: *"Slack alert dispatch — verified end-to-end."* A working Slack message arrived. The item was ticked.

The sprint item was a headline. ALERTS.md had five additional requirements underneath that headline. They were never decomposed into tasks, so they were never tracked and never built.

### 2. Module specs consulted at the start, not verified at the end

The working protocol says: *"Before alerting features → read ALERTS.md."* This happened. But there was no corresponding check at completion: *"Before ticking this complete → re-read ALERTS.md and confirm every requirement is met or explicitly deferred."*

The spec was used as orientation, not as acceptance criteria.

### 3. Deferrals were implicit, not logged

When a spec requirement wasn't built, it quietly didn't happen. There was no step that forced a decision: *"We are knowingly not building X in this sprint. Reason: Y. Logged as OI-xx."*

Without an explicit deferral record, there was no list to review. Requirements vanished into the gap between the spec and the sprint board.

### 4. No structured sprint close gap review

The gap was discovered manually at the end of a session — because Zac asked. It should have been caught automatically as part of sprint close. There was no process step that said: *"Compare what was built this sprint against the full module spec. What's unbuilt and unlogged?"*

---

## What Good Looks Like

**Sprint decomposition (before writing code):**
When a sprint item is backed by a module spec, extract every requirement from the relevant spec section and convert it into explicit sub-tasks. Each sub-task is either scheduled for this sprint or logged as a deferred open item with an OI-ID and a reason. Nothing is allowed to be neither.

**Spec sign-off (before ticking complete):**
When marking a sprint item done, re-read the relevant module spec and confirm every requirement is either built, or has an OI-ID with a deferral reason. "It works" is not sufficient — the check is against the spec, not against the happy path.

**Sprint close gap review (every sprint):**
At sprint end, explicitly ask: *"What is in the module specs that has not been built and has not been logged as a deferred open item?"* This is a structured comparison, not a vibe check. The answer should be "nothing" or a list of new OI entries to create.

---

## Immediate Actions

1. Log the unbuilt items from this retrospective as explicit open items in CLAUDE.md with OI-IDs and deferral reasons (e.g. "deferred — not blocking design partner; build before first paying customer")
2. Add the three process steps above to the Working Protocols section of CLAUDE.md
3. Apply the sprint decomposition process to the next sprint before any code is written

