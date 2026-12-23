import { describe, expect, it } from "vitest";
import { isBlockedSearchTerm } from "@/lib/guide-blocklist";

describe("isBlockedSearchTerm", () => {
	// Regression for LAC-4156: these DB entries existed from pre-blocklist
	// crawls and were still being emitted into the sitemap and /browse, where
	// their slug pages render notFound() with robots:noindex. Ahrefs flagged
	// 311 "noindex page in sitemap" URLs.
	it("blocks vulnerability-probe terms that were leaking into the sitemap", () => {
		for (const term of [
			"mainjs",
			"dumpsql",
			"databasesql",
			"alfa_data",
			"alfacgiapi",
			"archivezip",
			"hitchhikersgalaxyzip",
			"page-0986caa41f98c539js",
			"layout-73584a861a2f7533js",
			"nextjs",
			
		]) {
			expect(isBlockedSearchTerm(term), term).toBe(true);
		}
	});

	// Regression for the PR #19 review: extracting this module out of
	// guide-search.ts carried only the first 15 exact terms and left the whole
	// ex-Shipkit template block behind. #18 deleted those pages, so each of these
	// paths fell through to [slug] and spent an OpenAI call plus a guide_entries
	// row on every crawler hit of a stale URL. The sitemap filter then hid the
	// result, so nothing would have surfaced it but the bill.
	it("blocks top-level paths left over from the Shipkit template", () => {
		for (const term of [
			"dashboard",
			"pricing",
			"features",
			"faq",
			"docs",
			"blog",
			"changelog",
			"waitlist",
			"settings",
			"install",
			"checkout",
			"connect",
			"dev",
			"cms",
			"cms-api",
			"bones",
			"download",
			"downloads",
			"deployments",
			"projects",
			"teams",
			"tools",
			"api-keys",
			"examples",
			"landing-01",
			"pricing-01",
			"blog-authors",
			"browser",
			"network",
			"trpc",
			"upload",
			"launch",
			"builder-io",
			"google-docs",
			"polar",
			"pages",
			"rssxml",
			"llmstxt",
			"llms-fulltxt",
		]) {
			expect(isBlockedSearchTerm(term), term).toBe(true);
		}
	});

	it("allows legitimate guide entries", () => {
		for (const term of [
			"babel fish",
			"zaphod beeblebrox",
			"42",
			"grok",
			"keyboard",
			"magrathea",
			"dont panic",
			"french fries",
			"travis touchdown",
			"elephant",
		]) {
			expect(isBlockedSearchTerm(term), term).toBe(false);
		}
	});
});

// LAC-10618: the 23 account-sales slugs live in the sitemap on 2026-12-22.
const ACC6TOP_SLUGS = [
	"telegram acc6top", "klarna account marketplace purchase acc6top",
	"kauf eines okcupid -kontos acc6top", "binance assinatura da conta acc6top",
	"american express acheter le compte acc6top", "beli digital vinted akun acc6top",
	"depay compra de conta acc6top", "acc6top apple id", "acc6top ig suscripcin de cuenta",
	"acc6top okx", "acc6top skype", "acc6top gemini", "acc6top deepseek",
	"googlevoice acc6top", "letstalk acc6top", "lovoo acc6top", "sweetring acc6top",
	"sugarbook acc6top", "acc6top sugarbook", "acc6top obinei un shaadi cont",
	"acc6top obtener una cmb cuenta", "beli langganan whatsapp akun acc6top",
	"acc6top comprar uma conta digital instagram",
];

describe("account-sales spam (LAC-10618)", () => {
	it("blocks all 23 campaign slugs, spaced or hyphenated", () => {
		for (const slug of ACC6TOP_SLUGS) {
			expect(isBlockedSearchTerm(slug), slug).toBe(true);
			expect(isBlockedSearchTerm(slug.replace(/ /g, "-")), slug).toBe(true);
		}
	});

	it("blocks the campaign token on its own", () => {
		expect(isBlockedSearchTerm("acc6top")).toBe(true);
	});

	// Discriminates the shape rule from the token rule: none of these carry acc6top.
	it("blocks buy/sell-an-account phrasings without the token", () => {
		for (const term of [
			"buy instagram account",
			"comprar cuenta de netflix",
			"acheter un compte binance",
			"kauf okcupid konto",
			"beli akun whatsapp",
			"binance assinatura da conta",
			"jual akun",
		]) {
			expect(isBlockedSearchTerm(term), term).toBe(true);
		}
	});

	it("still allows legitimate brand and account entries", () => {
		for (const term of [
			"telegram", "binance", "apple-id", "instagram", "gemini", "okx", "skype",
			"klarna", "whatsapp", "buy", "account", "bank account", "google account",
			"create an account", "accounting", "compte rendu", "cuenta", "kontakt",
			// "marketplace" is not a commerce word: a venue name is not a purchase
			// intent, and the campaign it would have caught carries the token anyway.
			"facebook marketplace account", "marketplace account",
		]) {
			expect(isBlockedSearchTerm(term), term).toBe(false);
		}
	});
});
