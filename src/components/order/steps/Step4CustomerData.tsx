"use client";

import React, { useState } from "react";
import { User, Phone, Mail, ArrowRight, ArrowLeft, ShieldCheck, CheckCircle2, Lock } from "lucide-react";
import { useOrderWizard } from "../OrderWizardContext";
import { useAuth } from "../../AuthProvider";

export default function Step4CustomerData() {
  const { draft, updateDraft, nextStep, prevStep, stepErrors } = useOrderWizard();
  const { user, login } = useAuth();

  const [showInlineLogin, setShowInlineLogin] = useState(false);
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleInlineLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setLoginError(null);
    try {
      const res = await login(loginIdentifier, loginPassword);
      if (res.ok) {
        setShowInlineLogin(false);
      } else {
        setLoginError(res.error || "Gagal masuk. Periksa ID atau password Anda.");
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Step Header */}
      <div>
        <span className="font-mono text-xs uppercase tracking-wider text-[#5B7591]">Langkah 4 dari 6</span>
        <h3 className="text-xl font-bold text-[#0B2545] mt-0.5">Data Diri Pelanggan</h3>
        <p className="text-xs text-[#5B7591] mt-1">
          Nomor WhatsApp digunakan untuk mengirimkan link pelacakan dan konfirmasi pesanan.
        </p>
      </div>

      {/* Jika User Sudah Login */}
      {user ? (
        <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-950 font-bold text-sm">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span>Masuk Sebagai: {user.name}</span>
            </div>
            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-200 text-emerald-900 uppercase">
              {user.role}
            </span>
          </div>
          <p className="text-emerald-800 leading-relaxed">
            Data pemesanan akan otomatis tersimpan dalam riwayat akun Anda. Notifikasi status juga dikirimkan ke nomor WhatsApp yang terdaftar.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-emerald-200 font-mono text-emerald-950">
            <div>
              <span className="text-[10px] text-emerald-700 block">Nomor WhatsApp:</span>
              <strong>{user.phone}</strong>
            </div>
            {user.email && (
              <div>
                <span className="text-[10px] text-emerald-700 block">Email Akun:</span>
                <strong>{user.email}</strong>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Opsi Jika Belum Login: Tamu atau Buka Login */
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-blue-50/80 border border-blue-200 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-blue-950">
              <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Sudah punya akun LaundryHub? Masuk untuk memakai riwayat alamat.</span>
            </div>
            <button
              type="button"
              onClick={() => setShowInlineLogin(!showInlineLogin)}
              className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold text-xs hover:bg-blue-700"
            >
              {showInlineLogin ? "Tutup Login" : "Masuk Akun"}
            </button>
          </div>

          {/* Form Login Cepat */}
          {showInlineLogin && (
            <form onSubmit={handleInlineLogin} className="p-4 rounded-xl bg-white border border-[#CBDCEB] space-y-3 text-xs shadow-xs">
              <strong className="text-xs font-bold text-[#0B2545] block">Masuk ke Akun Anda:</strong>
              {loginError && <p className="text-rose-600 text-[11px] font-semibold">{loginError}</p>}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder="ID Pengguna / No. WA / Email"
                  className="p-2.5 rounded-lg bg-white border border-[#CBDCEB]"
                />
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Password"
                  className="p-2.5 rounded-lg bg-white border border-[#CBDCEB]"
                />
              </div>
              <button
                type="submit"
                disabled={isLoggingIn}
                className="btn-press px-4 py-2 rounded-lg bg-[#0B2545] text-white font-semibold text-xs"
              >
                {isLoggingIn ? "Memproses..." : "Masuk Sekarang"}
              </button>
            </form>
          )}

          {/* Form Data Pelanggan Tamu */}
          <div className="p-5 rounded-xl bg-white border border-[#DCE7F2] shadow-xs space-y-4 text-xs">
            <strong className="text-xs font-bold text-[#0B2545] block">
              Lanjut sebagai Tamu (Guest Checkout):
            </strong>

            <div>
              <label className="text-[11px] text-[#5B7591] block mb-1">
                Nama Lengkap Pelanggan: <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#839BB2] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={draft.customerName}
                  onChange={(e) => updateDraft({ customerName: e.target.value })}
                  placeholder="Contoh: Ahmad Fauzi / Dewi Anggraini"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-[#CBDCEB] font-medium text-xs focus:ring-2 focus:ring-[#0B2545]/20 outline-hidden"
                />
              </div>
              {stepErrors.customerName && (
                <p className="text-[11px] text-rose-600 font-medium mt-1">{stepErrors.customerName}</p>
              )}
            </div>

            <div>
              <label className="text-[11px] text-[#5B7591] block mb-1">
                Nomor WhatsApp Aktif: <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-[#839BB2] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={draft.customerPhone}
                  onChange={(e) => updateDraft({ customerPhone: e.target.value })}
                  placeholder="0812xxxxxxxx"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-[#CBDCEB] font-mono font-medium text-xs focus:ring-2 focus:ring-[#0B2545]/20 outline-hidden"
                />
              </div>
              {stepErrors.customerPhone && (
                <p className="text-[11px] text-rose-600 font-medium mt-1">{stepErrors.customerPhone}</p>
              )}
            </div>

            <div>
              <label className="text-[11px] text-[#5B7591] block mb-1">
                Alamat Email (Opsional - untuk arsip invoice digital):
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#839BB2] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={draft.customerEmail || ""}
                  onChange={(e) => updateDraft({ customerEmail: e.target.value })}
                  placeholder="ahmad@gmail.com"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-[#CBDCEB] font-medium text-xs"
                />
              </div>
            </div>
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
          <span>Lanjut ke Ringkasan</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
