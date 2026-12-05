CREATE TABLE public.user_profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  study_stage text NOT NULL CHECK (
    study_stage IN (
      'mbbs_bds_student',
      'graduate_house_officer',
      'postgraduate_trainee',
      'international_candidate',
      'unsure'
    )
  ),
  created_at_ms bigint NOT NULL CHECK (created_at_ms >= 0),
  updated_at_ms bigint NOT NULL CHECK (updated_at_ms >= 0)
);

CREATE TABLE public.study_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 120),
  target_date date,
  status text NOT NULL CHECK (status IN ('active', 'archived')),
  created_at_ms bigint NOT NULL CHECK (created_at_ms >= 0),
  updated_at_ms bigint NOT NULL CHECK (updated_at_ms >= 0)
);

CREATE UNIQUE INDEX one_active_study_plan_per_user
  ON public.study_plans (owner_user_id)
  WHERE status = 'active';

CREATE INDEX study_plans_by_owner_created
  ON public.study_plans (owner_user_id, created_at_ms, id);

CREATE TABLE public.availability_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES public.study_plans (id) ON DELETE CASCADE,
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 120),
  kind text NOT NULL CHECK (kind IN ('study', 'class', 'shift', 'rest', 'busy')),
  starts_at_ms bigint NOT NULL CHECK (starts_at_ms >= 0),
  ends_at_ms bigint NOT NULL CHECK (ends_at_ms > starts_at_ms),
  created_at_ms bigint NOT NULL CHECK (created_at_ms >= 0)
);

CREATE INDEX availability_blocks_by_plan_start
  ON public.availability_blocks (plan_id, starts_at_ms, id);

CREATE TABLE public.study_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES public.study_plans (id) ON DELETE CASCADE,
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 160),
  status text NOT NULL CHECK (
    status IN ('planned', 'completed', 'partial', 'missed', 'deferred')
  ),
  scheduled_at_ms bigint CHECK (scheduled_at_ms IS NULL OR scheduled_at_ms >= 0),
  planned_duration_minutes integer NOT NULL CHECK (
    planned_duration_minutes BETWEEN 1 AND 1440
  ),
  completed_duration_minutes integer NOT NULL DEFAULT 0 CHECK (
    completed_duration_minutes BETWEEN 0 AND planned_duration_minutes
  ),
  created_at_ms bigint NOT NULL CHECK (created_at_ms >= 0),
  updated_at_ms bigint NOT NULL CHECK (updated_at_ms >= 0)
);

CREATE INDEX study_sessions_by_plan_schedule
  ON public.study_sessions (plan_id, scheduled_at_ms, created_at_ms, id);

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.availability_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.user_profiles, public.study_plans,
  public.availability_blocks, public.study_sessions
  FROM PUBLIC, anon, authenticated;

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.user_profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.study_plans TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.availability_blocks TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.study_sessions TO authenticated;

CREATE POLICY user_profiles_select_own
  ON public.user_profiles FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY user_profiles_insert_own
  ON public.user_profiles FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY user_profiles_update_own
  ON public.user_profiles FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY study_plans_select_own
  ON public.study_plans FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = owner_user_id);

CREATE POLICY study_plans_insert_own
  ON public.study_plans FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = owner_user_id);

CREATE POLICY study_plans_update_own
  ON public.study_plans FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = owner_user_id)
  WITH CHECK ((SELECT auth.uid()) = owner_user_id);

CREATE POLICY availability_blocks_select_own
  ON public.availability_blocks FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.study_plans
      WHERE study_plans.id = availability_blocks.plan_id
        AND study_plans.owner_user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY availability_blocks_insert_own
  ON public.availability_blocks FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.study_plans
      WHERE study_plans.id = availability_blocks.plan_id
        AND study_plans.owner_user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY availability_blocks_update_own
  ON public.availability_blocks FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.study_plans
      WHERE study_plans.id = availability_blocks.plan_id
        AND study_plans.owner_user_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.study_plans
      WHERE study_plans.id = availability_blocks.plan_id
        AND study_plans.owner_user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY study_sessions_select_own
  ON public.study_sessions FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.study_plans
      WHERE study_plans.id = study_sessions.plan_id
        AND study_plans.owner_user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY study_sessions_insert_own
  ON public.study_sessions FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.study_plans
      WHERE study_plans.id = study_sessions.plan_id
        AND study_plans.owner_user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY study_sessions_update_own
  ON public.study_sessions FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.study_plans
      WHERE study_plans.id = study_sessions.plan_id
        AND study_plans.owner_user_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.study_plans
      WHERE study_plans.id = study_sessions.plan_id
        AND study_plans.owner_user_id = (SELECT auth.uid())
    )
  );

CREATE FUNCTION public.complete_onboarding(
  p_study_stage text,
  p_plan_title text,
  p_target_date date
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
DECLARE
  current_user_id uuid := auth.uid();
  current_time_ms bigint := floor(extract(epoch FROM clock_timestamp()) * 1000)::bigint;
  saved_profile public.user_profiles;
  saved_plan public.study_plans;
BEGIN
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED' USING ERRCODE = '28000';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.user_profiles
    WHERE user_id = current_user_id
  ) THEN
    RAISE EXCEPTION 'ONBOARDING_ALREADY_COMPLETED' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.user_profiles (user_id, study_stage, created_at_ms, updated_at_ms)
  VALUES (current_user_id, p_study_stage, current_time_ms, current_time_ms)
  RETURNING * INTO saved_profile;

  INSERT INTO public.study_plans (
    owner_user_id,
    title,
    target_date,
    status,
    created_at_ms,
    updated_at_ms
  )
  VALUES (
    current_user_id,
    p_plan_title,
    p_target_date,
    'active',
    current_time_ms,
    current_time_ms
  )
  RETURNING * INTO saved_plan;

  RETURN pg_catalog.jsonb_build_object(
    'profile', pg_catalog.jsonb_build_object(
      'userId', saved_profile.user_id,
      'studyStage', saved_profile.study_stage,
      'createdAtMs', saved_profile.created_at_ms,
      'updatedAtMs', saved_profile.updated_at_ms
    ),
    'plan', pg_catalog.jsonb_build_object(
      'id', saved_plan.id,
      'ownerUserId', saved_plan.owner_user_id,
      'title', saved_plan.title,
      'targetDate', saved_plan.target_date,
      'status', saved_plan.status,
      'createdAtMs', saved_plan.created_at_ms,
      'updatedAtMs', saved_plan.updated_at_ms
    )
  );
EXCEPTION
  WHEN unique_violation THEN
    IF EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE user_id = current_user_id
    ) THEN
      RAISE EXCEPTION 'ONBOARDING_ALREADY_COMPLETED' USING ERRCODE = 'P0001';
    END IF;
    RAISE EXCEPTION 'ACTIVE_STUDY_PLAN_EXISTS' USING ERRCODE = 'P0001';
END;
$function$;

REVOKE ALL ON FUNCTION public.complete_onboarding(text, text, date)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.complete_onboarding(text, text, date)
  TO authenticated;

NOTIFY pgrst, 'reload schema';
