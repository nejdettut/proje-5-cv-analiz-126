export interface UserAccount {
  id: string;
  email: string;
  fullName: string;
  passwordHash: string;
  role: "user" | "admin";
  targetRole: string;
  kvkkConsentAccepted: boolean;
  kvkkConsentAt: string | null;
  dataRetentionDays: number;
  createdAt: string;
  updatedAt: string;
}

export type PublicUser = Omit<UserAccount, "passwordHash">;

export interface EducationItem {
  institution: string;
  degree: string;
  field: string;
  period: string;
}

export interface ExperienceItem {
  title: string;
  company: string;
  period: string;
  durationMonths?: number | null;
  highlights: string[];
}

export interface ProjectItem {
  name: string;
  description: string;
  technologies: string[];
}

export interface ExtractedCVData {
  fullName: string;
  profession: string;
  specialization: string;
  education: EducationItem[];
  experiences: ExperienceItem[];
  totalExperienceYears: number;
  technicalSkills: string[];
  softwareSkills: string[];
  certificates: string[];
  languages: string[];
  projects: ProjectItem[];
  managementSkills: string[];
  softSkills: string[];
  uncertainFields: string[];
}

export interface CVDocument {
  id: string;
  userId: string;
  fileName: string;
  fileSizeBytes: number;
  storagePath: string;
  versionNumber: number;
  pageCount: number;
  usedOcr: boolean;
  ocrNote: string | null;
  extractionEngine: string;
  rawText: string;
  extractedData: ExtractedCVData;
  isVerifiedByUser: boolean;
  kvkkAiConsent: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ScoreBreakdown {
  careerFit: number;
  cvQuality: number;
  technical: number;
  marketCompetitiveness: number;
  growthPotential: number;
  atsScore: number;
}

export interface EvidenceFinding {
  title: string;
  detail: string;
  evidence: string;
  impact: "Yüksek" | "Orta" | "Düşük";
}

export interface RiskFinding {
  category: string;
  title: string;
  detail: string;
  severity: "Yüksek" | "Orta" | "Düşük";
  evidence: string;
}

export interface CVAnalysisPayload {
  professionalCompetence: {
    score: number;
    experienceLevel: string;
    specializationDepth: string;
    sectorKnowledge: string;
    projectDepth: string;
    summary: string;
  };
  cvQuality: {
    score: number;
    atsScore: number;
    layoutAssessment: string;
    languageQuality: string;
    keywordDensity: string;
    measurableAchievementsCount: number;
    missingSections: string[];
    findings: string[];
  };
  careerPotential: {
    score: number;
    currentRoleFit: string;
    alternativeRoles: string[];
    nextLevelPath: string;
    specializationAreas: string[];
    managementPotential: string;
    remoteOpportunity: string;
  };
  strengths: EvidenceFinding[];
  weaknesses: EvidenceFinding[];
  risks: RiskFinding[];
  radarMetrics: Array<{ subject: string; candidate: number; marketAvg: number }>;
}

export interface JobListing {
  id: string;
  title: string;
  company: string;
  location: string;
  workMode: "Uzaktan" | "Hibrit" | "Ofis" | "Belirtilmedi";
  experienceRequired: string;
  requiredSkills: string[];
  educationRequirement: string;
  certificateExpectations: string[];
  postedAt: string;
  url: string;
  source: string;
  matchScore: number;
  isFresh: boolean;
}

export interface MarketSourceStatus {
  name: string;
  type: "resmi-api" | "izinli-arama" | "referans-istatistik";
  status: "Başarılı" | "Kısmi" | "Anahtar Gerekli" | "Erişilemedi";
  count: number;
  note: string;
}

export interface MarketResearchPayload {
  query: string;
  researchedAt: string;
  totalListingsFound: number;
  freshListingsCount: number;
  summary: string;
  dataWarning: string | null;
  sources: MarketSourceStatus[];
  listings: JobListing[];
  topDemandedSkills: Array<{ skill: string; count: number; percentage: number }>;
  workModeDistribution: Array<{ name: string; value: number }>;
  roleDemandDistribution: Array<{ role: string; demandIndex: number; listingsCount: number }>;
}

export interface SkillComparisonPayload {
  matchRate: number;
  presentSkills: string[];
  marketDemandedSkills: string[];
  missingSkills: string[];
  advantageSkills: string[];
  priorityLearningTopics: Array<{
    skill: string;
    demandPercentage: number;
    reason: string;
    priority: "Kritik" | "Yüksek" | "Orta";
  }>;
  comparisonChart: Array<{
    skill: string;
    cvLevel: number;
    marketDemand: number;
  }>;
}

export interface RoadmapRecommendation {
  id: string;
  title: string;
  category: string;
  whyNeeded: string;
  expectedBenefit: string;
  priority: "Kritik" | "Yüksek" | "Orta";
  estimatedDuration: string;
  resources: string[];
}

export interface CareerRoadmapPayload {
  shortTerm: RoadmapRecommendation[]; // 0-3 ay
  midTerm: RoadmapRecommendation[];   // 3-6 ay
  longTerm: RoadmapRecommendation[];  // 6-12 ay
  recommendedCertifications: string[];
  closingAdvice: string;
  growthProjection: Array<{ month: string; projectedScore: number; baselineScore: number }>;
}

export interface AnalysisRecord {
  id: string;
  userId: string;
  cvDocumentId: string;
  cvFileName: string;
  candidateName: string;
  profession: string;
  specialization: string;
  analysisEngine: string;
  scores: ScoreBreakdown;
  executiveSummary: string;
  analysis: CVAnalysisPayload;
  market: MarketResearchPayload;
  comparison: SkillComparisonPayload;
  roadmap: CareerRoadmapPayload;
  researchedAt: string;
  createdAt: string;
}

export interface ReportRecord {
  id: string;
  userId: string;
  analysisId: string;
  title: string;
  candidateName: string;
  profession: string;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  userId: string | null;
  action: string;
  resourceType: string;
  resourceId: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}
