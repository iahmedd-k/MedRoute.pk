import { z } from "zod";

export const studyAiActionSchema = z.enum([
  "explain",
  "summarize",
  "quiz_me",
  "convert_to_plan",
  "search_selected_file",
]);

export const ocrRequestSchema = z.object({
  itemId: z.string().uuid("Select a valid library file."),
});

export type OcrRequest = z.infer<typeof ocrRequestSchema>;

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
  search_selected_file:
    "Locate and quote the most relevant passages in this selected excerpt that answer the user's search query, or clearly state if the excerpt does not contain a match.",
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

export interface SelectedFileMatch {
  lineNumber: number;
  excerpt: string;
}

/**
 * Pure local search inside a single user-selected file's extracted/saved text.
 * Matches lines containing all whitespace-separated query terms (case-insensitive).
 */
export function searchSelectedStudyText(
  text: string,
  query: string,
  maxMatches = 8,
): SelectedFileMatch[] {
  const terms = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 0);
  if (terms.length === 0 || !text.trim()) {
    return [];
  }

  const lines = text.split(/\r?\n/);
  const matches: SelectedFileMatch[] = [];
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i]?.trim() ?? "";
    if (!raw) continue;
    const lower = raw.toLowerCase();
    if (!terms.every((term) => lower.includes(term))) continue;

    let excerpt = raw;
    if (excerpt.length > 360) {
      const idx = lower.indexOf(terms[0]!);
      const start = Math.max(0, idx - 80);
      const end = Math.min(excerpt.length, start + 360);
      excerpt = `${start > 0 ? "..." : ""}${excerpt.slice(start, end)}${end < raw.length ? "..." : ""}`;
    }
    matches.push({ lineNumber: i + 1, excerpt });
    if (matches.length >= maxMatches) break;
  }
  return matches;
}
