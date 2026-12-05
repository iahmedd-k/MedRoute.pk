import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import { createUserTopicInputSchema, userTopicSchema, type CreateUserTopicInput, type UserTopic } from "../model";

export async function createUserTopic(supabase: SupabaseClient<Database>, userId: string, input: CreateUserTopicInput): Promise<UserTopic> {
  const value = createUserTopicInputSchema.parse(input); const now = Date.now();
  const { data, error } = await supabase.from("user_topics").insert({ owner_user_id: userId, plan_id: value.planId ?? null, title: value.title, subject_name: value.subjectName ?? null, estimated_minutes: value.estimatedMinutes ?? null, created_at_ms: now, updated_at_ms: now }).select("*").single();
  if (error) throw new Error(`Could not save your private topic: ${error.message}`);
  return userTopicSchema.parse({ id: data.id, ownerUserId: data.owner_user_id, planId: data.plan_id, title: data.title, subjectName: data.subject_name, estimatedMinutes: data.estimated_minutes, createdAtMs: data.created_at_ms, updatedAtMs: data.updated_at_ms });
}
