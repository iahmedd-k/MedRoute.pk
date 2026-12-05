import "server-only";

import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

export type LocalDatabase = InstanceType<typeof Database>;

const currentSchemaVersion = 2;
const defaultDatabasePath = resolve(process.cwd(), "data", "medicaltrack-dev.sqlite");
const corpusDatabasePath = resolve(
  process.cwd(),
  "..",
  "MedRouteData",
  "Data",
  "centralized_data",
  "medicaltrack_central.db",
);

function pathsMatch(left: string, right: string): boolean {
  const resolvedLeft = resolve(left);
  const resolvedRight = resolve(right);
  if (process.platform === "win32") {
    return resolvedLeft.toLowerCase() === resolvedRight.toLowerCase();
  }
  return resolvedLeft === resolvedRight;
}

const initialSchema = `
  CREATE TABLE study_plans (
    id TEXT PRIMARY KEY NOT NULL,
    owner_user_id TEXT CHECK (
      owner_user_id IS NULL OR length(trim(owner_user_id)) BETWEEN 1 AND 255
    ),
    title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 120),
    target_date TEXT,
    status TEXT NOT NULL CHECK (status IN ('active', 'archived')),
    created_at_ms INTEGER NOT NULL CHECK (created_at_ms >= 0),
    updated_at_ms INTEGER NOT NULL CHECK (updated_at_ms >= 0)
  );

  CREATE UNIQUE INDEX one_active_study_plan_per_user
    ON study_plans(owner_user_id)
    WHERE status = 'active' AND owner_user_id IS NOT NULL;

  CREATE INDEX study_plans_by_owner_created
    ON study_plans(owner_user_id, created_at_ms, id);

  CREATE TABLE user_profiles (
    user_id TEXT PRIMARY KEY NOT NULL CHECK (length(trim(user_id)) BETWEEN 1 AND 255),
    study_stage TEXT NOT NULL CHECK (
      study_stage IN (
        'mbbs_bds_student',
        'graduate_house_officer',
        'postgraduate_trainee',
        'international_candidate',
        'unsure'
      )
    ),
    created_at_ms INTEGER NOT NULL CHECK (created_at_ms >= 0),
    updated_at_ms INTEGER NOT NULL CHECK (updated_at_ms >= 0)
  );

  CREATE TABLE availability_blocks (
    id TEXT PRIMARY KEY NOT NULL,
    plan_id TEXT NOT NULL REFERENCES study_plans(id) ON DELETE RESTRICT,
    title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 120),
    kind TEXT NOT NULL CHECK (kind IN ('study', 'class', 'shift', 'rest', 'busy')),
    starts_at_ms INTEGER NOT NULL CHECK (starts_at_ms >= 0),
    ends_at_ms INTEGER NOT NULL CHECK (ends_at_ms > starts_at_ms),
    created_at_ms INTEGER NOT NULL CHECK (created_at_ms >= 0)
  );

  CREATE INDEX availability_blocks_by_plan_start
    ON availability_blocks(plan_id, starts_at_ms);

  CREATE TABLE study_sessions (
    id TEXT PRIMARY KEY NOT NULL,
    plan_id TEXT NOT NULL REFERENCES study_plans(id) ON DELETE RESTRICT,
    title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 160),
    status TEXT NOT NULL CHECK (
      status IN ('planned', 'completed', 'partial', 'missed', 'deferred')
    ),
    scheduled_at_ms INTEGER CHECK (scheduled_at_ms IS NULL OR scheduled_at_ms >= 0),
    planned_duration_minutes INTEGER NOT NULL CHECK (
      planned_duration_minutes BETWEEN 1 AND 1440
    ),
    completed_duration_minutes INTEGER NOT NULL DEFAULT 0 CHECK (
      completed_duration_minutes BETWEEN 0 AND planned_duration_minutes
    ),
    created_at_ms INTEGER NOT NULL CHECK (created_at_ms >= 0),
    updated_at_ms INTEGER NOT NULL CHECK (updated_at_ms >= 0)
  );

  CREATE INDEX study_sessions_by_plan_schedule
    ON study_sessions(plan_id, scheduled_at_ms);
`;

const migrateVersionOneToTwo = `
  ALTER TABLE study_plans ADD COLUMN owner_user_id TEXT CHECK (
    owner_user_id IS NULL OR length(trim(owner_user_id)) BETWEEN 1 AND 255
  );

  DROP INDEX one_active_study_plan;

  CREATE UNIQUE INDEX one_active_study_plan_per_user
    ON study_plans(owner_user_id)
    WHERE status = 'active' AND owner_user_id IS NOT NULL;

  CREATE INDEX study_plans_by_owner_created
    ON study_plans(owner_user_id, created_at_ms, id);

  CREATE TABLE user_profiles (
    user_id TEXT PRIMARY KEY NOT NULL CHECK (length(trim(user_id)) BETWEEN 1 AND 255),
    study_stage TEXT NOT NULL CHECK (
      study_stage IN (
        'mbbs_bds_student',
        'graduate_house_officer',
        'postgraduate_trainee',
        'international_candidate',
        'unsure'
      )
    ),
    created_at_ms INTEGER NOT NULL CHECK (created_at_ms >= 0),
    updated_at_ms INTEGER NOT NULL CHECK (updated_at_ms >= 0)
  );
`;

function migrate(database: LocalDatabase): void {
  const version = database.pragma("user_version", { simple: true });
  if (typeof version !== "number") {
    throw new Error("Could not read the local planner database schema version.");
  }
  if (version > currentSchemaVersion) {
    throw new Error(
      `The local planner database schema version ${version} is newer than this app supports.`,
    );
  }
  if (version === currentSchemaVersion) {
    return;
  }

  database.transaction(() => {
    if (version === 0) {
      database.exec(initialSchema);
    }
    if (version === 1) {
      database.exec(migrateVersionOneToTwo);
    }
    database.pragma(`user_version = ${currentSchemaVersion}`);
  })();
}

export function openLocalPlannerDatabase(
  databasePath: string = defaultDatabasePath,
): LocalDatabase {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Local SQLite storage is development-only; configure Supabase before production.");
  }

  const isMemoryDatabase = databasePath === ":memory:";
  const resolvedPath = isMemoryDatabase
    ? databasePath
    : resolve(/*turbopackIgnore: true*/ databasePath);
  if (!isMemoryDatabase && pathsMatch(resolvedPath, corpusDatabasePath)) {
    throw new Error("The generated scraper corpus database cannot be used for app persistence.");
  }
  if (!isMemoryDatabase) {
    mkdirSync(dirname(resolvedPath), { recursive: true });
  }

  const database = new Database(resolvedPath);
  try {
    database.pragma("foreign_keys = ON");
    database.pragma("busy_timeout = 5000");
    if (!isMemoryDatabase) {
      database.pragma("journal_mode = WAL");
    }
    migrate(database);
    return database;
  } catch (error) {
    database.close();
    throw error;
  }
}
