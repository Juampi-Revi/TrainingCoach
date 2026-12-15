import { PrismaClient } from "@prisma/client";
import { runtimeEnv } from "@/lib/assistant/runtime-env";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function liveEnv(): NodeJS.ProcessEnv {
  try {
    return new Function("return process.env")() as NodeJS.ProcessEnv;
  } catch {
    return process.env;
  }
}

function withTimeouts(url: string): string {
  const extra: string[] = [];
  if (!/[?&]connect_timeout=/.test(url)) extra.push("connect_timeout=5");
  if (!/[?&]pool_timeout=/.test(url)) extra.push("pool_timeout=5");
  if (extra.length === 0) return url;
  return `${url}${url.includes("?") ? "&" : "?"}${extra.join("&")}`;
}

function logTarget(url: string) {
  try {
    const parsed = new URL(url);
    console.log(`[prisma] host=${parsed.hostname} port=${parsed.port || "5432"}`);
  } catch {
    console.error("[prisma] DATABASE_URL is not a valid URL");
  }
}

function createPrisma() {
  const url = runtimeEnv("DATABASE_URL");
  if (!url) {
    console.error("[prisma] DATABASE_URL is empty at runtime");
    return new PrismaClient();
  }
  logTarget(url);
  const resolved = withTimeouts(url);
  liveEnv().DATABASE_URL = resolved;
  return new PrismaClient({ datasources: { db: { url: resolved } } });
}

export const prisma = globalForPrisma.prisma ?? createPrisma();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
