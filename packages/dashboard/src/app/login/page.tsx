"use client";

import { signIn } from "next-auth/react";

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 w-full max-w-sm text-center">
        <h1 className="text-2xl font-semibold text-gray-900 mb-2">RunState</h1>
        <p className="text-sm text-gray-500 mb-8">Network configuration management</p>
        <button
          onClick={() => signIn("azure-ad", { callbackUrl: "/dashboard" })}
          className="w-full bg-blue-600 text-white rounded-md px-4 py-2.5 text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          Sign in with Microsoft
        </button>
      </div>
    </div>
  );
}
