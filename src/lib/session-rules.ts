/** Sessões abertas há mais que isso são fechadas automaticamente ao abrir o app. */
export const STALE_SESSION_MS = 6 * 60 * 60 * 1000

export function isStaleSession(startedAt: string, now = Date.now()): boolean {
  return now - new Date(startedAt).getTime() > STALE_SESSION_MS
}
