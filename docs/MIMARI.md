# CV Intelligence – Teknik Mimari Dokümanı

## 1. Yüksek Seviye Mimari

CV Intelligence, **hibrit ve modüler** bir SaaS mimarisiyle tasarlanmıştır:

```
[Tarayıcı / Next.js App Router UI (12 Sayfa + Recharts)]
        │
        ▼ (HTTP-only HMAC Oturum Çerezi + Zod Doğrulama)
[Next.js API Routes (/api/auth, /api/cv, /api/analyze, /api/reports, /api/admin)]
        ├──► [Python FastAPI Mikroservisi :8001] (pypdf, pdfplumber, OCR, ReportLab A4 PDF)
        │        └─ (Kapalıysa Next.js yerleşik unpdf + pdf-lib/fontkit yedeği devreye girer)
        ├──► [Canlı İş Piyasası Motoru] (Remotive API, Arbeitnow API, opsiyonel Adzuna/SerpAPI)
        ├──► [AI CV Analiz Motoru] (Gemini / OpenAI JSON + Deterministik Kanıta Dayalı NLP)
        └──► [Hibrit Veri Katmanı] (Supabase PostgreSQL+RLS+Storage veya Yerel İzole Depo)
```

## 2. Klasör Yapısı

- `src/app/` — 12 tam işlevsel SaaS sayfası ve API route'ları
- `src/components/layout/AppShell.tsx` — Duyarlı (responsive) SaaS yan menü ve oturum koruması
- `src/components/charts/DashboardCharts.tsx` — 6 Recharts veri görselleştirmesi
- `src/lib/auth/session.ts` — HMAC-SHA256 imzalı HTTP-only oturum yönetimi ve `bcryptjs` şifreleme
- `src/lib/db/store.ts` & `supabase.ts` — Kullanıcı bazlı izole veri katmanı ve denetim kayıtları
- `src/lib/engines/` — `pdfExtractor.ts`, `marketResearch.ts`, `cvAnalyzer.ts`, `pdfReport.ts`
- `services/ai-engine/` — FastAPI + Pydantic v2 + pypdf/pdfplumber/OCR + ReportLab Türkçe A4 PDF servisi
- `supabase/schema.sql` — PostgreSQL tabloları, indeksler, RLS politikaları ve özel `cv-files` bucket tanımı

## 3. Güvenlik ve KVKK Tasarımı

- **Kimlik Doğrulama & İzolasyon**: Tüm `/api/cv/*`, `/api/analyze`, `/api/analyses/*` ve `/api/reports/*` uç noktaları oturum doğrulaması yapar ve yalnızca `user.id` eşleşen kayıtları döndürür.
- **Dosya Güvenliği**: PDF yüklemelerinde hem `.pdf` uzantısı, hem 10 MB üst sınırı, hem de `%PDF` magic bytes imzası doğrulanır.
- **API Anahtarı Güvenliği**: LLM ve iş ilanı anahtarları yalnızca sunucu tarafında (`process.env`) okunur; istemci paketine sızmaz.
- **KVKK Hakları**: Kayıt ve CV yükleme aşamalarında açık rıza alınır; `/settings` üzerinden tek CV veya tüm kullanıcı hesabı + fiziksel PDF dosyaları kalıcı olarak silinebilir.
- **Veri Şeffaflığı**: Canlı iş ilanı API'lerinden yeterli veri alınamadığında sahte ilan üretilmez; kullanıcıya açık veri uyarısı gösterilir.
