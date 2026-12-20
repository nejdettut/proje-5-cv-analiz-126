"use client";

import React, { useEffect, useState } from "react";
import { Activity, Database, Server, ShieldCheck, Users } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge, Card, SectionHeader } from "@/components/ui/primitives";
import { formatDateTimeTR } from "@/lib/utils";

interface AdminOverview {
  metrics: {
    totalUsers: number;
    totalCvs: number;
    totalAnalyses: number;
    totalReports: number;
    kvkkConsentedUsers: number;
    recentAuditLogs: Array<{
      id: string;
      action: string;
      resourceType: string;
      createdAt: string;
    }>;
    users: Array<{
      id: string;
      fullName: string;
      email: string;
      role: string;
      cvCount: number;
      analysisCount: number;
      kvkkConsentAccepted: boolean;
      createdAt: string;
    }>;
  };
  services: {
    supabaseConfigured: boolean;
    fastApiOnline: boolean;
    geminiConfigured: boolean;
    openaiConfigured: boolean;
    adzunaConfigured: boolean;
    publicJobApis: string[];
  };
}

export default function AdminPage() {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/overview", { cache: "no-store" })
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "Erişim reddedildi.");
        setData(j);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  return (
    <AppShell>
      <SectionHeader
        title="Yönetici Paneli & Sistem Sağlığı"
        subtitle="Platform metrikleri, mikroservis bağlantı durumları, KVKK uyumluluğu ve denetim kayıtları."
      />

      {error ? (
        <Card className="border-rose-200 bg-rose-50 p-6 text-sm font-medium text-rose-700">{error}</Card>
      ) : !data ? (
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />
      ) : (
        <div className="space-y-6">
          {/* Metrics */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat icon={Users} label="Toplam Kullanıcı" value={data.metrics.totalUsers} />
            <Stat icon={Database} label="Yüklenen CV" value={data.metrics.totalCvs} />
            <Stat icon={Activity} label="Tamamlanan Analiz" value={data.metrics.totalAnalyses} />
            <Stat
              icon={ShieldCheck}
              label="KVKK Onaylı Kullanıcı"
              value={`${data.metrics.kvkkConsentedUsers}/${data.metrics.totalUsers}`}
            />
          </div>

          {/* Service Health */}
          <Card className="p-6">
            <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-[#0B1F3A]">
              <Server className="h-5 w-5 text-[#1E6FFF]" /> Servis ve API Entegrasyon Durumu
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <ServiceRow label="Python FastAPI (OCR & ReportLab)" ok={data.services.fastApiOnline} fallback="Yerel Node.js Yedeği Aktif" />
              <ServiceRow label="Supabase PostgreSQL & Storage" ok={data.services.supabaseConfigured} fallback="Yerel Kalıcı Depo Aktif" />
              <ServiceRow label="Google Gemini LLM API" ok={data.services.geminiConfigured} fallback="Anahtar Girilmedi" />
              <ServiceRow label="OpenAI LLM API" ok={data.services.openaiConfigured} fallback="Anahtar Girilmedi" />
              <ServiceRow label="Adzuna Resmî İş İlanı API" ok={data.services.adzunaConfigured} fallback="Opsiyonel" />
              <ServiceRow label="Remotive & Arbeitnow Açık API" ok={true} fallback="Aktif" />
            </div>
          </Card>

          {/* Users & Audit Logs */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-6">
              <h3 className="mb-3 text-sm font-bold text-[#0B1F3A]">Kayıtlı Kullanıcılar</h3>
              <div className="space-y-2 text-xs">
                {data.metrics.users.map((u) => (
                  <div key={u.id} className="flex items-center justify-between rounded-xl bg-[#F5F7FA] p-3">
                    <div>
                      <div className="font-bold text-[#0B1F3A]">{u.fullName}</div>
                      <div className="text-[11px] text-slate-500">{u.email}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="default">{u.cvCount} CV</Badge>
                      <Badge variant={u.role === "admin" ? "navy" : "primary"}>{u.role}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="mb-3 text-sm font-bold text-[#0B1F3A]">Son Denetim Kayıtları (Audit Logs)</h3>
              <div className="max-h-80 space-y-2 overflow-y-auto text-xs">
                {data.metrics.recentAuditLogs.map((log) => (
                  <div key={log.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-2.5">
                    <div>
                      <span className="font-bold text-[#0B1F3A]">{log.action}</span>
                      <span className="ml-2 text-slate-500">({log.resourceType})</span>
                    </div>
                    <span className="text-[10px] text-slate-400">{formatDateTimeTR(log.createdAt)}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}
    </AppShell>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs text-slate-500">{label}</div>
          <div className="mt-1 text-2xl font-extrabold text-[#0B1F3A]">{value}</div>
        </div>
        <div className="rounded-xl bg-[#EBF2FF] p-2.5 text-[#1E6FFF]">
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </Card>
  );
}

function ServiceRow({ label, ok, fallback }: { label: string; ok: boolean; fallback: string }) {
  return (
    <div className="flex items-center justify-between rounded-xl bg-[#F5F7FA] p-3 text-xs">
      <span className="font-semibold text-[#0B1F3A]">{label}</span>
      <Badge variant={ok ? "success" : "warning"}>{ok ? "Bağlı" : fallback}</Badge>
    </div>
  );
}
