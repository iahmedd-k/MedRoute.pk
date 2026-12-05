import { describe, expect, it } from "vitest";
import {
  adjacentQuestionIndex,
  buildPracticeResult,
  isAttemptExpired,
  scoreAttempt,
  weakTopicsFromScores,
} from "./model";

describe("practice rules", () => {
  it("scores unanswered answers separately from correct answers", () => {
    expect(
      scoreAttempt([
        { selectedOptionIndex: 1, correctOptionIndex: 1 },
        { selectedOptionIndex: null, correctOptionIndex: 0 },
        { selectedOptionIndex: 0, correctOptionIndex: 1 },
      ]),
    ).toEqual({
      total: 3,
      answered: 2,
      correct: 1,
      incorrect: 1,
      unanswered: 1,
      percentage: 33,
    });
  });

  it("builds final results from server-reviewed answer keys", () => {
    expect(
      buildPracticeResult([
        {
          questionId: "q1",
          stem: "First question",
          options: ["A", "B"],
          selectedOptionIndex: 1,
          correctOptionIndex: 1,
          explanation: "B is correct.",
          topicTitle: "General",
        },
        {
          questionId: "q2",
          stem: "Second question",
          options: ["A", "B"],
          selectedOptionIndex: null,
          correctOptionIndex: 0,
          explanation: "A is correct.",
          topicTitle: "General",
        },
      ]),
    ).toMatchObject({
      score: {
        total: 2,
        answered: 1,
        correct: 1,
        incorrect: 0,
        unanswered: 1,
        percentage: 50,
      },
      answers: [
        { questionId: "q1", isCorrect: true },
        { questionId: "q2", isCorrect: false },
      ],
    });
  });

  it("rejects answer keys that do not point to an option", () => {
    expect(() =>
      buildPracticeResult([
        {
          questionId: "q1",
          stem: "Question",
          options: ["A", "B"],
          selectedOptionIndex: 0,
          correctOptionIndex: 2,
          explanation: "Invalid key.",
          topicTitle: "General",
        },
      ]),
    ).toThrow("A practice question has an invalid correct answer.");
  });

  it("expires at the exact deadline", () => {
    expect(isAttemptExpired(100, 100)).toBe(true);
  });

  it("keeps card navigation within the attempt boundaries", () => {
    expect(adjacentQuestionIndex(0, 3, -1)).toBe(0);
    expect(adjacentQuestionIndex(1, 3, 1)).toBe(2);
    expect(adjacentQuestionIndex(2, 3, 1)).toBe(2);
  });

  it("only flags topics after enough evidence", () => {
    expect(
      weakTopicsFromScores([
        { topicId: "a", topicTitle: "A", correct: false },
        { topicId: "a", topicTitle: "A", correct: false },
        { topicId: "a", topicTitle: "A", correct: true },
      ]),
    ).toHaveLength(1);
  });
});
