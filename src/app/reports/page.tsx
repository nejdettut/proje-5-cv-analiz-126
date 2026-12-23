"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Download, Eye, FileText, Printer } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge, Button, Card, SectionHeader } from "@/components/ui/primitives";
import type { AnalysisRecord } from "@/types/cv";
import { formatDateTR } from "@/lib/utils";
import {
  downloadReportPdf,
  fetchReportPdfBlobUrl,
  mergeAnalyses,
} from "@/lib/client/localCache";

export default function ReportsPage() {
  const [analyses, setAnalyses] = useState<AnalysisRecord[]>([]);
  const [selected, setSelected] = useState<AnalysisRecord | null>(null);
  const [previewMode, setPreviewMode] = useState<"pdf" | "print-a4">("pdf");
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/analyses", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { analyses: [] }))
      .then((d) => {
        const list = mergeAnalyses(d.analyses || []);
        setAnalyses(list);
        if (list[0]) setSelected(list[0]);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selected || previewMode !== "pdf") return;
    let cancelled = false;
    let createdUrl: string | null = null;
    setPdfBlobUrl(null);
    fetchReportPdfBlobUrl(selected)
      .then((url) => {
        createdUrl = url;
        if (!cancelled) setPdfBlobUrl(url);
      })
      .catch(() => {
        if (!cancelled) setPdfBlobUrl(null);
      });
    return () => {
      cancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [selected, previewMode]);

  return (
    <AppShell>
      <div className="no-print">
        <SectionHeader
          title="PDF Rapor Merkezi"
          subtitle="16 bölümlü kurumsal A4 Türkçe PDF raporlarınızı önizleyin, indirin veya doğrudan yazdırın."
        />
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />
      ) : analyses.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-sm text-slate-600">Henüz oluşturulmuş bir rapor bulunmuyor.</p>
          <Link href="/upload" className="mt-4 inline-block">
            <Button>CV Yükle ve Rapor Oluştur</Button>
          </Link>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Report List */}
          <div className="no-print space-y-3 lg:col-span-4">
            <Card className="p-4">
              <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                Rapor Arşivi ({analyses.length})
              </h3>
              <div className="space-y-2">
                {analyses.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setSelected(a)}
                    className={`w-full rounded-xl border p-3 text-left transition ${
                      selected?.id === a.id
                        ? "border-[#1E6FFF] bg-[#EBF2FF]/60"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-bold text-[#0B1F3A]">{a.candidateName}</span>
                      <Badge variant="navy">{a.scores.careerFit}/100</Badge>
                    </div>
                    <div className="mt-1 truncate text-[11px] text-slate-600">{a.profession}</div>
                    <div className="mt-1 text-[10px] text-slate-400">{formatDateTR(a.createdAt)}</div>
                  </button>
                ))}
              </div>
            </Card>
          </div>

          {/* Right: Preview / Download / Print */}
          <div className="lg:col-span-8">
            {selected && (
              <Card className="p-5">
                <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="text-base font-bold text-[#0B1F3A]">
                      {selected.candidateName} – {selected.profession}
                    </h2>
                    <p className="text-xs text-slate-500">
                      16 Bölümlü Kurumsal A4 Rapor • {formatDateTR(selected.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant={previewMode === "pdf" ? "primary" : "outline"}
                      size="sm"
                      onClick={() => setPreviewMode("pdf")}
                    >
                      <Eye className="h-3.5 w-3.5" /> PDF Önizleme
                    </Button>
                    <Button
                      variant={previewMode === "print-a4" ? "primary" : "outline"}
                      size="sm"
                      onClick={() => setPreviewMode("print-a4")}
                    >
                      <FileText className="h-3.5 w-3.5" /> A4 Özet Görünüm
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => downloadReportPdf(selected)}>
                      <Download className="h-3.5 w-3.5 text-[#FFC93C]" /> PDF İndir
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setPreviewMode("print-a4");
                        setTimeout(() => window.print(), 150);
                      }}
                    >
                      <Printer className="h-3.5 w-3.5" /> Yazdır
                    </Button>
                  </div>
                </div>

                {previewMode === "pdf" ? (
                  <div className="no-print overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                    {pdfBlobUrl ? (
                      <iframe
                        key={selected.id}
                        src={pdfBlobUrl}
                        className="h-[760px] w-full"
                        title="Kurumsal PDF Rapor Önizleme"
                      />
                    ) : (
                      <div className="flex h-64 items-center justify-center text-xs text-slate-500">
                        Kurumsal A4 PDF önizlemesi hazırlanıyor...
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-6 bg-white p-4 text-sm text-[#0B1F3A]">
                    <div className="rounded-2xl bg-[#0B1F3A] p-6 text-white">
                      <div className="text-xs font-bold tracking-wider text-[#FFC93C]">
                        CV INTELLIGENCE | KURUMSAL KARİYER ANALİZ RAPORU (A4)
                      </div>
                      <h1 className="mt-2 text-2xl font-extrabold">{selected.candidateName}</h1>
                      <p className="text-sm text-slate-300">
                        {selected.profession} • {selected.specialization} • {formatDateTR(selected.createdAt)}
                      </p>
                    </div>
                    <section>
                      <h3 className="font-bold text-[#1E6FFF]">2. Yönetici Özeti</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-700">{selected.executiveSummary}</p>
                    </section>
                    <section className="grid grid-cols-3 gap-3 text-xs">
                      <div className="rounded-xl bg-[#F5F7FA] p-3">
                        <div className="text-slate-500">Kariyer Uyumu</div>
                        <div className="text-lg font-extrabold">{selected.scores.careerFit}/100</div>
                      </div>
                      <div className="rounded-xl bg-[#F5F7FA] p-3">
                        <div className="text-slate-500">CV & ATS</div>
                        <div className="text-lg font-extrabold">
                          {selected.scores.cvQuality} / {selected.scores.atsScore}
                        </div>
                      </div>
                      <div className="rounded-xl bg-[#F5F7FA] p-3">
                        <div className="text-slate-500">Piyasa Eşleşme</div>
                        <div className="text-lg font-extrabold">%{selected.comparison.matchRate}</div>
                      </div>
                    </section>
                    <section>
                      <h3 className="font-bold text-[#1E6FFF]">5-6. Güçlü Yönler & Gelişim Alanları</h3>
                      <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-slate-700">
                        {selected.analysis.strengths.map((s, i) => (
                          <li key={`s-${i}`}>
                            <strong>{s.title}:</strong> {s.detail}
                          </li>
                        ))}
                        {selected.analysis.weaknesses.map((w, i) => (
                          <li key={`w-${i}`}>
                            <strong>Gelişim – {w.title}:</strong> {w.detail}
                          </li>
                        ))}
                      </ul>
                    </section>
                    <section>
                      <h3 className="font-bold text-[#1E6FFF]">11. Beceri Açığı & 14. Yol Haritası Özeti</h3>
                      <p className="mt-1 text-xs text-slate-700">
                        <strong>Eksik Beceriler:</strong>{" "}
                        {selected.comparison.missingSkills.join(", ") || "Belirgin açık yok."}
                      </p>
                      <p className="mt-2 text-xs text-slate-700">{selected.roadmap.closingAdvice}</p>
                    </section>
                    <section className="border-t border-slate-200 pt-3 text-[11px] text-slate-500">
                      <strong>16. Kaynaklar & Veri Tarihi:</strong> {formatDateTR(selected.market.researchedAt)} |{" "}
                      {selected.market.sources.map((s) => `${s.name} (${s.status})`).join(" • ")}
                    </section>
                  </div>
                )}
              </Card>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
