"use client";

import React, { createContext, useContext, useState, useEffect, useMemo } from "react";
import { useAuth } from "../AuthProvider";

export type ServiceType = "cuci_setrika" | "cuci_kering" | "setrika" | "satuan" | "dry_clean";
export type SpeedType = "reguler" | "express";
export type FulfillmentType = "pickup_delivery" | "drop_off";
export type PaymentMethod = "cod" | "transfer" | "qris";

export interface OrderDraft {
  // Step 1: Layanan & Kecepatan
  serviceType: ServiceType;
  speed: SpeedType;
  selectedServiceId: number;

  // Step 2: Detail Pesanan & Add-ons
  quantity: number;
  parfum: string;
  separateWhite: boolean;
  packaging: "fold" | "hanger";
  specialNotes: string;

  // Step 3: Pengambilan & Pengantaran
  fulfillment: FulfillmentType;
  outletId: number;
  pickupDate: string;
  pickupTimeSlot: string;
  address: string;
  addressBenchmark: string;
  savedAddressId?: number | "";

  // Step 4: Data Pelanggan
  customerName: string;
  customerPhone: string;
  customerEmail?: string;

  // Step 5: Promo Voucher
  promoCode: string;
  promoDiscount: number;

  // Step 6: Pembayaran
  paymentMethod: PaymentMethod;
  bankName: string;
  paymentProofUrl?: string;
  paymentProofName?: string;
  ewalletType?: string;

  // Step 7: Order Result
  confirmedOrder?: {
    id: number;
    order_no: string;
    total: number;
    created_at: string;
  } | null;
}

export interface ServiceItem {
  id: number;
  category_id: number;
  name: string;
  unit: string;
  price: number;
  est_duration_hours: number;
  is_active: boolean;
  category?: { name: string };
}

export interface OutletItem {
  id: number;
  name: string;
  address: string;
  phone: string;
  open_hours: string;
}

interface OrderWizardContextType {
  currentStep: number;
  draft: OrderDraft;
  services: ServiceItem[];
  outlets: OutletItem[];
  stepErrors: Record<string, string>;
  isSubmitting: boolean;

  // Navigation
  goToStep: (step: number) => void;
  nextStep: () => boolean;
  prevStep: () => void;
  updateDraft: (updates: Partial<OrderDraft>) => void;
  resetDraft: () => void;
  loadRepeatOrder: (prevOrder: any) => void;

  // Calculations
  selectedService: ServiceItem | undefined;
  basePrice: number;
  itemsSubtotal: number;
  addOnFee: number;
  deliveryFee: number;
  grandTotal: number;
  estCompletionText: string;

  // Actions
  validateStep: (step: number) => boolean;
  applyPromo: (code: string) => Promise<{ success: boolean; message: string }>;
  submitOrder: () => Promise<{ success: boolean; error?: string; orderNo?: string }>;
}

const DEFAULT_DRAFT: OrderDraft = {
  serviceType: "cuci_setrika",
  speed: "reguler",
  selectedServiceId: 0,
  quantity: 3.5,
  parfum: "Sakura Blossom (Best Seller)",
  separateWhite: true,
  packaging: "fold",
  specialNotes: "",
  fulfillment: "pickup_delivery",
  outletId: 1, // Default outlet
  pickupDate: "Hari Ini",
  pickupTimeSlot: "09:00 - 11:00 WIB (Pagi)",
  address: "",
  addressBenchmark: "",
  savedAddressId: "",
  customerName: "",
  customerPhone: "",
  customerEmail: "",
  promoCode: "",
  promoDiscount: 0,
  paymentMethod: "cod",
  bankName: "BCA",
  paymentProofUrl: "",
  paymentProofName: "",
  ewalletType: "qris",
  confirmedOrder: null,
};

const OrderWizardContext = createContext<OrderWizardContextType | null>(null);

export function OrderWizardProvider({
  children,
  services,
  outlets,
  onOrderSuccess,
}: {
  children: React.ReactNode;
  services: ServiceItem[];
  outlets: OutletItem[];
  onOrderSuccess?: (orderNo: string) => void;
}) {
  const { user, token, addresses } = useAuth();
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [draft, setDraft] = useState<OrderDraft>(() => {
    // Attempt to restore draft from session
    if (typeof window !== "undefined") {
      try {
        const saved = sessionStorage.getItem("lh_order_draft");
        if (saved) return { ...DEFAULT_DRAFT, ...JSON.parse(saved) };
      } catch {}
    }
    return DEFAULT_DRAFT;
  });
  const [stepErrors, setStepErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync saved draft to sessionStorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        sessionStorage.setItem("lh_order_draft", JSON.stringify(draft));
      } catch {}
    }
  }, [draft]);

  // Autofill logged-in user details if customer
  useEffect(() => {
    if (user) {
      setDraft((prev) => ({
        ...prev,
        customerName: prev.customerName || user.name || "",
        customerPhone: prev.customerPhone || user.phone || "",
        customerEmail: prev.customerEmail || user.email || "",
        address: prev.address || (addresses[0]?.full_address ?? ""),
        savedAddressId: prev.savedAddressId || (addresses[0]?.id ?? ""),
      }));
    }
  }, [user, addresses]);

  // Auto-select correct matching serviceId based on serviceType and speed
  useEffect(() => {
    if (!services || services.length === 0) return;

    let matched: ServiceItem | undefined;
    const isExp = draft.speed === "express";

    if (draft.serviceType === "cuci_setrika") {
      matched = services.find((s) => {
        const n = s.name.toLowerCase();
        if (isExp) return n.includes("cuci") && n.includes("setrika") && n.includes("express");
        return n.includes("cuci") && n.includes("setrika") && !n.includes("express");
      });
    } else if (draft.serviceType === "cuci_kering") {
      matched = services.find((s) => {
        const n = s.name.toLowerCase();
        return n.includes("lipat") || (n.includes("cuci") && !n.includes("setrika"));
      });
    } else if (draft.serviceType === "setrika") {
      matched = services.find((s) => s.name.toLowerCase().includes("setrika saja"));
    } else if (draft.serviceType === "dry_clean") {
      matched = services.find((s) => s.name.toLowerCase().includes("dry clean"));
    } else if (draft.serviceType === "satuan") {
      matched = services.find((s) => s.unit === "pcs" && !s.name.toLowerCase().includes("dry clean"));
    }

    if (!matched && services.length > 0) {
      matched = services[0];
    }

    if (matched && matched.id !== draft.selectedServiceId) {
      setDraft((prev) => ({ ...prev, selectedServiceId: matched!.id }));
    }
  }, [draft.serviceType, draft.speed, services]);

  // Find currently active service object
  const selectedService = useMemo(() => {
    return services.find((s) => s.id === draft.selectedServiceId) || services[0];
  }, [services, draft.selectedServiceId]);

  // Base price per unit
  const basePrice = selectedService ? selectedService.price : 8000;

  // Add-on fee calculation:
  // e.g. Hanger packaging: +Rp 2.500/pcs or flat +Rp 5.000 for order
  const addOnFee = useMemo(() => {
    let fee = 0;
    if (draft.packaging === "hanger") fee += 5000;
    return fee;
  }, [draft.packaging]);

  // Items Subtotal
  const itemsSubtotal = useMemo(() => {
    return Math.round(basePrice * draft.quantity);
  }, [basePrice, draft.quantity]);

  // Delivery Fee calculation
  // Free delivery if >= 50.000 or drop_off
  const deliveryFee = useMemo(() => {
    if (draft.fulfillment === "drop_off") return 0;
    if (itemsSubtotal >= 50000) return 0;
    return 10000;
  }, [draft.fulfillment, itemsSubtotal]);

  // Grand Total calculation
  const grandTotal = useMemo(() => {
    const raw = itemsSubtotal + addOnFee + deliveryFee - (draft.promoDiscount || 0);
    return Math.max(0, raw);
  }, [itemsSubtotal, addOnFee, deliveryFee, draft.promoDiscount]);

  // Estimated completion string
  const estCompletionText = useMemo(() => {
    if (draft.speed === "express") {
      if (selectedService?.est_duration_hours && selectedService.est_duration_hours <= 6) {
        return "6 Jam Siap (Kilat)";
      }
      return "24 Jam Siap (1 Hari)";
    }
    return selectedService ? `${selectedService.est_duration_hours} Jam (Standar 2 Hari)` : "48 Jam (2 Hari)";
  }, [draft.speed, selectedService]);

  const updateDraft = (updates: Partial<OrderDraft>) => {
    setDraft((prev) => ({ ...prev, ...updates }));
    setStepErrors({});
  };

  const validateStep = (step: number): boolean => {
    const errors: Record<string, string> = {};

    if (step === 1) {
      if (!draft.selectedServiceId) {
        errors.service = "Silakan pilih salah satu layanan.";
      }
    } else if (step === 2) {
      if (!draft.quantity || draft.quantity <= 0) {
        errors.quantity = "Perkiraan berat atau jumlah item harus lebih dari 0.";
      }
    } else if (step === 3) {
      if (draft.fulfillment === "pickup_delivery") {
        if (!draft.address.trim()) {
          errors.address = "Alamat penjemputan lengkap wajib diisi.";
        }
        if (!draft.pickupDate) {
          errors.pickupDate = "Pilih tanggal penjemputan.";
        }
        if (!draft.pickupTimeSlot) {
          errors.pickupTimeSlot = "Pilih slot waktu penjemputan.";
        }
      } else {
        if (!draft.outletId) {
          errors.outletId = "Silakan pilih workshop/outlet drop-off tujuan.";
        }
      }
    } else if (step === 4) {
      if (!draft.customerName.trim()) {
        errors.customerName = "Nama lengkap wajib diisi.";
      }
      if (!draft.customerPhone.trim() || draft.customerPhone.replace(/\D/g, "").length < 9) {
        errors.customerPhone = "Nomor WhatsApp aktif minimal 9 digit angka.";
      }
    } else if (step === 6) {
      if (draft.paymentMethod === "transfer" && !draft.bankName) {
        errors.bankName = "Pilih bank tujuan transfer.";
      }
    }

    setStepErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const goToStep = (step: number) => {
    // Only allow jumping back, or jumping forward if valid
    if (step < currentStep) {
      setCurrentStep(step);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (validateStep(currentStep)) {
      setCurrentStep(step);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const nextStep = (): boolean => {
    if (!validateStep(currentStep)) {
      return false;
    }
    const next = Math.min(7, currentStep + 1);
    setCurrentStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
    return true;
  };

  const prevStep = () => {
    setCurrentStep((prev) => Math.max(1, prev - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resetDraft = () => {
    setDraft({
      ...DEFAULT_DRAFT,
      customerName: user?.name || "",
      customerPhone: user?.phone || "",
      address: addresses[0]?.full_address || "",
    });
    setCurrentStep(1);
    setStepErrors({});
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("lh_order_draft");
    }
  };

  // Step 9: "Pesan Lagi" feature that restores previous order preferences
  const loadRepeatOrder = (prevOrder: any) => {
    if (!prevOrder) return;
    const firstItem = prevOrder.items?.[0];
    const svc = firstItem?.service;

    let sType: ServiceType = "cuci_setrika";
    const sName = (svc?.name || "").toLowerCase();
    if (sName.includes("setrika saja")) sType = "setrika";
    else if (sName.includes("lipat") || sName.includes("cuci kering")) sType = "cuci_kering";
    else if (sName.includes("dry clean")) sType = "dry_clean";
    else if (svc?.unit === "pcs") sType = "satuan";

    const isExp = sName.includes("express") || sName.includes("kilat");

    // Extract notes
    const rawNote = prevOrder.notes || "";
    let parfum = "Sakura Blossom (Best Seller)";
    if (rawNote.includes("Lavender")) parfum = "Lavender Relaxing";
    else if (rawNote.includes("Ocean")) parfum = "Ocean Fresh";
    else if (rawNote.includes("Bebas Parfum") || rawNote.includes("Tanpa Parfum")) parfum = "Tanpa Parfum / Bebas Alergi";

    const isHanger = rawNote.includes("Gantung") || rawNote.includes("hanger");

    setDraft((prev) => ({
      ...prev,
      serviceType: sType,
      speed: isExp ? "express" : "reguler",
      selectedServiceId: svc?.id || prev.selectedServiceId,
      quantity: firstItem?.quantity || 3.5,
      parfum,
      packaging: isHanger ? "hanger" : "fold",
      fulfillment: prevOrder.fulfillment_type || "pickup_delivery",
      outletId: prevOrder.outlet_id || 1,
      address: prevOrder.deliveries?.[0]?.address?.full_address || prev.address,
      customerName: prevOrder.customer?.name || prev.customerName,
      customerPhone: prevOrder.customer?.phone || prev.customerPhone,
      confirmedOrder: null,
    }));

    setCurrentStep(2); // Jump right to details for quick reorder
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Apply promo coupon
  const applyPromo = async (code: string): Promise<{ success: boolean; message: string }> => {
    if (!code.trim()) {
      return { success: false, message: "Masukkan kode voucher promo." };
    }
    try {
      const res = await fetch("/api/promos/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim(), subtotal: itemsSubtotal }),
      });
      const data = await res.json();
      if (data.success && data.data) {
        updateDraft({
          promoCode: code.toUpperCase().trim(),
          promoDiscount: data.data.discount_amount,
        });
        return {
          success: true,
          message: `Voucher ${code.toUpperCase()} berhasil diterapkan! Hemat Rp ${data.data.discount_amount.toLocaleString("id-ID")}`,
        };
      }
      return { success: false, message: data.error || "Voucher tidak valid atau tidak aktif." };
    } catch {
      return { success: false, message: "Gagal memverifikasi kode promo." };
    }
  };

  // Submit order to API
  const submitOrder = async (): Promise<{ success: boolean; error?: string; orderNo?: string }> => {
    setIsSubmitting(true);
    try {
      const notesFormatted = [
        `Parfum: ${draft.parfum}`,
        draft.separateWhite ? "Pisah Pakaian Putih: YA" : "Pisah Pakaian Putih: TIDAK",
        `Kemasan: ${draft.packaging === "hanger" ? "Gantung Hanger" : "Lipat Plastik Segel"}`,
        draft.specialNotes ? `Catatan: ${draft.specialNotes}` : "",
        draft.fulfillment === "pickup_delivery" ? `Jadwal Jemput: ${draft.pickupDate} (${draft.pickupTimeSlot})` : "",
        draft.addressBenchmark ? `Patokan: ${draft.addressBenchmark}` : "",
        `Metode Bayar: ${draft.paymentMethod.toUpperCase()}${draft.paymentMethod === "transfer" ? ` (${draft.bankName})` : ""}`,
      ]
        .filter(Boolean)
        .join(" | ");

      const payload: Record<string, unknown> = {
        outlet_id: draft.outletId || 1,
        fulfillment_type: draft.fulfillment,
        order_source: "online",
        promo_code: draft.promoDiscount > 0 ? draft.promoCode : undefined,
        notes: notesFormatted,
        payment_method: draft.paymentMethod,
        proof_url: draft.paymentProofUrl || undefined,
        items: [
          {
            service_id: draft.selectedServiceId,
            quantity: draft.quantity,
            note: `${draft.speed.toUpperCase()} - ${draft.parfum}`,
          },
        ],
      };

      if (user) {
        if (draft.fulfillment === "pickup_delivery") {
          if (draft.savedAddressId) {
            payload.address_id = draft.savedAddressId;
          } else {
            payload.guest_address = draft.address;
          }
        }
      } else {
        // Guest checkout
        payload.guest_name = draft.customerName.trim();
        payload.guest_phone = draft.customerPhone.trim();
        if (draft.fulfillment === "pickup_delivery") {
          payload.guest_address = draft.address.trim();
        }
      }

      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch("/api/orders", {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success && data.data) {
        const confirmed = {
          id: data.data.id,
          order_no: data.data.order_no,
          total: data.data.total,
          created_at: data.data.created_at,
        };
        updateDraft({ confirmedOrder: confirmed });
        setCurrentStep(7); // Jump to Confirmation Step
        if (onOrderSuccess) onOrderSuccess(data.data.order_no);
        return { success: true, orderNo: data.data.order_no };
      }
      return { success: false, error: data.error || "Gagal membuat pesanan." };
    } catch {
      return { success: false, error: "Koneksi ke server gagal saat mendaftarkan pesanan." };
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <OrderWizardContext.Provider
      value={{
        currentStep,
        draft,
        services,
        outlets,
        stepErrors,
        isSubmitting,
        goToStep,
        nextStep,
        prevStep,
        updateDraft,
        resetDraft,
        loadRepeatOrder,
        selectedService,
        basePrice,
        itemsSubtotal,
        addOnFee,
        deliveryFee,
        grandTotal,
        estCompletionText,
        validateStep,
        applyPromo,
        submitOrder,
      }}
    >
      {children}
    </OrderWizardContext.Provider>
  );
}

export function useOrderWizard() {
  const context = useContext(OrderWizardContext);
  if (!context) {
    throw new Error("useOrderWizard must be used within an OrderWizardProvider");
  }
  return context;
}
