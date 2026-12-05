import { z } from "zod";

const publicSupabaseEnvironmentSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().trim().min(1),
});

export type SupabasePublicConfiguration = {
  url: string;
  publishableKey: string;
};

export function getSupabasePublicConfiguration(
  environment?: Record<string, string | undefined>,
): SupabasePublicConfiguration {
  const resolvedEnvironment = environment
    ? {
        NEXT_PUBLIC_SUPABASE_URL:
          environment.NEXT_PUBLIC_SUPABASE_URL || environment.SUPABASE_PROJECT_URL,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
          environment.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
          environment.SUPABASE_PUBLISH_EKY,
      }
    : {
        NEXT_PUBLIC_SUPABASE_URL:
          process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_PROJECT_URL,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
          process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
          process.env.SUPABASE_PUBLISH_EKY,
      };
  const parsed = publicSupabaseEnvironmentSchema.safeParse(
    resolvedEnvironment,
  );
  if (!parsed.success) {
    throw new Error(
      "Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in the ignored local environment file.",
    );
  }

  const url = new URL(parsed.data.NEXT_PUBLIC_SUPABASE_URL);
  const isLoopbackHost = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && isLoopbackHost)) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL must use HTTPS, except for a local loopback Supabase instance.");
  }

  return {
    url: url.origin,
    publishableKey: parsed.data.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  };
}
