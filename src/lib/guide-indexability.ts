import { isBlockedSearchTerm } from "@/lib/guide-blocklist";
import { isShadowRouteSegment } from "@/lib/guide-routes";

/*
 * Serving an entry and nominating it for indexing are two different decisions
 * (LAC-10619). The Guide generates an entry for any unknown slug and persists
 * it, so before this file every crawlable junk URL was also an `index, follow`
 * page listed in our own sitemap: generation fed the sitemap by construction,
 * and the denylist in front of generation had leaked three times (LAC-4156,
 * LAC-9487, LAC-10618).
 *
 * This is the one predicate that answers "may this entry be nominated to
 * Google". `src/app/sitemap.ts` and the slug route's `generateMetadata` both
 * import it, and nothing else decides indexability. A page that is `noindex`
 * while sitting in the sitemap is the Ahrefs error LAC-4156 was opened for, so
 * two copies of this rule are not allowed to exist.
 *
 * What it does NOT decide: what a visitor sees. Unknown slugs still generate
 * and still serve 200 with a self-referencing canonical. Refused on LAC-10602.
 */

/**
 * Entries created before this keep indexability unconditionally.
 *
 * The threshold was measured, not chosen (LAC-10619 asked for exactly this).
 * On prod (`projects-db.cloud0.dev`) on 2026-12-24: 392 rows, of which **328
 * sit at `popularity` 0 and 31 at 1**, and **zero** carry a `categoryId`. So an
 * earned-or-curated rule applied retroactively de-indexes 300 of the 364
 * currently indexable entries at `popularity >= 1`, or 331 at `>= 2`. That is
 * LAC-4156 again — 311 pages turned noindex, site health 91 to 40 — and the
 * ruling's binding constraint is that no currently indexed entry may lose
 * indexability.
 *
 * A cut on `popularity` alone therefore cannot satisfy that constraint. The cut
 * is on age instead: everything that existed when the baseline was measured is
 * grandfathered, and only entries generated *after* it have to earn their way
 * in. That holds the live set at 361 of 361 while closing the surface for every
 * entry the next campaign generates.
 */
export const GUIDE_INDEX_GRANDFATHER_BEFORE = new Date("2026-12-24T00:00:00.000Z");

/**
 * Views an entry needs before it is nominated, when it is not grandfathered.
 *
 * One is a real signal here, not a formality. `popularity` increments in
 * exactly one place (`guide-service.ts`, the similarity branch of
 * `findExistingEntry`), and the slug route never takes that branch: it calls
 * `searchGuide(slug, true)`, which is an exact match. So fetching an entry's
 * URL — the whole of the crawler and abuser path — cannot raise `popularity`
 * above 0. Reaching 1 means a human used the search box and the Guide matched
 * this entry.
 */
export const GUIDE_INDEX_MIN_POPULARITY = 1;

/** The per-entry fields indexability is decided from. */
export interface GuideIndexabilitySignals {
	searchTerm: string;
	popularity?: number | null;
	/**
	 * Curated: a human filed this entry under a category.
	 *
	 * Untested against real data, and say so rather than imply otherwise:
	 * `category_id` is NULL on all 392 prod rows as of 2026-12-24, so this
	 * branch carries nothing today. It is kept because it is the signal the
	 * ruling named for deliberate nomination, and because the alternative is
	 * adding a column the ruling asked us not to add.
	 */
	categoryId?: number | null;
	createdAt?: Date | null;
}

/**
 * May this entry be nominated for indexing (sitemap membership + `index`)?
 *
 * `null` is "no entry" — a slug whose page is about to generate one, or a term
 * that has none. Not indexable: that is the first-visit case the ticket is
 * about. It is NOT the database being unreachable; callers must keep those
 * apart, because answering an outage with `noindex` de-indexes the whole Guide.
 */
export const isIndexableGuideEntry = (
	entry: GuideIndexabilitySignals | null | undefined,
): boolean => {
	if (!entry) return false;

	// Spam and probe terms stay out however old or popular they are, and so do
	// terms that collide with a static route's first segment: Next serves the
	// static route there, several of which are deliberately noindex, so listing
	// them is the same Ahrefs error by a different cause (LAC-4156).
	if (isBlockedSearchTerm(entry.searchTerm)) return false;
	if (isShadowRouteSegment(entry.searchTerm)) return false;

	if (entry.categoryId != null) return true;
	if ((entry.popularity ?? 0) >= GUIDE_INDEX_MIN_POPULARITY) return true;
	return createdBeforeCut(entry.createdAt);
};

/**
 * `createdAt` is typed `Date`, and on one path it is not one at runtime:
 * `unstable_cache` stores rows as JSON, so a cache hit hands back ISO strings
 * (see `reviveDates` in `guide-service.ts`, which exists for exactly this).
 * `"2026-12-20…" < someDate` is a numeric comparison against NaN, so it is
 * false — which would drop every grandfathered entry out of the index the first
 * time a revive is missed. Parse instead of trusting the type.
 */
function createdBeforeCut(createdAt: Date | string | null | undefined): boolean {
	if (createdAt == null) return false;
	const time = createdAt instanceof Date ? createdAt.getTime() : Date.parse(createdAt);
	if (Number.isNaN(time)) return false;
	return time < GUIDE_INDEX_GRANDFATHER_BEFORE.getTime();
}
