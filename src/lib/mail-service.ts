/**
 * Client for the shared mail service (LAC-9922), https://mail.lacy.sh.
 *
 * This site no longer sends its own contact mail. The service owns the abuse guard, the rate
 * limit, the test sentinel, the one sending-only Resend key and the sending identity, so a fix
 * lands once for every personal site instead of being synced repo by repo — which is the thing
 * that kept not happening (LAC-6890, LAC-9707, LAC-9265).
 *
 * Contract, each item a hard reject at the other end (see the README in lacymorrow/mail):
 * - Server to server only. A request carrying an `Origin` header gets 403, because a secret used
 *   from a browser is a secret in a public bundle. Never import this into a client component.
 * - `timeOnPageMs` and `ip` are required. A missing one is a 400, deliberately before the
 *   sentinel skip, so a form-test run against a new integration catches a forgotten field
 *   instead of quietly sending.
 * - A non-2xx answer must reach the visitor. Reporting success when the provider refused is
 *   exactly the bug this service exists to end (LAC-9707).
 */

import { logger } from "@/lib/logger";

/** Must match the row in lacymorrow/mail `src/config.ts`. */
export const MAIL_SERVICE_SITE_ID = "hitchhikersgalaxy.guide";

/** Override only for a test or a staging service. */
const DEFAULT_MAIL_SERVICE_URL = "https://mail.lacy.sh";

export const MAIL_SECRET_ENV = "MAIL_SECRET_HITCHHIKERSGALAXY_GUIDE";

export interface MailServiceSubmission {
  name: string;
  /** Reply-to. The service requires a valid address and uses it for sentinel detection. */
  email: string;
  message: string;
  /** Hidden field. A value means a bot; the service answers with a fake success. */
  honeypot?: string;
  timeOnPageMs: number;
  ip: string;
}

export type MailServiceResult = { ok: true; id?: string } | { ok: false; error: string };

type Env = Record<string, string | undefined>;

export const GENERIC_FAILURE = "We couldn't send your message. Please try again in a moment.";

/** A hung service must not hold the visitor's server action until the platform limit. */
export const MAIL_SERVICE_TIMEOUT_MS = 10_000;

/**
 * What a visitor sees for a 422 content rejection, by the service's `reason`. The first two are
 * the copy this site showed before the service existed, so a real person who pasted three links
 * is still told what to change (LAC-10120 F2).
 */
const REJECTION_COPY: Record<string, string> = {
  no_letters: "Could you add a little more detail about what you need?",
  link_spam: "This form can't take that many links. Tell us in words and we'll follow up.",
  too_fast: "That was quick. Give it a second look and send it again.",
};

interface ServiceBody {
  ok?: boolean;
  id?: string;
  error?: string;
  reason?: string;
}

/**
 * Only a 422 with a known reason and a 429 say something a visitor can act on. Everything else
 * (401, 403, 400, and a 502 that carries Resend's own text, which can name the account owner)
 * is internal, so it goes to the log and the visitor gets the generic line.
 */
const visitorError = (status: number, body: ServiceBody | null): string => {
  if (status === 422 && body?.reason && REJECTION_COPY[body.reason]) {
    return REJECTION_COPY[body.reason] as string;
  }
  if (status === 429 && body?.error) return body.error;
  return GENERIC_FAILURE;
};

export const sendViaMailService = async (
  submission: MailServiceSubmission,
  env: Env = process.env,
  fetchImpl: typeof fetch = fetch
): Promise<MailServiceResult> => {
  const secret = env[MAIL_SECRET_ENV];
  if (!secret) {
    // Say so plainly rather than pretending the message went. A missing secret is our fault and
    // the health route reports it, so the visitor gets an honest failure, not a silent drop.
    return { ok: false, error: "The contact form isn't configured. Please email us instead." };
  }

  const url = `${env.MAIL_SERVICE_URL ?? DEFAULT_MAIL_SERVICE_URL}/api/send`;

  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: "POST",
      // No Origin header: this is a server fetch, which is what the service requires.
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ site: MAIL_SERVICE_SITE_ID, secret, ...submission }),
      cache: "no-store",
      signal: AbortSignal.timeout(MAIL_SERVICE_TIMEOUT_MS),
    });
  } catch (error) {
    logger.warn("Mail service unreachable", { context: "contact", error });
    return { ok: false, error: GENERIC_FAILURE };
  }

  const body = (await response.json().catch(() => null)) as ServiceBody | null;

  if (!response.ok || body?.ok !== true) {
    logger.warn("Mail service refused the message", {
      context: "contact",
      status: response.status,
      error: body?.error,
      reason: body?.reason,
    });
    return { ok: false, error: visitorError(response.status, body) };
  }
  return { ok: true, id: body.id };
};
