# Information Architecture

> Cross-cutting spec. Governs where each type of RunState content lives and how it moves across the venture's information system.
> Status: **v1** — written 2026-05-18.
> Origin: adopts Venture Groundwork's information-architecture framework (snapshot 2026-05-18) per [`Operations/MEMO-2026-05-18-ia-migration.md`](../Operations/MEMO-2026-05-18-ia-migration.md).

---

## Purpose

RunState is an information system. Content is produced across multiple domains (engineering, product, GTM, finance, brand, operations, legal, compliance), stored across multiple platforms, and moved between them by a mix of software automations and human decisions. When the system is well-designed — stocks are unambiguous, flows are reliable, controllers have requisite variety — content is where it should be, visible to the people and tools that need it. When it isn't, content drifts: PII lands in the wrong store (2026-05-17 incident, OI-60), the same install command exists in four places and drifts silently (2026-05-18 npm publish duplication, surfaced in [`Operations/MEMO-single-source-of-truth-2026-05-18.md`](../Operations/MEMO-single-source-of-truth-2026-05-18.md)), prospect data accumulates in Zac's inbox without routing.

This spec models RunState's information system explicitly: stocks, flows, loops, controllers, and variety mismatches. It governs every routing and authoring decision — where content goes when it's created, how derived appearances reference their master, what credential surface each integration adds, and how RunState's content boundaries reconcile with Venture Groundwork's framework conventions.

**Cross-venture relationship.** RunState adopts VG's framework *content* (stocks/flows/postures/routing rules) but maintains its own canonical document. Cross-venture references are copied-with-attribution + dated, not live links — VG's spec evolves independently; the snapshot date is RunState's consent point.

**Sprint origin.** This spec is the deliverable of Phase A of the IA migration. Phase B fixes known duplication violations (npm constants, agent token format, supported endpoints, pricing, compliance mappings, UniFi install steps, PII repatriation). Phase C executes the directory restructure described in §Project Directory Pattern. Phase D bakes the principle into unbuilt areas (docs site, marketing copy, pricing page, evidence pack templates, CRM choice). Phase E is the final audit.
