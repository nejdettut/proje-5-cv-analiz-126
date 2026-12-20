# CV Intelligence – Kurulum ve Yapılandırma Kılavuzu

## 1. Sistem Gereksinimleri

- **Node.js**: v20+ (v24 ile doğrulandı)
- **Python**: 3.11+ (opsiyonel FastAPI mikroservisi için)
- **Supabase Hesabı** (opsiyonel; üretimde PostgreSQL + RLS + Storage için)
- **LLM API Anahtarı** (opsiyonel; Google Gemini veya OpenAI)

## 2. Frontend & Next.js Kurulumu

```powershell
cd "C:\Users\Nejdet TUT\Desktop\python 126\Proje 5 -  cv_project"
npm install
copy .env.example .env.local
npm run dev
```

Tarayıcıda `http://localhost:3000` adresini açın.
İlk kurulumda yerel test için varsayılan yönetici hesabı otomatik oluşturulur:
- **E-posta:** `admin@cvintelligence.local`
- **Şifre:** `Admin123!`

Normal kullanıcı olarak `/auth/register` sayfasından KVKK onayı ile yeni hesap açabilirsiniz.

## 3. Python FastAPI Analiz & OCR Mikroservisi Kurulumu

```powershell
cd "C:\Users\Nejdet TUT\Desktop\python 126\Proje 5 -  cv_project\services\ai-engine"
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8001 --reload
```

> **Not:** Taranmış (görüntü tabanlı) PDF'ler için OCR desteğini etkinleştirmek isterseniz sisteminize Tesseract OCR kurup `requirements.txt` içindeki `pytesseract`, `pymupdf`, `pillow` satırlarını açabilirsiniz.

## 4. Supabase PostgreSQL & RLS Kurulumu (Üretim Modu)

1. Supabase panelinde yeni bir proje oluşturun.
2. **SQL Editor** bölümünde `supabase/schema.sql` dosyasının tamamını çalıştırın.
3. `.env.local` dosyasına `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` ve `SUPABASE_SERVICE_ROLE_KEY` değerlerini ekleyin.

## 5. Testleri Çalıştırma

```powershell
# Next.js TypeScript kontrolü ve birim testler
npm run typecheck
npm test

# Üretim derlemesi
npm run build

# Python FastAPI testleri
cd services\ai-engine
pytest
```
