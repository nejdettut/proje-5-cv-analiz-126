import { describe, expect, it } from "vitest";
import { parseCvTextNode } from "@/lib/engines/pdfExtractor";
import { runFullCvAnalysis } from "@/lib/engines/cvAnalyzer";
import { generateReportPdfBuffer } from "@/lib/engines/pdfReport";
import { signSessionToken, verifySessionToken } from "@/lib/auth/session";
import type { AnalysisRecord, MarketResearchPayload } from "@/types/cv";

const SAMPLE_CV = `
Mehmet Kaya
Kıdemli Veri Analisti
İstanbul, Türkiye | mehmet.kaya@example.com

EĞİTİM
Orta Doğu Teknik Üniversitesi - İstatistik (2016 - 2020)

İŞ DENEYİMİ
Kıdemli Veri Analisti | Teknoloji A.Ş. (2022 - Devam)
- Python ve SQL kullanarak haftalık raporlama süresini %35 kısalttı.
Veri Analisti | Finans Çözümleri (2020 - 2022)
- Power BI ve Excel ile 12 yönetim panosu tasarladı.

TEKNİK YETKİNLİKLER
Python, SQL, Power BI, Excel, PostgreSQL, Veri Analizi, Makine Öğrenmesi

SERTİFİKALAR
Microsoft Certified: Power BI Data Analyst Associate

YABANCI DİLLER
İngilizce (C1)

YÖNETİM VE KİŞİSEL BECERİLER
Proje Yönetimi, Agile, Analitik Düşünme, İletişim
`;

describe("CV Intelligence Core Engines & Security", () => {
  it("extracts structured 13-field CV data accurately", () => {
    const extracted = parseCvTextNode(SAMPLE_CV);
    expect(extracted.fullName).toBe("Mehmet Kaya");
    expect(extracted.profession).toContain("Veri");
    expect(extracted.technicalSkills).toContain("Python");
    expect(extracted.technicalSkills).toContain("SQL");
    expect(extracted.technicalSkills).toContain("Power BI");
    expect(extracted.education.length).toBeGreaterThan(0);
    expect(extracted.experiences.length).toBeGreaterThan(0);
    expect(extracted.languages.some((l) => l.includes("İngilizce"))).toBe(true);
  });

  it("produces evidence-based analysis, skill comparison, and 3-horizon roadmap", async () => {
    const extracted = parseCvTextNode(SAMPLE_CV);
    const mockMarket: MarketResearchPayload = {
      query: "data analyst",
      researchedAt: new Date().toISOString(),
      totalListingsFound: 5,
      freshListingsCount: 5,
      summary: "Test piyasa özeti",
      dataWarning: null,
      sources: [{ name: "Remotive API", type: "resmi-api", status: "Başarılı", count: 5, note: "OK" }],
      listings: [],
      topDemandedSkills: [
        { skill: "Python", count: 5, percentage: 100 },
        { skill: "SQL", count: 5, percentage: 100 },
        { skill: "Cloud", count: 4, percentage: 80 },
        { skill: "dbt", count: 3, percentage: 60 },
      ],
      workModeDistribution: [{ name: "Uzaktan", value: 5 }],
      roleDemandDistribution: [{ role: "Data Analyst", demandIndex: 85, listingsCount: 5 }],
    };

    const result = await runFullCvAnalysis(SAMPLE_CV, extracted, mockMarket);
    expect(result.scores.careerFit).toBeGreaterThan(40);
    expect(result.scores.atsScore).toBeGreaterThan(40);
    expect(result.comparison.missingSkills).toContain("Cloud");
    expect(result.comparison.missingSkills).toContain("dbt");
    expect(result.roadmap.shortTerm.length).toBeGreaterThan(0);
    expect(result.roadmap.midTerm.length).toBeGreaterThan(0);
    expect(result.roadmap.longTerm.length).toBeGreaterThan(0);
  });

  it("generates a valid A4 Turkish PDF buffer", async () => {
    const extracted = parseCvTextNode(SAMPLE_CV);
    const market: MarketResearchPayload = {
      query: "data analyst",
      researchedAt: new Date().toISOString(),
      totalListingsFound: 0,
      freshListingsCount: 0,
      summary: "Şeffaf test özeti: ğüşıöç ĞÜŞİÖÇ",
      dataWarning: "Test uyarısı",
      sources: [{ name: "Remotive API", type: "resmi-api", status: "Kısmi", count: 0, note: "Test" }],
      listings: [],
      topDemandedSkills: [],
      workModeDistribution: [],
      roleDemandDistribution: [],
    };
    const full = await runFullCvAnalysis(SAMPLE_CV, extracted, market);
    const record: AnalysisRecord = {
      id: "test-analysis-1",
      userId: "user-1",
      cvDocumentId: "cv-1",
      cvFileName: "mehmet-kaya-cv.pdf",
      candidateName: extracted.fullName,
      profession: extracted.profession,
      specialization: extracted.specialization,
      analysisEngine: full.analysisEngine,
      scores: full.scores,
      executiveSummary: full.executiveSummary,
      analysis: full.analysis,
      market,
      comparison: full.comparison,
      roadmap: full.roadmap,
      researchedAt: market.researchedAt,
      createdAt: new Date().toISOString(),
    };

    const pdfBuffer = await generateReportPdfBuffer(record);
    expect(pdfBuffer.subarray(0, 4).toString("utf8")).toBe("%PDF");
    expect(pdfBuffer.length).toBeGreaterThan(3000);
  });

  it("signs and verifies HMAC session tokens securely and rejects tampering", () => {
    const token = signSessionToken({ uid: "u-123", role: "user", exp: Date.now() + 60_000 });
    const verified = verifySessionToken(token);
    expect(verified?.uid).toBe("u-123");
    expect(verifySessionToken(`${token}tampered`)).toBeNull();
  });
});
