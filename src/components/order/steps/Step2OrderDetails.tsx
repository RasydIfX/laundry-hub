"use client";

import React from "react";
import { Scale, Sparkles, AlertCircle, ArrowRight, ArrowLeft, Check, Shield } from "lucide-react";
import { useOrderWizard } from "../OrderWizardContext";

const PARFUM_OPTIONS = [
  { id: "Sakura Blossom (Best Seller)", name: "Sakura Blossom", desc: "Aroma segar manis floral, wangi tahan lama hingga 14 hari." },
  { id: "Lavender Relaxing", name: "Lavender Relaxing", desc: "Aroma lembut menenangkan, cocok untuk pakaian tidur & sprei." },
  { id: "Ocean Fresh", name: "Ocean Fresh", desc: "Aroma maskulin segar dingin khas pegunungan dan laut." },
  { id: "Tanpa Parfum / Bebas Alergi", name: "Tanpa Parfum (Hypoallergenic)", desc: "Formula bebas pewangi khusus bayi atau kulit sensitif." },
];

export default function Step2OrderDetails() {
  const {
    draft,
    updateDraft,
    nextStep,
    prevStep,
    selectedService,
    basePrice,
    itemsSubtotal,
    addOnFee,
    stepErrors,
  } = useOrderWizard();

  const isPcs = selectedService?.unit === "pcs";

  return (
    <div className="space-y-6">
      {/* Step Header */}
      <div>
        <span className="font-mono text-xs uppercase tracking-wider text-[#5B7591]">Langkah 2 dari 6</span>
        <h3 className="text-xl font-bold text-[#0B2545] mt-0.5">Detail Pesanan & Personalisasi</h3>
        <p className="text-xs text-[#5B7591] mt-1">
          Tentukan perkiraan berat/jumlah dan opsi tambahan perawatan pakaian Anda.
        </p>
      </div>

      {stepErrors.quantity && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
          {stepErrors.quantity}
        </div>
      )}

      {/* 1. Input Estimasi Berat / Jumlah */}
      <div className="p-5 rounded-xl bg-white border border-[#DCE7F2] shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#EAF2F8] pb-3">
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-[#0B2545]" />
            <strong className="text-xs font-semibold text-[#0B2545]">
              Perkiraan {isPcs ? "Jumlah Item (Pcs)" : "Berat Laundry (Kg)"}:
            </strong>
          </div>
          <span className="font-mono text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-bold">
            TIMBANG ULANG FISIK
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => updateDraft({ quantity: Math.max(1, Math.round((draft.quantity - (isPcs ? 1 : 0.5)) * 10) / 10) })}
              className="w-10 h-10 rounded-lg bg-[#EAF2F8] hover:bg-[#DCE7F2] font-bold text-base flex items-center justify-center text-[#0B2545]"
            >
              -
            </button>
            <input
              type="number"
              step={isPcs ? "1" : "0.5"}
              min="1"
              max="100"
              value={draft.quantity}
              onChange={(e) => updateDraft({ quantity: Math.max(1, parseFloat(e.target.value) || 1) })}
              className="w-24 p-2 text-center font-mono font-bold text-base rounded-lg bg-white border border-[#CBDCEB] text-[#0B2545]"
            />
            <button
              type="button"
              onClick={() => updateDraft({ quantity: Math.round((draft.quantity + (isPcs ? 1 : 0.5)) * 10) / 10 })}
              className="w-10 h-10 rounded-lg bg-[#EAF2F8] hover:bg-[#DCE7F2] font-bold text-base flex items-center justify-center text-[#0B2545]"
            >
              +
            </button>
            <span className="text-xs font-semibold text-[#5B7591] ml-1">{isPcs ? "Pcs" : "Kg"}</span>
          </div>

          <div className="flex-1 text-xs text-[#5B7591] leading-relaxed">
            <p>
              *Ini adalah estimasi awal. Saat cucian tiba di workshop, tim kasir kami akan menimbang ulang secara presisi dengan timbangan digital terkalibrasi.
            </p>
          </div>
        </div>

        {/* Quick select buttons */}
        {!isPcs && (
          <div className="flex items-center gap-2 pt-2 border-t border-[#EAF2F8] flex-wrap">
            <span className="text-[11px] text-[#5B7591]">Pilihan cepat:</span>
            {[2, 3.5, 5, 7, 10].map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => updateDraft({ quantity: w })}
                className={`px-2.5 py-1 rounded text-[11px] font-mono font-semibold transition-all ${
                  draft.quantity === w
                    ? "bg-[#0B2545] text-white"
                    : "bg-[#EAF2F8] hover:bg-[#DCE7F2] text-[#415A77]"
                }`}
              >
                {w} kg
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 2. Pilihan Aroma Parfum */}
      <div className="space-y-3">
        <label className="text-xs font-semibold text-[#0B2545] block">
          2. Pilihan Aroma Parfum Premium (Gratis):
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {PARFUM_OPTIONS.map((p) => {
            const isSelected = draft.parfum === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => updateDraft({ parfum: p.id })}
                className={`p-3 rounded-xl border text-left transition-all flex items-start gap-3 ${
                  isSelected
                    ? "border-[#0284C7] bg-[#E0F2FE]/60 ring-2 ring-[#0284C7]/15"
                    : "border-[#DCE7F2] hover:border-[#CBDCEB] bg-white"
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full border mt-0.5 shrink-0 flex items-center justify-center ${
                    isSelected ? "border-[#0284C7] bg-[#0284C7]" : "border-[#CBDCEB]"
                  }`}
                >
                  {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                </div>
                <div>
                  <strong className="text-xs font-bold text-[#0B2545] block">{p.name}</strong>
                  <span className="text-[11px] text-[#5B7591] leading-tight block mt-0.5">{p.desc}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Opsi Tambahan: Pemisahan Warna & Pengemasan */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#DCE7F2]">
        {/* Pisahkan Baju Putih */}
        <div className="p-4 rounded-xl bg-white border border-[#DCE7F2] space-y-2">
          <label className="text-xs font-semibold text-[#0B2545] flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-emerald-600" />
            <span>Pemisahan Pakaian Putih:</span>
          </label>
          <p className="text-[11px] text-[#5B7591]">
            Pakaian putih dicuci terpisah dari baju berwarna agar tidak kusam atau terkena luntur.
          </p>
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => updateDraft({ separateWhite: true })}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold border transition-all ${
                draft.separateWhite
                  ? "bg-[#0B2545] text-white border-[#0B2545]"
                  : "bg-white text-[#415A77] border-[#CBDCEB]"
              }`}
            >
              Ya, Pisahkan (Rekomendasi)
            </button>
            <button
              type="button"
              onClick={() => updateDraft({ separateWhite: false })}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold border transition-all ${
                !draft.separateWhite
                  ? "bg-[#0B2545] text-white border-[#0B2545]"
                  : "bg-white text-[#415A77] border-[#CBDCEB]"
              }`}
            >
              Campur Saja
            </button>
          </div>
        </div>

        {/* Jenis Pengemasan (Lipat vs Gantung) */}
        <div className="p-4 rounded-xl bg-white border border-[#DCE7F2] space-y-2">
          <label className="text-xs font-semibold text-[#0B2545] flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-sky-600" />
            <span>Metode Pengemasan:</span>
          </label>
          <p className="text-[11px] text-[#5B7591]">
            Standar kemasan rapi kedap udara atau gantung dengan hanger khusus kemeja/gaun.
          </p>
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => updateDraft({ packaging: "fold" })}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold border transition-all ${
                draft.packaging === "fold"
                  ? "bg-[#0B2545] text-white border-[#0B2545]"
                  : "bg-white text-[#415A77] border-[#CBDCEB]"
              }`}
            >
              Lipat Plastik Segel (Free)
            </button>
            <button
              type="button"
              onClick={() => updateDraft({ packaging: "hanger" })}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold border transition-all ${
                draft.packaging === "hanger"
                  ? "bg-[#0B2545] text-white border-[#0B2545]"
                  : "bg-white text-[#415A77] border-[#CBDCEB]"
              }`}
            >
              Gantung Hanger (+Rp 5.000)
            </button>
          </div>
        </div>
      </div>

      {/* 4. Catatan Khusus */}
      <div className="space-y-1.5 pt-3 border-t border-[#DCE7F2]">
        <label className="text-xs font-semibold text-[#0B2545] block">
          4. Catatan Khusus untuk Tim Workshop (Opsional):
        </label>
        <textarea
          rows={2}
          value={draft.specialNotes}
          onChange={(e) => updateDraft({ specialNotes: e.target.value })}
          placeholder="Contoh: Ada noda kecap di kerah kemeja putih, jangan disetrika terlalu panas celana plisket..."
          className="w-full p-2.5 rounded-xl bg-white border border-[#CBDCEB] text-xs focus:ring-2 focus:ring-[#0B2545]/20 outline-hidden"
        />
      </div>

      {/* Estimasi Biaya Berubah Otomatis */}
      <div className="p-4 rounded-xl bg-[#F6FAFD] border border-[#DCE7F2] space-y-1.5 font-mono text-xs">
        <div className="flex justify-between text-[#5B7591]">
          <span>
            Biaya Layanan ({draft.quantity} {selectedService?.unit || "kg"} × Rp {basePrice.toLocaleString("id-ID")}):
          </span>
          <strong className="text-[#0B2545]">Rp {itemsSubtotal.toLocaleString("id-ID")}</strong>
        </div>
        {addOnFee > 0 && (
          <div className="flex justify-between text-[#5B7591]">
            <span>Biaya Kemasan Hanger:</span>
            <strong className="text-[#0B2545]">+Rp {addOnFee.toLocaleString("id-ID")}</strong>
          </div>
        )}
        <div className="flex justify-between text-sm font-bold text-[#0B2545] pt-2 border-t border-[#DCE7F2]">
          <span>Estimasi Subtotal Sementara:</span>
          <span className="text-emerald-700">Rp {(itemsSubtotal + addOnFee).toLocaleString("id-ID")}</span>
        </div>
      </div>

      {/* Navigation Buttons */}
      <div className="pt-2 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => prevStep()}
          className="btn-press px-5 py-3 rounded-xl bg-white border border-[#CBDCEB] hover:bg-[#EAF2F8] text-[#0B2545] text-xs font-semibold flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali</span>
        </button>
        <button
          type="button"
          onClick={() => nextStep()}
          className="btn-press px-6 py-3 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-semibold flex items-center gap-2 shadow-xs"
        >
          <span>Lanjut ke Pengambilan</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
