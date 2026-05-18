import { app, type HttpRequest, type HttpResponseInit, type InvocationContext } from "@azure/functions";
import { resolveAgentToken } from "../agentDb.js";
import { completeCommand } from "../agentCommandsDb.js";

interface ResultBody {
  commandId: string;
  success: boolean;
  errors?: string[];
  result?: Record<string, unknown>;
}

// Source of truth: packages/agent/src/constants.ts AGENT_COMMAND_RESULT_PATH ("/api/agent/commands/result").
// Azure Functions framework prepends /api/, so route literal is "agent/commands/result" (no leading slash).
// Derived — update there first.
app.http("agentCommandResult", {
  methods: ["POST"],
  authLevel: "anonymous",
  route: "agent/commands/result",
  handler: async (req: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> => {
    const authHeader = req.headers.get("authorization") ?? "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!token) {
      return { status: 401, jsonBody: { error: "Missing Bearer token" } };
    }

    const controller = await resolveAgentToken(token);
    if (!controller) {
      return { status: 401, jsonBody: { error: "Invalid agent token" } };
    }

    let body: ResultBody;
    try {
      body = await req.json() as ResultBody;
    } catch {
      return { status: 400, jsonBody: { error: "Invalid JSON body" } };
    }

    if (!body.commandId || typeof body.success !== "boolean") {
      return { status: 400, jsonBody: { error: "Missing commandId or success" } };
    }

    const resultPayload = body.result ?? { errors: body.errors ?? [] };
    const updated = await completeCommand(
      body.commandId,
      controller.controllerId,
      body.success,
      resultPayload
    );

    if (!updated) {
      return { status: 404, jsonBody: { error: "Command not found for this controller" } };
    }

    context.log(`agentCommandResult: command ${body.commandId} ${body.success ? "completed" : "failed"}`);
    return { status: 200, jsonBody: { received: true } };
  },
});
