"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Mail, ShieldCheck, Sparkles, User } from "lucide-react";
import { Button, Card } from "@/components/ui/primitives";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [kvkkConsent, setKvkkConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!kvkkConsent) {
      setError("Kayıt olabilmek için KVKK Aydınlatma Metni ve açık rıza onayını işaretlemelisiniz.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          password,
          kvkkConsentAccepted: kvkkConsent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Kayıt işlemi başarısız.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Sunucuya bağlanılamadı.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F5F7FA] p-4">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-6 flex items-center justify-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B1F3A] text-[#FFC93C]">
            <Sparkles className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold text-[#0B1F3A]">
            CV <span className="text-[#1E6FFF]">INTELLIGENCE</span>
          </span>
        </Link>

        <Card className="p-7">
          <h1 className="text-xl font-bold text-[#0B1F3A]">Yeni Hesap Oluştur</h1>
          <p className="mt-1 text-sm text-slate-600">
            Kişisel verileriniz kullanıcı bazlı izolasyon ile korunur.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Ad Soyad</label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ayşe Yılmaz"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#1E6FFF] focus:ring-2 focus:ring-[#1E6FFF]/20"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">E-posta Adresi</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ayse@ornek.com"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#1E6FFF] focus:ring-2 focus:ring-[#1E6FFF]/20"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Şifre (en az 8 karakter)</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Güçlü bir şifre belirleyin"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#1E6FFF] focus:ring-2 focus:ring-[#1E6FFF]/20"
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-3.5">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#0B1F3A]">
                <ShieldCheck className="h-4 w-4 text-[#1E6FFF]" />
                6698 Sayılı KVKK Aydınlatma ve Açık Rıza
              </div>
              <p className="text-[11px] leading-relaxed text-slate-600">
                Yükleyeceğiniz CV verileri yalnızca kariyer analizi ve PDF rapor üretimi amacıyla
                işlenir, üçüncü taraflarla izinsiz paylaşılmaz ve dilediğiniz an Ayarlar sayfasından
                kalıcı olarak silinebilir.
              </p>
              <label className="mt-2.5 flex cursor-pointer items-start gap-2 text-xs font-medium text-[#0B1F3A]">
                <input
                  type="checkbox"
                  checked={kvkkConsent}
                  onChange={(e) => setKvkkConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1E6FFF]"
                />
                <span>KVKK Aydınlatma Metni&apos;ni okudum, kişisel verilerimin işlenmesine açık rıza veriyorum.</span>
              </label>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <Button type="submit" disabled={loading} className="w-full" size="lg">
              {loading ? "Hesap oluşturuluyor..." : "Hesap Oluştur ve Başla"}
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-600">
            Zaten hesabınız var mı?{" "}
            <Link href="/auth/login" className="font-semibold text-[#1E6FFF] hover:underline">
              Giriş yapın
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
