"use client";

import React from "react";
import { Truck, MapPin, Building2, Calendar, Clock, ArrowRight, ArrowLeft, CheckCircle2 } from "lucide-react";
import { useOrderWizard } from "../OrderWizardContext";
import { useAuth } from "../../AuthProvider";

const TIME_SLOTS = [
  "09:00 - 11:00 WIB (Pagi)",
  "13:00 - 15:00 WIB (Siang)",
  "16:00 - 18:30 WIB (Sore)",
];

const DATE_OPTIONS = ["Hari Ini", "Besok", "Lusa"];

export default function Step3Fulfillment() {
  const {
    draft,
    updateDraft,
    nextStep,
    prevStep,
    outlets,
    deliveryFee,
    itemsSubtotal,
    stepErrors,
  } = useOrderWizard();
  const { user, addresses } = useAuth();

  return (
    <div className="space-y-6">
      {/* Step Header */}
      <div>
        <span className="font-mono text-xs uppercase tracking-wider text-[#5B7591]">Langkah 3 dari 6</span>
        <h3 className="text-xl font-bold text-[#0B2545] mt-0.5">Metode Pengambilan & Pengantaran</h3>
        <p className="text-xs text-[#5B7591] mt-1">
          Pilih kurir jemput ke lokasi Anda atau drop-off langsung ke workshop LaundryHub.
        </p>
      </div>

      {/* 1. Toggle Pilihan Metode */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => updateDraft({ fulfillment: "pickup_delivery" })}
          className={`p-4 rounded-xl border text-left transition-all flex items-start gap-3.5 ${
            draft.fulfillment === "pickup_delivery"
              ? "border-[#0284C7] bg-[#E0F2FE]/60 ring-2 ring-[#0284C7]/15 shadow-xs"
              : "border-[#DCE7F2] hover:border-[#CBDCEB] bg-white"
          }`}
        >
          <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
            <Truck className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <strong className="text-sm font-bold text-[#0B2545]">Antar-Jemput Kurir</strong>
              <span className="font-mono text-[11px] font-bold text-emerald-700">
                {itemsSubtotal >= 50000 ? "GRATIS ONGKIR" : "Rp 10.000"}
              </span>
            </div>
            <p className="text-[11px] text-[#5B7591] mt-1">
              Kurir armada LaundryHub menjemput dan mengantar pakaian langsung ke rumah/kost Anda di Bandar Lampung.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => updateDraft({ fulfillment: "drop_off" })}
          className={`p-4 rounded-xl border text-left transition-all flex items-start gap-3.5 ${
            draft.fulfillment === "drop_off"
              ? "border-[#0284C7] bg-[#E0F2FE]/60 ring-2 ring-[#0284C7]/15 shadow-xs"
              : "border-[#DCE7F2] hover:border-[#CBDCEB] bg-white"
          }`}
        >
          <div className="w-10 h-10 rounded-lg bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <strong className="text-sm font-bold text-[#0B2545]">Antar Sendiri (Drop-off)</strong>
              <span className="font-mono text-[11px] font-bold text-sky-700">Bebas Biaya</span>
            </div>
            <p className="text-[11px] text-[#5B7591] mt-1">
              Anda mengantar cucian langsung ke workshop Kedaton atau Way Halim dan mengambilnya saat selesai.
            </p>
          </div>
        </button>
      </div>

      {/* KONTEN KONDISIONAL: JIKA ANTAR-JEMPUT */}
      {draft.fulfillment === "pickup_delivery" ? (
        <div className="space-y-4 pt-2">
          {/* Alamat Tersimpan jika User Login */}
          {user && addresses.length > 0 && (
            <div className="p-4 rounded-xl bg-white border border-[#DCE7F2] space-y-2">
              <label className="text-xs font-semibold text-[#0B2545] block">
                Pilih Alamat Tersimpan di Akun Anda:
              </label>
              <select
                value={draft.savedAddressId || ""}
                onChange={(e) => {
                  const selId = e.target.value ? Number(e.target.value) : "";
                  const found = addresses.find((a) => a.id === selId);
                  updateDraft({
                    savedAddressId: selId,
                    address: found ? found.full_address : draft.address,
                  });
                }}
                className="w-full p-2.5 rounded-xl bg-white border border-[#CBDCEB] text-xs font-medium text-[#0B2545]"
              >
                {addresses.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}: {a.full_address}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Form Input Alamat Lengkap & Patokan */}
          <div className="p-4 rounded-xl bg-white border border-[#DCE7F2] space-y-3">
            <div>
              <label className="text-xs font-semibold text-[#0B2545] block mb-1">
                Alamat Lengkap Penjemputan di Bandar Lampung:
              </label>
              <textarea
                rows={2}
                value={draft.address}
                onChange={(e) => updateDraft({ address: e.target.value, savedAddressId: "" })}
                placeholder="Jl. Teuku Umar No. 45, Gedong Meneng / Perumahan Korpri Blok C3 No. 12..."
                className="w-full p-2.5 rounded-xl bg-white border border-[#CBDCEB] text-xs focus:ring-2 focus:ring-[#0B2545]/20 outline-hidden"
              />
              {stepErrors.address && (
                <p className="text-[11px] text-rose-600 font-medium mt-1">{stepErrors.address}</p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-[#0B2545] block mb-1">
                Patokan Lokasi / Catatan Kurir (Opsional):
              </label>
              <input
                type="text"
                value={draft.addressBenchmark}
                onChange={(e) => updateDraft({ addressBenchmark: e.target.value })}
                placeholder="Contoh: Pagar hitam depan minimarket, samping masjid, atau kost lantai 2 kamar 8"
                className="w-full p-2.5 rounded-xl bg-white border border-[#CBDCEB] text-xs"
              />
            </div>
          </div>

          {/* Jadwal Penjemputan (Tanggal & Jam) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Tanggal */}
            <div className="p-4 rounded-xl bg-white border border-[#DCE7F2] space-y-2">
              <label className="text-xs font-semibold text-[#0B2545] flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#0B2545]" />
                <span>Tanggal Penjemputan:</span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                {DATE_OPTIONS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => updateDraft({ pickupDate: d })}
                    className={`py-2 px-1 text-center rounded-lg text-xs font-semibold border transition-all ${
                      draft.pickupDate === d
                        ? "bg-[#0B2545] text-white border-[#0B2545]"
                        : "bg-white text-[#415A77] border-[#CBDCEB] hover:bg-[#F6FAFD]"
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            {/* Jam Slot */}
            <div className="p-4 rounded-xl bg-white border border-[#DCE7F2] space-y-2">
              <label className="text-xs font-semibold text-[#0B2545] flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#0B2545]" />
                <span>Slot Jam Penjemputan:</span>
              </label>
              <select
                value={draft.pickupTimeSlot}
                onChange={(e) => updateDraft({ pickupTimeSlot: e.target.value })}
                className="w-full p-2.5 rounded-xl bg-white border border-[#CBDCEB] text-xs font-medium text-[#0B2545]"
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Banner Kalkulasi Ongkir */}
          <div className="p-3.5 rounded-xl bg-[#F6FAFD] border border-[#DCE7F2] flex items-center justify-between text-xs font-mono">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Ongkir Area Bandar Lampung:</span>
            </div>
            <strong className="text-sm font-bold text-[#0B2545]">
              {deliveryFee === 0 ? "GRATIS ONGKIR (Pesanan ≥ Rp 50.000)" : `Rp ${deliveryFee.toLocaleString("id-ID")}`}
            </strong>
          </div>
        </div>
      ) : (
        /* KONTEN KONDISIONAL: JIKA DROP-OFF SENDIRI */
        <div className="space-y-4 pt-2">
          <label className="text-xs font-semibold text-[#0B2545] block">
            Pilih Lokasi Workshop Penyerahan Laundry:
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {outlets.map((o) => {
              const isSelected = draft.outletId === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => updateDraft({ outletId: o.id })}
                  className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between ${
                    isSelected
                      ? "border-[#0284C7] bg-[#E0F2FE]/60 ring-2 ring-[#0284C7]/15 shadow-xs"
                      : "border-[#DCE7F2] hover:border-[#CBDCEB] bg-white"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <strong className="text-sm font-bold text-[#0B2545]">{o.name}</strong>
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
                        BUKA HARI INI
                      </span>
                    </div>
                    <p className="text-xs text-[#415A77] leading-relaxed flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                      <span>{o.address}</span>
                    </p>
                  </div>
                  <div className="mt-4 pt-2.5 border-t border-[#EAF2F8] flex items-center justify-between text-[11px] font-mono text-[#5B7591]">
                    <span>Jam Operasional: {o.open_hours}</span>
                    <span className="text-[#0B2545] font-bold">Telp: {o.phone}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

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
          <span>Lanjut ke Data Pelanggan</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
