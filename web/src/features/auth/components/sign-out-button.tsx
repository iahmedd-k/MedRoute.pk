"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "../client/auth-client";

export function SignOutButton() {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSignOut() {
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setErrorMessage(result.error.message ?? "We could not sign you out. Try again.");
        return;
      }
      router.replace("/sign-in");
      router.refresh();
    } catch {
      setErrorMessage("We could not sign you out. Check that the app is running and try again.");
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
