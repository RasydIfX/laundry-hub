"use client";

import React, { useState } from "react";
import { CreditCard, Banknote, Building2, QrCode, ArrowRight, ArrowLeft, Upload, Check, Copy, ExternalLink, ShieldCheck } from "lucide-react";
import { useOrderWizard, PaymentMethod } from "../OrderWizardContext";

const BANK_ACCOUNTS = [
  { bank: "BCA", accNo: "8905-1234-90", accName: "PT LAUNDRYHUB LAMPUNG" },
  { bank: "Mandiri", accNo: "114-00-9876543-2", accName: "PT LAUNDRYHUB LAMPUNG" },
  { bank: "BRI", accNo: "0342-01-001234-56-7", accName: "PT LAUNDRYHUB LAMPUNG" },
  { bank: "BNI", accNo: "088-765-4321", accName: "PT LAUNDRYHUB LAMPUNG" },
];

export default function Step6Payment() {
  const {
    draft,
    updateDraft,
    prevStep,
    submitOrder,
    grandTotal,
    isSubmitting,
    stepErrors,
  } = useOrderWizard();

  const [copiedBank, setCopiedBank] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleCopyAcc = (accNo: string) => {
    navigator.clipboard.writeText(accNo.replace(/\D/g, ""));
    setCopiedBank(true);
    setTimeout(() => setCopiedBank(false), 2000);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert("Ukuran bukti transfer maksimal 5 MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        updateDraft({
          paymentProofUrl: reader.result as string,
          paymentProofName: file.name,
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFinalSubmit = async () => {
    setErrorMessage(null);
    const res = await submitOrder();
    if (!res.success) {
      setErrorMessage(res.error || "Gagal membuat pesanan. Silakan periksa kembali.");
    }
  };

  const selectedBankInfo = BANK_ACCOUNTS.find((b) => b.bank === draft.bankName) || BANK_ACCOUNTS[0];

  return (
    <div className="space-y-6">
      {/* Step Header */}
      <div>
        <span className="font-mono text-xs uppercase tracking-wider text-[#5B7591]">Langkah 6 dari 6</span>
        <h3 className="text-xl font-bold text-[#0B2545] mt-0.5">Pilih Metode Pembayaran</h3>
        <p className="text-xs text-[#5B7591] mt-1">
          Pilih metode pembayaran yang paling nyaman untuk Anda.
        </p>
      </div>

      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
          {errorMessage}
        </div>
      )}

      {/* Pilihan 3 Metode */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* 1. COD */}
        <button
          type="button"
          onClick={() => updateDraft({ paymentMethod: "cod" })}
          className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between ${
            draft.paymentMethod === "cod"
              ? "border-[#0284C7] bg-[#E0F2FE]/60 ring-2 ring-[#0284C7]/15 shadow-xs"
              : "border-[#DCE7F2] hover:border-[#CBDCEB] bg-white"
          }`}
        >
          <div>
            <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mb-3">
              <Banknote className="w-5 h-5" />
            </div>
            <strong className="text-sm font-bold text-[#0B2545] block">Bayar di Tempat (COD)</strong>
            <p className="text-[11px] text-[#5B7591] mt-1">
              Bayar tunai kepada kurir saat penjemputan/pengantaran atau di kasir outlet.
            </p>
          </div>
          <span className="font-mono text-[10px] text-emerald-800 font-bold mt-3 block">
            ✓ PRAKTIS TANPA TRANSFER
          </span>
        </button>

        {/* 2. Transfer Bank */}
        <button
          type="button"
          onClick={() => updateDraft({ paymentMethod: "transfer" })}
          className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between ${
            draft.paymentMethod === "transfer"
              ? "border-[#0284C7] bg-[#E0F2FE]/60 ring-2 ring-[#0284C7]/15 shadow-xs"
              : "border-[#DCE7F2] hover:border-[#CBDCEB] bg-white"
          }`}
        >
          <div>
            <div className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center mb-3">
              <Building2 className="w-5 h-5" />
            </div>
            <strong className="text-sm font-bold text-[#0B2545] block">Transfer Bank</strong>
            <p className="text-[11px] text-[#5B7591] mt-1">
              BCA, Mandiri, BRI, BNI dengan upload bukti transfer langsung di website.
            </p>
          </div>
          <span className="font-mono text-[10px] text-blue-800 font-bold mt-3 block">
            VERIFIKASI SISTEM
          </span>
        </button>

        {/* 3. QRIS / E-Wallet */}
        <button
          type="button"
          onClick={() => updateDraft({ paymentMethod: "qris" })}
          className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between ${
            draft.paymentMethod === "qris"
              ? "border-[#0284C7] bg-[#E0F2FE]/60 ring-2 ring-[#0284C7]/15 shadow-xs"
              : "border-[#DCE7F2] hover:border-[#CBDCEB] bg-white"
          }`}
        >
          <div>
            <div className="w-10 h-10 rounded-lg bg-purple-50 border border-purple-200 text-purple-700 flex items-center justify-center mb-3">
              <QrCode className="w-5 h-5" />
            </div>
            <strong className="text-sm font-bold text-[#0B2545] block">QRIS / E-Wallet</strong>
            <p className="text-[11px] text-[#5B7591] mt-1">
              Scan QRIS GoPay, OVO, Dana, ShopeePay, atau mobile banking instan.
            </p>
          </div>
          <span className="font-mono text-[10px] text-purple-800 font-bold mt-3 block">
            OTOMATIS TERVERIFIKASI
          </span>
        </button>
      </div>

      {/* DETAIL INSTRUKSI METODE TERPILIH */}
      {draft.paymentMethod === "transfer" && (
        <div className="p-5 rounded-xl bg-white border border-[#DCE7F2] space-y-4 shadow-xs">
          <strong className="text-xs font-bold text-[#0B2545] block">
            Instruksi Transfer Bank & Nomor Rekening:
          </strong>

          {/* Pilih Bank */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {BANK_ACCOUNTS.map((b) => (
              <button
                key={b.bank}
                type="button"
                onClick={() => updateDraft({ bankName: b.bank })}
                className={`py-2 px-3 rounded-lg text-xs font-bold font-mono border transition-all ${
                  draft.bankName === b.bank
                    ? "bg-[#0B2545] text-white border-[#0B2545]"
                    : "bg-[#F6FAFD] hover:bg-[#DCE7F2] text-[#415A77] border-[#CBDCEB]"
                }`}
              >
                Bank {b.bank}
              </button>
            ))}
          </div>

          {/* Kartu Rekening */}
          <div className="p-4 rounded-xl bg-[#0B2545] text-white space-y-2 font-mono">
            <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
              REKENING RESMI LAUNDRYHUB BANDAR LAMPUNG:
            </span>
            <div className="flex items-center justify-between">
              <span className="text-lg font-bold tracking-wider">{selectedBankInfo.accNo}</span>
              <button
                type="button"
                onClick={() => handleCopyAcc(selectedBankInfo.accNo)}
                className="px-2.5 py-1 rounded bg-white/20 hover:bg-white/30 text-[11px] font-sans font-semibold flex items-center gap-1"
              >
                {copiedBank ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedBank ? "Tersalin!" : "Salin No. Rek"}</span>
              </button>
            </div>
            <div className="flex justify-between text-xs text-slate-300 pt-1 border-t border-slate-700">
              <span>Atas Nama: {selectedBankInfo.accName}</span>
              <span>Nominal: Rp {grandTotal.toLocaleString("id-ID")}</span>
            </div>
          </div>

          {/* Upload Bukti Transfer */}
          <div className="space-y-2 pt-2">
            <label className="text-xs font-semibold text-[#0B2545] block">
              Lampirkan Bukti Transfer (Opsional saat ini / bisa menyusul):
            </label>
            <div className="border-2 border-dashed border-[#CBDCEB] hover:border-[#0B2545] rounded-xl p-4 text-center cursor-pointer relative bg-[#F4F8FB]">
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={handleFileUpload}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
              <Upload className="w-6 h-6 text-[#5B7591] mx-auto mb-1.5" />
              {draft.paymentProofName ? (
                <p className="text-xs font-bold text-emerald-700">✓ File Terlampir: {draft.paymentProofName}</p>
              ) : (
                <>
                  <p className="text-xs font-semibold text-[#0B2545]">Klik untuk unggah tangkapan layar bukti transfer</p>
                  <span className="text-[10px] text-[#5B7591]">Format JPG, PNG, atau PDF (Maks. 5 MB)</span>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {draft.paymentMethod === "qris" && (
        <div className="p-5 rounded-xl bg-white border border-[#DCE7F2] space-y-4 shadow-xs text-center">
          <strong className="text-xs font-bold text-[#0B2545] block">
            Pembayaran Instan QRIS & E-Wallet (GoPay / OVO / ShopeePay / DANA):
          </strong>
          <div className="p-4 bg-[#F4F8FB] border border-[#CBDCEB] rounded-xl max-w-xs mx-auto space-y-3">
            <div className="w-48 h-48 bg-white border-2 border-[#0B2545] rounded-lg mx-auto flex flex-col items-center justify-center p-2 shadow-xs">
              {/* Dynamic QR Code Simulation */}
              <div className="w-full h-full bg-slate-900 rounded flex flex-col items-center justify-center text-white text-center p-3">
                <QrCode className="w-16 h-16 text-white mb-2" />
                <span className="text-[10px] font-mono tracking-widest font-bold">QRIS NASIONAL</span>
                <span className="text-[9px] text-slate-300">NMID: ID1029384756</span>
              </div>
            </div>
            <div className="text-xs font-mono">
              <span className="text-[#5B7591] block">Total Pembayaran:</span>
              <strong className="text-base font-bold text-[#0B2545]">Rp {grandTotal.toLocaleString("id-ID")}</strong>
            </div>
          </div>
          <p className="text-xs text-[#5B7591] max-w-md mx-auto">
            Setelah tombol <strong>&ldquo;Pesan Sekarang&rdquo;</strong> ditekan, pesanan Anda akan langsung terdaftar dan dapat dibuka pop-up Midtrans Snap resmi untuk verifikasi pembayaran real-time.
          </p>
        </div>
      )}

      {draft.paymentMethod === "cod" && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <strong className="font-bold block">Bayar Aman di Tempat:</strong>
            <p className="text-emerald-800 leading-relaxed">
              Anda tidak perlu membayar sekarang. Cukup siapkan uang tunai atau tunjukkan transfer/QRIS saat pakaian dijemput kurir atau saat Anda mengambil pakaian bersih di workshop kami.
            </p>
          </div>
        </div>
      )}

      {/* Navigation Buttons */}
      <div className="pt-2 flex items-center justify-between gap-3">
        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => prevStep()}
          className="btn-press px-5 py-3 rounded-xl bg-white border border-[#CBDCEB] hover:bg-[#EAF2F8] text-[#0B2545] text-xs font-semibold flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali</span>
        </button>
        <button
          type="button"
          disabled={isSubmitting}
          onClick={handleFinalSubmit}
          className="btn-press px-8 py-3.5 rounded-xl bg-[#0B2545] hover:bg-[#133863] disabled:bg-[#839BB2] text-white text-xs font-bold tracking-wide flex items-center gap-2 shadow-md transition-all"
        >
          {isSubmitting ? (
            <span>Mendaftarkan Pesanan...</span>
          ) : (
            <>
              <span>Pesan Sekarang (Selesaikan)</span>
              <Check className="w-4 h-4 stroke-[3]" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
