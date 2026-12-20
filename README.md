# CV INTELLIGENCE – AI Destekli Kariyer Analiz Platformu

CV Intelligence; PDF formatındaki özgeçmişleri (CV) okuyan, 13 temel kategoride yapılandırılmış veri çıkaran, canlı iş piyasasını resmî açık API'ler üzerinden araştıran, CV ile piyasa taleplerini karşılaştıran, 3 vadeli kariyer gelişim yol haritası oluşturan ve **16 bölümlü kurumsal A4 Türkçe PDF raporu** üreten tam kapsamlı bir SaaS platformudur.

## Temel Özellikler

- **CV Yükleme ve Veri Doğrulama (`/upload`)**: Sürükle-bırak PDF yükleme, `%PDF` imza ve 10 MB boyut kontrolü, canlı PDF önizleme, taranmış PDF'ler için OCR desteği, çoklu CV versiyon geçmişi ve çıkarılan 13 alanın kullanıcı tarafından onaylanıp düzenlenmesi.
- **Kanıta Dayalı AI CV Analiz Motoru (`/analysis`)**: A'dan F'ye 6 ana kategoride (Profesyonel Yeterlilik, CV & ATS Kalitesi, Kariyer Potansiyeli, Güçlü Yönler, Geliştirilmesi Gereken Yönler, Risk Analizi) CV kanıtlarıyla destekli puanlama. Gemini / OpenAI API anahtarı tanımlandığında otomatik LLM zenginleştirme, anahtar olmadan deterministik kanıta dayalı NLP motoru.
- **Canlı İş Piyasası Araştırması (`/market`)**: Resmî açık API'ler (**Remotive**, **Arbeitnow**) ve opsiyonel izinli API'ler (**Adzuna**, **SerpAPI**) üzerinden gerçek zamanlı ilan taraması. Yetkisiz scraping yapılmaz ve veri yoksa sahte ilan üretilmez.
- **Beceri Karşılaştırması (`/skills`)**: Mevcut beceriler, piyasada talep edilenler, eksik beceriler, avantaj sağlayanlar ve öncelikli öğrenme konuları.
- **Kariyer Gelişim Yol Haritası (`/roadmap`)**: 0-3 ay, 3-6 ay ve 6-12 ay planları (neden gerekli, beklenen fayda, öncelik, tahmini süre ve öğrenme kaynakları).
- **Profesyonel Dashboard (`/dashboard`)**: 8 KPI kartı ve 6 interaktif Recharts grafiği.
- **16 Bölümlü A4 Türkçe PDF Rapor Merkezi (`/reports`)**: İndirme, canlı PDF önizleme ve doğrudan A4 yazdırma desteği.
- **Analiz Geçmişi ve Karşılaştırma (`/history`)**: Birden fazla CV analizini yan yana skor farklarıyla karşılaştırma.
- **Güvenlik & KVKK (`/settings`, `/admin`)**: HTTP-only HMAC imzalı oturumlar, Supabase PostgreSQL RLS şeması (`supabase/schema.sql`), açık rıza onayı, denetim kayıtları (audit logs), CV silme ve hesap silme hakkı.

## Hızlı Başlangıç

```bash
# 1. Bağımlılıkları kurun
npm install

# 2. Ortam dosyasını oluşturun (opsiyonel; anahtar girmeden de yerel hibrit modda çalışır)
copy .env.example .env.local

# 3. Next.js uygulamasını başlatın
npm run dev
```

Uygulama `http://localhost:3000` adresinde açılır.

### Opsiyonel: Python FastAPI OCR & ReportLab Mikroservisini Başlatma

```bash
cd services/ai-engine
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8001 --reload
```

## Vercel'de Yayına Alma (Deploy)

1. Vercel panelinden **Add New Project** → `nejdettut/proje-5-cv-analiz-126` deposunu seçin.
2. Framework otomatik olarak **Next.js** algılanır (`vercel.json` ile Frankfurt `fra1` bölgesi ve API zaman aşımları hazır gelir).
3. **Environment Variables** bölümünde en azından güçlü bir oturum anahtarı ekleyin:
   - `APP_SESSION_SECRET` (en az 32 karakter rastgele anahtar)
   - Opsiyonel LLM: `GEMINI_API_KEY` veya `OPENAI_API_KEY`
   - Opsiyonel Kalıcı Veritabanı: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   - Opsiyonel İş İlanı API: `ADZUNA_APP_ID`, `ADZUNA_APP_KEY`, `SERPAPI_KEY`
4. **Deploy** butonuna tıklayın. (Supabase girilmeden de Vercel `/tmp` üzerinde anında test edilebilir; kalıcı çoklu oturum depolama için `supabase/schema.sql` ile Supabase bağlamanız önerilir.)

## Dokümantasyon

- Kurulum Rehberi: [docs/KURULUM.md](docs/KURULUM.md)
- Teknik Mimari: [docs/MIMARI.md](docs/MIMARI.md)
- Veritabanı Şeması (Supabase RLS): [supabase/schema.sql](supabase/schema.sql)
- Proje Durum Takibi: [DURUM.md](DURUM.md)
