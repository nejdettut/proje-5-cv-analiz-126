"""
CV Intelligence – Python FastAPI Analiz, PDF/OCR ve Rapor Mikroservisi.
Çalıştırma: uvicorn main:app --host 127.0.0.1 --port 8001 --reload
"""
from __future__ import annotations

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response

from pdf_extractor import extract_cv_from_pdf_bytes
from pdf_report import generate_corporate_pdf
from schemas import PDFExtractResponse, ReportRequest

app = FastAPI(
    title="CV Intelligence AI & PDF Engine",
    version="1.0.0",
    description="PDF metin çıkarma, OCR desteği, Pydantic veri doğrulama ve Türkçe A4 PDF rapor üretimi.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict:
    return {
        "status": "ok",
        "service": "cv-intelligence-fastapi",
        "version": "1.0.0",
    }


@app.post("/extract-pdf", response_model=PDFExtractResponse)
async def extract_pdf(file: UploadFile = File(...)) -> PDFExtractResponse:
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Yalnızca PDF dosyaları desteklenir.")
    content = await file.read()
    if not content.startswith(b"%PDF"):
        raise HTTPException(status_code=400, detail="Geçersiz PDF dosya imzası.")
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="PDF dosya boyutu 10 MB sınırını aşıyor.")
    return extract_cv_from_pdf_bytes(content)


@app.post("/generate-report")
async def generate_report(req: ReportRequest) -> Response:
    pdf_bytes = generate_corporate_pdf(req.model_dump())
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="cv-intelligence-raporu.pdf"'},
    )
