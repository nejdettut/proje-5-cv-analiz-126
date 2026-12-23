"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, Briefcase, ExternalLink, Globe, MapPin, RefreshCw } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge, Button, Card, SectionHeader } from "@/components/ui/primitives";
import type { AnalysisRecord } from "@/types/cv";
import { formatDateTR } from "@/lib/utils";
import { getCachedCvs, mergeAnalyses, upsertCachedAnalysis } from "@/lib/client/localCache";

export default function MarketPage() {
  const [analyses, setAnalyses] = useState<AnalysisRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [customQuery, setCustomQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  async function load() {
    const res = await fetch("/api/analyses", { cache: "no-store" });
    const serverList = res.ok ? (await res.json()).analyses || [] : [];
    const merged = mergeAnalyses(serverList);
    setAnalyses(merged);
    if (merged[0]) setCustomQuery(merged[0].profession);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  const latest = analyses[0] || null;

  async function handleRefreshMarket() {
    if (!latest) return;
    setRefreshing(true);
    try {
      const cachedCv = getCachedCvs().find((c) => c.id === latest.cvDocumentId);
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cvId: latest.cvDocumentId,
          targetRole: customQuery.trim() || latest.profession,
          cvPayload: cachedCv
            ? {
                fileName: cachedCv.fileName,
                rawText: cachedCv.rawText,
                extractedData: cachedCv.extractedData,
                kvkkAiConsent: true,
              }
            : undefined,
        }),
      });
      if (res.ok) {
        const d = await res.json();
        if (d.analysis) upsertCachedAnalysis(d.analysis);
        await load();
      }
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <AppShell>
      <SectionHeader
        title="Güncel İş Piyasası Araştırması"
        subtitle="Resmî açık API'ler ve izinli arama kaynaklarından çekilen doğrulanmış iş ilanları."
      />

      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />
      ) : !latest ? (
        <Card className="p-8 text-center">
          <p className="text-sm text-slate-600">Piyasa araştırması için önce bir CV analizi oluşturmalısınız.</p>
          <Link href="/upload" className="mt-4 inline-block">
            <Button>CV Yükle</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Search / Re-run Bar */}
          <Card className="p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Hedef Meslek / Arama Terimi ile Canlı Piyasayı Yeniden Tara
                </label>
                <input
                  type="text"
                  value={customQuery}
                  onChange={(e) => setCustomQuery(e.target.value)}
                  placeholder="Örn: Data Analyst, Full Stack Developer, Product Manager"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-[#1E6FFF]"
                />
              </div>
              <Button onClick={handleRefreshMarket} disabled={refreshing}>
                <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
                {refreshing ? "Taranıyor..." : "Canlı Piyasayı Tara"}
              </Button>
            </div>
            <p className="mt-3 text-xs text-slate-600">
              <strong>Son Araştırma:</strong> {formatDateTR(latest.market.researchedAt)} •{" "}
              <strong>Arama Terimi:</strong> {latest.market.query} •{" "}
              <strong>Bulunan Gerçek İlan:</strong> {latest.market.totalListingsFound} (Güncel:{" "}
              {latest.market.freshListingsCount})
            </p>
          </Card>

          {latest.market.dataWarning && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <strong>Şeffaf Veri Bildirimi:</strong> {latest.market.dataWarning}
              </div>
            </div>
          )}

          {/* Source Statuses */}
          <div className="grid gap-4 md:grid-cols-3">
            {latest.market.sources.map((src, i) => (
              <Card key={i} className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0B1F3A]">{src.name}</span>
                  <Badge
                    variant={
                      src.status === "Başarılı"
                        ? "success"
                        : src.status === "Kısmi"
                          ? "warning"
                          : "default"
                    }
                  >
                    {src.status}
                  </Badge>
                </div>
                <p className="mt-2 text-[11px] text-slate-600">{src.note}</p>
              </Card>
            ))}
          </div>

          {/* Top Demanded Skills */}
          {latest.market.topDemandedSkills.length > 0 && (
            <Card className="p-5">
              <h3 className="mb-3 text-sm font-bold text-[#0B1F3A]">İlanlarda En Sık Aranan Yetkinlikler</h3>
              <div className="flex flex-wrap gap-2">
                {latest.market.topDemandedSkills.map((s) => (
                  <Badge key={s.skill} variant="primary" className="px-3 py-1">
                    {s.skill} • %{s.percentage} ({s.count} ilan)
                  </Badge>
                ))}
              </div>
            </Card>
          )}

          {/* Real Job Listings */}
          <Card className="p-6">
            <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-[#0B1F3A]">
              <Briefcase className="h-5 w-5 text-[#1E6FFF]" /> Eşleşen Güncel İş İlanları (
              {latest.market.listings.length})
            </h3>
            {latest.market.listings.length === 0 ? (
              <p className="text-sm text-slate-500">
                Bu arama için canlı API&apos;lerden eşleşen ilan dönmedi. Sistem sahte ilan oluşturmaz;
                yukarıdaki arama kutusundan daha genel İngilizce/Türkçe bir pozisyon adı deneyebilirsiniz.
              </p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {latest.market.listings.map((job) => (
                  <div
                    key={job.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 p-4 transition hover:border-[#1E6FFF]/40 hover:bg-slate-50/50"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-bold text-[#0B1F3A]">{job.title}</h4>
                          <p className="text-xs font-medium text-slate-600">{job.company}</p>
                        </div>
                        <Badge variant={job.matchScore >= 70 ? "success" : "primary"}>
                          %{job.matchScore} Uyum
                        </Badge>
                      </div>

                      <div className="mt-2.5 flex flex-wrap gap-2 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" /> {job.location}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Globe className="h-3.5 w-3.5" /> {job.workMode}
                        </span>
                        <span>• Deneyim: {job.experienceRequired}</span>
                        <span>• {formatDateTR(job.postedAt)}</span>
                      </div>

                      {job.requiredSkills.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {job.requiredSkills.slice(0, 6).map((sk) => (
                            <span
                              key={sk}
                              className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                            >
                              {sk}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                      <span className="text-[11px] font-semibold text-slate-500">Kaynak: {job.source}</span>
                      <a
                        href={job.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#1E6FFF] hover:underline"
                      >
                        İlana Git <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </AppShell>
  );
}
