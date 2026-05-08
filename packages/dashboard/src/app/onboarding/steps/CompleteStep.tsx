"use client";

import { useRouter } from "next/navigation";

export default function CompleteStep() {
  const router = useRouter();

  return (
    <div className="text-center space-y-6">
      <div className="flex justify-center">
        <div className="w-14 h-14 rounded-full bg-green-900/30 border border-green-700/50 flex items-center justify-center">
          <svg className="w-7 h-7 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
      </div>
      <div className="space-y-2">
        <p className="text-white font-medium">Controller connected</p>
        <p className="text-sm text-[#8B9AAB]">
          RunState will start monitoring your controller. Configuration changes will appear in your dashboard within the next polling cycle (up to 15 minutes).
        </p>
      </div>
      <button
        onClick={() => router.push("/dashboard")}
        className="w-full bg-[#006FFF] hover:bg-[#0060E0] text-white text-sm font-medium py-2.5 rounded transition-colors"
      >
        Go to dashboard
      </button>
    </div>
  );
}
