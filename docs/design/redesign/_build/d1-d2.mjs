import { site, recent, popular, entry, longTitle, spamTitle, missing } from "./content.mjs";

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/* ───────────── 01 LEDGER ───────────── */
export const ledger = {
  id: "01-ledger",
  name: "Ledger",
  idea: "The Guide is an index. Everything is a ruled row you can read in one pass, and the search line is the largest thing on the page.",
  removed: "The hero, the logo, the tagline-as-headline, every card, every icon button, the carousel, the dark theme.",
  spec: {
    Palette: "paper #FFFFFF, ink #111111, rule #111111 at 1px, grey text #6B6B6B, signal #FF4F00 (used only on the one primary action per screen and on the \"new\" marker)",
    Type: "Helvetica Neue / Arial. Search line 56px/1.1 weight 500, entry title 72px/1 weight 600 tracking -0.02em, body 18px/1.6, table rows 17px, meta 13px uppercase tracking 0.06em",
    Layout: "12-col grid, 1280 max, 32px gutters. Rows are full-width with a 1px top rule and 14px vertical padding. No radius anywhere. No shadows.",
    Motion: "None, except the caret. Row hover inverts to ink on white text, 0ms.",
  },
  css: `
  .L{background:#fff;color:#111;font:17px/1.4 "Helvetica Neue",Helvetica,Arial,sans-serif;height:100%;display:flex;flex-direction:column}
  .L a{color:inherit}
  .L .top{display:flex;justify-content:space-between;padding:18px 32px;border-bottom:1px solid #111;font-size:13px;text-transform:uppercase;letter-spacing:.06em}
  .L .top nav{display:flex;gap:28px}
  .L .top b{font-weight:700}
  .L main{padding:0 32px;flex:1;overflow:hidden}
  .L .q{border-bottom:3px solid #111;padding:44px 0 14px;font-size:56px;line-height:1.1;font-weight:500;letter-spacing:-.02em;display:flex;justify-content:space-between;align-items:baseline}
  .L .q i{font-style:normal;color:#9a9a9a}
  .L .q span.caret{display:inline-block;width:3px;height:48px;background:#FF4F00;vertical-align:-6px;margin-left:2px}
  .L .go{background:#FF4F00;color:#fff;font-size:15px;font-weight:600;padding:12px 22px;letter-spacing:.02em;white-space:nowrap}
  .L .cols{display:grid;grid-template-columns:2fr 1fr;gap:64px;margin-top:28px}
  .L h2{font-size:13px;text-transform:uppercase;letter-spacing:.06em;font-weight:600;margin:0 0 8px}
  .L .row{display:grid;grid-template-columns:1fr auto;gap:24px;border-top:1px solid #111;padding:13px 0}
  .L .row .t{font-weight:500}
  .L .row .a{color:#6b6b6b;font-size:14px;white-space:nowrap}
  .L .row.new .a{color:#FF4F00;font-weight:600}
  .L .side p{margin:0;border-top:1px solid #111;padding:13px 0}
  .L .stamp{font-size:13px;text-transform:uppercase;letter-spacing:.06em;color:#6b6b6b;margin-top:20px}
  .L footer{border-top:1px solid #111;padding:14px 32px;font-size:13px;color:#6b6b6b;display:flex;justify-content:space-between}
  .L .e{display:grid;grid-template-columns:200px 1fr;gap:48px;padding-top:40px}
  .L .e .meta div{border-top:1px solid #111;padding:10px 0;font-size:13px;text-transform:uppercase;letter-spacing:.06em}
  .L .e .meta span{display:block;color:#6b6b6b;font-size:12px}
  .L h1{font-size:72px;line-height:1;font-weight:600;letter-spacing:-.025em;margin:0 0 32px;overflow-wrap:anywhere}
  .L .body p{font-size:18px;line-height:1.6;max-width:640px;margin:0 0 18px}
  .L .rel{margin-top:36px;max-width:640px}
  .L .big{padding:56px 0}
  .L .big h1{font-size:40px;margin-bottom:12px}
  .L .big p{max-width:560px;margin:0 0 22px;font-size:18px;line-height:1.55}
  .L .bar{height:3px;background:#ddd;position:relative;max-width:560px;overflow:hidden}
  .L .bar:after{content:"";position:absolute;left:0;top:0;height:3px;width:38%;background:#111}
  .L .sk{height:18px;background:#eee;margin:0 0 12px;max-width:640px}
  .L.m .top{padding:14px 18px}.L.m .top nav{display:none}
  .L.m main{padding:0 18px}
  .L.m .q{font-size:34px;padding:28px 0 10px;flex-wrap:wrap;gap:14px}.L.m .q span.caret{height:30px}
  .L.m .cols{grid-template-columns:1fr;gap:24px}
  .L.m .e{grid-template-columns:1fr;gap:20px;padding-top:24px}.L.m h1{font-size:44px}
  .L.m .e .meta{display:grid;grid-template-columns:1fr 1fr}
  .L.m footer{padding:12px 18px;flex-direction:column;gap:4px}
  `,
  chrome(inner, m) {
    return `<div class="L ${m ? "m" : ""}"><div class="top"><b>${site.short}</b><nav>${site.nav.slice(1).map((n) => `<a>${n}</a>`).join("")}</nav></div><main>${inner}</main><footer><span>${site.panic}.</span><span>${site.footer}</span></footer></div>`;
  },
  pages: {
    home(m) {
      const rows = recent.slice(0, m ? 6 : 8).map((r, i) => `<div class="row ${i === 0 ? "new" : ""}"><span class="t">${cap(r.t)}</span><span class="a">${i === 0 ? "New · " : ""}${r.age}</span></div>`).join("");
      return `<div class="q"><span>${m ? "Ask" : "Ask the Guide"}<span class="caret"></span></span>${m ? "" : `<span class="go">Search ↵</span>`}</div>
      <div class="stamp">${site.panic}. ${m ? "" : "Every search becomes a permanent entry."}</div>
      <div class="cols"><div><h2>Recent entries</h2>${rows}</div>${m ? "" : `<div class="side"><h2>Most read</h2><div class="row"><span class="t">${cap(popular[0].t)}</span><span class="a">${popular[0].views} views</span></div><h2 style="margin-top:28px">Recent searches</h2>${site.recentSearches.map((s) => `<p>${s}</p>`).join("")}</div>`}</div>`;
    },
    entry(m) {
      return `<div class="e"><div class="meta"><div><span>Entry</span>${cap(entry.t)}</div><div><span>Written</span>${entry.age}</div><div><span>Read</span>${entry.views} times</div><div><span>Share</span><b style="color:#FF4F00">Copy link</b></div></div>
      <div class="body"><h1>${cap(entry.t)}</h1>${entry.paras.map((p) => `<p>${p.x}</p>`).join("")}<div class="rel"><h2>Continue exploring</h2>${entry.related.map((r) => `<div class="row"><span class="t">${cap(r)}</span><span class="a">→</span></div>`).join("")}</div></div></div>`;
    },
    browse(m) {
      const rows = recent.map((r, i) => `<div class="row"><span class="t">${cap(r.t)}</span><span class="a">${r.age}</span></div>`).join("");
      return `<div class="q" style="font-size:${m ? 30 : 44}px"><span>garg<span class="caret"></span></span></div><div class="stamp">${m ? "" : "Index · "}8 entries, newest first · <b style="color:#111">A–Z</b> · Most read</div><div class="cols" style="grid-template-columns:1fr;margin-top:14px">${rows}</div>`;
    },
    empty() {
      return `<div class="big"><h1>Nothing under “${missing}”.</h1><p>The Guide has no entry for that yet. Writing one takes about ten seconds, and it stays.</p><span class="go">Write this entry ↵</span></div>`;
    },
    loading() {
      return `<div class="big"><h1>Writing “${missing}”…</h1><p>Consulting the Guide. About ten seconds.</p><div class="bar"></div><div style="height:28px"></div><div class="sk" style="width:90%"></div><div class="sk" style="width:76%"></div><div class="sk" style="width:84%"></div></div>`;
    },
    error() {
      return `<div class="big"><h1>The Guide can’t reach its records.</h1><p>This is on our side, not yours. Your search “${missing}” is kept. Nothing was lost.</p><span class="go">Try again ↵</span></div>`;
    },
    long(m) {
      return `<div class="e"><div class="meta"><div><span>Entry</span>Long title</div><div><span>Written</span>3 days ago</div></div><div class="body"><h1 style="font-size:${m ? 36 : 54}px">${longTitle}</h1>${entry.paras.slice(0, 1).map((p) => `<p>${p.x}</p>`).join("")}</div></div>`;
    },
  },
};

/* ───────────── 02 HANDHELD ───────────── */
export const handheld = {
  id: "02-handheld",
  name: "Handheld",
  idea: "The Guide as the in-universe object: a grey e-paper device. One narrow screen, numbered menu, entries read in pages. Nothing scrolls sideways.",
  removed: "The desktop layout. There is one 480px screen at every width, no sidebar, no footer links, no color, no scroll (entries page instead).",
  spec: {
    Palette: "desk #DADBD5, bezel #1C1C1C, e-paper #C8CCC0, ink #111, inverse blocks ink-on-paper swapped, mid grey #5C6055",
    Type: "Menlo / ui-monospace only. 15px/1.55 body, 22px/1.2 headings uppercase tracking .08em, status line 12px. Inverse bar for the selected row.",
    Layout: "Screen 480x640 on desktop inside a 28px bezel, 6px bezel radius on the device only. On mobile the screen fills the viewport and the bezel disappears. Header bar 36px, footer key hints 32px.",
    Motion: "Selection moves by instant jump. Page turn is a 120ms horizontal wipe. Loading is a four-step progress block.",
  },
  css: `
  .H{background:#DADBD5;height:100%;display:flex;align-items:center;justify-content:center;font:15px/1.55 Menlo,ui-monospace,monospace;color:#111}
  .H .dev{background:#1c1c1c;padding:28px 28px 44px;border-radius:14px;box-shadow:0 2px 0 #0008}
  .H .scr{width:480px;height:600px;background:#C8CCC0;display:flex;flex-direction:column;overflow:hidden}
  .H .hd{background:#111;color:#C8CCC0;padding:6px 12px;display:flex;justify-content:space-between;font-size:12px;letter-spacing:.08em;text-transform:uppercase}
  .H .bd{flex:1;padding:16px 16px 8px;overflow:hidden}
  .H h1{font-size:22px;line-height:1.2;text-transform:uppercase;letter-spacing:.08em;margin:0 0 14px;overflow-wrap:anywhere}
  .H .li{display:flex;justify-content:space-between;padding:4px 8px;gap:12px}
  .H .li.sel{background:#111;color:#C8CCC0}
  .H .li small{color:inherit;opacity:.65;font-size:12px;white-space:nowrap}
  .H p{margin:0 0 12px}
  .H .ft{border-top:2px solid #111;padding:6px 12px;font-size:12px;display:flex;justify-content:space-between;text-transform:uppercase;letter-spacing:.06em}
  .H .in{border:2px solid #111;padding:6px 10px;margin-bottom:14px}
  .H .cur{display:inline-block;width:9px;height:17px;background:#111;vertical-align:-3px}
  .H .blk{display:inline-block;width:18px;height:14px;border:2px solid #111;margin-right:4px}
  .H .blk.f{background:#111}
  .H.m{align-items:stretch}.H.m .dev{padding:0;border-radius:0;width:100%;box-shadow:none}.H.m .scr{width:100%;height:100%}
  `,
  chrome(inner, m, ft = "↑↓ Select · ↵ Open", hd = site.short) {
    return `<div class="H ${m ? "m" : ""}"><div class="dev"><div class="scr"><div class="hd"><span>${hd}</span><span>${site.panic.toUpperCase()}</span></div><div class="bd">${inner}</div><div class="ft"><span>${ft}</span><span>${m ? "" : site.footerLinks.join(" ")}</span></div></div></div></div>`;
  },
  pages: {
    home(m) {
      const menu = ["Search", "Recent entries", "Popular", "Index", "About"];
      return `<h1>${site.panic}.</h1><p style="font-size:13px">${site.tagline}</p><div class="in">${site.placeholder}<span class="cur"></span></div>${menu.map((x, i) => `<div class="li ${i === 1 ? "sel" : ""}"><span>${i + 1}. ${x}</span>${i === 1 ? "<small>" + recent.length + "</small>" : ""}</div>`).join("")}`;
    },
    entry(m) {
      return `<h1>${cap(entry.t)}</h1><p style="font-size:12px;opacity:.7">${entry.age.toUpperCase()} · READ ${entry.views}×</p>${entry.paras.slice(0, m ? 2 : 2).map((p) => `<p>${p.x}</p>`).join("")}<div class="li sel"><span>Continue → privacy</span></div>`;
    },
    browse() {
      return `<div class="in">garg<span class="cur"></span></div>${recent.slice(0, 7).map((r, i) => `<div class="li ${i === 0 ? "sel" : ""}"><span>${r.t.length > 24 ? r.t.slice(0, 23) + "…" : r.t}</span><small>${r.age.replace(" minutes", "m").replace(" hours", "h").replace(" hour", "h").replace(" day", "d").replace(" ago", "")}</small></div>`).join("")}`;
    },
    empty() {
      return `<h1>Not found</h1><p>Nothing under “${missing}”. The Guide can write it. About ten seconds.</p><div class="li sel"><span>▶ Write this entry</span></div><div class="li"><span>Back</span></div>`;
    },
    loading() {
      return `<h1>Writing…</h1><p>“${missing}”</p><p><span class="blk f"></span><span class="blk f"></span><span class="blk"></span><span class="blk"></span></p><p style="font-size:12px;opacity:.7">Consulting the Guide.</p>`;
    },
    error() {
      return `<h1>No signal</h1><p>The Guide can’t reach its records. Our side, not yours. “${missing}” is kept.</p><div class="li sel"><span>▶ Try again</span></div>`;
    },
    long() {
      return `<h1 style="font-size:19px">${longTitle}</h1><p style="font-size:12px;opacity:.7">PAGE 1 OF 3 · 3 DAYS AGO</p><p>${entry.paras[0].x}</p><div class="li sel"><span>Next page ▶</span></div>`;
    },
  },
};
