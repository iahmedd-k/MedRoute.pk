"use client";

import { useState } from "react";
import { CONTACT_EMAIL } from "@/components/marketing/site";

const roles = [
  "MBBS or BDS student",
  "House officer or graduate",
  "Postgraduate trainee",
  "International exam candidate",
  "Something else",
];

export function ContactForm() {
  const [sent, setSent] = useState(false);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const role = String(data.get("role") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();
    const body = `Name: ${name}\nEmail: ${email}\nRole: ${role}\n\n${message}`;
    const href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
      `MedicalTrack — ${role || "Message"}`,
    )}&body=${encodeURIComponent(body)}`;
    setSent(true);
    window.location.href = href;
  }

  return (
    <form onSubmit={onSubmit} className="rounded-xl border border-line bg-white p-5 sm:p-7">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-ink">
          Name
          <input
            name="name"
            required
            autoComplete="name"
            className="mt-1.5 w-full rounded-md border border-line bg-paper px-3 py-2.5 text-sm font-normal text-ink outline-none focus:border-pine"
          />
        </label>
        <label className="block text-sm font-medium text-ink">
          Email
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            className="mt-1.5 w-full rounded-md border border-line bg-paper px-3 py-2.5 text-sm font-normal text-ink outline-none focus:border-pine"
          />
        </label>
      </div>
      <label className="mt-4 block text-sm font-medium text-ink">
        Where you are in training
        <select
          name="role"
          required
          defaultValue=""
          className="mt-1.5 w-full rounded-md border border-line bg-paper px-3 py-2.5 text-sm font-normal text-ink outline-none focus:border-pine"
        >
          <option value="" disabled>
            Choose one
          </option>
          {roles.map((role) => (
            <option key={role} value={role}>
              {role}
            </option>
          ))}
        </select>
      </label>
      <label className="mt-4 block text-sm font-medium text-ink">
        Message
        <textarea
          name="message"
          required
          rows={6}
          className="mt-1.5 w-full resize-y rounded-md border border-line bg-paper px-3 py-2.5 text-sm font-normal text-ink outline-none focus:border-pine"
        />
      </label>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="submit"
          className="inline-flex min-h-11 items-center justify-center rounded-md bg-pine px-4 text-sm font-semibold text-paper hover:bg-[#0c302b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine"
        >
          Open in your email app
        </button>
        <p className="max-w-xs text-xs leading-5 text-ink/55">
          This page stores nothing. It opens a draft to {CONTACT_EMAIL} on your own device.
        </p>
      </div>
      {sent ? (
        <p className="mt-4 text-sm text-pine" role="status">
          A draft is ready in your email app. Send it from there if the address looks right.
        </p>
      ) : null}
    </form>
  );
}
