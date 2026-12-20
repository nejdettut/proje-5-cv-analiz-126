"""
16 Bölümlü Kurumsal A4 Türkçe PDF Rapor Üretici (ReportLab).
Türkçe karakterler (ğ, ş, ı, İ, ö, ü, ç) için sistem TrueType fontlarını otomatik kaydeder.
"""
from __future__ import annotations

import io
import os
from typing import Any, Dict, List

from reportlab.graphics.charts.barcharts import VerticalBarChart
from reportlab.graphics.shapes import Drawing
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

NAVY = colors.HexColor("#0B1F3A")
BLUE = colors.HexColor("#1E6FFF")
LIGHT_BG = colors.HexColor("#F5F7FA")
YELLOW = colors.HexColor("#FFC93C")
MUTED = colors.HexColor("#4B5563")
BORDER = colors.HexColor("#D8E1EC")

_FONT_REGISTERED = False
FONT_REGULAR = "Helvetica"
FONT_BOLD = "Helvetica-Bold"


def _register_turkish_fonts() -> None:
    global _FONT_REGISTERED, FONT_REGULAR, FONT_BOLD
    if _FONT_REGISTERED:
        return
    candidates = [
        (r"C:\Windows\Fonts\arial.ttf", r"C:\Windows\Fonts\arialbd.ttf"),
        (r"C:\Windows\Fonts\segoeui.ttf", r"C:\Windows\Fonts\segoeuib.ttf"),
        ("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"),
    ]
    for reg_path, bold_path in candidates:
        if os.path.exists(reg_path) and os.path.exists(bold_path):
            pdfmetrics.registerFont(TTFont("CVSans", reg_path))
            pdfmetrics.registerFont(TTFont("CVSans-Bold", bold_path))
            FONT_REGULAR = "CVSans"
            FONT_BOLD = "CVSans-Bold"
            break
    _FONT_REGISTERED = True


def _esc(val: Any) -> str:
    s = str(val if val is not None else "")
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def _build_score_chart(scores: Dict[str, Any]) -> Drawing:
    d = Drawing(460, 175)
    chart = VerticalBarChart()
    chart.x = 35
    chart.y = 30
    chart.height = 125
    chart.width = 400
    labels = ["Kariyer\nUyumu", "CV\nKalitesi", "Teknik\nYetkinlik", "Piyasa\nRekabeti", "Gelişim\nPotansiyeli", "ATS\nUyum"]
    vals = [
        float(scores.get("careerFit", 0)),
        float(scores.get("cvQuality", 0)),
        float(scores.get("technical", 0)),
        float(scores.get("marketCompetitiveness", 0)),
        float(scores.get("growthPotential", 0)),
        float(scores.get("atsScore", 0)),
    ]
    chart.data = [vals]
    chart.valueAxis.valueMin = 0
    chart.valueAxis.valueMax = 100
    chart.valueAxis.valueStep = 20
    chart.categoryAxis.categoryNames = labels
    chart.categoryAxis.labels.fontName = FONT_REGULAR
    chart.categoryAxis.labels.fontSize = 8
    chart.valueAxis.labels.fontName = FONT_REGULAR
    chart.valueAxis.labels.fontSize = 8
    chart.bars[0].fillColor = BLUE
    chart.bars[0].strokeColor = NAVY
    d.add(chart)
    return d


def generate_corporate_pdf(payload: Dict[str, Any]) -> bytes:
    _register_turkish_fonts()
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=20 * mm,
        bottomMargin=18 * mm,
        title="CV Intelligence – Kariyer Analiz Raporu",
        author="CV Intelligence Platform",
    )

    base = getSampleStyleSheet()
    h1 = ParagraphStyle("CVH1", parent=base["Heading1"], fontName=FONT_BOLD, fontSize=16, leading=21, textColor=NAVY, spaceBefore=10, spaceAfter=6)
    h2 = ParagraphStyle("CVH2", parent=base["Heading2"], fontName=FONT_BOLD, fontSize=12, leading=16, textColor=BLUE, spaceBefore=8, spaceAfter=4)
    body = ParagraphStyle("CVBody", parent=base["BodyText"], fontName=FONT_REGULAR, fontSize=9.5, leading=14, textColor=colors.HexColor("#1F2937"), spaceAfter=4)
    small = ParagraphStyle("CVSmall", parent=body, fontSize=8.5, leading=12, textColor=MUTED)
    cover_title = ParagraphStyle("CVCoverTitle", fontName=FONT_BOLD, fontSize=26, leading=32, textColor=NAVY, spaceAfter=10)
    cover_sub = ParagraphStyle("CVCoverSub", fontName=FONT_REGULAR, fontSize=13, leading=18, textColor=BLUE, spaceAfter=18)

    candidate = payload.get("candidate_name") or "Aday Profili"
    profession = payload.get("profession") or "Belirtilmemiş Meslek"
    specialization = payload.get("specialization") or "Genel Uzmanlık"
    report_date = payload.get("report_date") or ""
    scores = payload.get("scores") or {}
    analysis = payload.get("analysis") or {}
    market = payload.get("market") or {}
    comparison = payload.get("comparison") or {}
    roadmap = payload.get("roadmap") or {}

    story: List[Any] = []

    # 1. KAPAK SAYFASI
    banner = Table([["CV INTELLIGENCE  |  AI DESTEKLİ KARİYER ANALİZ PLATFORMU"]], colWidths=[174 * mm])
    banner.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), NAVY),
        ("TEXTCOLOR", (0, 0), (-1, -1), colors.white),
        ("FONTNAME", (0, 0), (-1, -1), FONT_BOLD),
        ("FONTSIZE", (0, 0), (-1, -1), 10),
        ("TOPPADDING", (0, 0), (-1, -1), 10),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
        ("LEFTPADDING", (0, 0), (-1, -1), 12),
    ]))
    story.append(banner)
    story.append(Spacer(1, 28 * mm))
    story.append(Paragraph("KAPSAMLI KARİYER ANALİZİ<br/>VE İŞ PİYASASI RAPORU", cover_title))
    story.append(Paragraph(f"{_esc(candidate)} — {_esc(profession)}", cover_sub))

    meta_table = Table([
        ["Aday Adı Soyadı", _esc(candidate)],
        ["Tespit Edilen Meslek", _esc(profession)],
        ["Uzmanlık Alanı", _esc(specialization)],
        ["Rapor Tarihi", _esc(report_date)],
        ["Kariyer Uyum Puanı", f"{scores.get('careerFit', 0)} / 100"],
        ["CV Kalite & ATS Puanı", f"{scores.get('cvQuality', 0)} / 100 (ATS: {scores.get('atsScore', 0)})"],
    ], colWidths=[58 * mm, 116 * mm])
    meta_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, -1), LIGHT_BG),
        ("FONTNAME", (0, 0), (0, -1), FONT_BOLD),
        ("FONTNAME", (1, 0), (1, -1), FONT_REGULAR),
        ("FONTSIZE", (0, 0), (-1, -1), 9.5),
        ("TEXTCOLOR", (0, 0), (-1, -1), NAVY),
        ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
        ("TOPPADDING", (0, 0), (-1, -1), 7),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
    ]))
    story.append(meta_table)
    story.append(Spacer(1, 18 * mm))

    toc_items = [
        "1. Kapak Sayfası & İçindekiler",
        "2. Yönetici Özeti",
        "3. CV Genel Değerlendirmesi",
        "4. Mesleki Profil Analizi",
        "5. Güçlü Yönler (Kanıta Dayalı)",
        "6. Geliştirilmesi Gereken Yönler",
        "7. Teknik Beceri Analizi",
        "8. İş Piyasası Araştırması",
        "9. Rakip Aday Profilleri ve Karşılaştırmalı Değerlendirme",
        "10. İş İlanları ve Uygun Pozisyonlar",
        "11. Beceri Açığı Analizi",
        "12. Kariyer Fırsatları",
        "13. Eğitim ve Sertifika Önerileri",
        "14. Kısa, Orta ve Uzun Vadeli Gelişim Planı",
        "15. Sonuç ve Kişisel Öneriler",
        "16. Araştırma Kaynakları ve Veri Tarihleri",
    ]
    story.append(Paragraph("İçindekiler", h2))
    for item in toc_items:
        story.append(Paragraph(f"• {_esc(item)}", small))
    story.append(PageBreak())

    # 2. YÖNETİCİ ÖZETİ
    story.append(Paragraph("2. Yönetici Özeti", h1))
    story.append(Paragraph(_esc(payload.get("summary") or "Özet bilgi mevcut değil."), body))
    story.append(Spacer(1, 4 * mm))
    story.append(_build_score_chart(scores))
    story.append(Spacer(1, 4 * mm))

    # 3. CV GENEL DEĞERLENDİRMESİ
    story.append(Paragraph("3. CV Genel Değerlendirmesi", h1))
    cv_q = analysis.get("cvQuality") or {}
    story.append(Paragraph(f"<b>ATS Uyumluluğu:</b> {cv_q.get('atsScore', scores.get('atsScore', 0))}/100 &nbsp;|&nbsp; <b>Dil ve Anlatım:</b> {_esc(cv_q.get('languageQuality', 'Değerlendirildi'))}", body))
    for note in (cv_q.get("findings") or [])[:6]:
        story.append(Paragraph(f"• {_esc(note)}", body))

    # 4. MESLEKİ PROFİL ANALİZİ
    story.append(Paragraph("4. Mesleki Profil Analizi", h1))
    prof = analysis.get("professionalCompetence") or {}
    story.append(Paragraph(f"<b>Deneyim Seviyesi:</b> {_esc(prof.get('experienceLevel', 'Belirtilmedi'))} &nbsp;|&nbsp; <b>Uzmanlık Derinliği:</b> {_esc(prof.get('specializationDepth', 'Orta'))}", body))
    story.append(Paragraph(_esc(prof.get("summary", "")), body))

    # 5. GÜÇLÜ YÖNLER
    story.append(Paragraph("5. Güçlü Yönler", h1))
    for s in (analysis.get("strengths") or [])[:8]:
        if isinstance(s, dict):
            story.append(Paragraph(f"<b>{_esc(s.get('title'))}:</b> {_esc(s.get('detail'))} <i>(Kanıt: {_esc(s.get('evidence'))})</i>", body))
        else:
            story.append(Paragraph(f"• {_esc(s)}", body))

    # 6. GELİŞTİRİLMESİ GEREKEN YÖNLER & RİSKLER
    story.append(Paragraph("6. Geliştirilmesi Gereken Yönler ve Risk Analizi", h1))
    for w in (analysis.get("weaknesses") or [])[:8]:
        if isinstance(w, dict):
            story.append(Paragraph(f"<b>{_esc(w.get('title'))}:</b> {_esc(w.get('detail'))} <i>(Kanıt: {_esc(w.get('evidence'))})</i>", body))
        else:
            story.append(Paragraph(f"• {_esc(w)}", body))
    for r in (analysis.get("risks") or [])[:5]:
        if isinstance(r, dict):
            story.append(Paragraph(f"<b>Risk – {_esc(r.get('title'))}:</b> {_esc(r.get('detail'))}", small))

    # 7. TEKNİK BECERİ ANALİZİ
    story.append(Paragraph("7. Teknik Beceri Analizi", h1))
    present = comparison.get("presentSkills") or []
    story.append(Paragraph(f"<b>CV'de Tespit Edilen Beceriler:</b> {_esc(', '.join(present) if present else 'Belirtilmedi')}", body))

    # 8. İŞ PİYASASI ARAŞTIRMASI
    story.append(Paragraph("8. İş Piyasası Araştırması", h1))
    story.append(Paragraph(_esc(market.get("summary") or "Güncel açık iş ilanı kaynakları sorgulandı."), body))
    if market.get("dataWarning"):
        story.append(Paragraph(f"<b>Veri Notu:</b> {_esc(market.get('dataWarning'))}", small))

    # 9. RAKİP ADAY PROFİLLERİ
    story.append(Paragraph("9. Rakip Aday Profilleri ve Karşılaştırmalı Piyasa Değerlendirmesi", h1))
    story.append(Paragraph(
        f"Piyasa rekabet puanınız <b>{scores.get('marketCompetitiveness', 0)}/100</b> olarak hesaplanmıştır. "
        f"Araştırılan ilanlarda en sık talep edilen yetkinlikler ile profiliniz arasındaki eşleşme oranı "
        f"<b>%{comparison.get('matchRate', 0)}</b> düzeyindedir.",
        body,
    ))

    # 10. İŞ İLANLARI VE UYGUN POZİSYONLAR
    story.append(Paragraph("10. İş İlanları ve Uygun Pozisyonlar", h1))
    listings = (market.get("listings") or [])[:8]
    if listings:
        rows = [["Pozisyon", "Şirket", "Konum / Çalışma", "Kaynak", "Tarih"]]
        for job in listings:
            rows.append([
                Paragraph(_esc(job.get("title", "")[:55]), small),
                Paragraph(_esc(job.get("company", "")[:32]), small),
                Paragraph(_esc(f"{job.get('location', '')} ({job.get('workMode', '')})"[:35]), small),
                Paragraph(_esc(job.get("source", "")), small),
                Paragraph(_esc(str(job.get("postedAt", ""))[:10]), small),
            ])
        t = Table(rows, colWidths=[52 * mm, 36 * mm, 38 * mm, 26 * mm, 22 * mm], repeatRows=1)
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), NAVY),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), FONT_BOLD),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("GRID", (0, 0), (-1, -1), 0.4, BORDER),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, LIGHT_BG]),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ]))
        story.append(t)
    else:
        story.append(Paragraph("Canlı iş ilanı kaynaklarından bu arama için yeterli eşleşen ilan dönmedi; sahte ilan üretilmemiştir.", small))

    # 11. BECERİ AÇIĞI ANALİZİ
    story.append(Paragraph("11. Beceri Açığı Analizi", h1))
    missing = comparison.get("missingSkills") or []
    adv = comparison.get("advantageSkills") or []
    story.append(Paragraph(f"<b>Eksik / Öncelikli Beceriler:</b> {_esc(', '.join(missing) if missing else 'Belirgin açık tespit edilmedi.')}", body))
    story.append(Paragraph(f"<b>Avantaj Sağlayan Beceriler:</b> {_esc(', '.join(adv) if adv else 'Mevcut temel yetkinlikler.')}", body))

    # 12. KARİYER FIRSATLARI
    story.append(Paragraph("12. Kariyer Fırsatları", h1))
    pot = analysis.get("careerPotential") or {}
    alt_roles = pot.get("alternativeRoles") or []
    story.append(Paragraph(f"<b>Alternatif Roller:</b> {_esc(', '.join(alt_roles) if alt_roles else profession)}", body))
    story.append(Paragraph(f"<b>Üst Pozisyon ve Uzaktan Çalışma:</b> {_esc(pot.get('nextLevelPath', ''))} {_esc(pot.get('remoteOpportunity', ''))}", body))

    # 13 & 14. EĞİTİM, SERTİFİKA VE KISA/ORTA/UZUN VADELİ PLAN
    story.append(Paragraph("13. Eğitim ve Sertifika Önerileri", h1))
    certs = roadmap.get("recommendedCertifications") or []
    for c in certs[:6]:
        story.append(Paragraph(f"• {_esc(c)}", body))

    story.append(Paragraph("14. Kısa, Orta ve Uzun Vadeli Gelişim Planı", h1))
    for label, key in [("Kısa Vade (0-3 Ay)", "shortTerm"), ("Orta Vade (3-6 Ay)", "midTerm"), ("Uzun Vade (6-12 Ay)", "longTerm")]:
        story.append(Paragraph(label, h2))
        for item in (roadmap.get(key) or [])[:5]:
            if isinstance(item, dict):
                story.append(Paragraph(
                    f"<b>{_esc(item.get('title'))}</b> [{_esc(item.get('priority', 'Orta'))} | {_esc(item.get('estimatedDuration', ''))}]<br/>"
                    f"Neden: {_esc(item.get('whyNeeded'))} | Fayda: {_esc(item.get('expectedBenefit'))} | Kaynaklar: {_esc(', '.join(item.get('resources') or []))}",
                    body,
                ))

    # 15. SONUÇ VE KİŞİSEL ÖNERİLER
    story.append(Paragraph("15. Sonuç ve Kişisel Öneriler", h1))
    story.append(Paragraph(_esc(roadmap.get("closingAdvice") or "Öncelikli beceri açıklarını kapatarak ölçülebilir proje çıktıları eklemeniz kariyer uyum puanınızı hızla yükseltecektir."), body))

    # 16. ARAŞTIRMA KAYNAKLARI VE VERİ TARİHLERİ
    story.append(Paragraph("16. Araştırma Kaynakları ve Veri Tarihleri", h1))
    sources = market.get("sources") or []
    story.append(Paragraph(f"<b>Araştırma Tarihi:</b> {_esc(market.get('researchedAt') or report_date)}", body))
    for src in sources:
        if isinstance(src, dict):
            story.append(Paragraph(f"• {_esc(src.get('name'))}: {_esc(src.get('status'))} ({src.get('count', 0)} ilan)", small))
        else:
            story.append(Paragraph(f"• {_esc(src)}", small))

    def _footer(canvas, doc_obj):
        canvas.saveState()
        canvas.setFont(FONT_REGULAR, 8)
        canvas.setFillColor(MUTED)
        canvas.drawString(18 * mm, 10 * mm, f"CV Intelligence | Gizli Kişisel Kariyer Raporu | {report_date}")
        canvas.drawRightString(A4[0] - 18 * mm, 10 * mm, f"Sayfa {doc_obj.page}")
        canvas.restoreState()

    doc.build(story, onFirstPage=_footer, onLaterPages=_footer)
    return buf.getvalue()
