/**
 * Vulnerability probe and spam blocklist for guide search terms.
 *
 * The guide generates entries from arbitrary URLs, so bots pound us with
 * paths like `/wp-admin.php`, `/dumpsql`, `/mainjs`. Any term matched here
 * fails `searchGuide` with an error, which makes the slug page call
 * `notFound()` — and Next.js injects `robots: noindex`. Keeping those URLs
 * out of the sitemap and the A-Z index stops Ahrefs from reporting them as
 * "noindex page in sitemap" / "orphan page".
 *
 * Extracted from guide-search.ts so the sitemap and /browse can import it
 * without pulling in the "use server" action module.
 */

const BLOCKED_PATTERNS = [
	// File extensions (with and without dot for normalized slugs)
	/\.php/i,
	/php\d*$/i,
	/\.asp/i,
	/aspx$/i,
	/\.jsp/i,
	/jsp$/i,
	/\.cgi/i,
	/cgi$/i,
	/\.env/i,
	// Not /^env/ or /env$/: those blocked "environment", "envelope", "heaven".
	/^env(local|prod|production|dev|development|example|sample|staging|test|bak|backup|old|save|txt)?$/i,
	/dotenv$/i,
	/\.git/i,
	/\.sql/i,
	/sql$/i,
	/\.bak/i,
	/bak$/i,
	/backup/i,
	/\.config/i,
	/config$/i,
	/\.ini/i,
	/(php|my|config|settings|web|desktop|boot|win|system|user)ini$/i,
	/\.log/i,
	/(error|access|debug|install|php|server|app|laravel|wp|sql|npm|yarn)_?log$/i,
	/\.xml/i,
	/xml$/i,
	/\.yml/i,
	/yml$/i,
	/\.yaml/i,
	/yaml$/i,
	/\.json/i,
	/json$/i,
	/\.zip/i,
	/zip$/i,
	/\.tar/i,
	/\.gz$/i,
	/\.js$/i,
	/js$/i,
	/^wp-?/i,
	/wordpress/i,
	/wpadmin/i,
	/wpcontent/i,
	/wpincludes/i,
	/wplogin/i,
	/xmlrpc/i,
	/phpmyadmin/i,
	/adminer/i,
	/^saml/i,
	/^sso$/i,
	/^idp$/i,
	/passwordvault/i,
	/oauth/i,
	/openid/i,
	/^aws(config|credentials?|keys?|s3)?$/i,
	/^azure/i,
	/^boto$/i,
	/^s3cfg$/i,
	/docker/i,
	/kubernetes/i,
	/^k8s/i,
	/composer(json|lock|phar)/i,
	/gitlab/i,
	/travis\.?ya?ml/i,
	/jenkins/i,
	/credential/i,
	/^(client_?)?secrets?(json|ya?ml|txt|key|env)?$/i,
	/apikey/i,
	/api[_-]?key/i,
	/token/i,
	/password/i,
	/^gitconfig$/i,
	/^webconfig$/i,
	/sitemap/i,
	/^rss/i,
	/rss$/i,
	/^atom(xml)?$/i,
	/atomxml$/i,
	/^feeds?(xml|rss|atom|json)?$/i,
	/(rss|atom)feed$/i,
	/^ssrf$/i,
	/^curl$/i,
	/^fetch$/i,
	/^proxy$/i,
	/^redirect$/i,
	/^exec$/i,
	/^load$/i,
	/^request$/i,
	/etc\/?passwd/i,
	/etcpasswd/i,
	/etc\/?shadow/i,
	/etcshadow/i,
	/\.\.\/\.\.\//i,
	/\/root\//i,
	/\/admin\//i,
	/thumbsdb/i,
	/dsstore/i,
	/license\.?txt/i,
	/select\s+.*\s+from/i,
	/union\s+select/i,
	/insert\s+into/i,
	/drop\s+table/i,
	/--\s*$/,
	/;\s*--/,
	/<script/i,
	/javascript:/i,
	/onerror\s*=/i,
	/onload\s*=/i,
	/\/bin\/bash/i,
	/\/bin\/sh/i,
	/cmd\.exe/i,
	/cmdexe/i,
	/powershell/i,
	/webshell/i,
	/c99/i,
	/r57/i,
	/^alfa(_|cgi|data|team|shell|rex)/i,
	/^debug/i,
	/debug$/i,
	/_debug/i,
	/^clients-?registrations?$/i,
	/^register$/i,
	/^admin$/i,
	/^login$/i,
	/^logout$/i,
];

const BLOCKED_EXACT_TERMS = new Set([
	"js",
	"css",
	"api",
	"app",
	"get",
	"new",
	"old",
	"www",
	"tos",
	"co",
	"bc",
	"sa",
	"template",
	"nodesync",
	"secure",
	// Top-level paths that used to be real Shipkit template pages. They now fall
	// through to the [slug] route, which would otherwise spend an OpenAI call and
	// store a new Guide entry for every crawler hit on an old URL. Blocking them
	// keeps them a plain 404, as they were never Guide entries.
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
]);

const ALLOWED_SHORT_TERMS = new Set(["ai", "uk", "us", "tv", "pc", "42"]);

// Used to block every 8-letter word outside a short allowlist, which also
// blocked real topics ("elephant", "sandwich"). Now: only vowel-less ones.
const isRandomGibberish = (term: string): boolean =>
	/^[a-z]{8}$/.test(term) && !/[aeiouy]/.test(term);

// Account-sales spam (LAC-10618): a farm of "<brand> acc6top"-style pages was
// using generate-on-visit as free hosting and the sitemap as its submission
// pipeline. Brands such as telegram, binance, instagram are real entries, so
// nothing here keys on a brand. It keys on the campaign token, or on the
// *purchase-of-an-account* shape: a buy/sell/subscribe word AND an account
// word in the same term, in any of the campaign's languages.
const ACCOUNT_SALES_TOKEN = /^acc\d*top$/;
const ACCOUNT_WORDS = new Set([
	"account", "accounts", "akun", "cuenta", "cuentas", "conta", "contas",
	"compte", "comptes", "konto", "kontos", "cont",
]);
const COMMERCE_WORDS = new Set([
	"buy", "buying", "purchase", "sell", "selling", "comprar", "compra", "comprare",
	"acheter", "achat", "kauf", "kaufen", "beli", "jual", "obtener", "obinei",
	"obtineti", "suscripcion", "suscripcin", "assinatura", "abonnement", "langganan",
	"marketplace",
]);

const isAccountSalesTerm = (term: string): boolean => {
	const tokens = term
		.toLowerCase()
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.split(/[^a-z0-9]+/)
		.filter(Boolean);
	if (tokens.some((token) => ACCOUNT_SALES_TOKEN.test(token))) return true;
	return tokens.some((t) => COMMERCE_WORDS.has(t)) && tokens.some((t) => ACCOUNT_WORDS.has(t));
};

export const isBlockedSearchTerm = (term: string): boolean => {
	const lowerTerm = term.toLowerCase();

	if (term.length === 1) {
		return true;
	}

	if (term.length <= 2) {
		if (!ALLOWED_SHORT_TERMS.has(lowerTerm)) {
			return true;
		}
	}

	if (BLOCKED_EXACT_TERMS.has(lowerTerm)) {
		return true;
	}

	if (isRandomGibberish(lowerTerm)) {
		return true;
	}

	if (isAccountSalesTerm(term)) {
		return true;
	}

	return BLOCKED_PATTERNS.some((pattern) => pattern.test(term));
};
