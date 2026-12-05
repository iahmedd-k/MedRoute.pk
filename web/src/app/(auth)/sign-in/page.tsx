import { Suspense } from "react";
import { AuthForm } from "@/features/auth/components/auth-form";
import { AuthShell } from "@/features/auth/components/auth-shell";

export default function SignInPage() {
  const devQuickLogin =
    process.env.NODE_ENV === "development"
      ? {
          learnerEmail:
            process.env.SEED_USER_EMAIL?.trim() || "dev.learner@medicaltrack.local",
          adminEmail:
            process.env.SEED_ADMIN_EMAIL?.trim() || "dev.admin@medicaltrack.local",
        }
      : null;

  return (
    <AuthShell
      mode="sign-in"
      title="Welcome back"
      subtitle="Sign in to continue your study plan and duty schedule."
      footerNote="Your account is managed securely by Supabase Auth."
    >
      <Suspense fallback={<p className="text-sm text-ink/60">Loading sign-in…</p>}>
        <AuthForm mode="sign-in" devQuickLogin={devQuickLogin} />
      </Suspense>
    </AuthShell>
  );
}
