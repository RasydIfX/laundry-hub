import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const { errorResponse } = await requireAuth(req, ["admin"]);
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category") || "all";
    const role = searchParams.get("role") || "all";
    const search = (searchParams.get("search") || "").trim().toLowerCase();
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(100, Math.max(10, parseInt(searchParams.get("limit") || "25", 10) || 25));

    const where: Record<string, unknown> = {};
    if (category !== "all") {
      where.category = category;
    }
    if (role !== "all") {
      where.actor_role = role;
    }

    // Fetch filtered records (if search query exists, filter in JS for consistent case-insensitive matching on SQLite & PostgreSQL)
    const rawLogs = await prisma.activityLog.findMany({
      where,
      orderBy: { created_at: "desc" },
      take: search ? 500 : limit,
      skip: search ? 0 : (page - 1) * limit,
      include: {
        user: { select: { id: true, name: true, phone: true, role: true } },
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
          (item.entity_id || "").toLowerCase().includes(search)
        );
      });
      totalCount = filtered.length;
      logs = filtered.slice((page - 1) * limit, page * limit);
    } else {
      totalCount = await prisma.activityLog.count({ where });
    }

    // Category summary counters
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
