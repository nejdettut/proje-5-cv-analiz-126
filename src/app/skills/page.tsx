"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Flame, Sparkles } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge, Button, Card, SectionHeader } from "@/components/ui/primitives";
import { SkillComparisonChart } from "@/components/charts/DashboardCharts";
import type { AnalysisRecord } from "@/types/cv";
import { mergeAnalyses } from "@/lib/client/localCache";

export default function SkillsPage() {
  const [latest, setLatest] = useState<AnalysisRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/analyses", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { analyses: [] }))
      .then((d) => setLatest(mergeAnalyses(d.analyses || [])[0] || null))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell>
      <SectionHeader
        title="CV ve İş Piyasası Beceri Karşılaştırması"
        subtitle="CV'nizdeki kanıtlanmış beceriler ile piyasadaki güncel taleplerin kanıta dayalı karşılaştırması."
      />

      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />
      ) : !latest ? (
        <Card className="p-8 text-center">
          <p className="text-sm text-slate-600">Beceri karşılaştırması için önce bir CV analizi oluşturun.</p>
          <Link href="/upload" className="mt-4 inline-block">
            <Button>CV Yükle</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Match Rate + Chart */}
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="flex flex-col justify-center bg-[#0B1F3A] p-6 text-white">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Piyasa Beceri Eşleşme Oranı
              </div>
              <div className="mt-2 text-5xl font-extrabold text-[#FFC93C]">
                %{latest.comparison.matchRate}
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-300">
                Mevcut {latest.comparison.presentSkills.length} beceriniz, hedef piyasadaki{" "}
                {latest.comparison.marketDemandedSkills.length} temel yetkinlikle karşılaştırıldı.
              </p>
            </Card>
            <Card className="p-5 lg:col-span-2">
              <h3 className="mb-3 text-sm font-bold text-[#0B1F3A]">CV Düzeyi vs Piyasa Talebi Grafiği</h3>
              <SkillComparisonChart record={latest} />
            </Card>
          </div>

          {/* 4 Quadrants */}
          <div className="grid gap-5 md:grid-cols-2">
            <Card className="p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Mevcut Becerileriniz (
                {latest.comparison.presentSkills.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {latest.comparison.presentSkills.map((s) => (
                  <Badge key={s} variant="success">
                    {s}
                  </Badge>
                ))}
              </div>
            </Card>

            <Card className="p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-rose-800">
                <AlertTriangle className="h-4 w-4 text-rose-600" /> Eksik / Geliştirilecek Beceriler (
                {latest.comparison.missingSkills.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {latest.comparison.missingSkills.length === 0 ? (
                  <span className="text-xs text-slate-500">Kritik bir beceri açığı tespit edilmedi.</span>
                ) : (
                  latest.comparison.missingSkills.map((s) => (
                    <Badge key={s} variant="danger">
                      {s}
                    </Badge>
                  ))
                )}
              </div>
            </Card>

            <Card className="p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#0B1F3A]">
                <Flame className="h-4 w-4 text-[#1E6FFF]" /> Piyasada Talep Edilen Beceriler
              </h3>
              <div className="flex flex-wrap gap-2">
                {latest.comparison.marketDemandedSkills.map((s) => (
                  <Badge key={s} variant="primary">
                    {s}
                  </Badge>
                ))}
              </div>
            </Card>

            <Card className="p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#0B1F3A]">
                <Sparkles className="h-4 w-4 text-[#FFC93C]" /> Avantaj Sağlayan Farklılaştırıcı Beceriler
              </h3>
              <div className="flex flex-wrap gap-2">
                {latest.comparison.advantageSkills.length === 0 ? (
                  <span className="text-xs text-slate-500">Temel piyasa seti ile birebir örtüşüyor.</span>
                ) : (
                  latest.comparison.advantageSkills.map((s) => (
                    <Badge key={s} variant="warning">
                      {s}
                    </Badge>
                  ))
                )}
              </div>
            </Card>
          </div>

          {/* Priority Learning Table */}
          <Card className="p-6">
            <h3 className="mb-4 text-base font-bold text-[#0B1F3A]">Öncelikli Öğrenilmesi Gereken Konular</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-4">Yetkinlik</th>
                    <th className="py-2.5 pr-4">Öncelik</th>
                    <th className="py-2.5 pr-4">Piyasa Talebi</th>
                    <th className="py-2.5">Gerekçe</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {latest.comparison.priorityLearningTopics.map((item) => (
                    <tr key={item.skill}>
                      <td className="py-3 pr-4 font-bold text-[#0B1F3A]">{item.skill}</td>
                      <td className="py-3 pr-4">
                        <Badge
                          variant={
                            item.priority === "Kritik"
                              ? "danger"
                              : item.priority === "Yüksek"
                                ? "warning"
                                : "default"
                          }
                        >
                          {item.priority}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 font-semibold text-[#1E6FFF]">%{item.demandPercentage}</td>
                      <td className="py-3 text-slate-600">{item.reason}</td>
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
