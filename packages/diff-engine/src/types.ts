export type ChangeType = "added" | "modified" | "deleted";

export interface RawChange {
  type: ChangeType;
  objectId: string;
  objectName: string | undefined;
  before: unknown;
  after: unknown;
  changedFields: string[];
  beforeValues: Record<string, unknown>;
  afterValues: Record<string, unknown>;
}

export interface EndpointDiff {
  endpoint: string;
  changes: RawChange[];
}

export interface DiffResult {
  host: string;
  site: string;
  previousPolledAt: string;
  currentPolledAt: string;
  endpointDiffs: EndpointDiff[];
  hasChanges: boolean;
}
