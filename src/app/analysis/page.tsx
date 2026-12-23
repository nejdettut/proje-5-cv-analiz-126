"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, FileText, ShieldAlert, Sparkles, TrendingUp } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge, Button, Card, ScoreBar, SectionHeader } from "@/components/ui/primitives";
import type { AnalysisRecord } from "@/types/cv";
import { formatDateTR } from "@/lib/utils";
import { downloadReportPdf, mergeAnalyses } from "@/lib/client/localCache";

export default function AnalysisPage() {
  const [analyses, setAnalyses] = useState<AnalysisRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/analyses", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { analyses: [] }))
      .then((d) => {
        const list = mergeAnalyses(d.analyses || []);
        setAnalyses(list);
        if (list[0]) setSelectedId(list[0].id);
      })
      .finally(() => setLoading(false));
  }, []);

  const current = analyses.find((a) => a.id === selectedId) || analyses[0] || null;

  return (
    <AppShell>
      <SectionHeader
        title="CV Analiz Sonuçları"
        subtitle="A'dan F'ye tüm kategorilerde CV kanıtlarına dayalı yapay zekâ değerlendirmesi."
        action={
          current && (
            <div className="flex flex-wrap items-center gap-2">
              {analyses.length > 1 && (
                <select
                  value={current.id}
                  onChange={(e) => setSelectedId(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#0B1F3A]"
                >
                  {analyses.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.candidateName} – {formatDateTR(a.createdAt)}
                    </option>
                  ))}
                </select>
              )}
              <Button variant="secondary" size="sm" onClick={() => downloadReportPdf(current)}>
                <FileText className="h-4 w-4 text-[#FFC93C]" /> PDF İndir
              </Button>
            </div>
          )
        }
      />

      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />
      ) : !current ? (
        <Card className="p-8 text-center">
          <p className="text-sm text-slate-600">Görüntülenecek CV analizi bulunamadı.</p>
          <Link href="/upload" className="mt-4 inline-block">
            <Button>CV Yükle ve Analiz Et</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Executive Summary + Scores */}
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="p-6 lg:col-span-2">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Badge variant="navy">{current.candidateName}</Badge>
                <Badge variant="primary">{current.profession}</Badge>
                <Badge variant="default">Motor: {current.analysisEngine}</Badge>
              </div>
              <h2 className="text-lg font-bold text-[#0B1F3A]">Yönetici Özeti</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">{current.executiveSummary}</p>
            </Card>
            <Card className="space-y-3 p-6">
              <h3 className="text-sm font-bold text-[#0B1F3A]">Genel Skor Dağılımı</h3>
              <ScoreBar label="Kariyer Uyumu" value={current.scores.careerFit} />
              <ScoreBar label="CV Kalitesi" value={current.scores.cvQuality} color="#0B1F3A" />
              <ScoreBar label="ATS Uyumluluğu" value={current.scores.atsScore} color="#10B981" />
              <ScoreBar label="Teknik Yetkinlik" value={current.scores.technical} color="#1E6FFF" />
              <ScoreBar label="Piyasa Rekabeti" value={current.scores.marketCompetitiveness} color="#F59E0B" />
            </Card>
          </div>

          {/* A & B: Professional Competence & CV Quality */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-6">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-base font-bold text-[#0B1F3A]">A. Profesyonel Yeterlilik</h3>
                <Badge variant="primary">{current.analysis.professionalCompetence.score}/100</Badge>
              </div>
              <p className="text-sm text-slate-700">{current.analysis.professionalCompetence.summary}</p>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <InfoBox label="Deneyim Seviyesi" value={current.analysis.professionalCompetence.experienceLevel} />
                <InfoBox label="Uzmanlık Derinliği" value={current.analysis.professionalCompetence.specializationDepth} />
                <InfoBox label="Sektörel Bilgi" value={current.analysis.professionalCompetence.sectorKnowledge} />
                <InfoBox label="Proje Deneyimi" value={current.analysis.professionalCompetence.projectDepth} />
              </dl>
            </Card>

            <Card className="p-6">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-base font-bold text-[#0B1F3A]">B. CV Kalitesi & ATS Analizi</h3>
                <Badge variant="success">ATS: {current.analysis.cvQuality.atsScore}/100</Badge>
              </div>
              <dl className="grid grid-cols-2 gap-3 text-xs">
                <InfoBox label="CV Düzeni" value={current.analysis.cvQuality.layoutAssessment} />
                <InfoBox label="Dil ve Anlatım" value={current.analysis.cvQuality.languageQuality} />
                <InfoBox label="Anahtar Kelime" value={current.analysis.cvQuality.keywordDensity} />
                <InfoBox
                  label="Ölçülebilir Başarı"
                  value={`${current.analysis.cvQuality.measurableAchievementsCount} sayısal ifade`}
                />
              </dl>
              {current.analysis.cvQuality.missingSections.length > 0 && (
                <div className="mt-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
                  <strong>Eksik / Güçlendirilecek Bölümler:</strong>{" "}
                  {current.analysis.cvQuality.missingSections.join(", ")}
                </div>
              )}
            </Card>
          </div>

          {/* C: Career Potential */}
          <Card className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-bold text-[#0B1F3A]">
                <TrendingUp className="h-5 w-5 text-[#1E6FFF]" /> C. Kariyer Potansiyeli
              </h3>
              <Badge variant="navy">Potansiyel: {current.analysis.careerPotential.score}/100</Badge>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <InfoBox label="Mevcut Pozisyona Uygunluk" value={current.analysis.careerPotential.currentRoleFit} />
              <InfoBox label="Üst Pozisyon Yolu" value={current.analysis.careerPotential.nextLevelPath} />
              <InfoBox label="Yönetici Olma Potansiyeli" value={current.analysis.careerPotential.managementPotential} />
              <InfoBox label="Uzaktan Çalışma Fırsatı" value={current.analysis.careerPotential.remoteOpportunity} />
              <InfoBox
                label="Alternatif Meslekler"
                value={current.analysis.careerPotential.alternativeRoles.join(", ")}
              />
              <InfoBox
                label="Uzmanlaşma Alanları"
                value={current.analysis.careerPotential.specializationAreas.join(", ")}
              />
            </div>
          </Card>

          {/* D & E: Strengths & Weaknesses */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-6">
              <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-emerald-800">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" /> D. Güçlü Yönler (Kanıta Dayalı)
              </h3>
              <div className="space-y-3">
                {current.analysis.strengths.map((s, i) => (
                  <div key={i} className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#0B1F3A]">{s.title}</span>
                      <Badge variant="success">{s.impact} Etki</Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-700">{s.detail}</p>
                    <p className="mt-1.5 text-[11px] font-medium text-emerald-800">Kanıt: {s.evidence}</p>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-amber-900">
                <AlertTriangle className="h-5 w-5 text-amber-600" /> E. Geliştirilmesi Gereken Yönler
              </h3>
              <div className="space-y-3">
                {current.analysis.weaknesses.map((w, i) => (
                  <div key={i} className="rounded-xl border border-amber-200/70 bg-amber-50/50 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#0B1F3A]">{w.title}</span>
                      <Badge variant="warning">{w.impact} Öncelik</Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-700">{w.detail}</p>
                    <p className="mt-1.5 text-[11px] font-medium text-amber-900">Kanıt: {w.evidence}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* F: Risk Analysis */}
          <Card className="p-6">
            <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-rose-800">
              <ShieldAlert className="h-5 w-5 text-rose-600" /> F. Risk Analizi (Otomasyon, Rekabet, Sertifikasyon)
            </h3>
            <div className="grid gap-4 md:grid-cols-3">
              {current.analysis.risks.map((r, i) => (
                <div key={i} className="rounded-xl border border-rose-100 bg-rose-50/40 p-4">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <Badge variant="danger">{r.category}</Badge>
                    <span className="text-[11px] font-bold text-rose-700">{r.severity}</span>
                  </div>
                  <div className="text-sm font-bold text-[#0B1F3A]">{r.title}</div>
                  <p className="mt-1 text-xs text-slate-700">{r.detail}</p>
                  <p className="mt-2 text-[11px] text-slate-500">Kanıt: {r.evidence}</p>
                </div>
              ))}
            </div>
          </Card>

          <div className="flex justify-end gap-3">
            <Link href="/market">
              <Button variant="outline">Piyasa Araştırmasını İncele →</Button>
            </Link>
            <Link href="/roadmap">
              <Button>
                <Sparkles className="h-4 w-4" /> Kariyer Yol Haritasını Gör
              </Button>
            </Link>
          </div>
        </div>
      )}
    </AppShell>
  );
}

function InfoBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-[#F5F7FA] p-3">
      <div className="text-[11px] font-semibold text-slate-500">{label}</div>
      <div className="mt-1 text-xs font-bold text-[#0B1F3A]">{value || "—"}</div>
    </div>
  );
}
