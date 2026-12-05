import "server-only";

import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import {
  availabilityBlockSchema,
  createAvailabilityBlockInputSchema,
  createStudyPlanInputSchema,
  createStudySessionInputSchema,
  dateOnlySchema,
  studyPlanSchema,
  studySessionSchema,
  updateStudySessionInputSchema,
  type AvailabilityBlock,
  type CreateAvailabilityBlockInput,
  type CreateStudyPlanInput,
  type CreateStudySessionInput,
  type StudyPlan,
  type StudySession,
  type UpdateStudySessionInput,
} from "../model";

type PlannerClient = SupabaseClient<Database>;
type StudyPlanRow = Database["public"]["Tables"]["study_plans"]["Row"];
type AvailabilityBlockRow = Database["public"]["Tables"]["availability_blocks"]["Row"];
type StudySessionRow = Database["public"]["Tables"]["study_sessions"]["Row"];

const userIdSchema = z.string().uuid();
const planIdSchema = z.string().uuid();

export class PlannerPlanNotFoundError extends Error {
  constructor(planId: string) {
    super(`Study plan "${planId}" was not found.`);
    this.name = "PlannerPlanNotFoundError";
  }
}

export class PlannerPlanArchivedError extends Error {
  constructor(planId: string) {
    super(`Study plan "${planId}" is archived and cannot receive new planner items.`);
    this.name = "PlannerPlanArchivedError";
  }
}

export class ActiveStudyPlanExistsError extends Error {
  constructor() {
    super("Archive the current active study plan before creating another one.");
    this.name = "ActiveStudyPlanExistsError";
  }
}

export class PlannerSessionNotFoundError extends Error {
  constructor(sessionId: string) {
    super(`Study session "${sessionId}" was not found.`);
    this.name = "PlannerSessionNotFoundError";
  }
}

export class PlannerDurationRangeError extends Error {
  constructor(plannedMinutes: number) {
    super(`Completed duration must be between 0 and ${plannedMinutes} minutes.`);
    this.name = "PlannerDurationRangeError";
  }
}

function mapStudyPlan(row: StudyPlanRow): StudyPlan {
  return studyPlanSchema.parse({
    id: row.id,
    ownerUserId: row.owner_user_id,
    title: row.title,
    targetDate: row.target_date,
    status: row.status,
    createdAtMs: row.created_at_ms,
    updatedAtMs: row.updated_at_ms,
  });
}

function mapAvailabilityBlock(row: AvailabilityBlockRow): AvailabilityBlock {
  return availabilityBlockSchema.parse({
    id: row.id,
    planId: row.plan_id,
    title: row.title,
    kind: row.kind,
    startsAtMs: row.starts_at_ms,
    endsAtMs: row.ends_at_ms,
    createdAtMs: row.created_at_ms,
  });
}

function mapStudySession(row: StudySessionRow): StudySession {
  return studySessionSchema.parse({
    id: row.id,
    planId: row.plan_id,
    title: row.title,
    status: row.status,
    scheduledAtMs: row.scheduled_at_ms,
    plannedDurationMinutes: row.planned_duration_minutes,
    completedDurationMinutes: row.completed_duration_minutes,
    createdAtMs: row.created_at_ms,
    updatedAtMs: row.updated_at_ms,
  });
}

function throwDatabaseError(action: string, message: string): never {
  throw new Error(`Could not ${action}: ${message}`);
}

async function getStudyPlan(
  supabase: PlannerClient,
  ownerUserId: string,
  planId: string,
): Promise<StudyPlan> {
  const validOwnerUserId = userIdSchema.parse(ownerUserId);
  const validPlanId = planIdSchema.parse(planId);
  const { data, error } = await supabase
    .from("study_plans")
    .select("*")
    .eq("owner_user_id", validOwnerUserId)
    .eq("id", validPlanId)
    .maybeSingle();

  if (error) {
    throwDatabaseError("load the study plan", error.message);
  }
  if (!data) {
    throw new PlannerPlanNotFoundError(validPlanId);
  }
  return mapStudyPlan(data);
}

async function requireActivePlan(
  supabase: PlannerClient,
  ownerUserId: string,
  planId: string,
): Promise<void> {
  const plan = await getStudyPlan(supabase, ownerUserId, planId);
  if (plan.status !== "active") {
    throw new PlannerPlanArchivedError(planId);
  }
}

export async function createStudyPlan(
  supabase: PlannerClient,
  ownerUserId: string,
  input: CreateStudyPlanInput,
): Promise<StudyPlan> {
  const validOwnerUserId = userIdSchema.parse(ownerUserId);
  const value = createStudyPlanInputSchema.parse(input);
  const now = Date.now();
  const { data, error } = await supabase
    .from("study_plans")
    .insert({
      owner_user_id: validOwnerUserId,
      title: value.title,
      target_date: value.targetDate ?? null,
      status: "active",
      created_at_ms: now,
      updated_at_ms: now,
    })
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505" && error.message.includes("one_active_study_plan_per_user")) {
      throw new ActiveStudyPlanExistsError();
    }
    throwDatabaseError("create the study plan", error.message);
  }
  return mapStudyPlan(data);
}

export async function listStudyPlans(
  supabase: PlannerClient,
  ownerUserId: string,
): Promise<StudyPlan[]> {
  const validOwnerUserId = userIdSchema.parse(ownerUserId);
  const { data, error } = await supabase
    .from("study_plans")
    .select("*")
    .eq("owner_user_id", validOwnerUserId)
    .order("created_at_ms", { ascending: true })
    .order("id", { ascending: true });

  if (error) {
    throwDatabaseError("load study plans", error.message);
  }
  return data.map(mapStudyPlan);
}

export async function archiveStudyPlan(
  supabase: PlannerClient,
  ownerUserId: string,
  planId: string,
): Promise<StudyPlan> {
  const validOwnerUserId = userIdSchema.parse(ownerUserId);
  const validPlanId = planIdSchema.parse(planId);
  await getStudyPlan(supabase, validOwnerUserId, validPlanId);
  const { data, error } = await supabase
    .from("study_plans")
    .update({ status: "archived", updated_at_ms: Date.now() })
    .eq("id", validPlanId)
    .eq("owner_user_id", validOwnerUserId)
    .select("*")
    .single();

  if (error) {
    throwDatabaseError("archive the study plan", error.message);
  }
  return mapStudyPlan(data);
}

export async function createAvailabilityBlock(
  supabase: PlannerClient,
  ownerUserId: string,
  input: CreateAvailabilityBlockInput,
): Promise<AvailabilityBlock> {
  const value = createAvailabilityBlockInputSchema.parse(input);
  await requireActivePlan(supabase, ownerUserId, value.planId);
  const { data, error } = await supabase
    .from("availability_blocks")
    .insert({
      plan_id: value.planId,
      title: value.title,
      kind: value.kind,
      starts_at_ms: value.startsAtMs,
      ends_at_ms: value.endsAtMs,
      created_at_ms: Date.now(),
    })
    .select("*")
    .single();

  if (error) {
    throwDatabaseError("create the availability block", error.message);
  }
  return mapAvailabilityBlock(data);
}

export async function listAvailabilityBlocks(
  supabase: PlannerClient,
  ownerUserId: string,
  planId: string,
): Promise<AvailabilityBlock[]> {
  const validPlanId = planIdSchema.parse(planId);
  await getStudyPlan(supabase, ownerUserId, validPlanId);
  const { data, error } = await supabase
    .from("availability_blocks")
    .select("*")
    .eq("plan_id", validPlanId)
    .order("starts_at_ms", { ascending: true })
    .order("id", { ascending: true });

  if (error) {
    throwDatabaseError("load availability blocks", error.message);
  }
  return data.map(mapAvailabilityBlock);
}

export async function createStudySession(
  supabase: PlannerClient,
  ownerUserId: string,
  input: CreateStudySessionInput,
): Promise<StudySession> {
  const value = createStudySessionInputSchema.parse(input);
  await requireActivePlan(supabase, ownerUserId, value.planId);
  const now = Date.now();
  const { data, error } = await supabase
    .from("study_sessions")
    .insert({
      plan_id: value.planId,
      title: value.title,
      status: "planned",
      scheduled_at_ms: value.scheduledAtMs ?? null,
      planned_duration_minutes: value.plannedDurationMinutes,
      completed_duration_minutes: 0,
      created_at_ms: now,
      updated_at_ms: now,
    })
    .select("*")
    .single();

  if (error) {
    throwDatabaseError("create the study session", error.message);
  }
  return mapStudySession(data);
}

export async function listStudySessions(
  supabase: PlannerClient,
  ownerUserId: string,
  planId: string,
): Promise<StudySession[]> {
  const validPlanId = planIdSchema.parse(planId);
  await getStudyPlan(supabase, ownerUserId, validPlanId);
  const { data, error } = await supabase
    .from("study_sessions")
    .select("*")
    .eq("plan_id", validPlanId)
    .order("scheduled_at_ms", { ascending: true, nullsFirst: true })
    .order("created_at_ms", { ascending: true })
    .order("id", { ascending: true });

  if (error) {
    throwDatabaseError("load study sessions", error.message);
  }
  return data.map(mapStudySession);
}

export async function updateStudySessionStatus(
  supabase: PlannerClient,
  ownerUserId: string,
  sessionId: string,
  input: UpdateStudySessionInput,
): Promise<StudySession> {
  const validOwnerUserId = userIdSchema.parse(ownerUserId);
  const validSessionId = planIdSchema.parse(sessionId);
  const value = updateStudySessionInputSchema.parse(input);

  const { data: existing, error: loadError } = await supabase
    .from("study_sessions")
    .select("*")
    .eq("id", validSessionId)
    .maybeSingle();

  if (loadError) {
    throwDatabaseError("load the study session", loadError.message);
  }
  if (!existing) {
    throw new PlannerSessionNotFoundError(validSessionId);
  }

  await requireActivePlan(supabase, validOwnerUserId, existing.plan_id);

  const nextPlanned = value.plannedDurationMinutes ?? existing.planned_duration_minutes;
  const nextScheduled =
    value.scheduledAtMs !== undefined ? value.scheduledAtMs : existing.scheduled_at_ms;

  let nextCompleted = existing.completed_duration_minutes;
  if (value.completedDurationMinutes !== undefined) {
    nextCompleted = value.completedDurationMinutes;
  } else if (value.status === "completed") {
    nextCompleted = nextPlanned;
  } else if (value.status === "planned" || value.status === "missed") {
    nextCompleted = 0;
  }

  if (nextCompleted < 0 || nextCompleted > nextPlanned) {
    throw new PlannerDurationRangeError(nextPlanned);
  }

  const { data, error } = await supabase
    .from("study_sessions")
    .update({
      status: value.status,
      scheduled_at_ms: nextScheduled,
      planned_duration_minutes: nextPlanned,
      completed_duration_minutes: nextCompleted,
      updated_at_ms: Date.now(),
    })
    .eq("id", validSessionId)
    .select("*")
    .single();

  if (error) {
    throwDatabaseError("update the study session", error.message);
  }
  return mapStudySession(data);
}

export async function createStudySessionsBatch(
  supabase: PlannerClient,
  ownerUserId: string,
  planId: string,
  inputs: readonly CreateStudySessionInput[],
): Promise<StudySession[]> {
  const validPlanId = planIdSchema.parse(planId);
  await requireActivePlan(supabase, ownerUserId, validPlanId);
  if (inputs.length === 0) {
    return [];
  }

  const parsed = inputs.map((item) => createStudySessionInputSchema.parse(item));
  const now = Date.now();
  const rowsToInsert = parsed.map((value) => ({
    plan_id: validPlanId,
    title: value.title,
    status: "planned",
    scheduled_at_ms: value.scheduledAtMs ?? null,
    planned_duration_minutes: value.plannedDurationMinutes,
    completed_duration_minutes: 0,
    created_at_ms: now,
    updated_at_ms: now,
  }));

  const { data, error } = await supabase
    .from("study_sessions")
    .insert(rowsToInsert)
    .select("*");

  if (error) {
    throwDatabaseError("create generated study sessions", error.message);
  }
  return data.map(mapStudySession);
}


export async function updateStudyPlanTargetDate(
  supabase: PlannerClient,
  ownerUserId: string,
  planId: string,
  rawTargetDate: string | null,
): Promise<StudyPlan> {
  const validPlanId = planIdSchema.parse(planId);
  const validTargetDate = rawTargetDate ? dateOnlySchema.parse(rawTargetDate) : null;
  await requireActivePlan(supabase, ownerUserId, validPlanId);

  const { data, error } = await supabase
    .from("study_plans")
    .update({
      target_date: validTargetDate,
      updated_at_ms: Date.now(),
    })
    .eq("id", validPlanId)
    .eq("owner_user_id", ownerUserId)
    .select("*")
    .single();

  if (error) {
    throwDatabaseError("update the study plan target date", error.message);
  }
  return mapStudyPlan(data);
}


export class ActiveStudyPlanArchiveError extends Error {
  constructor() {
    super("Archive another plan or create a replacement before archiving your active plan.");
    this.name = "ActiveStudyPlanArchiveError";
  }
}

export async function createSavedStudyPlan(
  supabase: PlannerClient,
  ownerUserId: string,
  input: CreateStudyPlanInput,
): Promise<StudyPlan> {
  const value = createStudyPlanInputSchema.parse(input);
  const now = Date.now();
  const { data, error } = await supabase
    .from("study_plans")
    .insert({
      owner_user_id: ownerUserId,
      title: value.title,
      target_date: value.targetDate ?? null,
      status: "archived",
      created_at_ms: now,
      updated_at_ms: now,
    })
    .select("*")
    .single();

  if (error) {
    throwDatabaseError("save the study plan", error.message);
  }
  return mapStudyPlan(data);
}

export async function activateStudyPlan(
  supabase: PlannerClient,
  ownerUserId: string,
  planId: string,
): Promise<StudyPlan> {
  const validPlanId = planIdSchema.parse(planId);
  await getStudyPlan(supabase, ownerUserId, validPlanId);
  const now = Date.now();

  await supabase
    .from("study_plans")
    .update({ status: "archived", updated_at_ms: now })
    .eq("owner_user_id", ownerUserId)
    .eq("status", "active");

  const { data, error } = await supabase
    .from("study_plans")
    .update({ status: "active", updated_at_ms: now })
    .eq("id", validPlanId)
    .eq("owner_user_id", ownerUserId)
    .select("*")
    .single();

  if (error) {
    throwDatabaseError("activate the study plan", error.message);
  }
  return mapStudyPlan(data);
}
