const ADMIN_LOGINS = ["mtaheri"];

export function isAdmin(login: string): boolean {
  return ADMIN_LOGINS.includes(login);
}
