// Filesystem snapshot store — the local replacement for the Azure blob layer.
//
// Replaces `packages/storage/src/blob.ts` (@azure/storage-blob) and drops the
// Postgres metadata DB entirely. One operator, one controller, and a
// firewall-rules-only scope do not justify a database: snapshots are JSON files
// under a dated directory tree with a flat `index.json` manifest, and that is
// the whole store.
//
// The envelope mirrors `SnapshotEnvelope` in blob.ts — same sha256 integrity
// field, same shape — so a snapshot written here is readable by the same code
// that reads a cloud one. Zero dependencies and plain ESM on purpose: this has
// to stand up on a homelab host with nothing but node, no npm install.
//
// Layout:
//   <root>/index.json
//   <root>/snapshots/<controllerId>/<ruleset>/<YYYY-MM-DD>/<ts>__<id>.json

import { createHash, randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

export const SCHEMA_VERSION = "runstate-local-1";

export function sha256(data) {
  return createHash("sha256").update(data).digest("hex");
}

/** Dated path for one snapshot. Sorts chronologically by name within a day. */
export function buildSnapshotPath(controllerId, ruleset, capturedAt, id) {
  const iso = capturedAt.toISOString();
  const day = iso.slice(0, 10);
  const ts = iso.replace(/[:.]/g, "-");
  // Replacing separators is not enough on its own: a component of "." or ".."
  // survives a character filter that allows dots, and ".." is a traversal.
  const safe = (s) => {
    const cleaned = String(s).replace(/[^A-Za-z0-9._-]/g, "_");
    return cleaned === "" || /^\.+$/.test(cleaned) ? "_" : cleaned;
  };
  return join(
    "snapshots",
    safe(controllerId),
    safe(ruleset),
    day,
    `${ts}__${safe(id)}.json`,
  );
}

export function buildEnvelope({
  id,
  capturedAt,
  controller,
  ruleset,
  snapshotType,
  payload,
}) {
  const serialised = JSON.stringify(payload);
  return {
    schema_version: SCHEMA_VERSION,
    snapshot_id: id,
    captured_at: capturedAt.toISOString(),
    source: "unifi",
    controller,
    ruleset,
    snapshot_type: snapshotType,
    integrity: { algorithm: "sha256", hash: sha256(serialised) },
    payload,
  };
}

/** Recomputes the hash and compares. A corrupt snapshot must never be restored. */
export function verifyIntegrity(envelope) {
  const expected = envelope?.integrity?.hash;
  if (typeof expected !== "string" || expected === "") {
    return { ok: false, reason: "snapshot has no integrity hash" };
  }
  const actual = sha256(JSON.stringify(envelope.payload));
  if (actual !== expected) {
    return {
      ok: false,
      reason: `integrity check failed: recorded ${expected.slice(0, 12)}..., computed ${actual.slice(0, 12)}...`,
    };
  }
  return { ok: true };
}

async function writeAtomic(path, content) {
  await mkdir(dirname(path), { recursive: true });
  const tmp = `${path}.tmp-${process.pid}-${Date.now()}`;
  await writeFile(tmp, content, "utf8");
  await rename(tmp, path);
}

export function createStore(root) {
  const indexPath = join(root, "index.json");

  async function readIndex() {
    if (!existsSync(indexPath)) return [];
    try {
      const parsed = JSON.parse(await readFile(indexPath, "utf8"));
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      // A corrupt manifest must not make the snapshots themselves unreachable;
      // rebuild it from what is actually on disk.
      return await rebuildIndex();
    }
  }

  async function writeIndex(entries) {
    await writeAtomic(indexPath, JSON.stringify(entries, null, 2));
  }

  /** Walks the tree and reconstructs the manifest from the files present. */
  async function rebuildIndex() {
    const base = join(root, "snapshots");
    if (!existsSync(base)) return [];
    const entries = [];
    const walk = async (dir) => {
      for (const item of await readdir(dir, { withFileTypes: true })) {
        const full = join(dir, item.name);
        if (item.isDirectory()) {
          await walk(full);
        } else if (item.name.endsWith(".json")) {
          try {
            const env = JSON.parse(await readFile(full, "utf8"));
            entries.push({
              id: env.snapshot_id,
              takenAt: env.captured_at,
              ruleset: env.ruleset,
              snapshotType: env.snapshot_type,
              controllerId: env.controller?.id ?? "unknown",
              ruleCount: Array.isArray(env.payload?.rules) ? env.payload.rules.length : 0,
              groupCount: Array.isArray(env.payload?.groups) ? env.payload.groups.length : 0,
              path: full.slice(root.length + 1).split("\\").join("/"),
            });
          } catch {
            // Skip an unreadable file rather than aborting the whole rebuild.
          }
        }
      }
    };
    await walk(base);
    entries.sort((a, b) => String(b.takenAt).localeCompare(String(a.takenAt)));
    await writeIndex(entries);
    return entries;
  }

  return {
    root,

    async put({ controller, ruleset, snapshotType = "baseline", payload, at }) {
      const capturedAt = at ?? new Date();
      const id = randomUUID();
      const envelope = buildEnvelope({
        id,
        capturedAt,
        controller,
        ruleset,
        snapshotType,
        payload,
      });
      const rel = buildSnapshotPath(controller.id, ruleset, capturedAt, id);
      await writeAtomic(join(root, rel), JSON.stringify(envelope, null, 2));

      const entry = {
        id,
        takenAt: envelope.captured_at,
        ruleset,
        snapshotType,
        controllerId: controller.id,
        ruleCount: Array.isArray(payload?.rules) ? payload.rules.length : 0,
        groupCount: Array.isArray(payload?.groups) ? payload.groups.length : 0,
        path: rel.split("\\").join("/"),
      };
      const index = await readIndex();
      index.unshift(entry);
      await writeIndex(index);
      return entry;
    },

    async get(id) {
      const index = await readIndex();
      const entry = index.find((e) => e.id === id);
      if (!entry) return undefined;
      const full = join(root, entry.path);
      if (!existsSync(full)) return undefined;
      return JSON.parse(await readFile(full, "utf8"));
    },

    async list({ ruleset, limit = 50 } = {}) {
      const index = await readIndex();
      const filtered = ruleset ? index.filter((e) => e.ruleset === ruleset) : index;
      return filtered.slice(0, limit);
    },

    async latest(ruleset) {
      const [first] = await this.list({ ruleset, limit: 1 });
      return first;
    },

    readIndex,
    rebuildIndex,
  };
}
