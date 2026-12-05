-- F01: preserve private stage changes and allow saved plans alongside one active plan.
CREATE TABLE public.profile_stage_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  previous_stage text NOT NULL CHECK (previous_stage IN ('mbbs_bds_student', 'graduate_house_officer', 'postgraduate_trainee', 'international_candidate', 'unsure')),
  next_stage text NOT NULL CHECK (next_stage IN ('mbbs_bds_student', 'graduate_house_officer', 'postgraduate_trainee', 'international_candidate', 'unsure')),
  changed_at_ms bigint NOT NULL CHECK (changed_at_ms >= 0),
  CHECK (previous_stage <> next_stage)
);

CREATE INDEX profile_stage_history_by_owner_changed
  ON public.profile_stage_history (owner_user_id, changed_at_ms DESC, id DESC);

ALTER TABLE public.profile_stage_history ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.profile_stage_history FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.profile_stage_history TO authenticated;

CREATE POLICY profile_stage_history_select_own
  ON public.profile_stage_history FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = owner_user_id);

CREATE OR REPLACE FUNCTION public.record_profile_stage_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  IF OLD.study_stage IS DISTINCT FROM NEW.study_stage THEN
    INSERT INTO public.profile_stage_history (owner_user_id, previous_stage, next_stage, changed_at_ms)
    VALUES (NEW.user_id, OLD.study_stage, NEW.study_stage, NEW.updated_at_ms);
  END IF;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER user_profiles_record_stage_change
  AFTER UPDATE OF study_stage ON public.user_profiles
  FOR EACH ROW EXECUTE FUNCTION public.record_profile_stage_change();

ALTER TABLE public.study_plans DROP CONSTRAINT IF EXISTS study_plans_status_check;
ALTER TABLE public.study_plans ADD CONSTRAINT study_plans_status_check
  CHECK (status IN ('active', 'inactive', 'archived'));

CREATE OR REPLACE FUNCTION public.activate_study_plan(p_plan_id uuid)
RETURNS public.study_plans
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
DECLARE
  current_user_id uuid := auth.uid();
  selected_plan public.study_plans;
  current_time_ms bigint := floor(extract(epoch FROM clock_timestamp()) * 1000)::bigint;
BEGIN
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED' USING ERRCODE = '28000';
  END IF;
  SELECT * INTO selected_plan FROM public.study_plans
    WHERE id = p_plan_id AND owner_user_id = current_user_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'PLAN_NOT_FOUND' USING ERRCODE = 'P0001';
  END IF;
  IF selected_plan.status = 'archived' THEN
    RAISE EXCEPTION 'PLAN_ARCHIVED' USING ERRCODE = 'P0001';
  END IF;
  UPDATE public.study_plans SET status = 'inactive', updated_at_ms = current_time_ms
    WHERE owner_user_id = current_user_id AND status = 'active' AND id <> p_plan_id;
  UPDATE public.study_plans SET status = 'active', updated_at_ms = current_time_ms
    WHERE id = p_plan_id RETURNING * INTO selected_plan;
  RETURN selected_plan;
END;
$function$;

REVOKE ALL ON FUNCTION public.activate_study_plan(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.activate_study_plan(uuid) TO authenticated;

NOTIFY pgrst, 'reload schema';
