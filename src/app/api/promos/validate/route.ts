import { NextRequest, NextResponse } from "next/server";
import { calculatePromoDiscount } from "@/lib/order-engine";
import { getAuthUser } from "@/lib/auth";
import { logActivity } from "@/lib/activity-logger";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { code, subtotal } = body;

    if (!code) {
      return NextResponse.json(
        { success: false, error: "Kode voucher tidak boleh kosong." },
        { status: 400 }
      );
    }

    const authUser = await getAuthUser(req);
    const result = await calculatePromoDiscount(code, Number(subtotal || 0));

    if (result.error) {
      await logActivity({
        userId: authUser?.id || null,
        actorName: authUser?.name || "Pelanggan / Tamu",
        actorRole: authUser?.role || "guest",
        action: "PROMO_VALIDATION_FAILED",
        category: "order",
        entityType: "promo",
        entityId: code.trim().toUpperCase(),
        description: `Gagal memakai kode promo "${code.trim().toUpperCase()}": ${result.error}`,
        metadata: { code: code.trim().toUpperCase(), subtotal: Number(subtotal || 0), error: result.error },
        req,
      });
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 422 }
      );
    }

    await logActivity({
      userId: authUser?.id || null,
      actorName: authUser?.name || "Pelanggan / Tamu",
      actorRole: authUser?.role || "guest",
      action: "PROMO_VALIDATED",
      category: "order",
      entityType: "promo",
      entityId: code.trim().toUpperCase(),
      description: `Kode promo "${code.trim().toUpperCase()}" valid, potongan Rp ${result.discountAmount.toLocaleString("id-ID")}.`,
      metadata: {
        code: code.trim().toUpperCase(),
        subtotal: Number(subtotal || 0),
        discount_amount: result.discountAmount,
      },
      req,
    });

    return NextResponse.json({
      success: true,
      message: "Voucher promo berhasil diterapkan.",
      data: {
        code: code.trim().toUpperCase(),
        promo_id: result.promoId,
        discount_amount: result.discountAmount,
      },
    });
  } catch (error) {
    console.error("Validate Promo Error:", error);
    return NextResponse.json(
      { success: false, error: "Terjadi kesalahan saat memvalidasi promo." },
      { status: 500 }
    );
  }
}
