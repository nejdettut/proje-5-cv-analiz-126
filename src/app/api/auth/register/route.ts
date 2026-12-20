import { NextResponse } from "next/server";
import { z } from "zod";
import { dbStore, toPublicUser } from "@/lib/db/store";
import { createSessionCookie } from "@/lib/auth/session";

const registerSchema = z.object({
  fullName: z.string().min(2, "Ad soyad en az 2 karakter olmalıdır.").max(80),
  email: z.string().email("Geçerli bir e-posta adresi giriniz."),
  password: z.string().min(8, "Şifre en az 8 karakter olmalıdır.").max(72),
  kvkkConsentAccepted: z.boolean().refine((v) => v === true, {
    message: "Devam edebilmek için KVKK Aydınlatma Metni onayı gereklidir.",
  }),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Geçersiz kayıt bilgileri." },
        { status: 400 }
      );
    }

    const user = dbStore.createUser(parsed.data);
    await createSessionCookie({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    });

    return NextResponse.json({ user: toPublicUser(user) }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Kayıt sırasında hata oluştu.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
