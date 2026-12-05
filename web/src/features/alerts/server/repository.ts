import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import { getOnboardingDashboard } from "@/features/onboarding/server/repository";
import {
  listAvailabilityBlocks,
  listStudySessions,
} from "@/features/planner/server/repository";
import type { StudyPlan } from "@/features/planner/model";
import {
  computeStudyStreak,
  detectBurnoutAndAlerts,
  type PlannerAlert,
  type StudyStreakSummary,
} from "../model";

export interface AlertsAndStreakResult {
  hasProfile: boolean;
  plan: StudyPlan | null;
  streak: StudyStreakSummary | null;
  alerts: PlannerAlert[];
}

/**
 * Server-only loader for the authenticated user's duty-safe streak and alerts.
 */
export async function getAlertsAndStreak(
  supabase: SupabaseClient<Database>,
  ownerUserId: string,
  nowMs = Date.now(),
): Promise<AlertsAndStreakResult> {
  const onboarding = await getOnboardingDashboard(supabase, ownerUserId);
  if (!onboarding.profile) {
    return { hasProfile: false, plan: null, streak: null, alerts: [] };
  }
  if (!onboarding.activePlan) {
    return { hasProfile: true, plan: null, streak: null, alerts: [] };
  }

  const [blocks, sessions] = await Promise.all([
    listAvailabilityBlocks(supabase, ownerUserId, onboarding.activePlan.id),
    listStudySessions(supabase, ownerUserId, onboarding.activePlan.id),
  ]);

  return {
    hasProfile: true,
    plan: onboarding.activePlan,
    streak: computeStudyStreak(blocks, sessions, nowMs),
    alerts: detectBurnoutAndAlerts(
      blocks,
      sessions,
      onboarding.activePlan.targetDate,
      nowMs,
    ),
  };
}
