import { prisma } from "@/lib/prisma";
import { runtimeEnv } from "./runtime-env";

export const ASSISTANT_SETTING_KEYS = [
  "OPENAI_API_KEY",
  "OPENAI_MODEL",
  "MONTHLY_BUDGET_USD",
] as const;

export type AssistantSettingKey = (typeof ASSISTANT_SETTING_KEYS)[number];

const DEFAULTS: Record<AssistantSettingKey, string> = {
  OPENAI_API_KEY: "",
  OPENAI_MODEL: "gpt-6-luna",
  MONTHLY_BUDGET_USD: "20",
};

let hydrated = false;
let hydrateLock: Promise<void> | null = null;

export async function hydrateAssistantSettings() {
  if (hydrated) return;
  if (!hydrateLock) {
    hydrateLock = runHydrate()
      .then(() => {
        hydrated = true;
      })
      .finally(() => {
        hydrateLock = null;
      });
  }
  await hydrateLock;
}

export async function getAssistantSetting(key: AssistantSettingKey): Promise<string> {
  await hydrateAssistantSettings();
  const row = await prisma.appSetting.findUnique({ where: { key } });
  return row?.value.trim() || DEFAULTS[key];
}

export async function setAssistantSetting(key: AssistantSettingKey, value: string) {
  const trimmed = value.trim();
  await prisma.appSetting.upsert({
    where: { key },
    update: { value: trimmed },
    create: { key, value: trimmed },
  });
}

export function previewSecret(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length <= 8) return "••••";
  return `${trimmed.slice(0, 3)}…${trimmed.slice(-4)}`;
}

export function parseEmails(raw: string): string[] {
  return raw
    .split(/[,;\n]/)
    .map((value) =>
      value
        .trim()
        .replace(/^['"]|['"]$/g, "")
        .replace(/^assistant_beta_emails\s*=\s*/i, "")
        .trim()
        .toLowerCase(),
    )
    .filter((value) => value.includes("@"));
}

export async function readAssistantAppSettings() {
  const key = await getAssistantSetting("OPENAI_API_KEY");
  const model = await getAssistantSetting("OPENAI_MODEL");
  const budget = Number(await getAssistantSetting("MONTHLY_BUDGET_USD"));
  return {
    hasKey: key.length > 0,
    keyPreview: previewSecret(key),
    model: model || DEFAULTS.OPENAI_MODEL,
    monthlyBudgetUsd: Number.isFinite(budget) && budget > 0 ? budget : 20,
  };
}

async function runHydrate() {
  for (const key of ASSISTANT_SETTING_KEYS) {
    const existing = await prisma.appSetting.findUnique({ where: { key } });
    if (existing?.value.trim()) continue;
    const fromEnv = runtimeEnv(key).trim();
    if (!fromEnv) continue;
    await prisma.appSetting.upsert({
      where: { key },
      update: { value: fromEnv },
      create: { key, value: fromEnv },
    });
  }
  const emails = parseEmails(runtimeEnv("ASSISTANT_BETA_EMAILS"));
  if (emails.length === 0) return;
  await prisma.user.updateMany({
    where: { email: { in: emails } },
    data: { assistantBeta: true },
  });
}
