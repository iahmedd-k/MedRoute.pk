import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/features/health/server/probe";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const timestamp = new Date().toISOString();

  try {
    const supabase = await createSupabaseServerClient();
    const healthy = await checkDatabaseHealth(supabase);

    return NextResponse.json(
      {
        ok: healthy,
        database: healthy ? "ok" : "error",
        timestamp,
      },
      {
        status: healthy ? 200 : 503,
        headers: { "Cache-Control": "private, no-store, max-age=0" },
      },
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        database: "error",
        timestamp,
      },
      {
        status: 503,
        headers: { "Cache-Control": "private, no-store, max-age=0" },
      },
    );
  }
}
