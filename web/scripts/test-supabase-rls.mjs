import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import {
  createSupabaseDatabaseClient,
  loadLocalEnvironmentFiles,
} from "./check-supabase-connection.mjs";

async function setAuthenticatedUser(client, userId) {
  await client.query("RESET ROLE");
  await client.query("SET LOCAL ROLE authenticated");
  const claims = JSON.stringify({ sub: userId, role: "authenticated" });
  await client.query("SELECT set_config('request.jwt.claim.sub', $1, true)", [userId]);
  await client.query("SELECT set_config('request.jwt.claim.role', 'authenticated', true)");
  await client.query("SELECT set_config('request.jwt.claims', $1, true)", [claims]);
}

async function expectDenied(client, query, values) {
  await client.query("SAVEPOINT expected_denial");
  let denied = false;
  try {
    await client.query(query, values);
  } catch (error) {
    if (!error || typeof error !== "object" || !("code" in error) || error.code !== "42501") {
      throw error;
    }
    denied = true;
  }
  await client.query("ROLLBACK TO SAVEPOINT expected_denial");
  assert.equal(denied, true, "Expected RLS or grants to deny this operation.");
}

async function expectRpcError(client, args, expectedMessage) {
  await client.query("SAVEPOINT expected_rpc_error");
  let receivedExpectedError = false;
  try {
    await client.query(
      "SELECT public.complete_onboarding($1, $2, $3)",
      args,
    );
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      "message" in error &&
      error.code === "P0001" &&
      error.message === expectedMessage
    ) {
      receivedExpectedError = true;
    } else {
      throw error;
    }
  }
  await client.query("ROLLBACK TO SAVEPOINT expected_rpc_error");
  assert.equal(receivedExpectedError, true, `Expected onboarding error ${expectedMessage}.`);
}

async function createAuthUser(client, userId, email) {
  await client.query(
    `INSERT INTO auth.users
      (id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
    VALUES ($1, 'authenticated', 'authenticated', $2, '', now(), now(), now())`,
    [userId, email],
  );
}

async function main() {
  await loadLocalEnvironmentFiles();
  const client = createSupabaseDatabaseClient();
  let connected = false;
  const userA = randomUUID();
  const userB = randomUUID();
  const userC = randomUUID();
  let success = false;

  try {
    await client.connect();
    connected = true;
    await client.query("BEGIN");
    await createAuthUser(client, userA, `rls-${userA}@example.invalid`);
    await createAuthUser(client, userB, `rls-${userB}@example.invalid`);
    await createAuthUser(client, userC, `rls-${userC}@example.invalid`);

    await setAuthenticatedUser(client, userA);
    const createdA = await client.query(
      "SELECT public.complete_onboarding($1, $2, $3) AS result",
      ["unsure", "User A plan", null],
    );
    const planA = createdA.rows[0].result.plan;
    assert.equal(createdA.rows[0].result.profile.userId, userA);
    assert.equal(planA.ownerUserId, userA);
    await client.query(
      `INSERT INTO public.availability_blocks
        (plan_id, title, kind, starts_at_ms, ends_at_ms, created_at_ms)
      VALUES ($1, 'A shift', 'shift', 100, 200, 300)`,
      [planA.id],
    );
    await client.query(
      `INSERT INTO public.study_sessions
        (plan_id, title, status, planned_duration_minutes, completed_duration_minutes, created_at_ms, updated_at_ms)
      VALUES ($1, 'A session', 'planned', 30, 0, 300, 300)`,
      [planA.id],
    );
    await expectRpcError(client, ["unsure", "Duplicate onboarding", null], "ONBOARDING_ALREADY_COMPLETED");

    await setAuthenticatedUser(client, userC);
    const createdPlanC = await client.query(
      `INSERT INTO public.study_plans
        (owner_user_id, title, status, created_at_ms, updated_at_ms)
      VALUES ($1, 'Pre-existing active plan', 'active', 300, 300)
      RETURNING id`,
      [userC],
    );
    await expectRpcError(client, ["unsure", "Must roll back", null], "ACTIVE_STUDY_PLAN_EXISTS");
    const profileC = await client.query(
      "SELECT count(*)::int AS count FROM public.user_profiles WHERE user_id = $1",
      [userC],
    );
    assert.equal(profileC.rows[0].count, 0, "Failed onboarding must roll back its profile insert.");
    assert.ok(createdPlanC.rows[0].id);

    await setAuthenticatedUser(client, userB);
    for (const table of ["user_profiles", "study_plans", "availability_blocks", "study_sessions"]) {
      const { rows } = await client.query(`SELECT count(*)::int AS count FROM public.${table}`);
      assert.equal(rows[0].count, 0, `User B must not read User A's ${table}.`);
    }
    const hiddenUpdate = await client.query(
      "UPDATE public.study_plans SET title = 'Unauthorized change' WHERE id = $1",
      [planA.id],
    );
    assert.equal(hiddenUpdate.rowCount, 0, "User B must not update User A's plan.");
    await expectDenied(
      client,
      `INSERT INTO public.study_plans
        (owner_user_id, title, status, created_at_ms, updated_at_ms)
      VALUES ($1, 'Cross-user plan', 'active', 400, 400)`,
      [userA],
    );
    await expectDenied(
      client,
      `INSERT INTO public.availability_blocks
        (plan_id, title, kind, starts_at_ms, ends_at_ms, created_at_ms)
      VALUES ($1, 'Cross-user block', 'study', 400, 500, 600)`,
      [planA.id],
    );
    await expectDenied(
      client,
      "DELETE FROM public.study_sessions WHERE plan_id = $1",
      [planA.id],
    );

    await client.query("RESET ROLE");
    await client.query("SET LOCAL ROLE anon");
    await expectDenied(client, "SELECT * FROM public.study_plans", []);

    await setAuthenticatedUser(client, userB);
    const createdB = await client.query(
      "SELECT public.complete_onboarding($1, $2, $3) AS result",
      ["international_candidate", "User B plan", null],
    );
    assert.equal(createdB.rows[0].result.plan.ownerUserId, userB);

    await setAuthenticatedUser(client, userA);
    const ownA = await client.query("SELECT id FROM public.study_plans");
    assert.deepEqual(ownA.rows.map((row) => row.id), [planA.id]);

    await client.query("ROLLBACK");
    success = true;
  } finally {
    if (connected) {
      if (!success) {
        await client.query("ROLLBACK").catch(() => {});
      }
      await client.end();
    }
  }

  console.log("Supabase RLS integration checks passed for two users and anon.");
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
      `Supabase RLS integration checks failed${code}: ${
        error instanceof Error ? error.message : "Unexpected error."
      }`,
    );
    process.exitCode = 1;
  }
}
