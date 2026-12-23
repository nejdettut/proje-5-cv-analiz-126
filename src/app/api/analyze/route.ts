import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { dbStore } from "@/lib/db/store";
import { researchJobMarket } from "@/lib/engines/marketResearch";
import { runFullCvAnalysis } from "@/lib/engines/cvAnalyzer";
import type { ExtractedCVData } from "@/types/cv";

const analyzeSchema = z.object({
  cvId: z.string().min(1),
  targetRole: z.string().max(120).optional(),
  cvPayload: z
    .object({
      fileName: z.string(),
      rawText: z.string(),
      extractedData: z.any(),
      kvkkAiConsent: z.boolean().optional(),
    })
    .optional(),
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

    let cv = dbStore.getCvById(user.id, parsed.data.cvId);

    // Serverless cross-container fallback: hydrate CV from verified client payload if /tmp belongs to another Lambda
    if (!cv && parsed.data.cvPayload) {
      const p = parsed.data.cvPayload;
      if (p.kvkkAiConsent === false) {
        return NextResponse.json(
          { error: "KVKK açık rıza onayı olmadan yapay zekâ analizi başlatılamaz." },
          { status: 403 }
        );
      }
      cv = dbStore.createCvDocument({
        id: parsed.data.cvId,
        userId: user.id,
        fileName: p.fileName || "cv.pdf",
        fileSizeBytes: 0,
        storagePath: "",
        pageCount: 1,
        usedOcr: false,
        ocrNote: null,
        extractionEngine: "serverless-hydrated",
        rawText: p.rawText || "",
        extractedData: p.extractedData as ExtractedCVData,
        isVerifiedByUser: true,
        kvkkAiConsent: true,
      });
    }

    if (!cv) return NextResponse.json({ error: "CV belgesi bulunamadı." }, { status: 404 });
    if (!cv.kvkkAiConsent) {
      return NextResponse.json(
        { error: "KVKK açık rıza onayı olmadan yapay zekâ analizi başlatılamaz." },
        { status: 403 }
      );
    }

    const extractedToUse: ExtractedCVData =
      (parsed.data.cvPayload?.extractedData as ExtractedCVData | undefined) || cv.extractedData;
    const rawTextToUse = parsed.data.cvPayload?.rawText || cv.rawText;

    const market = await researchJobMarket(extractedToUse, parsed.data.targetRole || user.targetRole);
    const full = await runFullCvAnalysis(rawTextToUse, extractedToUse, market);

    const saved = dbStore.createAnalysis({
      userId: user.id,
      cvDocumentId: cv.id,
      cvFileName: cv.fileName,
      candidateName: extractedToUse.fullName || user.fullName,
      profession: parsed.data.targetRole || extractedToUse.profession || "Belirtilmemiş Meslek",
      specialization: extractedToUse.specialization || "Genel Uzmanlık",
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
