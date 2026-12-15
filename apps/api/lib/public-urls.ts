function clean(value?: string | null) {
  return value?.trim().replace(/\/+$/, "") || "";
}

export function isLocalHostUrl(url: string) {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host === "localhost" || host === "127.0.0.1" || host === "0.0.0.0";
  } catch {
    return /localhost|127\.0\.0\.1|0\.0\.0\.0/i.test(url);
  }
}

export function originFromRequest(req: Request): string {
  const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || req.headers.get("host")?.trim() || "";
  if (!host) return "";
  const forwardedProto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const proto = forwardedProto || (isLocalHostUrl(`http://${host}`) ? "http" : "https");
  return `${proto}://${host}`.replace(/\/+$/, "");
}

export function getApiBaseUrl(req?: Request) {
  const envUrl = clean(process.env.API_BASE_URL) || clean(process.env.NEXTAUTH_URL);
  const reqUrl = req ? originFromRequest(req) : "";
  if (reqUrl && (!envUrl || isLocalHostUrl(envUrl))) return reqUrl;
  return envUrl || reqUrl || "http://localhost:3003";
}

export function getWebBaseUrl() {
  return (
    clean(process.env.FRONTEND_URL) ||
    clean(process.env.NEXT_PUBLIC_WEB_URL) ||
    "http://localhost:3001"
  );
}
