import { headers } from "next/headers";

/**
 * The visitor's IP as this server sees it.
 *
 * Moved out of the contact rate limiter when the limiter itself moved to the shared mail service
 * (LAC-9922). The service keys its limiter on the IP we forward, not on its own
 * `x-forwarded-for`, because every caller it sees is a site server — so this value is the whole
 * basis of per-visitor limiting and must be the visitor, never us.
 */
export const getClientIp = async (): Promise<string> => {
  const headersList = await headers();
  const forwarded = headersList.get("x-forwarded-for");
  if (forwarded) {
    return (forwarded.split(",")[0] ?? forwarded).trim();
  }
  return headersList.get("x-real-ip") ?? "unknown";
};
