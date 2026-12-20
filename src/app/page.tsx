import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  CheckCircle2,
  Compass,
  FileText,
  Lock,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from "lucide-react";

const FEATURES = [
  {
    icon: UploadCloud,
    title: "Akıllı PDF & OCR CV Ayrıştırma",
    desc: "Sürükle-bırak PDF yükleme, taranmış belgeler için OCR desteği ve 13 temel kategoride düzenlenebilir veri doğrulama.",
  },
  {
    icon: BarChart3,
    title: "Kanıta Dayalı AI CV Analizi",
    desc: "Mesleki yeterlilik, ATS uyumluluğu, ölçülebilir başarı analizi, güçlü/zayıf yönler ve otomasyon risk değerlendirmesi.",
  },
  {
    icon: Briefcase,
    title: "Canlı İş Piyasası Araştırması",
    desc: "Resmî açık iş ilanı API'leri ve izinli arama kaynaklarından güncel ilanlar, talep edilen beceriler ve şeffaf kaynak raporu.",
  },
  {
    icon: Compass,
    title: "3 Vadeli Kariyer Yol Haritası",
    desc: "0-3 ay, 3-6 ay ve 6-12 ay planları: neden gerekli, beklenen fayda, öncelik, tahmini süre ve öğrenme kaynaklarıyla.",
  },
  {
    icon: FileText,
    title: "16 Bölümlü Kurumsal A4 PDF Rapor",
    desc: "Türkçe karakter destekli, kapak sayfalı, grafikli, tablolu, sayfa numaralı ve doğrudan yazdırılabilir profesyonel PDF.",
  },
  {
    icon: ShieldCheck,
    title: "KVKK & Kullanıcı Veri İzolasyonu",
    desc: "Row Level Security (RLS), açık rıza yönetimi, şifreli oturumlar ve tek tıkla CV veya tüm hesap verilerini silme hakkı.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#0B1F3A]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B1F3A] text-[#FFC93C]">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-base font-bold tracking-tight text-[#0B1F3A]">
              CV <span className="text-[#1E6FFF]">INTELLIGENCE</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/auth/login"
              className="rounded-xl px-4 py-2 text-sm font-medium text-[#0B1F3A] hover:bg-slate-100"
            >
              Giriş Yap
            </Link>
            <Link
              href="/auth/register"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E6FFF] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#155CE0]"
            >
              Ücretsiz Başla <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-[#0B1F3A] py-20 text-white sm:py-28">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(30,111,255,0.28),transparent_55%)]" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-semibold text-[#FFC93C]">
              <Sparkles className="h-3.5 w-3.5" />
              AI Destekli Kariyer Analizi & Canlı İş Piyasası İstihbaratı
            </div>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              CV&apos;nizi Veriye Dayalı <span className="text-[#FFC93C]">Kariyer Stratejisine</span> Dönüştürün.
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-slate-300">
              PDF CV&apos;nizi yükleyin; yapay zekâ destekli analiz motorumuz yetkinliklerinizi
              çıkarsın, güncel iş piyasası ilanlarıyla karşılaştırsın, beceri açıklarınızı tespit
              etsin ve 16 bölümlü kurumsal A4 PDF kariyer raporunuzu oluştursun.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                href="/auth/register"
                className="inline-flex items-center gap-2 rounded-xl bg-[#1E6FFF] px-6 py-3.5 text-sm font-semibold text-white shadow-lg hover:bg-[#155CE0]"
              >
                CV&apos;mi Şimdi Analiz Et <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white hover:bg-white/10"
              >
                Yönetim Paneline Git
              </Link>
            </div>
            <div className="mt-10 flex flex-wrap gap-6 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#FFC93C]" /> Gerçek PDF & OCR Metin Çıkarma
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#FFC93C]" /> Resmî Açık İş İlanı API&apos;leri
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-[#FFC93C]" /> KVKK & RLS Uyumlu Mimari
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mb-12 max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight text-[#0B1F3A]">
            Uçtan Uca Profesyonel Kariyer Zekâsı
          </h2>
          <p className="mt-2 text-slate-600">
            Statik bir demo değil; gerçek dosya işleme, canlı piyasa taraması, 6 interaktif grafik
            ve indirilebilir kurumsal A4 PDF raporu sunan tam kapsamlı SaaS platformu.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft transition hover:-translate-y-0.5 hover:shadow-card"
              >
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#EBF2FF] text-[#1E6FFF]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-[#0B1F3A]">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <div>© {new Date().getFullYear()} CV Intelligence Platform. Tüm hakları saklıdır.</div>
          <div className="flex items-center gap-4">
            <span>KVKK Uyumlu Veri İşleme</span>
            <span>•</span>
            <span>A4 Türkçe Kurumsal PDF Raporlama</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
