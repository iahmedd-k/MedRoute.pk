ALTER TABLE public.practice_attempt_answers
  ADD COLUMN question_order integer NOT NULL DEFAULT 0 CHECK (question_order >= 0);

UPDATE public.practice_attempt_answers AS answer
SET is_correct = NULL
FROM public.practice_attempts AS attempt
WHERE attempt.id = answer.attempt_id
  AND attempt.mode = 'timed'
  AND attempt.status = 'in_progress';

REVOKE SELECT ON public.practice_questions FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, exam_id, topic_id, stem, options)
  ON public.practice_questions TO authenticated;

REVOKE INSERT, UPDATE ON public.practice_attempt_answers FROM PUBLIC, anon, authenticated;
GRANT INSERT (attempt_id, question_id, question_order)
  ON public.practice_attempt_answers TO authenticated;
GRANT UPDATE (selected_option_index, answered_at_ms)
  ON public.practice_attempt_answers TO authenticated;

CREATE OR REPLACE FUNCTION public.get_practice_attempt_answer_feedback(p_attempt_id uuid)
RETURNS TABLE (
  question_id uuid,
  selected_option_index smallint,
  stem text,
  options jsonb,
  correct_option_index smallint,
  explanation text,
  topic_title text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    answer.question_id,
    answer.selected_option_index,
    question.stem,
    question.options,
    question.correct_option_index,
    question.explanation,
    COALESCE(topic.title, 'General')
  FROM public.practice_attempts AS attempt
  JOIN public.practice_attempt_answers AS answer
    ON answer.attempt_id = attempt.id
  JOIN public.practice_questions AS question
    ON question.id = answer.question_id
  LEFT JOIN public.topics AS topic
    ON topic.id = question.topic_id
  WHERE attempt.id = p_attempt_id
    AND attempt.owner_user_id = (SELECT auth.uid())
    AND (
      attempt.status IN ('submitted', 'expired')
      OR (
        attempt.status = 'in_progress'
        AND attempt.mode IN ('practice', 'review')
        AND answer.selected_option_index IS NOT NULL
      )
    )
  ORDER BY answer.question_order, answer.question_id;
$$;

REVOKE ALL ON FUNCTION public.get_practice_attempt_answer_feedback(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_practice_attempt_answer_feedback(uuid) TO authenticated;
