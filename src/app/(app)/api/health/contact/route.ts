import { MAIL_SECRET_ENV, MAIL_SERVICE_SITE_ID, MAIL_SERVICE_TIMEOUT_MS } from "@/lib/mail-service";
import { HONEYPOT_FIELD } from "@/types/contact";

/**
 * Contact-form health check (LAC-3572, part of LAC-3570; rewritten for LAC-9922).
 *
 * This form no longer sends its own mail, so the thing that used to take it down — a missing or
 * revoked RESEND_API_KEY here — cannot any more. What can take it down now is a missing
 * MAIL_SECRET, or the shared mail service being unreachable. Those are what this checks, without
 * sending an email.
 *
 * The previous version probed this site's Resend key. The form no longer depends on it, so that
 * probe would have gone on reporting a healthy contact form for the wrong reason. A check that
 * cannot fail for the right reason is not monitoring.
 *
 * A daily CI job (.github/workflows/contact-form-healthcheck.yml) hits this endpoint.
 *
 * Optionally gated by HEALTHCHECK_TOKEN: if set, callers must pass ?token=... or an
 * "x-healthcheck-token" header. If unset, the endpoint is open (so monitoring keeps working even
 * before the token exists).
 */

export const dynamic = "force-dynamic";

/** Resolved per request, not at module scope: a module-level read is frozen at import, which
 *  silently ignores a later override and cannot be exercised by a test. */
const mailServiceUrl = () => process.env.MAIL_SERVICE_URL ?? "https://mail.lacy.sh";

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

/** The one credential this form still needs. Presence only: proving it is the *right* secret
 *  would mean a real send, and the dry-run probe below does that job instead. */
const checkSecret = (): HealthCheck => ({
  name: "mail_secret",
  ok: Boolean(process.env[MAIL_SECRET_ENV]),
  detail: process.env[MAIL_SECRET_ENV] ? "set" : `${MAIL_SECRET_ENV} not set`,
});

/** The service has to be up and answering, or every form on every personal site is down. */
const checkMailService = async (): Promise<HealthCheck> => {
  try {
    const response = await fetch(`${mailServiceUrl()}/api/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(MAIL_SERVICE_TIMEOUT_MS),
    });
    if (!response.ok) {
      return {
        name: "mail_service",
        ok: false,
        detail: `mail service unhealthy (HTTP ${response.status})`,
      };
    }
    return { name: "mail_service", ok: true, detail: `reachable (${mailServiceUrl()})` };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { name: "mail_service", ok: false, detail: `mail service unreachable: ${message}` };
  }
};

export async function GET(request: Request): Promise<Response> {
  if (!isAuthorized(request)) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const checks: HealthCheck[] = [
    { name: "site_id", ok: true, detail: MAIL_SERVICE_SITE_ID },
    checkSecret(),
    await checkMailService(),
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
 * Assert the abuse guard still rejects what it should, without sending email.
 *
 * The guard moved to the mail service, so this no longer runs rules locally — it asks the service
 * for its verdict with `dryRun`, which reports the true answer including the honeypot drop that
 * the live path hides behind a fake success. Three verdicts are asserted: the LAC-5633 bot payload
 * must reject, a honeypot-filled payload must drop, and an ordinary enquiry must be allowed. If
 * any of those flips, the mitigation has regressed — for every personal site at once, not just
 * this one.
 *
 * It also proves the secret is the *right* one, which GET deliberately does not: a dry run is a
 * fully authenticated call, so a wrong secret comes back 401.
 */
export async function POST(request: Request): Promise<Response> {
  // Unlike GET, POST is never open: no token configured means no access.
  if (!process.env.HEALTHCHECK_TOKEN || !isAuthorized(request)) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const probeIp = "203.0.113.1"; // RFC 5737 documentation range, never a visitor.
  const base = {
    name: "Health Probe",
    email: "probe@example.com",
    timeOnPageMs: 60_000,
    ip: probeIp,
    dryRun: true as const,
  };

  const cases: { name: string; expect: string; payload: Record<string, unknown> }[] = [
    {
      name: "ordinary_enquiry_allowed",
      expect: "allow",
      payload: { ...base, message: "Do you build marketing sites for small law firms?" },
    },
    {
      name: "honeypot_dropped",
      expect: "honeypot",
      payload: {
        ...base,
        message: "Do you build marketing sites for small law firms?",
        honeypot: "http://spam.example",
      },
    },
    {
      name: "letterless_body_rejected",
      expect: "no_letters",
      payload: { ...base, message: "5115115958" },
    },
  ];

  const checks: HealthCheck[] = [];
  for (const probe of cases) {
    const verdict = await dryRun(probe.payload);
    checks.push({
      name: probe.name,
      ok: verdict === probe.expect,
      detail: verdict === probe.expect ? verdict : `expected ${probe.expect}, got ${verdict}`,
    });
  }

  const ok = checks.every((check) => check.ok);
  return Response.json(
    { ok, honeypot_field: HONEYPOT_FIELD, site: MAIL_SERVICE_SITE_ID, checks },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

/** Returns the service's verdict string, or a reason it could not be read. */
const dryRun = async (payload: Record<string, unknown>): Promise<string> => {
  const secret = process.env[MAIL_SECRET_ENV];
  if (!secret) return `${MAIL_SECRET_ENV} not set`;
  try {
    const response = await fetch(`${mailServiceUrl()}/api/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ site: MAIL_SERVICE_SITE_ID, secret, ...payload }),
      cache: "no-store",
      signal: AbortSignal.timeout(MAIL_SERVICE_TIMEOUT_MS),
    });
    const body = (await response.json().catch(() => null)) as {
      verdict?: string;
      error?: string;
    } | null;
    if (!response.ok) return `HTTP ${response.status}: ${body?.error ?? "unknown"}`;
    return body?.verdict ?? "no verdict in response";
  } catch (error) {
    return `request failed: ${error instanceof Error ? error.message : String(error)}`;
  }
};
