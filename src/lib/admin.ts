const superAdminEmails = (process.env.SUPER_ADMIN_EMAILS ?? "")
  .split(",")
  .map((value) => value.trim().toLowerCase())
  .filter(Boolean);

export function isSuperAdminEmail(email: string | null | undefined) {
  if (!email) {
    return false;
  }

  if (superAdminEmails.length === 0) {
    return false;
  }

  return superAdminEmails.includes(email.trim().toLowerCase());
}
