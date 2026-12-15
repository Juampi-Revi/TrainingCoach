import { NextRequest } from "next/server";
import { requireRole } from "@/lib/api-auth";
import { err, ok, unauthorized, withHandler } from "@/lib/api-response";
import { readAssistantAppSettings, setAssistantSetting } from "@/lib/assistant/settings.service";

export async function GET(req: NextRequest) {
  return withHandler(async () => {
    const auth = requireRole(req, "coach");
    if (!auth.ok) return unauthorized(auth.message);
    return ok(await readAssistantAppSettings());
  });
}

export async function PUT(req: NextRequest) {
  return withHandler(async () => {
    const auth = requireRole(req, "coach");
    if (!auth.ok) return unauthorized(auth.message);

    const body = await req.json().catch(() => ({}));
    const openaiApiKey = readString(body.openaiApiKey);
    const openaiModel = readString(body.openaiModel);
    const budgetRaw = body.monthlyBudgetUsd;

    if (openaiApiKey) {
      if (!openaiApiKey.startsWith("sk-") || openaiApiKey.length < 20) {
        return err("La API key de OpenAI no parece válida", 400);
      }
      await setAssistantSetting("OPENAI_API_KEY", openaiApiKey);
    }

    if (openaiModel) {
      if (openaiModel.length > 80) return err("Modelo demasiado largo", 400);
      await setAssistantSetting("OPENAI_MODEL", openaiModel);
    }

    if (budgetRaw !== undefined && budgetRaw !== null && budgetRaw !== "") {
      const budget = Number(budgetRaw);
      if (!Number.isFinite(budget) || budget < 1 || budget > 500) {
        return err("El presupuesto mensual debe estar entre 1 y 500 USD", 400);
      }
      await setAssistantSetting("MONTHLY_BUDGET_USD", String(budget));
    }

    return ok(await readAssistantAppSettings());
  });
}

function readString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}
