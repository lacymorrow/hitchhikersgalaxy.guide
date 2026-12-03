import { headers } from "next/headers";
import { rateLimits } from "@/config/rate-limits";
import { env } from "@/env";
import { logger } from "@/lib/logger";
import { ErrorService } from "@/server/services/error-service";
import { rateLimitService } from "@/server/services/rate-limit-service";

/**
 * Per-IP rate limit for the contact form (LAC-5730, part of LAC-3570).
 *
 * The second of the three invisible layers, alongside the honeypot and the
 * content rules in ./contact-abuse-guard. A person sending five messages an
 * hour is already unusual; a bot sending six is the thing we are stopping.
 *
 * Backed by Upstash Redis where it is configured, and by a per-instance
 * in-memory window where it is not. A site with no Upstash in Vercel
 * prod today, so in-memory is the live path here. It resets on deploy and is
 * not shared between lambda instances, which makes it best-effort — but
 * best-effort against a bot hammering one warm instance is most of the value,
 * and it never wrongly blocks a first-time submitter.
 *
 * NOTE for whoever propagates this (townofharmony.org has the bug this
 * avoids): `rateLimitService.checkLimit` RETURNS instead of throwing when
 * Redis is unconfigured, so a `try { checkLimit } catch { inMemory }` shape
 * makes the in-memory path unreachable dead code and silently disables the
 * limiter on every site without Upstash. Decide the backend up front, as
 * below. Filed as its own issue against townofharmony.org.
 */

const ACTION = "contact-form";
const CONFIG = rateLimits.contactForm;
const WINDOW_MS = CONFIG.duration * 1000;

const TOO_MANY_MESSAGES =
  "You've sent several messages already. Please try again in an hour, or email us directly.";

const redisConfigured = Boolean(env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN);

/** Which backend is actually enforcing. Reported by the health endpoint. */
export const rateLimitBackend = (): "redis" | "memory" => (redisConfigured ? "redis" : "memory");

/** ip -> timestamps of recent submissions, newest last. */
const recentHits = new Map<string, number[]>();

/** Sweep on a cadence so a stream of unique IPs can't grow the map forever. */
const EVICTION_INTERVAL = 100;
let checkCount = 0;

const evictExpired = (now: number): void => {
  for (const [ip, timestamps] of recentHits) {
    const live = timestamps.filter((at) => now - at < WINDOW_MS);
    if (live.length === 0) {
      recentHits.delete(ip);
    } else {
      recentHits.set(ip, live);
    }
  }
};

const inMemoryAllow = (ip: string): boolean => {
  const now = Date.now();
  if (++checkCount % EVICTION_INTERVAL === 0) {
    evictExpired(now);
  }

  const live = (recentHits.get(ip) ?? []).filter((at) => now - at < WINDOW_MS);
  if (live.length >= CONFIG.requests) {
    recentHits.set(ip, live);
    return false;
  }

  live.push(now);
  recentHits.set(ip, live);
  return true;
};

export interface RateLimitVerdict {
  allowed: boolean;
  error?: string;
}

export const getClientIp = async (): Promise<string> => {
  const headersList = await headers();
  const forwarded = headersList.get("x-forwarded-for");
  if (forwarded) {
    return (forwarded.split(",")[0] ?? forwarded).trim();
  }
  return headersList.get("x-real-ip") ?? "unknown";
};

export const checkContactFormRateLimit = async (ip: string): Promise<RateLimitVerdict> => {
  if (redisConfigured) {
    try {
      await rateLimitService.checkLimit(ip, ACTION, CONFIG);
      return { allowed: true };
    } catch (error) {
      if (ErrorService.isAppError(error) && error.code === "RATE_LIMITED") {
        logger.warn("Contact form rate limited", { ip, backend: "redis" });
        return { allowed: false, error: TOO_MANY_MESSAGES };
      }
      // A Redis outage must not turn the limiter off. Fall through to memory.
      logger.error("Contact form rate limit: Redis check failed, falling back to memory", {
        ip,
        error,
      });
    }
  }

  if (!inMemoryAllow(ip)) {
    logger.warn("Contact form rate limited", { ip, backend: "memory" });
    return { allowed: false, error: TOO_MANY_MESSAGES };
  }

  return { allowed: true };
};

/** Test seam: the in-memory window is module state. */
export const __resetInMemoryRateLimit = (): void => {
  recentHits.clear();
  checkCount = 0;
};
