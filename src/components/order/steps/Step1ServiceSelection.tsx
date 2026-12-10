"use client";

import React from "react";
import { Sparkles, Zap, Shirt, Scale, Clock, ArrowRight, ShieldCheck } from "lucide-react";
import { useOrderWizard, ServiceType, SpeedType } from "../OrderWizardContext";

const SERVICE_OPTIONS: {
  id: ServiceType;
  title: string;
  desc: string;
  icon: any;
  regulerPrice: string;
  badge?: string;
}[] = [
  {
    id: "cuci_setrika",
    title: "Cuci + Setrika",
    desc: "Pencucian higienis 1 mesin 1 klien + setrika uap boiler bertekanan.",
    icon: Sparkles,
    regulerPrice: "Mulai Rp 8.000/kg",
    badge: "Paling Populer",
  },
  {
    id: "cuci_kering",
    title: "Cuci Saja (Kering Lipat)",
    desc: "Cuci bersih, dikeringkan mesin panas, dan dilipat rapi bersegel.",
    icon: Scale,
    regulerPrice: "Mulai Rp 6.000/kg",
  },
  {
    id: "setrika",
    title: "Setrika Saja",
    desc: "Pakaian sudah dicuci sendiri, disetrika uap boiler halus dan wangi.",
    icon: Shirt,
    regulerPrice: "Mulai Rp 5.000/kg",
  },
  {
    id: "satuan",
    title: "Cuci Satuan",
    desc: "Perawatan khusus selimut, bed cover, jaket, sneakers, kemeja pesta.",
    icon: Shirt,
    regulerPrice: "Mulai Rp 15.000/pcs",
  },
  {
    id: "dry_clean",
    title: "Dry Clean",
    desc: "Pembersihan kimiawi ramah serat jas pria/wanita, kebaya, dan gaun.",
    icon: Sparkles,
    regulerPrice: "Mulai Rp 65.000/pcs",
    badge: "Premium",
  },
];

export default function Step1ServiceSelection() {
  const { draft, updateDraft, nextStep, selectedService, basePrice, estCompletionText, stepErrors } = useOrderWizard();

  const handleSelectType = (sType: ServiceType) => {
    updateDraft({ serviceType: sType });
  };

  const handleSelectSpeed = (speed: SpeedType) => {
    updateDraft({ speed });
  };

  return (
    <div className="space-y-6">
      {/* Step Header */}
      <div>
        <span className="font-mono text-xs uppercase tracking-wider text-[#5B7591]">Langkah 1 dari 6</span>
        <h3 className="text-xl font-bold text-[#0B2545] mt-0.5">Pilih Jenis Layanan & Kecepatan</h3>
        <p className="text-xs text-[#5B7591] mt-1">
          Pilih paket pengerjaan dan durasi pengerjaan yang sesuai dengan kebutuhan Anda.
        </p>
      </div>

      {stepErrors.service && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
          {stepErrors.service}
        </div>
      )}

      {/* 1. Pilih Kategori Layanan */}
      <div className="space-y-3">
        <label className="text-xs font-semibold text-[#0B2545] block">1. Jenis Pengerjaan:</label>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {SERVICE_OPTIONS.map((opt) => {
            const isSelected = draft.serviceType === opt.id;
            const Icon = opt.icon;

            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelectType(opt.id)}
                className={`p-4 rounded-xl border text-left transition-all relative flex flex-col justify-between ${
                  isSelected
                    ? "border-[#0284C7] bg-[#E0F2FE]/60 ring-2 ring-[#0284C7]/15 shadow-xs"
                    : "border-[#DCE7F2] hover:border-[#CBDCEB] bg-white"
                }`}
              >
                {opt.badge && (
                  <span className="absolute top-3 right-3 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#0B2545] text-white">
                    {opt.badge}
                  </span>
                )}
                <div>
                  <div className="w-8 h-8 rounded-lg bg-[#EAF2F8] text-[#0B2545] flex items-center justify-center mb-2.5">
                    <Icon className="w-4 h-4" />
                  </div>
                  <strong className="text-sm font-bold text-[#0B2545] block">{opt.title}</strong>
                  <p className="text-[11px] text-[#5B7591] mt-1 leading-relaxed">{opt.desc}</p>
                </div>
                <div className="mt-4 pt-2 border-t border-[#EAF2F8] flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-emerald-700">{opt.regulerPrice}</span>
                  <span
                    className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                      isSelected ? "border-[#0284C7] bg-[#0284C7]" : "border-[#CBDCEB]"
                    }`}
                  >
                    {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Pilihan Kecepatan: Reguler vs Express */}
      <div className="space-y-3 pt-3 border-t border-[#DCE7F2]">
        <label className="text-xs font-semibold text-[#0B2545] block">2. Pilihan Kecepatan Pengerjaan:</label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Reguler Option */}
          <button
            type="button"
            onClick={() => handleSelectSpeed("reguler")}
            className={`p-4 rounded-xl border text-left transition-all flex items-start gap-3.5 ${
              draft.speed === "reguler"
                ? "border-[#0284C7] bg-[#E0F2FE]/60 ring-2 ring-[#0284C7]/15 shadow-xs"
                : "border-[#DCE7F2] hover:border-[#CBDCEB] bg-white"
            }`}
          >
            <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <strong className="text-sm font-bold text-[#0B2545]">Reguler Standar</strong>
                <span className="font-mono text-xs font-bold text-emerald-700">Harga Standar</span>
              </div>
              <p className="text-[11px] text-[#5B7591] mt-1">
                Estimasi selesai 48 jam (2 hari kerja). Sangat higienis dan ekonomis untuk rutinitas harian.
              </p>
            </div>
          </button>

          {/* Express Option */}
          <button
            type="button"
            onClick={() => handleSelectSpeed("express")}
            className={`p-4 rounded-xl border text-left transition-all flex items-start gap-3.5 ${
              draft.speed === "express"
                ? "border-[#0284C7] bg-[#E0F2FE]/60 ring-2 ring-[#0284C7]/15 shadow-xs"
                : "border-[#DCE7F2] hover:border-[#CBDCEB] bg-white"
            }`}
          >
            <div className="w-9 h-9 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
              <Zap className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <strong className="text-sm font-bold text-[#0B2545]">Express Kilat</strong>
                <span className="font-mono text-xs font-bold text-amber-700">6 - 24 Jam</span>
              </div>
              <p className="text-[11px] text-[#5B7591] mt-1">
                Prioritas antrean mesin utama. Pakaian selesai hari yang sama (6 jam) atau maksimal 24 jam.
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* Summary Box & Price Snapshot */}
      <div className="p-4 rounded-xl bg-[#F6FAFD] border border-[#DCE7F2] flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span className="text-[#334155]">
            Layanan Aktif: <strong className="text-[#0B2545]">{selectedService?.name || "Layanan Laundry"}</strong>
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[#5B7591]">Estimasi: {estCompletionText}</span>
          <span className="font-bold text-[#0B2545] text-sm">
            Rp {basePrice.toLocaleString("id-ID")}/{selectedService?.unit || "kg"}
          </span>
        </div>
      </div>

      {/* Navigation Buttons */}
      <div className="pt-2 flex justify-end">
        <button
          type="button"
          onClick={() => nextStep()}
          className="btn-press w-full sm:w-auto px-6 py-3 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-semibold tracking-wide flex items-center justify-center gap-2 shadow-xs transition-all"
        >
          <span>Lanjut ke Detail Pesanan</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
