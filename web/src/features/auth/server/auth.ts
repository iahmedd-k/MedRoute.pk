import "server-only";

import { betterAuth } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { nextCookies } from "better-auth/next-js";
import { z } from "zod";
import {
  openLocalPlannerDatabase,
  type LocalDatabase,
} from "../../planner/server/local-database";

const localAuthEnvironmentSchema = z.object({
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.string().url(),
});

export type LocalAuthConfiguration = {
  secret: string;
  baseURL: string;
};

function createAuthInstance(
  database: LocalDatabase,
  configuration: LocalAuthConfiguration,
) {
  return betterAuth({
    database,
    secret: configuration.secret,
    baseURL: configuration.baseURL,
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
    },
    plugins: [nextCookies()],
  });
}

export type LocalAuth = ReturnType<typeof createAuthInstance>;

type AuthRuntime = typeof globalThis & {
  __medicalTrackLocalAuth?: Promise<LocalAuth>;
};

const authRuntime = globalThis as AuthRuntime;

export function getLocalAuthConfiguration(
  environment: NodeJS.ProcessEnv = process.env,
): LocalAuthConfiguration {
  if (environment.NODE_ENV === "production") {
    throw new Error("Local SQLite authentication is development-only; configure Supabase before production.");
  }

  const parsed = localAuthEnvironmentSchema.safeParse(environment);
  if (!parsed.success) {
    throw new Error(
      "Local authentication requires BETTER_AUTH_SECRET (at least 32 characters) and BETTER_AUTH_URL.",
    );
  }

  const url = new URL(parsed.data.BETTER_AUTH_URL);
  const isLoopbackHost = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (
    url.protocol !== "http:" ||
    !isLoopbackHost ||
    url.pathname !== "/" ||
    url.search.length > 0 ||
    url.hash.length > 0 ||
    url.username.length > 0 ||
    url.password.length > 0
  ) {
    throw new Error("Local authentication is limited to an HTTP loopback URL such as http://localhost:3000.");
  }

  return {
    secret: parsed.data.BETTER_AUTH_SECRET,
    baseURL: url.origin,
  };
}

export async function createLocalAuth(
  database: LocalDatabase,
  configuration: LocalAuthConfiguration,
): Promise<LocalAuth> {
  const auth = createAuthInstance(database, configuration);
  const migration = await getMigrations(auth.options);
  if (migration.unsafeChanges.length > 0 || migration.schemaProblems.length > 0) {
    throw new Error(
      `Local authentication schema check failed: ${[
        ...migration.unsafeChanges,
        ...migration.schemaProblems,
      ].join(" ")}`,
    );
  }
  await migration.runMigrations();

  return auth;
}

export async function getLocalAuth(): Promise<LocalAuth> {
  const configuration = getLocalAuthConfiguration();
  if (!authRuntime.__medicalTrackLocalAuth) {
    const database = openLocalPlannerDatabase();
    authRuntime.__medicalTrackLocalAuth = createLocalAuth(database, configuration).catch((error: unknown) => {
      database.close();
      delete authRuntime.__medicalTrackLocalAuth;
      throw error;
    });
  }

  return authRuntime.__medicalTrackLocalAuth;
}
