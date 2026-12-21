// Writes ../README.md from the same data the mockups use. Run after build.mjs.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { ledger, handheld } from "./d1-d2.mjs";
import { marginalia, blocks } from "./d3-d4.mjs";
import { chart, manual } from "./d5-d6.mjs";
import { longTitle, missing } from "./content.mjs";

const out = join(dirname(fileURLToPath(import.meta.url)), "..");
const dirs = [ledger, handheld, marginalia, blocks, chart, manual];
const states = [
  ["home-desktop", "Home"], ["entry-desktop", "Guide entry"], ["browse-desktop", "Search and browse"],
  ["home-mobile", "Home, 390px"], ["entry-mobile", "Entry, 390px"], ["browse-mobile", "Browse, 390px"],
  ["state-empty", "Empty (no match)"], ["state-loading", "Loading (writing an entry)"],
  ["state-error", "Error (records unreachable)"], ["state-long-title", "Long title"], ["state-error-mobile", "Error, 390px"],
];

const md = `# hitchhikersgalaxy.guide redesign: six directions

Lacy said the site "looks very 2023 AI coded" (2026-12-05, LAC-9917). This folder holds six clearly different directions to react to. **No build work happens until one is picked.**

**Start here: [\`index.html\`](./index.html)** is one page that compares all six side by side. Each direction also has its own live HTML page with all eleven states in [\`directions/\`](./directions) and a PNG of every state in [\`png/\`](./png).

## What is wrong with the current site

Dark background with a teal glow, a centred hero with a logo and a huge monospaced word, a row of outlined icon buttons, and a carousel of rounded dark cards. That is the stock AI look. All six directions avoid it, and also avoid purple gradients, cream plus serif, dark plus neon, and rounded cards.

## The six

| # | Direction | Idea | Removed |
|---|-----------|------|---------|
${dirs.map((d) => `| ${d.id.slice(0, 2)} | **${d.name}** | ${d.idea} | ${d.removed} |`).join("\n")}

## Real content

Nothing is lorem. Titles, ages, the tagline, nav, footer, recent searches and the 151-view \`mantis shrimp\` come from the live site (pulled 2026-12-05). The spam-looking entry \`kauf eines okcupid -kontos acc6top\` is kept on purpose: it is a real entry, and it is the worst-case title for every list.

Two caveats, stated plainly:
- The first paragraph of the Canada entry is verbatim. Paragraphs two and three are written in the Guide's voice because I could only retrieve full sentences for the opening lines. They exist to test layout, and the build step should use real text.
- The "read 12 times" count on Canada is a placeholder. Only \`mantis shrimp\` (151) has a real view count.

## States shown in every direction

Eleven frames each: ${states.map(([, l]) => l).join("; ")}.

State copy is the same in all six so the directions are compared on design, not wording:
- **Empty (no match)**: "Nothing under \\u201c${missing}\\u201d." Then: the Guide has no entry yet, writing one takes about ten seconds. One action: **Write this entry**. This matches how the site works: a search with no match creates an entry.
- **Loading**: "Writing \\u201c${missing}\\u201d\\u2026" and "About ten seconds." A progress element plus ghost lines. No spinner.
- **Error**: "The Guide can't reach its records." Then: this is on our side, the search is kept, nothing was lost. One action: **Try again**. This follows the outage state shipped in LAC-5888, which tells an outage apart from a missing entry.
- **Long title**: "${longTitle}" (a real suggested search), shown wrapping at each direction's title size.
- **Index with no entries** is not drawn per direction. It reuses the Empty frame with "Nothing yet" copy and the same single action.

## Exact values per direction

${dirs
  .map(
    (d) => `### ${d.id.slice(0, 2)} ${d.name}

**Idea.** ${d.idea}
**Removed.** ${d.removed}

${Object.entries(d.spec).map(([k, v]) => `- **${k}.** ${v}`).join("\n")}

| State | PNG |
|-------|-----|
${states.map(([f, l]) => `| ${l} | [${f}.png](./png/${d.id}/${f}.png) |`).join("\n")}
`
  )
  .join("\n")}
## Cross-direction rules (all six)

- One primary action per screen. Home: search. Entry: read (then one continue link). Browse: pick a row. Empty and error: one button.
- The nav keeps four words: The Guide, Popular, Index, About. "Submit Entry" and "Travel Guide" buttons leave the home page.
- Focus ring: 2px, ink or paper contrast color, 2px offset. Targets at least 44px tall on mobile. Contrast at least 4.5:1 for body text in every palette (checked by eye here, to be verified with a tool before build).
- Reduced motion: every animation listed above is disabled.

## Regenerating

\`node docs/design/redesign/_build/build.mjs && node docs/design/redesign/_build/readme.mjs\` rewrites the HTML, PNGs, \`index.html\` and this README. It needs Playwright resolvable from Node.

## Decision needed

Which direction (or which mix) goes forward. DRI for the redesign build once picked: Lead Designer for the spec, a Frontend Engineer for the build. Not started.
`;
writeFileSync(join(out, "README.md"), md.replaceAll("\\u201c", "“").replaceAll("\\u201d", "”").replaceAll("\\u2026", "…"));
