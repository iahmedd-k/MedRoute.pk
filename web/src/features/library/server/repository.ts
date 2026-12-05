import "server-only";

import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import {
  acceptedLibraryFileTypes,
  createLibraryItemInputSchema,
  libraryItemSchema,
  updateLibraryContentInputSchema,
  type CreateLibraryItemInput,
  type LibraryItem,
  type UpdateLibraryContentInput,
} from "../model";

type LibraryClient = SupabaseClient<Database>;
type LibraryRow = Database["public"]["Tables"]["library_items"]["Row"];

const uuidSchema = z.string().uuid();

export class LibraryItemNotFoundError extends Error {
  constructor(id: string) {
    super(`Library item "${id}" was not found.`);
    this.name = "LibraryItemNotFoundError";
  }
}

function mapLibraryItem(row: LibraryRow): LibraryItem {
  return libraryItemSchema.parse({
    id: row.id,
    ownerUserId: row.owner_user_id,
    planId: row.plan_id,
    itemType: row.item_type,
    title: row.title,
    subjectName: row.subject_name,
    contentText: row.content_text,
    resourceUrl: row.resource_url,
    storagePath: row.storage_path,
    fileName: row.file_name,
    mimeType: row.mime_type,
    fileSizeBytes: row.file_size_bytes,
    createdAtMs: row.created_at_ms,
    updatedAtMs: row.updated_at_ms,
  });
}

export async function createUploadedLibraryItem(
  supabase: LibraryClient,
  ownerUserId: string,
  rawInput: CreateLibraryItemInput,
  file: File,
): Promise<LibraryItem> {
  const validOwner = uuidSchema.parse(ownerUserId);
  const input = createLibraryItemInputSchema.parse(rawInput);
  const { validateLibraryFile } = await import("../model");
  const fileError = validateLibraryFile(file);
  if (fileError) throw new Error(fileError);
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-120) || "upload";
  const storagePath = `${validOwner}/${crypto.randomUUID()}-${safeName}`;
  const { error: uploadError } = await supabase.storage
    .from("study-library")
    .upload(storagePath, file, { contentType: file.type, upsert: false });
  if (uploadError) throw new Error(`Could not upload file: ${uploadError.message}`);
  const now = Date.now();
  const { data, error } = await supabase
    .from("library_items")
    .insert({
      owner_user_id: validOwner,
      plan_id: input.planId ?? null,
      item_type: file.type === "application/pdf" ? "pdf_ref" : "image",
      title: input.title,
      subject_name: input.subjectName ?? null,
      content_text: input.contentText ?? null,
      resource_url: input.resourceUrl ?? null,
      storage_path: storagePath,
      file_name: file.name.slice(0, 255),
      mime_type: file.type,
      file_size_bytes: file.size,
      created_at_ms: now,
      updated_at_ms: now,
    })
    .select("*")
    .single();
  if (error) {
    await supabase.storage.from("study-library").remove([storagePath]);
    throw new Error(`Could not save uploaded file: ${error.message}`);
  }
  return mapLibraryItem(data);
}

export async function listLibraryItems(
  supabase: LibraryClient,
  ownerUserId: string,
): Promise<LibraryItem[]> {
  const validOwner = uuidSchema.parse(ownerUserId);

  const { data, error } = await supabase
    .from("library_items")
    .select("*")
    .eq("owner_user_id", validOwner)
    .order("created_at_ms", { ascending: false });

  if (error) {
    throw new Error(`Could not load library items: ${error.message}`);
  }
  return data.map(mapLibraryItem);
}

export async function createLibraryItem(
  supabase: LibraryClient,
  ownerUserId: string,
  rawInput: CreateLibraryItemInput,
): Promise<LibraryItem> {
  const validOwner = uuidSchema.parse(ownerUserId);
  const input = createLibraryItemInputSchema.parse(rawInput);
  const now = Date.now();

  const { data, error } = await supabase
    .from("library_items")
    .insert({
      owner_user_id: validOwner,
      plan_id: input.planId ?? null,
      item_type: input.itemType,
      title: input.title,
      subject_name: input.subjectName ?? null,
      content_text: input.contentText ?? null,
      resource_url: input.resourceUrl ?? null,
      created_at_ms: now,
      updated_at_ms: now,
    })
    .select("*")
    .single();

  if (error) {
    throw new Error(`Could not save library item: ${error.message}`);
  }
  return mapLibraryItem(data);
}

export async function deleteLibraryItem(
  supabase: LibraryClient,
  ownerUserId: string,
  itemId: string,
): Promise<void> {
  const validOwner = uuidSchema.parse(ownerUserId);
  const validId = uuidSchema.parse(itemId);

  const { data: existing, error: lookupError } = await supabase
    .from("library_items")
    .select("id, storage_path")
    .eq("id", validId)
    .eq("owner_user_id", validOwner)
    .maybeSingle();
  if (lookupError) throw new Error(`Could not load library item: ${lookupError.message}`);
  if (!existing) throw new LibraryItemNotFoundError(validId);
  const { error } = await supabase
    .from("library_items")
    .delete()
    .eq("id", validId)
    .eq("owner_user_id", validOwner)
    .select("id");

  if (error) {
    throw new Error(`Could not delete library item: ${error.message}`);
  }
  if (existing.storage_path) {
    const { error: storageError } = await supabase.storage.from("study-library").remove([existing.storage_path]);
    if (storageError) throw new Error(`Library record was deleted, but its file could not be removed: ${storageError.message}`);
  }
}

export async function createLibraryFileUrl(
  supabase: LibraryClient,
  ownerUserId: string,
  itemId: string,
): Promise<string> {
  const validOwner = uuidSchema.parse(ownerUserId);
  const validId = uuidSchema.parse(itemId);
  const { data, error } = await supabase
    .from("library_items")
    .select("storage_path")
    .eq("id", validId)
    .eq("owner_user_id", validOwner)
    .maybeSingle();
  if (error) throw new Error(`Could not load library file: ${error.message}`);
  if (!data?.storage_path) throw new LibraryItemNotFoundError(validId);
  const { data: signed, error: signedError } = await supabase.storage
    .from("study-library")
    .createSignedUrl(data.storage_path, 60);
  if (signedError || !signed?.signedUrl) throw new Error(`Could not open library file: ${signedError?.message ?? "unknown error"}`);
  return signed.signedUrl;
}

export async function updateLibraryItemContent(
  supabase: LibraryClient,
  ownerUserId: string,
  itemId: string,
  rawInput: UpdateLibraryContentInput,
): Promise<LibraryItem> {
  const validOwner = uuidSchema.parse(ownerUserId);
  const validId = uuidSchema.parse(itemId);
  const input = updateLibraryContentInputSchema.parse(rawInput);

  const { data, error } = await supabase
    .from("library_items")
    .update({
      content_text: input.contentText,
      updated_at_ms: Date.now(),
    })
    .eq("id", validId)
    .eq("owner_user_id", validOwner)
    .select("*")
    .maybeSingle();

  if (error) {
    throw new Error(`Could not update library item: ${error.message}`);
  }
  if (!data) {
    throw new LibraryItemNotFoundError(validId);
  }
  return mapLibraryItem(data);
}

export async function getOwnedLibraryFile(
  supabase: LibraryClient,
  ownerUserId: string,
  itemId: string,
): Promise<{ id: string; title: string; mimeType: string; bytes: Buffer }> {
  const validOwner = uuidSchema.parse(ownerUserId);
  const validId = uuidSchema.parse(itemId);

  const { data, error } = await supabase
    .from("library_items")
    .select("id, title, storage_path, mime_type")
    .eq("id", validId)
    .eq("owner_user_id", validOwner)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load library file: ${error.message}`);
  }
  if (!data || !data.storage_path || !data.mime_type) {
    throw new LibraryItemNotFoundError(validId);
  }
  if (!acceptedLibraryFileTypes.includes(data.mime_type as (typeof acceptedLibraryFileTypes)[number])) {
    throw new Error("OCR supports PDF, JPEG, PNG, and WebP files only.");
  }

  const { data: blob, error: downloadError } = await supabase.storage
    .from("study-library")
    .download(data.storage_path);

  if (downloadError || !blob) {
    throw new Error(`Could not download library file for OCR: ${downloadError?.message ?? "unknown error"}`);
  }

  const arrayBuffer = await blob.arrayBuffer();
  return {
    id: data.id,
    title: data.title,
    mimeType: data.mime_type,
    bytes: Buffer.from(arrayBuffer),
  };
}
