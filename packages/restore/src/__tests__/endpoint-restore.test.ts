import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { applyEndpointRestore } from "../endpoint-restore.js";
import type { RestoreConfig, RestorePreview } from "../types.js";

// ---------------------------------------------------------------------------
// We mock the storage layer so tests have no dependency on Blob / PostgreSQL
// ---------------------------------------------------------------------------

vi.mock("@unifi-config-guard/storage", () => ({
  getSnapshotById: vi.fn().mockResolvedValue({ blobPath: "snapshots/ctrl-1/firewallrule/snap.json", endpoint: "/rest/firewallrule" }),
  readSnapshot: vi.fn().mockResolvedValue({
    schema_version: "1.0",
    snapshot_id: "snap-1",
    captured_at: "2026-05-01T00:00:00.000Z",
    msp_tenant_id: "tenant-1",
    client_site_id: "site-1",
    controller: { id: "ctrl-1", host: "https://unifi.test", site: "default" },
    endpoint: "/rest/firewallrule",
    snapshot_type: "baseline",
    integrity: { algorithm: "sha256", hash: "abc" },
    payload: [
      { _id: "fw-1", name: "Allow SSH", action: "accept", rule_index: 20010 },
      { _id: "fw-2", name: "Bad Rule", action: "accept", rule_index: 20011 },
    ],
  }),
  writeSnapshot: vi.fn().mockResolvedValue(undefined),
  insertSnapshotMetadata: vi.fn().mockResolvedValue(undefined),
  buildBlobPath: vi.fn().mockReturnValue("snapshots/ctrl-1/firewallrule/pre-restore.json"),
  sha256: vi.fn().mockReturnValue("fakehash"),
}));

const MOCK_HOST = "https://unifi.test";
const MOCK_SITE = "default";
const BASE = `${MOCK_HOST}/proxy/network/api/s/${MOCK_SITE}`;

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function makeConfig(): RestoreConfig {
  return {
    credentials: {
      host: MOCK_HOST,
      username: "admin",
      password: "pass",
      site: MOCK_SITE,
    },
    blobConnectionString: "DefaultEndpointsProtocol=http;AccountName=devstoreaccount1;AccountKey=fake;BlobEndpoint=http://127.0.0.1:10000/devstoreaccount1",
    pgConnectionString: "postgresql://test",
    containerName: "client-site-1",
    controllerId: "ctrl-1",
    clientSiteId: "site-1",
    mspTenantId: "tenant-1",
  };
}

function makePreview(overrides: Partial<RestorePreview> = {}): RestorePreview {
  return {
    snapshotId: "snap-1",
    endpoint: "/rest/firewallrule",
    capturedAt: "2026-05-01T00:00:00.000Z",
    toCreate: [],
    toUpdate: [],
    toDelete: [],
    noChanges: false,
    untestedEndpoint: false,
    ...overrides,
  };
}

function setupLoginHandler() {
  server.use(
    http.post(`${MOCK_HOST}/api/auth/login`, () =>
      HttpResponse.json(
        { meta: { rc: "ok" }, data: [] },
        {
          headers: {
            "set-cookie": "TOKEN=test; Path=/",
            "x-csrf-token": "csrf-test",
          },
        }
      )
    )
  );
}

function setupAutoSnapshotHandler() {
  server.use(
    http.get(`${BASE}/rest/firewallrule`, () =>
      HttpResponse.json({
        meta: { rc: "ok" },
        data: [{ _id: "fw-1", name: "Allow SSH", action: "accept", rule_index: 20010 }],
      })
    )
  );
}

// ---------------------------------------------------------------------------
// success: update
// ---------------------------------------------------------------------------

describe("applyEndpointRestore — update", () => {
  it("returns success when PUT succeeds", async () => {
    setupLoginHandler();
    setupAutoSnapshotHandler();

    server.use(
      http.put(`${BASE}/rest/firewallrule/fw-1`, () =>
        HttpResponse.json({ meta: { rc: "ok" }, data: [{ _id: "fw-1" }] })
      )
    );

    const preview = makePreview({
      toUpdate: [
        {
          action: "update",
          objectId: "fw-1",
          objectName: "Allow SSH",
          endpoint: "/rest/firewallrule",
          changedFields: ["action"],
          sensitiveFields: [],
        },
      ],
    });

    const result = await applyEndpointRestore(makeConfig(), "snap-1", preview);

    expect(result.status).toBe("success");
    expect(result.items).toHaveLength(1);
    expect(result.items[0]!.status).toBe("ok");
    expect(result.items[0]!.action).toBe("update");
    expect(result.errors).toHaveLength(0);
    expect(result.autoSnapshotId).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// success: delete
// ---------------------------------------------------------------------------

describe("applyEndpointRestore — delete", () => {
  it("returns success when DELETE succeeds", async () => {
    setupLoginHandler();
    setupAutoSnapshotHandler();

    server.use(
      http.delete(`${BASE}/rest/firewallrule/fw-rogue`, () =>
        new HttpResponse(null, { status: 200 })
      )
    );

    const preview = makePreview({
      toDelete: [
        {
          action: "delete",
          objectId: "fw-rogue",
          objectName: "Rogue Rule",
          endpoint: "/rest/firewallrule",
          changedFields: [],
          sensitiveFields: [],
        },
      ],
    });

    const result = await applyEndpointRestore(makeConfig(), "snap-1", preview);

    expect(result.status).toBe("success");
    expect(result.items[0]!.action).toBe("delete");
    expect(result.items[0]!.status).toBe("ok");
  });
});

// ---------------------------------------------------------------------------
// partial failure
// ---------------------------------------------------------------------------

describe("applyEndpointRestore — partial failure", () => {
  it("returns partial status when one update succeeds and one fails", async () => {
    setupLoginHandler();
    setupAutoSnapshotHandler();

    // fw-1 succeeds, fw-2 fails
    server.use(
      http.put(`${BASE}/rest/firewallrule/fw-1`, () =>
        HttpResponse.json({ meta: { rc: "ok" }, data: [{ _id: "fw-1" }] })
      ),
      http.put(`${BASE}/rest/firewallrule/fw-2`, () =>
        HttpResponse.json({ meta: { rc: "error", msg: "FirewallRuleFieldsRequired" } }, { status: 400 })
      )
    );

    const preview = makePreview({
      toUpdate: [
        {
          action: "update",
          objectId: "fw-1",
          objectName: "Allow SSH",
          endpoint: "/rest/firewallrule",
          changedFields: ["action"],
          sensitiveFields: [],
        },
        {
          action: "update",
          objectId: "fw-2",
          objectName: "Bad Rule",
          endpoint: "/rest/firewallrule",
          changedFields: ["action"],
          sensitiveFields: [],
        },
      ],
    });

    const result = await applyEndpointRestore(makeConfig(), "snap-1", preview);

    expect(result.status).toBe("partial");
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toContain("FirewallRuleFieldsRequired");
    const ok = result.items.find((i) => i.status === "ok");
    const err = result.items.find((i) => i.status === "error");
    expect(ok?.objectId).toBe("fw-1");
    expect(err?.objectId).toBe("fw-2");
  });
});

// ---------------------------------------------------------------------------
// operation order: deletes before creates
// ---------------------------------------------------------------------------

describe("applyEndpointRestore — operation order", () => {
  it("records delete before create in items array", async () => {
    setupLoginHandler();
    setupAutoSnapshotHandler();

    server.use(
      http.delete(`${BASE}/rest/firewallrule/fw-old`, () =>
        new HttpResponse(null, { status: 200 })
      ),
      http.post(`${BASE}/rest/firewallrule`, () =>
        HttpResponse.json({ meta: { rc: "ok" }, data: [{ _id: "fw-new" }] })
      )
    );

    const preview = makePreview({
      toDelete: [
        {
          action: "delete",
          objectId: "fw-old",
          objectName: "Old Rule",
          endpoint: "/rest/firewallrule",
          changedFields: [],
          sensitiveFields: [],
        },
      ],
      toCreate: [
        {
          action: "create",
          objectId: "fw-1",
          objectName: "Allow SSH",
          endpoint: "/rest/firewallrule",
          changedFields: [],
          sensitiveFields: [],
        },
      ],
    });

    const result = await applyEndpointRestore(makeConfig(), "snap-1", preview);

    expect(result.status).toBe("success");
    expect(result.items[0]!.action).toBe("delete");
    expect(result.items[1]!.action).toBe("create");
  });
});
