import type { ExtractedCVData } from "@/types/cv";

export interface PDFExtractionResult {
  rawText: string;
  pageCount: number;
  usedOcr: boolean;
  ocrNote: string | null;
  extractionEngine: string;
  extractedData: ExtractedCVData;
}

const TECH_SKILLS = [
  "Python", "TypeScript", "JavaScript", "Java", "C#", "C++", "Go", "Rust", "SQL",
  "PostgreSQL", "MySQL", "MongoDB", "Redis", "Next.js", "React", "Vue", "Angular",
  "Node.js", "FastAPI", "Django", "Flask", "Spring Boot", ".NET", "Docker", "Kubernetes",
  "AWS", "Azure", "GCP", "Terraform", "CI/CD", "Git", "Linux", "GraphQL", "REST API",
  "Machine Learning", "Makine Öğrenmesi", "Deep Learning", "NLP", "PyTorch", "TensorFlow",
  "Scikit-learn", "Pandas", "NumPy", "Spark", "Airflow", "dbt", "Power BI", "Tableau",
  "Excel", "Veri Analizi", "Data Analysis", "Figma", "Tailwind CSS", "HTML", "CSS",
  "SAP", "Salesforce", "AutoCAD", "MATLAB", "SPSS", "Cybersecurity", "DevOps", "Cloud",
];

const SOFTWARE_SKILLS = [
  "Microsoft Office", "Excel", "PowerPoint", "Word", "Power BI", "Tableau", "Jira",
  "Confluence", "Notion", "Slack", "Figma", "Photoshop", "Illustrator", "VS Code",
  "Postman", "GitHub", "GitLab", "SAP", "Salesforce", "AutoCAD", "Looker", "Google Analytics",
];

const MANAGEMENT_SKILLS = [
  "Proje Yönetimi", "Project Management", "Ekip Yönetimi", "Team Leadership", "Agile",
  "Scrum", "Kanban", "Stratejik Planlama", "Bütçe Yönetimi", "Paydaş Yönetimi",
  "Stakeholder Management", "Ürün Yönetimi", "Product Management", "OKR", "KPI",
  "Mentorluk", "Liderlik", "Leadership",
];

const SOFT_SKILLS = [
  "İletişim", "Communication", "Problem Çözme", "Problem Solving", "Analitik Düşünme",
  "Analytical Thinking", "Takım Çalışması", "Teamwork", "Zaman Yönetimi", "Time Management",
  "Sunum", "Presentation", "Kriz Yönetimi", "Adaptability", "Eleştirel Düşünme",
];

const PROFESSION_HINTS: Array<{ keywords: string[]; profession: string; specialization: string }> = [
  { keywords: ["veri bilimi", "data scientist", "machine learning", "makine öğrenmesi", "yapay zeka"], profession: "Veri Bilimci / AI Mühendisi", specialization: "Yapay Zekâ ve Veri Bilimi" },
  { keywords: ["veri analisti", "data analyst", "power bi", "tableau", "iş zekası", "bi analyst"], profession: "Veri Analisti", specialization: "İş Zekâsı ve Veri Analitiği" },
  { keywords: ["full stack", "fullstack", "next.js", "react", "node.js"], profession: "Full Stack Yazılım Geliştirici", specialization: "Web Uygulama Geliştirme" },
  { keywords: ["frontend", "front-end", "react", "vue", "angular", "tailwind"], profession: "Frontend Yazılım Geliştirici", specialization: "Kullanıcı Arayüzü ve Web Teknolojileri" },
  { keywords: ["backend", "back-end", "fastapi", "django", "spring boot", "microservices"], profession: "Backend Yazılım Geliştirici", specialization: "Sunucu Mimarisi ve API Geliştirme" },
  { keywords: ["devops", "cloud engineer", "kubernetes", "terraform", "sre"], profession: "DevOps / Bulut Mühendisi", specialization: "Bulut Altyapı ve Otomasyon" },
  { keywords: ["ürün yöneticisi", "product manager", "product owner"], profession: "Ürün Yöneticisi (Product Manager)", specialization: "Dijital Ürün Stratejisi" },
  { keywords: ["proje yöneticisi", "project manager", "scrum master", "pmp"], profession: "Proje Yöneticisi", specialization: "Çevik Proje ve Süreç Yönetimi" },
  { keywords: ["ui/ux", "ux designer", "ürün tasarımcısı", "figma"], profession: "UI/UX Tasarımcısı", specialization: "Kullanıcı Deneyimi ve Arayüz Tasarımı" },
  { keywords: ["siber güvenlik", "cybersecurity", "soc analyst", "pentest"], profession: "Siber Güvenlik Uzmanı", specialization: "Bilgi Güvenliği ve Risk Yönetimi" },
  { keywords: ["dijital pazarlama", "digital marketing", "seo", "google ads", "growth"], profession: "Dijital Pazarlama Uzmanı", specialization: "Performans Pazarlama ve Büyüme" },
  { keywords: ["finans", "mali müşavir", "muhasebe", "financial analyst"], profession: "Finans / Mali Analist", specialization: "Kurumsal Finans ve Raporlama" },
  { keywords: ["insan kaynakları", "human resources", "talent acquisition", "işe alım"], profession: "İnsan Kaynakları Uzmanı", specialization: "Yetenek Kazanımı ve Organizasyon" },
];

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchList(text: string, list: string[]): string[] {
  const lower = text.toLowerCase();
  const matched: string[] = [];
  for (const item of list) {
    const pat = new RegExp(`(?<![a-z0-9çğıöşü])${escapeRegExp(item.toLowerCase())}(?![a-z0-9çğıöşü])`, "i");
    if (pat.test(lower)) matched.push(item);
  }
  return Array.from(new Set(matched));
}

export function parseCvTextNode(rawText: string): ExtractedCVData {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const lower = rawText.toLowerCase();
  const uncertainFields: string[] = [];

  // 1. Full Name
  let fullName = "";
  for (const ln of lines.slice(0, 8)) {
    if (ln.includes("@") || /\d{3,}/.test(ln) || ln.length > 55) continue;
    const words = ln.split(/\s+/).filter(Boolean);
    if (words.length >= 2 && words.length <= 4 && words.every((w) => /^[A-Za-zÇĞİÖŞÜçğıöşü.\-]+$/.test(w))) {
      fullName = ln;
      break;
    }
  }
  if (!fullName) uncertainFields.push("Ad soyad metinden kesin olarak doğrulanamadı.");

  // 2 & 3. Profession & Specialization
  let profession = "";
  let specialization = "";
  for (const hint of PROFESSION_HINTS) {
    if (hint.keywords.some((k) => lower.includes(k))) {
      profession = hint.profession;
      specialization = hint.specialization;
      break;
    }
  }
  if (!profession) uncertainFields.push("Meslek ve uzmanlık alanı kesin tespit edilemedi; lütfen kontrol edin.");

  // 4. Education
  const education = lines
    .filter((ln) => /(üniversite|university|fakülte|yüksek lisans|lisans|bachelor|master|mühendisliği|bölümü)/i.test(ln))
    .slice(0, 4)
    .map((ln) => {
      const yr = ln.match(/(19|20)\d{2}\s*[-–]\s*((19|20)\d{2}|devam|present|halen)/i);
      return {
        institution: ln.slice(0, 120),
        degree: /(yüksek lisans|master|msc|mba)/i.test(ln) ? "Yüksek Lisans" : "Lisans / Akademik",
        field: "",
        period: yr ? yr[0] : "",
      };
    });
  if (education.length === 0) uncertainFields.push("Eğitim bilgileri açıkça ayrıştırılamadı.");

  // 5 & 6. Experience & Years
  const expExplicit = rawText.match(/(\d{1,2})\+?\s*(yıl|year|sene)\s*(deneyim|tecrübe|experience)/i);
  let totalExperienceYears = 0;
  if (expExplicit) {
    totalExperienceYears = Number(expExplicit[1]);
  } else {
    const ranges = Array.from(rawText.matchAll(/((?:19|20)\d{2})\s*[-–]\s*((?:19|20)\d{2}|devam|present|halen|günümüz)/gi));
    for (const r of ranges) {
      const s = Number(r[1]);
      const e = /^\d{4}$/.test(r[2]) ? Number(r[2]) : new Date().getFullYear();
      if (e >= s && e - s <= 20) totalExperienceYears += e - s;
    }
    totalExperienceYears = Math.min(totalExperienceYears, 25);
  }

  const experiences = lines
    .filter(
      (ln) =>
        /(engineer|developer|geliştirici|uzman|mühendis|analyst|analist|manager|yönetici|lead|stajyer|intern|danışman)/i.test(
          ln
        ) && ln.length < 110
    )
    .slice(0, 6)
    .map((ln) => {
      const yr = ln.match(/(19|20)\d{2}\s*[-–]\s*((19|20)\d{2}|devam|present|halen)/i);
      return {
        title: ln.slice(0, 90),
        company: "",
        period: yr ? yr[0] : "",
        highlights: [],
      };
    });
  if (experiences.length === 0) uncertainFields.push("İş deneyimi başlıkları açıkça ayrıştırılamadı.");

  // 7-13. Skills, Software, Certificates, Languages, Projects, Management, Soft
  const technicalSkills = matchList(rawText, TECH_SKILLS);
  const softwareSkills = matchList(rawText, SOFTWARE_SKILLS);
  const managementSkills = matchList(rawText, MANAGEMENT_SKILLS);
  const softSkills = matchList(rawText, SOFT_SKILLS);

  const certificates = lines
    .filter((ln) => /(sertifika|certificate|certified|aws|pmp|scrum|coursera|udemy|azure|google cloud)/i.test(ln))
    .slice(0, 8)
    .map((ln) => ln.slice(0, 120));

  const langDefs: Array<[RegExp, string]> = [
    [/İngilizce|English/i, "İngilizce"],
    [/Almanca|German/i, "Almanca"],
    [/Fransızca|French/i, "Fransızca"],
    [/İspanyolca|Spanish/i, "İspanyolca"],
    [/Türkçe|Turkish/i, "Türkçe"],
    [/Rusça|Russian/i, "Rusça"],
  ];
  const languages: string[] = [];
  for (const [rx, label] of langDefs) {
    const m = rawText.match(new RegExp(`(${rx.source})([^\\n,;]{0,25})`, "i"));
    if (m) {
      const lvl = m[0].match(/(A1|A2|B1|B2|C1|C2|İleri|Orta|Başlangıç|Anadil|Native|Fluent|Advanced|Intermediate)/i);
      languages.push(lvl ? `${label} (${lvl[0]})` : label);
    }
  }

  const projects = lines
    .filter((ln) => /(proje|project|platform|uygulama|sistem|github\.com)/i.test(ln) && ln.length > 15 && ln.length < 140)
    .slice(0, 5)
    .map((ln) => ({ name: ln.slice(0, 90), description: ln, technologies: [] }));

  return {
    fullName,
    profession,
    specialization,
    education,
    experiences,
    totalExperienceYears,
    technicalSkills,
    softwareSkills,
    certificates,
    languages: Array.from(new Set(languages)),
    projects,
    managementSkills,
    softSkills,
    uncertainFields,
  };
}

export async function extractPdfContent(pdfBuffer: Buffer, fileName: string): Promise<PDFExtractionResult> {
  // 1. Önce Python FastAPI mikroservisini dene (pypdf + pdfplumber + OCR desteği)
  const fastApiUrl = process.env.FASTAPI_URL || "http://127.0.0.1:8001";
  try {
    const form = new FormData();
    form.append("file", new Blob([new Uint8Array(pdfBuffer)], { type: "application/pdf" }), fileName);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${fastApiUrl}/extract-pdf`, {
      method: "POST",
      body: form,
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      const ex = data.extracted || {};
      return {
        rawText: data.raw_text || "",
        pageCount: data.page_count || 1,
        usedOcr: Boolean(data.used_ocr),
        ocrNote: data.ocr_note || null,
        extractionEngine: data.extraction_engine || "fastapi-pypdf",
        extractedData: {
          fullName: ex.full_name || "",
          profession: ex.profession || "",
          specialization: ex.specialization || "",
          education: ex.education || [],
          experiences: ex.experiences || [],
          totalExperienceYears: ex.total_experience_years || 0,
          technicalSkills: ex.technical_skills || [],
          softwareSkills: ex.software_skills || [],
          certificates: ex.certificates || [],
          languages: ex.languages || [],
          projects: ex.projects || [],
          managementSkills: ex.management_skills || [],
          softSkills: ex.soft_skills || [],
          uncertainFields: ex.uncertain_fields || [],
        },
      };
    }
  } catch {
    // FastAPI kapalıysa Node.js unpdf motoruna güvenli geçiş yap
  }

  // 2. Node.js yerel PDF çıkarıcı (unpdf)
  let rawText = "";
  let pageCount = 1;
  try {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(new Uint8Array(pdfBuffer));
    pageCount = pdf.numPages || 1;
    const result = await extractText(pdf, { mergePages: true });
    rawText = (result.text || "").trim();
  } catch {
    rawText = "";
  }

  const usedOcr = false;
  const ocrNote =
    rawText.length < 60
      ? "Bu PDF taranmış görüntü içeriyor olabilir (düşük metin katmanı). Taranmış belgeler için Python FastAPI OCR servisini başlatabilir veya çıkarılan bilgileri aşağıdan manuel düzenleyebilirsiniz."
      : null;

  return {
    rawText,
    pageCount,
    usedOcr,
    ocrNote,
    extractionEngine: "nextjs-unpdf",
    extractedData: parseCvTextNode(rawText),
  };
}
