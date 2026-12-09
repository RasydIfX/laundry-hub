import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { createPaymentCharge } from "@/lib/payment-gateway";
import { logActivity } from "@/lib/activity-logger";

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    const body = await req.json();
    const { order_id, method = "qris", bank = "bca", ewallet_channel = "gopay" } = body;

    if (!order_id) {
      return NextResponse.json({ success: false, error: "Nomor ID pesanan wajib disertakan." }, { status: 400 });
    }

    const chargeResult = await createPaymentCharge({
      order_id: Number(order_id),
      method,
      bank,
      ewallet_channel,
      user_id: authUser?.id,
    });

    await logActivity({
      userId: authUser?.id || null,
      actorName: authUser?.name || "Pelanggan / Tamu",
      actorRole: authUser?.role || "customer",
      action: "PAYMENT_GATEWAY_CHARGED",
      category: "payment",
      entityType: "order",
      entityId: chargeResult.order_no,
      description: `Membuat tagihan gateway ${chargeResult.channel_name} untuk #${chargeResult.order_no} senilai Rp ${chargeResult.amount.toLocaleString("id-ID")}.`,
      metadata: {
        order_id: chargeResult.order_id,
        method: chargeResult.method,
        channel: chargeResult.channel_name,
        gateway_ref: chargeResult.gateway_ref,
        va_number: chargeResult.va_number || null,
        amount: chargeResult.amount,
      },
      req,
    });

    return NextResponse.json({
      success: true,
      message: "Transaksi pembayaran gateway berhasil diinisialisasi.",
      data: chargeResult,
    });
  } catch (error: unknown) {
    console.error("Payment Charge Error:", error);
    const errMessage = error instanceof Error ? error.message : "Gagal memproses inisialisasi pembayaran gateway.";
    return NextResponse.json({ success: false, error: errMessage }, { status: 400 });
  }
}
