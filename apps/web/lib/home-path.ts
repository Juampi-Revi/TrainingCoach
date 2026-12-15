export function homePathForRole(role?: string | null) {
  if (role === "coach" || role === "gym") return "/coach/alumnos";
  return "/semana";
}

export function roleFromAccessToken(token: string) {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const json = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))) as { role?: unknown };
    return typeof json.role === "string" ? json.role : null;
  } catch {
    return null;
  }
}
