CREATE TABLE public.flashcards (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 plan_id uuid REFERENCES public.study_plans(id) ON DELETE SET NULL, title text NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 160),
 front_text text NOT NULL CHECK(length(trim(front_text)) BETWEEN 1 AND 5000), back_text text NOT NULL CHECK(length(trim(back_text)) BETWEEN 1 AND 5000),
 subject_name text, due_at_ms bigint NOT NULL, interval_days integer NOT NULL DEFAULT 0 CHECK(interval_days BETWEEN 0 AND 3650), ease_factor numeric NOT NULL DEFAULT 2.5 CHECK(ease_factor BETWEEN 1.3 AND 3.5), repetitions integer NOT NULL DEFAULT 0 CHECK(repetitions>=0), lapses integer NOT NULL DEFAULT 0 CHECK(lapses>=0), created_at_ms bigint NOT NULL, updated_at_ms bigint NOT NULL);
CREATE INDEX flashcards_due ON public.flashcards(owner_user_id,due_at_ms);
ALTER TABLE public.flashcards ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.flashcards FROM PUBLIC,anon,authenticated; GRANT SELECT,INSERT,UPDATE,DELETE ON public.flashcards TO authenticated;
CREATE POLICY flashcards_own ON public.flashcards FOR ALL TO authenticated USING((SELECT auth.uid())=owner_user_id) WITH CHECK((SELECT auth.uid())=owner_user_id);
