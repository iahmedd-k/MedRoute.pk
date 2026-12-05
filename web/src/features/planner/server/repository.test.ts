import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import Database from "better-sqlite3";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { ZodError } from "zod";
import {
  createAvailabilityBlock,
  createStudyPlan,
  createStudySession,
  listAvailabilityBlocks,
  listStudyPlans,
  listStudySessions,
  archiveStudyPlan,
  ActiveStudyPlanExistsError,
  PlannerPlanArchivedError,
  PlannerPlanNotFoundError,
} from "./repository";
import { openLocalPlannerDatabase, type LocalDatabase } from "./local-database";

describe("local planner repository", () => {
  let database: LocalDatabase | undefined;
  let testDirectory: string | undefined;

  beforeEach(() => {
    testDirectory = mkdtempSync(join(tmpdir(), "medicaltrack-planner-"));
    database = openLocalPlannerDatabase(join(testDirectory, "planner.sqlite"));
  });

  function getDatabase(): LocalDatabase {
    if (!database) {
      throw new Error("Test database is not initialized.");
    }
    return database;
  }

  function getTestDatabasePath(): string {
    if (!testDirectory) {
      throw new Error("Test database directory is not initialized.");
    }
    return join(testDirectory, "planner.sqlite");
  }

  afterEach(() => {
    if (database?.open) {
      database.close();
    }
    if (testDirectory) {
      rmSync(testDirectory, { recursive: true, force: true });
    }
  });

  it("initializes a versioned schema and persists plans and planner items after reopening", () => {
    const plan = createStudyPlan(getDatabase(), "user-a", {
      title: "FCPS preparation",
      targetDate: "2027-04-06",
    });
    const block = createAvailabilityBlock(getDatabase(), "user-a", {
      planId: plan.id,
      title: "Hospital duty",
      kind: "shift",
      startsAtMs: 1_800_000_000_000,
      endsAtMs: 1_800_028_800_000,
    });
    const session = createStudySession(getDatabase(), "user-a", {
      planId: plan.id,
      title: "Review physiology",
      scheduledAtMs: 1_800_100_000_000,
      plannedDurationMinutes: 45,
    });

    expect(getDatabase().pragma("user_version", { simple: true })).toBe(2);
    getDatabase().close();
    database = openLocalPlannerDatabase(getTestDatabasePath());

    expect(listStudyPlans(getDatabase(), "user-a")).toEqual([plan]);
    expect(listAvailabilityBlocks(getDatabase(), "user-a", plan.id)).toEqual([block]);
    expect(listStudySessions(getDatabase(), "user-a", plan.id)).toEqual([session]);
  });

  it("allows one active plan per user and makes archived plans read-only", () => {
    const firstPlan = createStudyPlan(getDatabase(), "user-a", { title: "First plan" });
    const otherUsersPlan = createStudyPlan(getDatabase(), "user-b", { title: "Other user's plan" });

    expect(() => createStudyPlan(getDatabase(), "user-a", { title: "Second plan" })).toThrow(
      ActiveStudyPlanExistsError,
    );

    expect(listStudyPlans(getDatabase(), "user-a")).toEqual([firstPlan]);
    expect(listStudyPlans(getDatabase(), "user-b")).toEqual([otherUsersPlan]);
    expect(() =>
      createStudySession(getDatabase(), "user-b", {
        planId: firstPlan.id,
        title: "Cross-user access",
        plannedDurationMinutes: 30,
      }),
    ).toThrow(PlannerPlanNotFoundError);
    expect(() => archiveStudyPlan(getDatabase(), "user-b", firstPlan.id)).toThrow(
      PlannerPlanNotFoundError,
    );

    const archivedPlan = archiveStudyPlan(getDatabase(), "user-a", firstPlan.id);
    const secondPlan = createStudyPlan(getDatabase(), "user-a", { title: "Second plan" });

    expect(archivedPlan.status).toBe("archived");
    expect(secondPlan.status).toBe("active");
    expect(() =>
      createStudySession(getDatabase(), "user-a", {
        planId: firstPlan.id,
        title: "No longer editable",
        plannedDurationMinutes: 30,
      }),
    ).toThrow(PlannerPlanArchivedError);
  });

  it("rejects invalid intervals and reports missing plans clearly", () => {
    const planId = randomUUID();

    expect(() =>
      createAvailabilityBlock(getDatabase(), "user-a", {
        planId,
        title: "Invalid interval",
        kind: "study",
        startsAtMs: 100,
        endsAtMs: 100,
      }),
    ).toThrow(ZodError);

    expect(() =>
      createStudySession(getDatabase(), "user-a", {
        planId,
        title: "Missing plan",
        plannedDurationMinutes: 30,
      }),
    ).toThrow(PlannerPlanNotFoundError);
  });

  it("rejects a database schema version newer than the running app supports", () => {
    getDatabase().pragma("user_version = 99");
    getDatabase().close();

    expect(() => openLocalPlannerDatabase(getTestDatabasePath())).toThrow(
      /newer than this app supports/,
    );
    database = undefined;
  });

  it("migrates schema v1 without deleting or assigning legacy plans", () => {
    if (!testDirectory) {
      throw new Error("Test database directory is not initialized.");
    }
    const legacyPath = join(testDirectory, "legacy.sqlite");
    const legacyDatabase = new Database(legacyPath);
    legacyDatabase.exec(`
      CREATE TABLE study_plans (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        target_date TEXT,
        status TEXT NOT NULL,
        created_at_ms INTEGER NOT NULL,
        updated_at_ms INTEGER NOT NULL
      );
      CREATE UNIQUE INDEX one_active_study_plan
        ON study_plans(status)
        WHERE status = 'active';
      INSERT INTO study_plans
        (id, title, target_date, status, created_at_ms, updated_at_ms)
      VALUES ('legacy-plan', 'Existing local plan', NULL, 'active', 100, 100);
      PRAGMA user_version = 1;
    `);
    legacyDatabase.close();

    const migratedDatabase = openLocalPlannerDatabase(legacyPath);
    const legacyPlan = migratedDatabase
      .prepare<[], { id: string; title: string; ownerUserId: string | null }>(
        `SELECT id, title, owner_user_id AS ownerUserId
        FROM study_plans
        WHERE id = 'legacy-plan'`,
      )
      .get();
    expect(migratedDatabase.pragma("user_version", { simple: true })).toBe(2);
    expect(legacyPlan).toEqual({
      id: "legacy-plan",
      title: "Existing local plan",
      ownerUserId: null,
    });
    expect(listStudyPlans(migratedDatabase, "user-a")).toEqual([]);
    migratedDatabase.close();
  });

  it("enforces foreign keys in SQLite", () => {
    expect(getDatabase().pragma("foreign_keys", { simple: true })).toBe(1);
    expect(() =>
      getDatabase()
        .prepare(
          `INSERT INTO availability_blocks
            (id, plan_id, title, kind, starts_at_ms, ends_at_ms, created_at_ms)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(randomUUID(), randomUUID(), "Orphan block", "study", 100, 200, 300),
    ).toThrow(/FOREIGN KEY constraint failed/);

    const plan = createStudyPlan(getDatabase(), "user-a", { title: "Constraint test" });
    expect(() =>
      getDatabase()
        .prepare(
          `INSERT INTO availability_blocks
            (id, plan_id, title, kind, starts_at_ms, ends_at_ms, created_at_ms)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(randomUUID(), plan.id, "Invalid interval", "study", 200, 100, 300),
    ).toThrow(/CHECK constraint failed/);

    expect(() =>
      getDatabase()
        .prepare(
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
        .run(randomUUID(), plan.id, "Invalid duration", "planned", null, 0, 0, 300, 300),
    ).toThrow(/CHECK constraint failed/);
  });

  it("refuses the corpus database path and production use", () => {
    const corpusDatabase = resolve(
      process.cwd(),
      "..",
      "medroutedata",
      "data",
      "centralized_data",
      "medicaltrack_central.db",
    );
    expect(() => openLocalPlannerDatabase(corpusDatabase)).toThrow(
      /generated scraper corpus database/,
    );

    vi.stubEnv("NODE_ENV", "production");
    try {
      expect(() => openLocalPlannerDatabase(":memory:")).toThrow(/development-only/);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
