import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * LAC-6012. The action must enforce the three layers in order: honeypot lies
 * (success, nothing sent), content rules explain themselves, and an ordinary
 * enquiry still goes out.
 */
const send = vi.fn(async () => ({ data: { id: "msg_1" }, error: null }));

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers({ "x-forwarded-for": "203.0.113.50" })),
}));
vi.mock("@/lib/resend", () => ({ resend: { emails: { send } } }));
vi.mock("@/server/actions/subscribe", () => ({ addContactToAudience: vi.fn() }));

const { submitContactForm } = await import("@/server/actions/contact");
const { __resetInMemoryRateLimit } = await import("@/server/services/contact-rate-limit");

const form = (fields: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.append(k, v);
  return fd;
};
const legit = {
  name: "Dana Whitfield",
  contactInfo: "dana@client.co",
  message: "Do you build marketing sites for small law firms?",
  newsletter: "false",
};

describe("submitContactForm abuse layers", () => {
  beforeEach(() => {
    send.mockClear();
    __resetInMemoryRateLimit();
  });

  it("honeypot returns bare success and sends nothing", async () => {
    const result = await submitContactForm(form({ ...legit, website: "http://spam.example" }));
    expect(result).toEqual({ success: true });
    expect(send).not.toHaveBeenCalled();
  });

  it("digits-only message is rejected with an explanation", async () => {
    const result = await submitContactForm(form({ ...legit, message: "5115115958" }));
    expect(result.success).toBe(false);
    expect(send).not.toHaveBeenCalled();
  });

  it("an ordinary enquiry is sent", async () => {
    const result = await submitContactForm(form(legit));
    expect(result.success).toBe(true);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("the sixth submission from one IP is blocked", async () => {
    for (let i = 0; i < 5; i++) await submitContactForm(form(legit));
    const result = await submitContactForm(form(legit));
    expect(result.success).toBe(false);
    expect(send).toHaveBeenCalledTimes(5);
  });
});
