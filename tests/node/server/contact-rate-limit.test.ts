import { beforeEach, describe, expect, it, vi } from "vitest";

// A site with no Upstash in Vercel prod, so the in-memory window is the
// live path. These tests pin that path specifically: townofharmony.org shipped
// the same feature with the fallback unreachable (LAC-5730), which silently
// disabled the limiter everywhere Redis was absent.
vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers({ "x-forwarded-for": "203.0.113.7, 70.41.3.18" })),
}));

const { __resetInMemoryRateLimit, checkContactFormRateLimit, getClientIp, rateLimitBackend } =
  await import("@/server/services/contact-rate-limit");

describe("getClientIp", () => {
  it("takes the first hop of x-forwarded-for, not the proxy chain", async () => {
    await expect(getClientIp()).resolves.toBe("203.0.113.7");
  });
});

describe("checkContactFormRateLimit (in-memory backend)", () => {
  beforeEach(() => {
    __resetInMemoryRateLimit();
  });

  it("reports the in-memory backend when Upstash is unconfigured", () => {
    expect(rateLimitBackend()).toBe("memory");
  });

  it("allows the first five submissions from an IP", async () => {
    for (let i = 0; i < 5; i++) {
      await expect(checkContactFormRateLimit("198.51.100.1")).resolves.toEqual({ allowed: true });
    }
  });

  it("blocks the sixth and explains when to come back", async () => {
    for (let i = 0; i < 5; i++) {
      await checkContactFormRateLimit("198.51.100.2");
    }

    const verdict = await checkContactFormRateLimit("198.51.100.2");
    expect(verdict.allowed).toBe(false);
    expect(verdict.error).toContain("hour");
  });

  it("counts each IP separately, so one bot cannot lock out everyone else", async () => {
    for (let i = 0; i < 6; i++) {
      await checkContactFormRateLimit("198.51.100.3");
    }

    await expect(checkContactFormRateLimit("198.51.100.4")).resolves.toEqual({ allowed: true });
  });

  it("forgets hits once the window has passed", async () => {
    vi.useFakeTimers();
    try {
      for (let i = 0; i < 5; i++) {
        await checkContactFormRateLimit("198.51.100.5");
      }
      expect((await checkContactFormRateLimit("198.51.100.5")).allowed).toBe(false);

      vi.advanceTimersByTime(60 * 60 * 1000 + 1);
      expect((await checkContactFormRateLimit("198.51.100.5")).allowed).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});
