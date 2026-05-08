"use client";

import { useState } from "react";

interface Props {
  onComplete: () => void;
}

export default function ProfileStep({ onComplete }: Props) {
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/onboarding/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, companyName, phone }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Something went wrong");
        return;
      }
      onComplete();
    } catch {
      setError("Network error — please try again");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="block text-xs font-medium text-[#8B9AAB] uppercase tracking-wider mb-1.5">
          Full name
        </label>
        <input
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Jane Smith"
          required
          className="w-full bg-[#0D1117] border border-[#1E2D3D] rounded text-sm text-white placeholder-[#4A5568] px-3 py-2.5 focus:outline-none focus:border-[#006FFF] transition-colors"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-[#8B9AAB] uppercase tracking-wider mb-1.5">
          Company name
        </label>
        <input
          type="text"
          value={companyName}
          onChange={(e) => setCompanyName(e.target.value)}
          placeholder="Acme IT Services"
          required
          className="w-full bg-[#0D1117] border border-[#1E2D3D] rounded text-sm text-white placeholder-[#4A5568] px-3 py-2.5 focus:outline-none focus:border-[#006FFF] transition-colors"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-[#8B9AAB] uppercase tracking-wider mb-1.5">
          Phone number
        </label>
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+61 4xx xxx xxx"
          required
          className="w-full bg-[#0D1117] border border-[#1E2D3D] rounded text-sm text-white placeholder-[#4A5568] px-3 py-2.5 focus:outline-none focus:border-[#006FFF] transition-colors"
        />
      </div>
      {error && (
        <p className="text-xs text-red-400 bg-red-900/20 border border-red-800/40 rounded px-3 py-2">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={loading}
        className="w-full bg-[#006FFF] hover:bg-[#0060E0] disabled:opacity-50 text-white text-sm font-medium py-2.5 rounded transition-colors"
      >
        {loading ? "Saving…" : "Continue"}
      </button>
    </form>
  );
}
