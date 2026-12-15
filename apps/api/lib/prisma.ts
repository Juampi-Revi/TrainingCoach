import { PrismaClient } from "@prisma/client";
import { runtimeEnv } from "@/lib/assistant/runtime-env";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrisma() {
  const url = runtimeEnv("DATABASE_URL");
  if (!url) {
    console.error("[prisma] DATABASE_URL is empty at runtime");
    return new PrismaClient();
  }
  return new PrismaClient({ datasources: { db: { url } } });
}

export const prisma = globalForPrisma.prisma ?? createPrisma();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
