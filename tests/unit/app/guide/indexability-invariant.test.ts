/**
 * LAC-10619: sitemap membership and the `index` directive must never disagree.
 *
 * This is the invariant the ticket exists for, not a detail of it. The Guide
 * generates an entry for any unknown slug and persists it, and the sitemap
 * selected every row, so generation nominated its own output to Google. Fixing
 * that means two surfaces -- `/sitemap.xml` and the slug route's robots tag --
 * answering one question, and the failure mode of fixing it in two places is
 * "Noindex page in sitemap", the Ahrefs error that opened LAC-4156 on 311 URLs.
 *
 * So this test does not re-assert the rule. It asserts the two surfaces agree,
 * whatever the rule is: break them apart and this fails no matter which side was
 * edited.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
	select: vi.fn(),
	getIndexabilitySignals: vi.fn(),
	findExistingEntry: vi.fn(),
	searchGuide: vi.fn(),
	getSimilarSearches: vi.fn(),
}));

vi.mock("@/server/db", () => ({ db: { select: mocks.select } }));

vi.mock("@/server/services/guide-service", () => ({
	guideService: {
		getIndexabilitySignals: mocks.getIndexabilitySignals,
		findExistingEntry: mocks.findExistingEntry,
		getSimilarSearches: mocks.getSimilarSearches,
	},
}));

vi.mock("@/server/actions/guide-search", () => ({ searchGuide: mocks.searchGuide }));

import { generateMetadata } from "@/app/(app)/(guide)/[slug]/page";
import sitemap from "@/app/sitemap";
import { GUIDE_INDEX_GRANDFATHER_BEFORE } from "@/lib/guide-indexability";
import { isShadowRouteSegment } from "@/lib/guide-routes";
import { siteConfig } from "@/config/site";

const OLD = new Date(GUIDE_INDEX_GRANDFATHER_BEFORE.getTime() - 30 * 86_400_000);
const NEW = new Date(GUIDE_INDEX_GRANDFATHER_BEFORE.getTime() + 86_400_000);

interface Row {
	searchTerm: string;
	updatedAt: Date;
	createdAt: Date;
	popularity: number;
	categoryId: number | null;
}

const row = (searchTerm: string, over: Partial<Row> = {}): Row => ({
	searchTerm,
	updatedAt: OLD,
	createdAt: OLD,
	popularity: 0,
	categoryId: null,
	...over,
});

/**
 * One row per class the predicate distinguishes. Every one of these is a page
 * the site still *serves*: the ticket changes indexability only.
 */
const rows: Row[] = [
	// Already in the sitemap and already indexed. The binding constraint of the
	// ruling is that this one cannot lose indexability, however quiet it is.
	row("tribble"),
	// Generated on visit after the cut, by a crawler or an abuser, and not yet
	// wanted by anybody. This is the case the whole ticket is about.
	row("acme-widgets-promo", { createdAt: NEW }),
	// Same, but somebody has since found it through the search box.
	row("skibidi-toilet", { createdAt: NEW, popularity: 4 }),
	// Same, but a human filed it under a category.
	row("vogon-poetry", { createdAt: NEW, categoryId: 2 }),
	// Account-sales spam left in the table by the LAC-10618 campaign. Age and
	// popularity must not readmit it.
	row("telegram-acc6top", { popularity: 99 }),
	// Collides with a static route's first segment: Next serves `/about`, not
	// the entry, so advertising the entry is a noindex URL in the sitemap.
	row("about", { popularity: 99 }),
];

const metadataFor = async (slug: string) => {
	const entry = rows.find((r) => r.searchTerm === slug) ?? null;
	mocks.getIndexabilitySignals.mockResolvedValue({ status: "ok", data: entry });
	return generateMetadata({ params: Promise.resolve({ slug }) });
};

/** `robots` is left off an indexable page so it inherits the layout's tag. */
const isIndexed = (robots: unknown): boolean =>
	!(robots && typeof robots === "object" && (robots as { index?: boolean }).index === false);

/**
 * URLs the *entries* put in the sitemap.
 *
 * Not the same as "URLs in the sitemap": the static pages are listed
 * unconditionally, and some of them share a name with an entry row. `/about` is
 * both a real static page and a row in `guide_entry`, so asking whether the
 * sitemap contains `/about` answers the wrong question. Run the sitemap once
 * with no rows to learn the static set, then subtract it.
 */
const entryUrls = async (): Promise<Set<string>> => {
	mocks.select.mockReturnValue({ from: () => Promise.resolve([]) });
	const statics = new Set((await sitemap()).map((page) => page.url));
	mocks.select.mockReturnValue({ from: () => Promise.resolve(rows) });
	return new Set((await sitemap()).map((page) => page.url).filter((url) => !statics.has(url)));
};

describe("sitemap membership and the robots directive", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mocks.select.mockReturnValue({ from: () => Promise.resolve(rows) });
	});

	it("agree for every entry, whichever way the predicate falls", async () => {
		const urls = await entryUrls();

		const disagreements: string[] = [];
		for (const { searchTerm } of rows) {
			// Next serves the static route for these, so the [slug] route -- and
			// therefore its robots tag -- is unreachable. There is nothing to
			// agree with; what matters is that the entry contributes no URL,
			// asserted on its own below.
			if (isShadowRouteSegment(searchTerm)) continue;

			const inSitemap = urls.has(`${siteConfig.url}/${searchTerm}`);
			const indexed = isIndexed((await metadataFor(searchTerm)).robots);
			if (inSitemap !== indexed) {
				disagreements.push(`${searchTerm}: sitemap=${inSitemap} index=${indexed}`);
			}
		}

		expect(disagreements).toEqual([]);
	});

	it("advertises no entry whose slug a static route already answers", async () => {
		const urls = await entryUrls();
		expect(urls.has(`${siteConfig.url}/about`)).toBe(false);
	});

	it("keeps the entries that were already indexed in the sitemap", async () => {
		const urls = await entryUrls();
		expect(urls.has(`${siteConfig.url}/tribble`)).toBe(true);
		expect(isIndexed((await metadataFor("tribble")).robots)).toBe(true);
	});

	it("serves a fresh entry without nominating it", async () => {
		const urls = await entryUrls();
		expect(urls.has(`${siteConfig.url}/acme-widgets-promo`)).toBe(false);

		const metadata = await metadataFor("acme-widgets-promo");
		// noindex, but follow -- internal links out of a fresh entry still carry.
		expect(metadata.robots).toEqual({ index: false, follow: true });
		// And the canonical stays self-referencing: pointing it at a different
		// entry was refused on LAC-10602.
		expect(metadata.alternates?.canonical).toBe(`${siteConfig.url}/acme-widgets-promo`);
	});

	it("does not nominate a slug that has no entry yet", async () => {
		mocks.getIndexabilitySignals.mockResolvedValue({ status: "ok", data: null });
		const metadata = await generateMetadata({
			params: Promise.resolve({ slug: "never-heard-of-it" }),
		});
		expect(metadata.robots).toEqual({ index: false, follow: true });
	});

	/*
	 * The one case that must fail *open*. A database that cannot be reached is
	 * no evidence that an entry is unworthy, and answering an outage with
	 * `noindex` de-indexes every entry the Guide still holds -- LAC-4156 by a
	 * new route. The page body answers the same outage with a retryable 5xx.
	 */
	it("leaves the directive alone when the lookup cannot run", async () => {
		mocks.getIndexabilitySignals.mockResolvedValue({ status: "unavailable" });
		const metadata = await generateMetadata({ params: Promise.resolve({ slug: "tribble" }) });
		expect(isIndexed(metadata.robots)).toBe(true);
	});

	it("decides robots from the short-lease signals, not the day-old entry read", async () => {
		// The entry read is held for a day (`ENTRY_TTL_S`) and nothing calls
		// `revalidateTag("guide-entries")`, so deciding the robots tag from it let
		// the sitemap nominate an entry that had earned it while its own page kept
		// answering `noindex` for up to 24h -- listed and noindex at once, which is
		// precisely what this ticket exists to make impossible. Pinning the source
		// here is what stops that being reintroduced.
		mocks.getIndexabilitySignals.mockResolvedValue({
			status: "ok",
			data: { searchTerm: "skibidi-toilet", popularity: 1, categoryId: null, createdAt: NEW },
		});
		// A stale day-old copy of the same entry, still at popularity 0.
		mocks.findExistingEntry.mockResolvedValue({
			status: "ok",
			data: { searchTerm: "skibidi-toilet", popularity: 0, categoryId: null, createdAt: NEW },
		});

		const metadata = await generateMetadata({
			params: Promise.resolve({ slug: "skibidi-toilet" }),
		});

		expect(isIndexed(metadata.robots)).toBe(true);
		expect(mocks.findExistingEntry).not.toHaveBeenCalled();
	});

	it("spends no lookup on a probe shape", async () => {
		const metadata = await generateMetadata({ params: Promise.resolve({ slug: "settings.py" }) });
		expect(metadata.robots).toEqual({ index: false, follow: true });
		expect(mocks.getIndexabilitySignals).not.toHaveBeenCalled();
	});
});
