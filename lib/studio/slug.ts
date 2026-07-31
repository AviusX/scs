/**
 * Shared slug utility — used both client-side (live suggestion as the admin
 * types a title/name) and server-side (normalising whatever the client sent).
 * Deliberately has no "server-only" import so it can run in either context.
 */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
}
