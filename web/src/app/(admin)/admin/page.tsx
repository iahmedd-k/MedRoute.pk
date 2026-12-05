import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { getAuthenticatedUser } from "@/features/auth/server/session";
import { AdminGovernancePanel } from "@/features/admin/components/admin-governance-panel";
import {
  isAdminEmail,
  listAdminGovernanceQueue,
} from "@/features/admin/server/repository";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center bg-slate-50 px-5 py-12">
          <p className="text-sm text-slate-600">Checking administrator access...</p>
        </main>
      }
    >
      <AuthenticatedAdmin />
    </Suspense>
  );
}

async function AuthenticatedAdmin() {
  await connection();
  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) {
    redirect("/sign-in");
  }

  if (!isAdminEmail(user.email)) {
    return (
      <main className="flex flex-1 items-center justify-center bg-slate-50 px-5 py-12">
        <section className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-semibold text-slate-950">
            Administrator access required
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Your account is not in the configured <span className="font-mono">ADMIN_EMAILS</span>{" "}
            allowlist.
          </p>
          <Link
            href="/dashboard"
            className="mt-5 inline-block rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Back to Planner
          </Link>
        </section>
      </main>
    );
  }

  const adminClient = createSupabaseAdminClient();
  const records = await listAdminGovernanceQueue(adminClient);

  return (
    <main className="flex flex-1 justify-center bg-slate-50 px-5 py-12">
      <section className="w-full max-w-4xl rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-teal-800">MedicalTrack · Admin</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
              Content Governance Review
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/explore"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              View Explore
            </Link>
            <Link
              href="/dashboard"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Planner
            </Link>
            <SignOutButton />
          </div>
        </header>
        <AdminGovernancePanel
          reviewerEmail={user.email ?? "admin"}
          initialRecords={records}
        />
      </section>
    </main>
  );
}
