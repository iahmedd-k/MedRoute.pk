"use client";

import { useState } from "react";

export function EmailDigestButton() {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: "ok" | "err"; message: string } | null>(null);

  async function handleSend() {
    setBusy(true);
    setStatus(null);
    try {
      const response = await fetch("/api/alerts/email", { method: "POST" });
      const payload = (await response.json()) as {
        sent?: boolean;
        to?: string;
        error?: string;
      };
      if (!response.ok || !payload.sent) {
        setStatus({
          kind: "err",
          message: payload.error ?? "Could not send email digest.",
        });
        return;
      }
      setStatus({
        kind: "ok",
        message: `Digest sent to ${payload.to ?? "your email"}.`,
      });
    } catch {
      setStatus({
        kind: "err",
        message: "Network error while sending email digest.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={busy}
        onClick={handleSend}
        className="rounded-lg border border-teal-300 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-900 hover:bg-teal-100 disabled:opacity-50"
      >
        {busy ? "Sending..." : "Email alerts digest"}
      </button>
      {status && (
        <span
          className={`text-xs font-medium ${
            status.kind === "ok" ? "text-teal-800" : "text-rose-700"
          }`}
        >
          {status.message}
        </span>
      )}
    </div>
  );
}
