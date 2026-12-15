# UI And Accessibility Conventions

The site should feel like a research notebook on paper: quiet, technical, readable, and consistent, without a heavy UI framework. The visual language was set in the Atelier redesign (`docs/plans/2026-10-03-atelier-redesign.md`); this file is the working rulebook for it.

## Shared Rules

- Prefer readable contrast over decorative colour. One accent colour; everything else is ink, paper, and rules.
- Use existing local SVG icon patterns before adding an icon dependency.
- Keep routes and content visible; do not replace useful content with marketing sections.
- Do not use UI copy for internal policy language. Every UI string lives in `src/i18n/ui.ts` (ko/jp/en).
- Never render a stored id (venue, acceptance status, honor, topic) straight into the page; go through the display helpers.

## Content First

Adopted 2026-10-23 (owner decision), after a hero slider and a poster masthead were both built and removed. Design starts from the content a page actually has, and every page leads with it.

1. **Content comes first.** On list and hub pages the order under the site header is: the page label (`.subpage-intro` with the `<h1>` as `.eyebrow`, as on `/research/`), the page's own navigation if it has any (tabs, filter), then content. No hero, masthead, poster, banner or intro section sits above the content.
2. **Every visible element carries content**: an item, a fact about it (date, kind, source, state, count), or a way to reach it. Purely decorative layers are not added to list, hub or reading pages. Generated visuals are allowed only where they stand in for missing content (a thumbnail without an image).
3. **The largest type is the thing being read**: an item title, a post title. Never a section name, a page label or chrome.
4. **A view explains itself through its content.** Labels on items (a verdict stamp, a source-language chip) say what they mean. If a view needs a paragraph to be understood, redesign the view instead of adding the paragraph.
5. **Empty is shown as empty**: one quiet line, never placeholder or sample content (see *Placeholder Content Is Unpublished* in `docs/decisions/site-structure.md`).
6. **Chrome is small and the same everywhere.** Page labels, tabs and filters look and sit the same in every section, so moving between 글, 탐색, 라이브러리, 논문 and 읽을거리 changes the content, not the frame.

## Tokens

All colours come from `src/styles/tokens.css`; fonts, the frame (`--content-max`, `--gutter`) and the article geometry (`--measure`, `--rail`) live there too. The values are those of the personal site's Direction D, so the two sites read as one: [`docs/decisions/design-language-d.md`](../decisions/design-language-d.md).

| Token | Use |
|---|---|
| `--paper`, `--paper-light`, `--paper-deep` | Page background, raised surface, inset/code/box surface |
| `--ink` | Body text and headings |
| `--secondary` | Informative secondary text (descriptions, meta labels). Meets 4.5:1 in both themes |
| `--faint` | Decoration only (about 3:1 on light paper); never for text that carries information |
| `--rule`, `--rule-strong` | Row separators / section rules and input underlines |
| `--accent` | "You are here": the current section in the header, the current heading in the table of contents, reading progress, the focus ring. Not a link colour: links are `--ink` with an underline. Light value is darkened for AA text contrast |
| `--state-reviewed`, `--state-reading`, `--state-success`, `--state-error` | Status chips and form feedback |
| `--stage`, `--stage-ink`, `--stage-muted` | The always-dark surface (deck frames) |
| `--area-design`, `--area-code`, `--area-ai`, `--area-dataviz`, `--area-learning`, `--area-creative`, `--area-other` | Area tints: identity marks for the Library's 분야 (see below) |
| `--lift-shadow` | The soft shadow of a lifted card (hover system below) |

- Light values are on `:root`; dark values are on `html.dark`. Always key theme colours on `html.dark`, never on `body.light-theme` / `body.dark-theme` (those are added after first paint and flash the wrong theme).
- Use tokens, not `dark:` variants: a token already follows the theme. Tailwind utilities map to the tokens (`text-ink`, `text-secondary`, `border-rule`, `bg-paper-deep`, `text-accent`).
- No hard-coded hex/rgb colours and no Tailwind palette classes (`slate-*`, `orange-*`) in `.astro` or `.css`. Exceptions: the `theme-color` meta tags in `BaseHead` (cannot read CSS variables), KaTeX and Shiki's own output, and third-party widgets (Giscus, Pagefind, which we theme through their variables).

## Area tints

The Library's 분야 (design, code, AI engineering, data visualization, learning, creative, other) each have one muted, mid-saturation tint (`--area-*` in `tokens.css`, light on `:root`, dark on `html.dark`), every one at least 3:1 against `--paper` for non-text use. **They are identity marks only**: the tab icon of the area and the monogram tile on its cards and on an item page without an image (the tile is 20% of the tint mixed into the card with a 1px tint border; the letter stays `--ink`). Never use a tint for text, for state (reviewed, error, queue), or anywhere beyond those two marks; the accent stays the one accent and text stays ink or secondary. A new 분야 needs a `tint` in `src/data/libraryAreas.ts` and a token pair.

## Type Scale

| Role | Font | Size |
|---|---|---|
| Article title (h1) | sans 700, line-height 1.14 (1.24 ko, 1.28 jp), letter-spacing -0.022em, natural wrapping (`keep-all` for ko) | `clamp(1.75rem, 1.15rem + 2.2vw, 2.875rem)` in `prose.css`. |
| Section heading (`.column-heading h2`) | sans 700 | 22px |
| List/card title | sans 700 | 19-23px |
| Lead paragraph (`.article-lead`) | sans 400, capped at `--measure` | `clamp(1.0625rem, 0.95rem + 0.6vw, 1.3rem)`, `--secondary` |
| Prose body | sans (the system stack: Helvetica Neue, Apple SD Gothic Neo, Hiragino Sans, then Noto and Malgun Gothic) | 18px / 1.8 (ko, jp), 20px / 1.7 (en); 17px and 18px up to 720px (`--prose-size`, set with `--measure`). |
| Eyebrow, meta, chips | mono (`ui-monospace`, SF Mono), uppercase, 0.09em tracking | **min 11px** |
| Secondary description | sans | **min 13px** |

- One family. Headings are the body's sans set bold (`--font-display` is an alias of `--font-sans`), labels are mono. No font file is fetched: the stacks are system fonts, the same as the personal site.
- Never go below **11px** for mono labels or **13px** for secondary sans text.
- On viewports up to 720px the root font size is 18px (`global.css`), so rem-based sizes grow slightly on phones; do not fight it with px values.

## Article Reading Layout

- Blog posts and draft previews share one `.editorial-grid`. From 1180px it has two columns: a 200px rail (`--rail`) and the content column. The rail holds the post's facts beside the title, then the table of contents, which stays in view. The title, lead, cover, section headings and prose share the content column's inline start. Below 1180px there is one column, the facts follow the lead, and the table of contents is a closed disclosure above the text. Related reading follows the text at every width.
- The blog header title is the largest. The first body H1, top-level H2s and H3s step down in size. Headings keep their authored markup and anchor IDs.
- **Text stays on the measure; everything else may be wider.** `.prose > *` is capped at `--measure` (800px at 18px for Korean and Japanese: about 44 characters of Hangul a line; 720px at 20px for English: about 76). The measure and `--prose-size` are changed together, never one alone; the evidence is in [design-language-d.md](../decisions/design-language-d.md#refinement-2026-12-13-reading-width-and-visual-discovery). Code blocks, tables (`.table-scroll`) and display equations take the width their content needs, from the measure up to the whole content column (1072px at most), then scroll inside their own box. A picture standing alone in a paragraph, a `figure`, and `.editorial-wide` may use the whole column. On phones a code block runs to both screen edges. Do not widen running text, and do not cap a new wide element at the measure: add it to the wide list in `prose.css`.
- Tables are wrapped in `<div class="table-scroll" tabindex="0" role="group">` at build time (`src/utils/rehype-scrollable-tables.mjs`) so a wide table scrolls by keyboard and the page never does.
- When changing the article frame, compare the title, lead, and first prose paragraph in Blog Devlog 11 at 375px and 1440px. Their left edges should agree within 1 CSS px. Check a code-heavy post (LLM Serving Service 02) and a table-heavy one (Santander 01) when changing the wide rules, and Chat System when changing cover or wide-figure sizing. `npm run ui:validate` enforces the shared grid structure.
- A post in a series with two or more parts carries a series strip under its tags (name, position, one mark for each part) and the whole route above the previous and next links ([`SeriesRoute`](../../src/components/series/SeriesRoute.astro)). The stop being read is the only accent on either.
- Line breaking, tracking and font fallback order are set for each language (`tokens.css`, `global.css`, `prose.css`): Korean breaks between words with -0.01em tracking; Japanese has a 40em measure, strict rules, `text-autospace`, and phrase breaks (`auto-phrase`) for short text only; English hyphenates on phones only. Paragraphs use `text-wrap: pretty`, headings `balance`. Never slant Hangul or kana: emphasis in CJK is weight 600. Check a Japanese post (Hanashi App 01) as well as a Korean and an English one when changing any of these.
- Mark English phrases in mixed-language prose with `<span lang="en">` when they need English pronunciation and hyphenation. Use `<wbr />` at a natural break in a long word when the browser needs an additional break opportunity.
- `prose.css` owns the shared header and content styling for blog posts and academic reviews. `editorial.css` owns the blog and draft grid and reading width. Check both consumers when changing a shared selector.

## Motion And Hover

One easing family and one duration scale, defined in `tokens.css`. Use these and nothing else: no one-off `160ms ease`.

| Token | Value | Use |
|---|---|---|
| `--ease-standard` | `cubic-bezier(.2, 0, 0, 1)` | Default: colour, opacity, fades, zooms |
| `--ease-out` | `cubic-bezier(.16, 1, .3, 1)` | Long decelerations: reveals, rises |
| `--ease-spring` | `cubic-bezier(.34, 1.4, .64, 1)` | Small overshoot: hover lifts, arrows, pills |
| `--dur-1` | 120ms | Press |
| `--dur-2` | 200ms | Hover colour, small state |
| `--dur-3` | 360ms | Hover lift, popovers |
| `--dur-4` | 700ms | Thumbnail zoom, long fades |
| `--dur-5` | 1100ms | Long reveals |

- The site does not move on its own (the home-page hero was removed on 2026-10-23, the Library hero the same day; only the footer cat moves unprompted, `docs/decisions/creative-direction.md`). Everything else moves because the reader did.
- The global `prefers-reduced-motion: reduce` rule in `global.css` turns every transition and animation off. Write animated states so that "no animation" is the resting state (keyframes with only a `from`), and nothing may depend on `animationend` for correctness.
- **Hover system** (`global.css`, "Hover system"; pointer devices only under `@media (hover: hover)`, keyboard `:focus-visible` gets the same treatment):
  - Editorial rows (`.entry`, home post / brief / review rows): a `--paper-light` plate bleeds 0.75rem past the column (a pseudo-element, so the row's own rule keeps its width), the thumbnail zooms to 1.04 inside its frame, the title turns accent, a trailing `.entry-arrow` nudges 3px.
  - Cards (`.knowledge-item`, `.library-card`, and the Library's `.resource-card`, which keeps its border at rest): lift `translateY(-2px)` with `--ease-spring`, border to `--rule-strong`, `--lift-shadow`; pressed `scale(.995)`. The padding and 1px border are reserved in every state (compensated by a negative margin), so nothing shifts.
  - No hover effect may change layout or text wrapping.

## Lists, Not Cards

- Present collections as **rule-separated rows** (`.rule-list`, `.writing-entry`, `.paper-reading-list` rows): 1px `--rule` between rows, no resting shadows, no rounded card surfaces. The title turns `--accent` on hover.
- Grids: the pick-section `.knowledge-item` grid (4 columns at 1100px+, 2 at 640px+, 1 below; items sit unboxed at rest, the 1px border and `--lift-shadow` appear only on hover or keyboard focus) and the Library's `.resource-card` grid (3 / 2 / 1 columns at 820 / 560px, in the 980px frame; boxed at rest: `--paper-light`, 1px `--rule`, 6px radius; the same lift on hover; see `docs/features/library-page.md`).
- Page headers use `.subpage-intro` (eyebrow + one line, 14px bottom padding; the blog index is the eyebrow alone); section heads use `.column-heading` (serif title, mono link on the right, `--rule-strong` underline). Empty sections either do not render or show a single `.empty-line`.
- Shared Library/Research row, tab, and grid styles live in `LibraryPageStyles.astro`; list rows in `src/styles/lists.css`.

## Chips

- `.chip`: 1px `--rule` box with square corners, mono 11px, uppercase, `--secondary`. Use for category, tags, topics, tier, freshness. Nothing on the site has rounded corners except true circles (`border-radius: 50%`).
- `.state-chip--reviewed`, `--reading`, `--recommended`, `--queue` tint a chip for paper state. Meaning is carried by the text label, never by colour alone.
- Button-like controls opt in explicitly: `.btn-text` (mono label + underline) or `.btn-pill` (chip-shaped). Plain `<button>` has no styling by default (Tailwind preflight); do not reintroduce a global button style.

## Focus And Keyboard

Every page using the shared header should expose:

- a visible skip link to `#main-content` (`.skip-link`, first focusable element)
- one main landmark with `id="main-content"`, carrying `atelier-page` (hubs and lists) or `article-page` (posts and reviews)
- visible `:focus-visible` outlines on links, buttons, inputs, selects, summaries, and textareas (2px `--accent`, 4px offset, defined once in `global.css`)

Icon-only buttons must have an accessible label. Interactive targets (header actions, tabs, pagination) are at least 40px tall. `prefers-reduced-motion: reduce` turns transitions and animations off globally.

## Actions And Links

- Use clear action labels such as "Open resource", "Open post", or "Back to Library".
- External links that open a new tab must use `rel="noopener noreferrer"` and show the `↗` marker.
- Do not make disabled-looking rows active links.

## Thumbnails

- Posts: `heroImage` through `getResponsivePublicImage()` when present, otherwise the original default `/images/blank.png`. List thumbnails are 126x84 (72x48 below 640px), square-cornered, `object-fit: cover`.
- Picks and feeds: `art/ResourceVisual` (plot, archive, mechanism, bars, blocks, sphere). Each pick `kind` owns a variant family.
- The variant is chosen by a **hash of a stable id** (`pickVariant()` in `src/utils/display.ts`: pick slug), never by list index, so the same item shows the same picture on every page and every deploy.
- Generated art is decorative: `aria-hidden="true"`, `data-pagefind-ignore`, no JavaScript, no motion.

## Lines and links

- One boundary, one line: a section heading rule is the top edge of its list, rows are separated by `border-top` on every row but the first (`.rule-list > * + *`), and there is no outer line below the last row. Check by measuring adjacent `border-top`/`border-bottom` in the browser, not by eye.
- A fully linked row or title needs no button-style "view / open ↗" link. Section-level links are one quiet mono text link (`.text-link`, no arrow). `↗` appears only on external links in prose.
- Every page ends with `SiteFooter`: the sections again, search, RSS, the portfolio (when `PUBLIC_PORTFOLIO_URL` is set), GitHub, LinkedIn and the analytics setting. Pages keep `5rem` of bottom padding above it.

## Responsive

- Breakpoints: **540 / 800 / 1100px**, and **1180px** for the article rail. Supporting values: 640px (list thumbnail size step), 720px (root font size) and 540px (the header tightens and hides the word beside the search icon). The header is two rows at 1100px and below. The frame is `min(100% - 2 * --gutter, --content-max)` everywhere, header included, with `--gutter: clamp(16px, 4.2vw, 60px)`.
- **The header shows every section at every width; there is no menu button.** Sections come from `src/utils/site-nav.ts`. The current one carries `aria-current` and a 3px accent rule. After a hairline comes the link to the portfolio. On the right: search, the three languages (a language the page does not exist in is struck through and is not a link), and the theme switch. At 1100px and below the header is two rows, and only the row of sections stays in view while scrolling. On a phone the Korean row fits a 390px screen; a longer row (Japanese, English, or any language at 320px) scrolls sideways and opens on the current section.
- Mobile side gutters are 16px (`.page-frame`); no horizontal scroll at 375px.
- Controls wrap instead of shrinking text until unreadable. Avoid viewport-width font scaling except the article title `clamp()`.
- Avoid horizontal overflow in rows, chips, and action rows.

## Validation

Run:

```sh
npm run ui:validate
npm run build
npm run ui:validate
```

The validator checks the shared skip link, key main landmarks, focus styles, and generated output when build artifacts exist. For visual changes also check light and dark at 1440 and 375px.

## Floating controls

All floating controls are `position: fixed`, paper-coloured with a 1px `--rule-strong` border (no blur, no shadow), and draggable with pointer events (`src/utils/floating.ts`: 4px click threshold, a drag swallows the click that follows it (a document-level capture listener, so outside-click handlers never see it either; move/up are tracked on the document, and pointer capture is deliberately not used because it retargets the click away from a wrapper's inner button), clamped to the viewport and below the sticky header, position kept in `sessionStorage`). Popovers open under their trigger on the side with room.

| Control | Default position | z-index | Where |
|---|---|---|---|
| Back to top + progress (`ReadingControls`) | bottom right | 90 (progress line 101) | posts, reviews, after 400px |
| Filter (`BlogFilterBar`) | right edge of the frame, `header-height + 14px`; bottom-left below 640px (panel = bottom sheet) | 90 (panel 95) | blog index |

Controls sit below the sticky header (z-index 100). The language switch and the table of contents are no longer floating controls: they are in the header and in the article's rail. Do not add a third control without checking these positions.
