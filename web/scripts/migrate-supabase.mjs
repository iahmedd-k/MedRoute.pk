import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import {
  createSupabaseDatabaseClient,
  loadLocalEnvironmentFiles,
} from "./check-supabase-connection.mjs";

async function main() {
  await loadLocalEnvironmentFiles();
  const client = createSupabaseDatabaseClient();
  let connected = false;
  let appliedCount = 0;

  try {
    await client.connect();
    connected = true;
    await client.query("SELECT pg_advisory_lock(724611, 1)");
    await client.query("CREATE SCHEMA IF NOT EXISTS medicaltrack_internal");
    await client.query(
      "REVOKE ALL ON SCHEMA medicaltrack_internal FROM PUBLIC, anon, authenticated",
    );
    await client.query(`
      CREATE TABLE IF NOT EXISTS medicaltrack_internal.schema_migrations (
        version text PRIMARY KEY,
        applied_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    await client.query(
      "REVOKE ALL ON TABLE medicaltrack_internal.schema_migrations FROM PUBLIC, anon, authenticated",
    );

    const migrationsDirectory = resolve(process.cwd(), "supabase", "migrations");
    const migrationFiles = readdirSync(migrationsDirectory)
      .filter((file) => /^\d+_.+\.sql$/.test(file))
      .sort();
    if (migrationFiles.length === 0) {
      throw new Error("No versioned Supabase migration files were found.");
    }

    for (const migrationFile of migrationFiles) {
      await client.query("BEGIN");
      try {
        const applied = await client.query(
          "SELECT 1 FROM medicaltrack_internal.schema_migrations WHERE version = $1",
          [migrationFile],
        );
        if (applied.rowCount) {
          await client.query("COMMIT");
          continue;
        }

        const migration = readFileSync(resolve(migrationsDirectory, migrationFile), "utf8");
        await client.query(migration);
        await client.query(
          "INSERT INTO medicaltrack_internal.schema_migrations (version) VALUES ($1)",
          [migrationFile],
        );
        await client.query("COMMIT");
        appliedCount += 1;
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }

    console.log(
      appliedCount === 0
        ? "Supabase schema is already up to date."
        : `Applied ${appliedCount} Supabase migration${appliedCount === 1 ? "" : "s"}.`,
    );
  } finally {
    if (connected) {
      await client.query("SELECT pg_advisory_unlock(724611, 1)");
      await client.end();
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    await main();
  } catch (error) {
    const code =
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      typeof error.code === "string"
        ? ` (${error.code})`
        : "";
    console.error(
      `Supabase migration failed${code}: ${
        error instanceof Error ? error.message : "Unexpected error."
      }`,
    );
    process.exitCode = 1;
  }
}
