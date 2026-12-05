import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ZodError } from "zod";
import type { Database, Json } from "@/types/database.types";
import {
  buildPracticeResult,
  isAttemptExpired,
  practiceModeSchema,
  practiceStatusSchema,
  startPracticeInputSchema,
  type PracticeAnswerFeedback,
  type PracticeAttempt,
  type PracticeMode,
  type PracticeQuestion,
} from "../model";

type Client = SupabaseClient<Database>;
type AttemptRow = {
  id: string;
  mode: string;
  status: string;
  expires_at_ms: number | null;
};
type FeedbackRow = {
  question_id: string;
  selected_option_index: number | null;
  stem: string;
  options: Json;
  correct_option_index: number;
  explanation: string;
  topic_title: string;
};

export class PracticeRepositoryError extends Error {
  constructor(
    message: string,
    readonly status = 500,
  ) {
    super(message);
    this.name = "PracticeRepositoryError";
  }
}

export function practiceErrorStatus(error: unknown): number {
  if (error instanceof PracticeRepositoryError) return error.status;
  if (error instanceof ZodError || error instanceof SyntaxError) return 400;
  return 500;
}

function parseOptions(value: Json): string[] {
  if (
    !Array.isArray(value) ||
    value.length < 2 ||
    value.some((option) => typeof option !== "string")
  ) {
    throw new PracticeRepositoryError("A reviewed question has invalid answer options.");
  }
  return value as string[];
}

function toFeedbackRow(row: FeedbackRow) {
  return {
    questionId: row.question_id,
    stem: row.stem,
    options: parseOptions(row.options),
    selectedOptionIndex: row.selected_option_index,
    correctOptionIndex: row.correct_option_index,
    explanation: row.explanation,
    topicTitle: row.topic_title,
  };
}

async function getOwnedAttempt(
  supabase: Client,
  userId: string,
  attemptId: string,
): Promise<{ row: AttemptRow; mode: PracticeMode; status: PracticeAttempt["status"] }> {
  const { data, error } = await supabase
    .from("practice_attempts")
    .select("id,mode,status,expires_at_ms")
    .eq("id", attemptId)
    .eq("owner_user_id", userId)
    .maybeSingle();

  if (error) throw new PracticeRepositoryError(error.message);
  if (!data) throw new PracticeRepositoryError("Practice attempt was not found.", 404);

  const mode = practiceModeSchema.safeParse(data.mode);
  const status = practiceStatusSchema.safeParse(data.status);
  if (!mode.success || !status.success) {
    throw new PracticeRepositoryError("This practice attempt has invalid saved state.");
  }

  return {
    row: data,
    mode: mode.data,
    status: status.data,
  };
}

async function getTopicTitles(supabase: Client, topicIds: string[]) {
  if (!topicIds.length) return new Map<string, string>();

  const { data, error } = await supabase
    .from("topics")
    .select("id,title")
    .in("id", topicIds);
  if (error) throw new PracticeRepositoryError(error.message);

  return new Map((data ?? []).map((topic) => [topic.id, topic.title]));
}

async function loadFeedbackRows(supabase: Client, attemptId: string): Promise<FeedbackRow[]> {
  const { data, error } = await supabase.rpc("get_practice_attempt_answer_feedback", {
    p_attempt_id: attemptId,
  });
  if (error) throw new PracticeRepositoryError(error.message);
  return data ?? [];
}

async function loadAttemptResult(supabase: Client, attemptId: string) {
  const rows = await loadFeedbackRows(supabase, attemptId);
  if (!rows.length) {
    throw new PracticeRepositoryError("Could not load the saved practice results.");
  }
  return buildPracticeResult(rows.map(toFeedbackRow));
}

async function loadAttemptQuestions(
  supabase: Client,
  questionIds: string[],
): Promise<Map<string, PracticeQuestion>> {
  const { data, error } = await supabase
    .from("practice_questions")
    .select("id,topic_id,stem,options")
    .in("id", questionIds);
  if (error) throw new PracticeRepositoryError(error.message);
  if (!data || data.length !== questionIds.length) {
    throw new PracticeRepositoryError(
      "A question in this attempt is no longer available. Start a new practice or contact support.",
      409,
    );
  }

  const topicIds = [...new Set(data.flatMap((question) => (question.topic_id ? [question.topic_id] : [])))];
  const topicTitles = await getTopicTitles(supabase, topicIds);
  return new Map(
    data.map((question) => [
      question.id,
      {
        id: question.id,
        stem: question.stem,
        options: parseOptions(question.options),
        topicTitle: question.topic_id ? topicTitles.get(question.topic_id) ?? "General" : "General",
      },
    ]),
  );
}

function answerFeedback(rows: FeedbackRow[]): Record<string, PracticeAnswerFeedback> {
  return Object.fromEntries(
    rows.flatMap((row) =>
      row.selected_option_index === null
        ? []
        : [
            [
              row.question_id,
              {
                selectedOptionIndex: row.selected_option_index,
                correctOptionIndex: row.correct_option_index,
                isCorrect: row.selected_option_index === row.correct_option_index,
                explanation: row.explanation,
              },
            ],
          ],
    ),
  );
}

export async function getLatestAttemptId(supabase: Client, userId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from("practice_attempts")
    .select("id")
    .eq("owner_user_id", userId)
    .eq("status", "in_progress")
    .order("created_at_ms", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new PracticeRepositoryError(error.message);
  return data?.id ?? null;
}

export async function startAttempt(
  supabase: Client,
  userId: string,
  raw: unknown,
): Promise<PracticeAttempt> {
  const input = startPracticeInputSchema.parse(raw);
  const now = Date.now();
  let questionQuery = supabase
    .from("practice_questions")
    .select("id,exam_id,topic_id,stem,options")
    .limit(input.questionCount);
  if (input.examId) questionQuery = questionQuery.eq("exam_id", input.examId);

  const { data: questions, error: questionError } = await questionQuery;
  if (questionError) throw new PracticeRepositoryError(questionError.message);
  if (!questions?.length) {
    throw new PracticeRepositoryError(
      "No reviewed practice questions are available for this selection yet.",
      422,
    );
  }
  if (questions.length < input.questionCount) {
    throw new PracticeRepositoryError(
      `Only ${questions.length} reviewed question${questions.length === 1 ? "" : "s"} ${questions.length === 1 ? "is" : "are"} available for this selection. Choose a smaller question count.`,
      422,
    );
  }

  const topicIds = [
    ...new Set(questions.flatMap((question) => (question.topic_id ? [question.topic_id] : []))),
  ];
  const topicTitles = await getTopicTitles(supabase, topicIds);
  const expiresAtMs =
    input.mode === "timed" ? now + (input.durationMinutes ?? questions.length) * 60_000 : null;
  const { data: attempt, error: attemptError } = await supabase
    .from("practice_attempts")
    .insert({
      owner_user_id: userId,
      plan_id: input.planId ?? null,
      exam_id: input.examId ?? null,
      mode: input.mode,
      status: "in_progress",
      started_at_ms: now,
      expires_at_ms: expiresAtMs,
      created_at_ms: now,
    })
    .select("id,status")
    .single();
  if (attemptError) throw new PracticeRepositoryError(attemptError.message);

  const { error: answerError } = await supabase.from("practice_attempt_answers").insert(
    questions.map((question, questionOrder) => ({
      attempt_id: attempt.id,
      question_id: question.id,
      question_order: questionOrder,
    })),
  );
  if (answerError) {
    const { error: abandonError } = await supabase
      .from("practice_attempts")
      .update({ status: "abandoned" })
      .eq("id", attempt.id)
      .eq("owner_user_id", userId);
    const message = abandonError
      ? `${answerError.message} The incomplete attempt could not be marked abandoned: ${abandonError.message}`
      : answerError.message;
    throw new PracticeRepositoryError(`Could not save practice questions: ${message}`);
  }

  return {
    id: attempt.id,
    mode: input.mode,
    status: "in_progress",
    expiresAtMs,
    questions: questions.map((question) => ({
      id: question.id,
      stem: question.stem,
      options: parseOptions(question.options),
      topicTitle: question.topic_id ? topicTitles.get(question.topic_id) ?? "General" : "General",
    })),
    answers: {},
    feedback: {},
    result: null,
  };
}

export async function getAttempt(
  supabase: Client,
  userId: string,
  attemptId: string,
): Promise<PracticeAttempt> {
  const { row, mode, status } = await getOwnedAttempt(supabase, userId, attemptId);
  if (status === "abandoned") {
    throw new PracticeRepositoryError("This attempt was not saved completely.", 409);
  }

  if (status === "submitted" || status === "expired") {
    const result = await loadAttemptResult(supabase, attemptId);
    const answers = Object.fromEntries(
      result.answers.map((answer) => [answer.questionId, answer.selectedOptionIndex]),
    );
    const feedback = Object.fromEntries(
      result.answers.flatMap((answer) =>
        answer.selectedOptionIndex === null
          ? []
          : [
              [
                answer.questionId,
                {
                  selectedOptionIndex: answer.selectedOptionIndex,
                  correctOptionIndex: answer.correctOptionIndex,
                  isCorrect: answer.isCorrect,
                  explanation: answer.explanation,
                },
              ],
            ],
      ),
    );

    return {
      id: row.id,
      mode,
      status,
      expiresAtMs: row.expires_at_ms,
      questions: result.answers.map(({ questionId, stem, options, topicTitle }) => ({
        id: questionId,
        stem,
        options,
        topicTitle,
      })),
      answers,
      feedback,
      result,
    };
  }

  const { data: answerRows, error: answerError } = await supabase
    .from("practice_attempt_answers")
    .select("question_id,selected_option_index,question_order")
    .eq("attempt_id", attemptId)
    .order("question_order", { ascending: true });
  if (answerError) throw new PracticeRepositoryError(answerError.message);
  if (!answerRows?.length) {
    throw new PracticeRepositoryError("This practice attempt has no saved questions.", 409);
  }

  const questionIds = answerRows.map((answer) => answer.question_id);
  const questions = await loadAttemptQuestions(supabase, questionIds);
  const feedbackRows = mode === "timed" ? [] : await loadFeedbackRows(supabase, attemptId);

  return {
    id: row.id,
    mode,
    status,
    expiresAtMs: row.expires_at_ms,
    questions: answerRows.flatMap((answer) => {
      const question = questions.get(answer.question_id);
      return question ? [question] : [];
    }),
    answers: Object.fromEntries(
      answerRows.map((answer) => [answer.question_id, answer.selected_option_index]),
    ),
    feedback: answerFeedback(feedbackRows),
    result: null,
  };
}

export async function saveAttemptAnswer(
  supabase: Client,
  userId: string,
  attemptId: string,
  questionId: string,
  selectedOptionIndex: number | null,
): Promise<PracticeAnswerFeedback | null> {
  const { row, mode, status } = await getOwnedAttempt(supabase, userId, attemptId);
  if (status !== "in_progress" || isAttemptExpired(row.expires_at_ms)) {
    throw new PracticeRepositoryError(
      "This practice attempt is no longer accepting answers. Submit it to see results.",
      409,
    );
  }

  const { data: answer, error: answerError } = await supabase
    .from("practice_attempt_answers")
    .select("question_id")
    .eq("attempt_id", attemptId)
    .eq("question_id", questionId)
    .maybeSingle();
  if (answerError) throw new PracticeRepositoryError(answerError.message);
  if (!answer) {
    throw new PracticeRepositoryError("That question is not part of this attempt.", 404);
  }

  const { data: question, error: questionError } = await supabase
    .from("practice_questions")
    .select("options")
    .eq("id", questionId)
    .maybeSingle();
  if (questionError) throw new PracticeRepositoryError(questionError.message);
  if (!question) {
    throw new PracticeRepositoryError("This question is no longer available.", 409);
  }

  const options = parseOptions(question.options);
  if (selectedOptionIndex !== null && selectedOptionIndex >= options.length) {
    throw new PracticeRepositoryError("Choose one of the available answer options.", 400);
  }

  const { data: updatedAnswer, error: updateError } = await supabase
    .from("practice_attempt_answers")
    .update({
      selected_option_index: selectedOptionIndex,
      answered_at_ms: selectedOptionIndex === null ? null : Date.now(),
    })
    .eq("attempt_id", attemptId)
    .eq("question_id", questionId)
    .select("question_id")
    .maybeSingle();
  if (updateError) throw new PracticeRepositoryError(updateError.message);
  if (!updatedAnswer) {
    throw new PracticeRepositoryError("Could not save the answer for this attempt.", 409);
  }

  if (selectedOptionIndex === null || mode === "timed") return null;

  const feedback = (await loadFeedbackRows(supabase, attemptId)).find(
    (item) => item.question_id === questionId,
  );
  if (!feedback || feedback.selected_option_index === null) {
    throw new PracticeRepositoryError("Could not load feedback for the saved answer.");
  }
  return {
    selectedOptionIndex: feedback.selected_option_index,
    correctOptionIndex: feedback.correct_option_index,
    isCorrect: feedback.selected_option_index === feedback.correct_option_index,
    explanation: feedback.explanation,
  };
}

export async function submitAttempt(
  supabase: Client,
  userId: string,
  attemptId: string,
): Promise<PracticeAttempt> {
  const { row, status } = await getOwnedAttempt(supabase, userId, attemptId);
  if (status === "abandoned") {
    throw new PracticeRepositoryError("This attempt was not saved completely.", 409);
  }

  if (status === "in_progress") {
    const finalStatus = isAttemptExpired(row.expires_at_ms) ? "expired" : "submitted";
    const { data, error } = await supabase
      .from("practice_attempts")
      .update({ status: finalStatus, submitted_at_ms: Date.now() })
      .eq("id", attemptId)
      .eq("owner_user_id", userId)
      .eq("status", "in_progress")
      .select("id")
      .maybeSingle();
    if (error) throw new PracticeRepositoryError(error.message);
    if (!data) throw new PracticeRepositoryError("This attempt has already changed state.", 409);
  }

  return getAttempt(supabase, userId, attemptId);
}
