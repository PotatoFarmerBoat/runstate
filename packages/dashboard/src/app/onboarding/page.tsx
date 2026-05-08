"use client";

import { useState } from "react";
import ProfileStep from "./steps/ProfileStep";
import ConnectControllerStep from "./steps/ConnectControllerStep";
import CompleteStep from "./steps/CompleteStep";

const STEPS = [
  { id: "profile", label: "Your details" },
  { id: "controller", label: "Connect controller" },
  { id: "complete", label: "Ready" },
] as const;

type StepId = (typeof STEPS)[number]["id"];

export default function OnboardingPage() {
  const [currentStep, setCurrentStep] = useState<StepId>("profile");

  const stepIndex = STEPS.findIndex((s) => s.id === currentStep);

  return (
    <div className="min-h-screen bg-[#0A0F1A] flex flex-col">
      {/* Header */}
      <header className="border-b border-[#1E2D3D] px-6 py-4">
        <span className="text-white font-semibold tracking-tight">RunState</span>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          {/* Step indicator */}
          <div className="flex items-center gap-0 mb-8">
            {STEPS.map((step, i) => (
              <div key={step.id} className="flex items-center flex-1 last:flex-none">
                <div className="flex flex-col items-center">
                  <div
                    className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-medium transition-colors ${
                      i < stepIndex
                        ? "bg-[#006FFF] border-[#006FFF] text-white"
                        : i === stepIndex
                        ? "bg-transparent border-[#006FFF] text-[#006FFF]"
                        : "bg-transparent border-[#1E2D3D] text-[#4A5568]"
                    }`}
                  >
                    {i < stepIndex ? (
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      i + 1
                    )}
                  </div>
                  <span
                    className={`text-xs mt-1.5 whitespace-nowrap ${
                      i === stepIndex ? "text-white" : "text-[#4A5568]"
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
                {i < STEPS.length - 1 && (
                  <div
                    className={`h-px flex-1 mx-2 mb-5 transition-colors ${
                      i < stepIndex ? "bg-[#006FFF]" : "bg-[#1E2D3D]"
                    }`}
                  />
                )}
              </div>
            ))}
          </div>

          {/* Card */}
          <div className="bg-[#0D1525] border border-[#1E2D3D] rounded-lg p-6">
            {currentStep === "profile" && (
              <>
                <h1 className="text-base font-semibold text-white mb-1">Your details</h1>
                <p className="text-sm text-[#8B9AAB] mb-6">
                  Tell us about you and your company.
                </p>
                <ProfileStep onComplete={() => setCurrentStep("controller")} />
              </>
            )}
            {currentStep === "controller" && (
              <>
                <h1 className="text-base font-semibold text-white mb-1">Connect your first controller</h1>
                <p className="text-sm text-[#8B9AAB] mb-6">
                  Add a UniFi Network Application. RunState will start monitoring configuration changes automatically.
                </p>
                <ConnectControllerStep onComplete={() => setCurrentStep("complete")} />
              </>
            )}
            {currentStep === "complete" && <CompleteStep />}
          </div>
        </div>
      </main>
    </div>
  );
}
