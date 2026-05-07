export interface RestoreConfig {
  credentials: {
    host: string;
    username: string;
    password: string;
    site?: string;
  };
  blobConnectionString: string;
  pgConnectionString: string;
  containerName: string;
  controllerId: string;
  clientSiteId: string;
  mspTenantId: string;
}

/**
 * A single object that will be created, updated, or deleted during restore.
 */
export interface RestoreUpdateItem {
  action: "create" | "update" | "delete";
  objectId: string;
  objectName: string;
  /** Endpoint this object belongs to */
  endpoint: string;
  /** For settings: the setting key (e.g. "ntp") */
  settingKey?: string;
  /** Fields that differ between snapshot and current state */
  changedFields: string[];
  /** Fields in this object that are considered sensitive (passwords, keys) */
  sensitiveFields: string[];
}

/**
 * Warning shown in preview when an endpoint has not been tested with a live
 * design partner controller. Shown prominently so the operator can decide
 * whether to proceed.
 */
export interface UntestedEndpointWarning {
  endpoint: string;
  message: string;
}

/**
 * Preview of what an endpoint restore will do, before any writes are made.
 * Show this to the operator and require confirmation before calling applyEndpointRestore.
 */
export interface RestorePreview {
  snapshotId: string;
  endpoint: string;
  capturedAt: string;
  /** Objects to create (in snapshot, not in current state) */
  toCreate: RestoreUpdateItem[];
  /** Objects to update (exist in both, values differ) */
  toUpdate: RestoreUpdateItem[];
  /** Objects to delete (in current state, not in snapshot) */
  toDelete: RestoreUpdateItem[];
  /** True when there are zero differences — nothing to restore */
  noChanges: boolean;
  /** Set when this endpoint's write behaviour has not been empirically verified */
  untestedEndpoint: boolean;
  untestedWarning?: UntestedEndpointWarning;
}

export type RestoreStatus = "success" | "partial" | "failed";

export interface RestoreResultItem {
  action: "create" | "update" | "delete";
  objectId: string;
  objectName: string;
  status: "ok" | "error";
  error?: string;
}

export interface RestoreResult {
  status: RestoreStatus;
  endpoint: string;
  snapshotId: string;
  autoSnapshotId: string;
  items: RestoreResultItem[];
  errors: string[];
}
