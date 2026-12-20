import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { dbStore } from "@/lib/db/store";
import { researchJobMarket } from "@/lib/engines/marketResearch";
import { runFullCvAnalysis } from "@/lib/engines/cvAnalyzer";

const analyzeSchema = z.object({
  cvId: z.string().min(1),
  targetRole: z.string().max(120).optional(),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = analyzeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Geçerli bir CV seçilmelidir." }, { status: 400 });
    }

    const cv = dbStore.getCvById(user.id, parsed.data.cvId);
    if (!cv) return NextResponse.json({ error: "CV belgesi bulunamadı." }, { status: 404 });
    if (!cv.kvkkAiConsent) {
      return NextResponse.json(
        { error: "KVKK açık rıza onayı olmadan yapay zekâ analizi başlatılamaz." },
        { status: 403 }
      );
    }

    const market = await researchJobMarket(cv.extractedData, parsed.data.targetRole || user.targetRole);
    const full = await runFullCvAnalysis(cv.rawText, cv.extractedData, market);

    const saved = dbStore.createAnalysis({
      userId: user.id,
      cvDocumentId: cv.id,
      cvFileName: cv.fileName,
      candidateName: cv.extractedData.fullName || user.fullName,
      profession: parsed.data.targetRole || cv.extractedData.profession || "Belirtilmemiş Meslek",
      specialization: cv.extractedData.specialization || "Genel Uzmanlık",
      analysisEngine: full.analysisEngine,
      scores: full.scores,
      executiveSummary: full.executiveSummary,
      analysis: full.analysis,
      market,
      comparison: full.comparison,
      roadmap: full.roadmap,
      researchedAt: market.researchedAt,
    });

    return NextResponse.json({ analysis: saved }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Analiz sırasında hata oluştu.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
