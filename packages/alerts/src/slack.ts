import type { SlackAlertPayload } from "./types.js";

const SEVERITY_COLOR: Record<string, string> = {
  critical: "#E01E5A",
  warning:  "#ECB22E",
};

const SEVERITY_LABEL: Record<string, string> = {
  critical: "🔴 CRITICAL",
  warning:  "🟡 WARNING",
};

const CHANGE_TYPE_LABEL: Record<string, string> = {
  added:    "Added",
  modified: "Modified",
  deleted:  "Deleted",
};

export async function sendSlackAlert(payload: SlackAlertPayload): Promise<void> {
  const { webhookUrl, severity, semanticDescription, controllerHost, endpoint, objectName, changeType, detectedAt } = payload;

  const body = {
    attachments: [
      {
        color: SEVERITY_COLOR[severity] ?? "#808080",
        blocks: [
          {
            type: "section",
            text: {
              type: "mrkdwn",
              text: `*${SEVERITY_LABEL[severity] ?? severity.toUpperCase()} — Config change detected*\n${controllerHost}`,
            },
          },
          {
            type: "section",
            text: {
              type: "mrkdwn",
              text: semanticDescription,
            },
          },
          {
            type: "section",
            fields: [
              { type: "mrkdwn", text: `*Endpoint:*\n${endpoint}` },
              { type: "mrkdwn", text: `*Change:*\n${CHANGE_TYPE_LABEL[changeType] ?? changeType}` },
              ...(objectName ? [{ type: "mrkdwn", text: `*Object:*\n${objectName}` }] : []),
              { type: "mrkdwn", text: `*Detected:*\n<!date^${Math.floor(detectedAt.getTime() / 1000)}^{date_short_pretty} at {time}|${detectedAt.toISOString()}>` },
            ],
          },
        ],
      },
    ],
  };

  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`Slack webhook returned ${response.status}: ${await response.text()}`);
  }
}
