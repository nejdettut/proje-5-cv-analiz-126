import { NextResponse } from "next/server";
import { z } from "zod";
import { clearSessionCookie, getCurrentUser } from "@/lib/auth/session";
import { dbStore } from "@/lib/db/store";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ user: null }, { status: 401 });
  return NextResponse.json({ user });
}

const patchSchema = z.object({
  fullName: z.string().min(2).max(80).optional(),
  targetRole: z.string().max(120).optional(),
  kvkkConsentAccepted: z.boolean().optional(),
  dataRetentionDays: z.number().int().min(30).max(1095).optional(),
});

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });

  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Geçersiz profil bilgileri." }, { status: 400 });
  }
  const updated = dbStore.updateUser(user.id, parsed.data);
  return NextResponse.json({ user: updated });
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });

  dbStore.deleteUserAndAllData(user.id);
  await clearSessionCookie();
  return NextResponse.json({ deleted: true });
}
