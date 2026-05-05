export interface StorageConfig {
  blobConnectionString: string;
  pgConnectionString: string;
  /** Retention in days — drives expires_at on snapshots */
  retentionDays: number;
}

export interface SnapshotRecord {
  id: string;
  controllerId: string;
  clientSiteId: string;
  mspTenantId: string;
  endpoint: string;
  capturedAt: Date;
  blobPath: string;
  payloadHash: string;
  isChangeTriggered: boolean;
  expiresAt: Date;
}

export interface ChangeEventRecord {
  controllerId: string;
  clientSiteId: string;
  mspTenantId: string;
  endpoint: string;
  detectedAt: Date;
  snapshotBeforeId: string | undefined;
  snapshotAfterId: string | undefined;
  semanticDescription: string;
  severity: string;
  objectName: string | undefined;
  objectId: string;
  changeType: string;
  changedFields: string[];
  beforeValues: Record<string, unknown>;
  afterValues: Record<string, unknown>;
}
