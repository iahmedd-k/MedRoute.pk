import "server-only";

import type { PlannerAlert, StudyStreakSummary } from "@/features/alerts/model";
import {
  emailSendInputSchema,
  readEmailConfig,
  type EmailSendInput,
} from "./model";

export interface SendEmailResult {
  id: string;
  from: string;
  to: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Send a transactional email via Resend's REST API. Keeps API credentials strictly server-side.
 */
export async function sendEmail(rawInput: EmailSendInput): Promise<SendEmailResult> {
  const input = emailSendInputSchema.parse(rawInput);
  const { apiKey, fromEmail } = readEmailConfig();

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [input.to],
      subject: input.subject,
      html: input.html,
      ...(input.text ? { text: input.text } : {}),
    }),
  });

  if (!response.ok) {
    throw new Error(`Email provider returned HTTP ${response.status}.`);
  }

  const data = (await response.json()) as { id?: string };
  if (!data.id) {
    throw new Error("Email provider did not return a message ID.");
  }

  return {
    id: data.id,
    from: fromEmail,
    to: input.to,
  };
}

/**
 * Send the authenticated user's own study streak & smart alerts digest.
 */
export async function sendAlertDigestEmail(input: {
  to: string;
  planTitle: string;
  streak: StudyStreakSummary;
  alerts: readonly PlannerAlert[];
}): Promise<SendEmailResult> {
  const safePlan = escapeHtml(input.planTitle);
  const alertItems =
    input.alerts.length === 0
      ? "<li>No burnout or schedule alerts right now.</li>"
      : input.alerts
          .map(
            (alert) =>
              `<li><strong>${escapeHtml(alert.title)}</strong> (${escapeHtml(alert.severity)}): ${escapeHtml(alert.message)}</li>`,
          )
          .join("");

  const html = [
    `<div style="font-family:sans-serif;line-height:1.5;color:#0f172a;">`,
    `<h2>MedicalTrack · Study &amp; Alerts Digest</h2>`,
    `<p>Active plan: <strong>${safePlan}</strong></p>`,
    `<p>Current streak: <strong>${input.streak.currentStreakDays} day(s)</strong> (protected across ${input.streak.protectedDutyDays} duty/rest day(s)) · Longest streak: <strong>${input.streak.longestStreakDays} day(s)</strong></p>`,
    `<h3>Smart alerts (${input.alerts.length})</h3>`,
    `<ul>${alertItems}</ul>`,
    `<p style="font-size:12px;color:#64748b;">MedicalTrack is an educational study planner and does not provide clinical advice or official exam-eligibility decisions.</p>`,
    `</div>`,
  ].join("");

  return sendEmail({
    to: input.to,
    subject: `MedicalTrack Digest: ${input.planTitle} (${input.alerts.length} alert${input.alerts.length === 1 ? "" : "s"})`,
    html,
  });
}
