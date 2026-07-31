import "server-only";

interface PgErrorLike {
  code?: string;
  message?: string;
}

interface FriendlyDbErrorOptions {
  /** Shown for a unique-violation (23505), e.g. duplicate slug/name. */
  conflict?: string;
  /** Shown for a foreign-key violation (23503), e.g. blocked restrict-delete. */
  restrict?: string;
  fallback?: string;
}

/**
 * Turns a Postgres/PostgREST error into copy an admin can actually read,
 * without ever leaking raw DB internals into the UI.
 */
export function friendlyDbError(
  error: PgErrorLike | null | undefined,
  options: FriendlyDbErrorOptions = {},
): string {
  if (!error) return options.fallback ?? "Something went wrong. Please try again.";
  if (error.code === "23505") {
    return options.conflict ?? "That value is already in use. Please choose another.";
  }
  if (error.code === "23503") {
    return options.restrict ?? "This item is still in use elsewhere and can't be changed.";
  }
  return options.fallback ?? error.message ?? "Something went wrong. Please try again.";
}
