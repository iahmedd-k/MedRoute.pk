import Link from "next/link";
import { AuthForm } from "@/features/auth/components/auth-form";

export default function SignUpPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-slate-50 px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
        <Link className="text-sm font-semibold text-teal-800" href="/">
          MedicalTrack
        </Link>
        <h1 className="mt-8 text-3xl font-semibold tracking-tight text-slate-950">Create your account</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Create a local account to continue to MedicalTrack.
        </p>
        <div className="mt-8">
          <AuthForm mode="sign-up" />
        </div>
        <p className="mt-7 border-t border-slate-100 pt-5 text-xs leading-5 text-slate-500">
          Local development only. Use a test email and a unique password; this is not production authentication.
        </p>
      </section>
    </main>
  );
}
