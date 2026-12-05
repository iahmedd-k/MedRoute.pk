import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import { getOnboardingDashboard } from "@/features/onboarding/server/repository";
import {
  listAvailabilityBlocks,
  listStudySessions,
} from "@/features/planner/server/repository";
import type { AvailabilityBlock, StudyPlan, StudySession } from "@/features/planner/model";
import { computePlanProgress, type PlanProgressSummary } from "../model";

export interface ActivePlanProgressResult {
  hasProfile: boolean;
  plan: StudyPlan | null;
  blocks: AvailabilityBlock[];
  sessions: StudySession[];
  progress: PlanProgressSummary | null;
}

/**
 * Server-only loader for the authenticated user's active plan progress.
 */
export async function getActivePlanProgress(
  supabase: SupabaseClient<Database>,
  ownerUserId: string,
  nowMs = Date.now(),
): Promise<ActivePlanProgressResult> {
  const onboarding = await getOnboardingDashboard(supabase, ownerUserId);
  if (!onboarding.profile) {
    return {
      hasProfile: false,
      plan: null,
      blocks: [],
      sessions: [],
      progress: null,
    };
  }
  if (!onboarding.activePlan) {
    return {
      hasProfile: true,
      plan: null,
      blocks: [],
      sessions: [],
      progress: null,
    };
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
    progress: computePlanProgress(blocks, sessions, nowMs),
  };
}
