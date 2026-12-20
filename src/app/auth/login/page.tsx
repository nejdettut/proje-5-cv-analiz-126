"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Mail, Sparkles } from "lucide-react";
import { Button, Card } from "@/components/ui/primitives";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Giriş başarısız.");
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
          <h1 className="text-xl font-bold text-[#0B1F3A]">Hesabınıza Giriş Yapın</h1>
          <p className="mt-1 text-sm text-slate-600">
            CV analizlerinize, piyasa raporlarınıza ve PDF arşivinize güvenle erişin.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">E-posta Adresi</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ornek@sirket.com"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#1E6FFF] focus:ring-2 focus:ring-[#1E6FFF]/20"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Şifre</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#1E6FFF] focus:ring-2 focus:ring-[#1E6FFF]/20"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <Button type="submit" disabled={loading} className="w-full" size="lg">
              {loading ? "Giriş yapılıyor..." : "Giriş Yap"}
            </Button>
          </form>

          <div className="mt-5 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
            <span className="font-semibold text-[#0B1F3A]">Yerel Yönetici Test Hesabı:</span>{" "}
            <code>admin@cvintelligence.local</code> / <code>Admin123!</code>
          </div>

          <p className="mt-5 text-center text-xs text-slate-600">
            Henüz hesabınız yok mu?{" "}
            <Link href="/auth/register" className="font-semibold text-[#1E6FFF] hover:underline">
              Yeni hesap oluşturun
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
