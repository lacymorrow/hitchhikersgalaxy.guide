import { rateLimits } from "@/config/rate-limits";
import { siteConfig } from "@/config/site-config";
import { assessSubmissionContent, HONEYPOT_FIELD } from "@/server/services/contact-abuse-guard";

/**
 * Contact-form health check (LAC-3572, part of LAC-3570).
 *
 * Verifies the configuration that historically takes the contact form down —
 * a missing/revoked RESEND_API_KEY or a missing from/to address — WITHOUT
 * sending a real email. An external monitor (uptime checker or cron) can hit
 * this endpoint daily so the form can't silently break again. (The original
 * GitHub Actions cron was removed with the rest of CI in LAC-2242.)
 *
 * The contact form submits via the `submitContactForm` server action, which
 * has no stable REST surface to probe, so this endpoint is the primary
 * monitoring layer: it validates the same inputs the action depends on
 * (Resend credentials + siteConfig.email addresses).
 *
 * Optionally gated by HEALTHCHECK_TOKEN: if set, callers must pass ?token=...
 * or an "x-healthcheck-token" header. If unset, the endpoint is open (so
 * monitoring keeps working even before the token exists).
 *
 * LAC-5730 adds the other half. Every check above answers "can we send mail";
 * none of them answered "can this form be abused", so a form relaying bot
 * spam stayed green all day — and that is exactly what a downstream site did on
 * 2026-10-27. The POST handler below runs the abuse guard against a supplied
 * payload and returns its verdict, sending no email, so the daily monitor can
 * assert the mitigation is still live in prod instead of trusting a
 * self-report. POST requires HEALTHCHECK_TOKEN unconditionally: an open
 * endpoint that scores arbitrary payloads is a spam-tuning oracle.
 */

export const dynamic = "force-dynamic";

const RESEND_DOMAINS_URL = "https://api.resend.com/domains";

interface HealthCheck {
  name: string;
  ok: boolean;
  detail: string;
}

const isAuthorized = (request: Request): boolean => {
  const expected = process.env.HEALTHCHECK_TOKEN;
  if (!expected) return true; // no token configured -> open
  const provided =
    request.headers.get("x-healthcheck-token") ?? new URL(request.url).searchParams.get("token");
  return provided === expected;
};

/**
 * Confirms the Resend API key is present AND actually valid, by making a
 * lightweight authenticated read (listing domains). No email is sent.
 */
const checkResend = async (): Promise<HealthCheck> => {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    return { name: "resend_api_key", ok: false, detail: "RESEND_API_KEY not set" };
  }

  try {
    const response = await fetch(RESEND_DOMAINS_URL, {
      headers: { Authorization: `Bearer ${key}` },
      cache: "no-store",
    });
    if (!response.ok) {
      // Sending-only keys can't list domains, but the rejection proves the
      // key authenticated — Resend names it "restricted_api_key". That key
      // still sends mail, so the form is healthy.
      const body = (await response.json().catch(() => null)) as {
        name?: string;
        message?: string;
      } | null;
      if (body?.name === "restricted_api_key" || body?.message?.includes("restricted")) {
        return { name: "resend_api_key", ok: true, detail: "valid (sending-only key)" };
      }
      if (response.status === 400 || response.status === 401 || response.status === 403) {
        return {
          name: "resend_api_key",
          ok: false,
          detail: `Resend rejected key (HTTP ${response.status}): ${body?.message ?? "unknown"}`,
        };
      }
      return {
        name: "resend_api_key",
        ok: false,
        detail: `Resend API unhealthy (HTTP ${response.status})`,
      };
    }
    return { name: "resend_api_key", ok: true, detail: "valid" };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { name: "resend_api_key", ok: false, detail: `Resend request failed: ${message}` };
  }
};

export async function GET(request: Request): Promise<Response> {
  if (!isAuthorized(request)) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const checks: HealthCheck[] = [
    // The server action sends to siteConfig.email.support from .noreply —
    // both must be non-empty for delivery to work.
    {
      name: "support_email",
      ok: Boolean(siteConfig.email?.support),
      detail: siteConfig.email?.support ? "set" : "siteConfig.email.support not set",
    },
    {
      name: "noreply_email",
      ok: Boolean(siteConfig.email?.noreply),
      detail: siteConfig.email?.noreply ? "set" : "siteConfig.email.noreply not set",
    },
    await checkResend(),
  ];

  const ok = checks.every((check) => check.ok);
  return Response.json(
    { ok, checks },
    {
      status: ok ? 200 : 503,
      // Disable caching so monitors always see live state.
      headers: { "Cache-Control": "no-store, max-age=0" },
    }
  );
}

/**
 * Report the abuse mitigation's shape alongside the verdict. The rate limit is
 * the one layer a monitor cannot assert from outside — proving it would mean
 * actually sending six submissions, and the in-memory backend is per-instance
 * in memory, so a probe would be unreliable anyway. We report its config and
 * assert the two layers that can be checked honestly.
 */
const describeMitigation = () => ({
  honeypot_field: HONEYPOT_FIELD,
  rate_limit: {
    requests: rateLimits.contactForm.requests,
    duration_seconds: rateLimits.contactForm.duration,
    backend: process.env.UPSTASH_REDIS_REST_URL ? "redis" : "memory",
  },
});

/**
 * Runs the abuse guard against a submission WITHOUT sending email, so the
 * daily monitor can prove the mitigation still rejects what it should.
 *
 * The monitor asserts three verdicts: the LAC-5633 bot payload rejects with
 * `no_letters`, a honeypot-filled payload drops, and an ordinary enquiry is
 * allowed. If any of those flips, the mitigation has regressed.
 */
export async function POST(request: Request): Promise<Response> {
  // Unlike GET, POST is never open: no token configured means no access.
  if (!process.env.HEALTHCHECK_TOKEN || !isAuthorized(request)) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ ok: false, error: "Body must be JSON" }, { status: 400 });
  }

  const asString = (value: unknown): string => (typeof value === "string" ? value : "");

  const verdict = asString(payload[HONEYPOT_FIELD]).trim()
    ? ({ action: "drop", reason: "honeypot" } as const)
    : assessSubmissionContent({
        name: asString(payload.name),
        contactInfo: asString(payload.contactInfo),
        message: asString(payload.message),
      });

  return Response.json(
    { ok: true, mitigation: describeMitigation(), verdict },
    { status: 200, headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
