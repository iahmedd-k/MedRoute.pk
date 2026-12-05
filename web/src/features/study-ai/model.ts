import { z } from "zod";

export const studyAiActionSchema = z.enum([
  "explain",
  "summarize",
  "quiz_me",
  "convert_to_plan",
]);

export const studyAiRequestSchema = z.object({
  action: studyAiActionSchema,
  selectedTitle: z.string().trim().min(1, "Select or enter a topic title.").max(160),
  selectedExcerpt: z
    .string()
    .trim()
    .min(10, "Select at least 10 characters of study text.")
    .max(4000, "Keep the selected excerpt under 4,000 characters."),
  userQuestion: z.string().trim().max(400).optional(),
});

export type StudyAiAction = z.infer<typeof studyAiActionSchema>;
export type StudyAiRequest = z.infer<typeof studyAiRequestSchema>;

export const STUDY_AI_DISCLAIMER =
  "Study AI is for medical education and study planning only. It does not provide clinical advice or official exam-eligibility decisions.";

const ACTION_INSTRUCTIONS: Record<StudyAiAction, string> = {
  explain:
    "Explain the key concepts in this excerpt clearly for a medical student or doctor, highlighting mechanism and exam-relevant distinctions.",
  summarize:
    "Summarize this excerpt into concise, high-yield bullet points for quick revision.",
  quiz_me:
    "Write 3 original self-check practice questions based strictly on this excerpt, with short answers and explanations at the bottom.",
  convert_to_plan:
    "Break this excerpt into 2 to 4 concrete study-session subtopics with realistic estimated durations in minutes.",
};

/**
 * Build a bounded, study-only prompt from user-selected text.
 */
export function buildStudyAiPrompt(rawInput: StudyAiRequest): {
  systemInstruction: string;
  userPrompt: string;
} {
  const input = studyAiRequestSchema.parse(rawInput);

  const systemInstruction =
    "You are MedicalTrack Study AI, an educational study assistant for medical students and doctors. " +
    "Only use the user-provided study excerpt. Never give clinical diagnosis, patient treatment advice, or official exam-eligibility rulings.";

  const lines = [
    `Action: ${ACTION_INSTRUCTIONS[input.action]}`,
    `Topic: ${input.selectedTitle}`,
    "",
    "Selected study excerpt:",
    input.selectedExcerpt,
  ];

  if (input.userQuestion) {
    lines.push("", `Follow-up question: ${input.userQuestion}`);
  }

  return {
    systemInstruction,
    userPrompt: lines.join("\n"),
  };
}
