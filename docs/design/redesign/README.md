# hitchhikersgalaxy.guide redesign: six directions

Lacy said the site "looks very 2023 AI coded" (2026-12-05, LAC-9917). This folder holds six clearly different directions to react to. **No build work happens until one is picked.**

**Start here: [`index.html`](./index.html)** is one page that compares all six side by side. Each direction also has its own live HTML page with all eleven states in [`directions/`](./directions) and a PNG of every state in [`png/`](./png).

## What is wrong with the current site

Dark background with a teal glow, a centred hero with a logo and a huge monospaced word, a row of outlined icon buttons, and a carousel of rounded dark cards. That is the stock AI look. All six directions avoid it, and also avoid purple gradients, cream plus serif, dark plus neon, and rounded cards.

## The six

| # | Direction | Idea | Removed |
|---|-----------|------|---------|
| 01 | **Ledger** | The Guide is an index. Everything is a ruled row you can read in one pass, and the search line is the largest thing on the page. | The hero, the logo, the tagline-as-headline, every card, every icon button, the carousel, the dark theme. |
| 02 | **Handheld** | The Guide as the in-universe object: a grey e-paper device. One narrow screen, numbered menu, entries read in pages. Nothing scrolls sideways. | The desktop layout. There is one 480px screen at every width, no sidebar, no footer links, no color, no scroll (entries page instead). |
| 03 | **Marginalia** | Built for reading. A wide quiet column, a contents rail on the left, and the “see also” links as notes in the right margin next to the sentence they belong to. | The hero, the button row, the card grid, the share button row (one link remains), all decoration. The home page is a short document, not a landing page. |
| 04 | **Blocks** | Poster, not page. Flat primary color fields and one very large word. Each entry gets its own color the first time it is written and keeps it forever. | Cards, borders, shadows, rounded corners, icons, the logo, the teal. Text sits straight on color, so there is no container to style. |
| 05 | **Chart** | The Guide as a drawing. Cyanotype blue, white linework, every entry a numbered point on a time chart and every page signed with a title block. | The black background and teal glow, cards, buttons (actions are boxed labels), centered layout, the logo. Navigation is the chart itself. |
| 06 | **Manual** | Every entry is a man page. One monospaced column on white paper, with NAME, DESCRIPTION and SEE ALSO. It reads like documentation because the Guide pretends to be documentation. | Everything that isn't a heading, a line of text or a link. No logo, no buttons, no color, no dark mode, no containers. Navigation is a line of words at the top. |

## Real content

Nothing is lorem. Titles, ages, the tagline, nav, footer, recent searches and the 151-view `mantis shrimp` come from the live site (pulled 2026-12-05). The spam-looking entry `kauf eines okcupid -kontos acc6top` is kept on purpose: it is a real entry, and it is the worst-case title for every list.

Two caveats, stated plainly:
- The first paragraph of the Canada entry is verbatim. Paragraphs two and three are written in the Guide's voice because I could only retrieve full sentences for the opening lines. They exist to test layout, and the build step should use real text.
- The "read 12 times" count on Canada is a placeholder. Only `mantis shrimp` (151) has a real view count.

## States shown in every direction

Eleven frames each: Home; Guide entry; Search and browse; Home, 390px; Entry, 390px; Browse, 390px; Empty (no match); Loading (writing an entry); Error (records unreachable); Long title; Error, 390px.

State copy is the same in all six so the directions are compared on design, not wording:
- **Empty (no match)**: "Nothing under “gargleblasters”." Then: the Guide has no entry yet, writing one takes about ten seconds. One action: **Write this entry**. This matches how the site works: a search with no match creates an entry.
- **Loading**: "Writing “gargleblasters”…" and "About ten seconds." A progress element plus ghost lines. No spinner.
- **Error**: "The Guide can't reach its records." Then: this is on our side, the search is kept, nothing was lost. One action: **Try again**. This follows the outage state shipped in LAC-5888, which tells an outage apart from a missing entry.
- **Long title**: "The best way to survive a Ravenous Bugblatter Beast of Traal" (a real suggested search), shown wrapping at each direction's title size.
- **Index with no entries** is not drawn per direction. It reuses the Empty frame with "Nothing yet" copy and the same single action.

## Exact values per direction

### 01 Ledger

**Idea.** The Guide is an index. Everything is a ruled row you can read in one pass, and the search line is the largest thing on the page.
**Removed.** The hero, the logo, the tagline-as-headline, every card, every icon button, the carousel, the dark theme.

- **Palette.** paper #FFFFFF, ink #111111, rule #111111 at 1px, grey text #6B6B6B, signal #FF4F00 (used only on the one primary action per screen and on the "new" marker)
- **Type.** Helvetica Neue / Arial. Search line 56px/1.1 weight 500, entry title 72px/1 weight 600 tracking -0.02em, body 18px/1.6, table rows 17px, meta 13px uppercase tracking 0.06em
- **Layout.** 12-col grid, 1280 max, 32px gutters. Rows are full-width with a 1px top rule and 14px vertical padding. No radius anywhere. No shadows.
- **Motion.** None, except the caret. Row hover inverts to ink on white text, 0ms.

| State | PNG |
|-------|-----|
| Home | [home-desktop.png](./png/01-ledger/home-desktop.png) |
| Guide entry | [entry-desktop.png](./png/01-ledger/entry-desktop.png) |
| Search and browse | [browse-desktop.png](./png/01-ledger/browse-desktop.png) |
| Home, 390px | [home-mobile.png](./png/01-ledger/home-mobile.png) |
| Entry, 390px | [entry-mobile.png](./png/01-ledger/entry-mobile.png) |
| Browse, 390px | [browse-mobile.png](./png/01-ledger/browse-mobile.png) |
| Empty (no match) | [state-empty.png](./png/01-ledger/state-empty.png) |
| Loading (writing an entry) | [state-loading.png](./png/01-ledger/state-loading.png) |
| Error (records unreachable) | [state-error.png](./png/01-ledger/state-error.png) |
| Long title | [state-long-title.png](./png/01-ledger/state-long-title.png) |
| Error, 390px | [state-error-mobile.png](./png/01-ledger/state-error-mobile.png) |

### 02 Handheld

**Idea.** The Guide as the in-universe object: a grey e-paper device. One narrow screen, numbered menu, entries read in pages. Nothing scrolls sideways.
**Removed.** The desktop layout. There is one 480px screen at every width, no sidebar, no footer links, no color, no scroll (entries page instead).

- **Palette.** desk #DADBD5, bezel #1C1C1C, e-paper #C8CCC0, ink #111, inverse blocks ink-on-paper swapped, mid grey #5C6055
- **Type.** Menlo / ui-monospace only. 15px/1.55 body, 22px/1.2 headings uppercase tracking .08em, status line 12px. Inverse bar for the selected row.
- **Layout.** Screen 480x640 on desktop inside a 28px bezel, 6px bezel radius on the device only. On mobile the screen fills the viewport and the bezel disappears. Header bar 36px, footer key hints 32px.
- **Motion.** Selection moves by instant jump. Page turn is a 120ms horizontal wipe. Loading is a four-step progress block.

| State | PNG |
|-------|-----|
| Home | [home-desktop.png](./png/02-handheld/home-desktop.png) |
| Guide entry | [entry-desktop.png](./png/02-handheld/entry-desktop.png) |
| Search and browse | [browse-desktop.png](./png/02-handheld/browse-desktop.png) |
| Home, 390px | [home-mobile.png](./png/02-handheld/home-mobile.png) |
| Entry, 390px | [entry-mobile.png](./png/02-handheld/entry-mobile.png) |
| Browse, 390px | [browse-mobile.png](./png/02-handheld/browse-mobile.png) |
| Empty (no match) | [state-empty.png](./png/02-handheld/state-empty.png) |
| Loading (writing an entry) | [state-loading.png](./png/02-handheld/state-loading.png) |
| Error (records unreachable) | [state-error.png](./png/02-handheld/state-error.png) |
| Long title | [state-long-title.png](./png/02-handheld/state-long-title.png) |
| Error, 390px | [state-error-mobile.png](./png/02-handheld/state-error-mobile.png) |

### 03 Marginalia

**Idea.** Built for reading. A wide quiet column, a contents rail on the left, and the “see also” links as notes in the right margin next to the sentence they belong to.
**Removed.** The hero, the button row, the card grid, the share button row (one link remains), all decoration. The home page is a short document, not a landing page.

- **Palette.** page #FFFFFF, text #1D1D1F, secondary #6E6E73, link #0B57D0 (only color), hairline #E3E3E6
- **Type.** -apple-system / Inter / system sans. Title 40px/1.15 weight 650. Body 19px/1.65, measure 62ch. Notes 14px/1.5 secondary. Section labels 12px uppercase tracking .08em.
- **Layout.** Three tracks at desktop: 200px rail, 620px text, 240px notes, 48px gaps. Rail is sticky and lists headings. At mobile, notes collapse into numbered footnotes under the paragraph, rail becomes a single “Contents” line.
- **Motion.** Hovering a note underlines the sentence it points at (120ms). Nothing else.

| State | PNG |
|-------|-----|
| Home | [home-desktop.png](./png/03-marginalia/home-desktop.png) |
| Guide entry | [entry-desktop.png](./png/03-marginalia/entry-desktop.png) |
| Search and browse | [browse-desktop.png](./png/03-marginalia/browse-desktop.png) |
| Home, 390px | [home-mobile.png](./png/03-marginalia/home-mobile.png) |
| Entry, 390px | [entry-mobile.png](./png/03-marginalia/entry-mobile.png) |
| Browse, 390px | [browse-mobile.png](./png/03-marginalia/browse-mobile.png) |
| Empty (no match) | [state-empty.png](./png/03-marginalia/state-empty.png) |
| Loading (writing an entry) | [state-loading.png](./png/03-marginalia/state-loading.png) |
| Error (records unreachable) | [state-error.png](./png/03-marginalia/state-error.png) |
| Long title | [state-long-title.png](./png/03-marginalia/state-long-title.png) |
| Error, 390px | [state-error-mobile.png](./png/03-marginalia/state-error-mobile.png) |

### 04 Blocks

**Idea.** Poster, not page. Flat primary color fields and one very large word. Each entry gets its own color the first time it is written and keeps it forever.
**Removed.** Cards, borders, shadows, rounded corners, icons, the logo, the teal. Text sits straight on color, so there is no container to style.

- **Palette.** yellow #FFD400, red #E63312, blue #0A3FB5, green #1F9D55, pink #FF8FA3, ink #111111, white #FFFFFF. Text is ink on yellow/white/pink, white on the rest. Entry color = palette[hash(slug) % 7].
- **Type.** Arial Black / Helvetica Neue Heavy for display (home word 180px/.85, entry title 120px/.9, tile title 44px/1), Helvetica Neue regular 18px/1.55 for body. Tracking -0.04em on display.
- **Layout.** Edge to edge, no gutters between blocks (0px), 32px inner padding. Home: 7/12 yellow field and 5/12 blue field, then tiles in a 4-up row of varying widths. No radius.
- **Motion.** Tiles swap color pair on hover (0ms). Entry header color wipes in from left, 200ms.

| State | PNG |
|-------|-----|
| Home | [home-desktop.png](./png/04-blocks/home-desktop.png) |
| Guide entry | [entry-desktop.png](./png/04-blocks/entry-desktop.png) |
| Search and browse | [browse-desktop.png](./png/04-blocks/browse-desktop.png) |
| Home, 390px | [home-mobile.png](./png/04-blocks/home-mobile.png) |
| Entry, 390px | [entry-mobile.png](./png/04-blocks/entry-mobile.png) |
| Browse, 390px | [browse-mobile.png](./png/04-blocks/browse-mobile.png) |
| Empty (no match) | [state-empty.png](./png/04-blocks/state-empty.png) |
| Loading (writing an entry) | [state-loading.png](./png/04-blocks/state-loading.png) |
| Error (records unreachable) | [state-error.png](./png/04-blocks/state-error.png) |
| Long title | [state-long-title.png](./png/04-blocks/state-long-title.png) |
| Error, 390px | [state-error-mobile.png](./png/04-blocks/state-error-mobile.png) |

### 05 Chart

**Idea.** The Guide as a drawing. Cyanotype blue, white linework, every entry a numbered point on a time chart and every page signed with a title block.
**Removed.** The black background and teal glow, cards, buttons (actions are boxed labels), centered layout, the logo. Navigation is the chart itself.

- **Palette.** cyanotype #123E8C, grid #FFFFFF at 14% opacity, line and text #EAF2FF, dim #9DB8E8, one highlight: paper white fill on the selected point. No accent hue.
- **Type.** Menlo for labels and numbers (12–14px, uppercase, tracking .1em), Helvetica Neue Light for titles (64px/1, weight 300) and body (18px/1.6).
- **Layout.** 40px grid overlay across the page. 1px white frame inset 24px from the edge. Title block 360x120 bottom-right with Entry, Date, Reads, Drawn by. Chart: x = age (log), points staggered vertically.
- **Motion.** Points draw in left to right, 300ms each, 40ms stagger. Reduced motion: static.

| State | PNG |
|-------|-----|
| Home | [home-desktop.png](./png/05-chart/home-desktop.png) |
| Guide entry | [entry-desktop.png](./png/05-chart/entry-desktop.png) |
| Search and browse | [browse-desktop.png](./png/05-chart/browse-desktop.png) |
| Home, 390px | [home-mobile.png](./png/05-chart/home-mobile.png) |
| Entry, 390px | [entry-mobile.png](./png/05-chart/entry-mobile.png) |
| Browse, 390px | [browse-mobile.png](./png/05-chart/browse-mobile.png) |
| Empty (no match) | [state-empty.png](./png/05-chart/state-empty.png) |
| Loading (writing an entry) | [state-loading.png](./png/05-chart/state-loading.png) |
| Error (records unreachable) | [state-error.png](./png/05-chart/state-error.png) |
| Long title | [state-long-title.png](./png/05-chart/state-long-title.png) |
| Error, 390px | [state-error-mobile.png](./png/05-chart/state-error-mobile.png) |

### 06 Manual

**Idea.** Every entry is a man page. One monospaced column on white paper, with NAME, DESCRIPTION and SEE ALSO. It reads like documentation because the Guide pretends to be documentation.
**Removed.** Everything that isn't a heading, a line of text or a link. No logo, no buttons, no color, no dark mode, no containers. Navigation is a line of words at the top.

- **Palette.** paper #FFFFFF, ink #000000, dim #666666, links underlined in ink. One inverse bar (ink on paper swapped) for the page header and the primary action. No accent color.
- **Type.** SF Mono / Menlo / Courier New, 16px/1.5 everywhere, headings the same size in uppercase. Column fixed at 80ch (about 700px).
- **Layout.** Single column 80ch centered at desktop, full width with 16px padding on mobile. Sections separated by one blank line. Header line: ENTRY(1) left, GUIDE MANUAL center, ENTRY(1) right.
- **Motion.** A blinking block caret in the search prompt, 1s steps. Nothing else.

| State | PNG |
|-------|-----|
| Home | [home-desktop.png](./png/06-manual/home-desktop.png) |
| Guide entry | [entry-desktop.png](./png/06-manual/entry-desktop.png) |
| Search and browse | [browse-desktop.png](./png/06-manual/browse-desktop.png) |
| Home, 390px | [home-mobile.png](./png/06-manual/home-mobile.png) |
| Entry, 390px | [entry-mobile.png](./png/06-manual/entry-mobile.png) |
| Browse, 390px | [browse-mobile.png](./png/06-manual/browse-mobile.png) |
| Empty (no match) | [state-empty.png](./png/06-manual/state-empty.png) |
| Loading (writing an entry) | [state-loading.png](./png/06-manual/state-loading.png) |
| Error (records unreachable) | [state-error.png](./png/06-manual/state-error.png) |
| Long title | [state-long-title.png](./png/06-manual/state-long-title.png) |
| Error, 390px | [state-error-mobile.png](./png/06-manual/state-error-mobile.png) |

## Cross-direction rules (all six)

- One primary action per screen. Home: search. Entry: read (then one continue link). Browse: pick a row. Empty and error: one button.
- The nav keeps four words: The Guide, Popular, Index, About. "Submit Entry" and "Travel Guide" buttons leave the home page.
- Focus ring: 2px, ink or paper contrast color, 2px offset. Targets at least 44px tall on mobile. Contrast at least 4.5:1 for body text in every palette (checked by eye here, to be verified with a tool before build).
- Reduced motion: every animation listed above is disabled.

## Regenerating

`node docs/design/redesign/_build/build.mjs && node docs/design/redesign/_build/readme.mjs` rewrites the HTML, PNGs, `index.html` and this README. It needs Playwright resolvable from Node.

## Decision needed

Which direction (or which mix) goes forward. DRI for the redesign build once picked: Lead Designer for the spec, a Frontend Engineer for the build. Not started.
