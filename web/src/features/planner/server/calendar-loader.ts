import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import { getOnboardingDashboard } from "@/features/onboarding/server/repository";
import type { AvailabilityBlock, StudyPlan, StudySession } from "../model";
import { listAvailabilityBlocks, listStudySessions } from "./repository";

export interface ActivePlanCalendarData {
  hasProfile: boolean;
  plan: StudyPlan | null;
  blocks: AvailabilityBlock[];
  sessions: StudySession[];
}

/**
 * Server-only loader for the authenticated user's calendar blocks and sessions.
 */
export async function getActivePlanCalendarData(
  supabase: SupabaseClient<Database>,
  ownerUserId: string,
): Promise<ActivePlanCalendarData> {
  const onboarding = await getOnboardingDashboard(supabase, ownerUserId);
  if (!onboarding.profile) {
    return { hasProfile: false, plan: null, blocks: [], sessions: [] };
  }
  if (!onboarding.activePlan) {
    return { hasProfile: true, plan: null, blocks: [], sessions: [] };
  }

  const [blocks, sessions] = await Promise.all([
    listAvailabilityBlocks(supabase, ownerUserId, onboarding.activePlan.id),
    listStudySessions(supabase, ownerUserId, onboarding.activePlan.id),
  ]);

  return {
    hasProfile: true,
    plan: onboarding.activePlan,
    blocks,
    sessions,
  };
}
