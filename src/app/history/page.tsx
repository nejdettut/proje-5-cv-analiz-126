"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, FileText, GitCompare } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge, Button, Card, SectionHeader } from "@/components/ui/primitives";
import type { AnalysisRecord } from "@/types/cv";
import { formatDateTimeTR } from "@/lib/utils";
import { downloadReportPdf, mergeAnalyses } from "@/lib/client/localCache";

export default function HistoryPage() {
  const [analyses, setAnalyses] = useState<AnalysisRecord[]>([]);
  const [leftId, setLeftId] = useState<string>("");
  const [rightId, setRightId] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/analyses", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { analyses: [] }))
      .then((d) => {
        const list: AnalysisRecord[] = mergeAnalyses(d.analyses || []);
        setAnalyses(list);
        if (list[0]) setLeftId(list[0].id);
        if (list[1]) setRightId(list[1].id);
      })
      .finally(() => setLoading(false));
  }, []);

  const left = analyses.find((a) => a.id === leftId) || null;
  const right = analyses.find((a) => a.id === rightId) || null;

  return (
    <AppShell>
      <SectionHeader
        title="Analiz Geçmişi ve CV Karşılaştırma"
        subtitle="Önceki CV analizlerinizi görüntüleyin ve iki farklı versiyon arasındaki gelişimi karşılaştırın."
      />

      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />
      ) : analyses.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-sm text-slate-600">Henüz kayıtlı analiz geçmişiniz bulunmuyor.</p>
          <Link href="/upload" className="mt-4 inline-block">
            <Button>İlk Analizi Başlat</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Multi-CV Comparison */}
          {analyses.length >= 2 && left && right && (
            <Card className="p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-base font-bold text-[#0B1F3A]">
                  <GitCompare className="h-5 w-5 text-[#1E6FFF]" /> İki Analizi Karşılaştır
                </h2>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={leftId}
                    onChange={(e) => setLeftId(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                  >
                    {analyses.map((a) => (
                      <option key={a.id} value={a.id}>
                        Yeni: {a.cvFileName} ({formatDateTimeTR(a.createdAt)})
                      </option>
                    ))}
                  </select>
                  <select
                    value={rightId}
                    onChange={(e) => setRightId(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                  >
                    {analyses.map((a) => (
                      <option key={a.id} value={a.id}>
                        Önceki: {a.cvFileName} ({formatDateTimeTR(a.createdAt)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                {(
                  [
                    ["Kariyer Uyumu", left.scores.careerFit, right.scores.careerFit],
                    ["CV Kalitesi", left.scores.cvQuality, right.scores.cvQuality],
                    ["ATS Uyumu", left.scores.atsScore, right.scores.atsScore],
                    ["Teknik Yetkinlik", left.scores.technical, right.scores.technical],
                    ["Piyasa Rekabeti", left.scores.marketCompetitiveness, right.scores.marketCompetitiveness],
                  ] as const
                ).map(([label, aVal, bVal]) => {
                  const diff = aVal - bVal;
                  return (
                    <div key={label} className="rounded-xl bg-[#F5F7FA] p-4">
                      <div className="text-[11px] font-semibold text-slate-500">{label}</div>
                      <div className="mt-1 flex items-baseline justify-between">
                        <span className="text-xl font-extrabold text-[#0B1F3A]">{aVal}</span>
                        <span
                          className={`inline-flex items-center text-xs font-bold ${
                            diff >= 0 ? "text-emerald-600" : "text-rose-600"
                          }`}
                        >
                          {diff >= 0 ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
                          {diff >= 0 ? `+${diff}` : diff}
                        </span>
                      </div>
                      <div className="mt-1 text-[10px] text-slate-400">Önceki: {bVal}</div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}

          {/* Full Table */}
          <Card className="p-6">
            <h3 className="mb-4 text-sm font-bold text-[#0B1F3A]">Tüm Analiz Kayıtları ({analyses.length})</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-4">Tarih</th>
                    <th className="py-2.5 pr-4">CV Dosyası</th>
                    <th className="py-2.5 pr-4">Meslek</th>
                    <th className="py-2.5 pr-4">Kariyer Uyumu</th>
                    <th className="py-2.5 pr-4">ATS</th>
                    <th className="py-2.5 pr-4">Piyasa Eşleşme</th>
                    <th className="py-2.5 text-right">PDF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {analyses.map((a) => (
                    <tr key={a.id}>
                      <td className="py-3 pr-4 text-slate-600">{formatDateTimeTR(a.createdAt)}</td>
                      <td className="py-3 pr-4 font-bold text-[#0B1F3A]">{a.cvFileName}</td>
                      <td className="py-3 pr-4">{a.profession}</td>
                      <td className="py-3 pr-4">
                        <Badge variant="navy">{a.scores.careerFit}/100</Badge>
                      </td>
                      <td className="py-3 pr-4 font-semibold">{a.scores.atsScore}/100</td>
                      <td className="py-3 pr-4 font-semibold text-[#1E6FFF]">%{a.comparison.matchRate}</td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => downloadReportPdf(a)}
                          className="inline-flex items-center gap-1 font-semibold text-[#1E6FFF] hover:underline"
                        >
                          <FileText className="h-3.5 w-3.5" /> İndir
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
