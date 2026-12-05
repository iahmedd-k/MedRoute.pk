import type { NextConfig } from "next";

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_PROJECT_URL;
const supabasePublishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_PUBLISH_EKY;

if (supabaseUrl) {
  let url: URL;
  try {
    url = new URL(supabaseUrl);
  } catch {
    throw new Error("The Supabase app URL must be a valid HTTPS URL.");
  }
  const isLoopbackHost = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && isLoopbackHost)) {
    throw new Error("The Supabase app URL must use HTTPS, except for a local loopback instance.");
  }
}

function isPublicSupabaseKey(value: string): boolean {
  if (value.startsWith("sb_publishable_")) {
    return true;
  }

  const payload = value.split(".")[1];
  if (!payload) {
    return false;
  }

  try {
    const claims: unknown = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return (
      typeof claims === "object" &&
      claims !== null &&
      "role" in claims &&
      claims.role === "anon"
    );
  } catch {
    return false;
  }
}

if (supabasePublishableKey && !isPublicSupabaseKey(supabasePublishableKey)) {
  throw new Error(
    "The Supabase browser key must be a publishable key or an anon key; secret/service-role keys are not allowed.",
  );
}

const nextConfig: NextConfig = {
  env: {
    ...(supabaseUrl ? { NEXT_PUBLIC_SUPABASE_URL: supabaseUrl } : {}),
    ...(supabasePublishableKey
      ? { NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: supabasePublishableKey }
      : {}),
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
