"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Briefcase,
  Compass,
  FileSpreadsheet,
  FileText,
  GitCompare,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
import type { PublicUser } from "@/types/cv";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/upload", label: "CV Yükleme", icon: UploadCloud },
  { href: "/analysis", label: "CV Analiz Sonuçları", icon: BarChart3 },
  { href: "/market", label: "Piyasa Araştırması", icon: Briefcase },
  { href: "/skills", label: "Beceri Karşılaştırması", icon: GitCompare },
  { href: "/roadmap", label: "Kariyer Önerileri", icon: Compass },
  { href: "/reports", label: "PDF Rapor Merkezi", icon: FileText },
  { href: "/history", label: "Analiz Geçmişi", icon: History },
  { href: "/settings", label: "Profil ve Ayarlar", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data?.user) {
          router.replace(`/auth/login?next=${encodeURIComponent(pathname)}`);
        } else {
          setUser(data.user);
        }
      })
      .finally(() => setLoading(false));
  }, [pathname, router]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/auth/login");
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F7FA]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#1E6FFF] border-t-transparent" />
          <p className="text-sm font-medium text-slate-600">CV Intelligence yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const items =
    user.role === "admin"
      ? [...NAV_ITEMS, { href: "/admin", label: "Yönetici Paneli", icon: ShieldCheck }]
      : NAV_ITEMS;

  return (
    <div className="flex min-h-screen bg-[#F5F7FA]">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 flex-col bg-[#0B1F3A] text-white lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-white/10 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1E6FFF] text-white shadow">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-wide">CV INTELLIGENCE</div>
            <div className="text-[11px] text-slate-300">AI Kariyer Analizi</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {items.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-[#1E6FFF] text-white shadow-sm"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="mb-3 rounded-xl bg-white/5 p-3">
            <div className="truncate text-xs font-semibold text-white">{user.fullName}</div>
            <div className="truncate text-[11px] text-slate-300">{user.email}</div>
            <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#FFC93C]/20 px-2 py-0.5 text-[10px] font-semibold text-[#FFC93C]">
              <FileSpreadsheet className="h-3 w-3" />
              {user.role === "admin" ? "Yönetici" : "KVKK Korumalı Hesap"}
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10"
          >
            <LogOut className="h-3.5 w-3.5" />
            Güvenli Çıkış
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 flex w-64 flex-col bg-[#0B1F3A] text-white">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
              <span className="text-sm font-bold">CV INTELLIGENCE</span>
              <button onClick={() => setMobileOpen(false)} className="rounded-lg p-1 hover:bg-white/10">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
              {items.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium",
                      active ? "bg-[#1E6FFF] text-white" : "text-slate-300 hover:bg-white/10"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-white/10 p-4">
              <button
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 py-2 text-xs text-slate-200"
              >
                <LogOut className="h-3.5 w-3.5" /> Çıkış Yap
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-[#0B1F3A] lg:hidden"
              aria-label="Menüyü aç"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold text-[#0B1F3A]">
              Hoş geldiniz, <span className="text-[#1E6FFF]">{user.fullName}</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/upload"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E6FFF] px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#155CE0]"
            >
              <UploadCloud className="h-3.5 w-3.5" />
              Yeni CV Analizi
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
