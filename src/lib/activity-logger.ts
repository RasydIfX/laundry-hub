import { NextRequest } from "next/server";
import { prisma } from "./prisma";

export type ActivityCategory =
  | "auth"
  | "order"
  | "payment"
  | "delivery"
  | "review"
  | "catalog"
  | "user"
  | "report"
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

function summarizeUserAgent(ua: string | null): string | null {
  if (!ua) return null;
  let browser = "Browser";
  if (ua.includes("Edg/")) browser = "Edge";
  else if (ua.includes("Chrome/")) browser = "Chrome";
  else if (ua.includes("Firefox/")) browser = "Firefox";
  else if (ua.includes("Safari/") && !ua.includes("Chrome")) browser = "Safari";
  else if (ua.includes("curl") || ua.includes("Postman")) browser = "API Client";

  let os = "Unknown OS";
  if (ua.includes("Windows")) os = "Windows";
  else if (ua.includes("Android")) os = "Android";
  else if (ua.includes("iPhone") || ua.includes("iPad")) os = "iOS";
  else if (ua.includes("Mac OS")) os = "macOS";
  else if (ua.includes("Linux")) os = "Linux";

  return `${browser} / ${os}`;
}

/**
 * Mencatat aktivitas pengguna/staf ke tabel activity_logs secara aman dengan metadata detail.
 */
export async function logActivity(params: LogActivityParams): Promise<void> {
  try {
    const ip = extractClientIp(params.req);
    const rawUa = params.req?.headers.get("user-agent") || null;
    const deviceSummary = summarizeUserAgent(rawUa);

    let endpoint: string | null = null;
    if (params.req) {
      try {
        const urlPath = new URL(params.req.url).pathname;
        endpoint = `${params.req.method} ${urlPath}`;
      } catch {
        endpoint = null;
      }
    }

    const enrichedMeta: Record<string, unknown> = {
      ...(params.metadata || {}),
      ...(deviceSummary ? { perangkat: deviceSummary } : {}),
      ...(endpoint ? { endpoint } : {}),
      ...(rawUa ? { user_agent: rawUa.slice(0, 200) } : {}),
    };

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
        metadata: Object.keys(enrichedMeta).length > 0 ? JSON.stringify(enrichedMeta) : null,
        ip_address: ip,
      },
    });
  } catch (err) {
    console.warn("ActivityLog write skipped:", err);
  }
}
