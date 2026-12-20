import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import bcrypt from "bcryptjs";
import type {
  AnalysisRecord,
  AuditLogRecord,
  CVDocument,
  ExtractedCVData,
  PublicUser,
  ReportRecord,
  UserAccount,
} from "@/types/cv";
import { getSupabaseAdmin } from "./supabase";

interface LocalDatabase {
  users: UserAccount[];
  cvs: CVDocument[];
  analyses: AnalysisRecord[];
  reports: ReportRecord[];
  auditLogs: AuditLogRecord[];
}

const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DATA_DIR = IS_SERVERLESS
  ? path.join(os.tmpdir(), "cv-intelligence-data")
  : path.join(process.cwd(), ".data");
const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
const DB_FILE = path.join(DATA_DIR, "cv-intelligence.json");

function ensureDirs(): void {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function readDb(): LocalDatabase {
  ensureDirs();
  if (!fs.existsSync(DB_FILE)) {
    const initial: LocalDatabase = {
      users: [],
      cvs: [],
      analyses: [],
      reports: [],
      auditLogs: [],
    };
    seedDefaultAdmin(initial);
    writeDb(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as LocalDatabase;
    return {
      users: parsed.users || [],
      cvs: parsed.cvs || [],
      analyses: parsed.analyses || [],
      reports: parsed.reports || [],
      auditLogs: parsed.auditLogs || [],
    };
  } catch {
    const fallback: LocalDatabase = { users: [], cvs: [], analyses: [], reports: [], auditLogs: [] };
    seedDefaultAdmin(fallback);
    writeDb(fallback);
    return fallback;
  }
}

function writeDb(db: LocalDatabase): void {
  ensureDirs();
  const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmpFile, DB_FILE);
}

const DEFAULT_ADMIN_ID = "00000000-0000-4000-8000-000000000001";

function seedDefaultAdmin(db: LocalDatabase): void {
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@cvintelligence.local").toLowerCase();
  if (!db.users.some((u) => u.email.toLowerCase() === adminEmail)) {
    const now = new Date().toISOString();
    db.users.push({
      id: DEFAULT_ADMIN_ID,
      email: adminEmail,
      fullName: "Sistem Yöneticisi",
      passwordHash: bcrypt.hashSync("Admin123!", 10),
      role: "admin",
      targetRole: "Platform Yöneticisi",
      kvkkConsentAccepted: true,
      kvkkConsentAt: now,
      dataRetentionDays: 365,
      createdAt: now,
      updatedAt: now,
    });
  }
}

export function toPublicUser(u: UserAccount): PublicUser {
  const { passwordHash: _omit, ...rest } = u;
  void _omit;
  return rest;
}

export const dbStore = {
  // ---- USERS ----
  findUserByEmail(email: string): UserAccount | null {
    const db = readDb();
    return db.users.find((u) => u.email.toLowerCase() === email.toLowerCase()) || null;
  },

  findUserById(id: string): UserAccount | null {
    const db = readDb();
    return db.users.find((u) => u.id === id) || null;
  },

  listAllUsers(): PublicUser[] {
    const db = readDb();
    return db.users.map(toPublicUser);
  },

  createUser(input: {
    email: string;
    fullName: string;
    password: string;
    kvkkConsentAccepted: boolean;
    role?: "user" | "admin";
  }): UserAccount {
    const db = readDb();
    const normalizedEmail = input.email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      throw new Error("Bu e-posta adresi ile kayıtlı bir hesap zaten mevcut.");
    }
    const now = new Date().toISOString();
    const user: UserAccount = {
      id: crypto.randomUUID(),
      email: normalizedEmail,
      fullName: input.fullName.trim(),
      passwordHash: bcrypt.hashSync(input.password, 10),
      role: input.role || "user",
      targetRole: "",
      kvkkConsentAccepted: input.kvkkConsentAccepted,
      kvkkConsentAt: input.kvkkConsentAccepted ? now : null,
      dataRetentionDays: 365,
      createdAt: now,
      updatedAt: now,
    };
    db.users.push(user);
    db.auditLogs.unshift({
      id: crypto.randomUUID(),
      userId: user.id,
      action: "USER_REGISTERED",
      resourceType: "profile",
      resourceId: user.id,
      metadata: { kvkkConsentAccepted: input.kvkkConsentAccepted },
      createdAt: now,
    });
    writeDb(db);
    return user;
  },

  updateUser(
    userId: string,
    patch: Partial<Pick<UserAccount, "fullName" | "targetRole" | "kvkkConsentAccepted" | "dataRetentionDays">>
  ): PublicUser | null {
    const db = readDb();
    const idx = db.users.findIndex((u) => u.id === userId);
    if (idx === -1) return null;
    const now = new Date().toISOString();
    db.users[idx] = {
      ...db.users[idx],
      ...patch,
      kvkkConsentAt:
        patch.kvkkConsentAccepted === true
          ? db.users[idx].kvkkConsentAt || now
          : patch.kvkkConsentAccepted === false
            ? null
            : db.users[idx].kvkkConsentAt,
      updatedAt: now,
    };
    db.auditLogs.unshift({
      id: crypto.randomUUID(),
      userId,
      action: "PROFILE_UPDATED",
      resourceType: "profile",
      resourceId: userId,
      metadata: { fields: Object.keys(patch) },
      createdAt: now,
    });
    writeDb(db);
    return toPublicUser(db.users[idx]);
  },

  deleteUserAndAllData(userId: string): boolean {
    const db = readDb();
    const exists = db.users.some((u) => u.id === userId);
    if (!exists) return false;

    // Delete physical uploaded PDFs for KVKK compliance
    const userCvs = db.cvs.filter((c) => c.userId === userId);
    for (const cv of userCvs) {
      if (cv.storagePath && fs.existsSync(cv.storagePath)) {
        try {
          fs.unlinkSync(cv.storagePath);
        } catch {
          // ignore
        }
      }
    }

    db.cvs = db.cvs.filter((c) => c.userId !== userId);
    db.analyses = db.analyses.filter((a) => a.userId !== userId);
    db.reports = db.reports.filter((r) => r.userId !== userId);
    db.users = db.users.filter((u) => u.id !== userId);
    db.auditLogs.unshift({
      id: crypto.randomUUID(),
      userId: null,
      action: "ACCOUNT_AND_DATA_DELETED_KVKK",
      resourceType: "profile",
      resourceId: userId,
      metadata: { deletedCvCount: userCvs.length },
      createdAt: new Date().toISOString(),
    });
    writeDb(db);
    return true;
  },

  // ---- CV DOCUMENTS ----
  async savePdfBuffer(userId: string, cvId: string, pdfBuffer: Buffer): Promise<string> {
    ensureDirs();
    const userDir = path.join(UPLOADS_DIR, userId);
    if (!fs.existsSync(userDir)) fs.mkdirSync(userDir, { recursive: true });
    const filePath = path.join(userDir, `${cvId}.pdf`);
    fs.writeFileSync(filePath, pdfBuffer);

    // Optional mirror to Supabase Storage if configured
    const sb = getSupabaseAdmin();
    if (sb) {
      try {
        await sb.storage
          .from("cv-files")
          .upload(`${userId}/${cvId}.pdf`, pdfBuffer, { contentType: "application/pdf", upsert: true });
      } catch {
        // Local copy remains authoritative fallback
      }
    }
    return filePath;
  },

  readPdfBuffer(userId: string, cvId: string): Buffer | null {
    const cv = this.getCvById(userId, cvId);
    if (!cv) return null;
    if (cv.storagePath && fs.existsSync(cv.storagePath)) {
      return fs.readFileSync(cv.storagePath);
    }
    return null;
  },

  createCvDocument(input: Omit<CVDocument, "id" | "versionNumber" | "createdAt" | "updatedAt"> & { id?: string }): CVDocument {
    const db = readDb();
    const userCvs = db.cvs.filter((c) => c.userId === input.userId);
    const nextVersion = userCvs.length + 1;
    const now = new Date().toISOString();
    const doc: CVDocument = {
      ...input,
      id: input.id || crypto.randomUUID(),
      versionNumber: nextVersion,
      createdAt: now,
      updatedAt: now,
    };
    db.cvs.unshift(doc);
    db.auditLogs.unshift({
      id: crypto.randomUUID(),
      userId: input.userId,
      action: "CV_UPLOADED",
      resourceType: "cv_document",
      resourceId: doc.id,
      metadata: { fileName: doc.fileName, versionNumber: nextVersion, usedOcr: doc.usedOcr },
      createdAt: now,
    });
    writeDb(db);
    return doc;
  },

  listCvsForUser(userId: string): CVDocument[] {
    const db = readDb();
    return db.cvs.filter((c) => c.userId === userId);
  },

  getCvById(userId: string, cvId: string): CVDocument | null {
    const db = readDb();
    return db.cvs.find((c) => c.id === cvId && c.userId === userId) || null;
  },

  updateCvExtractedData(
    userId: string,
    cvId: string,
    extractedData: ExtractedCVData,
    isVerifiedByUser = true
  ): CVDocument | null {
    const db = readDb();
    const idx = db.cvs.findIndex((c) => c.id === cvId && c.userId === userId);
    if (idx === -1) return null;
    const now = new Date().toISOString();
    db.cvs[idx] = {
      ...db.cvs[idx],
      extractedData,
      isVerifiedByUser,
      updatedAt: now,
    };
    db.auditLogs.unshift({
      id: crypto.randomUUID(),
      userId,
      action: "CV_EXTRACTION_VERIFIED",
      resourceType: "cv_document",
      resourceId: cvId,
      metadata: { profession: extractedData.profession },
      createdAt: now,
    });
    writeDb(db);
    return db.cvs[idx];
  },

  deleteCvDocument(userId: string, cvId: string): boolean {
    const db = readDb();
    const target = db.cvs.find((c) => c.id === cvId && c.userId === userId);
    if (!target) return false;
    if (target.storagePath && fs.existsSync(target.storagePath)) {
      try {
        fs.unlinkSync(target.storagePath);
      } catch {
        // ignore
      }
    }
    const relatedAnalysisIds = new Set(
      db.analyses.filter((a) => a.cvDocumentId === cvId && a.userId === userId).map((a) => a.id)
    );
    db.cvs = db.cvs.filter((c) => !(c.id === cvId && c.userId === userId));
    db.analyses = db.analyses.filter((a) => !(a.cvDocumentId === cvId && a.userId === userId));
    db.reports = db.reports.filter((r) => !relatedAnalysisIds.has(r.analysisId));
    db.auditLogs.unshift({
      id: crypto.randomUUID(),
      userId,
      action: "CV_DELETED",
      resourceType: "cv_document",
      resourceId: cvId,
      metadata: { fileName: target.fileName },
      createdAt: new Date().toISOString(),
    });
    writeDb(db);
    return true;
  },

  // ---- ANALYSES ----
  createAnalysis(input: Omit<AnalysisRecord, "id" | "createdAt">): AnalysisRecord {
    const db = readDb();
    const now = new Date().toISOString();
    const record: AnalysisRecord = {
      ...input,
      id: crypto.randomUUID(),
      createdAt: now,
    };
    db.analyses.unshift(record);
    // Auto-create report entry
    const report: ReportRecord = {
      id: crypto.randomUUID(),
      userId: record.userId,
      analysisId: record.id,
      title: `${record.candidateName || "Aday"} – ${record.profession || "Kariyer"} Analiz Raporu`,
      candidateName: record.candidateName,
      profession: record.profession,
      createdAt: now,
    };
    db.reports.unshift(report);
    db.auditLogs.unshift({
      id: crypto.randomUUID(),
      userId: record.userId,
      action: "ANALYSIS_COMPLETED",
      resourceType: "analysis",
      resourceId: record.id,
      metadata: { engine: record.analysisEngine, careerFit: record.scores.careerFit },
      createdAt: now,
    });
    writeDb(db);
    return record;
  },

  listAnalysesForUser(userId: string): AnalysisRecord[] {
    const db = readDb();
    return db.analyses.filter((a) => a.userId === userId);
  },

  getAnalysisById(userId: string, analysisId: string): AnalysisRecord | null {
    const db = readDb();
    return db.analyses.find((a) => a.id === analysisId && a.userId === userId) || null;
  },

  listReportsForUser(userId: string): ReportRecord[] {
    const db = readDb();
    return db.reports.filter((r) => r.userId === userId);
  },

  // ---- ADMIN & AUDIT ----
  getAdminMetrics() {
    const db = readDb();
    return {
      totalUsers: db.users.length,
      totalCvs: db.cvs.length,
      totalAnalyses: db.analyses.length,
      totalReports: db.reports.length,
      kvkkConsentedUsers: db.users.filter((u) => u.kvkkConsentAccepted).length,
      recentAuditLogs: db.auditLogs.slice(0, 30),
      users: db.users.map((u) => ({
        ...toPublicUser(u),
        cvCount: db.cvs.filter((c) => c.userId === u.id).length,
        analysisCount: db.analyses.filter((a) => a.userId === u.id).length,
      })),
    };
  },

  addAuditLog(entry: Omit<AuditLogRecord, "id" | "createdAt">): void {
    const db = readDb();
    db.auditLogs.unshift({
      ...entry,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    });
    db.auditLogs = db.auditLogs.slice(0, 500);
    writeDb(db);
  },
};
