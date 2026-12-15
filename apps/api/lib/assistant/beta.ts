import { runtimeEnv } from "./runtime-env";
import { parseEmails } from "./settings.service";

const HARDCODED_BETA_EMAILS = [
  "client@example.com",
  "alumno2@example.com",
  "alumno3@example.com",
  "alumno4@example.com",
  "alumno5@example.com",
];

export async function assistantBetaEmails(): Promise<string[]> {
  const fromSetting = parseEmails(runtimeEnv("ASSISTANT_BETA_EMAILS"));
  return [...new Set([...HARDCODED_BETA_EMAILS, ...fromSetting])];
}

export async function isAssistantBetaEmail(email: string | null | undefined): Promise<boolean> {
  if (!email) return false;
  if (runtimeEnv("NODE_ENV") !== "production") return true;
  return (await assistantBetaEmails()).includes(email.toLowerCase());
}

export async function resolveAssistantBeta(user: {
  email: string;
  assistantBeta: boolean;
}): Promise<boolean> {
  if (user.assistantBeta) return true;
  return isAssistantBetaEmail(user.email);
}
