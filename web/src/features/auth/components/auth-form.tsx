"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { signInInputSchema, signUpInputSchema } from "../model";
import { authClient } from "../client/auth-client";

type AuthFormProps = {
  mode: "sign-in" | "sign-up";
};

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSignUp = mode === "sign-up";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (isSignUp) {
      const input = signUpInputSchema.safeParse({ name, email, password });
      if (!input.success) {
        setErrorMessage(input.error.issues[0]?.message ?? "Check the information and try again.");
        return;
      }

      setIsSubmitting(true);
      try {
        const result = await authClient.signUp.email(input.data);
        if (result.error) {
          setErrorMessage(result.error.message ?? "We could not create the account. Check the details and try again.");
          return;
        }
      } catch {
        setErrorMessage("We could not reach the local sign-up service. Check that the app is running and try again.");
        return;
      } finally {
        setIsSubmitting(false);
      }
    } else {
      const input = signInInputSchema.safeParse({ email, password });
      if (!input.success) {
        setErrorMessage(input.error.issues[0]?.message ?? "Check the information and try again.");
        return;
      }

      setIsSubmitting(true);
      try {
        const result = await authClient.signIn.email(input.data);
        if (result.error) {
          setErrorMessage(result.error.message ?? "We could not sign in. Check your email and password.");
          return;
        }
      } catch {
        setErrorMessage("We could not reach the local sign-in service. Check that the app is running and try again.");
        return;
      } finally {
        setIsSubmitting(false);
      }
    }

    router.replace("/dashboard");
    router.refresh();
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

      <button
        className="w-full rounded-xl bg-teal-800 px-4 py-3 font-semibold text-white transition hover:bg-teal-900 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isSubmitting}
        type="submit"
      >
        {isSubmitting ? "Please wait..." : isSignUp ? "Create local account" : "Sign in"}
      </button>

      <p className="text-center text-sm text-slate-600">
        {isSignUp ? "Already have a local account?" : "New to MedicalTrack?"}{" "}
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
