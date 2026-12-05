import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import { getUserProfile } from "@/features/onboarding/server/repository";
import {
  listAvailabilityBlocks,
  listStudyPlans,
  listStudySessions,
} from "@/features/planner/server/repository";
import { accountExportSchema, type AccountExportPayload } from "../model";

/**
 * Export all user-owned profile, study plans, availability blocks, and study
 * sessions for the authenticated user.
 */
export async function exportUserAccountData(
  supabase: SupabaseClient<Database>,
  user: { id: string; email?: string | null },
): Promise<AccountExportPayload> {
  const [profile, plans] = await Promise.all([
    getUserProfile(supabase, user.id),
    listStudyPlans(supabase, user.id),
  ]);

  const blocksByPlan = await Promise.all(
    plans.map((plan) => listAvailabilityBlocks(supabase, user.id, plan.id)),
  );
  const sessionsByPlan = await Promise.all(
    plans.map((plan) => listStudySessions(supabase, user.id, plan.id)),
  );

  return accountExportSchema.parse({
    exportedAt: new Date().toISOString(),
    account: {
      userId: user.id,
      email: user.email ?? null,
    },
    profile,
    plans,
    availabilityBlocks: blocksByPlan.flat(),
    studySessions: sessionsByPlan.flat(),
  });
}

/**
 * Permanently delete the user from Supabase Auth, cascading through
 * `user_profiles`, `study_plans`, `availability_blocks`, and `study_sessions`.
 */
export async function deleteUserAccount(
  adminClient: SupabaseClient<Database>,
  userId: string,
): Promise<void> {
  const { error } = await adminClient.auth.admin.deleteUser(userId);
  if (error) {
    throw new Error(`Could not delete account: ${error.message}`);
  }
}
