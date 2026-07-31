function allowedEmails(): string[] {
  return (process.env.ADMIN_ALLOWED_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isWhitelistedAdminEmail(email: string): boolean {
  return allowedEmails().includes(email.trim().toLowerCase());
}
