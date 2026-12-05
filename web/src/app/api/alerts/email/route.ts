import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import { getAlertsAndStreak } from "@/features/alerts/server/repository";
import { EmailNotConfiguredError } from "@/lib/email/model";
import { sendAlertDigestEmail } from "@/lib/email/resend";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function jsonResponse(body: object, status: number): NextResponse {
  const response = NextResponse.json(body, { status });
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  return response;
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return jsonResponse({ error: "This request origin is not allowed." }, 403);
  }

  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) {
    return jsonResponse({ error: "Sign in before sending an email digest." }, 401);
  }
  if (!user.email) {
    return jsonResponse({ error: "Your account does not have an email address." }, 400);
  }

  const data = await getAlertsAndStreak(supabase, user.id);
  if (!data.hasProfile || !data.plan || !data.streak) {
    return jsonResponse({ error: "Complete onboarding before sending an alert digest." }, 400);
  }

  try {
    const result = await sendAlertDigestEmail({
      to: user.email,
      planTitle: data.plan.title,
      streak: data.streak,
      alerts: data.alerts,
    });
    return jsonResponse({ sent: true, id: result.id, to: result.to }, 200);
  } catch (error) {
    if (error instanceof EmailNotConfiguredError) {
      return jsonResponse({ error: error.message }, 503);
    }
    return jsonResponse({ error: "Could not send email digest right now." }, 502);
  }
}
