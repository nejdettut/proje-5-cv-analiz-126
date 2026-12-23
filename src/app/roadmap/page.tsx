"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Award, BookOpen, Clock, Compass, Target } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge, Button, Card, SectionHeader } from "@/components/ui/primitives";
import { CareerGrowthProjectionChart } from "@/components/charts/DashboardCharts";
import type { AnalysisRecord, RoadmapRecommendation } from "@/types/cv";
import { mergeAnalyses } from "@/lib/client/localCache";

export default function RoadmapPage() {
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
        title="Kişiselleştirilmiş Kariyer Gelişim Yol Haritası"
        subtitle="Kısa (0-3 ay), Orta (3-6 ay) ve Uzun (6-12 ay) vadeli uygulanabilir aksiyon planınız."
      />

      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />
      ) : !latest ? (
        <Card className="p-8 text-center">
          <p className="text-sm text-slate-600">Kariyer yol haritası için önce bir CV analizi oluşturun.</p>
          <Link href="/upload" className="mt-4 inline-block">
            <Button>CV Yükle</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="p-6 lg:col-span-2">
              <h3 className="mb-3 text-sm font-bold text-[#0B1F3A]">12 Aylık Kariyer Uyum Projeksiyonu</h3>
              <CareerGrowthProjectionChart record={latest} />
            </Card>
            <Card className="p-6">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#0B1F3A]">
                <Award className="h-4 w-4 text-[#FFC93C]" /> Önerilen Sertifikalar
              </h3>
              <ul className="space-y-2.5 text-xs text-slate-700">
                {latest.roadmap.recommendedCertifications.map((cert, i) => (
                  <li key={i} className="rounded-xl bg-[#F5F7FA] p-3 font-medium text-[#0B1F3A]">
                    {cert}
                  </li>
                ))}
              </ul>
              <div className="mt-4 rounded-xl border border-[#1E6FFF]/20 bg-[#EBF2FF]/60 p-3 text-xs leading-relaxed text-[#0B1F3A]">
                <strong>Kişisel Danışman Notu:</strong> {latest.roadmap.closingAdvice}
              </div>
            </Card>
          </div>

          <PhaseSection
            title="Kısa Vade (0 – 3 Ay): Hızlı Kazanımlar & CV Güçlendirme"
            badge="0-3 Ay"
            items={latest.roadmap.shortTerm}
          />
          <PhaseSection
            title="Orta Vade (3 – 6 Ay): Proje, Uzmanlık ve Başvuru Stratejisi"
            badge="3-6 Ay"
            items={latest.roadmap.midTerm}
          />
          <PhaseSection
            title="Uzun Vade (6 – 12 Ay): Üst Pozisyonlar ve Gelir Artışı"
            badge="6-12 Ay"
            items={latest.roadmap.longTerm}
          />
        </div>
      )}
    </AppShell>
  );
}

function PhaseSection({
  title,
  badge,
  items,
}: {
  title: string;
  badge: string;
  items: RoadmapRecommendation[];
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2.5">
        <Badge variant="navy">{badge}</Badge>
        <h2 className="text-base font-bold text-[#0B1F3A]">{title}</h2>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <Card key={item.id} className="flex flex-col justify-between p-5">
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <Badge variant="primary">{item.category}</Badge>
                <Badge
                  variant={
                    item.priority === "Kritik" ? "danger" : item.priority === "Yüksek" ? "warning" : "default"
                  }
                >
                  {item.priority}
                </Badge>
              </div>
              <h3 className="text-sm font-bold text-[#0B1F3A]">{item.title}</h3>
              <div className="mt-3 space-y-2 text-xs text-slate-600">
                <p>
                  <strong className="text-[#0B1F3A]">Neden gerekli?</strong> {item.whyNeeded}
                </p>
                <p>
                  <strong className="text-[#0B1F3A]">Beklenen fayda:</strong> {item.expectedBenefit}
                </p>
              </div>
            </div>
            <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
              <div className="flex items-center gap-1.5 font-semibold text-[#0B1F3A]">
                <Clock className="h-3.5 w-3.5 text-[#1E6FFF]" /> Tahmini Süre: {item.estimatedDuration}
              </div>
              <div className="flex items-start gap-1.5">
                <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1E6FFF]" />
                <span>
                  <strong>Kaynaklar:</strong> {item.resources.join(", ")}
                </span>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
