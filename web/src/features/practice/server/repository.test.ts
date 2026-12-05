import { randomUUID } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import { getAttempt, saveAttemptAnswer, startAttempt } from "./repository";

type MockRequest = { url: string; method: string; body: string | null };

function createMockClient(responses: Array<{ status: number; body: unknown }>) {
  const requests: MockRequest[] = [];
  let responseIndex = 0;
  const client = createClient<Database>(
    "https://example-project.supabase.co",
    "sb_publishable_test",
    {
      auth: {
        autoRefreshToken: false,
        detectSessionInUrl: false,
        persistSession: false,
      },
      global: {
        fetch: async (input, init) => {
          requests.push({
            url: String(input),
            method: init?.method ?? "GET",
            body: typeof init?.body === "string" ? init.body : null,
          });
          const response = responses[responseIndex++];
          return new Response(
            response.body === null ? null : JSON.stringify(response.body),
            {
              status: response.status,
              headers: { "content-type": "application/json" },
            },
          );
        },
      },
    },
  );
  return { client, requests };
}

describe("practice attempt repository", () => {
  it("returns display-only MCQs and preserves selected-exam/order constraints", async () => {
    const examId = randomUUID();
    const topicId = randomUUID();
    const questionId = randomUUID();
    const attemptId = randomUUID();
    const { client, requests } = createMockClient([
      {
        status: 200,
        body: [
          {
            id: questionId,
            exam_id: examId,
            topic_id: topicId,
            stem: "A reviewed question?",
            options: ["One", "Two"],
          },
        ],
      },
      { status: 200, body: [{ id: topicId, title: "General" }] },
      { status: 201, body: { id: attemptId, status: "in_progress" } },
      { status: 201, body: null },
    ]);

    const attempt = await startAttempt(client, randomUUID(), {
      examId,
      mode: "timed",
      questionCount: 1,
      durationMinutes: 10,
    });

    expect(attempt.questions).toEqual([
      {
        id: questionId,
        stem: "A reviewed question?",
        options: ["One", "Two"],
        topicTitle: "General",
      },
    ]);
    expect(attempt.questions[0]).not.toHaveProperty("correctOptionIndex");
    expect(attempt.questions[0]).not.toHaveProperty("explanation");

    const questionRequest = requests.find((request) =>
      request.url.includes("/rest/v1/practice_questions?"),
    );
    expect(questionRequest).toBeDefined();
    if (!questionRequest) throw new Error("The practice question query was not sent.");
    const questionUrl = new URL(questionRequest.url);
    expect(questionUrl.searchParams.get("select")).toBe("id,exam_id,topic_id,stem,options");
    expect(questionUrl.searchParams.get("exam_id")).toBe(`eq.${examId}`);
    expect(questionUrl.searchParams.has("publication_status")).toBe(false);
    expect(questionUrl.searchParams.has("rights_status")).toBe(false);

    const answerInsert = requests.find((request) =>
      request.url.includes("/rest/v1/practice_attempt_answers"),
    );
    expect(JSON.parse(answerInsert?.body ?? "[]")).toEqual([
      { attempt_id: attemptId, question_id: questionId, question_order: 0 },
    ]);
  });

  it("does not start an attempt when the reviewed bank cannot meet the requested count", async () => {
    const examId = randomUUID();
    const { client, requests } = createMockClient([
      {
        status: 200,
        body: [
          {
            id: randomUUID(),
            exam_id: examId,
            topic_id: null,
            stem: "A reviewed question?",
            options: ["One", "Two"],
          },
        ],
      },
    ]);

    await expect(
      startAttempt(client, randomUUID(), {
        examId,
        mode: "practice",
        questionCount: 2,
      }),
    ).rejects.toThrow("Only 1 reviewed question is available");
    expect(requests.some((request) => request.url.includes("/rest/v1/practice_attempts"))).toBe(
      false,
    );
  });

  it("saves timed answers without requesting or returning answer feedback", async () => {
    const attemptId = randomUUID();
    const questionId = randomUUID();
    const { client, requests } = createMockClient([
      {
        status: 200,
        body: {
          id: attemptId,
          mode: "timed",
          status: "in_progress",
          expires_at_ms: null,
        },
      },
      { status: 200, body: { question_id: questionId } },
      { status: 200, body: { options: ["One", "Two"] } },
      { status: 200, body: [{ question_id: questionId }] },
    ]);

    await expect(
      saveAttemptAnswer(client, randomUUID(), attemptId, questionId, 1),
    ).resolves.toBeNull();

    expect(
      requests.some((request) =>
        request.url.includes("get_practice_attempt_answer_feedback"),
      ),
    ).toBe(false);
    expect(
      requests
        .filter((request) => request.url.includes("/rest/v1/practice_questions?"))
        .every((request) => {
          const selected = new URL(request.url).searchParams.get("select") ?? "";
          return !selected.includes("correct_option_index") && !selected.includes("explanation");
        }),
    ).toBe(true);
    expect(JSON.parse(requests[3].body ?? "{}")).toMatchObject({
      selected_option_index: 1,
      answered_at_ms: expect.any(Number),
    });
  });

  it("restores saved answers and question order without exposing unanswered feedback", async () => {
    const attemptId = randomUUID();
    const topicId = randomUUID();
    const firstQuestionId = randomUUID();
    const secondQuestionId = randomUUID();
    const { client } = createMockClient([
      {
        status: 200,
        body: {
          id: attemptId,
          mode: "practice",
          status: "in_progress",
          expires_at_ms: null,
        },
      },
      {
        status: 200,
        body: [
          {
            question_id: firstQuestionId,
            selected_option_index: 1,
            question_order: 0,
          },
          {
            question_id: secondQuestionId,
            selected_option_index: null,
            question_order: 1,
          },
        ],
      },
      {
        status: 200,
        body: [
          {
            id: secondQuestionId,
            topic_id: topicId,
            stem: "Second",
            options: ["A", "B"],
          },
          {
            id: firstQuestionId,
            topic_id: topicId,
            stem: "First",
            options: ["A", "B"],
          },
        ],
      },
      { status: 200, body: [{ id: topicId, title: "General" }] },
      {
        status: 200,
        body: [
          {
            question_id: firstQuestionId,
            selected_option_index: 1,
            stem: "First",
            options: ["A", "B"],
            correct_option_index: 1,
            explanation: "B is correct.",
            topic_title: "General",
          },
        ],
      },
    ]);

    const attempt = await getAttempt(client, randomUUID(), attemptId);

    expect(attempt.questions.map((question) => question.id)).toEqual([
      firstQuestionId,
      secondQuestionId,
    ]);
    expect(attempt.answers).toEqual({
      [firstQuestionId]: 1,
      [secondQuestionId]: null,
    });
    expect(attempt.feedback).toEqual({
      [firstQuestionId]: {
        selectedOptionIndex: 1,
        correctOptionIndex: 1,
        isCorrect: true,
        explanation: "B is correct.",
      },
    });
    expect(attempt.result).toBeNull();
  });
});
