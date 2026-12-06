export type AccessLevel = "full_admin" | "ticket_staff" | "none";

export const TICKET_STAFF_EMAILS = [
  "sales@coastalnganyaawards.com",
  "tickets@coastalnganyaawards.com",
];

export function getFullAdminEmails(): string[] {
  return [
    "info@coastalnganyaawards.com",
    "usersessionsio@gmail.com",
    ...(process.env.ADMIN_EMAIL
      ? process.env.ADMIN_EMAIL.split(",").map((e: string) => e.trim().toLowerCase())
      : []),
  ].filter(Boolean);
}

export function resolveAccessLevel(email?: string | null, dbRole?: string | null): AccessLevel {
  const normalized = (email || "").toLowerCase().trim();
  if (TICKET_STAFF_EMAILS.includes(normalized)) {
    return "ticket_staff";
  }
  if (getFullAdminEmails().includes(normalized) || dbRole === "admin") {
    return "full_admin";
  }
  if (dbRole === "staff") {
    return "ticket_staff";
  }
  return "none";
}
