import type { ExtractedCVData, JobListing, MarketResearchPayload, MarketSourceStatus } from "@/types/cv";

const KNOWN_SKILLS = [
  "Python", "TypeScript", "JavaScript", "Java", "C#", "Go", "SQL", "PostgreSQL", "MySQL",
  "MongoDB", "Next.js", "React", "Vue", "Angular", "Node.js", "FastAPI", "Django", "Spring Boot",
  "Docker", "Kubernetes", "AWS", "Azure", "GCP", "Terraform", "CI/CD", "Git", "Linux",
  "GraphQL", "REST API", "Machine Learning", "Deep Learning", "NLP", "PyTorch", "TensorFlow",
  "Pandas", "Spark", "Airflow", "dbt", "Power BI", "Tableau", "Excel", "Data Analysis",
  "Figma", "Tailwind CSS", "Agile", "Scrum", "Product Management", "Cybersecurity", "DevOps",
  "Cloud", "Data Visualization", "Communication", "Leadership",
];

function buildSearchTerms(extracted: ExtractedCVData, targetRole?: string): string {
  const base = (targetRole || extracted.profession || "").trim();
  const mapTrToEn: Array<[RegExp, string]> = [
    [/veri bilimci|yapay zek/i, "data scientist"],
    [/veri analist|iş zek/i, "data analyst"],
    [/full stack|fullstack/i, "full stack developer"],
    [/frontend|ön yüz/i, "frontend developer"],
    [/backend|arka yüz/i, "backend developer"],
    [/devops|bulut/i, "devops engineer"],
    [/ürün yönetici/i, "product manager"],
    [/proje yönetici/i, "project manager"],
    [/ui\/ux|tasarım/i, "product designer"],
    [/siber güvenlik/i, "cybersecurity"],
    [/dijital pazarlama/i, "digital marketing"],
    [/finans|mali/i, "financial analyst"],
    [/insan kaynak/i, "human resources"],
  ];
  for (const [rx, en] of mapTrToEn) {
    if (rx.test(base)) return en;
  }
  if (base) return base;
  if (extracted.technicalSkills.length > 0) return extracted.technicalSkills.slice(0, 2).join(" ");
  return "software engineer";
}

function extractSkillsFromText(text: string): string[] {
  const lower = text.toLowerCase();
  const found: string[] = [];
  for (const s of KNOWN_SKILLS) {
    const escaped = s.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const rx = new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, "i");
    if (rx.test(lower)) found.push(s);
  }
  return Array.from(new Set(found));
}

function detectWorkMode(text: string): JobListing["workMode"] {
  const l = text.toLowerCase();
  if (/remote|uzaktan|evden/i.test(l)) return "Uzaktan";
  if (/hybrid|hibrit/i.test(l)) return "Hibrit";
  if (/on-?site|ofis|office/i.test(l)) return "Ofis";
  return "Belirtilmedi";
}

function isWithinDays(isoDate: string, days = 45): boolean {
  const ts = Date.parse(isoDate);
  if (Number.isNaN(ts)) return false;
  return Date.now() - ts <= days * 24 * 60 * 60 * 1000;
}

function computeJobMatch(cvSkills: string[], jobSkills: string[]): number {
  if (jobSkills.length === 0) return 55;
  const cvSet = new Set(cvSkills.map((s) => s.toLowerCase()));
  const matched = jobSkills.filter((s) => cvSet.has(s.toLowerCase())).length;
  return Math.min(98, Math.max(25, Math.round((matched / jobSkills.length) * 100)));
}

async function fetchWithTimeout(url: string, timeoutMs = 6500): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json", "User-Agent": "CVIntelligence/1.0" },
      cache: "no-store",
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function researchJobMarket(
  extracted: ExtractedCVData,
  targetRole?: string
): Promise<MarketResearchPayload> {
  const query = buildSearchTerms(extracted, targetRole);
  const researchedAt = new Date().toISOString();
  const cvAllSkills = [...extracted.technicalSkills, ...extracted.softwareSkills, ...extracted.managementSkills];

  const listings: JobListing[] = [];
  const sources: MarketSourceStatus[] = [];

  // 1. Remotive Official Public API
  try {
    const res = await fetchWithTimeout(
      `https://remotive.com/api/remote-jobs?search=${encodeURIComponent(query)}&limit=12`
    );
    if (res.ok) {
      const json = await res.json();
      const jobs = Array.isArray(json.jobs) ? json.jobs.slice(0, 12) : [];
      for (const j of jobs) {
        const desc = `${j.title || ""} ${j.description || ""} ${(j.tags || []).join(" ")}`;
        const skills = extractSkillsFromText(desc);
        const postedAt = j.publication_date || researchedAt;
        listings.push({
          id: `remotive-${j.id}`,
          title: j.title || "Pozisyon",
          company: j.company_name || "Şirket",
          location: j.candidate_required_location || "Global / Uzaktan",
          workMode: "Uzaktan",
          experienceRequired: /senior|lead|staff/i.test(j.title || "") ? "5+ yıl" : /junior|entry/i.test(j.title || "") ? "0-2 yıl" : "2-5 yıl",
          requiredSkills: skills,
          educationRequirement: /bachelor|lisans|degree/i.test(desc) ? "Lisans veya eşdeğer deneyim" : "Belirtilmedi",
          certificateExpectations: /aws certified|pmp|scrum/i.test(desc) ? ["Sektörel Sertifika Tercih Edilir"] : [],
          postedAt,
          url: j.url || "https://remotive.com",
          source: "Remotive API",
          matchScore: computeJobMatch(cvAllSkills, skills),
          isFresh: isWithinDays(postedAt, 45),
        });
      }
      sources.push({
        name: "Remotive (Resmî Açık API)",
        type: "resmi-api",
        status: jobs.length > 0 ? "Başarılı" : "Kısmi",
        count: jobs.length,
        note: jobs.length > 0 ? `${jobs.length} güncel ilan çekildi.` : "Bu anahtar kelimeyle eşleşen ilan dönmedi.",
      });
    } else {
      sources.push({ name: "Remotive (Resmî Açık API)", type: "resmi-api", status: "Erişilemedi", count: 0, note: `HTTP ${res.status}` });
    }
  } catch {
    sources.push({ name: "Remotive (Resmî Açık API)", type: "resmi-api", status: "Erişilemedi", count: 0, note: "Ağ bağlantısı veya zaman aşımı." });
  }

  // 2. Arbeitnow Official Public Job Board API
  try {
    const res = await fetchWithTimeout("https://www.arbeitnow.com/api/job-board-api");
    if (res.ok) {
      const json = await res.json();
      const allJobs = Array.isArray(json.data) ? json.data : [];
      const terms = query.toLowerCase().split(/\s+/).filter((t) => t.length > 2);
      const filtered = allJobs
        .filter((j: { title?: string; description?: string; tags?: string[] }) => {
          const hay = `${j.title || ""} ${(j.tags || []).join(" ")}`.toLowerCase();
          return terms.some((t) => hay.includes(t));
        })
        .slice(0, 10);

      for (const j of filtered) {
        const desc = `${j.title || ""} ${j.description || ""} ${(j.tags || []).join(" ")}`;
        const skills = extractSkillsFromText(desc);
        const postedAt = j.created_at ? new Date(j.created_at * 1000).toISOString() : researchedAt;
        listings.push({
          id: `arbeitnow-${j.slug}`,
          title: j.title || "Pozisyon",
          company: j.company_name || "Şirket",
          location: j.location || "Avrupa",
          workMode: j.remote ? "Uzaktan" : detectWorkMode(desc),
          experienceRequired: /senior|lead/i.test(j.title || "") ? "4+ yıl" : "2+ yıl",
          requiredSkills: skills,
          educationRequirement: /degree|bachelor|master/i.test(desc) ? "Üniversite mezunu tercih edilir" : "Belirtilmedi",
          certificateExpectations: [],
          postedAt,
          url: j.url || "https://www.arbeitnow.com",
          source: "Arbeitnow API",
          matchScore: computeJobMatch(cvAllSkills, skills),
          isFresh: isWithinDays(postedAt, 45),
        });
      }
      sources.push({
        name: "Arbeitnow (Resmî Açık API)",
        type: "resmi-api",
        status: filtered.length > 0 ? "Başarılı" : "Kısmi",
        count: filtered.length,
        note: filtered.length > 0 ? `${filtered.length} Avrupa/Uzaktan ilan eşleşti.` : "Genel listede doğrudan eşleşen başlık sınırlı.",
      });
    } else {
      sources.push({ name: "Arbeitnow (Resmî Açık API)", type: "resmi-api", status: "Erişilemedi", count: 0, note: `HTTP ${res.status}` });
    }
  } catch {
    sources.push({ name: "Arbeitnow (Resmî Açık API)", type: "resmi-api", status: "Erişilemedi", count: 0, note: "Ağ bağlantısı veya zaman aşımı." });
  }

  // 3. Adzuna Official API (Optional via env keys)
  if (process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY) {
    try {
      const country = process.env.ADZUNA_COUNTRY || "gb";
      const url = `https://api.adzuna.com/v1/api/jobs/${country}/search/1?app_id=${encodeURIComponent(
        process.env.ADZUNA_APP_ID
      )}&app_key=${encodeURIComponent(process.env.ADZUNA_APP_KEY)}&results_per_page=10&what=${encodeURIComponent(query)}`;
      const res = await fetchWithTimeout(url);
      if (res.ok) {
        const json = await res.json();
        const jobs = Array.isArray(json.results) ? json.results : [];
        for (const j of jobs) {
          const desc = `${j.title || ""} ${j.description || ""}`;
          const skills = extractSkillsFromText(desc);
          const postedAt = j.created || researchedAt;
          listings.push({
            id: `adzuna-${j.id}`,
            title: j.title || "Pozisyon",
            company: j.company?.display_name || "Şirket",
            location: j.location?.display_name || country.toUpperCase(),
            workMode: detectWorkMode(desc),
            experienceRequired: /senior|lead/i.test(j.title || "") ? "5+ yıl" : "2+ yıl",
            requiredSkills: skills,
            educationRequirement: "Belirtilmedi",
            certificateExpectations: [],
            postedAt,
            url: j.redirect_url || "https://www.adzuna.com",
            source: "Adzuna API",
            matchScore: computeJobMatch(cvAllSkills, skills),
            isFresh: isWithinDays(postedAt, 45),
          });
        }
        sources.push({ name: "Adzuna (Resmî API)", type: "resmi-api", status: "Başarılı", count: jobs.length, note: `${jobs.length} ilan çekildi.` });
      }
    } catch {
      sources.push({ name: "Adzuna (Resmî API)", type: "resmi-api", status: "Erişilemedi", count: 0, note: "İstek hatası." });
    }
  } else {
    sources.push({
      name: "Adzuna / SerpAPI (LinkedIn, Indeed, Glassdoor, Kariyer.net)",
      type: "izinli-arama",
      status: "Anahtar Gerekli",
      count: 0,
      note: "Yetkisiz scraping yapılmaz. .env.local dosyasına ADZUNA veya SERPAPI anahtarı ekleyerek bu kaynakları aktif edebilirsiniz.",
    });
  }

  // Sort listings by match score desc
  listings.sort((a, b) => b.matchScore - a.matchScore);
  const topListings = listings.slice(0, 18);

  // Aggregate demanded skills strictly from real fetched listings
  const skillCounts = new Map<string, number>();
  for (const job of topListings) {
    for (const sk of job.requiredSkills) {
      skillCounts.set(sk, (skillCounts.get(sk) || 0) + 1);
    }
  }
  const denom = Math.max(topListings.length, 1);
  const topDemandedSkills = Array.from(skillCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([skill, count]) => ({
      skill,
      count,
      percentage: Math.round((count / denom) * 100),
    }));

  // Work mode distribution
  const modeMap = new Map<string, number>();
  for (const job of topListings) {
    modeMap.set(job.workMode, (modeMap.get(job.workMode) || 0) + 1);
  }
  const workModeDistribution = Array.from(modeMap.entries()).map(([name, value]) => ({ name, value }));

  // Role demand distribution
  const roleBuckets = new Map<string, number>();
  for (const job of topListings) {
    const shortRole = job.title.split(/[-–|(,]/)[0].trim().slice(0, 28);
    roleBuckets.set(shortRole, (roleBuckets.get(shortRole) || 0) + 1);
  }
  const roleDemandDistribution = Array.from(roleBuckets.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([role, count]) => ({
      role,
      listingsCount: count,
      demandIndex: Math.min(100, Math.round((count / denom) * 100) + 35),
    }));

  const freshListingsCount = topListings.filter((l) => l.isFresh).length;
  const dataWarning =
    topListings.length === 0
      ? "Canlı iş ilanı API'lerinden şu anda yeterli eşleşen ilan alınamadı (ağ kısıtı veya arama terimi darlığı). Sistem şeffaflık ilkesi gereği sahte iş ilanı üretmemiştir; arama terimini güncelleyip tekrar deneyebilir veya .env.local üzerinden Adzuna/SerpAPI anahtarı ekleyebilirsiniz."
      : topListings.length < 5
        ? `Yalnızca ${topListings.length} canlı ilan bulundu; piyasa istatistikleri küçük örneklem üzerinden hesaplanmıştır.`
        : null;

  const summary =
    topListings.length > 0
      ? `"${query}" araması için resmî açık iş ilanı API'lerinden toplam ${topListings.length} gerçek ilan (${freshListingsCount} güncel) analiz edildi. En yüksek talep gören beceriler: ${
          topDemandedSkills
            .slice(0, 5)
            .map((s) => s.skill)
            .join(", ") || "İlan açıklamalarında spesifik etiket sınırlı"
        }.`
      : `"${query}" araması için canlı kaynaklarda eşleşen ilan bulunamadı. Sahte ilan üretilmeden yalnızca CV kanıtlarına dayalı değerlendirme yapıldı.`;

  return {
    query,
    researchedAt,
    totalListingsFound: topListings.length,
    freshListingsCount,
    summary,
    dataWarning,
    sources,
    listings: topListings,
    topDemandedSkills,
    workModeDistribution,
    roleDemandDistribution,
  };
}
