import { z } from "zod";

export const libraryItemTypeSchema = z.enum(["note", "book", "link", "pdf_ref", "image"]);

export const acceptedLibraryFileTypes = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;
export const maxLibraryFileSizeBytes = 10 * 1024 * 1024;

export function validateLibraryFile(file: { type: string; size: number }): string | null {
  if (!acceptedLibraryFileTypes.includes(file.type as (typeof acceptedLibraryFileTypes)[number])) {
    return "Upload a PDF, JPEG, PNG, or WebP file.";
  }
  if (file.size < 1 || file.size > maxLibraryFileSizeBytes) {
    return "Files must be smaller than 10 MB.";
  }
  return null;
}

const optionalHttpUrlSchema = z
  .string()
  .trim()
  .url("Enter a valid http(s) URL.")
  .refine(
    (u) => u.startsWith("https://") || u.startsWith("http://"),
    "URL must start with http:// or https://.",
  )
  .nullable()
  .optional();

export const createLibraryItemInputSchema = z.object({
  planId: z.string().uuid().nullable().optional(),
  itemType: libraryItemTypeSchema,
  title: z.string().trim().min(1, "Enter a title.").max(160),
  subjectName: z.string().trim().max(120).nullable().optional(),
  contentText: z.string().trim().max(5000).nullable().optional(),
  resourceUrl: optionalHttpUrlSchema,
});

export const libraryItemSchema = z.object({
  id: z.string().uuid(),
  ownerUserId: z.string().uuid(),
  planId: z.string().uuid().nullable(),
  itemType: libraryItemTypeSchema,
  title: z.string(),
  subjectName: z.string().nullable(),
  contentText: z.string().nullable(),
  resourceUrl: z.string().nullable(),
  storagePath: z.string().nullable(),
  fileName: z.string().nullable(),
  mimeType: z.string().nullable(),
  fileSizeBytes: z.number().int().nullable(),
  createdAtMs: z.number().int().nonnegative(),
  updatedAtMs: z.number().int().nonnegative(),
});

export type LibraryItemType = z.infer<typeof libraryItemTypeSchema>;

export const updateLibraryContentInputSchema = z.object({
  contentText: z
    .string()
    .trim()
    .max(20000, "Keep extracted or saved text under 20,000 characters.")
    .nullable(),
});

export type UpdateLibraryContentInput = z.infer<typeof updateLibraryContentInputSchema>;
export type CreateLibraryItemInput = z.infer<typeof createLibraryItemInputSchema>;
export type LibraryItem = z.infer<typeof libraryItemSchema>;

/**
 * Pure filter for personal library items by search text and optional type.
 */
export function filterLibraryItems(
  items: readonly LibraryItem[],
  query: string,
  itemType: LibraryItemType | "all" = "all",
): LibraryItem[] {
  const q = query.trim().toLowerCase();
  return items.filter((item) => {
    if (itemType !== "all" && item.itemType !== itemType) {
      return false;
    }
    if (!q) {
      return true;
    }
    const hay = `${item.title} ${item.subjectName ?? ""} ${item.contentText ?? ""}`.toLowerCase();
    return hay.includes(q);
  });
}
