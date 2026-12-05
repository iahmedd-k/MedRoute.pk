"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export interface AdminQueueItem {
  id: string;
  entityType: "source" | "exam";
  title: string;
  subtitle: string;
  sourceType: string;
  publicationStatus: string;
  sourceUrl: string;
  reviewedBy: string | null;
}

interface AdminGovernancePanelProps {
  reviewerEmail: string;
  initialRecords: AdminQueueItem[];
}

export function AdminGovernancePanel({
  reviewerEmail,
  initialRecords,
}: AdminGovernancePanelProps) {
  const router = useRouter();
  const [records, setRecords] = useState<AdminQueueItem[]>(initialRecords);
  const [importJson, setImportJson] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleImport(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(importJson);
    } catch {
      setError("Import payload must be valid JSON.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/admin/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsedJson),
      });
      const payload = (await response.json()) as {
        summary?: { sourcesCount: number; examsCount: number; topicsCount: number };
        error?: string;
      };
      if (!response.ok || !payload.summary) {
        setError(payload.error ?? "Could not import draft batch.");
        return;
      }
      setMessage(
        `Imported as draft: ${payload.summary.sourcesCount} source(s), ${payload.summary.examsCount} exam(s), ${payload.summary.topicsCount} topic(s).`,
      );
      setImportJson("");
      router.refresh();
    } catch {
      setError("Network error during draft import.");
    } finally {
      setBusy(false);
    }
  }

  async function handleReview(
    item: AdminQueueItem,
    action: "approved" | "rejected" | "archived",
  ) {
    setError(null);
    setMessage(null);
    setBusy(true);

    try {
      const response = await fetch("/api/admin/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entityType: item.entityType,
          entityId: item.id,
          action,
          reviewerName: reviewerEmail,
        }),
      });
      const payload = (await response.json()) as {
        publicationStatus?: string;
        error?: string;
      };
      if (!response.ok || !payload.publicationStatus) {
        setError(payload.error ?? "Could not update publication status.");
        return;
      }
      setRecords((prev) =>
        prev.map((rec) =>
          rec.id === item.id
            ? {
                ...rec,
                publicationStatus: payload.publicationStatus!,
                reviewedBy: reviewerEmail,
              }
            : rec,
        ),
      );
      setMessage(`Updated "${item.title}" to ${payload.publicationStatus}.`);
    } catch {
      setError("Network error while updating publication status.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-8 space-y-8">
      {/* Draft batch import */}
      <form onSubmit={handleImport} className="rounded-2xl border border-slate-200 p-5 space-y-3">
        <h2 className="text-base font-semibold text-slate-950">
          Import draft governance batch (JSON)
        </h2>
        <p className="text-xs text-slate-600">
          All imported sources, exams, and topics enter as <span className="font-mono">draft</span>{" "}
          and remain hidden from <span className="font-mono">/explore</span> until approved below.
        </p>
        <textarea
          rows={5}
          required
          value={importJson}
          onChange={(e) => setImportJson(e.target.value)}
          placeholder='{"sources":[...],"exams":[...],"topics":[...]}'
          className="w-full rounded-lg border border-slate-300 p-3 font-mono text-xs text-slate-900"
        />
        {error && <p className="text-xs font-medium text-rose-700">{error}</p>}
        {message && <p className="text-xs font-medium text-teal-800">{message}</p>}
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {busy ? "Working..." : "Import as draft"}
        </button>
      </form>

      {/* Review queue */}
      <section>
        <h2 className="text-base font-semibold text-slate-950">
          Governance queue ({records.length})
        </h2>
        {records.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
            No governance records imported yet.
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {records.map((item) => (
              <li
                key={`${item.entityType}-${item.id}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4 text-sm"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                      {item.entityType}
                    </span>
                    <span className="rounded-full bg-teal-50 px-2 py-0.5 font-medium text-teal-900">
                      {item.publicationStatus}
                    </span>
                    <span className="text-slate-500">{item.sourceType}</span>
                  </div>
                  <p className="mt-1.5 font-semibold text-slate-950">{item.title}</p>
                  <p className="text-xs text-slate-500">
                    {item.subtitle} ·{" "}
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-teal-800 hover:underline"
                    >
                      Source ↗
                    </a>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy || item.sourceType === "unverified"}
                    onClick={() => handleReview(item, "approved")}
                    className="rounded-lg bg-teal-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-900 disabled:opacity-40"
                  >
                    Approve &amp; Publish
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleReview(item, "rejected")}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                  >
                    Return to Draft
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleReview(item, "archived")}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                  >
                    Archive
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
