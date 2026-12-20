import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { dbStore } from "@/lib/db/store";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
  const { id } = await context.params;
  const analysis = dbStore.getAnalysisById(user.id, id);
  if (!analysis) return NextResponse.json({ error: "Analiz bulunamadı." }, { status: 404 });
  return NextResponse.json({ analysis });
}
