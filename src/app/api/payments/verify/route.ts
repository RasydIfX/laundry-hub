import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { verifyPayment } from "@/lib/payment-gateway";
import { logActivity } from "@/lib/activity-logger";

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    const body = await req.json();
    const { order_id, payment_id } = body;

    if (!order_id) {
      return NextResponse.json({ success: false, error: "Nomor ID pesanan wajib disertakan." }, { status: 400 });
    }

    const result = await verifyPayment(Number(order_id), payment_id ? Number(payment_id) : undefined, authUser?.id);

    await logActivity({
      userId: authUser?.id || null,
      actorName: authUser?.name || "Pelanggan / Gateway",
      actorRole: authUser?.role || "customer",
      action: "PAYMENT_VERIFIED",
      category: "payment",
      entityType: "payment",
      entityId: result.payment?.gateway_ref || String(order_id),
      description: `Verifikasi pembayaran LUNAS (${result.payment?.method?.toUpperCase() || "ONLINE"}) sebesar Rp ${result.payment?.amount?.toLocaleString("id-ID") || 0}.`,
      metadata: { order_id: Number(order_id), payment_id: result.payment?.id },
      req,
    });

    return NextResponse.json(result);
  } catch (error: unknown) {
    console.error("Payment Verify Error:", error);
    const errMessage = error instanceof Error ? error.message : "Gagal memverifikasi pembayaran.";
    return NextResponse.json({ success: false, error: errMessage }, { status: 400 });
  }
}
