"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  filterLibraryItems,
  type LibraryItem,
  type LibraryItemType,
} from "../model";

interface LibraryWorkspaceProps {
  planId: string | null;
  initialItems: LibraryItem[];
}

const TYPE_LABELS: Record<LibraryItemType, string> = {
  note: "Study note",
  book: "Textbook / edition",
  link: "Web link",
  pdf_ref: "PDF / Drive ref",
  image: "Study image",
};

export function LibraryWorkspace({
  planId,
  initialItems,
}: LibraryWorkspaceProps) {
  const [items, setItems] = useState<LibraryItem[]>(initialItems);
  const [query, setQuery] = useState("");
  const [filterType, setFilterType] = useState<LibraryItemType | "all">("all");

  // Form state
  const [itemType, setItemType] = useState<LibraryItemType>("note");
  const [title, setTitle] = useState("");
  const [subjectName, setSubjectName] = useState("");
  const [contentText, setContentText] = useState("");
  const [resourceUrl, setResourceUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const visibleItems = useMemo(
    () => filterLibraryItems(items, query, filterType),
    [items, query, filterType],
  );

  async function handleAdd(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);

    try {
      const values = {
          planId,
          itemType,
          title,
          subjectName: subjectName.trim() || null,
          contentText: contentText.trim() || null,
          resourceUrl: resourceUrl.trim() || null,
      };
      const response = file
        ? await (() => { const form = new FormData(); Object.entries(values).forEach(([key, value]) => form.append(key, value ?? "")); form.append("file", file); return fetch("/api/library", { method: "POST", body: form }); })()
        : await fetch("/api/library", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      const payload = (await response.json()) as { item?: LibraryItem; error?: string };
      if (!response.ok || !payload.item) {
        setError(payload.error ?? "Could not save item.");
        return;
      }
      setItems((prev) => [payload.item!, ...prev]);
      setTitle("");
      setSubjectName("");
      setContentText("");
      setResourceUrl("");
      setFile(null);
    } catch {
      setError("Network error while saving library item.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    setBusy(true);
    try {
      const response = await fetch(`/api/library/${id}`, { method: "DELETE" });
      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        setError(payload.error ?? "Could not delete item.");
        return;
      }
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setError("Network error while deleting item.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-8 space-y-6">
      <form onSubmit={handleAdd} className="rounded-2xl border border-slate-200 p-5 space-y-4">
        <h2 className="text-base font-semibold text-slate-950">
          Save personal note, book, or link
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="lib-type" className="block text-xs font-medium text-slate-700">
              Type
            </label>
            <select
              id="lib-type"
              value={itemType}
              onChange={(e) => setItemType(e.target.value as LibraryItemType)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            >
              {Object.entries(TYPE_LABELS).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="lib-title" className="block text-xs font-medium text-slate-700">
              Title
            </label>
            <input
              id="lib-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. First Aid p. 112–130 or Brachial Plexus"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="lib-subject" className="block text-xs font-medium text-slate-700">
              Subject (optional)
            </label>
            <input
              id="lib-subject"
              type="text"
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              placeholder="e.g. Anatomy"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="lib-notes" className="block text-xs font-medium text-slate-700">
              Notes / key points (optional)
            </label>
            <textarea
              id="lib-notes"
              rows={2}
              value={contentText}
              onChange={(e) => setContentText(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="lib-url" className="block text-xs font-medium text-slate-700">
              Resource URL (optional)
            </label>
            <input
              id="lib-url"
              type="url"
              value={resourceUrl}
              onChange={(e) => setResourceUrl(e.target.value)}
              placeholder="https://..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>
        </div>
        <div>
          <label htmlFor="lib-file" className="block text-xs font-medium text-slate-700">PDF or study image (optional, max 10 MB)</label>
          <input id="lib-file" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" capture="environment" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="mt-1 block w-full text-sm" />
        </div>

        {error && <p className="text-xs font-medium text-rose-700">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-teal-800 px-4 py-2 text-sm font-medium text-white hover:bg-teal-900 disabled:opacity-50"
        >
          {busy ? "Saving..." : "Save to library"}
        </button>
      </form>

      {/* Search & filter */}
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          aria-label="Search library"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search notes, books, subjects..."
          className="flex-1 min-w-48 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
        />
        <select
          aria-label="Filter by type"
          value={filterType}
          onChange={(e) => setFilterType(e.target.value as LibraryItemType | "all")}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
        >
          <option value="all">All types</option>
          {Object.entries(TYPE_LABELS).map(([val, label]) => (
            <option key={val} value={val}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {/* Items */}
      {visibleItems.length === 0 ? (
        <p className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
          No library items match your current filter.
        </p>
      ) : (
        <ul className="space-y-3">
          {visibleItems.map((item) => (
            <li
              key={item.id}
              className="rounded-2xl border border-slate-200 p-4 text-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                    {TYPE_LABELS[item.itemType]}
                  </span>
                  {item.subjectName && (
                    <span className="ml-2 text-xs text-slate-500">{item.subjectName}</span>
                  )}
                  <h3 className="mt-1.5 font-semibold text-slate-950">{item.title}</h3>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDelete(item.id)}
                  className="text-xs font-medium text-rose-700 hover:underline disabled:opacity-50"
                >
                  Delete
                </button>
              </div>
              {item.contentText && (
                <p className="mt-2 whitespace-pre-line text-xs leading-5 text-slate-600">
                  {item.contentText}
                </p>
              )}
              {item.resourceUrl && (
                <a
                  href={item.resourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-block text-xs font-semibold text-teal-800 hover:underline"
                >
                  Open resource ↗
                </a>
              )}
              {item.storagePath && (
                <a href={`/api/library/${item.id}`} className="mt-2 ml-3 inline-block text-xs font-semibold text-teal-800 hover:underline">
                  Open private file ↗
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
