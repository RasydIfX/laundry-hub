"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { AuthProvider } from "@/components/AuthProvider";

const LaundryApp = dynamic(() => import("@/components/LaundryApp"), {
  ssr: false,
});

export default function Home() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div
        className="min-h-screen bg-[#F4F8FB] flex flex-col items-center justify-center gap-2 text-xs font-medium text-[#5B7591]"
        suppressHydrationWarning
      >
        <span className="w-8 h-8 rounded-xl bg-[#0284C7] text-white font-bold text-xs flex items-center justify-center shadow-xs">
          LH
        </span>
        <span>Memuat LaundryHub Bandar Lampung...</span>
      </div>
    );
  }

  return (
    <AuthProvider>
      <LaundryApp />
    </AuthProvider>
  );
}
