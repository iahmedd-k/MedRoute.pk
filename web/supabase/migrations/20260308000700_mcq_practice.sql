-- Rights-reviewed MCQ catalogue and private timed-attempt records.
CREATE TABLE public.practice_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id uuid REFERENCES public.exams(id) ON DELETE SET NULL,
  topic_id uuid REFERENCES public.topics(id) ON DELETE SET NULL,
  stem text NOT NULL CHECK (length(trim(stem)) BETWEEN 5 AND 5000),
  options jsonb NOT NULL CHECK (jsonb_typeof(options) = 'array' AND jsonb_array_length(options) BETWEEN 2 AND 6),
  correct_option_index smallint NOT NULL CHECK (correct_option_index BETWEEN 0 AND 5),
  explanation text NOT NULL CHECK (length(trim(explanation)) BETWEEN 1 AND 5000),
  source_kind text NOT NULL CHECK (source_kind IN ('official_sample','licensed_partner','medicaltrack_authored')),
  source_url text CHECK (source_url IS NULL OR source_url ~* '^https?://'),
  rights_status text NOT NULL DEFAULT 'pending_review' CHECK (rights_status IN ('pending_review','approved','rejected','expired')),
  medical_reviewer text,
  reviewed_at_ms bigint CHECK (reviewed_at_ms IS NULL OR reviewed_at_ms >= 0),
  publication_status text NOT NULL DEFAULT 'draft' CHECK (publication_status IN ('draft','in_review','published','archived')),
  created_at_ms bigint NOT NULL CHECK (created_at_ms >= 0),
  updated_at_ms bigint NOT NULL CHECK (updated_at_ms >= 0),
  CHECK ((rights_status = 'approved' AND medical_reviewer IS NOT NULL AND reviewed_at_ms IS NOT NULL) OR rights_status <> 'approved')
);
CREATE INDEX practice_questions_available ON public.practice_questions(exam_id, topic_id) WHERE publication_status = 'published' AND rights_status = 'approved';

CREATE TABLE public.practice_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id uuid REFERENCES public.study_plans(id) ON DELETE SET NULL,
  exam_id uuid REFERENCES public.exams(id) ON DELETE SET NULL,
  mode text NOT NULL CHECK (mode IN ('practice','timed','review')),
  status text NOT NULL CHECK (status IN ('in_progress','submitted','abandoned','expired')),
  started_at_ms bigint NOT NULL CHECK (started_at_ms >= 0),
  expires_at_ms bigint CHECK (expires_at_ms IS NULL OR expires_at_ms >= started_at_ms),
  submitted_at_ms bigint,
  created_at_ms bigint NOT NULL CHECK (created_at_ms >= 0)
);
CREATE INDEX practice_attempts_by_owner ON public.practice_attempts(owner_user_id, created_at_ms DESC);

CREATE TABLE public.practice_attempt_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id uuid NOT NULL REFERENCES public.practice_attempts(id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES public.practice_questions(id) ON DELETE RESTRICT,
  selected_option_index smallint CHECK (selected_option_index BETWEEN 0 AND 5),
  is_correct boolean,
  answered_at_ms bigint CHECK (answered_at_ms IS NULL OR answered_at_ms >= 0),
  UNIQUE(attempt_id, question_id)
);

ALTER TABLE public.practice_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_attempt_answers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.practice_questions, public.practice_attempts, public.practice_attempt_answers FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.practice_questions TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.practice_attempts, public.practice_attempt_answers TO authenticated;
CREATE POLICY practice_questions_published ON public.practice_questions FOR SELECT TO authenticated USING (publication_status='published' AND rights_status='approved');
CREATE POLICY attempts_own ON public.practice_attempts FOR ALL TO authenticated USING ((SELECT auth.uid())=owner_user_id) WITH CHECK ((SELECT auth.uid())=owner_user_id);
CREATE POLICY answers_own ON public.practice_attempt_answers FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM public.practice_attempts a WHERE a.id=attempt_id AND a.owner_user_id=(SELECT auth.uid()))) WITH CHECK (EXISTS (SELECT 1 FROM public.practice_attempts a WHERE a.id=attempt_id AND a.owner_user_id=(SELECT auth.uid())));
