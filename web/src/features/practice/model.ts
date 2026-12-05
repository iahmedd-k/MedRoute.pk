import { z } from "zod";

export const practiceModeSchema = z.enum(["practice", "timed", "review"]);
export const practiceStatusSchema = z.enum(["in_progress", "submitted", "abandoned", "expired"]);
export const practiceAttemptIdSchema = z.string().uuid();
export const answerIndexSchema = z.number().int().min(0).max(5).nullable();
export const startPracticeInputSchema = z.object({
  examId: z.string().uuid().nullable().optional(),
  planId: z.string().uuid().nullable().optional(),
  mode: practiceModeSchema,
  questionCount: z.number().int().min(1).max(100),
  durationMinutes: z.number().int().min(1).max(360).nullable().optional(),
});
export const saveAnswerInputSchema = z.object({ selectedOptionIndex: answerIndexSchema });

export type PracticeMode = z.infer<typeof practiceModeSchema>;
export type PracticeStatus = z.infer<typeof practiceStatusSchema>;

export type PracticeQuestion = {
  id: string;
  stem: string;
  options: string[];
  topicTitle: string;
};

export type PracticeAnswerFeedback = {
  selectedOptionIndex: number;
  correctOptionIndex: number;
  isCorrect: boolean;
  explanation: string;
};

export type PracticeResultAnswer = {
  questionId: string;
  stem: string;
  options: string[];
  selectedOptionIndex: number | null;
  correctOptionIndex: number;
  isCorrect: boolean;
  explanation: string;
  topicTitle: string;
};

export type PracticeResult = {
  answers: PracticeResultAnswer[];
  score: ReturnType<typeof scoreAttempt>;
};

export type PracticeAttempt = {
  id: string;
  mode: PracticeMode;
  status: PracticeStatus;
  expiresAtMs: number | null;
  questions: PracticeQuestion[];
  answers: Record<string, number | null>;
  feedback: Record<string, PracticeAnswerFeedback>;
  result: PracticeResult | null;
};

export function isAttemptExpired(expiresAtMs: number | null, nowMs = Date.now()): boolean {
  return expiresAtMs !== null && nowMs >= expiresAtMs;
}

export function adjacentQuestionIndex(
  currentIndex: number,
  questionCount: number,
  direction: -1 | 1,
): number {
  if (questionCount <= 0) return 0;
  return Math.min(questionCount - 1, Math.max(0, currentIndex + direction));
}

export function scoreAttempt(
  answers: ReadonlyArray<{ selectedOptionIndex: number | null; correctOptionIndex: number }>,
) {
  const answered = answers.filter((answer) => answer.selectedOptionIndex !== null).length;
  const correct = answers.filter(
    (answer) =>
      answer.selectedOptionIndex !== null &&
      answer.selectedOptionIndex === answer.correctOptionIndex,
  ).length;
  return {
    total: answers.length,
    answered,
    correct,
    incorrect: answered - correct,
    unanswered: answers.length - answered,
    percentage: answers.length ? Math.round((correct / answers.length) * 100) : 0,
  };
}

export function buildPracticeResult(
  rows: ReadonlyArray<Omit<PracticeResultAnswer, "isCorrect">>,
): PracticeResult {
  const answers = rows.map((row) => {
    if (
      !Number.isInteger(row.correctOptionIndex) ||
      row.correctOptionIndex < 0 ||
      row.correctOptionIndex >= row.options.length
    ) {
      throw new Error("A practice question has an invalid correct answer.");
    }
    if (
      row.selectedOptionIndex !== null &&
      (!Number.isInteger(row.selectedOptionIndex) ||
        row.selectedOptionIndex < 0 ||
        row.selectedOptionIndex >= row.options.length)
    ) {
      throw new Error("A saved practice answer is outside the available options.");
    }
    return {
      ...row,
      isCorrect: row.selectedOptionIndex === row.correctOptionIndex,
    };
  });

  return {
    answers,
    score: scoreAttempt(
      answers.map(({ selectedOptionIndex, correctOptionIndex }) => ({
        selectedOptionIndex,
        correctOptionIndex,
      })),
    ),
  };
}

export function weakTopicsFromScores(
  rows: ReadonlyArray<{ topicId: string | null; topicTitle: string; correct: boolean }>,
) {
  const byTopic = new Map<
    string,
    { topicId: string | null; topicTitle: string; total: number; correct: number }
  >();
  for (const row of rows) {
    const key = row.topicId ?? row.topicTitle;
    const item = byTopic.get(key) ?? {
      topicId: row.topicId,
      topicTitle: row.topicTitle,
      total: 0,
      correct: 0,
    };
    item.total++;
    if (row.correct) item.correct++;
    byTopic.set(key, item);
  }
  return [...byTopic.values()]
    .map((item) => ({
      ...item,
      accuracy: Math.round((item.correct / item.total) * 100),
    }))
    .filter((item) => item.total >= 3 && item.accuracy < 60)
    .sort((a, b) => a.accuracy - b.accuracy);
}
