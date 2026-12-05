import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  createLocalAuth,
  getLocalAuthConfiguration,
  type LocalAuth,
  type LocalAuthConfiguration,
} from "./auth";
import {
  openLocalPlannerDatabase,
  type LocalDatabase,
} from "../../planner/server/local-database";

const authConfiguration: LocalAuthConfiguration = {
  secret: "local-test-secret-with-at-least-32-characters",
  baseURL: "http://localhost:3000",
};

describe("local development authentication", () => {
  let database: LocalDatabase | undefined;
  let testDirectory: string | undefined;
  let auth: LocalAuth | undefined;

  beforeEach(() => {
    testDirectory = mkdtempSync(join(tmpdir(), "medicaltrack-auth-"));
    database = openLocalPlannerDatabase(join(testDirectory, "auth.sqlite"));
    auth = undefined;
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
    return join(testDirectory, "auth.sqlite");
  }

  async function getAuth(): Promise<LocalAuth> {
    if (!auth) {
      auth = await createLocalAuth(getDatabase(), authConfiguration);
    }
    return auth;
  }

  async function callAuth(
    endpoint: string,
    body?: Record<string, string>,
    cookie?: string,
  ): Promise<Response> {
    const headers = new Headers({ origin: authConfiguration.baseURL });
    if (body) {
      headers.set("content-type", "application/json");
    }
    if (cookie) {
      headers.set("cookie", cookie);
    }
    return (await getAuth()).handler(
      new Request(`${authConfiguration.baseURL}/api/auth/${endpoint}`, {
        method: body ? "POST" : "GET",
        headers,
        body: body ? JSON.stringify(body) : undefined,
      }),
    );
  }

  function getCookieHeader(response: Response): string {
    const cookies = response.headers.getSetCookie();
    expect(cookies.length).toBeGreaterThan(0);
    expect(cookies.join(";")).toMatch(/httponly/i);
    expect(cookies.join(";")).toMatch(/samesite=lax/i);
    return cookies.map((cookie) => cookie.split(";")[0]).join("; ");
  }

  afterEach(() => {
    if (database?.open) {
      database.close();
    }
    if (testDirectory) {
      rmSync(testDirectory, { recursive: true, force: true });
    }
  });

  it("supports sign-up, rejects an incorrect password, and signs in with an HTTP-only same-site cookie", async () => {
    const email = `auth-${randomUUID()}@example.com`;
    const signUp = await callAuth("sign-up/email", {
      name: "Local Tester",
      email,
      password: "local-test-password",
    });
    expect(signUp.status).toBe(200);

    const wrongPassword = await callAuth("sign-in/email", {
      email,
      password: "incorrect-password",
    });
    expect(wrongPassword.status).toBeGreaterThanOrEqual(400);

    const signIn = await callAuth("sign-in/email", {
      email,
      password: "local-test-password",
    });
    expect(signIn.status).toBe(200);
    const cookie = getCookieHeader(signIn);

    const session = await (await getAuth()).api.getSession({
      headers: new Headers({ cookie }),
    });
    expect(session?.user.email).toBe(email);
  });

  it("keeps a session across database reopen and invalidates it on sign-out", async () => {
    const email = `session-${randomUUID()}@example.com`;
    const signUp = await callAuth("sign-up/email", {
      name: "Session Tester",
      email,
      password: "local-test-password",
    });
    expect(signUp.status).toBe(200);

    const signIn = await callAuth("sign-in/email", {
      email,
      password: "local-test-password",
    });
    const cookie = getCookieHeader(signIn);
    expect(
      await (await getAuth()).api.getSession({ headers: new Headers({ cookie }) }),
    ).not.toBeNull();

    getDatabase().close();
    database = openLocalPlannerDatabase(getTestDatabasePath());
    auth = await createLocalAuth(getDatabase(), authConfiguration);
    expect(
      await auth.api.getSession({ headers: new Headers({ cookie }) }),
    ).not.toBeNull();

    const signOut = await callAuth("sign-out", {}, cookie);
    expect(signOut.status).toBe(200);
    expect(
      await auth.api.getSession({ headers: new Headers({ cookie }) }),
    ).toBeNull();
  });

  it("requires a local-only URL, a secret, and a non-production environment", () => {
    expect(() =>
      getLocalAuthConfiguration({
        NODE_ENV: "production",
        BETTER_AUTH_SECRET: authConfiguration.secret,
        BETTER_AUTH_URL: authConfiguration.baseURL,
      }),
    ).toThrow(/development-only/);

    expect(() =>
      getLocalAuthConfiguration({
        NODE_ENV: "development",
        BETTER_AUTH_SECRET: authConfiguration.secret,
        BETTER_AUTH_URL: "https://medicaltrack.me",
      }),
    ).toThrow(/loopback/);

    expect(() =>
      getLocalAuthConfiguration({
        NODE_ENV: "development",
        BETTER_AUTH_URL: authConfiguration.baseURL,
      }),
    ).toThrow(/BETTER_AUTH_SECRET/);
  });
});
