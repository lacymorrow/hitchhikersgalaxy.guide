import { describe, expect, it, vi } from "vitest";
import { MAIL_SECRET_ENV, MAIL_SERVICE_SITE_ID, sendViaMailService } from "@/lib/mail-service";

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
  });

  it("LAC-9707: a refusal is a failure, with the service's own words", async () => {
    const result = await sendViaMailService(
      submission,
      env,
      reply(502, { ok: false, error: "Resend refused: domain not verified" })
    );
    expect(result).toEqual({ ok: false, error: "Resend refused: domain not verified" });
  });

  it("a 200 that is not ok:true is still a failure", async () => {
    // Defends against the shape of the original bug: a 2xx whose body says otherwise.
    const result = await sendViaMailService(
      submission,
      env,
      reply(200, { ok: false, error: "no" })
    );
    expect(result).toEqual({ ok: false, error: "no" });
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
    expect((await sendViaMailService(submission, env, boom)).ok).toBe(false);
  });

  it("unparseable JSON is a failure", async () => {
    const garbage = (async () =>
      new Response("<html>502</html>", { status: 502 })) as unknown as typeof fetch;
    expect((await sendViaMailService(submission, env, garbage)).ok).toBe(false);
  });
});
