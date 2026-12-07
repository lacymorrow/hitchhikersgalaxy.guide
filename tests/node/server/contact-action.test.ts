import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * LAC-9922. The action no longer owns any rule. What it must get right is the handoff: the
 * visitor's IP, the dwell the browser measured, the hidden field, an address the service will
 * accept, and showing the visitor whatever comes back.
 */

const sendViaMailService = vi.fn(async () => ({ ok: true, id: "em_1" }) as const);
const addContactToAudience = vi.fn();

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers({ "x-forwarded-for": "203.0.113.50, 10.0.0.1" })),
}));
vi.mock("@/lib/mail-service", async () => {
  const actual = await vi.importActual<typeof import("@/lib/mail-service")>("@/lib/mail-service");
  return { ...actual, sendViaMailService };
});
vi.mock("@/server/actions/subscribe", () => ({ addContactToAudience }));

const { submitContactForm } = await import("@/server/actions/contact");
const { siteConfig } = await import("@/config/site-config");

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
  timeOnPageMs: "9000",
};
const lastCall = () => sendViaMailService.mock.calls[0]?.[0] as unknown as Record<string, unknown>;

describe("submitContactForm", () => {
  beforeEach(() => {
    sendViaMailService.mockClear();
    addContactToAudience.mockClear();
    sendViaMailService.mockResolvedValue({ ok: true, id: "em_1" });
  });

  it("forwards the first x-forwarded-for entry, the dwell and the hidden field", async () => {
    const result = await submitContactForm(form({ ...legit, website: "" }));

    expect(result).toEqual({ success: true });
    expect(lastCall()).toMatchObject({
      name: "Dana Whitfield",
      email: "dana@client.co",
      message: legit.message,
      // The visitor, not the proxy chain: the service keys its limiter on this.
      ip: "203.0.113.50",
      timeOnPageMs: 9000,
      honeypot: "",
    });
  });

  it("LAC-9707: a refusal reaches the visitor instead of reading as sent", async () => {
    sendViaMailService.mockResolvedValue({
      ok: false,
      error: "Resend refused: domain not verified",
    } as never);

    const result = await submitContactForm(form(legit));

    expect(result).toEqual({ success: false, error: "Resend refused: domain not verified" });
    expect(addContactToAudience).not.toHaveBeenCalled();
  });

  it("a missing dwell is forwarded as 0 rather than omitted", async () => {
    // Omitting it is a 400 at the service, which is deliberate: a forgotten field must fail
    // loudly. Sending 0 means an old cached bundle is rejected as too_fast, not silently sent.
    const { timeOnPageMs: _drop, ...noDwell } = legit;
    await submitContactForm(form(noDwell));
    expect(lastCall().timeOnPageMs).toBe(0);
  });

  it("an enquiry with a phone number still goes, with the number in the body", async () => {
    // The field is "email or phone number, optional" and these have always been delivered. The
    // service needs a real address to reply to, so we give it ours and keep theirs where a
    // person reading the mail will see it.
    await submitContactForm(form({ ...legit, contactInfo: "555-0100" }));

    expect(lastCall().email).toBe(siteConfig.email.noreply);
    expect(lastCall().message).toContain("Contact info given: 555-0100");
    expect(lastCall().message).toContain(legit.message);
  });

  it("an enquiry with no contact info still goes and says so", async () => {
    await submitContactForm(form({ ...legit, contactInfo: "" }));

    expect(lastCall().email).toBe(siteConfig.email.noreply);
    expect(lastCall().message).toContain("No contact info given.");
  });

  it("the newsletter opt-in only runs for a real address, and never fails a sent message", async () => {
    await submitContactForm(form({ ...legit, newsletter: "true" }));
    expect(addContactToAudience).toHaveBeenCalledWith("dana@client.co");

    addContactToAudience.mockClear();
    await submitContactForm(form({ ...legit, contactInfo: "555-0100", newsletter: "true" }));
    expect(addContactToAudience).not.toHaveBeenCalled();

    addContactToAudience.mockClear();
    addContactToAudience.mockRejectedValue(new Error("audience down"));
    expect(await submitContactForm(form({ ...legit, newsletter: "true" }))).toEqual({
      success: true,
    });
  });

  it("a short message is rejected by the schema before any network call", async () => {
    const result = await submitContactForm(form({ ...legit, message: "hi" }));
    expect(result.success).toBe(false);
    expect(sendViaMailService).not.toHaveBeenCalled();
  });
});
