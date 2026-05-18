// Source of truth for endpoint LIST: packages/connector/src/endpoints.ts PHASE1_ENDPOINTS.
// Derived — update there first. This file owns the per-endpoint SEMANTIC schema
// (severity classifications, object-id keys, sensitive-field masks), which is endpoint-specific
// behaviour rather than a list duplication. The endpoint cases below must stay in sync with the master.

import type { DiffResult, RawChange, SemanticChange, SemanticDiffResult, SemanticEndpointDiff, Severity } from "./types.js";

// Config fields on /stat/device that are worth alerting on.
// Everything else (uptime, bytes, signal stats, etc.) is operational noise.
const DEVICE_CONFIG_FIELDS = new Set([
  "name", "hostname", "adopted", "version", "disabled",
  "ip", "model", "type", "config_network",
]);

interface EndpointSchema {
  objectType: string;
  severity: Severity;
  sensitiveFields?: ReadonlySet<string>;
  filterChange?: (change: RawChange) => boolean;
}

const SCHEMAS: Record<string, EndpointSchema> = {
  "/rest/firewallrule": {
    objectType: "Firewall rule",
    severity: "critical",
  },
  "/rest/firewallgroup": {
    objectType: "Firewall group",
    severity: "critical",
  },
  "/rest/wlanconf": {
    objectType: "SSID",
    severity: "warning",
    sensitiveFields: new Set(["x_passphrase"]),
  },
  "/rest/networkconf": {
    objectType: "Network",
    severity: "warning",
  },
  "/rest/routing": {
    objectType: "Static route",
    severity: "warning",
  },
  "/rest/portconf": {
    objectType: "Port profile",
    severity: "warning",
  },
  "/rest/setting": {
    objectType: "Site setting",
    severity: "warning",
  },
  "/stat/device": {
    objectType: "Device",
    severity: "info",
    filterChange: (change) => {
      if (change.type !== "modified") return true;
      return change.changedFields.some((f) => DEVICE_CONFIG_FIELDS.has(f));
    },
  },
};

const DEFAULT_SCHEMA: EndpointSchema = { objectType: "Object", severity: "info" };

function buildDescription(change: RawChange, schema: EndpointSchema): string {
  const name = change.objectName ?? change.objectId;
  const label = schema.objectType;
  const sensitive = schema.sensitiveFields ?? new Set<string>();

  if (change.type === "added") return `${label} '${name}' added`;
  if (change.type === "deleted") return `${label} '${name}' deleted`;

  const parts = change.changedFields
    .filter((f) => f !== "_id")
    .map((field) => {
      if (sensitive.has(field)) return `${field} changed`;
      const before = JSON.stringify(change.beforeValues[field] ?? null);
      const after = JSON.stringify(change.afterValues[field] ?? null);
      return `${field}: ${before} → ${after}`;
    });

  const summary =
    parts.length === 0
      ? "modified"
      : parts.slice(0, 3).join(", ") +
        (parts.length > 3 ? ` (+${parts.length - 3} more)` : "");

  return `${label} '${name}' — ${summary}`;
}

export function enrichWithSemantics(diffResult: DiffResult): SemanticDiffResult {
  const endpointDiffs: SemanticEndpointDiff[] = [];

  for (const endpointDiff of diffResult.endpointDiffs) {
    const schema = SCHEMAS[endpointDiff.endpoint] ?? DEFAULT_SCHEMA;
    const semanticChanges: SemanticChange[] = [];

    for (const change of endpointDiff.changes) {
      if (schema.filterChange !== undefined && !schema.filterChange(change)) {
        continue;
      }
      semanticChanges.push({
        ...change,
        semanticDescription: buildDescription(change, schema),
        severity: schema.severity,
      });
    }

    if (semanticChanges.length > 0) {
      endpointDiffs.push({ endpoint: endpointDiff.endpoint, changes: semanticChanges });
    }
  }

  return {
    ...diffResult,
    endpointDiffs,
    hasChanges: endpointDiffs.length > 0,
  };
}
