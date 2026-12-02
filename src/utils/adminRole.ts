/**
 * Strictly checks server-assigned uppercase moderation roles (`ADMIN` | `MODERATOR`).
 * Never accepts lowercase strings (`'admin'`, `'moderator'`, `'user'`).
 * Client-side checks are for UI visibility only; the server enforces authorization on every request.
 */
export function isAdmin(role?: string | null): boolean {
  return role === 'ADMIN'
}

export function isStaff(role?: string | null): boolean {
  return role === 'ADMIN' || role === 'MODERATOR'
}
