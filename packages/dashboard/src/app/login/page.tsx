"use client";

import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

function LoginForm() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") ?? "/dashboard";

  return (
    <div className="min-h-screen bg-[#0A0F1A] flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Logo / wordmark */}
        <div className="text-center mb-8">
          <span className="text-2xl font-semibold text-white tracking-tight">RunState</span>
          <p className="text-sm text-[#8B9AAB] mt-1">Network configuration management</p>
        </div>

        <div className="bg-[#0D1525] border border-[#1E2D3D] rounded-lg p-6 space-y-4">
          <button
            onClick={() => signIn("azure-ad", { callbackUrl })}
            className="w-full flex items-center justify-center gap-3 bg-[#006FFF] hover:bg-[#0060E0] text-white text-sm font-medium py-2.5 rounded transition-colors"
          >
            <MicrosoftIcon />
            Sign in with Microsoft
          </button>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-[#1E2D3D]" />
            <span className="text-xs text-[#4A5568]">or</span>
            <div className="flex-1 h-px bg-[#1E2D3D]" />
          </div>

          <button
            onClick={() =>
              signIn("azure-ad", {
                callbackUrl,
                // Entra External ID user flow sign-up prompt
                prompt: "create",
              })
            }
            className="w-full border border-[#1E2D3D] hover:border-[#006FFF] text-[#8B9AAB] hover:text-white text-sm font-medium py-2.5 rounded transition-colors"
          >
            Create an account
          </button>
        </div>

        <p className="text-center text-xs text-[#4A5568] mt-6">
          For MSPs managing UniFi infrastructure
        </p>
      </div>
    </div>
  );
}

function MicrosoftIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 21 21" fill="none">
      <rect x="1" y="1" width="9" height="9" fill="#F25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
      <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
      <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
    </svg>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
