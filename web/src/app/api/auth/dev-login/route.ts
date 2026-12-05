import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const devLoginSchema = z.object({
  role: z.enum(["learner", "admin"]),
});

function jsonResponse(body: object, status: number): NextResponse {
  const response = NextResponse.json(body, { status });
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  return response;
}

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return jsonResponse({ error: "Not available outside local development." }, 404);
  }
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return jsonResponse({ error: "This request origin is not allowed." }, 403);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "The request body must be valid JSON." }, 400);
  }

  const parsed = devLoginSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse({ error: "Select learner or admin role." }, 400);
  }

  const isAdmin = parsed.data.role === "admin";
  const email = (
    isAdmin
      ? (process.env.SEED_ADMIN_EMAIL ?? "dev.admin@medicaltrack.local")
      : (process.env.SEED_USER_EMAIL ?? "dev.learner@medicaltrack.local")
  ).trim();
  const password = (
    isAdmin ? process.env.SEED_ADMIN_PASSWORD : process.env.SEED_USER_PASSWORD
  )?.trim();

  if (!password) {
    return jsonResponse(
      {
        error:
          "Set SEED_USER_PASSWORD / SEED_ADMIN_PASSWORD in web/.env and run npm run supabase:seed.",
      },
      503,
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.session) {
    return jsonResponse(
      {
        error:
          error?.message ??
          "Could not sign in with seeded credentials. Run npm run supabase:seed first.",
      },
      401,
    );
  }

  return jsonResponse(
    {
      ok: true,
      email,
      redirectTo: isAdmin ? "/admin" : "/dashboard",
    },
    200,
  );
}
