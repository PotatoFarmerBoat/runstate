export type ChangeType = "added" | "modified" | "deleted";
export type Severity = "critical" | "warning" | "info";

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

export interface SemanticChange extends RawChange {
  semanticDescription: string;
  severity: Severity;
}

export interface EndpointDiff {
  endpoint: string;
  changes: RawChange[];
}

export interface SemanticEndpointDiff {
  endpoint: string;
  changes: SemanticChange[];
}

export interface DiffResult {
  host: string;
  site: string;
  previousPolledAt: string;
  currentPolledAt: string;
  endpointDiffs: EndpointDiff[];
  hasChanges: boolean;
}

export interface SemanticDiffResult extends Omit<DiffResult, "endpointDiffs"> {
  endpointDiffs: SemanticEndpointDiff[];
}
