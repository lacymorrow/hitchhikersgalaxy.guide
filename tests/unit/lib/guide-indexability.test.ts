/**
 * LAC-10619: serving an entry and nominating it for indexing are two different
 * decisions.
 *
 * The Guide generates an entry for any unknown slug and persists it, and the
 * sitemap selected every row, so a page a crawler or an abuser caused to exist
 * was nominated to Google in our own sitemap. These assertions pin the two
 * halves of the fix: a fresh entry is not nominated, and nothing that was
 * already indexable loses indexability.
 */

import { describe, expect, it } from "vitest";
import {
	GUIDE_INDEX_GRANDFATHER_BEFORE,
	GUIDE_INDEX_MIN_POPULARITY,
	isIndexableGuideEntry,
} from "@/lib/guide-indexability";

const before = new Date(GUIDE_INDEX_GRANDFATHER_BEFORE.getTime() - 86_400_000);
const after = new Date(GUIDE_INDEX_GRANDFATHER_BEFORE.getTime() + 86_400_000);

describe("isIndexableGuideEntry", () => {
	it("does not nominate a freshly generated entry", () => {
		expect(
			isIndexableGuideEntry({
				searchTerm: "zarniwoop-marketing-division",
				popularity: 0,
				categoryId: null,
				createdAt: after,
			}),
		).toBe(false);
	});

	it("does not nominate an entry that does not exist yet", () => {
		// The first visit to an unknown slug: the page generates and serves 200,
		// but `generateMetadata` has nothing to nominate.
		expect(isIndexableGuideEntry(null)).toBe(false);
		expect(isIndexableGuideEntry(undefined)).toBe(false);
	});

	it("nominates a new entry once it has earned interest", () => {
		expect(
			isIndexableGuideEntry({
				searchTerm: "zarniwoop-marketing-division",
				popularity: GUIDE_INDEX_MIN_POPULARITY,
				categoryId: null,
				createdAt: after,
			}),
		).toBe(true);
	});

	it("nominates a new entry that was curated", () => {
		expect(
			isIndexableGuideEntry({
				searchTerm: "zarniwoop-marketing-division",
				popularity: 0,
				categoryId: 3,
				createdAt: after,
			}),
		).toBe(true);
	});

	/*
	 * The binding constraint of the ruling. On prod 328 of 392 rows sit at
	 * `popularity` 0 and none are curated, so an earned-or-curated rule applied
	 * retroactively is LAC-4156 again: 311 pages turned noindex, health 91 to 40.
	 */
	it("keeps indexability for an entry that predates the cut, however quiet", () => {
		expect(
			isIndexableGuideEntry({
				searchTerm: "tribble",
				popularity: 0,
				categoryId: null,
				createdAt: before,
			}),
		).toBe(true);
	});

	it("keeps blocked and shadow-route terms out however old or popular", () => {
		// Spam and probe terms exist in the table from pre-blocklist crawls.
		// Grandfathering must not readmit them (LAC-10618, LAC-9487).
		expect(
			isIndexableGuideEntry({
				searchTerm: "telegram-acc6top",
				popularity: 999,
				categoryId: 3,
				createdAt: before,
			}),
		).toBe(false);
		// `about` is served by the static route, which the sitemap lists itself.
		expect(
			isIndexableGuideEntry({
				searchTerm: "about",
				popularity: 999,
				categoryId: 3,
				createdAt: before,
			}),
		).toBe(false);
	});

	it("treats a missing popularity as zero rather than as earned", () => {
		expect(
			isIndexableGuideEntry({ searchTerm: "fresh-thing", popularity: null, createdAt: after }),
		).toBe(false);
		expect(isIndexableGuideEntry({ searchTerm: "fresh-thing", createdAt: after })).toBe(false);
	});

	it("grandfathers an entry whose createdAt came back from the cache as a string", () => {
		// `unstable_cache` stores rows as JSON, so the slug route's cached lookup
		// can hand back an ISO string where the type says `Date`. Comparing a
		// string to a Date is a comparison against NaN, so the naive version of
		// this check silently de-indexed every grandfathered entry.
		expect(
			isIndexableGuideEntry({
				searchTerm: "tribble",
				popularity: 0,
				createdAt: before.toISOString() as unknown as Date,
			}),
		).toBe(true);
		expect(
			isIndexableGuideEntry({
				searchTerm: "fresh-thing",
				popularity: 0,
				createdAt: after.toISOString() as unknown as Date,
			}),
		).toBe(false);
	});

	it("does not grandfather an entry with no createdAt", () => {
		// Absent rather than old: the column is NOT NULL, so this only happens
		// when a caller forgets to select it, and failing closed there surfaces
		// the mistake instead of silently nominating everything.
		expect(isIndexableGuideEntry({ searchTerm: "fresh-thing", popularity: 0 })).toBe(false);
	});
});
