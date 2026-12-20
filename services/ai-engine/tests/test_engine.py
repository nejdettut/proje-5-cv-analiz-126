"""
FastAPI PDF ayrıştırma ve Türkçe A4 PDF rapor üretimi testleri.
"""
from __future__ import annotations

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from pdf_extractor import parse_cv_text
from pdf_report import generate_corporate_pdf


SAMPLE_CV_TEXT = """
Ayşe Yılmaz
Kıdemli Veri Analisti & İş Zekâsı Uzmanı
İstanbul, Türkiye | ayse.yilmaz@example.com

EĞİTİM
İstanbul Teknik Üniversitesi - Endüstri Mühendisliği (2015 - 2019)

İŞ DENEYİMİ
Kıdemli Veri Analisti | Anadolu Teknoloji A.Ş. (2022 - Devam)
- Python, SQL ve Power BI ile aylık satış tahmin modellerini %18 doğruluk artışıyla optimize etti.
Veri Analisti | Ege Finans (2019 - 2022)
- Excel ve SQL raporlama süreçlerini otomatikleştirerek haftalık 12 saat zaman tasarrufu sağladı.

TEKNİK YETKİNLİKLER
Python, SQL, Power BI, Excel, Veri Analizi, PostgreSQL, Makine Öğrenmesi

SERTİFİKALAR
Microsoft Certified: Power BI Data Analyst Associate

YABANCI DİLLER
İngilizce (C1 İleri), Almanca (A2)

YÖNETİM VE KİŞİSEL BECERİLER
Proje Yönetimi, Agile, Analitik Düşünme, İletişim, Takım Çalışması
"""


def test_parse_cv_text_extracts_core_fields():
    extracted = parse_cv_text(SAMPLE_CV_TEXT)
    assert extracted.full_name == "Ayşe Yılmaz"
    assert "Veri" in extracted.profession
    assert "Python" in extracted.technical_skills
    assert "SQL" in extracted.technical_skills
    assert "Power BI" in extracted.technical_skills
    assert len(extracted.education) >= 1
    assert len(extracted.experiences) >= 1
    assert any("İngilizce" in lang for lang in extracted.languages)


def test_generate_corporate_pdf_with_turkish_chars():
    pdf_bytes = generate_corporate_pdf(
        {
            "candidate_name": "Ayşe Yılmaz – Şığöüç İ",
            "profession": "Veri Analisti",
            "specialization": "İş Zekâsı",
            "report_date": "2026-12-19",
            "scores": {
                "careerFit": 82,
                "cvQuality": 78,
                "technical": 85,
                "marketCompetitiveness": 76,
                "growthPotential": 88,
                "atsScore": 80,
            },
            "summary": "Türkçe karakter testi: ğüşıöç ĞÜŞİÖÇ.",
            "analysis": {
                "cvQuality": {"atsScore": 80, "languageQuality": "Güçlü", "findings": ["Ölçülebilir KPI içeriyor."]},
                "professionalCompetence": {"experienceLevel": "Mid-Senior", "specializationDepth": "Yüksek", "summary": "Güçlü veri analitiği profili."},
                "strengths": [{"title": "SQL & Python", "detail": "Yüksek talep", "evidence": "CV'de Python ve SQL projeleri mevcut."}],
                "weaknesses": [{"title": "Bulut Deneyimi", "detail": "AWS/Azure eksik", "evidence": "CV'de bulut platformu belirtilmemiş."}],
                "risks": [{"title": "Otomasyon", "detail": "Rutin Excel raporlaması otomatikleşiyor."}],
                "careerPotential": {"alternativeRoles": ["BI Mühendisi", "Analytics Engineer"], "nextLevelPath": "Lead Data Analyst", "remoteOpportunity": "Yüksek"},
            },
            "market": {
                "summary": "Güncel ilanlar incelendi.",
                "researchedAt": "2026-12-19",
                "listings": [
                    {"title": "Senior Data Analyst", "company": "TechCorp", "location": "İstanbul", "workMode": "Hibrit", "source": "Remotive", "postedAt": "2026-12-18"}
                ],
                "sources": [{"name": "Remotive", "status": "Başarılı", "count": 1}],
            },
            "comparison": {
                "presentSkills": ["Python", "SQL", "Power BI"],
                "missingSkills": ["AWS", "dbt"],
                "advantageSkills": ["Power BI", "SQL"],
                "matchRate": 75,
            },
            "roadmap": {
                "recommendedCertifications": ["AWS Certified Cloud Practitioner"],
                "shortTerm": [{"title": "dbt ve Cloud temelleri", "priority": "Yüksek", "estimatedDuration": "4 hafta", "whyNeeded": "Piyasa talebi", "expectedBenefit": "+%15 eşleşme", "resources": ["dbt Learn"]}],
                "midTerm": [],
                "longTerm": [],
                "closingAdvice": "Güçlü bir analitik temeliniz var.",
            },
        }
    )
    assert pdf_bytes.startswith(b"%PDF")
    assert len(pdf_bytes) > 2500
