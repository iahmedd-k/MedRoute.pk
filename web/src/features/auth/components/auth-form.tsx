"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { signInInputSchema, signUpInputSchema } from "../model";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type AuthFormProps = {
  mode: "sign-in" | "sign-up";
};

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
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

  return (
    <form className="space-y-5" onSubmit={handleSubmit} noValidate>
      {isSignUp && (
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700" htmlFor="name">
            Name
          </label>
          <input
            autoComplete="name"
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-950 outline-none transition focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
            id="name"
            maxLength={100}
            onChange={(event) => setName(event.target.value)}
            required
            value={name}
          />
        </div>
      )}

      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700" htmlFor="email">
          Email
        </label>
        <input
          autoComplete="email"
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-950 outline-none transition focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
          id="email"
          onChange={(event) => setEmail(event.target.value)}
          required
          type="email"
          value={email}
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700" htmlFor="password">
          Password
        </label>
        <input
          autoComplete={isSignUp ? "new-password" : "current-password"}
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-950 outline-none transition focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
          id="password"
          maxLength={128}
          minLength={isSignUp ? 8 : 1}
          onChange={(event) => setPassword(event.target.value)}
          required
          type="password"
          value={password}
        />
        {isSignUp && <p className="mt-2 text-xs text-slate-500">Use at least 8 characters.</p>}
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
        <p className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900" role="status">
          {successMessage}
        </p>
      )}

      <button
        className="w-full rounded-xl bg-teal-800 px-4 py-3 font-semibold text-white transition hover:bg-teal-900 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isSubmitting}
        type="submit"
      >
        {isSubmitting ? "Please wait..." : isSignUp ? "Create account" : "Sign in"}
      </button>

      <p className="text-center text-sm text-slate-600">
        {isSignUp ? "Already have an account?" : "New to MedicalTrack?"}{" "}
        <Link
          className="font-semibold text-teal-800 underline-offset-4 hover:underline"
          href={isSignUp ? "/sign-in" : "/sign-up"}
        >
          {isSignUp ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </form>
  );
}
