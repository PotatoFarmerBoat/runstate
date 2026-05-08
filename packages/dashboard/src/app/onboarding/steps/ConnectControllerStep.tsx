"use client";

import { useState } from "react";

interface Props {
  onComplete: () => void;
}

type TestState = "idle" | "testing" | "success" | "failed";

export default function ConnectControllerStep({ onComplete }: Props) {
  const [displayName, setDisplayName] = useState("");
  const [host, setHost] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [testState, setTestState] = useState<TestState>("idle");
  const [testError, setTestError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (testState !== "success") return;
    setSaveError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/onboarding/add-controller", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName, host, username, password }),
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

  const fieldsComplete = host.trim() && username.trim() && password.trim();

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="block text-xs font-medium text-[#8B9AAB] uppercase tracking-wider mb-1.5">
          Controller name
        </label>
        <input
          type="text"
          value={displayName}
          onChange={(e) => { setDisplayName(e.target.value); setTestState("idle"); }}
          placeholder="Production — Sydney"
          required
          className="w-full bg-[#0D1117] border border-[#1E2D3D] rounded text-sm text-white placeholder-[#4A5568] px-3 py-2.5 focus:outline-none focus:border-[#006FFF] transition-colors"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-[#8B9AAB] uppercase tracking-wider mb-1.5">
          Controller URL
        </label>
        <input
          type="url"
          value={host}
          onChange={(e) => { setHost(e.target.value); setTestState("idle"); }}
          placeholder="https://unifi.yourdomain.com"
          required
          className="w-full bg-[#0D1117] border border-[#1E2D3D] rounded text-sm text-white placeholder-[#4A5568] px-3 py-2.5 focus:outline-none focus:border-[#006FFF] transition-colors"
        />
        <p className="text-xs text-[#4A5568] mt-1">
          Self-hosted UniFi Network Application on a public server. UDM behind NAT is not supported in this version.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-[#8B9AAB] uppercase tracking-wider mb-1.5">
            Username
          </label>
          <input
            type="text"
            value={username}
            onChange={(e) => { setUsername(e.target.value); setTestState("idle"); }}
            placeholder="admin"
            required
            autoComplete="off"
            className="w-full bg-[#0D1117] border border-[#1E2D3D] rounded text-sm text-white placeholder-[#4A5568] px-3 py-2.5 focus:outline-none focus:border-[#006FFF] transition-colors"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#8B9AAB] uppercase tracking-wider mb-1.5">
            Password
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setTestState("idle"); }}
            placeholder="••••••••"
            required
            autoComplete="new-password"
            className="w-full bg-[#0D1117] border border-[#1E2D3D] rounded text-sm text-white placeholder-[#4A5568] px-3 py-2.5 focus:outline-none focus:border-[#006FFF] transition-colors"
          />
        </div>
      </div>

      {/* Connection test */}
      <div className="border border-[#1E2D3D] rounded p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[#8B9AAB] uppercase tracking-wider">
            Connection test
          </span>
          {testState === "success" && (
            <span className="flex items-center gap-1.5 text-xs text-green-400">
              <span className="w-2 h-2 rounded-full bg-green-400 inline-block" />
              Connected
            </span>
          )}
          {testState === "failed" && (
            <span className="flex items-center gap-1.5 text-xs text-red-400">
              <span className="w-2 h-2 rounded-full bg-red-400 inline-block" />
              Failed
            </span>
          )}
          {testState === "testing" && (
            <span className="flex items-center gap-1.5 text-xs text-[#8B9AAB]">
              <span className="w-2 h-2 rounded-full bg-yellow-400 inline-block animate-pulse" />
              Testing…
            </span>
          )}
        </div>
        {testError && (
          <p className="text-xs text-red-400">{testError}</p>
        )}
        <button
          type="button"
          onClick={handleTest}
          disabled={!fieldsComplete || testState === "testing"}
          className="w-full border border-[#006FFF] text-[#006FFF] hover:bg-[#006FFF]/10 disabled:opacity-40 disabled:cursor-not-allowed text-sm font-medium py-2 rounded transition-colors"
        >
          {testState === "testing" ? "Testing connection…" : "Test connection"}
        </button>
      </div>

      {saveError && (
        <p className="text-xs text-red-400 bg-red-900/20 border border-red-800/40 rounded px-3 py-2">
          {saveError}
        </p>
      )}

      <button
        type="submit"
        disabled={testState !== "success" || !displayName.trim() || saving}
        className="w-full bg-[#006FFF] hover:bg-[#0060E0] disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-medium py-2.5 rounded transition-colors"
      >
        {saving ? "Saving…" : "Add controller"}
      </button>
      {testState !== "success" && (
        <p className="text-xs text-center text-[#4A5568]">
          Test connection before adding
        </p>
      )}
    </form>
  );
}
