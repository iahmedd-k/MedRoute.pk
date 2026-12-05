"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function SignOutButton() {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSignOut() {
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const { error } = await createSupabaseBrowserClient().auth.signOut();
      if (error) {
        setErrorMessage(error.message);
        return;
      }
      router.replace("/sign-in");
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not reach Supabase Auth. Try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div>
      <button
        className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        disabled={isSubmitting}
        onClick={handleSignOut}
        type="button"
      >
        {isSubmitting ? "Signing out..." : "Sign out"}
      </button>
      {errorMessage && (
        <p className="mt-3 text-sm text-rose-700" role="alert">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
