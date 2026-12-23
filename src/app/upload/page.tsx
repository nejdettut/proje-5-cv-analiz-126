"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  FileText,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge, Button, Card, SectionHeader } from "@/components/ui/primitives";
import type { CVDocument, ExtractedCVData } from "@/types/cv";
import { formatBytes, formatDateTimeTR } from "@/lib/utils";
import {
  mergeCvs,
  removeCachedCv,
  upsertCachedAnalysis,
  upsertCachedCv,
} from "@/lib/client/localCache";

export default function UploadPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cvs, setCvs] = useState<CVDocument[]>([]);
  const [selectedCv, setSelectedCv] = useState<CVDocument | null>(null);
  const [editData, setEditData] = useState<ExtractedCVData | null>(null);

  const [dragActive, setDragActive] = useState(false);
  const [kvkkAiConsent, setKvkkAiConsent] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [targetRole, setTargetRole] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const [localPdfUrls, setLocalPdfUrls] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);

  async function loadCvs() {
    const res = await fetch("/api/cv", { cache: "no-store" });
    const serverCvs: CVDocument[] = res.ok ? (await res.json()).cvs || [] : [];
    const merged = mergeCvs(serverCvs);
    setCvs(merged);
    if (!selectedCv && merged.length > 0) {
      setSelectedCv(merged[0]);
      setEditData(merged[0].extractedData);
    }
  }

  useEffect(() => {
    loadCvs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleFileUpload(file: File) {
    setMessage(null);
    if (!kvkkAiConsent) {
      setMessage({
        type: "error",
        text: "PDF yüklemeden önce KVKK açık rıza ve yapay zekâ işleme onay kutusunu işaretlemelisiniz.",
      });
      return;
    }
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setMessage({ type: "error", text: "Yalnızca PDF (.pdf) formatındaki dosyalar yüklenebilir." });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setMessage({ type: "error", text: "Dosya boyutu 10 MB sınırını aşmamalıdır." });
      return;
    }

    setUploading(true);
    setUploadProgress(20);
    const timer = setInterval(() => {
      setUploadProgress((p) => (p < 85 ? p + 12 : p));
    }, 220);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("kvkkAiConsent", "true");
      const res = await fetch("/api/cv/upload", { method: "POST", body: formData });
      const data = await res.json();
      clearInterval(timer);
      setUploadProgress(100);

      if (!res.ok) {
        setMessage({ type: "error", text: data.error || "PDF yüklenemedi." });
        return;
      }

      const blobUrl = URL.createObjectURL(file);
      setLocalPdfUrls((prev) => ({ ...prev, [data.cv.id]: blobUrl }));
      upsertCachedCv(data.cv);
      setSelectedCv(data.cv);
      setEditData(data.cv.extractedData);
      setTargetRole(data.cv.extractedData.profession || "");
      setMessage({
        type: "success",
        text: `"${data.cv.fileName}" (v${data.cv.versionNumber}) başarıyla okundu. Çıkarılan 13 alanı kontrol edip analizi başlatabilirsiniz.`,
      });
      await loadCvs();
    } catch {
      clearInterval(timer);
      setMessage({ type: "error", text: "Dosya yükleme sırasında bağlantı hatası oluştu." });
    } finally {
      setUploading(false);
      setTimeout(() => setUploadProgress(0), 1200);
    }
  }

  async function handleSaveEdits() {
    if (!selectedCv || !editData) return;
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/cv/${selectedCv.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ extractedData: editData }),
      });
      const updatedCv: CVDocument = res.ok
        ? (await res.json()).cv
        : { ...selectedCv, extractedData: editData, isVerifiedByUser: true, updatedAt: new Date().toISOString() };
      upsertCachedCv(updatedCv);
      setSelectedCv(updatedCv);
      setMessage({ type: "success", text: "Çıkarılan CV bilgileri onaylandı ve kaydedildi." });
      await loadCvs();
    } finally {
      setSaving(false);
    }
  }

  async function handleRunAnalysis() {
    if (!selectedCv) return;
    setAnalyzing(true);
    setMessage(null);
    try {
      const activeData = editData || selectedCv.extractedData;
      const updatedCv: CVDocument = {
        ...selectedCv,
        extractedData: activeData,
        isVerifiedByUser: true,
      };
      upsertCachedCv(updatedCv);

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cvId: selectedCv.id,
          targetRole: targetRole.trim() || activeData?.profession || undefined,
          cvPayload: {
            fileName: selectedCv.fileName,
            rawText: selectedCv.rawText,
            extractedData: activeData,
            kvkkAiConsent: true,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "error", text: data.error || "Analiz başlatılamadı." });
        return;
      }
      if (data.analysis) {
        upsertCachedAnalysis(data.analysis);
      }
      router.push("/analysis");
    } catch {
      setMessage({ type: "error", text: "Analiz sırasında hata oluştu." });
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleDeleteCv(cvId: string) {
    if (!confirm("Bu CV versiyonunu ve ilişkili analizleri kalıcı olarak silmek istiyor musunuz?")) return;
    await fetch(`/api/cv/${cvId}`, { method: "DELETE" }).catch(() => null);
    removeCachedCv(cvId);
    if (selectedCv?.id === cvId) {
      setSelectedCv(null);
      setEditData(null);
    }
    await loadCvs();
  }

  const csvToList = (s: string) =>
    s
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);

  return (
    <AppShell>
      <SectionHeader
        title="CV Yükleme ve Veri Doğrulama"
        subtitle="PDF CV'nizi yükleyin, OCR/metin çıkarımını inceleyin, 13 alanı doğrulayın ve canlı piyasa analizini başlatın."
      />

      {message && (
        <div
          className={`mb-5 rounded-xl border px-4 py-3 text-sm font-medium ${
            message.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Upload Zone + Version History */}
        <div className="space-y-6 lg:col-span-5">
          <Card className="p-6">
            <div className="mb-4 rounded-xl border border-[#1E6FFF]/20 bg-[#EBF2FF]/60 p-3.5">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#0B1F3A]">
                <ShieldCheck className="h-4 w-4 text-[#1E6FFF]" />
                KVKK Açık Rıza ve Yapay Zekâ Bilgilendirmesi
              </div>
              <p className="text-[11px] leading-relaxed text-slate-600">
                CV dosyanız yalnızca metin çıkarımı, kariyer analizi ve PDF rapor üretimi için
                işlenir. Harici LLM anahtarı tanımlıysa ilgili servisle yalnızca onayınızla paylaşılır.
              </p>
              <label className="mt-2.5 flex cursor-pointer items-start gap-2 text-xs font-semibold text-[#0B1F3A]">
                <input
                  type="checkbox"
                  checked={kvkkAiConsent}
                  onChange={(e) => setKvkkAiConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1E6FFF]"
                />
                <span>CV verilerimin kariyer analizi kapsamında işlenmesine açık rıza veriyorum.</span>
              </label>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                const f = e.dataTransfer.files?.[0];
                if (f) handleFileUpload(f);
              }}
              className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition ${
                dragActive ? "border-[#1E6FFF] bg-[#EBF2FF]" : "border-slate-300 bg-[#F5F7FA]"
              }`}
            >
              <UploadCloud className="mb-3 h-10 w-10 text-[#1E6FFF]" />
              <p className="text-sm font-bold text-[#0B1F3A]">PDF CV Dosyanızı Sürükleyip Bırakın</p>
              <p className="mt-1 text-xs text-slate-500">Yalnızca .pdf formatı • Maksimum 10 MB • OCR destekli</p>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFileUpload(f);
                  e.target.value = "";
                }}
              />
              <Button
                type="button"
                variant="primary"
                size="sm"
                className="mt-4"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
              >
                {uploading ? "PDF Okunuyor..." : "Bilgisayardan PDF Seç"}
              </Button>
            </div>

            {uploadProgress > 0 && (
              <div className="mt-4">
                <div className="mb-1 flex justify-between text-xs font-medium text-slate-600">
                  <span>PDF yükleniyor ve metin ayrıştırılıyor...</span>
                  <span>%{uploadProgress}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-[#1E6FFF] transition-all"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}
          </Card>

          {/* CV Version History */}
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0B1F3A]">CV Versiyon Geçmişi ({cvs.length})</h3>
              <Badge variant="default">Çoklu Versiyon</Badge>
            </div>
            {cvs.length === 0 ? (
              <p className="text-xs text-slate-500">Henüz yüklenmiş bir CV bulunmuyor.</p>
            ) : (
              <div className="space-y-2.5">
                {cvs.map((cv) => (
                  <div
                    key={cv.id}
                    className={`flex items-center justify-between rounded-xl border p-3 transition ${
                      selectedCv?.id === cv.id
                        ? "border-[#1E6FFF] bg-[#EBF2FF]/50"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCv(cv);
                        setEditData(cv.extractedData);
                        setTargetRole(cv.extractedData.profession || "");
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 shrink-0 text-[#1E6FFF]" />
                        <span className="truncate text-xs font-bold text-[#0B1F3A]">{cv.fileName}</span>
                        <Badge variant="navy">v{cv.versionNumber}</Badge>
                      </div>
                      <div className="mt-1 text-[11px] text-slate-500">
                        {formatBytes(cv.fileSizeBytes)} • {cv.pageCount} sayfa • {formatDateTimeTR(cv.createdAt)}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCv(cv.id)}
                      className="ml-2 rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="CV'yi sil"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right: Extracted 13-Field Editor + PDF Preview + Start Analysis */}
        <div className="space-y-6 lg:col-span-7">
          {!selectedCv || !editData ? (
            <Card className="flex h-full min-h-[360px] flex-col items-center justify-center p-8 text-center">
              <FileText className="mb-3 h-10 w-10 text-slate-300" />
              <h3 className="text-base font-bold text-[#0B1F3A]">CV Önizleme ve 13 Alan Doğrulama</h3>
              <p className="mt-1 max-w-md text-xs text-slate-500">
                Sol taraftan bir PDF CV yüklediğinizde veya mevcut bir versiyonu seçtiğinizde çıkarılan
                tüm bilgiler burada düzenlenebilir olarak açılır.
              </p>
            </Card>
          ) : (
            <Card className="p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-base font-bold text-[#0B1F3A]">
                    Çıkarılan CV Bilgileri (v{selectedCv.versionNumber})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Motor: {selectedCv.extractionEngine} • {selectedCv.pageCount} sayfa •{" "}
                    {selectedCv.usedOcr ? "OCR Kullanıldı" : "Doğrudan Metin"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setShowPreview((v) => !v)}>
                    <Eye className="h-3.5 w-3.5" />
                    {showPreview ? "Önizlemeyi Gizle" : "PDF Önizle"}
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                    <RefreshCw className="h-3.5 w-3.5" /> Dosya Değiştir
                  </Button>
                </div>
              </div>

              {selectedCv.ocrNote && (
                <div className="mb-4 flex items-start gap-2 rounded-xl border border-[#FFC93C]/60 bg-[#FFF7DF] p-3 text-xs text-[#7A5400]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{selectedCv.ocrNote}</span>
                </div>
              )}

              {editData.uncertainFields.length > 0 && (
                <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  <strong>Belirsiz / Doğrulama Gereken Alanlar:</strong>{" "}
                  {editData.uncertainFields.join(" ")}
                </div>
              )}

              {showPreview && (
                <div className="mb-5 overflow-hidden rounded-xl border border-slate-200">
                  <iframe
                    src={localPdfUrls[selectedCv.id] || `/api/cv/${selectedCv.id}/file`}
                    className="h-96 w-full"
                    title="CV PDF Önizleme"
                  />
                </div>
              )}

              {/* 13 Editable Fields */}
              <div className="grid gap-4 sm:grid-cols-2">
                <FieldInput
                  label="1. Ad Soyad"
                  value={editData.fullName}
                  onChange={(v) => setEditData({ ...editData, fullName: v })}
                />
                <FieldInput
                  label="2. Meslek"
                  value={editData.profession}
                  onChange={(v) => {
                    setEditData({ ...editData, profession: v });
                    setTargetRole(v);
                  }}
                />
                <FieldInput
                  label="3. Uzmanlık Alanı"
                  value={editData.specialization}
                  onChange={(v) => setEditData({ ...editData, specialization: v })}
                />
                <FieldInput
                  label="6. Toplam Çalışma Süresi (Yıl)"
                  type="number"
                  value={String(editData.totalExperienceYears)}
                  onChange={(v) => setEditData({ ...editData, totalExperienceYears: Number(v) || 0 })}
                />
                <FieldInput
                  label="7. Teknik Yetkinlikler (virgülle ayırın)"
                  value={editData.technicalSkills.join(", ")}
                  onChange={(v) => setEditData({ ...editData, technicalSkills: csvToList(v) })}
                  full
                />
                <FieldInput
                  label="8. Yazılım ve Araç Bilgileri"
                  value={editData.softwareSkills.join(", ")}
                  onChange={(v) => setEditData({ ...editData, softwareSkills: csvToList(v) })}
                  full
                />
                <FieldInput
                  label="9. Sertifikalar"
                  value={editData.certificates.join(", ")}
                  onChange={(v) => setEditData({ ...editData, certificates: csvToList(v) })}
                  full
                />
                <FieldInput
                  label="10. Yabancı Diller"
                  value={editData.languages.join(", ")}
                  onChange={(v) => setEditData({ ...editData, languages: csvToList(v) })}
                />
                <FieldInput
                  label="12. Yönetim Becerileri"
                  value={editData.managementSkills.join(", ")}
                  onChange={(v) => setEditData({ ...editData, managementSkills: csvToList(v) })}
                />
                <FieldInput
                  label="13. Kişisel Yetkinlikler"
                  value={editData.softSkills.join(", ")}
                  onChange={(v) => setEditData({ ...editData, softSkills: csvToList(v) })}
                  full
                />
                <FieldInput
                  label="4. Eğitim Bilgileri (özet)"
                  value={editData.education.map((e) => e.institution).join(" | ")}
                  onChange={(v) =>
                    setEditData({
                      ...editData,
                      education: v
                        .split("|")
                        .map((s) => s.trim())
                        .filter(Boolean)
                        .map((institution) => ({ institution, degree: "Lisans / Akademik", field: "", period: "" })),
                    })
                  }
                  full
                />
                <FieldInput
                  label="5. İş Deneyimleri (özet)"
                  value={editData.experiences.map((e) => e.title).join(" | ")}
                  onChange={(v) =>
                    setEditData({
                      ...editData,
                      experiences: v
                        .split("|")
                        .map((s) => s.trim())
                        .filter(Boolean)
                        .map((title) => ({ title, company: "", period: "", highlights: [] })),
                    })
                  }
                  full
                />
                <FieldInput
                  label="11. Projeler (özet)"
                  value={editData.projects.map((p) => p.name).join(" | ")}
                  onChange={(v) =>
                    setEditData({
                      ...editData,
                      projects: v
                        .split("|")
                        .map((s) => s.trim())
                        .filter(Boolean)
                        .map((name) => ({ name, description: name, technologies: [] })),
                    })
                  }
                  full
                />
              </div>

              <div className="mt-5 rounded-xl bg-[#F5F7FA] p-4">
                <label className="mb-1.5 block text-xs font-bold text-[#0B1F3A]">
                  Piyasa Araştırması İçin Hedef Pozisyon (Opsiyonel)
                </label>
                <input
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="Örn: Veri Analisti, Full Stack Developer, Product Manager"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-[#1E6FFF]"
                />
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
                <Button variant="outline" onClick={handleSaveEdits} disabled={saving}>
                  <CheckCircle2 className="h-4 w-4" />
                  {saving ? "Kaydediliyor..." : "Bilgileri Onayla ve Kaydet"}
                </Button>
                <Button variant="primary" size="lg" onClick={handleRunAnalysis} disabled={analyzing}>
                  <Sparkles className="h-4 w-4" />
                  {analyzing ? "AI & Canlı Piyasa Analizi Çalışıyor..." : "AI + Piyasa Analizini Başlat"}
                </Button>
              </div>
            </Card>
          )}
        </div>
      </div>
    </AppShell>
  );
}

function FieldInput({
  label,
  value,
  onChange,
  type = "text",
  full,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  full?: boolean;
}) {
  return (
    <div className={full ? "sm:col-span-2" : ""}>
      <label className="mb-1 block text-xs font-semibold text-slate-700">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#0B1F3A] outline-none focus:border-[#1E6FFF] focus:ring-2 focus:ring-[#1E6FFF]/15"
      />
    </div>
  );
}
