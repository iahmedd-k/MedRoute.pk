"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import { signInInputSchema, signUpInputSchema } from "../model";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type AuthFormProps = {
  mode: "sign-in" | "sign-up";
  devQuickLogin?: {
    learnerEmail: string;
    adminEmail: string;
  } | null;
};

export function AuthForm({ mode, devQuickLogin = null }: AuthFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [devRoleBusy, setDevRoleBusy] = useState<"learner" | "admin" | null>(null);
  const isSignUp = mode === "sign-up";
  const confirmationError =
    !isSignUp && searchParams.get("auth_error") === "confirmation";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const input = isSignUp
      ? signUpInputSchema.safeParse({ name, email, password })
      : signInInputSchema.safeParse({ email, password });
    if (!input.success) {
      setErrorMessage(input.error.issues[0]?.message ?? "Check the information and try again.");
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      if (isSignUp) {
        if (!("name" in input.data)) {
          throw new Error("Enter your name to create an account.");
        }
        const { data, error } = await supabase.auth.signUp({
          email: input.data.email,
          password: input.data.password,
          options: {
            data: { name: input.data.name },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (error) {
          setErrorMessage(error.message);
          return;
        }
        if (!data.session) {
          setSuccessMessage("Check your email to confirm your account, then sign in.");
          return;
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: input.data.email,
          password: input.data.password,
        });
        if (error) {
          setErrorMessage(error.message);
          return;
        }
        if (!data.session) {
          throw new Error("Supabase did not create a session. Please try signing in again.");
        }
      }

      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not reach Supabase Auth. Check the app configuration and try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleForgotPassword() {
    setErrorMessage(null);
    setSuccessMessage(null);
    const trimmed = email.trim();
    if (!trimmed) {
      setErrorMessage("Enter your email address above first, then click Forgot password.");
      return;
    }
    setIsResetting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.resetPasswordForEmail(trimmed, {
        redirectTo: `${window.location.origin}/auth/callback`,
      });
      if (error) {
        setErrorMessage(error.message);
        return;
      }
      setSuccessMessage("If an account exists for that email, a password reset link has been sent.");
    } catch {
      setErrorMessage("Could not request password reset. Please try again.");
    } finally {
      setIsResetting(false);
    }
  }

  async function handleDevQuickLogin(role: "learner" | "admin") {
    setErrorMessage(null);
    setSuccessMessage(null);
    setDevRoleBusy(role);
    try {
      const response = await fetch("/api/auth/dev-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const payload = (await response.json()) as {
        ok?: boolean;
        redirectTo?: string;
        error?: string;
      };
      if (!response.ok || !payload.ok) {
        setErrorMessage(payload.error ?? "Dev quick-login failed.");
        return;
      }
      router.replace(payload.redirectTo ?? "/dashboard");
      router.refresh();
    } catch {
      setErrorMessage("Network error during dev quick-login.");
    } finally {
      setDevRoleBusy(null);
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit} noValidate>
      {isSignUp && (
        <div>
          <label className="mb-1.5 block text-sm font-medium text-ink" htmlFor="name">
            Name
          </label>
          <input
            autoComplete="name"
            className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 text-sm text-ink outline-none transition focus:border-pine"
            id="name"
            maxLength={100}
            onChange={(event) => setName(event.target.value)}
            placeholder="Dr. Ayesha Khan"
            required
            value={name}
          />
        </div>
      )}

      <div>
        <label className="mb-1.5 block text-sm font-medium text-ink" htmlFor="email">
          Email
        </label>
        <input
          autoComplete="email"
          className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 text-sm text-ink outline-none transition focus:border-pine"
          id="email"
          onChange={(event) => setEmail(event.target.value)}
          placeholder="doctor@example.com"
          required
          type="email"
          value={email}
        />
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label className="block text-sm font-medium text-ink" htmlFor="password">
            Password
          </label>
          {!isSignUp && (
            <button
              type="button"
              disabled={isResetting}
              onClick={handleForgotPassword}
              className="text-xs font-medium text-pine underline decoration-pine/30 underline-offset-4 hover:decoration-pine disabled:opacity-50"
            >
              {isResetting ? "Sending..." : "Forgot password?"}
            </button>
          )}
        </div>
        <div className="relative">
          <input
            autoComplete={isSignUp ? "new-password" : "current-password"}
            className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 pr-11 text-sm text-ink outline-none transition focus:border-pine"
            id="password"
            maxLength={128}
            minLength={isSignUp ? 8 : 1}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••••"
            required
            type={showPassword ? "text" : "password"}
            value={password}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-ink/45 hover:text-ink"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {isSignUp && <p className="mt-1.5 text-xs text-ink/50">Use at least 8 characters.</p>}
      </div>

      {errorMessage && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
          {errorMessage}
        </p>
      )}
      {confirmationError && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
          We could not verify that email confirmation. Try signing in again or request a new confirmation email.
        </p>
      )}
      {successMessage && (
        <p className="rounded-xl border border-pine/20 bg-pine/5 px-4 py-3 text-sm text-pine" role="status">
          {successMessage}
        </p>
      )}

      <button
        className="w-full rounded-md bg-pine px-4 py-3 font-semibold text-paper transition hover:bg-[#0c302b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isSubmitting}
        type="submit"
      >
        {isSubmitting ? "Please wait..." : isSignUp ? "Create account" : "Sign in"}
      </button>

      <p className="text-center text-sm text-ink/65">
        {isSignUp ? "Already have an account?" : "New to MedicalTrack?"}{" "}
        <Link
          className="font-semibold text-pine underline decoration-pine/30 underline-offset-4 hover:decoration-pine"
          href={isSignUp ? "/sign-in" : "/sign-up"}
        >
          {isSignUp ? "Sign in" : "Create an account"}
        </Link>
      </p>

      {!isSignUp && devQuickLogin && (
        <div className="mt-5 rounded-2xl border border-dashed border-amber-300 bg-amber-50/60 p-4 space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-900">
            Local Dev Quick Login (Temporary)
          </p>
          <p className="text-xs text-amber-900/90">
            One-click sign-in using your local seeded Supabase credentials:
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              disabled={devRoleBusy !== null || isSubmitting}
              onClick={() => handleDevQuickLogin("learner")}
              className="rounded-lg border border-line bg-white px-3 py-2 text-left text-xs font-medium text-ink hover:border-pine/40 disabled:opacity-50"
            >
              <span className="block font-semibold">
                {devRoleBusy === "learner" ? "Signing in..." : "1-Click Normal User"}
              </span>
              <span className="block truncate text-[11px] text-ink/55">
                {devQuickLogin.learnerEmail}
              </span>
            </button>
            <button
              type="button"
              disabled={devRoleBusy !== null || isSubmitting}
              onClick={() => handleDevQuickLogin("admin")}
              className="rounded-lg border border-line bg-white px-3 py-2 text-left text-xs font-medium text-ink hover:bg-paper disabled:opacity-50"
            >
              <span className="block font-semibold">
                {devRoleBusy === "admin" ? "Signing in..." : "1-Click Admin"}
              </span>
              <span className="block truncate text-[11px] text-ink/55">
                {devQuickLogin.adminEmail}
              </span>
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
