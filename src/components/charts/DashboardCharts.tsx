"use client";

import React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AnalysisRecord } from "@/types/cv";

const PIE_COLORS = ["#1E6FFF", "#0B1F3A", "#FFC93C", "#10B981", "#6366F1", "#F97316"];

export function OverallPerformanceChart({ record }: { record: AnalysisRecord }) {
  const data = [
    { metric: "Kariyer Uyumu", skor: record.scores.careerFit },
    { metric: "CV Kalitesi", skor: record.scores.cvQuality },
    { metric: "Teknik", skor: record.scores.technical },
    { metric: "Piyasa Rekabeti", skor: record.scores.marketCompetitiveness },
    { metric: "Gelişim", skor: record.scores.growthPotential },
    { metric: "ATS Uyum", skor: record.scores.atsScore },
  ];
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: -12, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="metric" tick={{ fontSize: 11, fill: "#475569" }} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#475569" }} />
          <Tooltip />
          <Bar dataKey="skor" name="Puan (/100)" fill="#1E6FFF" radius={[8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CompetencyRadarChart({ record }: { record: AnalysisRecord }) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={record.analysis.radarMetrics}>
          <PolarGrid stroke="#CBD5E1" />
          <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: "#0B1F3A" }} />
          <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
          <Radar name="Aday Profili" dataKey="candidate" stroke="#1E6FFF" fill="#1E6FFF" fillOpacity={0.35} />
          <Radar name="Piyasa Ortalaması" dataKey="marketAvg" stroke="#FFC93C" fill="#FFC93C" fillOpacity={0.22} />
          <Legend />
          <Tooltip />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SkillComparisonChart({ record }: { record: AnalysisRecord }) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={record.comparison.comparisonChart} margin={{ top: 10, right: 16, left: -12, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="skill" tick={{ fontSize: 11, fill: "#475569" }} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#475569" }} />
          <Tooltip />
          <Legend />
          <Bar dataKey="cvLevel" name="CV Düzeyi" fill="#0B1F3A" radius={[6, 6, 0, 0]} />
          <Bar dataKey="marketDemand" name="Piyasa Talebi (%)" fill="#1E6FFF" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StrengthsWeaknessesChart({ record }: { record: AnalysisRecord }) {
  const data = [
    { kategori: "Güçlü Yönler", adet: record.analysis.strengths.length, skor: record.scores.technical },
    { kategori: "Gelişim Alanları", adet: record.analysis.weaknesses.length, skor: Math.max(15, 100 - record.comparison.matchRate) },
    { kategori: "Risk Kalemleri", adet: record.analysis.risks.length, skor: Math.min(90, record.analysis.risks.length * 22) },
    { kategori: "Avantaj Beceriler", adet: record.comparison.advantageSkills.length, skor: Math.min(95, 40 + record.comparison.advantageSkills.length * 10) },
  ];
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 10, right: 20, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
          <YAxis type="category" dataKey="kategori" width={115} tick={{ fontSize: 11, fill: "#0B1F3A" }} />
          <Tooltip />
          <Bar dataKey="skor" name="Etki Endeksi" radius={[0, 8, 8, 0]}>
            {data.map((_, idx) => (
              <Cell key={idx} fill={idx === 0 || idx === 3 ? "#10B981" : idx === 1 ? "#FFC93C" : "#EF4444"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RoleDemandPieChart({ record }: { record: AnalysisRecord }) {
  const data =
    record.market.workModeDistribution.length > 0
      ? record.market.workModeDistribution
      : record.market.roleDemandDistribution.map((r) => ({ name: r.role, value: r.listingsCount }));

  if (data.length === 0) {
    return (
      <div className="flex h-72 items-center justify-center rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">
        Canlı iş ilanı dağılımı için yeterli veri bulunamadı (sahte veri üretilmez).
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={52} outerRadius={90} paddingAngle={4} label>
            {data.map((_, idx) => (
              <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CareerGrowthProjectionChart({ record }: { record: AnalysisRecord }) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={record.roadmap.growthProjection} margin={{ top: 10, right: 16, left: -12, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#475569" }} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#475569" }} />
          <Tooltip />
          <Legend />
          <Area
            type="monotone"
            dataKey="projectedScore"
            name="Yol Haritası ile Beklenen Skor"
            stroke="#1E6FFF"
            fill="#1E6FFF"
            fillOpacity={0.2}
            strokeWidth={2.5}
          />
          <Area
            type="monotone"
            dataKey="baselineScore"
            name="Mevcut Seyir"
            stroke="#94A3B8"
            fill="#94A3B8"
            fillOpacity={0.1}
            strokeWidth={1.8}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
