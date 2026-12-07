import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/(app)/api/health/contact/route";
import { MAIL_SECRET_ENV } from "@/lib/mail-service";

/**
 * LAC-3572, rewritten for LAC-9922. The form no longer sends its own mail, so this asserts what
 * can actually take it down now: a missing MAIL_SECRET, or the shared service being unreachable.
 * POST asks the service for guard verdicts with dryRun, which is the only way the honeypot layer
 * stays assertable once the live path answers a bot with a fake success.
 */

const HEALTH_URL = "https://example.com/api/health/contact";

const makeRequest = (init?: { token?: string; query?: string; method?: string }) =>
  new Request(`${HEALTH_URL}${init?.query ?? ""}`, {
    method: init?.method,
    headers: init?.token ? { "x-healthcheck-token": init.token } : undefined,
  });

const originalEnv = { ...process.env };

beforeEach(() => {
  delete process.env.HEALTHCHECK_TOKEN;
  process.env[MAIL_SECRET_ENV] = "s3cret";
  process.env.MAIL_SERVICE_URL = "https://mail.test";
});
afterEach(() => {
  process.env = { ...originalEnv };
  vi.restoreAllMocks();
});

describe("GET /api/health/contact", () => {
  it("200 when the secret is set and the service answers", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));

    const res = await GET(makeRequest());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.checks.map((c: { name: string }) => c.name)).toEqual([
      "site_id",
      "mail_secret",
      "mail_service",
    ]);
    expect(fetchSpy).toHaveBeenCalledWith("https://mail.test/api/health", expect.anything());
    expect(res.headers.get("cache-control")).toContain("no-store");
  });

  it("503 when the secret is missing", async () => {
    delete process.env[MAIL_SECRET_ENV];
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}", { status: 200 }));

    const res = await GET(makeRequest());
    const body = await res.json();

    expect(res.status).toBe(503);
    expect(body.checks.find((c: { name: string }) => c.name === "mail_secret").ok).toBe(false);
  });

  it("503 when the service is unhealthy or unreachable", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}", { status: 503 }));
    expect((await GET(makeRequest())).status).toBe(503);

    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("ECONNREFUSED"));
    const res = await GET(makeRequest());
    expect(res.status).toBe(503);
    expect((await res.json()).checks.at(-1).detail).toContain("unreachable");
  });

  it("stays open with no token, and refuses a wrong one when a token is set", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}", { status: 200 }));
    expect((await GET(makeRequest())).status).toBe(200);

    process.env.HEALTHCHECK_TOKEN = "right";
    expect((await GET(makeRequest({ token: "wrong" }))).status).toBe(401);
    expect((await GET(makeRequest({ token: "right" }))).status).toBe(200);
    expect((await GET(makeRequest({ query: "?token=right" }))).status).toBe(200);
  });
});

describe("POST /api/health/contact", () => {
  /** Answers each dry run with the verdict the service would really return. */
  const serviceVerdicts = (overrides: Record<string, string> = {}) =>
    vi.spyOn(globalThis, "fetch").mockImplementation((async (_u: string, init: RequestInit) => {
      const body = JSON.parse(init.body as string) as { message: string; honeypot?: string };
      let verdict = "allow";
      if (body.honeypot) verdict = "honeypot";
      else if (!/\p{L}/u.test(body.message)) verdict = "no_letters";
      verdict = overrides[verdict] ?? verdict;
      return new Response(JSON.stringify({ ok: true, dryRun: true, verdict }), { status: 200 });
    }) as unknown as typeof fetch);

  it("is never open, even with no token configured", async () => {
    expect((await POST(makeRequest({ method: "POST" }))).status).toBe(401);
    process.env.HEALTHCHECK_TOKEN = "right";
    expect((await POST(makeRequest({ method: "POST", token: "wrong" }))).status).toBe(401);
  });

  it("200 when all three verdicts hold, and never sends mail", async () => {
    process.env.HEALTHCHECK_TOKEN = "right";
    const fetchSpy = serviceVerdicts();

    const res = await POST(makeRequest({ method: "POST", token: "right" }));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.checks.map((c: { name: string }) => c.name)).toEqual([
      "ordinary_enquiry_allowed",
      "honeypot_dropped",
      "letterless_body_rejected",
    ]);
    // Every probe asked for a dry run. One that forgot would send real mail to Lacy daily.
    expect(fetchSpy).toHaveBeenCalledTimes(3);
    for (const call of fetchSpy.mock.calls) {
      expect(JSON.parse((call[1] as RequestInit).body as string).dryRun).toBe(true);
    }
  });

  it("503 when the guard stops rejecting what it should", async () => {
    process.env.HEALTHCHECK_TOKEN = "right";
    // The regression that matters: the honeypot silently starts allowing bots through.
    serviceVerdicts({ honeypot: "allow" });

    const res = await POST(makeRequest({ method: "POST", token: "right" }));
    const body = await res.json();

    expect(res.status).toBe(503);
    expect(body.checks.find((c: { name: string }) => c.name === "honeypot_dropped")).toMatchObject({
      ok: false,
      detail: "expected honeypot, got allow",
    });
  });

  it("503 when the secret is wrong, which GET cannot catch", async () => {
    process.env.HEALTHCHECK_TOKEN = "right";
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ ok: false, error: "Unauthorized" }), { status: 401 })
    );

    const res = await POST(makeRequest({ method: "POST", token: "right" }));

    expect(res.status).toBe(503);
    expect((await res.json()).checks[0].detail).toContain("HTTP 401");
  });
});
