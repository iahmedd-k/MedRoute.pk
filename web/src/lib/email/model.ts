import { z } from "zod";

export const emailAddressSchema = z.string().trim().email("Enter a valid email address.").max(320);

export const emailSendInputSchema = z.object({
  to: emailAddressSchema,
  subject: z.string().trim().min(1, "Enter an email subject.").max(200),
  html: z.string().trim().min(1, "Email body cannot be empty.").max(20000),
  text: z.string().trim().max(20000).optional(),
});

export type EmailSendInput = z.infer<typeof emailSendInputSchema>;

export interface ResendEmailConfig {
  apiKey: string;
  fromEmail: string;
}

export class EmailNotConfiguredError extends Error {
  constructor(message = "Primary email (Resend) is not configured on the server.") {
    super(message);
    this.name = "EmailNotConfiguredError";
  }
}

/**
 * Resolve server-only Resend credentials from environment variables.
 * Supports RESEND_API_KEY / resend_api_key and RESEND_FROM_EMAIL / FROM_EMAIL.
 */
export function readEmailConfig(
  env: Record<string, string | undefined> = process.env,
): ResendEmailConfig {
  const apiKey = (env.RESEND_API_KEY ?? env.resend_api_key ?? "").trim();
  if (!apiKey) {
    throw new EmailNotConfiguredError(
      "Resend email is not configured on the server (RESEND_API_KEY is missing).",
    );
  }

  const rawFrom = (env.RESEND_FROM_EMAIL ?? env.FROM_EMAIL ?? "").trim();
  const parsedFrom = emailAddressSchema.safeParse(rawFrom);
  if (!parsedFrom.success) {
    throw new EmailNotConfiguredError(
      "Resend sender address is not configured (set RESEND_FROM_EMAIL or FROM_EMAIL).",
    );
  }

  return {
    apiKey,
    fromEmail: parsedFrom.data,
  };
}
