import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { dbStore } from "@/lib/db/store";
import type { ExtractedCVData } from "@/types/cv";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
  const { id } = await context.params;
  const cv = dbStore.getCvById(user.id, id);
  if (!cv) return NextResponse.json({ error: "CV bulunamadı." }, { status: 404 });
  return NextResponse.json({ cv });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
  const { id } = await context.params;
  const body = await req.json();
  const extractedData = body.extractedData as ExtractedCVData | undefined;
  if (!extractedData) {
    return NextResponse.json({ error: "Güncellenecek CV verisi eksik." }, { status: 400 });
  }
  const updated = dbStore.updateCvExtractedData(user.id, id, extractedData, true);
  if (!updated) return NextResponse.json({ error: "CV bulunamadı." }, { status: 404 });
  return NextResponse.json({ cv: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
  const { id } = await context.params;
  const ok = dbStore.deleteCvDocument(user.id, id);
  if (!ok) return NextResponse.json({ error: "CV bulunamadı." }, { status: 404 });
  return NextResponse.json({ deleted: true });
}
