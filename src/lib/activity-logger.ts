import { NextRequest } from "next/server";
import { prisma } from "./prisma";

export type ActivityCategory =
  | "auth"
  | "order"
  | "payment"
  | "delivery"
  | "review"
  | "system";

export interface LogActivityParams {
  userId?: number | null;
  actorName: string;
  actorRole: string;
  action: string;
  category: ActivityCategory;
  entityType?: string | null;
  entityId?: string | null;
  description: string;
  metadata?: Record<string, unknown> | null;
  req?: NextRequest | Request | null;
}

export function extractClientIp(req?: NextRequest | Request | null): string | null {
  if (!req) return null;
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim().slice(0, 64);
  }
  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp.trim().slice(0, 64);
  return null;
}

/**
 * Mencatat aktivitas pengguna/staf ke tabel activity_logs secara aman (non-blocking).
 */
export async function logActivity(params: LogActivityParams): Promise<void> {
  try {
    const ip = extractClientIp(params.req);
    await prisma.activityLog.create({
      data: {
        user_id: params.userId ?? null,
        actor_name: params.actorName.slice(0, 120),
        actor_role: params.actorRole.slice(0, 32),
        action: params.action.slice(0, 64),
        category: params.category,
        entity_type: params.entityType ?? null,
        entity_id: params.entityId ?? null,
        description: params.description,
        metadata: params.metadata ? JSON.stringify(params.metadata) : null,
        ip_address: ip,
      },
    });
  } catch (err) {
    console.warn("ActivityLog write skipped:", err);
  }
}
