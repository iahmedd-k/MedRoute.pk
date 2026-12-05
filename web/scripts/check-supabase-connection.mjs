import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import pg from "pg";

const { Client } = pg;

export function getConnectionConfigurationError(connectionString) {
  if (typeof connectionString !== "string" || connectionString.trim() === "") {
    return "SUPABASE_DB_URL is required.";
  }

  let url;
  try {
    url = new URL(connectionString);
  } catch {
    return "SUPABASE_DB_URL must be a valid PostgreSQL URL.";
  }

  if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") {
    return "SUPABASE_DB_URL must use the PostgreSQL protocol.";
  }
  if (!url.hostname.endsWith(".supabase.co") && !url.hostname.endsWith(".pooler.supabase.com")) {
    return "SUPABASE_DB_URL must use a Supabase database hostname.";
  }
  if (!url.username || !url.password) {
    return "SUPABASE_DB_URL must include the database username and password.";
  }
  const sslMode = url.searchParams.get("sslmode")?.toLowerCase();
  if (sslMode && !["require", "verify-ca", "verify-full"].includes(sslMode)) {
    return "SUPABASE_DB_URL must enable TLS with sslmode=require or stronger.";
  }

  return null;
}

export function getCertificateConfigurationError(certificate) {
  if (
    typeof certificate !== "string" ||
    !certificate.includes("-----BEGIN CERTIFICATE-----") ||
    !certificate.includes("-----END CERTIFICATE-----")
  ) {
    return "SUPABASE_DB_CA_CERT must point to a PEM certificate file.";
  }
  return null;
}

export async function loadLocalEnvironmentFiles() {
  for (const environmentFile of [".env.local", ".env"]) {
    const environmentPath = resolve(process.cwd(), environmentFile);
    if (!existsSync(environmentPath)) {
      continue;
    }

    try {
      process.loadEnvFile(environmentPath);
    } catch {
      throw new Error(
        `Could not load ${environmentFile}. Check its syntax without sharing its contents.`,
      );
    }
  }
}

export function createSupabaseDatabaseClient(environment = process.env) {
  const connectionString = environment.SUPABASE_DB_URL || environment.SUPABASE_URL;
  const configurationError = getConnectionConfigurationError(connectionString);
  if (configurationError) {
    throw new Error(configurationError);
  }

  let ca;
  const certificatePath = environment.SUPABASE_DB_CA_CERT?.trim();
  if (certificatePath) {
    try {
      ca = readFileSync(resolve(process.cwd(), certificatePath), "utf8");
    } catch {
      throw new Error(
        "Could not read SUPABASE_DB_CA_CERT. Check that the local certificate path exists.",
      );
    }

    const certificateError = getCertificateConfigurationError(ca);
    if (certificateError) {
      throw new Error(certificateError);
    }
  }

  return new Client({
    connectionString,
    connectionTimeoutMillis: 10_000,
    ssl: { rejectUnauthorized: true, ...(ca ? { ca } : {}) },
  });
}

async function main() {
  let client;
  try {
    await loadLocalEnvironmentFiles();
    client = createSupabaseDatabaseClient();
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Could not configure the Supabase database connection.");
    process.exitCode = 1;
    return;
  }

  let connected = false;

  try {
    await client.connect();
    connected = true;
    const result = await client.query("SELECT 1 AS connected");
    if (result.rowCount !== 1) {
      throw new Error("The connection check returned an unexpected result.");
    }
    console.log("Supabase PostgreSQL connection succeeded (SELECT 1).");
  } catch (error) {
    const code =
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      typeof error.code === "string"
        ? ` (${error.code})`
        : "";
    console.error(
      `Supabase PostgreSQL connection failed${code}. Check the URL, credentials, network access, and TLS configuration.`,
    );
    process.exitCode = 1;
  } finally {
    if (connected) {
      await client.end();
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main();
}
