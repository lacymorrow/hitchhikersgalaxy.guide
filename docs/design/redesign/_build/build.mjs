// Generates directions/*.html, png/<dir>/*.png and index.html.
// Run: node docs/design/redesign/_build/build.mjs   (needs playwright resolvable)
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { ledger, handheld } from "./d1-d2.mjs";
import { marginalia, blocks } from "./d3-d4.mjs";
import { chart, manual } from "./d5-d6.mjs";
import { entry, longTitle } from "./content.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "..");
const dirs = [ledger, handheld, marginalia, blocks, chart, manual];

const FRAMES = [
  ["home-desktop", "Home", "home", false, 1280, 800],
  ["entry-desktop", "Guide entry", "entry", false, 1280, 800],
  ["browse-desktop", "Search and browse", "browse", false, 1280, 800],
  ["home-mobile", "Home, mobile", "home", true, 390, 800],
  ["entry-mobile", "Entry, mobile", "entry", true, 390, 800],
  ["browse-mobile", "Search and browse, mobile", "browse", true, 390, 800],
  ["state-empty", "State: no match", "empty", false, 960, 560],
  ["state-loading", "State: writing an entry", "loading", false, 960, 560],
  ["state-error", "State: records unreachable", "error", false, 960, 560],
  ["state-long-title", "State: long title", "long", false, 960, 560],
  ["state-error-mobile", "State: records unreachable, mobile", "error", true, 390, 640],
];

const extra = (d, kind, m) => {
  if (d === chart && ["home", "entry", "long", "browse"].includes(kind) && !m) {
    if (kind === "entry") return chart.tb("Canada", "31 min ago", String(entry.views));
    if (kind === "long") return chart.tb(longTitle.slice(0, 28) + "…", "3 days ago", "41");
    return "";
  }
  if (d === chart && kind === "entry") return chart.tb("Canada", "31 min ago", String(entry.views));
  if (d === marginalia && ["entry", "long"].includes(kind)) return marginalia.rail(["Canada", "See also", "Share"], 0);
  if (d === marginalia && kind === "home") return marginalia.rail(["The Guide", "Recently added", "Most read", "Recent searches"], 1);
  if (d === marginalia && kind === "browse") return marginalia.rail(["A", "C", "F", "K", "P", "S", "T", "W"], 3);
  if (d === handheld) return kind === "entry" ? "◀ Back · Page 1/3 · ▶" : undefined;
  return undefined;
};

const frameHtml = (d, [id, label, kind, m, w, h]) => {
  const inner = d.pages[kind](m);
  const html = d.chrome(inner, m, extra(d, kind, m));
  return `<figure><figcaption>${label} <span>${w}×${h}</span></figcaption><div class="frame" id="${id}" style="width:${w}px;height:${h}px">${html}</div></figure>`;
};

const pageShell = (title, css, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>
*{box-sizing:border-box}html,body{margin:0}
.sheet{background:#e9e9e9;padding:32px;font:14px/1.4 Helvetica,Arial,sans-serif;color:#111}
.sheet h1{margin:0 0 4px;font-size:28px}.sheet .meta{max-width:900px;margin:0 0 24px}
.sheet figure{margin:0 0 32px}.sheet figcaption{font-weight:600;margin-bottom:8px}.sheet figcaption span{font-weight:400;color:#666;margin-left:8px}
table{border-collapse:collapse;max-width:900px;margin:0 0 28px;background:#fff}th,td{border:1px solid #ccc;padding:6px 10px;text-align:left;vertical-align:top}th{width:90px}
.flow{display:flex;flex-wrap:wrap;gap:32px;align-items:flex-start}
.frame{position:relative;overflow:hidden;background:#fff;flex:none}.frame>*{height:100%}
${css}</style></head><body><div class="sheet">${body}</div></body></html>`;

mkdirSync(join(out, "directions"), { recursive: true });

for (const d of dirs) {
  const specRows = Object.entries(d.spec).map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join("");
  const body = `<h1>${d.id.slice(0, 2)} ${d.name}</h1><p class="meta"><b>Idea:</b> ${d.idea}<br><b>Removed:</b> ${d.removed}</p><table>${specRows}</table><div class="flow">${FRAMES.map((f) => frameHtml(d, f)).join("")}</div>`;
  writeFileSync(join(out, "directions", `${d.id}.html`), pageShell(`${d.name} · redesign direction`, d.css, body));
}

// Screenshots
const require = createRequire("/Users/lacy/repo/hitchhikersgalaxy.guide/package.json");
const { chromium } = require("playwright");
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
for (const d of dirs) {
  mkdirSync(join(out, "png", d.id), { recursive: true });
  await page.goto("file://" + join(out, "directions", `${d.id}.html`));
  for (const [id] of FRAMES) {
    await page.locator("#" + id).screenshot({ path: join(out, "png", d.id, `${id}.png`) });
  }
}
await browser.close();

// Compare page
const thumbs = ["home-desktop", "entry-desktop", "browse-desktop"];
const mthumbs = ["home-mobile", "entry-mobile", "state-error-mobile"];
const row = (d) => `<section><div class="h"><h2>${d.id.slice(0, 2)} · ${d.name}</h2><p><b>Idea.</b> ${d.idea}</p><p><b>Removed.</b> ${d.removed}</p><p><a href="directions/${d.id}.html">All 11 states, live HTML</a></p></div>
<div class="t">${thumbs.map((t) => `<a href="png/${d.id}/${t}.png"><img loading="lazy" src="png/${d.id}/${t}.png" alt="${d.name} ${t}"></a>`).join("")}</div>
<div class="t m">${mthumbs.map((t) => `<a href="png/${d.id}/${t}.png"><img loading="lazy" src="png/${d.id}/${t}.png" alt="${d.name} ${t}"></a>`).join("")}</div></section>`;
const idx = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>hitchhikersgalaxy.guide redesign: six directions</title><style>
*{box-sizing:border-box}body{margin:0;font:15px/1.45 Helvetica,Arial,sans-serif;color:#111;background:#fff;padding:32px}
h1{font-size:30px;margin:0 0 6px}.lede{max-width:760px;margin:0 0 36px;color:#444}
section{display:grid;grid-template-columns:280px 1fr 400px;gap:24px;border-top:2px solid #111;padding:20px 0 28px;align-items:start}
section h2{margin:0 0 8px;font-size:22px}section p{margin:0 0 8px}
.t{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.t.m{display:flex;gap:10px}
.t img{width:100%;display:block;border:1px solid #ccc}.t.m a{flex:1;min-width:0}.t.m img{height:auto;width:100%}
@media(max-width:1200px){section{grid-template-columns:1fr}}</style></head><body>
<h1>Six directions for hitchhikersgalaxy.guide</h1><p class="lede">Pick one, or mix. Every direction uses real Guide content and shows home, entry, search/browse, mobile, and the empty, loading, error and long-title states. Click any image for full size. Mobile column: home, entry, error.</p>${dirs.map(row).join("")}</body></html>`;
writeFileSync(join(out, "index.html"), idx);
console.log("built", dirs.length, "directions");
