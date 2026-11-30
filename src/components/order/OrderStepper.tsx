"use client";

import React from "react";
import { Check, Sparkles, Sliders, Truck, User, FileText, CreditCard, CheckCircle2 } from "lucide-react";
import { useOrderWizard } from "./OrderWizardContext";

const WIZARD_STEPS = [
  { step: 1, label: "Layanan", icon: Sparkles },
  { step: 2, label: "Detail", icon: Sliders },
  { step: 3, label: "Pengambilan", icon: Truck },
  { step: 4, label: "Data Diri", icon: User },
  { step: 5, label: "Ringkasan", icon: FileText },
  { step: 6, label: "Bayar", icon: CreditCard },
];

export default function OrderStepper() {
  const { currentStep, goToStep } = useOrderWizard();

  // If in confirmation step (Step 7), display completed banner
  if (currentStep === 7) {
    return (
      <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <div>
            <strong className="font-bold text-emerald-950 block">Pemesanan Berhasil Terdaftar!</strong>
            <span className="text-emerald-700">Nomor nota dan ringkasan pesanan telah dibuat.</span>
          </div>
        </div>
        <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-200 text-emerald-900">
          SELESAI (7/7)
        </span>
      </div>
    );
  }

  return (
    <div className="mb-8">
      {/* Mobile Stepper Header: Compact progress bar & current step title */}
      <div className="sm:hidden mb-4 p-3.5 rounded-xl bg-white border border-[#e2e2dc] shadow-xs">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="font-mono text-[11px] text-[#64748b]">
            Langkah <strong className="text-[#0f172a] font-bold">{currentStep}</strong> dari 6
          </span>
          <span className="font-bold text-[#0f172a] uppercase tracking-wider text-[11px]">
            {WIZARD_STEPS[currentStep - 1]?.label || "Pemesanan"}
          </span>
        </div>
        {/* Progress bar line */}
        <div className="w-full h-2 rounded-full bg-[#f1f1ee] overflow-hidden">
          <div
            className="h-full bg-[#0f172a] transition-all duration-300 rounded-full"
            style={{ width: `${(currentStep / 6) * 100}%` }}
          />
        </div>
      </div>

      {/* Desktop & Tablet Stepper: Interactive step nodes */}
      <div className="hidden sm:block">
        <div className="relative flex items-center justify-between">
          {/* Background Connecting Line */}
          <div className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-0.5 bg-[#e2e2dc] -z-0" />

          {WIZARD_STEPS.map((s) => {
            const isCompleted = currentStep > s.step;
            const isCurrent = currentStep === s.step;
            const canNavigate = s.step < currentStep;
            const Icon = s.icon;

            return (
              <div key={s.step} className="relative z-10 flex flex-col items-center">
                <button
                  type="button"
                  onClick={() => canNavigate && goToStep(s.step)}
                  disabled={!canNavigate}
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-mono text-xs font-bold transition-all shadow-xs ${
                    isCurrent
                      ? "bg-[#0f172a] text-white ring-4 ring-[#0f172a]/15 scale-105"
                      : isCompleted
                      ? "bg-emerald-600 text-white cursor-pointer hover:bg-emerald-700"
                      : "bg-white text-[#94a3b8] border border-[#dcdcd6] cursor-not-allowed"
                  }`}
                  title={canNavigate ? `Kembali ke langkah ${s.label}` : s.label}
                >
                  {isCompleted ? <Check className="w-4 h-4 stroke-[3]" /> : <Icon className="w-4 h-4" />}
                </button>
                <span
                  className={`mt-2 text-xs transition-colors ${
                    isCurrent
                      ? "font-bold text-[#0f172a]"
                      : isCompleted
                      ? "font-medium text-emerald-800"
                      : "text-[#94a3b8]"
                  }`}
                >
                  {s.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
