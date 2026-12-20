"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Save, ShieldCheck, Trash2, User } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge, Button, Card, SectionHeader } from "@/components/ui/primitives";
import type { PublicUser } from "@/types/cv";
import { formatDateTimeTR } from "@/lib/utils";

export default function SettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [fullName, setFullName] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [retentionDays, setRetentionDays] = useState(365);
  const [kvkkAccepted, setKvkkAccepted] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user) {
          setUser(d.user);
          setFullName(d.user.fullName);
          setTargetRole(d.user.targetRole || "");
          setRetentionDays(d.user.dataRetentionDays || 365);
          setKvkkAccepted(d.user.kvkkConsentAccepted);
        }
      });
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName,
        targetRole,
        dataRetentionDays: Number(retentionDays),
        kvkkConsentAccepted: kvkkAccepted,
      }),
    });
    if (res.ok) {
      const d = await res.json();
      setUser(d.user);
      setNotice("Profil ve KVKK tercihleriniz başarıyla güncellendi.");
    }
    setSaving(false);
  }

  async function handleDeleteAccount() {
    if (
      !confirm(
        "UYARI: Hesabınız, yüklediğiniz tüm PDF CV dosyaları, analizler ve raporlar KVKK kapsamında geri döndürülemez şekilde silinecektir. Onaylıyor musunuz?"
      )
    ) {
      return;
    }
    const res = await fetch("/api/auth/me", { method: "DELETE" });
    if (res.ok) {
      router.push("/");
      router.refresh();
    }
  }

  return (
    <AppShell>
      <SectionHeader
        title="Profil, Güvenlik ve KVKK Ayarları"
        subtitle="Kişisel bilgilerinizi, kariyer hedefinizi ve veri saklama/silme haklarınızı yönetin."
      />

      {notice && (
        <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {notice}
        </div>
      )}

      {user && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-6">
            <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-[#0B1F3A]">
              <User className="h-5 w-5 text-[#1E6FFF]" /> Hesap ve Kariyer Profili
            </h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Ad Soyad</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-[#1E6FFF]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">E-posta</label>
                <input
                  type="email"
                  disabled
                  value={user.email}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Hedef Pozisyon</label>
                <input
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="Örn: Kıdemli Veri Analisti"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-[#1E6FFF]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Veri Saklama Süresi (Gün)
                </label>
                <select
                  value={retentionDays}
                  onChange={(e) => setRetentionDays(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
                >
                  <option value={90}>90 Gün</option>
                  <option value={180}>180 Gün</option>
                  <option value={365}>365 Gün (Varsayılan)</option>
                  <option value={730}>730 Gün</option>
                </select>
              </div>
              <Button type="submit" disabled={saving}>
                <Save className="h-4 w-4" /> {saving ? "Kaydediliyor..." : "Değişiklikleri Kaydet"}
              </Button>
            </form>
          </Card>

          <div className="space-y-6">
            <Card className="p-6">
              <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-[#0B1F3A]">
                <ShieldCheck className="h-5 w-5 text-emerald-600" /> KVKK Veri Koruma Durumu
              </h2>
              <div className="space-y-2 text-xs text-slate-600">
                <div className="flex items-center justify-between rounded-xl bg-[#F5F7FA] p-3">
                  <span>KVKK Aydınlatma ve Açık Rıza</span>
                  <Badge variant={kvkkAccepted ? "success" : "warning"}>
                    {kvkkAccepted ? "Onaylı" : "Onay Bekliyor"}
                  </Badge>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-[#F5F7FA] p-3">
                  <span>Onay Tarihi</span>
                  <span className="font-semibold text-[#0B1F3A]">{formatDateTimeTR(user.kvkkConsentAt)}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-[#F5F7FA] p-3">
                  <span>Kullanıcı Veri İzolasyonu</span>
                  <Badge variant="primary">Aktif (RLS / Oturum)</Badge>
                </div>
              </div>
            </Card>

            <Card className="border-rose-200 p-6">
              <h3 className="text-sm font-bold text-rose-700">Tehlikeli Bölge – KVKK Unutulma Hakkı</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Hesabınızı sildiğinizde tüm PDF CV dosyalarınız, analiz kayıtlarınız ve raporlarınız
                disk ve veritabanından kalıcı olarak temizlenir.
              </p>
              <Button variant="danger" size="sm" className="mt-4" onClick={handleDeleteAccount}>
                <Trash2 className="h-4 w-4" /> Hesabımı ve Tüm CV Verilerimi Kalıcı Sil
              </Button>
            </Card>
          </div>
        </div>
      )}
    </AppShell>
  );
}
