import { runtimeEnv } from "@/lib/assistant/runtime-env";

function clean(value?: string | null) {
  return value?.trim().replace(/\/+$/, "") || "";
}

function liveEnv(name: string): string {
  try {
    const value = (new Function("return process.env")() as NodeJS.ProcessEnv)[name];
    return clean(typeof value === "string" ? value : "");
  } catch {
    return "";
  }
}

function envUrl(name: string): string {
  return liveEnv(name) || clean(runtimeEnv(name));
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
  const fromEnv = envUrl("API_BASE_URL") || envUrl("NEXTAUTH_URL");
  const reqUrl = req ? originFromRequest(req) : "";
  if (reqUrl && (!fromEnv || isLocalHostUrl(fromEnv))) return reqUrl;
  return fromEnv || reqUrl || "http://localhost:3003";
}

export function getWebBaseUrl() {
  return envUrl("FRONTEND_URL") || envUrl("NEXT_PUBLIC_WEB_URL") || "http://localhost:3001";
}
