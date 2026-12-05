-- Private user-owned study notes, personal books, links, and PDF references (F08)

CREATE TABLE public.library_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  plan_id uuid REFERENCES public.study_plans (id) ON DELETE SET NULL,
  item_type text NOT NULL CHECK (item_type IN ('note', 'book', 'link', 'pdf_ref')),
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 160),
  subject_name text,
  content_text text,
  resource_url text CHECK (resource_url IS NULL OR resource_url ~* '^https?://'),
  created_at_ms bigint NOT NULL CHECK (created_at_ms >= 0),
  updated_at_ms bigint NOT NULL CHECK (updated_at_ms >= 0)
);

CREATE INDEX library_items_by_owner_created
  ON public.library_items (owner_user_id, created_at_ms DESC);

ALTER TABLE public.library_items ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.library_items FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.library_items TO authenticated;

CREATE POLICY library_items_select_own
  ON public.library_items FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = owner_user_id);

CREATE POLICY library_items_insert_own
  ON public.library_items FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = owner_user_id);

CREATE POLICY library_items_update_own
  ON public.library_items FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = owner_user_id)
  WITH CHECK ((SELECT auth.uid()) = owner_user_id);

CREATE POLICY library_items_delete_own
  ON public.library_items FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = owner_user_id);
