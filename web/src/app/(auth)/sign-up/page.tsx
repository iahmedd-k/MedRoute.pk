import { Suspense } from "react";
import { AuthForm } from "@/features/auth/components/auth-form";
import { AuthShell } from "@/features/auth/components/auth-shell";

export default function SignUpPage() {
  return (
    <AuthShell
      mode="sign-up"
      title="Create your account"
      subtitle="Create an account to begin planning with MedicalTrack."
      footerNote="We may ask you to confirm your email before you can sign in."
    >
      <Suspense fallback={<p className="text-sm text-ink/60">Loading sign-up…</p>}>
        <AuthForm mode="sign-up" />
      </Suspense>
    </AuthShell>
  );
}
