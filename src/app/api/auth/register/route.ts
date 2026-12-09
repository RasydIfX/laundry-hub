import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, signToken } from "@/lib/auth";
import { logActivity } from "@/lib/activity-logger";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, phone, email, password } = body;

    if (!name || !phone || !password) {
      return NextResponse.json(
        { success: false, error: "Nama, nomor HP, dan password wajib diisi." },
        { status: 400 }
      );
    }

    // Check if phone already registered
    const existingPhone = await prisma.user.findUnique({
      where: { phone: phone.trim() },
    });

    const isGuestAccount = existingPhone?.password_hash === "$2a$10$temporaryGuestPasswordHash123456789";

    if (existingPhone && !isGuestAccount) {
      return NextResponse.json(
        { success: false, error: "Nomor WhatsApp/HP sudah terdaftar." },
        { status: 409 }
      );
    }

    if (email) {
      const existingEmail = await prisma.user.findUnique({
        where: { email: email.trim().toLowerCase() },
      });
      if (existingEmail && existingEmail.id !== existingPhone?.id) {
        return NextResponse.json(
          { success: false, error: "Email sudah terdaftar." },
          { status: 409 }
        );
      }
    }

    const passwordHash = await hashPassword(password);

    const user = isGuestAccount && existingPhone
      ? await prisma.user.update({
          where: { id: existingPhone.id },
          data: {
            name: name.trim(),
            email: email ? email.trim().toLowerCase() : existingPhone.email,
            password_hash: passwordHash,
          },
          select: {
            id: true,
            name: true,
            phone: true,
            email: true,
            role: true,
            created_at: true,
          },
        })
      : await prisma.user.create({
          data: {
            name: name.trim(),
            phone: phone.trim(),
            email: email ? email.trim().toLowerCase() : null,
            password_hash: passwordHash,
            role: "customer",
          },
          select: {
            id: true,
            name: true,
            phone: true,
            email: true,
            role: true,
            created_at: true,
          },
        });

    const token = signToken({
      id: user.id,
      name: user.name,
      phone: user.phone,
      email: user.email,
      role: user.role,
    });

    const res = NextResponse.json(
      {
        success: true,
        message: "Registrasi berhasil.",
        data: {
          user,
          token,
        },
      },
      { status: 201 }
    );

    res.cookies.set("token", token, {
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60,
      path: "/",
    });

    await logActivity({
      userId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: "AUTH_REGISTER",
      category: "auth",
      entityType: "user",
      entityId: String(user.id),
      description: `Pelanggan baru "${user.name}" (${user.phone}) mendaftar akun.`,
      req,
    });

    return res;
  } catch (error) {
    console.error("Register Error:", error);
    return NextResponse.json(
      { success: false, error: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}
