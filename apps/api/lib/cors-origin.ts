const LOCAL_WEB = [
  "http://localhost:3001",
  "http://127.0.0.1:3001",
  "http://localhost:3000",
  "http://localhost:3011",
];

function clean(value?: string | null) {
  return value?.trim().replace(/\/+$/, "") || "";
}

function hostKey(origin: string): string | null {
  try {
    return new URL(origin).hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return null;
  }
}

export function allowedOriginList() {
  const extras = [process.env.FRONTEND_URL, process.env.NEXT_PUBLIC_WEB_URL, "https://yourcoachfit.com"]
    .map(clean)
    .filter(Boolean);
  return [...LOCAL_WEB, ...extras];
}

export function corsAllowOrigin(requestOrigin: string | null | undefined): string | null {
  const origin = clean(requestOrigin);
  if (!origin) return null;
  const list = allowedOriginList();
  if (list.includes(origin)) return origin;
  const host = hostKey(origin);
  if (!host) return null;
  const match = list.find((item) => hostKey(item) === host);
  return match ? origin : null;
}
