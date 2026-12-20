import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CV Intelligence – AI Destekli Kariyer Analiz Platformu",
  description:
    "PDF CV analizi, güncel iş piyasası araştırması, beceri açığı karşılaştırması ve 16 bölümlü profesyonel Türkçe A4 kariyer raporu.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
