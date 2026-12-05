import { toNextJsHandler } from "better-auth/next-js";
import { getLocalAuth } from "@/features/auth/server/auth";

async function handleAuthRequest(request: Request): Promise<Response> {
  const auth = await getLocalAuth();
  return toNextJsHandler(auth).POST(request);
}

export const GET = handleAuthRequest;
export const POST = handleAuthRequest;
export const PATCH = handleAuthRequest;
export const PUT = handleAuthRequest;
export const DELETE = handleAuthRequest;
