import crypto from "crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { dbStore } from "@/lib/db/store";
import { extractPdfContent } from "@/lib/engines/pdfExtractor";

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const kvkkAiConsent = formData.get("kvkkAiConsent") === "true";

    if (!kvkkAiConsent) {
      return NextResponse.json(
        { error: "CV dosyanızın işlenmesi için KVKK açık rıza onayını işaretlemeniz gerekmektedir." },
        { status: 400 }
      );
    }

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Lütfen bir PDF dosyası seçin." }, { status: 400 });
    }

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      return NextResponse.json({ error: "Yalnızca PDF (.pdf) formatındaki dosyalar kabul edilir." }, { status: 400 });
    }

    if (file.size === 0 || file.size > MAX_FILE_BYTES) {
      return NextResponse.json({ error: "PDF dosya boyutu 10 MB sınırını aşmamalıdır." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    // Magic bytes check for real PDF
    if (!buffer.subarray(0, 4).equals(Buffer.from("%PDF"))) {
      return NextResponse.json(
        { error: "Dosya içeriği geçerli bir PDF imzasına (%PDF) sahip değil." },
        { status: 400 }
      );
    }

    const cvId = crypto.randomUUID();
    const storagePath = await dbStore.savePdfBuffer(user.id, cvId, buffer);
    const extraction = await extractPdfContent(buffer, file.name);

    const record = dbStore.createCvDocument({
      id: cvId,
      userId: user.id,
      fileName: file.name,
      fileSizeBytes: file.size,
      storagePath,
      pageCount: extraction.pageCount,
      usedOcr: extraction.usedOcr,
      ocrNote: extraction.ocrNote,
      extractionEngine: extraction.extractionEngine,
      rawText: extraction.rawText,
      extractedData: extraction.extractedData,
      isVerifiedByUser: false,
      kvkkAiConsent: true,
    });

    return NextResponse.json({ cv: record }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "CV yükleme sırasında hata oluştu.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
