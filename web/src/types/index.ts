/**
 * Shared application-wide TypeScript types.
 * Feature-specific types belong in `src/features/<feature>/model.ts`.
 */
export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };
