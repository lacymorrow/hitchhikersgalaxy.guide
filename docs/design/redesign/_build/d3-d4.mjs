import { site, recent, popular, entry, longTitle, missing } from "./content.mjs";
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/* ───────────── 03 MARGINALIA ───────────── */
export const marginalia = {
  id: "03-marginalia",
  name: "Marginalia",
  idea: "Built for reading. A wide quiet column, a contents rail on the left, and the “see also” links as notes in the right margin next to the sentence they belong to.",
  removed: "The hero, the button row, the card grid, the share button row (one link remains), all decoration. The home page is a short document, not a landing page.",
  spec: {
    Palette: "page #FFFFFF, text #1D1D1F, secondary #6E6E73, link #0B57D0 (only color), hairline #E3E3E6",
    Type: "-apple-system / Inter / system sans. Title 40px/1.15 weight 650. Body 19px/1.65, measure 62ch. Notes 14px/1.5 secondary. Section labels 12px uppercase tracking .08em.",
    Layout: "Three tracks at desktop: 200px rail, 620px text, 240px notes, 48px gaps. Rail is sticky and lists headings. At mobile, notes collapse into numbered footnotes under the paragraph, rail becomes a single “Contents” line.",
    Motion: "Hovering a note underlines the sentence it points at (120ms). Nothing else.",
  },
  css: `
  .M3{background:#fff;color:#1d1d1f;font:19px/1.65 -apple-system,"Helvetica Neue",Arial,sans-serif;height:100%;display:flex;flex-direction:column}
  .M3 a,.M3 .lk{color:#0b57d0;text-decoration:none;border-bottom:1px solid #0b57d033}
  .M3 .top{display:flex;gap:32px;align-items:center;padding:16px 48px;border-bottom:1px solid #e3e3e6;font-size:15px}
  .M3 .top b{font-weight:650;margin-right:auto;color:#1d1d1f}
  .M3 .top .s{color:#6e6e73;border:1px solid #e3e3e6;padding:6px 12px;width:220px;font-size:14px}
  .M3 .wrap{display:grid;grid-template-columns:200px 620px 240px;gap:48px;padding:48px;flex:1;overflow:hidden;justify-content:center}
  .M3 .rail{font-size:14px;line-height:1.5;color:#6e6e73}
  .M3 .rail div{margin-bottom:10px}.M3 .rail .on{color:#1d1d1f;font-weight:600}
  .M3 h1{font-size:40px;line-height:1.15;font-weight:650;margin:0 0 6px;letter-spacing:-.01em;overflow-wrap:anywhere}
  .M3 .by{font-size:14px;color:#6e6e73;margin-bottom:28px}
  .M3 p{margin:0 0 20px}
  .M3 .note{font-size:14px;line-height:1.5;color:#6e6e73;margin-top:8px}
  .M3 .note sup{color:#0b57d0}
  .M3 h3{font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:#6e6e73;margin:28px 0 8px;font-weight:600}
  .M3 .ix p{margin:0;padding:8px 0;border-top:1px solid #e3e3e6;font-size:17px;line-height:1.4;display:flex;justify-content:space-between;gap:16px}
  .M3 .ix p span{color:#6e6e73;font-size:14px;white-space:nowrap}
  .M3 .search{border-bottom:2px solid #1d1d1f;font-size:26px;padding:6px 0;margin:12px 0 4px;color:#9a9aa0}
  .M3 .letter{font-size:28px;font-weight:650;margin:22px 0 4px}
  .M3 .cta{display:inline-block;background:#0b57d0;color:#fff;padding:10px 18px;font-size:16px;font-weight:600}
  .M3 .sk{height:16px;background:#ececef;margin-bottom:12px}
  .M3.m .top{padding:14px 20px;gap:16px}.M3.m .top .s,.M3.m .top span{display:none}
  .M3.m .wrap{grid-template-columns:1fr;padding:24px 20px;gap:0}
  .M3.m .rail{display:none}.M3.m h1{font-size:32px}.M3.m{font-size:17px}
  `,
  chrome(inner, m, rail = "") {
    return `<div class="M3 ${m ? "m" : ""}"><div class="top"><b>${site.short}</b>${site.nav.slice(1).map((n) => `<span>${n}</span>`).join("")}<div class="s">${site.placeholder}</div></div><div class="wrap">${m ? "" : `<div class="rail">${rail}</div>`}${inner}</div></div>`;
  },
  rail: (items, on = 0) => items.map((x, i) => `<div class="${i === on ? "on" : ""}">${x}</div>`).join(""),
  pages: {
    home(m) {
      const body = `<div><h1>${site.name}</h1><div class="by">${site.tagline}</div><div class="search">${site.placeholder}</div><h3>Recently added</h3><div class="ix">${recent.slice(0, m ? 5 : 6).map((r) => `<p><a>${cap(r.t)}</a><span>${r.age}</span></p>`).join("")}</div></div>${m ? "" : `<div><h3 style="margin-top:0">Most read</h3><p class="note" style="margin:0"><a>${cap(popular[0].t)}</a>, ${popular[0].views} views.</p><h3>Recently searched</h3>${site.recentSearches.map((s) => `<p class="note" style="margin:0 0 6px"><a>${s}</a></p>`).join("")}</div>`}`;
      return body;
    },
    entry(m) {
      const [a, b, c] = entry.paras;
      return `<div><h1>${cap(entry.t)}</h1><div class="by">Written ${entry.age} · read ${entry.views} times</div><p>${a.x.replace("maple syrup", `<span class="lk">maple syrup</span><sup>1</sup>`)}</p>${m ? `<div class="note"><sup>1</sup> See also <a>website</a>.</div>` : ""}<p>${b.x.replace("apologise", `<span class="lk">apologise</span><sup>2</sup>`)}</p>${m ? `<div class="note"><sup>2</sup> See also <a>privacy</a>.</div>` : ""}<p>${c.x}</p><div class="note">Share: <a>Copy link</a></div></div>${m ? "" : `<div style="padding-top:112px"><div class="note"><sup>1</sup> See also <a>website</a>, the other thing people say lives in a box.</div><div class="note" style="margin-top:96px"><sup>2</sup> See also <a>privacy</a>, <a>terms</a>.</div></div>`}`;
    },
    browse(m) {
      const by = {};
      recent.forEach((r) => (by[r.t[0].toUpperCase()] ||= []).push(r));
      const letters = Object.keys(by).sort();
      return `<div style="grid-column:span ${m ? 1 : 2}"><h1>Index</h1><div class="by">8 entries. Search writes a new one if nothing matches.</div><div class="search">garg</div>${letters.map((l) => `<div class="letter">${l}</div><div class="ix">${by[l].map((r) => `<p><a>${cap(r.t)}</a><span>${r.age}</span></p>`).join("")}</div>`).join("")}</div>`;
    },
    empty() {
      return `<div style="grid-column:span 2"><h1>No entry for “${missing}”</h1><p style="max-width:520px;margin-top:20px">The Guide hasn’t got one yet. It can write it now, in about ten seconds. It will stay.</p><span class="cta">Write this entry</span></div>`;
    },
    loading() {
      return `<div style="grid-column:span 2"><h1>${cap(missing)}</h1><div class="by">Writing… about ten seconds.</div><div class="sk" style="width:100%"></div><div class="sk" style="width:94%"></div><div class="sk" style="width:60%"></div></div>`;
    },
    error() {
      return `<div style="grid-column:span 2"><h1>The Guide can’t reach its records</h1><p style="max-width:520px;margin-top:20px">That is on our side. Your search “${missing}” is kept and nothing was lost.</p><span class="cta">Try again</span></div>`;
    },
    long() {
      return `<div style="grid-column:span 2"><h1 style="font-size:40px;max-width:620px">${longTitle}</h1><div class="by">Written 3 days ago · read 41 times</div><p style="max-width:620px">${entry.paras[0].x}</p></div>`;
    },
  },
};

/* ───────────── 04 BLOCKS ───────────── */
const C = ["#FFD400", "#E63312", "#0A3FB5", "#111111", "#FFFFFF", "#FF8FA3", "#1F9D55", "#FFD400"];
const fg = (c) => (["#FFD400", "#FFFFFF", "#FF8FA3"].includes(c) ? "#111" : "#fff");
export const blocks = {
  id: "04-blocks",
  name: "Blocks",
  idea: "Poster, not page. Flat primary color fields and one very large word. Each entry gets its own color the first time it is written and keeps it forever.",
  removed: "Cards, borders, shadows, rounded corners, icons, the logo, the teal. Text sits straight on color, so there is no container to style.",
  spec: {
    Palette: "yellow #FFD400, red #E63312, blue #0A3FB5, green #1F9D55, pink #FF8FA3, ink #111111, white #FFFFFF. Text is ink on yellow/white/pink, white on the rest. Entry color = palette[hash(slug) % 7].",
    Type: "Arial Black / Helvetica Neue Heavy for display (home word 180px/.85, entry title 120px/.9, tile title 44px/1), Helvetica Neue regular 18px/1.55 for body. Tracking -0.04em on display.",
    Layout: "Edge to edge, no gutters between blocks (0px), 32px inner padding. Home: 7/12 yellow field and 5/12 blue field, then tiles in a 4-up row of varying widths. No radius.",
    Motion: "Tiles swap color pair on hover (0ms). Entry header color wipes in from left, 200ms.",
  },
  css: `
  .B{font:18px/1.55 "Helvetica Neue",Helvetica,Arial,sans-serif;height:100%;display:flex;flex-direction:column;color:#111;background:#fff}
  .B .top{display:flex;justify-content:space-between;background:#111;color:#fff;padding:14px 32px;font-weight:700;font-size:15px}
  .B .top nav{display:flex;gap:26px;font-weight:500}
  .B .hero{display:grid;grid-template-columns:7fr 5fr;min-height:340px}
  .B .hero .y{background:#FFD400;padding:28px 32px;display:flex;align-items:flex-end}
  .B .hero .y h1{font:900 168px/.82 "Arial Black",Arial,sans-serif;letter-spacing:-.05em;margin:0;text-transform:uppercase}
  .B .hero .b{background:#0A3FB5;color:#fff;padding:28px 32px;display:flex;flex-direction:column;justify-content:space-between}
  .B .hero .b .s{background:#fff;color:#777;padding:16px 18px;font-size:22px;font-weight:600}
  .B .hero .b p{margin:0;font-size:17px;max-width:360px}
  .B .tiles{display:grid;grid-template-columns:repeat(4,1fr);flex:1;grid-auto-rows:1fr}
  .B .tile{padding:20px 24px;display:flex;flex-direction:column;justify-content:space-between;min-height:0}
  .B .tile b{font:900 38px/1 "Arial Black",Arial,sans-serif;letter-spacing:-.03em;overflow-wrap:anywhere}
  .B .tile small{font-size:14px;font-weight:600;opacity:.85}
  .B .eh{padding:36px 32px 28px}
  .B .eh h1{font:900 120px/.9 "Arial Black",Arial,sans-serif;letter-spacing:-.05em;margin:0 0 14px;overflow-wrap:anywhere;text-transform:uppercase}
  .B .eh small{font-weight:600;font-size:16px}
  .B .eb{columns:2;column-gap:48px;padding:32px;font-size:19px;flex:1}
  .B .eb p{margin:0 0 18px;break-inside:avoid}
  .B .stripe{display:flex;justify-content:space-between;align-items:center;padding:0 32px;flex:1;font:900 30px/1 "Arial Black",Arial,sans-serif;letter-spacing:-.03em;min-height:0;gap:20px}
  .B .stripe small{font:600 15px/1 "Helvetica Neue",Arial,sans-serif;white-space:nowrap;letter-spacing:0}
  .B .full{flex:1;padding:44px 32px;display:flex;flex-direction:column;justify-content:center;gap:22px}
  .B .full h1{font:900 76px/.9 "Arial Black",Arial,sans-serif;letter-spacing:-.045em;margin:0;text-transform:uppercase;overflow-wrap:anywhere}
  .B .full p{margin:0;font-size:21px;max-width:560px}
  .B .btn{align-self:flex-start;background:#111;color:#fff;padding:16px 26px;font-weight:700;font-size:18px}
  .B .pbar{height:18px;background:#0002;max-width:520px}.B .pbar i{display:block;height:18px;width:40%;background:#111}
  .B.m .top nav{display:none}.B.m .top{padding:12px 18px}
  .B.m .hero{grid-template-columns:1fr;min-height:0}.B.m .hero .y{padding:20px 18px;min-height:210px}.B.m .hero .y h1{font-size:84px}.B.m .hero .b{padding:18px;gap:14px}
  .B.m .tiles{grid-template-columns:1fr 1fr}.B.m .tile{padding:14px}.B.m .tile b{font-size:24px}
  .B.m .eh{padding:24px 18px}.B.m .eh h1{font-size:56px}.B.m .eb{columns:1;padding:20px 18px;font-size:17px}
  .B.m .stripe{padding:0 18px;font-size:20px}.B.m .full{padding:28px 18px}.B.m .full h1{font-size:44px}
  `,
  chrome(inner, m) {
    return `<div class="B ${m ? "m" : ""}"><div class="top"><span>${site.short.toUpperCase()}</span><nav>${site.nav.slice(1).map((n) => `<span>${n}</span>`).join("")}</nav></div>${inner}</div>`;
  },
  pages: {
    home(m) {
      const tiles = recent.slice(0, m ? 6 : 8).map((r, i) => `<div class="tile" style="background:${C[i]};color:${fg(C[i])}"><b>${cap(r.t.length > 22 ? r.t.slice(0, 21) + "…" : r.t)}</b><small>${r.age}</small></div>`).join("");
      return `<div class="hero"><div class="y"><h1>${m ? "Don’t<br>panic." : "Don’t<br>panic."}</h1></div><div class="b"><div class="s">${site.placeholder}</div>${m ? "" : `<p>${site.tagline}</p>`}</div></div><div class="tiles">${tiles}</div>`;
    },
    entry(m) {
      return `<div class="eh" style="background:#E63312;color:#fff"><h1>${entry.t}</h1><small>${entry.age.toUpperCase()} · READ ${entry.views} TIMES · COPY LINK</small></div><div class="eb">${entry.paras.map((p) => `<p>${p.x}</p>`).join("")}</div>`;
    },
    browse(m) {
      return `<div class="eh" style="background:#0A3FB5;color:#fff;padding:20px 32px"><div style="background:#fff;color:#111;padding:14px 18px;font-weight:700;font-size:26px">garg|</div></div>${recent.slice(0, 7).map((r, i) => `<div class="stripe" style="background:${C[(i + 1) % 7]};color:${fg(C[(i + 1) % 7])}"><span>${cap(r.t.length > (m ? 18 : 40) ? r.t.slice(0, m ? 17 : 39) + "…" : r.t)}</span><small>${r.age}</small></div>`).join("")}`;
    },
    empty() {
      return `<div class="full" style="background:#FFD400"><h1>Nothing<br>for “${missing}”.</h1><p>The Guide hasn’t got it. It can write it now. About ten seconds.</p><span class="btn">Write this entry</span></div>`;
    },
    loading() {
      return `<div class="full" style="background:#0A3FB5;color:#fff"><h1>Writing…</h1><p>“${missing}”. About ten seconds.</p><div class="pbar"><i></i></div></div>`;
    },
    error() {
      return `<div class="full" style="background:#111;color:#fff"><h1 style="color:#FFD400">Can’t reach<br>the records.</h1><p>Our side, not yours. “${missing}” is kept. Nothing lost.</p><span class="btn" style="background:#FFD400;color:#111">Try again</span></div>`;
    },
    long() {
      return `<div class="eh" style="background:#1F9D55;color:#fff"><h1 style="font-size:64px;line-height:.95">${longTitle}</h1><small>3 DAYS AGO · READ 41 TIMES</small></div><div class="eb"><p>${entry.paras[0].x}</p></div>`;
    },
  },
};
