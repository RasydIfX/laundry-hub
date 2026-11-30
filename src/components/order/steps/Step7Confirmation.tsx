"use client";

import React, { useState } from "react";
import { CheckCircle2, Copy, Check, Search, Calendar, MapPin, Truck, MessageSquare, ArrowRight, RotateCcw } from "lucide-react";
import { useOrderWizard } from "../OrderWizardContext";

export default function Step7Confirmation({
  onViewTracking,
}: {
  onViewTracking: (orderNo: string, phone: string) => void;
}) {
  const { draft, resetDraft, estCompletionText } = useOrderWizard();
  const [copied, setCopied] = useState(false);

  const orderNo = draft.confirmedOrder?.order_no || "LDR-PENDING";
  const total = draft.confirmedOrder?.total || 0;

  const handleCopyOrderNo = () => {
    navigator.clipboard.writeText(orderNo);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 text-center">
      {/* Success Badge & Animated Icon */}
      <div className="w-16 h-16 rounded-full bg-emerald-100 border-2 border-emerald-500 text-emerald-600 flex items-center justify-center mx-auto shadow-md">
        <CheckCircle2 className="w-10 h-10" />
      </div>

      <div className="space-y-1">
        <span className="font-mono text-xs uppercase tracking-wider text-emerald-700 font-bold">
          TERIMA KASIH, PESANAN BERHASIL DIDAFTARKAN!
        </span>
        <h3 className="text-2xl font-bold tracking-tight text-[#0f172a]">
          Pesanan Laundry Anda Sedang Disiapkan
        </h3>
        <p className="text-xs text-[#64748b] max-w-md mx-auto">
          Rincian pesanan dan tautan pelacakan langsung telah dikirimkan ke WhatsApp{" "}
          <strong className="text-[#0f172a]">{draft.customerPhone}</strong>.
        </p>
      </div>

      {/* Tiket Nomor Pesanan Digital */}
      <div className="p-6 rounded-2xl bg-white border border-[#e2e2dc] shadow-md text-left space-y-4">
        <div className="flex items-center justify-between border-b border-[#f0f0ec] pb-3">
          <div>
            <span className="text-[10px] font-mono text-[#64748b] uppercase tracking-wider block">
              NOMOR NOTA RESMI
            </span>
            <strong className="text-lg font-bold font-mono text-[#0f172a]">{orderNo}</strong>
          </div>
          <button
            type="button"
            onClick={handleCopyOrderNo}
            className="btn-press px-3 py-1.5 rounded-lg bg-[#f0f0ec] hover:bg-[#e2e2dc] text-xs font-mono font-semibold flex items-center gap-1.5 text-[#0f172a]"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? "Tersalin!" : "Salin Nota"}</span>
          </button>
        </div>

        {/* Ringkasan Tiket */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-[10px] text-[#64748b] block">Pemesan:</span>
            <strong className="text-[#0f172a]">{draft.customerName} ({draft.customerPhone})</strong>
          </div>
          <div>
            <span className="text-[10px] text-[#64748b] block">Estimasi Total Bayar:</span>
            <strong className="text-emerald-700 font-mono text-sm">
              Rp {total.toLocaleString("id-ID")} ({draft.paymentMethod.toUpperCase()})
            </strong>
          </div>
        </div>

        {/* Jadwal & Rincian Pengambilan */}
        <div className="p-3.5 rounded-xl bg-[#f8f8f6] border border-[#e6e6e2] text-xs space-y-1.5 font-mono">
          <div className="flex items-center gap-2 text-[#334155]">
            <Calendar className="w-4 h-4 text-[#0f172a]" />
            <span>
              {draft.fulfillment === "pickup_delivery"
                ? `Jadwal Jemput: ${draft.pickupDate} (${draft.pickupTimeSlot})`
                : "Drop-off langsung ke Outlet Kedaton (Jl. Teuku Umar No. 88)"}
            </span>
          </div>
          {draft.fulfillment === "pickup_delivery" && draft.address && (
            <div className="flex items-start gap-2 text-[#64748b]">
              <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span>{draft.address}</span>
            </div>
          )}
          <div className="flex items-center gap-2 text-[#64748b]">
            <Truck className="w-4 h-4 text-blue-600" />
            <span>Estimasi Pengerjaan: {estCompletionText}</span>
          </div>
        </div>

        {/* WhatsApp Notification Badge */}
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 flex items-center gap-2.5">
          <MessageSquare className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            Notifikasi konfirmasi otomatis WhatsApp telah diteruskan ke nomor Anda.
          </span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={() => onViewTracking(orderNo, draft.customerPhone)}
          className="btn-press w-full sm:w-auto px-6 py-3 rounded-xl bg-[#0f172a] hover:bg-[#1e293b] text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-sm"
        >
          <Search className="w-4 h-4" />
          <span>Buka Pelacakan Langsung Nota Ini</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => resetDraft()}
          className="btn-press w-full sm:w-auto px-5 py-3 rounded-xl bg-white border border-[#cbd5e1] hover:bg-[#f4f4f0] text-[#0f172a] text-xs font-semibold flex items-center justify-center gap-1.5"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Buat Pesanan Laundry Baru</span>
        </button>
      </div>
    </div>
  );
}
