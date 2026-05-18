"use client";

import { useState } from "react";
import { buildAgentInstallCommand } from "@/lib/agent";

interface Props {
  onComplete: () => void;
}

type ConnectionType = "direct" | "agent";
type TestState = "idle" | "testing" | "success" | "failed";
type AgentState = "idle" | "generating" | "ready" | "error";

export default function ConnectControllerStep({ onComplete }: Props) {
  const [connectionType, setConnectionType] = useState<ConnectionType>("direct");

  // Direct path state
  const [displayName, setDisplayName] = useState("");
  const [host, setHost] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [testState, setTestState] = useState<TestState>("idle");
  const [testError, setTestError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Agent path state
  const [agentDisplayName, setAgentDisplayName] = useState("");
  const [agentControllerUrl, setAgentControllerUrl] = useState("");
  const [agentState, setAgentState] = useState<AgentState>("idle");
  const [agentToken, setAgentToken] = useState<string | null>(null);
  const [agentError, setAgentError] = useState<string | null>(null);
  const [agentPolling, setAgentPolling] = useState(false);

  async function handleTest() {
    setTestState("testing");
    setTestError(null);
    try {
      const res = await fetch("/api/onboarding/test-connection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ host, username, password }),
      });
      const data = (await res.json()) as { success: boolean; error?: string };
      if (data.success) {
        setTestState("success");
      } else {
        setTestState("failed");
        setTestError(data.error ?? "Connection failed");
      }
    } catch {
      setTestState("failed");
      setTestError("Network error — please try again");
    }
  }

  async function handleDirectSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (testState !== "success") return;
    setSaveError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/onboarding/add-controller", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName, host, username, password, connectionType: "direct" }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setSaveError(data.error ?? "Failed to save controller");
        return;
      }
      onComplete();
    } catch {
      setSaveError("Network error — please try again");
    } finally {
      setSaving(false);
    }
  }

  async function handleGenerateToken() {
    setAgentState("generating");
    setAgentError(null);
    try {
      const res = await fetch("/api/onboarding/add-controller", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: agentDisplayName,
          host: agentControllerUrl,
          connectionType: "agent",
        }),
      });
      const data = (await res.json()) as { agentToken?: string; controllerId?: string; error?: string };
      if (!res.ok || !data.agentToken || !data.controllerId) {
        setAgentState("error");
        setAgentError(data.error ?? "Failed to generate token");
        return;
      }
      setAgentToken(data.agentToken);
      setAgentState("ready");
      startAgentPolling(data.controllerId);
    } catch {
      setAgentState("error");
      setAgentError("Network error — please try again");
    }
  }

  function startAgentPolling(cid: string) {
    setAgentPolling(true);
    const deadline = Date.now() + 5 * 60 * 1000;
    const interval = setInterval(async () => {
      if (Date.now() > deadline) {
        clearInterval(interval);
        setAgentPolling(false);
        return;
      }
      try {
        const res = await fetch(`/api/onboarding/agent-status?controllerId=${cid}`);
        const data = (await res.json()) as { connected: boolean };
        if (data.connected) {
          clearInterval(interval);
          setAgentPolling(false);
          onComplete();
        }
      } catch {
        // ignore transient errors, keep polling
      }
    }, 5000);
  }

  const agentFieldsComplete = agentDisplayName.trim() && agentControllerUrl.trim();

  return (
    <div>
      <div className="flex rounded border border-[#1E2D3D] mb-6 overflow-hidden">
        {(["direct", "agent"] as ConnectionType[]).map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => setConnectionType(type)}
            className={`flex-1 py-2 text-sm font-medium transition-colors ${
              connectionType === type
                ? "bg-[#006FFF] text-white"
                : "bg-transparent text-[#8B9AAB] hover:text-white"
            }`}
          >
            {type === "direct" ? "Direct (public URL)" : "Agent (behind NAT)"}
          </button>
        ))}
      </div>

      {connectionType === "direct" && (
        <form onSubmit={handleDirectSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-medium text-[#8B9AAB] uppercase tracking-wider mb-1.5">
              Controller name
            </label>
            <input type="text" value={displayName}
              onChange={(e) => { setDisplayName(e.target.value); setTestState("idle"); }}
              placeholder="Production — Sydney" required
              className="w-full bg-[#0D1117] border border-[#1E2D3D] rounded text-sm text-white placeholder-[#4A5568] px-3 py-2.5 focus:outline-none focus:border-[#006FFF] transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#8B9AAB] uppercase tracking-wider mb-1.5">
              Controller URL
            </label>
            <input type="url" value={host}
              onChange={(e) => { setHost(e.target.value); setTestState("idle"); }}
              placeholder="https://unifi.yourdomain.com" required
              className="w-full bg-[#0D1117] border border-[#1E2D3D] rounded text-sm text-white placeholder-[#4A5568] px-3 py-2.5 focus:outline-none focus:border-[#006FFF] transition-colors"
            />
            <p className="text-xs text-[#4A5568] mt-1">Self-hosted UniFi Network Application on a public server.</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#8B9AAB] uppercase tracking-wider mb-1.5">Username</label>
              <input type="text" value={username}
                onChange={(e) => { setUsername(e.target.value); setTestState("idle"); }}
                placeholder="admin" required autoComplete="off"
                className="w-full bg-[#0D1117] border border-[#1E2D3D] rounded text-sm text-white placeholder-[#4A5568] px-3 py-2.5 focus:outline-none focus:border-[#006FFF] transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#8B9AAB] uppercase tracking-wider mb-1.5">Password</label>
              <input type="password" value={password}
                onChange={(e) => { setPassword(e.target.value); setTestState("idle"); }}
                placeholder="••••••••" required autoComplete="new-password"
                className="w-full bg-[#0D1117] border border-[#1E2D3D] rounded text-sm text-white placeholder-[#4A5568] px-3 py-2.5 focus:outline-none focus:border-[#006FFF] transition-colors"
              />
            </div>
          </div>
          <div className="border border-[#1E2D3D] rounded p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#8B9AAB] uppercase tracking-wider">Connection test</span>
              {testState === "success" && (
                <span className="flex items-center gap-1.5 text-xs text-green-400">
                  <span className="w-2 h-2 rounded-full bg-green-400 inline-block" />Connected
                </span>
              )}
              {testState === "failed" && (
                <span className="flex items-center gap-1.5 text-xs text-red-400">
                  <span className="w-2 h-2 rounded-full bg-red-400 inline-block" />Failed
                </span>
              )}
              {testState === "testing" && (
                <span className="flex items-center gap-1.5 text-xs text-[#8B9AAB]">
                  <span className="w-2 h-2 rounded-full bg-yellow-400 inline-block animate-pulse" />Testing…
                </span>
              )}
            </div>
            {testError && <p className="text-xs text-red-400">{testError}</p>}
            <button type="button" onClick={handleTest}
              disabled={!(host.trim() && username.trim() && password.trim()) || testState === "testing"}
              className="w-full border border-[#006FFF] text-[#006FFF] hover:bg-[#006FFF]/10 disabled:opacity-40 disabled:cursor-not-allowed text-sm font-medium py-2 rounded transition-colors">
              {testState === "testing" ? "Testing connection…" : "Test connection"}
            </button>
          </div>
          {saveError && (
            <p className="text-xs text-red-400 bg-red-900/20 border border-red-800/40 rounded px-3 py-2">{saveError}</p>
          )}
          <button type="submit" disabled={testState !== "success" || !displayName.trim() || saving}
            className="w-full bg-[#006FFF] hover:bg-[#0060E0] disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-medium py-2.5 rounded transition-colors">
            {saving ? "Saving…" : "Add controller"}
          </button>
          {testState !== "success" && (
            <p className="text-xs text-center text-[#4A5568]">Test connection before adding</p>
          )}
        </form>
      )}

      {connectionType === "agent" && (
        <div className="space-y-5">
          <p className="text-xs text-[#8B9AAB]">
            Install a lightweight agent on your local network. It polls the controller and ships data outbound — no inbound firewall rules required.
          </p>
          <div className="bg-[#0D1117] border border-[#1E2D3D] rounded p-4 space-y-2.5">
            {/* Source of truth: packages/agent/README.md §Pre-install. Derived — update there first. UX-preserved: full step list shown to users mid-wizard. */}
            <p className="text-xs font-medium text-white">Before you install — create a dedicated UniFi user</p>
            <ol className="text-xs text-[#8B9AAB] space-y-1.5 list-decimal list-inside">
              <li>Log in to your UniFi controller</li>
              <li>Go to <span className="text-white">Settings → Admins &amp; Users → Add Admin</span></li>
              <li>Set <span className="text-white">Role: Site Admin</span> (required for config API access)</li>
              <li>Use a dedicated username like <span className="text-white font-mono">runstate</span> — not your personal admin account</li>
              <li>Note the username and password — you will enter them during installation</li>
            </ol>
          </div>
          {agentState === "idle" && (
            <>
              <div>
                <label className="block text-xs font-medium text-[#8B9AAB] uppercase tracking-wider mb-1.5">Controller name</label>
                <input type="text" value={agentDisplayName} onChange={(e) => setAgentDisplayName(e.target.value)}
                  placeholder="Client Site — Melbourne"
                  className="w-full bg-[#0D1117] border border-[#1E2D3D] rounded text-sm text-white placeholder-[#4A5568] px-3 py-2.5 focus:outline-none focus:border-[#006FFF] transition-colors"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#8B9AAB] uppercase tracking-wider mb-1.5">Controller local IP or URL</label>
                <input type="text" value={agentControllerUrl} onChange={(e) => setAgentControllerUrl(e.target.value)}
                  placeholder="https://192.168.1.1"
                  className="w-full bg-[#0D1117] border border-[#1E2D3D] rounded text-sm text-white placeholder-[#4A5568] px-3 py-2.5 focus:outline-none focus:border-[#006FFF] transition-colors"
                />
              </div>
              {agentError && (
                <p className="text-xs text-red-400 bg-red-900/20 border border-red-800/40 rounded px-3 py-2">{agentError}</p>
              )}
              <button type="button" onClick={handleGenerateToken} disabled={!agentFieldsComplete}
                className="w-full bg-[#006FFF] hover:bg-[#0060E0] disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-medium py-2.5 rounded transition-colors">
                Generate install command
              </button>
            </>
          )}
          {agentState === "generating" && (
            <p className="text-sm text-[#8B9AAB] text-center py-4">Generating agent token…</p>
          )}
          {agentState === "ready" && agentToken && (
            <div className="space-y-4">
              <div className="border border-[#1E2D3D] rounded p-4 space-y-2">
                <p className="text-xs font-medium text-[#8B9AAB] uppercase tracking-wider">Run on a Linux server on your network</p>
                <pre className="text-xs text-white bg-[#0A0F1A] rounded p-3 overflow-x-auto whitespace-pre-wrap break-all">{buildAgentInstallCommand(agentToken, agentControllerUrl)}</pre>
                <p className="text-xs text-[#4A5568]">This token is shown once. Copy it now — it cannot be retrieved later. You will be prompted for your UniFi username and password.</p>
              </div>
              <div className="border border-[#1E2D3D] rounded p-4">
                <div className="flex items-center gap-2">
                  {agentPolling ? (
                    <><span className="w-2 h-2 rounded-full bg-yellow-400 inline-block animate-pulse" /><span className="text-xs text-[#8B9AAB]">Waiting for agent to connect…</span></>
                  ) : (
                    <><span className="w-2 h-2 rounded-full bg-[#4A5568] inline-block" /><span className="text-xs text-[#4A5568]">Polling timed out — install the agent and it will connect on its next poll.</span></>
                  )}
                </div>
              </div>
            </div>
          )}
          {agentState === "error" && (
            <p className="text-xs text-red-400 bg-red-900/20 border border-red-800/40 rounded px-3 py-2">{agentError}</p>
          )}
        </div>
      )}
    </div>
  );
}
