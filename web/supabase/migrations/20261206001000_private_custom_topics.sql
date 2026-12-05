-- F02: personal learning overlays are private and never part of shared curriculum.
CREATE TABLE public.user_topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  plan_id uuid REFERENCES public.study_plans (id) ON DELETE SET NULL,
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 200),
  subject_name text CHECK (subject_name IS NULL OR length(trim(subject_name)) BETWEEN 1 AND 120),
  estimated_minutes integer CHECK (estimated_minutes IS NULL OR estimated_minutes BETWEEN 5 AND 1440),
  created_at_ms bigint NOT NULL CHECK (created_at_ms >= 0),
  updated_at_ms bigint NOT NULL CHECK (updated_at_ms >= 0)
);

CREATE INDEX user_topics_by_owner_plan ON public.user_topics (owner_user_id, plan_id, created_at_ms, id);
ALTER TABLE public.user_topics ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.user_topics FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.user_topics TO authenticated;
CREATE POLICY user_topics_select_own ON public.user_topics FOR SELECT TO authenticated USING ((SELECT auth.uid()) = owner_user_id);
CREATE POLICY user_topics_insert_own ON public.user_topics FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = owner_user_id);
CREATE POLICY user_topics_update_own ON public.user_topics FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = owner_user_id) WITH CHECK ((SELECT auth.uid()) = owner_user_id);
CREATE POLICY user_topics_delete_own ON public.user_topics FOR DELETE TO authenticated USING ((SELECT auth.uid()) = owner_user_id);
NOTIFY pgrst, 'reload schema';
