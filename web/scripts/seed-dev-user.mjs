import { randomBytes, randomUUID } from "node:crypto";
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

async function upsertSeededAccount(
  client,
  { email, password, studyStage, planTitle, seedSampleRecords },
) {
  await client.query("RESET ROLE");
  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await client.query(
    "SELECT id FROM auth.users WHERE lower(email) = $1 LIMIT 1",
    [normalizedEmail],
  );

  let userId;
  let createdUser = false;

  if (existingUser.rowCount && existingUser.rows[0]?.id) {
    userId = existingUser.rows[0].id;
    await client.query(
      `UPDATE auth.users
       SET encrypted_password = extensions.crypt($2, extensions.gen_salt('bf')),
           email_confirmed_at = COALESCE(email_confirmed_at, now()),
           confirmation_token = COALESCE(confirmation_token, ''),
           recovery_token = COALESCE(recovery_token, ''),
           email_change_token_new = COALESCE(email_change_token_new, ''),
           email_change = COALESCE(email_change, ''),
           updated_at = now()
       WHERE id = $1`,
      [userId, password],
    );
  } else {
    userId = randomUUID();
    createdUser = true;
    await client.query(
      `INSERT INTO auth.users (
         id,
         instance_id,
         aud,
         role,
         email,
         encrypted_password,
         email_confirmed_at,
         confirmation_token,
         recovery_token,
         email_change_token_new,
         email_change,
         raw_app_meta_data,
         raw_user_meta_data,
         created_at,
         updated_at
       ) VALUES (
         $1,
         '00000000-0000-0000-0000-000000000000',
         'authenticated',
         'authenticated',
         $2,
         extensions.crypt($3, extensions.gen_salt('bf')),
         now(),
         '',
         '',
         '',
         '',
         '{"provider":"email","providers":["email"]}'::jsonb,
         '{}'::jsonb,
         now(),
         now()
       )`,
      [userId, normalizedEmail, password],
    );

    await client.query(
      `INSERT INTO auth.identities (
         id,
         user_id,
         provider_id,
         identity_data,
         provider,
         last_sign_in_at,
         created_at,
         updated_at
       ) VALUES (
         $1::uuid,
         $2::uuid,
         $3::text,
         jsonb_build_object('sub', $3::text, 'email', $4::text),
         'email',
         now(),
         now(),
         now()
       )`,
      [randomUUID(), userId, userId, normalizedEmail],
    );
  }

  await setAuthenticatedUser(client, userId);

  const existingProfile = await client.query(
    "SELECT user_id FROM public.user_profiles WHERE user_id = $1 LIMIT 1",
    [userId],
  );

  let planId;
  if (existingProfile.rowCount === 0) {
    const created = await client.query(
      "SELECT public.complete_onboarding($1, $2, $3) AS result",
      [studyStage, planTitle, null],
    );
    planId = created.rows[0].result.plan.id;
  } else {
    const activePlan = await client.query(
      "SELECT id FROM public.study_plans WHERE owner_user_id = $1 AND status = 'active' LIMIT 1",
      [userId],
    );
    planId = activePlan.rows[0]?.id ?? null;
  }

  if (seedSampleRecords && planId) {
    const blockCount = await client.query(
      "SELECT count(*)::int AS count FROM public.availability_blocks WHERE plan_id = $1",
      [planId],
    );
    if (blockCount.rows[0].count === 0) {
      const now = Date.now();
      const todayStart = Date.UTC(
        new Date(now).getUTCFullYear(),
        new Date(now).getUTCMonth(),
        new Date(now).getUTCDate(),
      );
      await client.query(
        `INSERT INTO public.availability_blocks
          (plan_id, title, kind, starts_at_ms, ends_at_ms, created_at_ms)
         VALUES
          ($1, '[DEV SEED] Morning Ward Shift', 'shift', $2, $3, $4),
          ($1, '[DEV SEED] Evening Study Slot', 'study', $5, $6, $4)`,
        [
          planId,
          todayStart + 8 * 3_600_000,
          todayStart + 14 * 3_600_000,
          now,
          todayStart + 18 * 3_600_000,
          todayStart + 20 * 3_600_000,
        ],
      );
    }

    const sessionCount = await client.query(
      "SELECT count(*)::int AS count FROM public.study_sessions WHERE plan_id = $1",
      [planId],
    );
    if (sessionCount.rows[0].count === 0) {
      const now = Date.now();
      const todayStart = Date.UTC(
        new Date(now).getUTCFullYear(),
        new Date(now).getUTCMonth(),
        new Date(now).getUTCDate(),
      );
      await client.query(
        `INSERT INTO public.study_sessions
          (plan_id, title, status, scheduled_at_ms, planned_duration_minutes, completed_duration_minutes, created_at_ms, updated_at_ms)
         VALUES
          ($1, '[DEV SEED] Brachial Plexus & Upper Limb', 'planned', $2, 60, 0, $3, $3),
          ($1, '[DEV SEED] Renal Physiology Loop Diuretics', 'completed', $4, 45, 45, $3, $3)`,
        [planId, todayStart + 18 * 3_600_000, now, todayStart - 24 * 3_600_000 + 18 * 3_600_000],
      );
    }
  }

  return { createdUser, userId, email: normalizedEmail, planId };
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to seed development credentials in NODE_ENV=production.");
  }

  await loadLocalEnvironmentFiles();
  const userEmail = process.env.SEED_USER_EMAIL ?? "dev.learner@medicaltrack.local";
  const userPassword =
    process.env.SEED_USER_PASSWORD?.trim() ||
    `MedTrack-${randomBytes(9).toString("base64url")}!`;
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "dev.admin@medicaltrack.local";
  const adminPassword =
    process.env.SEED_ADMIN_PASSWORD?.trim() ||
    `MedTrackAdmin-${randomBytes(9).toString("base64url")}!`;

  const client = createSupabaseDatabaseClient();
  let connected = false;

  try {
    await client.connect();
    connected = true;
    await client.query("BEGIN");

    const learner = await upsertSeededAccount(client, {
      email: userEmail,
      password: userPassword,
      studyStage: "mbbs_bds_student",
      planTitle: "[DEV SEED] FCPS Part-I Study Plan",
      seedSampleRecords: true,
    });

    const admin = await upsertSeededAccount(client, {
      email: adminEmail,
      password: adminPassword,
      studyStage: "postgraduate_trainee",
      planTitle: "[DEV SEED] Admin Governance Plan",
      seedSampleRecords: false,
    });

    await client.query("RESET ROLE");
    await client.query("COMMIT");

    console.log(
      JSON.stringify(
        {
          seeded: true,
          learner: { ...learner, passwordFromEnv: Boolean(process.env.SEED_USER_PASSWORD?.trim()) },
          admin: { ...admin, passwordFromEnv: Boolean(process.env.SEED_ADMIN_PASSWORD?.trim()) },
        },
        null,
        2,
      ),
    );
  } catch (error) {
    if (connected) {
      await client.query("ROLLBACK").catch(() => {});
    }
    throw error;
  } finally {
    if (connected) {
      await client.end();
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  });
}
