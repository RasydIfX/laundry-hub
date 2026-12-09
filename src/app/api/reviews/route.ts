import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, getAuthUser } from "@/lib/auth";
import { logActivity } from "@/lib/activity-logger";

export async function GET() {
  try {
    const reviews = await prisma.review.findMany({
      include: {
        customer: { select: { id: true, name: true } },
        order: { select: { id: true, order_no: true } },
      },
      orderBy: { created_at: "desc" },
      take: 20,
    });

    return NextResponse.json({
      success: true,
      data: reviews,
    });
  } catch (error) {
    console.error("Fetch Reviews Error:", error);
    return NextResponse.json({ success: false, error: "Gagal memuat ulasan pelanggan." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    const body = await req.json();
    const { order_id, rating, comment, phone } = body;

    if (!order_id || !rating) {
      return NextResponse.json(
        { success: false, error: "ID pesanan dan rating (1-5) wajib diisi." },
        { status: 400 }
      );
    }

    const ratingNum = parseInt(rating, 10);
    if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      return NextResponse.json(
        { success: false, error: "Rating harus berupa angka antara 1 sampai 5." },
        { status: 400 }
      );
    }

    const order = await prisma.order.findUnique({
      where: { id: Number(order_id) },
      include: { customer: true },
    });

    if (!order) {
      return NextResponse.json(
        { success: false, error: "Pesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    // Otorisasi: pengguna terautentikasi atau tamu dengan verifikasi nomor WhatsApp
    if (authUser) {
      if (order.customer_id !== authUser.id && authUser.role !== "admin") {
        return NextResponse.json(
          { success: false, error: "Pesanan tidak valid atau bukan milik akun Anda." },
          { status: 403 }
        );
      }
    } else {
      if (!phone) {
        return NextResponse.json(
          { success: false, error: "Silakan sertakan nomor WhatsApp untuk verifikasi ulasan." },
          { status: 401 }
        );
      }
      const cleanReq = String(phone).replace(/\D/g, "");
      const cleanCust = order.customer.phone.replace(/\D/g, "");
      if (!cleanCust.endsWith(cleanReq.slice(-8)) && !cleanReq.endsWith(cleanCust.slice(-8))) {
        return NextResponse.json(
          { success: false, error: "Nomor WhatsApp tidak cocok dengan data pemesan nota ini." },
          { status: 403 }
        );
      }
    }

    if (order.status !== "completed") {
      return NextResponse.json(
        { success: false, error: "Ulasan hanya dapat diberikan setelah pesanan berstatus Selesai." },
        { status: 400 }
      );
    }

    // Check if review already exists
    const existing = await prisma.review.findUnique({
      where: { order_id: Number(order_id) },
    });

    if (existing) {
      return NextResponse.json(
        { success: false, error: "Anda sudah memberikan ulasan untuk pesanan ini." },
        { status: 409 }
      );
    }

    const review = await prisma.review.create({
      data: {
        order_id: Number(order_id),
        customer_id: order.customer_id,
        rating: ratingNum,
        comment: comment ? comment.trim() : null,
      },
      include: {
        customer: { select: { id: true, name: true } },
      },
    });

    await logActivity({
      userId: authUser?.id || order.customer_id,
      actorName: authUser?.name || order.customer.name,
      actorRole: authUser?.role || "customer",
      action: "REVIEW_SUBMITTED",
      category: "review",
      entityType: "order",
      entityId: order.order_no,
      description: `Pelanggan memberikan rating ${ratingNum}/5 untuk pesanan #${order.order_no}${comment ? `: "${comment.trim()}"` : ""}.`,
      req,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Terima kasih! Ulasan Anda telah berhasil disimpan.",
        data: review,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create Review Error:", error);
    return NextResponse.json({ success: false, error: "Gagal menyimpan ulasan." }, { status: 500 });
  }
}
