import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, getAuthUser } from "@/lib/auth";
import { logActivity, ActivityCategory } from "@/lib/activity-logger";

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

function toWibDateStr(date: Date): string {
  const wib = new Date(date.getTime() + WIB_OFFSET_MS);
  const y = wib.getUTCFullYear();
  const m = String(wib.getUTCMonth() + 1).padStart(2, "0");
  const d = String(wib.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export async function GET(req: NextRequest) {
  // Eksklusif hanya Admin yang dapat melihat log aktivitas
  const { errorResponse } = await requireAuth(req, ["admin"]);
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category") || "all";
    const role = searchParams.get("role") || "all";
    const search = (searchParams.get("search") || "").trim().toLowerCase();
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(200, Math.max(10, parseInt(searchParams.get("limit") || "25", 10) || 25));

    const where: Record<string, unknown> = {};
    if (category !== "all") {
      where.category = category;
    }
    if (role !== "all") {
      where.actor_role = role;
    }
    if (startDate && /^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      const endStr = endDate && /^\d{4}-\d{2}-\d{2}$/.test(endDate) ? endDate : startDate;
      const s = startDate <= endStr ? startDate : endStr;
      const e = startDate <= endStr ? endStr : startDate;
      where.created_at = {
        gte: new Date(`${s}T00:00:00.000+07:00`),
        lte: new Date(`${e}T23:59:59.999+07:00`),
      };
    }

    const rawLogs = await prisma.activityLog.findMany({
      where,
      orderBy: { created_at: "desc" },
      take: search ? 1000 : limit,
      skip: search ? 0 : (page - 1) * limit,
      include: {
        user: { select: { id: true, name: true, phone: true, email: true, role: true } },
      },
    });

    let logs = rawLogs;
    let totalCount: number;

    if (search) {
      const filtered = rawLogs.filter((item) => {
        return (
          item.actor_name.toLowerCase().includes(search) ||
          item.action.toLowerCase().includes(search) ||
          item.description.toLowerCase().includes(search) ||
          (item.entity_id || "").toLowerCase().includes(search) ||
          (item.ip_address || "").toLowerCase().includes(search) ||
          (item.metadata || "").toLowerCase().includes(search)
        );
      });
      totalCount = filtered.length;
      logs = filtered.slice((page - 1) * limit, page * limit);
    } else {
      totalCount = await prisma.activityLog.count({ where });
    }

    const grouped = await prisma.activityLog.groupBy({
      by: ["category"],
      _count: { id: true },
    });
    const categoryCounts: Record<string, number> = {};
    let totalAll = 0;
    grouped.forEach((g) => {
      categoryCounts[g.category] = g._count.id;
      totalAll += g._count.id;
    });

    const todayStr = toWibDateStr(new Date());
    const todayCount = await prisma.activityLog.count({
      where: {
        created_at: {
          gte: new Date(`${todayStr}T00:00:00.000+07:00`),
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        logs,
        pagination: {
          page,
          limit,
          total: totalCount,
          total_pages: Math.max(1, Math.ceil(totalCount / limit)),
        },
        summary: {
          total_all: totalAll,
          today_count: todayCount,
          by_category: categoryCounts,
        },
      },
    });
  } catch (error) {
    console.error("Fetch Activity Logs Error:", error);
    return NextResponse.json(
      { success: false, error: "Gagal memuat log aktivitas." },
      { status: 500 }
    );
  }
}

const ALLOWED_CLIENT_EVENTS: Record<string, ActivityCategory> = {
  AUTH_LOGOUT: "auth",
  REPORT_EXPORT_EXCEL: "report",
  REPORT_EXPORT_PDF: "report",
  RECEIPT_PRINTED: "order",
};

/**
 * Mencatat event sisi-klien (logout, cetak struk kasir, export laporan PDF/Excel)
 */
export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (!authUser) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { action, entity_type, entity_id, description, metadata } = body;

    if (!action || !ALLOWED_CLIENT_EVENTS[action]) {
      return NextResponse.json({ success: false, error: "Event tidak diizinkan." }, { status: 400 });
    }

    await logActivity({
      userId: authUser.id,
      actorName: authUser.name,
      actorRole: authUser.role,
      action,
      category: ALLOWED_CLIENT_EVENTS[action],
      entityType: entity_type || null,
      entityId: entity_id || null,
      description: String(description || action),
      metadata: typeof metadata === "object" && metadata ? metadata : null,
      req,
    });

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error("Client Activity Log Error:", error);
    return NextResponse.json({ success: false, error: "Gagal mencatat aktivitas." }, { status: 500 });
  }
}
