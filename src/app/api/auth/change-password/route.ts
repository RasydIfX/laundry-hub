import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, comparePassword, hashPassword } from "@/lib/auth";
import { logActivity } from "@/lib/activity-logger";

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const { currentPassword, newPassword, confirmPassword } = body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return NextResponse.json(
        { success: false, error: "Password lama, password baru, dan konfirmasi password wajib diisi." },
        { status: 400 }
      );
    }

    if (String(newPassword).length < 6) {
      return NextResponse.json(
        { success: false, error: "Password baru minimal 6 karakter." },
        { status: 400 }
      );
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { success: false, error: "Konfirmasi password baru tidak cocok." },
        { status: 400 }
      );
    }

    if (currentPassword === newPassword) {
      return NextResponse.json(
        { success: false, error: "Password baru tidak boleh sama dengan password lama." },
        { status: 400 }
      );
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: user!.id },
    });

    if (!dbUser) {
      return NextResponse.json(
        { success: false, error: "Akun pengguna tidak ditemukan." },
        { status: 404 }
      );
    }

    const isOldValid = await comparePassword(String(currentPassword), dbUser.password_hash);
    if (!isOldValid) {
      await logActivity({
        userId: dbUser.id,
        actorName: dbUser.name,
        actorRole: dbUser.role,
        action: "AUTH_PASSWORD_CHANGE_FAILED",
        category: "auth",
        entityType: "user",
        entityId: String(dbUser.id),
        description: `${dbUser.name} (${dbUser.role}) gagal mengganti password karena password lama tidak sesuai.`,
        req,
      });

      return NextResponse.json(
        { success: false, error: "Password lama yang Anda masukkan salah." },
        { status: 400 }
      );
    }

    const newHash = await hashPassword(String(newPassword));
    await prisma.user.update({
      where: { id: dbUser.id },
      data: { password_hash: newHash },
    });

    await logActivity({
      userId: dbUser.id,
      actorName: dbUser.name,
      actorRole: dbUser.role,
      action: "AUTH_PASSWORD_CHANGED",
      category: "auth",
      entityType: "user",
      entityId: String(dbUser.id),
      description: `${dbUser.name} (${dbUser.role}) berhasil mengganti password akun.`,
      metadata: {
        user_id: dbUser.id,
        role: dbUser.role,
        phone: dbUser.phone,
      },
      req,
    });

    return NextResponse.json({
      success: true,
      message: "Password berhasil diperbarui.",
    });
  } catch (error) {
    console.error("Change Password Error:", error);
    return NextResponse.json(
      { success: false, error: "Terjadi kesalahan saat memperbarui password." },
      { status: 500 }
    );
  }
}
