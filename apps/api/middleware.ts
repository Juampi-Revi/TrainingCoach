import { NextResponse, type NextRequest } from "next/server";
import { checkRateLimit, getRateLimitConfig, generateRateLimitKey, getClientIP } from "@/lib/rate-limit";

const ALLOWED_ORIGINS = [
  "http://localhost:3001",
  "http://127.0.0.1:3001",
  "http://localhost:3000",
  "http://localhost:3011",
  "https://yourcoachfit.com",
  "https://www.yourcoachfit.com",
  ...(process.env.FRONTEND_URL ? [process.env.FRONTEND_URL.trim().replace(/\/+$/, "")] : []),
];

function hostKey(origin: string): string | null {
  try {
    return new URL(origin).hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return null;
  }
}

function corsAllowOrigin(origin: string): string | null {
  if (!origin) return null;
  if (ALLOWED_ORIGINS.includes(origin)) return origin;
  const host = hostKey(origin);
  if (!host) return null;
  if (host === "yourcoachfit.com") return origin;
  return ALLOWED_ORIGINS.some((item) => hostKey(item) === host) ? origin : null;
}

function corsHeaders(origin: string | null): Record<string, string> {
  if (!origin) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function createRateLimitResponse(resetAt: number, cors: Record<string, string>): NextResponse {
  const retryAfter = Math.ceil((resetAt - Date.now()) / 1000);
  return NextResponse.json(
    {
      ok: false,
      error: "Demasiadas solicitudes. Por favor, intentá más tarde.",
      code: "rate_limit_exceeded",
      retryAfter,
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfter),
        "X-RateLimit-Reset": String(Math.ceil(resetAt / 1000)),
        ...cors,
      },
    },
  );
}

export function middleware(req: NextRequest) {
  const origin = req.headers.get("origin") ?? "";
  const allowed = corsAllowOrigin(origin);
  const cors = corsHeaders(allowed);

  if (req.method === "OPTIONS") {
    return new NextResponse(null, { status: 204, headers: cors });
  }

  const pathname = req.nextUrl.pathname;

  if (
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/static/") ||
    pathname.includes(".")
  ) {
    const res = NextResponse.next();
    Object.entries(cors).forEach(([key, value]) => res.headers.set(key, value));
    return res;
  }

  const config = getRateLimitConfig(pathname, req.method);
  const key = generateRateLimitKey(req, pathname);
  const result = checkRateLimit(key, config);

  if (!result.allowed) {
    console.warn("[RateLimit] blocked", req.method, pathname, getClientIP(req));
    return createRateLimitResponse(result.resetAt, cors);
  }

  const res = NextResponse.next();
  res.headers.set("X-RateLimit-Limit", String(config.limit));
  res.headers.set("X-RateLimit-Remaining", String(result.remaining));
  res.headers.set("X-RateLimit-Reset", String(Math.ceil(result.resetAt / 1000)));
  Object.entries(cors).forEach(([key, value]) => res.headers.set(key, value));
  return res;
}

export const config = {
  matcher: "/api/:path*",
};
