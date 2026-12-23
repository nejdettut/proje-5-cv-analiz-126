"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Award,
  CalendarClock,
  Cpu,
  FileCheck2,
  FileText,
  Sparkles,
  TrendingUp,
  UploadCloud,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge, Button, Card, SectionHeader } from "@/components/ui/primitives";
import {
  CareerGrowthProjectionChart,
  CompetencyRadarChart,
  OverallPerformanceChart,
  RoleDemandPieChart,
  SkillComparisonChart,
  StrengthsWeaknessesChart,
} from "@/components/charts/DashboardCharts";
import type { AnalysisRecord } from "@/types/cv";
import { formatDateTR } from "@/lib/utils";
import { downloadReportPdf, mergeAnalyses } from "@/lib/client/localCache";

export default function DashboardPage() {
  const [analyses, setAnalyses] = useState<AnalysisRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/analyses", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { analyses: [] }))
      .then((d) => setAnalyses(mergeAnalyses(d.analyses || [])))
      .finally(() => setLoading(false));
  }, []);

  const latest = analyses[0] || null;

  return (
    <AppShell>
      <SectionHeader
        title="Kariyer Analiz Dashboard"
        subtitle="CV performans metrikleriniz, piyasa rekabet gücünüz ve gelişim projeksiyonlarınız."
        action={
          latest ? (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => downloadReportPdf(latest)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#122C50]"
              >
                <FileText className="h-4 w-4 text-[#FFC93C]" />
                PDF Rapor İndir
              </button>
              <Link href="/upload">
                <Button size="sm">
                  <UploadCloud className="h-4 w-4" /> Yeni CV Yükle
                </Button>
              </Link>
            </div>
          ) : (
            <Link href="/upload">
              <Button>
                <UploadCloud className="h-4 w-4" /> İlk CV&apos;nizi Yükleyin
              </Button>
            </Link>
          )
        }
      />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200/70" />
          ))}
        </div>
      ) : !latest ? (
        <Card className="p-10 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EBF2FF] text-[#1E6FFF]">
            <Sparkles className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-bold text-[#0B1F3A]">Henüz CV Analizi Yapılmadı</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600">
            PDF formatındaki CV&apos;nizi yükleyerek yapay zekâ destekli yetkinlik analizini, canlı iş
            piyasası taramasını ve 16 bölümlü Türkçe A4 PDF raporunuzu dakikalar içinde oluşturun.
          </p>
          <div className="mt-6">
            <Link href="/upload">
              <Button size="lg">
                <UploadCloud className="h-4 w-4" /> PDF CV Yükle ve Analizi Başlat
              </Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* 8 KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard icon={FileCheck2} label="Toplam CV Analizi" value={`${analyses.length}`} sub="Kayıtlı analiz versiyonu" />
            <KpiCard icon={CalendarClock} label="Son Analiz" value={formatDateTR(latest.createdAt)} sub={latest.cvFileName} />
            <KpiCard icon={Award} label="Kariyer Uyum Puanı" value={`${latest.scores.careerFit}/100`} sub={latest.profession} highlight />
            <KpiCard icon={FileText} label="CV Kalite Puanı" value={`${latest.scores.cvQuality}/100`} sub={`ATS Uyumu: ${latest.scores.atsScore}/100`} />
            <KpiCard icon={Cpu} label="Teknik Yetkinlik" value={`${latest.scores.technical}/100`} sub={`${latest.comparison.presentSkills.length} beceri doğrulandı`} />
            <KpiCard icon={Activity} label="Piyasa Rekabet Puanı" value={`${latest.scores.marketCompetitiveness}/100`} sub={`Beceri eşleşme: %${latest.comparison.matchRate}`} />
            <KpiCard icon={TrendingUp} label="Gelişim Potansiyeli" value={`${latest.scores.growthPotential}/100`} sub="12 aylık büyüme eğrisi" />
            <KpiCard icon={Sparkles} label="Son Araştırma Tarihi" value={formatDateTR(latest.researchedAt)} sub={`${latest.market.totalListingsFound} canlı ilan incelendi`} />
          </div>

          {/* Executive Summary Banner */}
          <Card className="border-l-4 border-l-[#1E6FFF] p-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge variant="navy">{latest.profession}</Badge>
                <Badge variant="primary">Motor: {latest.analysisEngine}</Badge>
              </div>
              <Link href={`/analysis`} className="text-xs font-semibold text-[#1E6FFF] hover:underline">
                Detaylı Analize Git →
              </Link>
            </div>
            <p className="text-sm leading-relaxed text-slate-700">{latest.executiveSummary}</p>
          </Card>

          {/* 6 Charts Grid */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-5">
              <h3 className="mb-3 text-sm font-bold text-[#0B1F3A]">1. Genel Kariyer Performans Grafiği</h3>
              <OverallPerformanceChart record={latest} />
            </Card>
            <Card className="p-5">
              <h3 className="mb-3 text-sm font-bold text-[#0B1F3A]">2. Yetkinlik Radar Grafiği (Aday vs Piyasa)</h3>
              <CompetencyRadarChart record={latest} />
            </Card>
            <Card className="p-5">
              <h3 className="mb-3 text-sm font-bold text-[#0B1F3A]">3. CV ve Piyasa Becerileri Karşılaştırması</h3>
              <SkillComparisonChart record={latest} />
            </Card>
            <Card className="p-5">
              <h3 className="mb-3 text-sm font-bold text-[#0B1F3A]">4. Güçlü ve Zayıf Yönler Etki Grafiği</h3>
              <StrengthsWeaknessesChart record={latest} />
            </Card>
            <Card className="p-5">
              <h3 className="mb-3 text-sm font-bold text-[#0B1F3A]">5. Mesleki Talep / Çalışma Modeli Dağılımı</h3>
              <RoleDemandPieChart record={latest} />
            </Card>
            <Card className="p-5">
              <h3 className="mb-3 text-sm font-bold text-[#0B1F3A]">6. Kariyer Gelişim Projeksiyonu (12 Ay)</h3>
              <CareerGrowthProjectionChart record={latest} />
            </Card>
          </div>
        </div>
      )}
    </AppShell>
  );
}

function KpiCard({
  icon: Icon,
  label,
  value,
  sub,
  highlight,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  sub: string;
  highlight?: boolean;
}) {
  return (
    <Card className={highlight ? "border-[#1E6FFF]/40 bg-gradient-to-br from-[#0B1F3A] to-[#122C50] p-4 text-white" : "p-4"}>
      <div className="flex items-start justify-between">
        <div>
          <div className={highlight ? "text-xs font-medium text-slate-300" : "text-xs font-medium text-slate-500"}>{label}</div>
          <div className={highlight ? "mt-1.5 text-2xl font-extrabold text-[#FFC93C]" : "mt-1.5 text-2xl font-extrabold text-[#0B1F3A]"}>
            {value}
          </div>
        </div>
        <div className={highlight ? "rounded-xl bg-white/10 p-2 text-[#FFC93C]" : "rounded-xl bg-[#EBF2FF] p-2 text-[#1E6FFF]"}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className={highlight ? "mt-2 truncate text-[11px] text-slate-300" : "mt-2 truncate text-[11px] text-slate-500"}>{sub}</div>
    </Card>
  );
}
