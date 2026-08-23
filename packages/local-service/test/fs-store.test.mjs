// The filesystem store — the local replacement for the Azure blob layer.

import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { buildSnapshotPath, createStore, sha256, verifyIntegrity } from "../src/fs-store.mjs";

const CONTROLLER = { id: "udm-home", host: "https://192.168.10.1", site: "default" };
const PAYLOAD = {
  rules: [
    { _id: "r1", name: "ALLOW a to b", ruleset: "LAN_IN", rule_index: "2000" },
    { _id: "r2", name: "DROP all", ruleset: "LAN_IN", rule_index: "2999" },
  ],
  groups: [{ _id: "g1", name: "GRP_TRUSTED_ADMINS", group_members: ["192.168.20.239"] }],
};

let root;
before(async () => {
  root = await mkdtemp(join(tmpdir(), "runstate-store-"));
});
after(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("paths", () => {
  test("snapshots land in a dated directory tree", () => {
    const p = buildSnapshotPath("udm-home", "LAN_IN", new Date("2026-08-23T01:02:03.456Z"), "abc");
    assert.match(p.split("\\").join("/"), /^snapshots\/udm-home\/LAN_IN\/2026-08-23\/.*__abc\.json$/);
  });

  test("no path component can escape the store root", () => {
    // The property that matters is not "the string contains no dots" but "no
    // component IS a traversal". A character filter that allows dots passes
    // ".." straight through, so that case is checked directly.
    for (const [controller, ruleset] of [
      ["../etc", "LAN/IN"],
      ["..", ".."],
      ["", "."],
    ]) {
      const p = buildSnapshotPath(controller, ruleset, new Date("2026-08-23T00:00:00Z"), "x");
      const parts = p.split(/[\\/]/);
      assert.ok(!parts.includes(".."), `traversal component in ${p}`);
      assert.ok(!parts.includes("."), `self component in ${p}`);
      assert.equal(parts[0], "snapshots");
    }
  });

  test("separators inside a component are replaced, not honoured", () => {
    const p = buildSnapshotPath("udm", "LAN/IN", new Date("2026-08-23T00:00:00Z"), "x");
    assert.ok(!p.split("\\").join("/").includes("LAN/IN"));
    assert.ok(p.includes("LAN_IN"));
  });
});

describe("round trip", () => {
  test("a snapshot written is a snapshot read", async () => {
    const store = createStore(root);
    const entry = await store.put({ controller: CONTROLLER, ruleset: "LAN_IN", payload: PAYLOAD });
    assert.equal(entry.ruleCount, 2);
    assert.equal(entry.groupCount, 1);

    const envelope = await store.get(entry.id);
    assert.equal(envelope.snapshot_id, entry.id);
    assert.equal(envelope.ruleset, "LAN_IN");
    assert.equal(envelope.snapshot_type, "baseline");
    assert.deepEqual(envelope.payload, PAYLOAD);
  });

  test("the integrity hash matches the payload", async () => {
    const store = createStore(root);
    const entry = await store.put({ controller: CONTROLLER, ruleset: "LAN_IN", payload: PAYLOAD });
    const envelope = await store.get(entry.id);
    assert.equal(envelope.integrity.algorithm, "sha256");
    assert.equal(envelope.integrity.hash, sha256(JSON.stringify(PAYLOAD)));
    assert.equal(verifyIntegrity(envelope).ok, true);
  });

  test("a tampered payload fails the integrity check", async () => {
    const store = createStore(root);
    const entry = await store.put({ controller: CONTROLLER, ruleset: "LAN_IN", payload: PAYLOAD });
    const envelope = await store.get(entry.id);
    envelope.payload.rules.push({ _id: "r3", name: "sneaky" });
    const result = verifyIntegrity(envelope);
    assert.equal(result.ok, false);
    assert.match(result.reason, /integrity check failed/);
  });

  test("an envelope with no hash is not trusted", () => {
    assert.equal(verifyIntegrity({ payload: {} }).ok, false);
  });

  test("an unknown id reads as undefined, not as an error", async () => {
    const store = createStore(root);
    assert.equal(await store.get("no-such-snapshot"), undefined);
  });
});

describe("the manifest", () => {
  test("newest first, and filterable by ruleset", async () => {
    const store = createStore(await mkdtemp(join(tmpdir(), "runstate-idx-")));
    await store.put({
      controller: CONTROLLER,
      ruleset: "LAN_IN",
      payload: PAYLOAD,
      at: new Date("2026-08-01T00:00:00Z"),
    });
    await store.put({
      controller: CONTROLLER,
      ruleset: "LAN_LOCAL",
      payload: { rules: [], groups: [] },
      at: new Date("2026-08-02T00:00:00Z"),
    });
    const all = await store.list();
    assert.equal(all.length, 2);
    assert.equal(all[0].ruleset, "LAN_LOCAL", "newest first");
    const lanIn = await store.list({ ruleset: "LAN_IN" });
    assert.equal(lanIn.length, 1);
    assert.equal((await store.latest("LAN_IN")).ruleset, "LAN_IN");
  });

  test("a corrupt manifest is rebuilt from the files on disk", async () => {
    const dir = await mkdtemp(join(tmpdir(), "runstate-rebuild-"));
    const store = createStore(dir);
    const entry = await store.put({ controller: CONTROLLER, ruleset: "LAN_IN", payload: PAYLOAD });
    await writeFile(join(dir, "index.json"), "{ this is not json", "utf8");

    // The snapshot itself is still on disk, so it must still be reachable.
    const rebuilt = await store.readIndex();
    assert.equal(rebuilt.length, 1);
    assert.equal(rebuilt[0].id, entry.id);
    assert.ok(existsSync(join(dir, "index.json")));
    await rm(dir, { recursive: true, force: true });
  });
});
