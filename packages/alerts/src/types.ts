export interface SlackAlertPayload {
  webhookUrl: string;
  severity: "critical" | "warning";
  semanticDescription: string;
  controllerHost: string;
  endpoint: string;
  objectName: string | undefined;
  changeType: string;
  detectedAt: Date;
}
