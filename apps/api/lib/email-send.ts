import { Resend } from "resend";
import { getWebBaseUrl } from "@/lib/public-urls";

export const DEFAULT_EMAIL_FROM = "onboarding@resend.dev";

export function getAppUrl() {
  return getWebBaseUrl();
}

export function isEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

export function getEmailFrom() {
  return process.env.EMAIL_FROM?.trim() || DEFAULT_EMAIL_FROM;
}

export type SendMailParams = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

export type SendMailResult = {
  sent: boolean;
  configured: boolean;
};

export async function sendMail({ to, subject, text, html }: SendMailParams): Promise<SendMailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return { sent: false, configured: false };

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from: getEmailFrom(),
      to,
      subject,
      text,
      html,
    });

    if (error) {
      console.error("[email] Resend rejected send", error.message);
      return { sent: false, configured: true };
    }

    return { sent: true, configured: true };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "unknown";
    console.error("[email] Resend request failed", message);
    return { sent: false, configured: true };
  }
}
