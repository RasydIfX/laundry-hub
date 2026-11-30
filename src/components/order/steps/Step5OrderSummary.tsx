"use client";

import React, { useState } from "react";
import { Sparkles, Edit3, ArrowRight, ArrowLeft, Tag, Scale, AlertTriangle, ShieldCheck } from "lucide-react";
import { useOrderWizard } from "../OrderWizardContext";

export default function Step5OrderSummary() {
  const {
    draft,
    goToStep,
    nextStep,
    prevStep,
    selectedService,
    basePrice,
    itemsSubtotal,
    addOnFee,
    deliveryFee,
    grandTotal,
    estCompletionText,
    applyPromo,
  } = useOrderWizard();

  const [couponInput, setCouponInput] = useState(draft.promoCode || "");
  const [couponMessage, setCouponMessage] = useState<string | null>(null);
  const [isApplyingPromo, setIsApplyingPromo] = useState(false);

  const handleApply = async () => {
    setIsApplyingPromo(true);
    setCouponMessage(null);
    const res = await applyPromo(couponInput);
    setCouponMessage(res.message);
    setIsApplyingPromo(false);
  };

  return (
    <div className="space-y-6">
      {/* Step Header */}
      <div>
        <span className="font-mono text-xs uppercase tracking-wider text-[#64748b]">Langkah 5 dari 6</span>
        <h3 className="text-xl font-bold text-[#0f172a] mt-0.5">Ringkasan & Verifikasi Pesanan</h3>
        <p className="text-xs text-[#64748b] mt-1">
          Periksa kembali rincian pesanan Anda. Anda dapat menekan tombol &ldquo;Ubah&rdquo; jika ingin mengganti data.
        </p>
      </div>

      {/* Warning Penimbangan Fisik */}
      <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <strong className="font-bold block">Pemberitahuan Penimbangan Fisik:</strong>
          <p className="leading-relaxed text-amber-800">
            Total biaya di bawah adalah perkiraan sementara berdasarkan estimasi Anda. Saat pakaian tiba di workshop Kedaton, tim kasir kami akan melakukan penimbangan aktual secara transparan. Tagihan final disesuaikan dengan berat riil tersebut.
          </p>
        </div>
      </div>

      {/* KARTU 1: LAYANAN & SPESIFIKASI */}
      <div className="p-4 sm:p-5 rounded-xl bg-white border border-[#e2e2dc] shadow-xs space-y-3">
        <div className="flex items-center justify-between border-b border-[#f0f0ec] pb-2.5">
          <strong className="text-xs font-bold text-[#0f172a] uppercase tracking-wider font-mono">
            1. LAYANAN & DETAIL
          </strong>
          <button
            type="button"
            onClick={() => goToStep(1)}
            className="text-xs font-semibold text-[#0f172a] hover:underline flex items-center gap-1 text-[11px]"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Ubah Layanan</span>
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-[11px] text-[#64748b] block">Layanan Terpilih:</span>
            <strong className="text-[#0f172a] text-sm">{selectedService?.name}</strong>
            <span className="text-[11px] text-[#64748b] block mt-0.5">
              Kecepatan: {draft.speed === "express" ? "Express Prioritas" : "Reguler Standar"} ({estCompletionText})
            </span>
          </div>
          <div>
            <span className="text-[11px] text-[#64748b] block">Estimasi Jumlah:</span>
            <strong className="text-[#0f172a] text-sm">
              {draft.quantity} {selectedService?.unit || "kg"} @ Rp {basePrice.toLocaleString("id-ID")}
            </strong>
          </div>
        </div>
        <div className="pt-2 border-t border-[#f0f0ec] flex flex-wrap gap-2 text-[11px]">
          <span className="px-2 py-0.5 rounded bg-[#f4f4f0] text-[#334155] font-medium">
            Parfum: {draft.parfum}
          </span>
          <span className="px-2 py-0.5 rounded bg-[#f4f4f0] text-[#334155] font-medium">
            {draft.separateWhite ? "Pisah Pakaian Putih: Ya" : "Pisah Pakaian Putih: Tidak"}
          </span>
          <span className="px-2 py-0.5 rounded bg-[#f4f4f0] text-[#334155] font-medium">
            Kemasan: {draft.packaging === "hanger" ? "Gantung Hanger (+Rp 5.000)" : "Lipat Plastik Segel"}
          </span>
          {draft.specialNotes && (
            <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-900 font-medium">
              Catatan: {draft.specialNotes}
            </span>
          )}
        </div>
      </div>

      {/* KARTU 2: PENGAMBILAN & JADWAL */}
      <div className="p-4 sm:p-5 rounded-xl bg-white border border-[#e2e2dc] shadow-xs space-y-3">
        <div className="flex items-center justify-between border-b border-[#f0f0ec] pb-2.5">
          <strong className="text-xs font-bold text-[#0f172a] uppercase tracking-wider font-mono">
            2. METODE & JADWAL
          </strong>
          <button
            type="button"
            onClick={() => goToStep(3)}
            className="text-xs font-semibold text-[#0f172a] hover:underline flex items-center gap-1 text-[11px]"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Ubah Alamat / Jadwal</span>
          </button>
        </div>
        <div className="text-xs space-y-1.5">
          <div className="flex justify-between">
            <span className="text-[#64748b]">Metode:</span>
            <strong className="text-[#0f172a]">
              {draft.fulfillment === "pickup_delivery" ? "Jemput & Antar Kurir Lampung" : "Drop-off Sendiri ke Outlet"}
            </strong>
          </div>
          {draft.fulfillment === "pickup_delivery" ? (
            <>
              <div className="flex justify-between">
                <span className="text-[#64748b]">Jadwal Jemput:</span>
                <strong className="text-[#0f172a]">{draft.pickupDate} — {draft.pickupTimeSlot}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748b]">Alamat:</span>
                <span className="text-right text-[#0f172a] max-w-xs">{draft.address}</span>
              </div>
              {draft.addressBenchmark && (
                <div className="flex justify-between">
                  <span className="text-[#64748b]">Patokan:</span>
                  <span className="text-right text-[#64748b]">{draft.addressBenchmark}</span>
                </div>
              )}
            </>
          ) : (
            <div className="flex justify-between">
              <span className="text-[#64748b]">Workshop Tujuan:</span>
              <strong className="text-[#0f172a]">LaundryHub Outlet Kedaton (Jl. Teuku Umar No. 88)</strong>
            </div>
          )}
        </div>
      </div>

      {/* KARTU 3: DATA PELANGGAN */}
      <div className="p-4 sm:p-5 rounded-xl bg-white border border-[#e2e2dc] shadow-xs space-y-2">
        <div className="flex items-center justify-between border-b border-[#f0f0ec] pb-2.5">
          <strong className="text-xs font-bold text-[#0f172a] uppercase tracking-wider font-mono">
            3. KONTAK PEMESAN
          </strong>
          <button
            type="button"
            onClick={() => goToStep(4)}
            className="text-xs font-semibold text-[#0f172a] hover:underline flex items-center gap-1 text-[11px]"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Ubah Kontak</span>
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <div>
            <span className="text-[11px] text-[#64748b]">Nama:</span>
            <strong className="text-[#0f172a] block">{draft.customerName}</strong>
          </div>
          <div>
            <span className="text-[11px] text-[#64748b]">No. WhatsApp:</span>
            <strong className="text-[#0f172a] font-mono block">{draft.customerPhone}</strong>
          </div>
        </div>
      </div>

      {/* KARTU 4: VOUCHER PROMO & RINCIAN HARGA */}
      <div className="p-4 sm:p-5 rounded-xl bg-white border border-[#e2e2dc] shadow-xs space-y-4">
        <strong className="text-xs font-bold text-[#0f172a] uppercase tracking-wider font-mono block">
          4. VOUCHER & TOTAL BIAYA
        </strong>

        {/* Input Voucher */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Tag className="w-4 h-4 text-[#94a3b8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              placeholder="Kode Voucher (Contoh: BERSIHHEMAT)"
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#f8f8f6] border border-[#cbd5e1] font-mono font-bold text-xs uppercase"
            />
          </div>
          <button
            type="button"
            disabled={isApplyingPromo}
            onClick={handleApply}
            className="btn-press px-4 py-2 rounded-lg bg-[#0f172a] text-white font-semibold text-xs shrink-0"
          >
            {isApplyingPromo ? "Mengecek..." : "Terapkan"}
          </button>
        </div>
        {couponMessage && (
          <p className="text-[11px] font-mono text-emerald-700 font-semibold">{couponMessage}</p>
        )}

        {/* Breakdown Biaya Transparan */}
        <div className="p-4 rounded-xl bg-[#f8f8f6] border border-[#e6e6e2] space-y-2 text-xs font-mono">
          <div className="flex justify-between text-[#64748b]">
            <span>Biaya Cucian ({draft.quantity} {selectedService?.unit || "kg"}):</span>
            <strong className="text-[#0f172a]">Rp {itemsSubtotal.toLocaleString("id-ID")}</strong>
          </div>
          {addOnFee > 0 && (
            <div className="flex justify-between text-[#64748b]">
              <span>Tambahan Kemasan Hanger:</span>
              <strong className="text-[#0f172a]">+Rp {addOnFee.toLocaleString("id-ID")}</strong>
            </div>
          )}
          <div className="flex justify-between text-[#64748b]">
            <span>Ongkos Jemput & Antar:</span>
            <span className={deliveryFee === 0 ? "text-emerald-700 font-bold" : "text-[#0f172a]"}>
              {deliveryFee === 0 ? "GRATIS" : `Rp ${deliveryFee.toLocaleString("id-ID")}`}
            </span>
          </div>
          {draft.promoDiscount > 0 && (
            <div className="flex justify-between text-emerald-700 font-bold">
              <span>Diskon Voucher ({draft.promoCode}):</span>
              <span>-Rp {draft.promoDiscount.toLocaleString("id-ID")}</span>
            </div>
          )}
          <div className="flex justify-between text-base font-bold text-[#0f172a] pt-3 border-t border-[#dcdcd6]">
            <span>Total Estimasi Bayar:</span>
            <span className="text-emerald-700 font-mono">Rp {grandTotal.toLocaleString("id-ID")}</span>
          </div>
        </div>
      </div>

      {/* Navigation Buttons */}
      <div className="pt-2 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => prevStep()}
          className="btn-press px-5 py-3 rounded-xl bg-white border border-[#dcdcd6] hover:bg-[#f4f4f0] text-[#0f172a] text-xs font-semibold flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali</span>
        </button>
        <button
          type="button"
          onClick={() => nextStep()}
          className="btn-press px-6 py-3 rounded-xl bg-[#0f172a] hover:bg-[#1e293b] text-white text-xs font-semibold flex items-center gap-2 shadow-xs"
        >
          <span>Lanjut ke Pembayaran</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
