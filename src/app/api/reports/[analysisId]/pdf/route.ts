import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { dbStore } from "@/lib/db/store";
import { generateReportPdfBuffer } from "@/lib/engines/pdfReport";

export async function GET(
  req: Request,
  context: { params: Promise<{ analysisId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });

  const { analysisId } = await context.params;
  const record = dbStore.getAnalysisById(user.id, analysisId);
  if (!record) return NextResponse.json({ error: "Rapor bulunamadı." }, { status: 404 });

  const pdfBuffer = await generateReportPdfBuffer(record);
  const url = new URL(req.url);
  const inline = url.searchParams.get("inline") === "1";
  const safeName = (record.candidateName || "cv-intelligence")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="cv-intelligence-${safeName || "rapor"}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
