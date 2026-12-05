import "server-only";

import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { LocalDatabase } from "./local-database";
import {
  availabilityBlockSchema,
  createAvailabilityBlockInputSchema,
  createStudyPlanInputSchema,
  createStudySessionInputSchema,
  studyPlanSchema,
  studySessionSchema,
  type AvailabilityBlock,
  type CreateAvailabilityBlockInput,
  type CreateStudyPlanInput,
  type CreateStudySessionInput,
  type StudyPlan,
  type StudySession,
} from "../model";

type StudyPlanRow = {
  id: string;
  ownerUserId: string;
  title: string;
  targetDate: string | null;
  status: string;
  createdAtMs: number;
  updatedAtMs: number;
};

type AvailabilityBlockRow = {
  id: string;
  planId: string;
  title: string;
  kind: string;
  startsAtMs: number;
  endsAtMs: number;
  createdAtMs: number;
};

type StudySessionRow = {
  id: string;
  planId: string;
  title: string;
  status: string;
  scheduledAtMs: number | null;
  plannedDurationMinutes: number;
  completedDurationMinutes: number;
  createdAtMs: number;
  updatedAtMs: number;
};

const ownerUserIdSchema = z.string().trim().min(1).max(255);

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

function getStudyPlan(
  database: LocalDatabase,
  ownerUserId: string,
  planId: string,
): StudyPlan {
  const validOwnerUserId = ownerUserIdSchema.parse(ownerUserId);
  const row = database
    .prepare<[string, string], StudyPlanRow>(
      `SELECT
        id,
        owner_user_id AS ownerUserId,
        title,
        target_date AS targetDate,
        status,
        created_at_ms AS createdAtMs,
        updated_at_ms AS updatedAtMs
      FROM study_plans
      WHERE owner_user_id = ? AND id = ?`,
    )
    .get(validOwnerUserId, planId);

  if (!row) {
    throw new PlannerPlanNotFoundError(planId);
  }
  return studyPlanSchema.parse(row);
}

function requireActivePlan(database: LocalDatabase, ownerUserId: string, planId: string): void {
  const plan = getStudyPlan(database, ownerUserId, planId);
  if (plan.status !== "active") {
    throw new PlannerPlanArchivedError(planId);
  }
}

export function createStudyPlan(
  database: LocalDatabase,
  ownerUserId: string,
  input: CreateStudyPlanInput,
): StudyPlan {
  const validOwnerUserId = ownerUserIdSchema.parse(ownerUserId);
  const value = createStudyPlanInputSchema.parse(input);
  const id = randomUUID();
  const now = Date.now();

  database.transaction(() => {
    const activePlan = database
      .prepare<[string], { id: string }>(
        "SELECT id FROM study_plans WHERE owner_user_id = ? AND status = 'active'",
      )
      .get(validOwnerUserId);
    if (activePlan) {
      throw new ActiveStudyPlanExistsError();
    }
    database
      .prepare<[string, string, string, string | null, number, number]>(
        `INSERT INTO study_plans
          (id, owner_user_id, title, target_date, status, created_at_ms, updated_at_ms)
        VALUES (?, ?, ?, ?, 'active', ?, ?)`,
      )
      .run(id, validOwnerUserId, value.title, value.targetDate ?? null, now, now);
  })();

  return getStudyPlan(database, validOwnerUserId, id);
}

export function listStudyPlans(database: LocalDatabase, ownerUserId: string): StudyPlan[] {
  const validOwnerUserId = ownerUserIdSchema.parse(ownerUserId);
  const rows = database
    .prepare<[string], StudyPlanRow>(
      `SELECT
        id,
        owner_user_id AS ownerUserId,
        title,
        target_date AS targetDate,
        status,
        created_at_ms AS createdAtMs,
        updated_at_ms AS updatedAtMs
      FROM study_plans
      WHERE owner_user_id = ?
      ORDER BY created_at_ms, id`,
    )
    .all(validOwnerUserId);

  return rows.map((row) => studyPlanSchema.parse(row));
}

export function archiveStudyPlan(
  database: LocalDatabase,
  ownerUserId: string,
  planId: string,
): StudyPlan {
  const validOwnerUserId = ownerUserIdSchema.parse(ownerUserId);
  getStudyPlan(database, validOwnerUserId, planId);
  database
    .prepare<[number, string, string]>(
      `UPDATE study_plans
      SET status = 'archived', updated_at_ms = ?
      WHERE id = ? AND owner_user_id = ?`,
    )
    .run(Date.now(), planId, validOwnerUserId);

  return getStudyPlan(database, validOwnerUserId, planId);
}

export function createAvailabilityBlock(
  database: LocalDatabase,
  ownerUserId: string,
  input: CreateAvailabilityBlockInput,
): AvailabilityBlock {
  const value = createAvailabilityBlockInputSchema.parse(input);
  requireActivePlan(database, ownerUserId, value.planId);
  const record = {
    id: randomUUID(),
    ...value,
    createdAtMs: Date.now(),
  };

  database
    .prepare<[string, string, string, string, number, number, number]>(
      `INSERT INTO availability_blocks
        (id, plan_id, title, kind, starts_at_ms, ends_at_ms, created_at_ms)
      VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      record.id,
      record.planId,
      record.title,
      record.kind,
      record.startsAtMs,
      record.endsAtMs,
      record.createdAtMs,
    );

  return availabilityBlockSchema.parse(record);
}

export function listAvailabilityBlocks(
  database: LocalDatabase,
  ownerUserId: string,
  planId: string,
): AvailabilityBlock[] {
  getStudyPlan(database, ownerUserId, planId);
  const rows = database
    .prepare<[string], AvailabilityBlockRow>(
      `SELECT
        id,
        plan_id AS planId,
        title,
        kind,
        starts_at_ms AS startsAtMs,
        ends_at_ms AS endsAtMs,
        created_at_ms AS createdAtMs
      FROM availability_blocks
      WHERE plan_id = ?
      ORDER BY starts_at_ms, id`,
    )
    .all(planId);

  return rows.map((row) => availabilityBlockSchema.parse(row));
}

export function createStudySession(
  database: LocalDatabase,
  ownerUserId: string,
  input: CreateStudySessionInput,
): StudySession {
  const value = createStudySessionInputSchema.parse(input);
  requireActivePlan(database, ownerUserId, value.planId);
  const now = Date.now();
  const record = {
    id: randomUUID(),
    ...value,
    scheduledAtMs: value.scheduledAtMs ?? null,
    status: "planned" as const,
    completedDurationMinutes: 0,
    createdAtMs: now,
    updatedAtMs: now,
  };

  database
    .prepare<
      [string, string, string, string, number | null, number, number, number, number]
    >(
      `INSERT INTO study_sessions
        (
          id,
          plan_id,
          title,
          status,
          scheduled_at_ms,
          planned_duration_minutes,
          completed_duration_minutes,
          created_at_ms,
          updated_at_ms
        )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      record.id,
      record.planId,
      record.title,
      record.status,
      record.scheduledAtMs,
      record.plannedDurationMinutes,
      record.completedDurationMinutes,
      record.createdAtMs,
      record.updatedAtMs,
    );

  return studySessionSchema.parse(record);
}

export function listStudySessions(
  database: LocalDatabase,
  ownerUserId: string,
  planId: string,
): StudySession[] {
  getStudyPlan(database, ownerUserId, planId);
  const rows = database
    .prepare<[string], StudySessionRow>(
      `SELECT
        id,
        plan_id AS planId,
        title,
        status,
        scheduled_at_ms AS scheduledAtMs,
        planned_duration_minutes AS plannedDurationMinutes,
        completed_duration_minutes AS completedDurationMinutes,
        created_at_ms AS createdAtMs,
        updated_at_ms AS updatedAtMs
      FROM study_sessions
      WHERE plan_id = ?
      ORDER BY scheduled_at_ms, created_at_ms, id`,
    )
    .all(planId);

  return rows.map((row) => studySessionSchema.parse(row));
}
