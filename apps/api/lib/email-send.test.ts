import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const sendMock = vi.hoisted(() => vi.fn());

vi.mock("resend", () => ({
  Resend: class {
    emails = { send: sendMock };
  },
}));

import { DEFAULT_EMAIL_FROM, getEmailFrom, isEmailConfigured, sendMail } from "./email-send";

describe("email send", () => {
  const originalKey = process.env.RESEND_API_KEY;
  const originalFrom = process.env.EMAIL_FROM;

  beforeEach(() => {
    sendMock.mockReset();
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;
  });

  afterEach(() => {
    if (originalKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = originalKey;
    if (originalFrom === undefined) delete process.env.EMAIL_FROM;
    else process.env.EMAIL_FROM = originalFrom;
  });

  it("is not configured without an API key", () => {
    expect(isEmailConfigured()).toBe(false);
  });

  it("uses the Resend test from-address when EMAIL_FROM is empty", () => {
    expect(getEmailFrom()).toBe(DEFAULT_EMAIL_FROM);
  });

  it("does not call Resend when the API key is missing", async () => {
    const result = await sendMail({
      to: "a@example.com",
      subject: "Hi",
      text: "Hi",
      html: "<p>Hi</p>",
    });

    expect(result).toEqual({ sent: false, configured: false });
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("sends through Resend when the API key is set", async () => {
    process.env.RESEND_API_KEY = "re_test";
    sendMock.mockResolvedValue({ data: { id: "email_1" }, error: null });

    const result = await sendMail({
      to: "juampi@example.com",
      subject: "Resetear contraseña",
      text: "link",
      html: "<p>link</p>",
    });

    expect(result).toEqual({ sent: true, configured: true });
    expect(sendMock).toHaveBeenCalledTimes(1);
    expect(sendMock.mock.calls[0]?.[0]).toEqual({
      from: DEFAULT_EMAIL_FROM,
      to: "juampi@example.com",
      subject: "Resetear contraseña",
      text: "link",
      html: "<p>link</p>",
    });
  });

  it("returns configured but not sent when Resend rejects the mail", async () => {
    process.env.RESEND_API_KEY = "re_test";
    sendMock.mockResolvedValue({
      data: null,
      error: { message: "You can only send testing emails to your own email address" },
    });

    const result = await sendMail({
      to: "a@example.com",
      subject: "Hi",
      text: "Hi",
      html: "<p>Hi</p>",
    });

    expect(result).toEqual({ sent: false, configured: true });
  });
});
