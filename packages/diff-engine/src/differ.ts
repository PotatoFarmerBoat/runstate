import type { PollResult } from "@unifi-config-guard/connector";
import type { ChangeType, DiffResult, EndpointDiff, RawChange } from "./types.js";

function extractId(obj: unknown): string | undefined {
  if (typeof obj !== "object" || obj === null) return undefined;
  const id = (obj as Record<string, unknown>)["_id"];
  return typeof id === "string" && id.length > 0 ? id : undefined;
}

function extractName(obj: unknown): string | undefined {
  if (typeof obj !== "object" || obj === null) return undefined;
  const record = obj as Record<string, unknown>;
  for (const field of ["name", "key", "hostname", "mac"]) {
    const val = record[field];
    if (typeof val === "string" && val.length > 0) return val;
  }
  return undefined;
}

function buildObjectMap(objects: unknown[]): Map<string, unknown> {
  const map = new Map<string, unknown>();
  for (const obj of objects) {
    const id = extractId(obj);
    if (id !== undefined) map.set(id, obj);
  }
  return map;
}

function getChangedFields(
  before: Record<string, unknown>,
  after: Record<string, unknown>
): string[] {
  const allKeys = new Set([...Object.keys(before), ...Object.keys(after)]);
  const changed: string[] = [];
  for (const key of allKeys) {
    if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) {
      changed.push(key);
    }
  }
  return changed;
}

function extractFieldValues(
  obj: unknown,
  fields: string[]
): Record<string, unknown> {
  if (typeof obj !== "object" || obj === null) return {};
  const record = obj as Record<string, unknown>;
  const result: Record<string, unknown> = {};
  for (const field of fields) {
    result[field] = record[field];
  }
  return result;
}

function diffEndpoint(previous: unknown[], current: unknown[]): RawChange[] {
  const prevMap = buildObjectMap(previous);
  const currMap = buildObjectMap(current);
  const changes: RawChange[] = [];

  for (const [id, currObj] of currMap) {
    const prevObj = prevMap.get(id);

    if (prevObj === undefined) {
      changes.push(makeChange("added", id, currObj, null, currObj));
    } else if (JSON.stringify(prevObj) !== JSON.stringify(currObj)) {
      const prevRecord = prevObj as Record<string, unknown>;
      const currRecord = currObj as Record<string, unknown>;
      const changedFields = getChangedFields(prevRecord, currRecord);
      changes.push({
        type: "modified",
        objectId: id,
        objectName: extractName(currObj),
        before: prevObj,
        after: currObj,
        changedFields,
        beforeValues: extractFieldValues(prevObj, changedFields),
        afterValues: extractFieldValues(currObj, changedFields),
      });
    }
  }

  for (const [id, prevObj] of prevMap) {
    if (!currMap.has(id)) {
      changes.push(makeChange("deleted", id, prevObj, prevObj, null));
    }
  }

  return changes;
}

function makeChange(
  type: ChangeType,
  id: string,
  nameSource: unknown,
  before: unknown,
  after: unknown
): RawChange {
  return {
    type,
    objectId: id,
    objectName: extractName(nameSource),
    before,
    after,
    changedFields: [],
    beforeValues: before !== null && typeof before === "object"
      ? (before as Record<string, unknown>)
      : {},
    afterValues: after !== null && typeof after === "object"
      ? (after as Record<string, unknown>)
      : {},
  };
}

export function diffPollResults(
  previous: PollResult,
  current: PollResult
): DiffResult {
  const endpointDiffs: EndpointDiff[] = [];

  const allEndpoints = new Set([
    ...Object.keys(previous.endpoints),
    ...Object.keys(current.endpoints),
  ]);

  for (const endpoint of allEndpoints) {
    const prevData = previous.endpoints[endpoint]?.data ?? [];
    const currData = current.endpoints[endpoint]?.data ?? [];
    const changes = diffEndpoint(prevData, currData);
    if (changes.length > 0) {
      endpointDiffs.push({ endpoint, changes });
    }
  }

  return {
    host: current.host,
    site: current.site,
    previousPolledAt: previous.polledAt,
    currentPolledAt: current.polledAt,
    endpointDiffs,
    hasChanges: endpointDiffs.length > 0,
  };
}
