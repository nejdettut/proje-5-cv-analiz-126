"""
PDF metin çıkarma, OCR desteği ve 13 alanlı yapılandırılmış CV ayrıştırıcı.
"""
from __future__ import annotations

import io
import re
from typing import List, Tuple

from pypdf import PdfReader

from schemas import (
    EducationItem,
    ExperienceItem,
    ExtractedCVData,
    PDFExtractResponse,
    ProjectItem,
)

TECH_SKILL_PATTERNS = [
    "Python", "TypeScript", "JavaScript", "Java", "C#", "C++", "Go", "Rust", "SQL",
    "PostgreSQL", "MySQL", "MongoDB", "Redis", "Next.js", "React", "Vue", "Angular",
    "Node.js", "FastAPI", "Django", "Flask", "Spring Boot", ".NET", "Docker", "Kubernetes",
    "AWS", "Azure", "GCP", "Terraform", "CI/CD", "Git", "Linux", "GraphQL", "REST API",
    "Machine Learning", "Makine Öğrenmesi", "Deep Learning", "NLP", "PyTorch", "TensorFlow",
    "Scikit-learn", "Pandas", "NumPy", "Spark", "Airflow", "dbt", "Power BI", "Tableau",
    "Excel", "Veri Analizi", "Data Analysis", "Figma", "Tailwind CSS", "HTML", "CSS",
    "SAP", "Salesforce", "AutoCAD", "MATLAB", "R", "SPSS", "Cybersecurity", "DevOps",
]

SOFTWARE_PATTERNS = [
    "Microsoft Office", "Excel", "PowerPoint", "Word", "Power BI", "Tableau", "Jira",
    "Confluence", "Notion", "Slack", "Figma", "Adobe Photoshop", "Illustrator", "VS Code",
    "IntelliJ", "Postman", "GitHub", "GitLab", "Bitbucket", "SAP", "Salesforce", "AutoCAD",
    "SolidWorks", "Trello", "Asana", "Looker", "Google Analytics", "HubSpot",
]

MANAGEMENT_PATTERNS = [
    "Proje Yönetimi", "Project Management", "Ekip Yönetimi", "Team Leadership", "Agile",
    "Scrum", "Kanban", "Stratejik Planlama", "Bütçe Yönetimi", "Paydaş Yönetimi",
    "Stakeholder Management", "Ürün Yönetimi", "Product Management", "OKR", "KPI",
    "Mentorluk", "Mentoring", "Liderlik", "Leadership",
]

SOFT_SKILL_PATTERNS = [
    "İletişim", "Communication", "Problem Çözme", "Problem Solving", "Analitik Düşünme",
    "Analytical Thinking", "Takım Çalışması", "Teamwork", "Zaman Yönetimi", "Time Management",
    "Sunum", "Presentation", "Kriz Yönetimi", "Uyum Sağlama", "Adaptability",
    "Müşteri Odaklılık", "Eleştirel Düşünme", "Critical Thinking",
]

LANGUAGE_PATTERNS = [
    (r"İngilizce|English", "İngilizce"),
    (r"Almanca|German", "Almanca"),
    (r"Fransızca|French", "Fransızca"),
    (r"İspanyolca|Spanish", "İspanyolca"),
    (r"Türkçe|Turkish", "Türkçe"),
    (r"Rusça|Russian", "Rusça"),
    (r"Arapça|Arabic", "Arapça"),
]

PROFESSION_HINTS = [
    (["veri bilimi", "data scientist", "machine learning", "makine öğrenmesi", "yapay zeka"], "Veri Bilimci / AI Mühendisi", "Yapay Zekâ ve Veri Bilimi"),
    (["veri analisti", "data analyst", "power bi", "tableau", "iş zekası", "bi analyst"], "Veri Analisti", "İş Zekâsı ve Veri Analitiği"),
    (["full stack", "fullstack", "next.js", "react", "node.js"], "Full Stack Yazılım Geliştirici", "Web Uygulama Geliştirme"),
    (["frontend", "front-end", "ui developer", "react", "vue", "angular"], "Frontend Yazılım Geliştirici", "Kullanıcı Arayüzü ve Web Teknolojileri"),
    (["backend", "back-end", "fastapi", "django", "spring boot", "microservices"], "Backend Yazılım Geliştirici", "Sunucu Mimarisi ve API Geliştirme"),
    (["devops", "cloud engineer", "kubernetes", "terraform", "sre"], "DevOps / Bulut Mühendisi", "Bulut Altyapı ve Otomasyon"),
    (["ürün yöneticisi", "product manager", "product owner"], "Ürün Yöneticisi (Product Manager)", "Dijital Ürün Stratejisi"),
    (["proje yöneticisi", "project manager", "scrum master", "pmp"], "Proje Yöneticisi", "Çevik Proje ve Süreç Yönetimi"),
    (["ui/ux", "ux designer", "ürün tasarımcısı", "figma"], "UI/UX Tasarımcısı", "Kullanıcı Deneyimi ve Arayüz Tasarımı"),
    (["siber güvenlik", "cybersecurity", "soc analyst", "pentest"], "Siber Güvenlik Uzmanı", "Bilgi Güvenliği ve Risk Yönetimi"),
    (["dijital pazarlama", "digital marketing", "seo", "google ads", "growth"], "Dijital Pazarlama Uzmanı", "Performans Pazarlama ve Büyüme"),
    (["finans", "mali müşavir", "muhasebe", "financial analyst"], "Finans / Mali Analist", "Kurumsal Finans ve Raporlama"),
    (["insan kaynakları", "human resources", "talent acquisition", "işe alım"], "İnsan Kaynakları Uzmanı", "Yetenek Kazanımı ve Organizasyon"),
]


def extract_text_from_pdf(pdf_bytes: bytes) -> Tuple[str, int, bool, str | None, str]:
    """Extract text using pypdf, fallback to pdfplumber, then optional OCR if scanned."""
    text_parts: List[str] = []
    page_count = 0
    engine = "fastapi-pypdf"

    try:
        reader = PdfReader(io.BytesIO(pdf_bytes))
        page_count = len(reader.pages)
        for page in reader.pages:
            t = page.extract_text() or ""
            if t.strip():
                text_parts.append(t.strip())
    except Exception:
        pass

    raw_text = "\n\n".join(text_parts).strip()

    # Fallback to pdfplumber for complex layouts/tables
    if len(raw_text) < 80:
        try:
            import pdfplumber  # type: ignore

            with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
                page_count = max(page_count, len(pdf.pages))
                plumber_parts = []
                for p in pdf.pages:
                    pt = p.extract_text() or ""
                    if pt.strip():
                        plumber_parts.append(pt.strip())
                plumber_text = "\n\n".join(plumber_parts).strip()
                if len(plumber_text) > len(raw_text):
                    raw_text = plumber_text
                    engine = "fastapi-pdfplumber"
        except Exception:
            pass

    used_ocr = False
    ocr_note = None

    # If still very little text, attempt OCR for scanned PDFs
    if len(raw_text) < 60:
        try:
            import fitz  # PyMuPDF # type: ignore
            import pytesseract  # type: ignore
            from PIL import Image  # type: ignore

            doc = fitz.open(stream=pdf_bytes, filetype="pdf")
            page_count = max(page_count, len(doc))
            ocr_pages = []
            for page in doc:
                pix = page.get_pixmap(dpi=220)
                img = Image.open(io.BytesIO(pix.tobytes("png")))
                ocr_txt = pytesseract.image_to_string(img, lang="tur+eng")
                if ocr_txt.strip():
                    ocr_pages.append(ocr_txt.strip())
            if ocr_pages:
                raw_text = "\n\n".join(ocr_pages).strip()
                used_ocr = True
                engine = "fastapi-ocr-tesseract"
                ocr_note = "Taranmış PDF tespit edildi ve Tesseract OCR ile metin çıkarıldı."
        except Exception:
            ocr_note = (
                "PDF taranmış görüntü içeriyor olabilir (düşük metin yoğunluğu). "
                "Tam OCR için sunucuda Tesseract + PyMuPDF kurulu olmalıdır; "
                "çıkarılan alanları aşağıdaki formdan manuel olarak kontrol edip düzenleyebilirsiniz."
            )

    return raw_text, max(page_count, 1), used_ocr, ocr_note, engine


def _match_keywords(text: str, patterns: List[str]) -> List[str]:
    found: List[str] = []
    lower = text.lower()
    for pat in patterns:
        escaped = re.escape(pat.lower())
        # Word-ish boundary to avoid matching "R" inside words
        if len(pat) <= 2:
            if re.search(rf"(?<![a-z0-9çğıöşü]){escaped}(?![a-z0-9çğıöşü])", lower):
                found.append(pat)
        else:
            if re.search(rf"(?<![a-z0-9çğıöşü]){escaped}(?![a-z0-9çğıöşü])", lower):
                found.append(pat)
    return list(dict.fromkeys(found))


def parse_cv_text(raw_text: str) -> ExtractedCVData:
    lines = [ln.strip() for ln in raw_text.splitlines() if ln.strip()]
    lower = raw_text.lower()
    uncertain: List[str] = []

    # 1. Full Name heuristic: first clean line with 2-4 words without email/phone/digits
    full_name = ""
    for ln in lines[:8]:
        if "@" in ln or re.search(r"\d{3,}", ln) or len(ln) > 55:
            continue
        words = [w for w in re.split(r"\s+", ln) if w]
        if 2 <= len(words) <= 4 and all(re.match(r"^[A-Za-zÇĞİÖŞÜçğıöşü.\-]+$", w) for w in words):
            full_name = ln
            break
    if not full_name:
        uncertain.append("Ad soyad metinden kesin olarak doğrulanamadı.")

    # 2 & 3. Profession & Specialization
    profession = ""
    specialization = ""
    for keywords, prof, spec in PROFESSION_HINTS:
        if any(k in lower for k in keywords):
            profession = prof
            specialization = spec
            break
    if not profession:
        uncertain.append("Meslek ve uzmanlık alanı kesin tespit edilemedi; lütfen doğrulayın.")

    # 4. Education
    education: List[EducationItem] = []
    for ln in lines:
        if re.search(r"(üniversite|university|fakülte|yüksek lisans|lisans|bachelor|master|mühendisliği|bölümü)", ln, re.I):
            yr = re.search(r"(19|20)\d{2}\s*[-–]\s*((19|20)\d{2}|devam|present|halen)", ln, re.I)
            education.append(
                EducationItem(
                    institution=ln[:120],
                    degree="Yüksek Lisans" if re.search(r"yüksek lisans|master|msc|mba", ln, re.I) else "Lisans / Akademik",
                    field="",
                    period=yr.group(0) if yr else "",
                )
            )
            if len(education) >= 4:
                break
    if not education:
        uncertain.append("Eğitim bilgileri açıkça ayrıştırılamadı.")

    # 5 & 6. Experience & Years
    experiences: List[ExperienceItem] = []
    year_ranges = re.findall(r"((?:19|20)\d{2})\s*[-–]\s*((?:19|20)\d{2}|devam|present|halen|günümüz)", raw_text, re.I)
    total_years = 0.0
    for start_s, end_s in year_ranges:
        try:
            s_yr = int(start_s)
            e_yr = 2026 if not end_s.isdigit() else int(end_s)
            diff = max(0, min(e_yr - s_yr, 25))
            total_years += diff
        except ValueError:
            pass
    # Avoid double-counting overlapping or education years by capping/adjusting gently
    exp_explicit = re.search(r"(\d{1,2})\+?\s*(yıl|year|sene)\s*(deneyim|tecrübe|experience)", raw_text, re.I)
    if exp_explicit:
        total_years = float(exp_explicit.group(1))
    else:
        total_years = round(min(total_years, 25.0), 1)

    for ln in lines:
        if re.search(r"(engineer|developer|geliştirici|uzman|mühendis|analyst|analist|manager|yönetici|lead|stajyer|intern|danışman)", ln, re.I) and len(ln) < 110:
            yr = re.search(r"(19|20)\d{2}\s*[-–]\s*((19|20)\d{2}|devam|present|halen)", ln, re.I)
            experiences.append(
                ExperienceItem(
                    title=ln[:90],
                    company="",
                    period=yr.group(0) if yr else "",
                    highlights=[],
                )
            )
            if len(experiences) >= 6:
                break
    if not experiences:
        uncertain.append("İş deneyimi kalemleri açıkça ayrıştırılamadı.")

    # 7-13. Skills, Software, Certificates, Languages, Projects, Management, Soft
    technical_skills = _match_keywords(raw_text, TECH_SKILL_PATTERNS)
    software_skills = _match_keywords(raw_text, SOFTWARE_PATTERNS)
    management_skills = _match_keywords(raw_text, MANAGEMENT_PATTERNS)
    soft_skills = _match_keywords(raw_text, SOFT_SKILL_PATTERNS)

    certificates: List[str] = []
    for ln in lines:
        if re.search(r"(sertifika|certificate|certified|aws certified|pmp|scrum|coursera|udemy|google cloud|azure fundamentals)", ln, re.I):
            certificates.append(ln[:120])
            if len(certificates) >= 8:
                break

    languages: List[str] = []
    for pat, label in LANGUAGE_PATTERNS:
        m = re.search(rf"({pat})([^\n,;]{{0,25}})", raw_text, re.I)
        if m:
            lvl = re.search(r"(A1|A2|B1|B2|C1|C2|İleri|Orta|Başlangıç|Anadil|Native|Fluent|Advanced|Intermediate)", m.group(0), re.I)
            languages.append(f"{label} ({lvl.group(0)})" if lvl else label)
    languages = list(dict.fromkeys(languages))

    projects: List[ProjectItem] = []
    for ln in lines:
        if re.search(r"(proje|project|platform|uygulama|sistem|github\.com)", ln, re.I) and 15 < len(ln) < 140:
            projects.append(ProjectItem(name=ln[:90], description=ln, technologies=[]))
            if len(projects) >= 5:
                break

    return ExtractedCVData(
        full_name=full_name,
        profession=profession,
        specialization=specialization,
        education=education,
        experiences=experiences,
        total_experience_years=total_years,
        technical_skills=technical_skills,
        software_skills=software_skills,
        certificates=certificates,
        languages=languages,
        projects=projects,
        management_skills=management_skills,
        soft_skills=soft_skills,
        uncertain_fields=uncertain,
    )


def extract_cv_from_pdf_bytes(pdf_bytes: bytes) -> PDFExtractResponse:
    raw_text, page_count, used_ocr, ocr_note, engine = extract_text_from_pdf(pdf_bytes)
    extracted = parse_cv_text(raw_text)
    return PDFExtractResponse(
        raw_text=raw_text,
        page_count=page_count,
        used_ocr=used_ocr,
        ocr_note=ocr_note,
        extracted=extracted,
        extraction_engine=engine,
    )
