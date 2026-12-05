import "server-only";

import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import {
  createRevisionInputSchema,
  revisionItemSchema,
  updateRevisionInputSchema,
  type CreateRevisionInput,
  type RevisionItem,
  type UpdateRevisionInput,
} from "../model";

type RevisionClient = SupabaseClient<Database>;
type RevisionRow = Database["public"]["Tables"]["revision_items"]["Row"];

const uuidSchema = z.string().uuid();

export class RevisionItemNotFoundError extends Error {
  constructor(id: string) {
    super(`Revision item "${id}" was not found.`);
    this.name = "RevisionItemNotFoundError";
  }
}

function mapRevisionItem(row: RevisionRow): RevisionItem {
  return revisionItemSchema.parse({
    id: row.id,
    ownerUserId: row.owner_user_id,
    planId: row.plan_id,
    sourceSessionId: row.source_session_id,
    title: row.title,
    reason: row.reason,
    confidenceRating: row.confidence_rating,
    status: row.status,
    dueDate: row.due_date,
    createdAtMs: row.created_at_ms,
    updatedAtMs: row.updated_at_ms,
  });
}

export async function listRevisionItems(
  supabase: RevisionClient,
  ownerUserId: string,
  planId: string,
): Promise<RevisionItem[]> {
  const validOwner = uuidSchema.parse(ownerUserId);
  const validPlan = uuidSchema.parse(planId);

  const { data, error } = await supabase
    .from("revision_items")
    .select("*")
    .eq("owner_user_id", validOwner)
    .eq("plan_id", validPlan)
    .order("created_at_ms", { ascending: false });

  if (error) {
    throw new Error(`Could not load revision items: ${error.message}`);
  }
  return data.map(mapRevisionItem);
}

export async function createRevisionItem(
  supabase: RevisionClient,
  ownerUserId: string,
  rawInput: CreateRevisionInput,
): Promise<RevisionItem> {
  const validOwner = uuidSchema.parse(ownerUserId);
  const input = createRevisionInputSchema.parse(rawInput);
  const now = Date.now();

  const { data, error } = await supabase
    .from("revision_items")
    .insert({
      owner_user_id: validOwner,
      plan_id: input.planId,
      source_session_id: input.sourceSessionId ?? null,
      title: input.title,
      reason: input.reason,
      confidence_rating: input.confidenceRating ?? null,
      status: "pending",
      due_date: input.dueDate ?? null,
      created_at_ms: now,
      updated_at_ms: now,
    })
    .select("*")
    .single();

  if (error) {
    throw new Error(`Could not create revision item: ${error.message}`);
  }
  return mapRevisionItem(data);
}

export async function updateRevisionItemStatus(
  supabase: RevisionClient,
  ownerUserId: string,
  itemId: string,
  rawInput: UpdateRevisionInput,
): Promise<RevisionItem> {
  const validOwner = uuidSchema.parse(ownerUserId);
  const validId = uuidSchema.parse(itemId);
  const input = updateRevisionInputSchema.parse(rawInput);

  const { data, error } = await supabase
    .from("revision_items")
    .update({
      status: input.status,
      ...(input.confidenceRating !== undefined
        ? { confidence_rating: input.confidenceRating }
        : {}),
      updated_at_ms: Date.now(),
    })
    .eq("id", validId)
    .eq("owner_user_id", validOwner)
    .select("*")
    .maybeSingle();

  if (error) {
    throw new Error(`Could not update revision item: ${error.message}`);
  }
  if (!data) {
    throw new RevisionItemNotFoundError(validId);
  }
  return mapRevisionItem(data);
}
