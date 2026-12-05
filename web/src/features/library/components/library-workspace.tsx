"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  searchSelectedStudyText,
  type StudyAiAction,
} from "@/features/study-ai/model";
import {
  filterLibraryItems,
  validateLibraryFile,
  type LibraryItem,
  type LibraryItemType,
} from "../model";

interface LibraryWorkspaceProps {
  planId: string | null;
  initialItems: LibraryItem[];
  onSelectForAi?: (context: {
    title: string;
    excerpt: string;
    action?: StudyAiAction;
    question?: string;
  }) => void;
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
  onSelectForAi,
}: LibraryWorkspaceProps) {
  const [items, setItems] = useState<LibraryItem[]>(initialItems);
  const [query, setQuery] = useState("");
  const [filterType, setFilterType] = useState<LibraryItemType | "all">("all");

  // OCR & extracted-text correction state
  const [ocrBusyId, setOcrBusyId] = useState<string | null>(null);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState("");
  const [ocrDisclaimer, setOcrDisclaimer] = useState<string | null>(null);
  const [previewItemId, setPreviewItemId] = useState<string | null>(null);

  // Permitted selected-file search state
  const [searchItemId, setSearchItemId] = useState<string>("");
  const [fileSearchQuery, setFileSearchQuery] = useState("");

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

  const searchableItems = useMemo(
    () => items.filter((item) => Boolean(item.contentText && item.contentText.trim().length > 0)),
    [items],
  );

  const selectedSearchItem = useMemo(
    () => searchableItems.find((item) => item.id === searchItemId) ?? searchableItems[0] ?? null,
    [searchableItems, searchItemId],
  );

  const fileSearchMatches = useMemo(() => {
    if (!selectedSearchItem?.contentText || !fileSearchQuery.trim()) {
      return [];
    }
    return searchSelectedStudyText(selectedSearchItem.contentText, fileSearchQuery);
  }, [selectedSearchItem, fileSearchQuery]);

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
        ? await (() => {
            const fileErr = validateLibraryFile(file);
            if (fileErr) {
              throw new Error(fileErr);
            }
            const form = new FormData();
            Object.entries(values).forEach(([key, value]) => {
              if (value !== null && value !== undefined) {
                form.append(key, value);
              }
            });
            form.append("file", file);
            return fetch("/api/library", { method: "POST", body: form });
          })()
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
      if (editingItemId === id) {
        setEditingItemId(null);
        setDraftText("");
      }
    } catch {
      setError("Network error while deleting item.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRunOcr(item: LibraryItem) {
    setError(null);
    setOcrBusyId(item.id);
    try {
      const response = await fetch("/api/study-ai/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId: item.id }),
      });
      const payload = (await response.json()) as {
        extractedText?: string;
        disclaimer?: string;
        error?: string;
      };
      if (!response.ok || !payload.extractedText) {
        setError(payload.error ?? "Could not extract text from this file.");
        return;
      }
      setEditingItemId(item.id);
      setDraftText(payload.extractedText);
      setOcrDisclaimer(payload.disclaimer ?? null);
    } catch {
      setError("Network error while running OCR.");
    } finally {
      setOcrBusyId(null);
    }
  }

  async function handleSaveCorrectedText(itemId: string) {
    setError(null);
    setBusy(true);
    try {
      const response = await fetch(`/api/library/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentText: draftText.trim() || null }),
      });
      const payload = (await response.json()) as { item?: LibraryItem; error?: string };
      if (!response.ok || !payload.item) {
        setError(payload.error ?? "Could not save corrected text.");
        return;
      }
      setItems((prev) => prev.map((entry) => (entry.id === itemId ? payload.item! : entry)));
      setEditingItemId(null);
      setDraftText("");
    } catch {
      setError("Network error while saving corrected text.");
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
          <label htmlFor="lib-file" className="block text-xs font-medium text-slate-700">
            PDF or study image (optional, max 10 MB)
          </label>
          <input
            id="lib-file"
            type="file"
            accept="application/pdf,image/jpeg,image/png,image/webp"
            capture="environment"
            onChange={(e) => {
              const picked = e.target.files?.[0] ?? null;
              if (picked) {
                const fileErr = validateLibraryFile(picked);
                if (fileErr) {
                  setError(fileErr);
                  setFile(null);
                  e.target.value = "";
                  return;
                }
              }
              setError(null);
              setFile(picked);
            }}
            className="mt-1 block w-full text-sm"
          />
          {file && (
            <p className="mt-1 text-xs text-slate-600">
              Selected: <span className="font-medium">{file.name}</span> (
              {Math.max(1, Math.round(file.size / 1024))} KB){" "}
              <button
                type="button"
                onClick={() => setFile(null)}
                className="ml-2 text-rose-700 hover:underline"
              >
                Remove
              </button>
            </p>
          )}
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
                <>
                  <a
                    href={`/api/library/${item.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 ml-3 inline-block text-xs font-semibold text-teal-800 hover:underline"
                  >
                    Open private file ↗
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewItemId((prev) => (prev === item.id ? null : item.id))
                    }
                    className="mt-2 ml-3 inline-block text-xs font-semibold text-slate-700 hover:underline"
                  >
                    {previewItemId === item.id ? "Hide preview" : "Preview"}
                  </button>
                </>
              )}
              {item.storagePath && previewItemId === item.id && (
                <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
                  {item.mimeType === "application/pdf" ? (
                    <iframe
                      title={item.title}
                      src={`/api/library/${item.id}`}
                      className="h-80 w-full rounded-lg bg-white"
                    />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`/api/library/${item.id}`}
                      alt={item.title}
                      className="max-h-80 w-auto rounded-lg object-contain"
                    />
                  )}
                </div>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-3">
                {item.storagePath && (
                  <button
                    type="button"
                    disabled={ocrBusyId === item.id || busy}
                    onClick={() => handleRunOcr(item)}
                    className="rounded-lg border border-teal-300 bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-900 hover:bg-teal-100 disabled:opacity-50"
                  >
                    {ocrBusyId === item.id ? "Extracting text..." : "Extract text (OCR)"}
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setEditingItemId(item.id);
                    setDraftText(item.contentText ?? "");
                    setOcrDisclaimer(null);
                  }}
                  className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  {item.contentText ? "Edit text" : "Add / correct text"}
                </button>
                {item.contentText && onSelectForAi && (
                  <button
                    type="button"
                    onClick={() =>
                      onSelectForAi({
                        title: item.title,
                        excerpt: item.contentText ?? "",
                      })
                    }
                    className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-teal-800 hover:bg-teal-50"
                  >
                    Use in Study AI
                  </button>
                )}
              </div>
              {editingItemId === item.id && (
                <div className="mt-3 space-y-2 rounded-xl border border-teal-200 bg-teal-50/40 p-3">
                  <label
                    htmlFor={`edit-text-${item.id}`}
                    className="block text-xs font-medium text-slate-800"
                  >
                    Review and correct extracted / saved text before saving
                  </label>
                  <textarea
                    id={`edit-text-${item.id}`}
                    rows={5}
                    maxLength={20000}
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  />
                  {ocrDisclaimer && (
                    <p className="text-[11px] text-slate-500">{ocrDisclaimer}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleSaveCorrectedText(item.id)}
                      className="rounded-lg bg-teal-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-900 disabled:opacity-50"
                    >
                      {busy ? "Saving..." : "Save corrected text"}
                    </button>
                    {onSelectForAi && draftText.trim().length >= 10 && (
                      <button
                        type="button"
                        onClick={() =>
                          onSelectForAi({
                            title: item.title,
                            excerpt: draftText,
                          })
                        }
                        className="rounded-lg border border-teal-300 bg-white px-3 py-1.5 text-xs font-medium text-teal-900 hover:bg-teal-50"
                      >
                        Use in Study AI
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setEditingItemId(null);
                        setDraftText("");
                        setOcrDisclaimer(null);
                      }}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* Permitted selected-file search */}
      <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 space-y-3">
        <div>
          <h2 className="text-base font-semibold text-slate-950">
            Search inside a selected file
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Searches only the single saved or OCR-extracted library item you select below.
          </p>
        </div>
        {searchableItems.length === 0 ? (
          <p className="text-xs text-slate-500">
            Save a note or run OCR on an uploaded PDF/image above to search within its text.
          </p>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="search-file-select" className="block text-xs font-medium text-slate-700">
                  Selected library file / note
                </label>
                <select
                  id="search-file-select"
                  value={selectedSearchItem?.id ?? ""}
                  onChange={(e) => setSearchItemId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  {searchableItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="search-file-query" className="block text-xs font-medium text-slate-700">
                  Search terms inside selected file
                </label>
                <input
                  id="search-file-query"
                  type="search"
                  value={fileSearchQuery}
                  onChange={(e) => setFileSearchQuery(e.target.value)}
                  placeholder="e.g. NKCC2 loop diuretic"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                />
              </div>
            </div>
            {fileSearchQuery.trim() && (
              <div className="space-y-2">
                {fileSearchMatches.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No matching passages found in {selectedSearchItem?.title}.
                  </p>
                ) : (
                  <>
                    <ul className="space-y-2">
                      {fileSearchMatches.map((match) => (
                        <li
                          key={match.lineNumber}
                          className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700"
                        >
                          <span className="font-semibold text-teal-800">
                            Line {match.lineNumber}:
                          </span>{" "}
                          {match.excerpt}
                        </li>
                      ))}
                    </ul>
                    {onSelectForAi && selectedSearchItem && (
                      <button
                        type="button"
                        onClick={() =>
                          onSelectForAi({
                            title: selectedSearchItem.title,
                            excerpt: fileSearchMatches
                              .map((m) => `[Line ${m.lineNumber}] ${m.excerpt}`)
                              .join("\n\n"),
                            action: "search_selected_file",
                            question: fileSearchQuery.trim(),
                          })
                        }
                        className="rounded-lg bg-teal-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-900"
                      >
                        Send matching passages to Study AI
                      </button>
                    )}
                  </>
                )}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
