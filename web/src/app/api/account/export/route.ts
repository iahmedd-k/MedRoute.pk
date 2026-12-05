import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import { exportUserAccountData } from "@/features/account/server/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) {
    return NextResponse.json(
      { error: "Sign in before exporting your data." },
      { status: 401, headers: { "Cache-Control": "private, no-store, max-age=0" } },
    );
  }

  const payload = await exportUserAccountData(supabase, {
    id: user.id,
    email: user.email ?? null,
  });

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="medicaltrack-export.json"',
      "Cache-Control": "private, no-store, max-age=0",
    },
  });
}
