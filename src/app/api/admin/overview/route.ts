import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { dbStore } from "@/lib/db/store";
import { isSupabaseConfigured } from "@/lib/db/supabase";

async function checkFastApiHealth(): Promise<boolean> {
  const url = process.env.FASTAPI_URL || "http://127.0.0.1:8001";
  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 2000);
    const res = await fetch(`${url}/health`, { signal: controller.signal, cache: "no-store" });
    clearTimeout(t);
    return res.ok;
  } catch {
    return false;
  }
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Bu alana yalnızca yöneticiler erişebilir." }, { status: 403 });
  }

  const metrics = dbStore.getAdminMetrics();
  const fastApiOnline = await checkFastApiHealth();

  return NextResponse.json({
    metrics,
    services: {
      supabaseConfigured: isSupabaseConfigured(),
      fastApiOnline,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      openaiConfigured: Boolean(process.env.OPENAI_API_KEY),
      adzunaConfigured: Boolean(process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY),
      publicJobApis: ["Remotive API", "Arbeitnow API"],
    },
  });
}
