import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

function toWibDateStr(date: Date): string {
  const wib = new Date(date.getTime() + WIB_OFFSET_MS);
  const y = wib.getUTCFullYear();
  const m = String(wib.getUTCMonth() + 1).padStart(2, "0");
  const d = String(wib.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatShortDateId(dateStr: string): string {
  const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const parts = dateStr.split("-");
  if (parts.length === 2) {
    const mIdx = Math.max(0, Math.min(11, Number(parts[1]) - 1));
    return `${months[mIdx]} ${parts[0]}`;
  }
  const mIdx = Math.max(0, Math.min(11, Number(parts[1]) - 1));
  return `${parts[2]} ${months[mIdx]}`;
}

function parseWibStart(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00.000+07:00`);
}

function parseWibEnd(dateStr: string): Date {
  return new Date(`${dateStr}T23:59:59.999+07:00`);
}

function isValidDateStr(val: string | null): val is string {
  return Boolean(val && /^\d{4}-\d{2}-\d{2}$/.test(val));
}

export async function GET(req: NextRequest) {
  const { errorResponse } = await requireAuth(req, ["admin"]);
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(req.url);
    const period = searchParams.get("period") || "month";
    const startParam = searchParams.get("startDate");
    const endParam = searchParams.get("endDate");

    const now = new Date();
    const todayWib = toWibDateStr(now);
    const [nowYear, nowMonth] = todayWib.split("-");

    let startStr: string;
    let endStr: string;

    if (isValidDateStr(startParam) && isValidDateStr(endParam)) {
      startStr = startParam <= endParam ? startParam : endParam;
      endStr = startParam <= endParam ? endParam : startParam;
    } else if (period === "day") {
      startStr = todayWib;
      endStr = todayWib;
    } else if (period === "7d") {
      const d = new Date(parseWibStart(todayWib).getTime() - 6 * 24 * 60 * 60 * 1000);
      startStr = toWibDateStr(d);
      endStr = todayWib;
    } else if (period === "30d") {
      const d = new Date(parseWibStart(todayWib).getTime() - 29 * 24 * 60 * 60 * 1000);
      startStr = toWibDateStr(d);
      endStr = todayWib;
    } else {
      startStr = `${nowYear}-${nowMonth}-01`;
      endStr = todayWib;
    }

    const startDate = parseWibStart(startStr);
    const endDate = parseWibEnd(endStr);

    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      return NextResponse.json(
        { success: false, error: "Format tanggal tidak valid. Gunakan YYYY-MM-DD." },
        { status: 400 }
      );
    }

    // 1. Orders within selected date range (excluding cancelled for revenue)
    const ordersInRange = await prisma.order.findMany({
      where: {
        created_at: { gte: startDate, lte: endDate },
        status: { not: "cancelled" },
      },
      orderBy: { created_at: "asc" },
      include: {
        customer: { select: { name: true, phone: true } },
        outlet: { select: { name: true } },
        payments: {
          orderBy: { created_at: "desc" },
          take: 1,
          select: { method: true, status: true, paid_at: true },
        },
        items: {
          select: {
            quantity: true,
            subtotal: true,
            service: { select: { name: true, unit: true } },
          },
        },
      },
    });

    const totalRevenue = ordersInRange.reduce((acc, o) => acc + o.total, 0);
    const totalSubtotal = ordersInRange.reduce((acc, o) => acc + o.subtotal, 0);
    const totalDiscount = ordersInRange.reduce((acc, o) => acc + o.discount_amount, 0);
    const totalDeliveryFee = ordersInRange.reduce((acc, o) => acc + o.delivery_fee, 0);
    const paidRevenue = ordersInRange
      .filter((o) => o.payments[0]?.status === "paid")
      .reduce((acc, o) => acc + o.total, 0);

    // 2. Build daily or monthly revenue chart series
    const dayDiff = Math.round((parseWibStart(endStr).getTime() - parseWibStart(startStr).getTime()) / (24 * 60 * 60 * 1000)) + 1;
    const granularity: "daily" | "monthly" = dayDiff > 93 ? "monthly" : "daily";

    const bucketMap = new Map<
      string,
      {
        date: string;
        label: string;
        revenue: number;
        paid_revenue: number;
        subtotal: number;
        discount: number;
        orders: number;
      }
    >();

    if (granularity === "daily") {
      let cursor = parseWibStart(startStr);
      const limit = parseWibStart(endStr);
      while (cursor.getTime() <= limit.getTime()) {
        const key = toWibDateStr(cursor);
        bucketMap.set(key, {
          date: key,
          label: formatShortDateId(key),
          revenue: 0,
          paid_revenue: 0,
          subtotal: 0,
          discount: 0,
          orders: 0,
        });
        cursor = new Date(cursor.getTime() + 24 * 60 * 60 * 1000);
      }
    } else {
      const [sy, sm] = startStr.split("-").map(Number);
      const [ey, em] = endStr.split("-").map(Number);
      let y = sy;
      let m = sm;
      while (y < ey || (y === ey && m <= em)) {
        const key = `${y}-${String(m).padStart(2, "0")}`;
        bucketMap.set(key, {
          date: key,
          label: formatShortDateId(key),
          revenue: 0,
          paid_revenue: 0,
          subtotal: 0,
          discount: 0,
          orders: 0,
        });
        m += 1;
        if (m > 12) {
          m = 1;
          y += 1;
        }
      }
    }

    for (const o of ordersInRange) {
      const wibDate = toWibDateStr(o.created_at);
      const key = granularity === "daily" ? wibDate : wibDate.slice(0, 7);
      const entry = bucketMap.get(key) || {
        date: key,
        label: formatShortDateId(key),
        revenue: 0,
        paid_revenue: 0,
        subtotal: 0,
        discount: 0,
        orders: 0,
      };
      entry.revenue += o.total;
      entry.subtotal += o.subtotal;
      entry.discount += o.discount_amount;
      entry.orders += 1;
      if (o.payments[0]?.status === "paid") {
        entry.paid_revenue += o.total;
      }
      bucketMap.set(key, entry);
    }

    const chartSeries = Array.from(bucketMap.values());

    // 3. Order counts by status within date range
    const allOrders = await prisma.order.groupBy({
      by: ["status"],
      _count: { id: true },
      where: { created_at: { gte: startDate, lte: endDate } },
    });

    const statusCounts: Record<string, number> = {};
    allOrders.forEach((g) => {
      statusCounts[g.status] = g._count.id;
    });

    // 4. Top services within date range
    const topServices = await prisma.orderItem.groupBy({
      by: ["service_id"],
      where: {
        order: {
          created_at: { gte: startDate, lte: endDate },
          status: { not: "cancelled" },
        },
      },
      _sum: { quantity: true, subtotal: true },
      _count: { id: true },
      orderBy: { _sum: { subtotal: "desc" } },
      take: 10,
    });

    const serviceIds = topServices.map((s) => s.service_id);
    const serviceDetails = await prisma.service.findMany({
      where: { id: { in: serviceIds } },
      include: { category: true },
    });
    const serviceMap = new Map(serviceDetails.map((s) => [s.id, s]));

    const topServicesData = topServices.map((s) => {
      const svc = serviceMap.get(s.service_id);
      return {
        service_id: s.service_id,
        name: svc?.name || "Unknown",
        category: svc?.category?.name || "Unknown",
        unit: svc?.unit || "-",
        order_count: s._count.id,
        total_quantity: s._sum.quantity || 0,
        total_revenue: s._sum.subtotal || 0,
      };
    });

    // 5. Customer count
    const customerCount = await prisma.user.count({
      where: { role: "customer", created_at: { gte: startDate, lte: endDate } },
    });

    const totalCustomers = await prisma.user.count({
      where: { role: "customer" },
    });

    // 6. Average rating
    const avgRating = await prisma.review.aggregate({
      _avg: { rating: true },
      _count: { id: true },
    });

    // 7. Pending payments
    const pendingPayments = await prisma.payment.count({
      where: { status: "pending" },
    });

    const transactions = ordersInRange.map((o) => ({
      id: o.id,
      order_no: o.order_no,
      created_at: o.created_at.toISOString(),
      date_wib: toWibDateStr(o.created_at),
      customer_name: o.customer.name,
      customer_phone: o.customer.phone,
      outlet_name: o.outlet.name,
      fulfillment_type: o.fulfillment_type,
      status: o.status,
      payment_method: o.payments[0]?.method || "-",
      payment_status: o.payments[0]?.status || "pending",
      services_summary: o.items.map((it) => `${it.service.name} (${it.quantity} ${it.service.unit})`).join(", "),
      subtotal: o.subtotal,
      discount_amount: o.discount_amount,
      delivery_fee: o.delivery_fee,
      total: o.total,
    }));

    return NextResponse.json({
      success: true,
      data: {
        period,
        period_start: startStr,
        period_end: endStr,
        granularity,
        revenue: {
          total: totalRevenue,
          paid_total: paidRevenue,
          unpaid_total: totalRevenue - paidRevenue,
          subtotal: totalSubtotal,
          discount: totalDiscount,
          delivery_fee: totalDeliveryFee,
          order_count: ordersInRange.length,
          avg_order: ordersInRange.length > 0 ? Math.round(totalRevenue / ordersInRange.length) : 0,
        },
        chart_series: chartSeries,
        transactions,
        orders_by_status: statusCounts,
        top_services: topServicesData,
        customers: {
          new_this_period: customerCount,
          total: totalCustomers,
        },
        reviews: {
          average_rating: avgRating._avg.rating ? Math.round(avgRating._avg.rating * 10) / 10 : 0,
          total_reviews: avgRating._count.id,
        },
        pending_payments: pendingPayments,
      },
    });
  } catch (error) {
    console.error("Reports Error:", error);
    return NextResponse.json({ success: false, error: "Gagal menghasilkan laporan." }, { status: 500 });
  }
}
