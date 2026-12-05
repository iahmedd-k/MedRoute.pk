"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

interface AccountSettingsPanelProps {
  email: string | null;
}

export function AccountSettingsPanel({ email }: AccountSettingsPanelProps) {
  const router = useRouter();
  const [confirmation, setConfirmation] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function handleDelete(event: FormEvent) {
    event.preventDefault();
    setDeleteError(null);
    setDeleting(true);

    try {
      const response = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation }),
      });
      const payload = (await response.json()) as { deleted?: boolean; error?: string };
      if (!response.ok || !payload.deleted) {
        setDeleteError(payload.error ?? "Could not delete account.");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setDeleteError("Network error while deleting account.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="mt-8 space-y-6">
      <section className="rounded-2xl border border-slate-200 p-5">
        <h2 className="text-base font-semibold text-slate-950">Export your data</h2>
        <p className="mt-1 text-sm text-slate-600">
          Download a JSON copy of your profile, study plans, availability blocks, and sessions
          {email ? ` (${email})` : ""}.
        </p>
        <a
          href="/api/account/export"
          download="medicaltrack-export.json"
          className="mt-4 inline-block rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Download JSON export
        </a>
      </section>

      <section className="rounded-2xl border border-rose-200 bg-rose-50/40 p-5">
        <h2 className="text-base font-semibold text-rose-950">Delete account</h2>
        <p className="mt-1 text-sm text-rose-900">
          This permanently deletes your MedicalTrack account and all associated plans, blocks, and
          sessions. This action cannot be undone.
        </p>
        <form onSubmit={handleDelete} className="mt-4 space-y-3">
          <div>
            <label htmlFor="delete-confirm" className="block text-xs font-medium text-rose-950">
              Type <span className="font-mono font-bold">DELETE</span> to confirm
            </label>
            <input
              id="delete-confirm"
              type="text"
              required
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              placeholder="DELETE"
              className="mt-1 w-full max-w-xs rounded-lg border border-rose-300 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>
          {deleteError && <p className="text-xs font-medium text-rose-700">{deleteError}</p>}
          <button
            type="submit"
            disabled={deleting || confirmation !== "DELETE"}
            className="rounded-lg bg-rose-700 px-4 py-2 text-sm font-medium text-white hover:bg-rose-800 disabled:opacity-50"
          >
            {deleting ? "Deleting..." : "Permanently delete account"}
          </button>
        </form>
      </section>
    </div>
  );
}
