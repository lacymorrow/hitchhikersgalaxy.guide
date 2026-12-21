import { site, recent, popular, entry, longTitle, missing } from "./content.mjs";
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const hrs = [0.5, 8, 14, 14, 21, 24, 24, 48];

/* ───────────── 05 CHART ───────────── */
export const chart = {
  id: "05-chart",
  name: "Chart",
  idea: "The Guide as a drawing. Cyanotype blue, white linework, every entry a numbered point on a time chart and every page signed with a title block.",
  removed: "The black background and teal glow, cards, buttons (actions are boxed labels), centered layout, the logo. Navigation is the chart itself.",
  spec: {
    Palette: "cyanotype #123E8C, grid #FFFFFF at 14% opacity, line and text #EAF2FF, dim #9DB8E8, one highlight: paper white fill on the selected point. No accent hue.",
    Type: "Menlo for labels and numbers (12–14px, uppercase, tracking .1em), Helvetica Neue Light for titles (64px/1, weight 300) and body (18px/1.6).",
    Layout: "40px grid overlay across the page. 1px white frame inset 24px from the edge. Title block 360x120 bottom-right with Entry, Date, Reads, Drawn by. Chart: x = age (log), points staggered vertically.",
    Motion: "Points draw in left to right, 300ms each, 40ms stagger. Reduced motion: static.",
  },
  css: `
  .C{background:#123E8C;color:#eaf2ff;height:100%;position:relative;font:18px/1.6 "Helvetica Neue",Arial,sans-serif;font-weight:300;overflow:hidden;
     background-image:linear-gradient(#ffffff24 1px,transparent 1px),linear-gradient(90deg,#ffffff24 1px,transparent 1px);background-size:40px 40px}
  .C .fr{position:absolute;inset:24px;border:1px solid #eaf2ff;display:flex;flex-direction:column}
  .C .lb{font:12px/1.3 Menlo,monospace;text-transform:uppercase;letter-spacing:.1em;color:#9db8e8}
  .C .top{display:flex;justify-content:space-between;padding:14px 20px;border-bottom:1px solid #eaf2ff;background:#123E8C}
  .C .top nav{display:flex;gap:26px}.C .top b{font:600 13px Menlo,monospace;letter-spacing:.1em;text-transform:uppercase}
  .C .main{flex:1;position:relative;padding:28px;overflow:hidden}
  .C h1{font-size:64px;line-height:1;font-weight:300;margin:0 0 8px;letter-spacing:-.01em;overflow-wrap:anywhere}
  .C .box{border:1px solid #eaf2ff;padding:10px 14px;display:inline-block;font:13px Menlo,monospace;letter-spacing:.08em;text-transform:uppercase;background:#123E8C}
  .C .box.f{background:#eaf2ff;color:#123E8C;font-weight:700}
  .C .pt{position:absolute;display:flex;align-items:center;gap:8px;font:13px Menlo,monospace;white-space:nowrap}
  .C .pt i{width:14px;height:14px;border:1px solid #eaf2ff;border-radius:50%;background:#123E8C;display:block;flex:none}
  .C .pt.on i{background:#eaf2ff}
  .C .ax{position:absolute;left:28px;right:28px;bottom:34px;border-top:1px solid #eaf2ff;display:flex;justify-content:space-between;padding-top:6px}
  .C .tb{position:absolute;right:0;bottom:0;width:380px;border-top:1px solid #eaf2ff;border-left:1px solid #eaf2ff;display:grid;grid-template-columns:1fr 1fr;background:#123E8C}
  .C .tb div{padding:8px 12px;border-bottom:1px solid #eaf2ff55;border-right:1px solid #eaf2ff55}
  .C .tb div b{display:block;font:13px Menlo,monospace;font-weight:400;color:#eaf2ff}
  .C .tb .w{grid-column:span 2}
  .C .body p{max-width:620px;margin:0 0 18px}
  .C .sec{border-top:1px solid #eaf2ff;padding-top:8px;margin-top:22px;max-width:620px}
  .C .bom{display:grid;grid-template-columns:44px 1fr auto;gap:0 14px;border-bottom:1px solid #eaf2ff55;padding:9px 0;align-items:center;max-width:900px}
  .C .bom .n{width:26px;height:26px;border:1px solid #eaf2ff;border-radius:50%;display:grid;place-items:center;font:12px Menlo,monospace}
  .C .bom .t{font-size:20px}
  .C .bom.on{background:#eaf2ff;color:#123E8C;padding-left:8px;padding-right:8px;margin-left:-8px}.C .bom.on .n{border-color:#123E8C}
  .C .sk{height:14px;border:1px dashed #9db8e8;margin-bottom:12px}
  .C.m{font-size:16px}.C.m .fr{inset:12px}.C.m .top nav{display:none}.C.m h1{font-size:40px}.C.m .main{padding:18px}.C.m .tb{width:100%}
  `,
  chrome(inner, m, tb = "") {
    return `<div class="C ${m ? "m" : ""}"><div class="fr"><div class="top"><b>${site.short}</b><nav>${site.nav.slice(1).map((n) => `<b style="font-weight:400">${n}</b>`).join("")}</nav></div><div class="main">${inner}</div>${tb}</div></div>`;
  },
  tb: (e, d, r) => `<div class="tb"><div class="w"><span class="lb">Entry</span><b>${e}</b></div><div><span class="lb">Drawn</span><b>${d}</b></div><div><span class="lb">Reads</span><b>${r}</b></div><div class="w"><span class="lb">Drawn by</span><b>The Guide · ${site.panic.toUpperCase()}</b></div></div>`,
  pages: {
    home(m) {
      const W = m ? 330 : 1120;
      const pts = recent.slice(0, m ? 5 : 8).map((r, i) => {
        const x = 20 + (Math.log(hrs[i] + 1) / Math.log(50)) * (W - (m ? 200 : 300));
        const y = (m ? 260 : 280) + i * (m ? 56 : 48);
        return `<div class="pt ${i === 0 ? "on" : ""}" style="left:${x}px;top:${y}px"><i></i><span>${String(i + 1).padStart(2, "0")} ${r.t.length > 20 ? r.t.slice(0, 19) + "…" : r.t}</span></div>`;
      }).join("");
      return `<span class="lb">Plot a course</span><h1 style="font-size:${m ? 36 : 52}px">${site.placeholder.replace("...", "")}<span style="border-right:2px solid #eaf2ff"></span></h1><span class="box f">${m ? "Go" : "Search ↵"}</span> <span class="box">${site.panic.toUpperCase()}</span>${pts}<div class="ax"><span class="lb">Now</span><span class="lb">Age, log scale</span><span class="lb">2 days</span></div>`;
    },
    entry(m) {
      return `<div class="body"><span class="lb">Entry 01 · written ${entry.age}</span><h1>${cap(entry.t)}</h1>${entry.paras.map((p, i) => `<p>${p.x}</p>`).join("")}<div class="sec"><span class="lb">See also</span><br>${entry.related.map((r, i) => `<span class="box" style="margin:6px 8px 0 0">${i + 2} ${r}</span>`).join("")}</div></div>`;
    },
    browse(m) {
      return `<span class="box">garg|</span><div style="margin:20px 0 6px" class="lb">8 entries · newest first</div>${recent.slice(0, m ? 6 : 8).map((r, i) => `<div class="bom ${i === 0 ? "on" : ""}"><span class="n">${i + 1}</span><span class="t">${cap(r.t.length > (m ? 20 : 48) ? r.t.slice(0, m ? 19 : 47) + "…" : r.t)}</span><span class="lb" style="${i === 0 ? "color:#123E8C" : ""}">${r.age}</span></div>`).join("")}`;
    },
    empty() {
      return `<span class="lb">No match</span><h1>Nothing plotted for “${missing}”.</h1><p style="max-width:560px">The chart has no point there. The Guide can draw one in about ten seconds.</p><span class="box f">Write this entry ↵</span>`;
    },
    loading() {
      return `<span class="lb">Drawing · about ten seconds</span><h1>${cap(missing)}</h1><div class="sk" style="width:80%"></div><div class="sk" style="width:64%"></div><div class="sk" style="width:72%"></div>`;
    },
    error() {
      return `<span class="lb">Plate not found</span><h1>The Guide can’t reach its records.</h1><p style="max-width:560px">Our side. “${missing}” is kept and nothing is lost.</p><span class="box f">Try again ↵</span>`;
    },
    long() {
      return `<div class="body"><span class="lb">Entry 14 · 3 days ago</span><h1 style="font-size:46px;max-width:760px">${longTitle}</h1><p>${entry.paras[0].x}</p></div>`;
    },
  },
};

/* ───────────── 06 MANUAL ───────────── */
export const manual = {
  id: "06-manual",
  name: "Manual",
  idea: "Every entry is a man page. One monospaced column on white paper, with NAME, DESCRIPTION and SEE ALSO. It reads like documentation because the Guide pretends to be documentation.",
  removed: "Everything that isn't a heading, a line of text or a link. No logo, no buttons, no color, no dark mode, no containers. Navigation is a line of words at the top.",
  spec: {
    Palette: "paper #FFFFFF, ink #000000, dim #666666, links underlined in ink. One inverse bar (ink on paper swapped) for the page header and the primary action. No accent color.",
    Type: "SF Mono / Menlo / Courier New, 16px/1.5 everywhere, headings the same size in uppercase. Column fixed at 80ch (about 700px).",
    Layout: "Single column 80ch centered at desktop, full width with 16px padding on mobile. Sections separated by one blank line. Header line: ENTRY(1) left, GUIDE MANUAL center, ENTRY(1) right.",
    Motion: "A blinking block caret in the search prompt, 1s steps. Nothing else.",
  },
  css: `
  .P{background:#fff;color:#000;font:16px/1.5 "SF Mono",Menlo,"Courier New",monospace;height:100%;overflow:hidden;display:flex;justify-content:center}
  .P .pg{width:700px;padding:28px 0}
  .P .hdr{display:flex;justify-content:space-between;background:#000;color:#fff;padding:0 8px;text-transform:uppercase}
  .P a,.P u{text-decoration:underline}
  .P .nav{margin:14px 0 22px}.P .nav span{margin-right:18px;text-decoration:underline}
  .P h2{font-size:16px;margin:22px 0 4px;font-weight:700;text-transform:uppercase}
  .P .in{margin-left:32px}.P p{margin:0 0 12px}
  .P .pr{border-bottom:1px solid #000;padding-bottom:2px}.P .car{display:inline-block;width:10px;height:18px;background:#000;vertical-align:-3px}
  .P .l{display:grid;grid-template-columns:1fr auto;gap:16px;margin-left:32px}
  .P .l span:last-child{color:#666}
  .P .btn{display:inline-block;background:#000;color:#fff;padding:2px 12px;margin-left:32px}
  .P .ft{margin-top:26px;border-top:1px solid #000;padding-top:4px;display:flex;justify-content:space-between;color:#666;font-size:14px}
  .P .sk{margin-left:32px;color:#999}
  .P.m .pg{width:100%;padding:16px}.P.m{font-size:14px}.P.m .in,.P.m .l,.P.m .sk,.P.m .btn{margin-left:14px}
  .P.m .nav span{margin-right:12px}
  `,
  chrome(inner, m, name = "GUIDE") {
    return `<div class="P ${m ? "m" : ""}"><div class="pg"><div class="hdr"><span>${name}(1)</span><span>${m ? "" : "The Guide Manual"}</span><span>${name}(1)</span></div><div class="nav">${site.nav.map((n) => `<span>${n}</span>`).join("")}</div>${inner}<div class="ft"><span>${site.footer.replace(" — ", " - ")}</span><span>${m ? "" : site.footerLinks.join(" ")}</span></div></div></div>`;
  },
  pages: {
    home(m) {
      return `<h2>Name</h2><div class="in">guide - ${site.panic.toLowerCase()}. ${site.tagline.split(". ")[0]}.</div><h2>Synopsis</h2><div class="in pr">$ guide <u>query</u> <span class="car"></span></div><h2>Recent entries</h2>${recent.slice(0, m ? 6 : 8).map((r) => `<div class="l"><a>${m && r.t.length > 18 ? r.t.slice(0, 17) + "…" : r.t}</a><span>${r.age.replace(" ago", "")}</span></div>`).join("")}<h2>See also</h2><div class="in">${m ? "popular(1)" : `popular(1), index(1), about(1). Most read: ${popular[0].t}, ${popular[0].views} reads.`}</div>`;
    },
    entry(m) {
      return `<h2>Name</h2><div class="in">${entry.t} - written ${entry.age}, read ${entry.views} times</div><h2>Description</h2><div class="in">${entry.paras.map((p) => `<p>${p.x}</p>`).join("")}</div><h2>See also</h2><div class="in">${entry.related.map((r) => `<a>${r}(1)</a>`).join(", ")}</div><h2>Share</h2><div class="in"><a>copy link</a></div>`;
    },
    browse(m) {
      return `<h2>Synopsis</h2><div class="in pr">$ guide <u>garg</u><span class="car"></span></div><h2>Matches</h2><div class="in" style="color:#666">8 entries, newest first. Sort: <u>age</u> <u>reads</u> <u>name</u></div>${recent.map((r) => `<div class="l"><a>${m && r.t.length > 18 ? r.t.slice(0, 17) + "…" : r.t.length > 40 ? r.t.slice(0, 39) + "…" : r.t}</a><span>${r.age.replace(" ago", "")}</span></div>`).join("")}`;
    },
    empty() {
      return `<h2>Name</h2><div class="in">${missing} - no manual entry</div><h2>Description</h2><div class="in"><p>The Guide has nothing under “${missing}”. It can write it now, in about ten seconds.</p></div><span class="btn">Write this entry</span>`;
    },
    loading() {
      return `<h2>Name</h2><div class="in">${missing} - writing</div><h2>Description</h2><div class="sk">[##########··········] about ten seconds</div>`;
    },
    error() {
      return `<h2>Name</h2><div class="in">guide: cannot read records</div><h2>Description</h2><div class="in"><p>That is our side, not yours. Your search “${missing}” is kept and nothing was lost.</p></div><span class="btn">Try again</span>`;
    },
    long() {
      return `<h2>Name</h2><div class="in">${longTitle} - written 3 days ago</div><h2>Description</h2><div class="in"><p>${entry.paras[0].x}</p></div>`;
    },
  },
};
