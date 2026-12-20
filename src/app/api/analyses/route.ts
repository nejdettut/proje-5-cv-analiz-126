import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { dbStore } from "@/lib/db/store";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
  const analyses = dbStore.listAnalysesForUser(user.id);
  const reports = dbStore.listReportsForUser(user.id);
  return NextResponse.json({ analyses, reports });
}
