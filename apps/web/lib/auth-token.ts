const ACCESS_REFRESH_SKEW_MS = 2 * 60 * 1000;

function decodeJwtPayload(token: string): { exp?: number } | null {
  const part = token.split(".")[1];
  if (!part) return null;
  try {
    const padded = part.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (part.length % 4)) % 4);
    return JSON.parse(atob(padded)) as { exp?: number };
  } catch {
    return null;
  }
}

/** True when the access token is missing, malformed, or expires within 2 minutes. */
export function accessTokenNeedsRefresh(token: string | null): boolean {
  if (!token) return true;
  const payload = decodeJwtPayload(token);
  if (typeof payload?.exp !== "number") return true;
  return payload.exp * 1000 - Date.now() < ACCESS_REFRESH_SKEW_MS;
}
