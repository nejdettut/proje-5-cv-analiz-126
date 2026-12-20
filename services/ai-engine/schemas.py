"""
Pydantic v2 veri doğrulama şemaları - CV Intelligence FastAPI Mikroservisi.
"""
from __future__ import annotations

from typing import List, Optional
from pydantic import BaseModel, Field


class EducationItem(BaseModel):
    institution: str = ""
    degree: str = ""
    field: str = ""
    period: str = ""


class ExperienceItem(BaseModel):
    title: str = ""
    company: str = ""
    period: str = ""
    duration_months: Optional[int] = None
    highlights: List[str] = Field(default_factory=list)


class ProjectItem(BaseModel):
    name: str = ""
    description: str = ""
    technologies: List[str] = Field(default_factory=list)


class ExtractedCVData(BaseModel):
    full_name: str = ""
    profession: str = ""
    specialization: str = ""
    education: List[EducationItem] = Field(default_factory=list)
    experiences: List[ExperienceItem] = Field(default_factory=list)
    total_experience_years: float = 0.0
    technical_skills: List[str] = Field(default_factory=list)
    software_skills: List[str] = Field(default_factory=list)
    certificates: List[str] = Field(default_factory=list)
    languages: List[str] = Field(default_factory=list)
    projects: List[ProjectItem] = Field(default_factory=list)
    management_skills: List[str] = Field(default_factory=list)
    soft_skills: List[str] = Field(default_factory=list)
    uncertain_fields: List[str] = Field(default_factory=list)


class PDFExtractResponse(BaseModel):
    raw_text: str
    page_count: int
    used_ocr: bool
    ocr_note: Optional[str] = None
    extracted: ExtractedCVData
    extraction_engine: str = "fastapi-pypdf"


class EvidenceItem(BaseModel):
    title: str
    detail: str
    evidence: str
    impact: str = "Orta"  # Yüksek | Orta | Düşük


class AnalyzeRequest(BaseModel):
    raw_text: str
    extracted: ExtractedCVData
    target_role: Optional[str] = None


class ReportRequest(BaseModel):
    candidate_name: str
    profession: str
    specialization: str = ""
    report_date: str
    scores: dict
    summary: str
    analysis: dict
    market: dict
    comparison: dict
    roadmap: dict
