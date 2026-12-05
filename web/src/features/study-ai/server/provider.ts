import "server-only";

import {
  STUDY_AI_DISCLAIMER,
  buildStudyAiPrompt,
  type StudyAiRequest,
} from "../model";

export class StudyAiNotConfiguredError extends Error {
  constructor() {
    super(
      "Study AI is not configured on the server yet (GEMINI_API_KEY is missing).",
    );
    this.name = "StudyAiNotConfiguredError";
  }
}

export interface StudyAiResponse {
  action: StudyAiRequest["action"];
  answer: string;
  disclaimer: string;
}

/**
 * Server-only adapter for selected-context Study AI. Keeps API keys strictly
 * on the server and sends only the user-selected excerpt.
 */
export async function runSelectedContextStudyAi(
  input: StudyAiRequest,
): Promise<StudyAiResponse> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new StudyAiNotConfiguredError();
  }

  const { systemInstruction, userPrompt } = buildStudyAiPrompt(input);
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      generationConfig: { temperature: 0.3, maxOutputTokens: 900 },
    }),
  });

  if (!response.ok) {
    throw new Error(`Study AI provider returned HTTP ${response.status}.`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const answer =
    data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? "")
      .join("")
      .trim() ?? "";

  if (!answer) {
    throw new Error("Study AI returned an empty response.");
  }

  return {
    action: input.action,
    answer,
    disclaimer: STUDY_AI_DISCLAIMER,
  };
}

export interface OcrResponse {
  itemId: string;
  extractedText: string;
  disclaimer: string;
}

/**
 * Explicit user-triggered OCR for an owned private study PDF or image.
 * Extracts text for user review/correction without auto-saving.
 */
export async function runLibraryFileOcr(input: {
  itemId: string;
  title: string;
  mimeType: string;
  bytes: Buffer;
}): Promise<OcrResponse> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new StudyAiNotConfiguredError();
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: {
        parts: [
          {
            text:
              "You perform accurate OCR for medical study notes, handouts, and PDFs. " +
              "Extract all readable text verbatim with clean line breaks. Do not add clinical advice or commentary.",
          },
        ],
      },
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Extract all readable study text from "${input.title}" verbatim.`,
            },
            {
              inlineData: {
                mimeType: input.mimeType,
                data: input.bytes.toString("base64"),
              },
            },
          ],
        },
      ],
      generationConfig: { temperature: 0.1, maxOutputTokens: 2048 },
    }),
  });

  if (!response.ok) {
    throw new Error(`OCR provider returned HTTP ${response.status}.`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const extractedText =
    data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? "")
      .join("")
      .trim() ?? "";

  if (!extractedText) {
    throw new Error("OCR did not detect readable text in this file.");
  }

  return {
    itemId: input.itemId,
    extractedText,
    disclaimer: STUDY_AI_DISCLAIMER,
  };
}
