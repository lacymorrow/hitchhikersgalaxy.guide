import { describe, expect, it, vi } from "vitest";
import {
  GENERIC_FAILURE,
  MAIL_SECRET_ENV,
  MAIL_SERVICE_SITE_ID,
  sendViaMailService,
} from "@/lib/mail-service";

/**
 * LAC-9922. The client's only jobs are to authenticate, to forward the three things only this
 * server knows, and to never turn a refusal into a success (LAC-9707).
 */

const submission = {
  name: "Dana Whitfield",
  email: "dana@client.co",
  message: "Do you build marketing sites for small law firms?",
  honeypot: "",
  timeOnPageMs: 9000,
  ip: "203.0.113.50",
};
const env = { [MAIL_SECRET_ENV]: "s3cret", MAIL_SERVICE_URL: "https://mail.test" };

const reply = (status: number, body: unknown) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

describe("sendViaMailService", () => {
  it("posts the site id, the secret and the required fields, and sends no Origin", async () => {
    let url: string | undefined;
    let init: RequestInit | undefined;
    const spy = (async (u: string, i: RequestInit) => {
      url = u;
      init = i;
      return new Response(JSON.stringify({ ok: true, id: "em_1" }), { status: 200 });
    }) as unknown as typeof fetch;

    const result = await sendViaMailService(submission, env, spy);

    expect(result).toEqual({ ok: true, id: "em_1" });
    expect(url).toBe("https://mail.test/api/send");
    expect(init?.method).toBe("POST");
    // An Origin header is a 403 at the other end, and a browser always sends one. Proving we
    // never set one is the only check that catches this being called from a client component.
    expect(Object.keys(init?.headers as Record<string, string>)).toEqual(["Content-Type"]);
    expect(JSON.parse(init?.body as string)).toEqual({
      site: MAIL_SERVICE_SITE_ID,
      secret: "s3cret",
      ...submission,
    });
    // LAC-10120 F3: a hung service must not hold the visitor's action until the platform limit.
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it("LAC-9707: a refusal is a failure", async () => {
    const result = await sendViaMailService(
      submission,
      env,
      reply(502, { ok: false, error: "Resend refused: domain not verified" })
    );
    expect(result.ok).toBe(false);
  });

  it("LAC-10120 F2: internal service text never reaches a visitor", async () => {
    // A 502 carries Resend's own message, which can name the account owner; 401/403/400 are
    // internals. All of them read as the generic line.
    for (const [status, error] of [
      [502, "You can only send testing emails to your own email address (owner@example.org)"],
      [401, "Unauthorized"],
      [403, "Server-to-server only"],
      [400, "timeOnPageMs (number) and ip are required"],
      [422, "Name, a valid email and a message are required"],
    ] as const) {
      const result = await sendViaMailService(submission, env, reply(status, { ok: false, error }));
      expect(result).toEqual({ ok: false, error: GENERIC_FAILURE });
    }
  });

  it("LAC-10120 F2: a content rejection tells a person what to change", async () => {
    const rejected = (reason: string) =>
      sendViaMailService(
        submission,
        env,
        reply(422, { ok: false, error: "Message rejected", reason })
      );
    expect(await rejected("link_spam")).toEqual({
      ok: false,
      error: "This form can't take that many links. Tell us in words and we'll follow up.",
    });
    expect(await rejected("no_letters")).toEqual({
      ok: false,
      error: "Could you add a little more detail about what you need?",
    });
    expect((await rejected("too_fast")).error).not.toBe(GENERIC_FAILURE);
    expect(await rejected("something_new")).toEqual({ ok: false, error: GENERIC_FAILURE });
  });

  it("a rate limit passes the service's wording through", async () => {
    const result = await sendViaMailService(
      submission,
      env,
      reply(429, { ok: false, error: "Too many messages. Try again later." })
    );
    expect(result).toEqual({ ok: false, error: "Too many messages. Try again later." });
  });

  it("a 200 that is not ok:true is still a failure", async () => {
    // Defends against the shape of the original bug: a 2xx whose body says otherwise.
    const result = await sendViaMailService(
      submission,
      env,
      reply(200, { ok: false, error: "no" })
    );
    expect(result).toEqual({ ok: false, error: GENERIC_FAILURE });
  });

  it("a honeypot fake success is passed through as success", async () => {
    // The service answers a bot with 200 {ok:true} on purpose. The site must not second-guess it.
    const result = await sendViaMailService(
      { ...submission, honeypot: "http://spam.example" },
      env,
      reply(200, { ok: true })
    );
    expect(result).toEqual({ ok: true, id: undefined });
  });

  it("a missing secret fails loudly instead of pretending to send", async () => {
    const fetchImpl = reply(200, { ok: true });
    const result = await sendViaMailService(
      submission,
      { MAIL_SERVICE_URL: "https://mail.test" },
      fetchImpl
    );
    expect(result.ok).toBe(false);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("a network failure is a failure, not a success", async () => {
    const boom = (async () => {
      throw new Error("ECONNREFUSED");
    }) as unknown as typeof fetch;
    expect(await sendViaMailService(submission, env, boom)).toEqual({
      ok: false,
      error: GENERIC_FAILURE,
    });
  });

  it("LAC-10120 F3: a timed-out fetch is the generic failure", async () => {
    const hung = (async (_u: string, i: RequestInit) => {
      i.signal?.throwIfAborted();
      throw new DOMException("The operation was aborted due to timeout", "TimeoutError");
    }) as unknown as typeof fetch;
    expect(await sendViaMailService(submission, env, hung)).toEqual({
      ok: false,
      error: GENERIC_FAILURE,
    });
  });

  it("unparseable JSON is a failure", async () => {
    const garbage = (async () =>
      new Response("<html>502</html>", { status: 502 })) as unknown as typeof fetch;
    expect((await sendViaMailService(submission, env, garbage)).ok).toBe(false);
  });
});
