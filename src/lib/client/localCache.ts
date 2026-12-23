import type { AnalysisRecord, CVDocument } from "@/types/cv";

const CVS_KEY = "cv_intel_cached_cvs_v1";
const ANALYSES_KEY = "cv_intel_cached_analyses_v1";

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function getCachedCvs(): CVDocument[] {
  if (typeof window === "undefined") return [];
  return safeParse<CVDocument[]>(window.localStorage.getItem(CVS_KEY), []);
}

export function upsertCachedCv(cv: CVDocument): CVDocument[] {
  if (typeof window === "undefined") return [cv];
  const existing = getCachedCvs().filter((c) => c.id !== cv.id);
  const next = [cv, ...existing].slice(0, 15);
  try {
    window.localStorage.setItem(CVS_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return next;
}

export function removeCachedCv(cvId: string): void {
  if (typeof window === "undefined") return;
  const next = getCachedCvs().filter((c) => c.id !== cvId);
  try {
    window.localStorage.setItem(CVS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function mergeCvs(serverCvs: CVDocument[]): CVDocument[] {
  const map = new Map<string, CVDocument>();
  for (const c of serverCvs) map.set(c.id, c);
  for (const c of getCachedCvs()) {
    if (!map.has(c.id)) map.set(c.id, c);
  }
  return Array.from(map.values()).sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
  );
}

export function getCachedAnalyses(): AnalysisRecord[] {
  if (typeof window === "undefined") return [];
  return safeParse<AnalysisRecord[]>(window.localStorage.getItem(ANALYSES_KEY), []);
}

export function upsertCachedAnalysis(analysis: AnalysisRecord): AnalysisRecord[] {
  if (typeof window === "undefined") return [analysis];
  const existing = getCachedAnalyses().filter((a) => a.id !== analysis.id);
  const next = [analysis, ...existing].slice(0, 20);
  try {
    window.localStorage.setItem(ANALYSES_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return next;
}

export function mergeAnalyses(serverAnalyses: AnalysisRecord[]): AnalysisRecord[] {
  const map = new Map<string, AnalysisRecord>();
  for (const a of serverAnalyses) map.set(a.id, a);
  for (const a of getCachedAnalyses()) {
    if (!map.has(a.id)) map.set(a.id, a);
  }
  return Array.from(map.values()).sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
  );
}

export async function fetchReportPdfBlobUrl(analysis: AnalysisRecord): Promise<string> {
  // Try POST directly with full analysis payload so it works reliably on serverless multi-container hosts
  const res = await fetch(`/api/reports/${analysis.id}/pdf?inline=1`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ analysis }),
  });
  if (!res.ok) throw new Error("PDF raporu oluşturulamadı.");
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

export async function downloadReportPdf(analysis: AnalysisRecord): Promise<void> {
  const url = await fetchReportPdfBlobUrl(analysis);
  const a = document.createElement("a");
  a.href = url;
  const safeName = (analysis.candidateName || "cv-intelligence")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  a.download = `cv-intelligence-${safeName || "rapor"}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
