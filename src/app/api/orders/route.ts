import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { createOrder } from "@/lib/order-engine";
import { logActivity } from "@/lib/activity-logger";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const orderNo = searchParams.get("order_no");
    const phone = searchParams.get("phone");
    const status = searchParams.get("status");
    const outletId = searchParams.get("outlet_id");
    const search = searchParams.get("q");

    // Public / Guest tracking by specific order_no
    if (orderNo) {
      const order = await prisma.order.findUnique({
        where: { order_no: orderNo.trim() },
        include: {
          items: { include: { service: { include: { category: true } } } },
          customer: { select: { id: true, name: true, phone: true } },
          outlet: true,
          promo: true,
          payments: true,
          deliveries: { include: { courier: { select: { id: true, name: true, phone: true } }, address: true } },
          status_logs: {
            include: { user: { select: { id: true, name: true, role: true } } },
            orderBy: { created_at: "asc" },
          },
          review: true,
        },
      });

      if (!order) {
        return NextResponse.json(
          { success: false, error: "Pesanan dengan nomor tersebut tidak ditemukan." },
          { status: 404 }
        );
      }

      // Verifikasi nomor WhatsApp jika parameter phone diberikan
      if (phone) {
        const cleanReqPhone = phone.replace(/\D/g, "");
        const cleanCustPhone = order.customer.phone.replace(/\D/g, "");
        const match =
          cleanCustPhone.endsWith(cleanReqPhone.slice(-8)) ||
          cleanReqPhone.endsWith(cleanCustPhone.slice(-8));
        if (!match) {
          await logActivity({
            actorName: phone,
            actorRole: "guest",
            action: "ORDER_TRACK_DENIED",
            category: "order",
            entityType: "order",
            entityId: order.order_no,
            description: `Percobaan pelacakan nota #${order.order_no} ditolak (No. WhatsApp "${phone}" tidak cocok).`,
            metadata: { order_no: order.order_no, input_phone: phone },
            req,
          });
          return NextResponse.json(
            { success: false, error: "Nomor WhatsApp tidak cocok dengan data pemesan nota ini." },
            { status: 403 }
          );
        }
      }

      const authTracker = await getAuthUser(req);
      await logActivity({
        userId: authTracker?.id || null,
        actorName: authTracker?.name || order.customer.name,
        actorRole: authTracker?.role || (phone ? "guest" : "customer"),
        action: "ORDER_TRACKED",
        category: "order",
        entityType: "order",
        entityId: order.order_no,
        description: `Halaman pelacakan nota #${order.order_no} dibuka (status saat ini: ${order.status}).`,
        metadata: {
          order_no: order.order_no,
          status: order.status,
          via_phone_verification: Boolean(phone),
        },
        req,
      });

      return NextResponse.json({ success: true, data: order });
    }

    // Role-filtered listing
    const authUser = await getAuthUser(req);
    const where: Record<string, unknown> = {};

    if (!authUser) {
      return NextResponse.json(
        { success: false, error: "Diperlukan autentikasi untuk melihat daftar pesanan." },
        { status: 401 }
      );
    }

    if (authUser.role === "customer") {
      where.customer_id = authUser.id;
    } else if (authUser.role === "kurir") {
      where.deliveries = {
        some: { courier_id: authUser.id },
      };
    }
    // admin and kasir see all orders

    if (status) {
      where.status = status;
    }

    if (outletId) {
      where.outlet_id = parseInt(outletId, 10);
    }

    if (search) {
      where.OR = [
        { order_no: { contains: search } },
        { customer: { name: { contains: search } } },
        { customer: { phone: { contains: search } } },
      ];
    }

    const orders = await prisma.order.findMany({
      where,
      include: {
        items: { include: { service: true } },
        customer: { select: { id: true, name: true, phone: true } },
        outlet: true,
        promo: true,
        payments: true,
        deliveries: { include: { courier: { select: { id: true, name: true, phone: true } } } },
        status_logs: {
          include: { user: { select: { id: true, name: true, role: true } } },
          orderBy: { created_at: "desc" },
          take: 1,
        },
      },
      orderBy: { created_at: "desc" },
      take: 100,
    });

    return NextResponse.json({
      success: true,
      data: orders,
    });
  } catch (error) {
    console.error("Fetch Orders Error:", error);
    return NextResponse.json(
      { success: false, error: "Gagal mengambil daftar pesanan." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const authUser = await getAuthUser(req);

    let customerId: number | null = null;

    if (authUser && authUser.role === "customer") {
      customerId = authUser.id;
    } else {
      // Walk-in order created by kasir/admin, or guest checkout
      const { guest_name, guest_phone, guest_address } = body;
      if (!guest_name || !guest_phone) {
        return NextResponse.json(
          { success: false, error: "Nama dan nomor WhatsApp pelanggan wajib diisi." },
          { status: 400 }
        );
      }

      // Check or create customer
      let customer = await prisma.user.findUnique({
        where: { phone: guest_phone.trim() },
      });

      if (!customer) {
        customer = await prisma.user.create({
          data: {
            name: guest_name.trim(),
            phone: guest_phone.trim(),
            password_hash: "$2a$10$temporaryGuestPasswordHash123456789",
            role: "customer",
          },
        });

        if (guest_address) {
          await prisma.address.create({
            data: {
              user_id: customer.id,
              label: "Alamat Utama",
              full_address: guest_address.trim(),
              is_default: true,
            },
          });
        }
      }

      customerId = customer.id;
    }

    const {
      outlet_id,
      promo_code,
      order_source = authUser?.role === "kasir" ? "walk_in" : "online",
      fulfillment_type = "drop_off",
      address_id,
      notes,
      items,
      scheduled_at,
    } = body;

    if (!outlet_id) {
      return NextResponse.json(
        { success: false, error: "Pilih workshop / outlet tujuan." },
        { status: 400 }
      );
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { success: false, error: "Minimal pilih satu item layanan laundry." },
        { status: 400 }
      );
    }

    let finalAddressId = address_id ? Number(address_id) : undefined;
    if (!finalAddressId && fulfillment_type === "pickup_delivery") {
      if (body.guest_address) {
        const newAddr = await prisma.address.create({
          data: {
            user_id: customerId,
            label: "Alamat Jemput",
            full_address: String(body.guest_address).trim(),
            is_default: true,
          },
        });
        finalAddressId = newAddr.id;
      } else {
        const defaultAddr = await prisma.address.findFirst({
          where: { user_id: customerId },
          orderBy: { is_default: "desc" },
        });
        if (defaultAddr) {
          finalAddressId = defaultAddr.id;
        } else {
          const fallbackAddr = await prisma.address.create({
            data: {
              user_id: customerId,
              label: "Alamat Jemput Pelanggan",
              full_address: "Jl. Teuku Umar, Kedaton, Bandar Lampung",
              is_default: true,
            },
          });
          finalAddressId = fallbackAddr.id;
        }
      }
    }

    const order = await createOrder({
      customer_id: customerId,
      outlet_id: Number(outlet_id),
      promo_code,
      order_source,
      fulfillment_type,
      address_id: finalAddressId,
      notes,
      items: items.map((i: { service_id: number; quantity: number; note?: string }) => ({
        service_id: Number(i.service_id),
        quantity: Number(i.quantity),
        note: i.note,
      })),
      changed_by: authUser?.id || customerId,
      scheduled_at,
    });

    // Inisialisasi record pembayaran jika metode pembayaran disertakan
    if (body.payment_method) {
      await prisma.payment.create({
        data: {
          order_id: order.id,
          method: String(body.payment_method),
          amount: order.total,
          status: "pending",
          proof_url: body.proof_url ? String(body.proof_url) : null,
          gateway_ref: body.gateway_ref ? String(body.gateway_ref) : null,
        },
      });
    }

    await logActivity({
      userId: authUser?.id || order.customer_id,
      actorName: authUser?.name || order.customer.name,
      actorRole: authUser?.role || "customer",
      action: "ORDER_CREATED",
      category: "order",
      entityType: "order",
      entityId: order.order_no,
      description: `Pesanan baru #${order.order_no} (${order_source === "walk_in" ? "Walk-in Kasir" : "Online"}) untuk ${order.customer.name} senilai Rp ${order.total.toLocaleString("id-ID")}.`,
      metadata: {
        order_id: order.id,
        order_no: order.order_no,
        sumber: order_source,
        metode_pengambilan: fulfillment_type,
        pelanggan: order.customer.name,
        whatsapp: order.customer.phone,
        outlet: order.outlet.name,
        promo: promo_code || null,
        metode_bayar: body.payment_method || "belum dipilih",
        subtotal: order.subtotal,
        diskon: order.discount_amount,
        ongkir: order.delivery_fee,
        total: order.total,
        item: order.items.map((it) => `${it.service.name} (${it.quantity} ${it.service.unit})`),
      },
      req,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Pesanan laundry berhasil dibuat.",
        data: order,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : "Gagal memproses pesanan.";
    console.error("Create Order Error:", error);
    return NextResponse.json(
      { success: false, error: errMessage },
      { status: 400 }
    );
  }
}
