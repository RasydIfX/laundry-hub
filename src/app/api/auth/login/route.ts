import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { comparePassword, signToken } from "@/lib/auth";
import { runDatabaseSeed } from "@/lib/seed-service";
import { logActivity } from "@/lib/activity-logger";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { identifier, password } = body; // identifier can be phone, email, or alias

    if (!identifier || !password) {
      return NextResponse.json(
        { success: false, error: "ID/Nomor HP dan password wajib diisi." },
        { status: 400 }
      );
    }

    const cleanIdentifier = identifier.trim();
    const lower = cleanIdentifier.toLowerCase();

    // Auto-seed if database is fresh / completely empty
    try {
      const userCount = await prisma.user.count();
      if (userCount === 0) {
        console.log("Database kosong terdeteksi, menjalankan auto-seed data default...");
        await runDatabaseSeed();
      }
    } catch (seedErr) {
      console.warn("Auto-seed check skipped:", seedErr);
    }

    // Find by phone, email, name, or ID alias (admin, kasir, kurir, etc.)
    let candidates = await prisma.user.findMany({
      where: {
        OR: [
          { phone: cleanIdentifier },
          { email: lower },
          { email: `${lower}@laundryhub.com` },
          { email: { startsWith: `${lower}@` } },
          { name: cleanIdentifier },
          { name: lower },
          ...(lower === "admin" ? [{ role: "admin" }] : []),
          ...(lower === "kasir" ? [{ role: "kasir" }] : []),
          ...(lower === "kurir" ? [{ role: "kurir" }] : []),
        ],
      },
      orderBy: { id: "asc" },
    });

    // Fallback case-insensitive name match (compatible with both SQLite and PostgreSQL)
    if (candidates.length === 0) {
      const allUsers = await prisma.user.findMany({
        orderBy: { id: "asc" },
      });
      candidates = allUsers.filter((u) => u.name.trim().toLowerCase() === lower);
    }

    if (candidates.length === 0) {
      return NextResponse.json(
        { success: false, error: "ID / Nomor HP atau password salah." },
        { status: 401 }
      );
    }

    // Match password across candidates (so temporary guest records don't shadow registered accounts)
    let user = null;
    for (const candidate of candidates) {
      const isMatch = await comparePassword(password, candidate.password_hash);
      if (isMatch) {
        user = candidate;
        break;
      }
    }

    if (!user) {
      await logActivity({
        actorName: cleanIdentifier,
        actorRole: "guest",
        action: "AUTH_LOGIN_FAILED",
        category: "auth",
        entityType: "user",
        description: `Percobaan login gagal untuk ID/HP "${cleanIdentifier}" (password tidak cocok).`,
        req,
      });
      return NextResponse.json(
        { success: false, error: "ID / Nomor HP atau password salah." },
        { status: 401 }
      );
    }

    if (!user.is_active) {
      return NextResponse.json(
        { success: false, error: "Akun Anda dinonaktifkan. Silakan hubungi admin." },
        { status: 403 }
      );
    }

    const token = signToken({
      id: user.id,
      name: user.name,
      phone: user.phone,
      email: user.email,
      role: user.role,
    });

    const userProfile = {
      id: user.id,
      name: user.name,
      phone: user.phone,
      email: user.email,
      role: user.role,
    };

    const res = NextResponse.json({
      success: true,
      message: "Login berhasil.",
      data: {
        user: userProfile,
        token,
      },
    });

    // Also set HTTP cookie for browser session convenience
    res.cookies.set("token", token, {
      httpOnly: false, // Accessible to client state
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60,
      path: "/",
    });

    await logActivity({
      userId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: "AUTH_LOGIN",
      category: "auth",
      entityType: "user",
      entityId: String(user.id),
      description: `${user.name} (${user.role}) berhasil login ke sistem.`,
      req,
    });

    return res;
  } catch (error) {
    console.error("Login Error:", error);
    return NextResponse.json(
      { success: false, error: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}
