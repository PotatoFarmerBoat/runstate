// runstate local — the snapshot and restore service.
//
// Deliberately small. It answers the one contract stan calls: take a snapshot
// before a firewall change, and restore it if the change goes wrong. No cloud
// storage, no database, no dashboard.
//
// It runs on a homelab host rather than on the machine making the change. That
// is the whole point of the split: a rule bad enough to need a rollback is a
// rule that can cut the requesting host off from the controller, and a recovery
// path living on the locked-out host is not a recovery path.
//
// Because it must be reachable across the LAN, and because it holds controller
// credentials and can write to the firewall, every route except /health
// requires a bearer token.

import { createServer } from "node:http";
import { createStore } from "./fs-store.mjs";
import { createUnifiClient } from "./unifi.mjs";
import { restoreSnapshot } from "./restore.mjs";
import { ZoneMoveError } from "./policies.mjs";

function env(key, fallback) {
  const v = process.env[key];
  if (v === undefined || v === "") {
    if (fallback === undefined) throw new Error(`Missing required config: ${key}`);
    return fallback;
  }
  return v;
}

export function loadConfig() {
  const host = env("RUNSTATE_UDM_HOST", "https://192.168.10.1");
  return {
    bind: env("RUNSTATE_BIND", "0.0.0.0"),
    port: Number(env("RUNSTATE_PORT", "8811")),
    storeRoot: env("RUNSTATE_STORE", "/var/lib/runstate-local"),
    token: env("RUNSTATE_TOKEN", ""),
    controller: {
      id: env("RUNSTATE_CONTROLLER_ID", "udm-home"),
      host,
      site: env("RUNSTATE_UDM_SITE", "default"),
      user: process.env.RUNSTATE_UDM_USER ?? "",
      pass: process.env.RUNSTATE_UDM_PASS ?? "",
      // "auto" asks the controller which firewall model it runs; the other two
      // pin it. Pinning is for a controller that answers the question wrongly.
      firewallMode: env("RUNSTATE_FIREWALL_MODE", "auto"),
    },
    protectedNames: env(
      "RUNSTATE_PROTECTED_RULE_NAMES",
      "GRP_TRUSTED_ADMINS,TRUSTED_ADMINS,Trusted Admins",
    )
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  };
}

function json(res, status, body) {
  const payload = JSON.stringify(body, null, 2);
  res.writeHead(status, {
    "content-type": "application/json",
    "content-length": Buffer.byteLength(payload),
  });
  res.end(payload);
}

async function readBody(req, limitBytes = 8 * 1024 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limitBytes) throw new Error("request body too large");
    chunks.push(chunk);
  }
  if (chunks.length === 0) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

/** Substring match, case-insensitive — the same rule the restore engine uses. */
export function isProtectedName(name, protectedNames) {
  const n = String(name ?? "");
  return protectedNames.some((p) => p !== "" && n.toLowerCase().includes(p.toLowerCase()));
}

/** Constant-time-ish comparison so the token is not learnable by timing. */
function tokenMatches(provided, expected) {
  if (expected === "") return true; // no token configured: open, for a lab bring-up
  if (typeof provided !== "string" || provided.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= provided.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

export function createApp(config, deps = {}) {
  const store = deps.store ?? createStore(config.storeRoot);
  const client =
    deps.client ??
    createUnifiClient({
      host: config.controller.host,
      site: config.controller.site,
      user: config.controller.user,
      pass: config.controller.pass,
      firewallMode: config.controller.firewallMode ?? "legacy",
    });

  const isZone = async () => typeof client.mode === "function" && (await client.mode()) === "zone";

  /** Raw policies for a snapshot, or nothing on a legacy controller. */
  async function policiesForSnapshot() {
    return (await isZone()) ? { policies: await client.listPolicies() } : {};
  }

  const controllerRef = {
    id: config.controller.id,
    host: config.controller.host,
    site: config.controller.site,
  };

  async function handle(method, path, req) {
    // --- health: unauthenticated, so a monitor can see the service is up ---
    if (method === "GET" && path === "/health") {
      const index = await store.readIndex();
      return {
        status: 200,
        body: {
          status: "ok",
          service: "runstate-local",
          store: config.storeRoot,
          snapshots: index.length,
          latest: index[0]?.takenAt ?? null,
          controller: `${controllerRef.host} (site ${controllerRef.site})`,
          credentialsConfigured: config.controller.user !== "",
          tokenRequired: config.token !== "",
        },
      };
    }

    const authed = tokenMatches(
      (req.headers.authorization ?? "").replace(/^Bearer\s+/i, ""),
      config.token,
    );
    if (!authed) return { status: 401, body: { error: "unauthorized" } };

    // --- list snapshots ---
    if (method === "GET" && path === "/api/snapshots") {
      return { status: 200, body: { snapshots: await store.list({ limit: 100 }) } };
    }

    // --- store a snapshot the caller already read ---
    if (method === "POST" && path === "/api/snapshots") {
      const body = await readBody(req);
      const ruleset = body.ruleset ?? "LAN_IN";
      const state = body.state ?? {};
      if (!Array.isArray(state.rules)) {
        return { status: 400, body: { error: "state.rules must be an array" } };
      }
      const entry = await store.put({
        controller: controllerRef,
        ruleset,
        snapshotType: "baseline",
        // On a zone-based controller the policies themselves are read here, by
        // the host that holds the credential, instead of trusting the caller's
        // translated list: only the raw policies can be written back.
        payload: { rules: state.rules, groups: state.groups ?? [], ...(await policiesForSnapshot()) },
      });
      return {
        status: 201,
        body: {
          id: entry.id,
          takenAt: entry.takenAt,
          ruleset: entry.ruleset,
          ruleCount: entry.ruleCount,
          groupCount: entry.groupCount,
        },
      };
    }

    // --- read the controller directly and snapshot it ---
    if (method === "POST" && path === "/api/snapshots/capture") {
      const body = await readBody(req);
      const ruleset = body.ruleset ?? "LAN_IN";
      const [rules, groups] = await Promise.all([client.listRules(), client.listGroups()]);
      const entry = await store.put({
        controller: controllerRef,
        ruleset,
        snapshotType: "baseline",
        payload: { rules, groups, ...(await policiesForSnapshot()) },
      });
      return {
        status: 201,
        body: {
          id: entry.id,
          takenAt: entry.takenAt,
          ruleset: entry.ruleset,
          ruleCount: entry.ruleCount,
          groupCount: entry.groupCount,
        },
      };
    }

    // --- controller passthrough -------------------------------------------
    //
    // This host holds the controller password, so it is also the only host that
    // needs to. Callers that want to read or change a rule ask here instead of
    // keeping their own copy of the credential. The authority granted is the
    // same one they would have had; what changes is that the password stops
    // being copied to every machine that wants to use it.

    if (method === "GET" && path === "/api/controller/rules") {
      return { status: 200, body: { rules: await client.listRules() } };
    }

    if (method === "GET" && path === "/api/controller/groups") {
      return { status: 200, body: { groups: await client.listGroups() } };
    }

    if (method === "GET" && path === "/api/controller/networks") {
      // Needed to tell a VLAN-scoped rule from an unconditional one. Without
      // it, a rule carrying only `src_networkconf_id` reads as unconstrained.
      return { status: 200, body: { networks: await client.listNetworks() } };
    }

    if (method === "GET" && path === "/api/controller/mode") {
      const m = typeof client.mode === "function" ? await client.mode() : "legacy";
      return { status: 200, body: { mode: m === "zone" ? "zone-policies" : "legacy" } };
    }

    if (method === "GET" && path === "/api/controller/probe") {
      return { status: 200, body: { ok: await client.probe() } };
    }

    if (method === "POST" && path === "/api/controller/rules") {
      const body = await readBody(req);
      if (typeof body.rule !== "object" || body.rule === null) {
        return { status: 400, body: { error: "body.rule must be an object" } };
      }
      if (await isZone()) {
        try {
          return { status: 201, body: { rule: await client.createPolicyRule(body.rule) } };
        } catch (err) {
          return { status: 502, body: { error: String(err?.message ?? err) } };
        }
      }
      const res = await client.post("/rest/firewallrule", body.rule);
      if (!res.ok) {
        return { status: 502, body: { error: res.error ?? "create failed" } };
      }
      return { status: 201, body: { rule: res.data?.[0] } };
    }

    const delMatch = path.match(/^\/api\/controller\/rules\/([A-Za-z0-9-]+)$/);
    if (method === "DELETE" && delMatch) {
      const id = delMatch[1];
      // The guard lives here as well as in the caller. Whoever asks, and for
      // whatever reason, the host holding the credential will not remove the
      // rule that keeps the operator able to reach the controller.
      const existing = (await client.listRules()).find((r) => r._id === id);
      if (existing && isProtectedName(existing.name, config.protectedNames)) {
        return {
          status: 403,
          body: {
            error: "protected rule",
            detail: `"${existing.name}" is on the protected admin path and is not deletable through this service.`,
          },
        };
      }
      if (await isZone()) {
        if (!existing) return { status: 404, body: { error: "no such rule", detail: id } };
        if (existing.predefined === true) {
          return { status: 403, body: { error: "predefined policy", detail: "the controller owns this policy." } };
        }
        try {
          await client.deletePolicy(id);
        } catch (err) {
          return { status: 502, body: { error: String(err?.message ?? err) } };
        }
        return { status: 200, body: { deleted: id } };
      }
      const res = await client.del("/rest/firewallrule", id);
      if (!res.ok) return { status: 502, body: { error: res.error ?? "delete failed" } };
      return { status: 200, body: { deleted: id } };
    }

    // Same id match as DELETE above: both routes address exactly one rule.
    //
    // This moves a rule's index and nothing else. The body sent to the
    // controller is rebuilt from what the controller itself holds, with one
    // field changed, so the route cannot carry an action or an address change
    // no matter how the request is shaped or who sends it. That is the whole
    // reason a write primitive can live behind the gate at all.
    if (method === "PUT" && delMatch && (await isZone())) {
      // A policy's index belongs to the controller. Position is changed by
      // naming a neighbour, on the move route below, not by writing a number.
      return {
        status: 501,
        body: {
          error: "reindex by index not supported",
          detail:
            "this controller runs the zone-based firewall, where a policy's index is controller-assigned. " +
            'Use POST /api/controller/rules/:id/move with {"before":"<policyId>"} or {"toTop":true}.',
        },
      };
    }
    if (method === "PUT" && delMatch) {
      const id = delMatch[1];
      const body = await readBody(req);
      const toIndex = body.ruleIndex;
      if (!Number.isInteger(toIndex) || toIndex < 0 || toIndex > 99999) {
        return {
          status: 400,
          body: { error: "body.ruleIndex must be an integer in 0-99999" },
        };
      }
      const existing = (await client.listRules()).find((r) => r._id === id);
      if (!existing) {
        return { status: 404, body: { error: "no such rule", detail: id } };
      }
      // A protected rule's position is part of what keeps the operator able to
      // reach the controller. It is not deletable here and it is not movable.
      if (isProtectedName(existing.name, config.protectedNames)) {
        return {
          status: 403,
          body: {
            error: "protected rule",
            detail:
              '"' + existing.name +
              '" is on the protected admin path and is not movable through this service.',
          },
        };
      }
      // Across every ruleset, not just this rule's. The caller checks the same
      // thing; this side checks it too because the caller is not the only thing
      // that can reach this route.
      const taken = (await client.listRules()).find(
        (r) => r._id !== id && Number(r.rule_index) === toIndex,
      );
      if (taken) {
        return {
          status: 409,
          body: {
            error: "index taken",
            detail:
              "index " + toIndex + " in " + (existing.ruleset ?? "?") +
              " is already held by " + (taken.name ?? taken._id) + ".",
          },
        };
      }
      const moved = { ...existing, rule_index: String(toIndex) };
      const res = await client.put("/rest/firewallrule", id, moved);
      if (!res.ok) {
        return { status: 502, body: { error: res.error ?? "reindex failed" } };
      }
      return { status: 200, body: { rule: res.data?.[0] ?? moved } };
    }

    // Move one zone policy to just before another of its pair, or to the top.
    //
    // The body names a neighbour, never an index or a field: the write sent to
    // the controller is a batch-reorder built from what the controller holds,
    // carrying ids only. The zone pair is the moved policy's own. The planner
    // refuses predefined and protected policies, cross-pair anchors, the band
    // after the predefined policies and any move across a protected policy;
    // afterwards the order is re-read and anything but the plan is a 502, so
    // the caller restores its snapshot.
    const moveMatch = path.match(/^\/api\/controller\/rules\/([A-Za-z0-9-]+)\/move$/);
    if (method === "POST" && moveMatch) {
      if (!(await isZone())) {
        return {
          status: 501,
          body: {
            error: "move is zone-mode only",
            detail: "on a legacy controller use PUT /api/controller/rules/:id with {ruleIndex}.",
          },
        };
      }
      const body = await readBody(req);
      const keys = Object.keys(body ?? {});
      const target =
        keys.length === 1 && keys[0] === "before" && typeof body.before === "string" && /^[A-Za-z0-9-]+$/.test(body.before)
          ? { before: body.before }
          : keys.length === 1 && keys[0] === "toTop" && body.toTop === true
            ? { toTop: true }
            : null;
      if (!target) {
        return {
          status: 400,
          body: { error: 'body must be exactly {"before":"<policyId>"} or {"toTop":true}' },
        };
      }
      try {
        const result = await client.movePolicy(moveMatch[1], target, {
          isProtected: (name) => isProtectedName(name, config.protectedNames),
        });
        return { status: 200, body: result };
      } catch (err) {
        if (err instanceof ZoneMoveError) {
          return { status: err.status, body: { error: err.error, detail: err.detail } };
        }
        return { status: 502, body: { error: String(err?.message ?? err) } };
      }
    }

    const restoreMatch = path.match(/^\/api\/snapshots\/([A-Za-z0-9-]+)\/restore$/);
    if (method === "POST" && restoreMatch) {
      const restoreBody = await readBody(req);
      const result = await restoreSnapshot({
        dryRun: restoreBody.dryRun === true,
        client,
        store,
        snapshotId: restoreMatch[1],
        controller: controllerRef,
        protectedNames: config.protectedNames,
      });
      const status = result.status === "failed" ? 500 : 200;
      return { status, body: result };
    }

    const getMatch = path.match(/^\/api\/snapshots\/([A-Za-z0-9-]+)$/);
    if (method === "GET" && getMatch) {
      const envelope = await store.get(getMatch[1]);
      if (!envelope) return { status: 404, body: { error: "snapshot not found" } };
      return { status: 200, body: envelope };
    }

    return {
      status: 404,
      body: {
        error: "not_found",
        routes: [
          "GET  /health",
          "GET  /api/snapshots",
          "POST /api/snapshots",
          "POST /api/snapshots/capture",
          "GET  /api/snapshots/:id",
          "POST /api/snapshots/:id/restore",
          "GET  /api/controller/rules",
          "GET  /api/controller/groups",
          "GET  /api/controller/networks",
          "GET  /api/controller/mode",
          "GET  /api/controller/probe",
          "POST /api/controller/rules",
          "PUT  /api/controller/rules/:id",
          "POST /api/controller/rules/:id/move",
          "DELETE /api/controller/rules/:id",
        ],
      },
    };
  }

  return createServer((req, res) => {
    const path = new URL(req.url, "http://local").pathname;
    handle(req.method ?? "GET", path, req)
      .then((r) => json(res, r.status, r.body))
      .catch((e) => json(res, 500, { error: String(e?.message ?? e) }));
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const config = loadConfig();
  const app = createApp(config);
  app.listen(config.port, config.bind, () => {
    console.log(
      `runstate-local listening on ${config.bind}:${config.port} — store ${config.storeRoot}, controller ${config.controller.host}`,
    );
    if (config.token === "") {
      console.warn(
        "[runstate-local] WARNING: RUNSTATE_TOKEN is empty, so every route is open. " +
          "This service holds controller credentials and can write to the firewall. Set a token.",
      );
    }
  });
}
