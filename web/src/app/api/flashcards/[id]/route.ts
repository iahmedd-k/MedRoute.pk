import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import { nextReview, ratingSchema } from "@/features/flashcards/model";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  try {
    const rating = ratingSchema.parse((await request.json()).rating);
    const { id } = await params;
    const { data: card } = await supabase
      .from("flashcards")
      .select("*")
      .eq("id", id)
      .eq("owner_user_id", user.id)
      .maybeSingle();

    if (!card) {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }

    const next = nextReview(
      {
        intervalDays: card.interval_days,
        easeFactor: Number(card.ease_factor),
        repetitions: card.repetitions,
        lapses: card.lapses,
      },
      rating,
    );

    const { data, error } = await supabase
      .from("flashcards")
      .update({
        due_at_ms: next.dueAtMs,
        interval_days: next.intervalDays,
        ease_factor: next.easeFactor,
        repetitions: next.repetitions,
        lapses: next.lapses,
        updated_at_ms: Date.now(),
      })
      .eq("id", id)
      .eq("owner_user_id", user.id)
      .select("*")
      .single();

    return error
      ? NextResponse.json({ error: error.message }, { status: 400 })
      : NextResponse.json({ card: data });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not save rating" },
      { status: 400 },
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return NextResponse.json({ error: "This request origin is not allowed." }, { status: 403 });
  }

  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const { id } = await params;
  const { error, count } = await supabase
    .from("flashcards")
    .delete({ count: "exact" })
    .eq("id", id)
    .eq("owner_user_id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (!count) {
    return NextResponse.json({ error: "Card not found" }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}
