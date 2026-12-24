import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { isIndexableGuideEntry } from "@/lib/guide-indexability";
import { dedupeGuideEntries, guideEntryPath } from "@/lib/seo";
import { db } from "@/server/db";
import { guideEntries } from "@/server/db/schema";

// Get all guide entries from the database for sitemap
async function getGuideEntries() {
  try {
    if (!db) return [];
    const entries = await db.select({
      searchTerm: guideEntries.searchTerm,
      updatedAt: guideEntries.updatedAt,
      // Indexability signals. `isIndexableGuideEntry` fails closed on a missing
      // `createdAt`, so dropping one of these from the select shows up as
      // entries falling out of the sitemap rather than as silent nomination.
      createdAt: guideEntries.createdAt,
      popularity: guideEntries.popularity,
      categoryId: guideEntries.categoryId,
    }).from(guideEntries);
    return entries;
  } catch (error) {
    console.error("Error fetching guide entries for sitemap:", error);
    return [];
  }
}

/*
 * Single sitemap served at /sitemap.xml (where robots.txt points).
 *
 * This previously used `generateSitemaps` to shard into /sitemap/[id].xml,
 * which left /sitemap.xml falling through to the guide catch-all route as an
 * HTML page (Ahrefs: "Sitemap in the wrong format"), and the shards themselves
 * rendered empty in production because the id arrived as a string and never
 * matched the numeric switch cases. At ~50 URLs, sharding is unnecessary
 * (the sitemap protocol allows 50,000 URLs per file).
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = siteConfig.url;

  // Static guide pages + support pages
  const staticPages: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: new Date(), changeFrequency: "daily" as const, priority: 1 },
    { url: `${baseUrl}/popular`, lastModified: new Date(), changeFrequency: "daily" as const, priority: 0.9 },
    { url: `${baseUrl}/browse`, lastModified: new Date(), changeFrequency: "daily" as const, priority: 0.9 },
    { url: `${baseUrl}/about`, lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.7 },
    { url: `${baseUrl}/travel-guide`, lastModified: new Date(), changeFrequency: "weekly" as const, priority: 0.8 },
    // /submit is intentionally absent: it lives in the (dev) route group and
    // returns 404 in production, so listing it broke the sitemap (LAC-3918).
    { url: `${baseUrl}/contact`, lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.5 },
    { url: `${baseUrl}/privacy-policy`, lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.3 },
    { url: `${baseUrl}/terms-of-service`, lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.3 },
  ];

  // Dynamic guide entries from database. The table holds duplicate rows per
  // term, which emitted 38 duplicate sitemap URLs (LAC-3918); dedupe on the
  // normalized term the entry pages canonicalize to.
  //
  // Which entries may be nominated is NOT decided here. `isIndexableGuideEntry`
  // is the one predicate, shared with the slug route's `generateMetadata`
  // (LAC-10619). Two copies of the rule would drift into "noindex page in
  // sitemap", the Ahrefs error LAC-4156 was opened for. It covers the
  // vulnerability-probe terms (mainjs, dumpsql, …) and account-sales spam left
  // in the table by pre-blocklist crawls, first-segment collisions with static
  // routes (Next serves the static route, several of which are deliberately
  // noindex), and entries generated on visit that have not earned or been
  // curated into nomination.
  //
  // One class is still filtered here, because it is about duplicate URLs rather
  // than about indexability: explicit sitemap statics (contact, popular, …) are
  // already listed above, so a DB row named after one must not emit it twice.
  const staticUrls = new Set(staticPages.map((page) => page.url));
  const entries = dedupeGuideEntries(await getGuideEntries()).filter(isIndexableGuideEntry);
  const entryPages: MetadataRoute.Sitemap = entries
    .map((entry) => ({
      url: `${baseUrl}${guideEntryPath(entry.searchTerm)}`,
      lastModified: entry.updatedAt ?? new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }))
    .filter((page) => !staticUrls.has(page.url));

  return [...staticPages, ...entryPages];
}
