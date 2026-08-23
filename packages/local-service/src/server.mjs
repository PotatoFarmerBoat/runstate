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
    });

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
        payload: { rules: state.rules, groups: state.groups ?? [] },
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
        payload: { rules, groups },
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

    const restoreMatch = path.match(/^\/api\/snapshots\/([A-Za-z0-9-]+)\/restore$/);
    if (method === "POST" && restoreMatch) {
      const result = await restoreSnapshot({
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
