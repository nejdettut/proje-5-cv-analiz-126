import fs from "fs";
import path from "path";
import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import type { AnalysisRecord } from "@/types/cv";
import { formatDateTR } from "@/lib/utils";

const NAVY = rgb(11 / 255, 31 / 255, 58 / 255);
const BLUE = rgb(30 / 255, 111 / 255, 255 / 255);
const LIGHT_BG = rgb(245 / 255, 247 / 255, 250 / 255);
const MUTED = rgb(75 / 255, 85 / 255, 99 / 255);
const DARK = rgb(31 / 255, 41 / 255, 55 / 255);
const WHITE = rgb(1, 1, 1);
const ACCENT = rgb(255 / 255, 201 / 255, 60 / 255);

function loadUnicodeFontBytes(): { regular: Uint8Array; bold: Uint8Array } | null {
  const bundledDir = path.join(process.cwd(), "public", "fonts");
  const candidates: Array<[string, string]> = [
    [path.join(bundledDir, "NotoSans-Regular.ttf"), path.join(bundledDir, "NotoSans-Bold.ttf")],
    ["C:\\Windows\\Fonts\\arial.ttf", "C:\\Windows\\Fonts\\arialbd.ttf"],
    ["C:\\Windows\\Fonts\\segoeui.ttf", "C:\\Windows\\Fonts\\segoeuib.ttf"],
    ["/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"],
  ];
  for (const [reg, bold] of candidates) {
    if (fs.existsSync(reg) && fs.existsSync(bold)) {
      return {
        regular: new Uint8Array(fs.readFileSync(reg)),
        bold: new Uint8Array(fs.readFileSync(bold)),
      };
    }
  }
  return null;
}

function sanitizeIfStandard(text: string, hasUnicode: boolean): string {
  if (hasUnicode) return text;
  const map: Record<string, string> = {
    ğ: "g", Ğ: "G", ş: "s", Ş: "S", ı: "i", İ: "I", ö: "o", Ö: "O", ü: "u", Ü: "U", ç: "c", Ç: "C",
  };
  return text.replace(/[ğĞşŞıİöÖüÜçÇ]/g, (c) => map[c] || c);
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ");
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (font.widthOfTextAtSize(test, size) <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [""];
}

export async function generateReportPdfBuffer(record: AnalysisRecord): Promise<Buffer> {
  // 1. Önce Python FastAPI ReportLab servisini dene (grafikli kurumsal A4 PDF)
  const fastApiUrl = process.env.FASTAPI_URL || "http://127.0.0.1:8001";
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${fastApiUrl}/generate-report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        candidate_name: record.candidateName,
        profession: record.profession,
        specialization: record.specialization,
        report_date: formatDateTR(record.createdAt),
        scores: record.scores,
        summary: record.executiveSummary,
        analysis: record.analysis,
        market: record.market,
        comparison: record.comparison,
        roadmap: record.roadmap,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      const ab = await res.arrayBuffer();
      return Buffer.from(ab);
    }
  } catch {
    // FastAPI kapalıysa yerleşik Node.js pdf-lib Türkçe A4 üreticisi devreye girer
  }

  // 2. Yerleşik Node.js A4 Türkçe PDF üreticisi (pdf-lib + fontkit + TrueType)
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`CV Intelligence Raporu - ${record.candidateName}`);
  pdfDoc.setAuthor("CV Intelligence Platform");

  const fontBytes = loadUnicodeFontBytes();
  let fontReg: PDFFont;
  let fontBold: PDFFont;
  let hasUnicode = false;

  if (fontBytes) {
    pdfDoc.registerFontkit(fontkit);
    fontReg = await pdfDoc.embedFont(fontBytes.regular);
    fontBold = await pdfDoc.embedFont(fontBytes.bold);
    hasUnicode = true;
  } else {
    fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);
    fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  }

  const clean = (s: string) => sanitizeIfStandard(s || "", hasUnicode);
  const A4_W = 595.28;
  const A4_H = 841.89;
  const M = 48;
  const MAX_W = A4_W - M * 2;
  const reportDate = formatDateTR(record.createdAt);

  // ---- SAYFA 1: KAPAK & İÇİNDEKİLER ----
  const cover = pdfDoc.addPage([A4_W, A4_H]);
  cover.drawRectangle({ x: 0, y: A4_H - 120, width: A4_W, height: 120, color: NAVY });
  cover.drawRectangle({ x: 0, y: A4_H - 125, width: A4_W, height: 5, color: ACCENT });
  cover.drawText(clean("CV INTELLIGENCE  |  AI DESTEKLİ KARİYER ANALİZ PLATFORMU"), {
    x: M,
    y: A4_H - 55,
    size: 11,
    font: fontBold,
    color: ACCENT,
  });
  cover.drawText(clean("KAPSAMLI KARİYER ANALİZİ VE İŞ PİYASASI RAPORU"), {
    x: M,
    y: A4_H - 88,
    size: 18,
    font: fontBold,
    color: WHITE,
  });

  // Aday bilgi kartı
  cover.drawRectangle({ x: M, y: A4_H - 285, width: MAX_W, height: 130, color: LIGHT_BG });
  cover.drawText(clean(record.candidateName || "Aday Profili"), {
    x: M + 18,
    y: A4_H - 185,
    size: 20,
    font: fontBold,
    color: NAVY,
  });
  cover.drawText(clean(`${record.profession || "Meslek Belirtilmedi"}  •  ${record.specialization || "Genel Uzmanlık"}`), {
    x: M + 18,
    y: A4_H - 210,
    size: 11,
    font: fontBold,
    color: BLUE,
  });
  cover.drawText(clean(`Rapor Tarihi: ${reportDate}   |   Analiz Motoru: ${record.analysisEngine}`), {
    x: M + 18,
    y: A4_H - 235,
    size: 9.5,
    font: fontReg,
    color: MUTED,
  });
  cover.drawText(
    clean(
      `Kariyer Uyumu: ${record.scores.careerFit}/100  |  CV Kalitesi: ${record.scores.cvQuality}/100  |  ATS: ${record.scores.atsScore}/100  |  Piyasa Rekabeti: ${record.scores.marketCompetitiveness}/100`
    ),
    { x: M + 18, y: A4_H - 260, size: 9.5, font: fontBold, color: NAVY }
  );

  // Görsel skor barları (Kapakta)
  let barY = A4_H - 335;
  cover.drawText(clean("Performans Özeti"), { x: M, y: barY + 18, size: 12, font: fontBold, color: NAVY });
  const scoreBars: Array<[string, number]> = [
    ["Kariyer Uyum Puanı", record.scores.careerFit],
    ["CV Kalite Puanı", record.scores.cvQuality],
    ["Teknik Yetkinlik", record.scores.technical],
    ["Piyasa Rekabet Gücü", record.scores.marketCompetitiveness],
    ["Gelişim Potansiyeli", record.scores.growthPotential],
    ["ATS Uyumluluk", record.scores.atsScore],
  ];
  for (const [lbl, val] of scoreBars) {
    cover.drawText(clean(lbl), { x: M, y: barY, size: 9, font: fontReg, color: DARK });
    cover.drawRectangle({ x: M + 145, y: barY - 2, width: 280, height: 10, color: LIGHT_BG });
    cover.drawRectangle({ x: M + 145, y: barY - 2, width: (280 * Math.max(0, Math.min(100, val))) / 100, height: 10, color: BLUE });
    cover.drawText(`${val}/100`, { x: M + 435, y: barY, size: 9, font: fontBold, color: NAVY });
    barY -= 22;
  }

  // İçindekiler
  let tocY = barY - 24;
  cover.drawText(clean("İçindekiler (16 Bölüm)"), { x: M, y: tocY, size: 12, font: fontBold, color: NAVY });
  tocY -= 18;
  const toc = [
    "1. Kapak Sayfası & İçindekiler",
    "2. Yönetici Özeti",
    "3. CV Genel Değerlendirmesi",
    "4. Mesleki Profil Analizi",
    "5. Güçlü Yönler (Kanıta Dayalı)",
    "6. Geliştirilmesi Gereken Yönler & Risk Analizi",
    "7. Teknik Beceri Analizi",
    "8. İş Piyasası Araştırması",
    "9. Rakip Aday Profilleri ve Karşılaştırma",
    "10. İş İlanları ve Uygun Pozisyonlar",
    "11. Beceri Açığı Analizi",
    "12. Kariyer Fırsatları",
    "13. Eğitim ve Sertifika Önerileri",
    "14. Kısa, Orta ve Uzun Vadeli Gelişim Planı",
    "15. Sonuç ve Kişisel Öneriler",
    "16. Araştırma Kaynakları ve Veri Tarihleri",
  ];
  for (let i = 0; i < toc.length; i++) {
    const colX = i < 8 ? M : M + 250;
    const rowY = tocY - (i % 8) * 15;
    cover.drawText(clean(toc[i]), { x: colX, y: rowY, size: 8.5, font: fontReg, color: MUTED });
  }

  // ---- İÇERİK SAYFALARI YARDIMCISI ----
  let page: PDFPage = pdfDoc.addPage([A4_W, A4_H]);
  let y = A4_H - M;

  const ensureSpace = (needed: number) => {
    if (y - needed < 56) {
      page = pdfDoc.addPage([A4_W, A4_H]);
      y = A4_H - M;
    }
  };

  const addHeading = (title: string) => {
    ensureSpace(34);
    y -= 8;
    page.drawRectangle({ x: M, y: y - 4, width: 4, height: 16, color: BLUE });
    page.drawText(clean(title), { x: M + 10, y, size: 13, font: fontBold, color: NAVY });
    y -= 20;
  };

  const addParagraph = (text: string, bold = false, size = 9.5, color = DARK) => {
    const f = bold ? fontBold : fontReg;
    const lines = wrapText(clean(text), f, size, MAX_W);
    for (const line of lines) {
      ensureSpace(15);
      page.drawText(line, { x: M, y, size, font: f, color });
      y -= size + 4.5;
    }
    y -= 3;
  };

  // Bölümler 2-16
  addHeading("2. Yönetici Özeti");
  addParagraph(record.executiveSummary);

  addHeading("3. CV Genel Değerlendirmesi");
  addParagraph(
    `ATS Puanı: ${record.analysis.cvQuality.atsScore}/100 | Dil ve Anlatım: ${record.analysis.cvQuality.languageQuality} | Ölçülebilir Başarı Sayısı: ${record.analysis.cvQuality.measurableAchievementsCount}`,
    true
  );
  for (const f of record.analysis.cvQuality.findings) addParagraph(`• ${f}`);

  addHeading("4. Mesleki Profil Analizi");
  addParagraph(
    `Deneyim Seviyesi: ${record.analysis.professionalCompetence.experienceLevel} | Uzmanlık Derinliği: ${record.analysis.professionalCompetence.specializationDepth}`,
    true
  );
  addParagraph(record.analysis.professionalCompetence.summary);

  addHeading("5. Güçlü Yönler (Kanıta Dayalı)");
  for (const s of record.analysis.strengths) {
    addParagraph(`• ${s.title} (${s.impact} Etki): ${s.detail} [Kanıt: ${s.evidence}]`);
  }

  addHeading("6. Geliştirilmesi Gereken Yönler ve Risk Analizi");
  for (const w of record.analysis.weaknesses) {
    addParagraph(`• ${w.title} (${w.impact}): ${w.detail} [Kanıt: ${w.evidence}]`);
  }
  for (const r of record.analysis.risks) {
    addParagraph(`• [Risk – ${r.category}] ${r.title}: ${r.detail}`, false, 9, MUTED);
  }

  addHeading("7. Teknik Beceri Analizi");
  addParagraph(`Mevcut Beceriler: ${record.comparison.presentSkills.join(", ") || "Belirtilmedi"}`);
  addParagraph(`Avantaj Sağlayan Beceriler: ${record.comparison.advantageSkills.join(", ") || "Genel yetkinlikler"}`);

  addHeading("8. İş Piyasası Araştırması");
  addParagraph(record.market.summary);
  if (record.market.dataWarning) addParagraph(`Veri Notu: ${record.market.dataWarning}`, false, 9, MUTED);

  addHeading("9. Rakip Aday Profilleri ve Karşılaştırmalı Değerlendirme");
  addParagraph(
    `Piyasa rekabet puanınız ${record.scores.marketCompetitiveness}/100 olup, incelenen ilanlarla beceri eşleşme oranınız %${record.comparison.matchRate} seviyesindedir.`
  );

  addHeading("10. İş İlanları ve Uygun Pozisyonlar");
  if (record.market.listings.length > 0) {
    for (const job of record.market.listings.slice(0, 8)) {
      addParagraph(
        `• ${job.title} – ${job.company} (${job.location} / ${job.workMode}) | Uyum: %${job.matchScore} | Kaynak: ${job.source} | Tarih: ${formatDateTR(job.postedAt)}`,
        false,
        8.8
      );
    }
  } else {
    addParagraph("Canlı iş ilanı API'lerinden eşleşen ilan dönmedi; sahte ilan üretilmemiştir.", false, 9, MUTED);
  }

  addHeading("11. Beceri Açığı Analizi");
  addParagraph(`Eksik / Öncelikli Beceriler: ${record.comparison.missingSkills.join(", ") || "Belirgin açık tespit edilmedi."}`, true);
  for (const p of record.comparison.priorityLearningTopics) {
    addParagraph(`• ${p.skill} [${p.priority} | Talep: %${p.demandPercentage}]: ${p.reason}`);
  }

  addHeading("12. Kariyer Fırsatları");
  addParagraph(`Alternatif Roller: ${record.analysis.careerPotential.alternativeRoles.join(", ")}`);
  addParagraph(`Üst Pozisyon Yolu: ${record.analysis.careerPotential.nextLevelPath}`);
  addParagraph(`Uzaktan Çalışma Fırsatı: ${record.analysis.careerPotential.remoteOpportunity}`);

  addHeading("13. Eğitim ve Sertifika Önerileri");
  for (const c of record.roadmap.recommendedCertifications) addParagraph(`• ${c}`);

  addHeading("14. Kısa, Orta ve Uzun Vadeli Gelişim Planı");
  const phases: Array<[string, typeof record.roadmap.shortTerm]> = [
    ["Kısa Vade (0-3 Ay)", record.roadmap.shortTerm],
    ["Orta Vade (3-6 Ay)", record.roadmap.midTerm],
    ["Uzun Vade (6-12 Ay)", record.roadmap.longTerm],
  ];
  for (const [label, items] of phases) {
    addParagraph(label, true, 10.5, BLUE);
    for (const item of items) {
      addParagraph(
        `• ${item.title} [${item.priority} | ${item.estimatedDuration}] — Neden: ${item.whyNeeded} | Fayda: ${item.expectedBenefit} | Kaynaklar: ${item.resources.join(", ")}`
      );
    }
  }

  addHeading("15. Sonuç ve Kişisel Öneriler");
  addParagraph(record.roadmap.closingAdvice);

  addHeading("16. Araştırma Kaynakları ve Veri Tarihleri");
  addParagraph(`Araştırma Tarihi: ${formatDateTR(record.market.researchedAt)} | Toplam İncelenen İlan: ${record.market.totalListingsFound}`, true);
  for (const src of record.market.sources) {
    addParagraph(`• ${src.name} — Durum: ${src.status} (${src.count} ilan) | ${src.note}`, false, 8.8, MUTED);
  }

  // Sayfa numaraları ve altbilgi
  const pages = pdfDoc.getPages();
  pages.forEach((p, idx) => {
    p.drawLine({ start: { x: M, y: 34 }, end: { x: A4_W - M, y: 34 }, thickness: 0.5, color: LIGHT_BG });
    p.drawText(clean(`CV Intelligence | Gizli Kişisel Kariyer Raporu | ${reportDate}`), {
      x: M,
      y: 20,
      size: 8,
      font: fontReg,
      color: MUTED,
    });
    p.drawText(clean(`Sayfa ${idx + 1} / ${pages.length}`), {
      x: A4_W - M - 58,
      y: 20,
      size: 8,
      font: fontBold,
      color: MUTED,
    });
  });

  const bytes = await pdfDoc.save();
  return Buffer.from(bytes);
}
