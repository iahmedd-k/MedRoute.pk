import "server-only";

import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import {
  createLibraryItemInputSchema,
  libraryItemSchema,
  type CreateLibraryItemInput,
  type LibraryItem,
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
    createdAtMs: row.created_at_ms,
    updatedAtMs: row.updated_at_ms,
  });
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

  const { data, error } = await supabase
    .from("library_items")
    .delete()
    .eq("id", validId)
    .eq("owner_user_id", validOwner)
    .select("id")
    .maybeSingle();

  if (error) {
    throw new Error(`Could not delete library item: ${error.message}`);
  }
  if (!data) {
    throw new LibraryItemNotFoundError(validId);
  }
}
