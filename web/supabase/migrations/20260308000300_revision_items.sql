-- User-owned revision queue and weak-topic tracking (F06)

CREATE TABLE public.revision_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  plan_id uuid NOT NULL REFERENCES public.study_plans (id) ON DELETE CASCADE,
  source_session_id uuid REFERENCES public.study_sessions (id) ON DELETE SET NULL,
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 160),
  reason text NOT NULL CHECK (
    reason IN ('missed_work', 'partial_work', 'low_confidence', 'manual')
  ),
  confidence_rating integer CHECK (confidence_rating IS NULL OR confidence_rating BETWEEN 1 AND 5),
  status text NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'scheduled', 'completed', 'dismissed')
  ),
  due_date date,
  created_at_ms bigint NOT NULL CHECK (created_at_ms >= 0),
  updated_at_ms bigint NOT NULL CHECK (updated_at_ms >= 0)
);

CREATE INDEX revision_items_by_owner_plan
  ON public.revision_items (owner_user_id, plan_id, status, created_at_ms);

ALTER TABLE public.revision_items ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.revision_items FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.revision_items TO authenticated;

CREATE POLICY revision_items_select_own
  ON public.revision_items FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = owner_user_id);

CREATE POLICY revision_items_insert_own
  ON public.revision_items FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = owner_user_id
    AND EXISTS (
      SELECT 1 FROM public.study_plans
      WHERE study_plans.id = revision_items.plan_id
        AND study_plans.owner_user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY revision_items_update_own
  ON public.revision_items FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = owner_user_id)
  WITH CHECK ((SELECT auth.uid()) = owner_user_id);

CREATE POLICY revision_items_delete_own
  ON public.revision_items FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = owner_user_id);
