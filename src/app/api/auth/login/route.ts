import { NextResponse } from "next/server";
import { z } from "zod";
import { dbStore, toPublicUser } from "@/lib/db/store";
import { createSessionCookie, verifyPassword } from "@/lib/auth/session";

const loginSchema = z.object({
  email: z.string().email("Geçerli bir e-posta adresi giriniz."),
  password: z.string().min(1, "Şifre gereklidir."),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Geçersiz giriş bilgileri." }, { status: 400 });
    }

    const user = dbStore.findUserByEmail(parsed.data.email);
    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return NextResponse.json({ error: "E-posta veya şifre hatalı." }, { status: 401 });
    }

    await createSessionCookie({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    });
    dbStore.addAuditLog({
      userId: user.id,
      action: "USER_LOGIN",
      resourceType: "session",
      resourceId: user.id,
      metadata: {},
    });

    return NextResponse.json({ user: toPublicUser(user) });
  } catch {
    return NextResponse.json({ error: "Giriş işlemi başarısız oldu." }, { status: 500 });
  }
}
