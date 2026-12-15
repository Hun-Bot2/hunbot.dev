# hun-bot.dev Code Map

See [repository rules](../../AGENTS.md) and the [documentation index](../README.md). Confirm current routes, exports, and data contracts in source before relying on this map.

---

## Stack at a Glance

| Layer | Technology |
|---|---|
| Framework | Astro 5 (static pages with an on-demand view-count API) |
| Adapter | `@astrojs/vercel` (serverless) |
| Content | MDX via `@astrojs/mdx`, Astro Content Collections |
| Styling | Tailwind CSS + Direction D tokens (`src/styles/tokens.css`), shared with the portfolio |
| Search | Pagefind (static, runs after `astro build`) |
| Math | `remark-math` + `rehype-katex` |
| Comments | Giscus (client-side, GitHub Discussions) |
| Analytics | GoatCounter + Google Analytics |
| View counts | Upstash Redis via serverless API route |
| Fonts | Google Fonts (per-language), KaTeX (jsDelivr) |
| Deployment | Vercel (CI from GitHub) |

**Language:** TypeScript everywhere except `rss.xml.js` and public scripts.

---

## Repo Layout

```
hun-bot-blog/
├── src/
│   ├── components/         # Astro components (UI building blocks)
│   ├── content/            # All MDX/Markdown content + schemas
│   ├── data/               # Static data files (TS)
│   ├── i18n/               # Translation strings
│   ├── layouts/            # Page-level layout wrappers
│   ├── pages/              # Astro routes
│   ├── styles/             # Tokens + shared CSS (tokens/global/prose/lists/art/academic-review)
│   └── utils/              # Pure helper functions
├── public/                 # Static assets (images, scripts, fonts)
├── contracts/              # research-os/: Research OS wire+storage contract (inert); public-artifact/: Hun-Bot-owned public artifact contract
├── docs/                   # Project documentation
│   ├── architecture/       # System architecture and deps
│   ├── content/            # Content ops workflows
│   ├── decisions/          # ADRs (security, monetization, etc.)
│   ├── features/           # Feature-level docs (search, library, etc.)
│   └── ops/                # Operational guides (CSP, SEO, perf, etc.)
├── AGENTS.md               # AI agent rules and constraints
├── CLAUDE.md               # Claude entry point for shared repository rules
├── astro.config.mjs        # Astro config (integrations, i18n, image)
├── vercel.json             # Security headers, deployment config
└── tailwind.config.mjs     # Tailwind config
```

---

## Content Collections (`src/content/`)

Defined in `src/content.config.ts`. Each collection has a Zod schema — check it before adding frontmatter fields.

| Collection | Glob base | Purpose |
|---|---|---|
| `blog` | `src/content/blog/**/*.{md,mdx}` | Blog posts in ko/jp/en |
| `resources` | `src/content/resources/**` | Curated external links (Library) |
| `papers` | `src/content/papers/**` | AI paper cards (Research hub study log) |
| `topics` | `src/content/topics/**` | Library topic definitions + Discover taxonomy nodes |
| `academicReviews` | `src/content/academic-reviews/**` | Structured paper review posts |
| `picks` | `src/content/picks/**/*.{md,mdx}` | Hand-curated Library "picks" (tools/SKILLs/sites the owner actually uses) |
| `explainers` | `src/content/explainers/**/*.{md,mdx}` | Bot-drafted, owner-approved Korean commentary on one external paper or article (Reading 해설 view, on-site detail page) |
| `signals` | `src/content/signals/**/*.{md,mdx}` | One item that passed the owner's filter, with a verdict (확인함 / 의심 / 해볼 것) and why it was kept (Reading 신호 view) |
| `itemNotes` | `src/content/item-notes/**/*.md` | The owner's own note about one 자료 item (YAML frontmatter `about`, `writtenAt`, `updatedAt?`, `draft`, `tags`; body = the note). Kept apart from `resources`; a note (or a pick with a non-empty body) is what gives an item its page |
| `weeklyNotes` | `src/content/weekly-notes/**/*.{md,mdx}` | The owner's weekly conclusions, last week's questions answered, questions carried forward (Reading 주간 노트 view; web + RSS only) |

> **Site structure (2026-09-26):** `hun-bot.dev` has three public surfaces, one per Research OS loop stage (`docs/decisions/site-structure.md`) — Writing (`/{lang}/blog/`), Research (`/{lang}/research/`, paper study log + reviews + learning paths + topics), and Library (`/{lang}/library/`, curated references only — no papers). `papers` gained `studiedAt` (`YYYY-MM-DD` or `null`; C4's dated "I studied this" statement, distinct from the private, mutable `readingState`). `academicReviews` gained `draft` (default `false`, same rule as `blog.draft` — filter through `getPublishedAcademicReviews()` in `src/utils/academic-review-routing.ts`, never re-check `!data.draft` yourself) and optional `paperId` (a `papers` entry `id`). `blog` gained optional `papers: string[]` (`papers` entry ids the post is about). Both link fields are declared on the *later* artifact and derived on the paper card — a paper card never lists its own reviews or posts (`src/utils/research.ts`: `getReviewForPaper()`, `getPostsForPaper()`). Reference existence is checked by `scripts/validate-academic-reviews.mjs` and `scripts/validate-blog-content.mjs`, not Zod. The `ai-papers` Library section is retired; `librarySections` in `src/utils/library.ts` no longer has a `'papers'` kind.
>
> **Fourth surface (2026-10-23c, supersedes "three public surfaces" above):** 읽을거리 (`/{lang}/reading/`) is a fourth surface holding 해설 (the front page), 신호 and 주간 노트, moved out of the Library; the Library is the curated 자료 list only (a card grid under category tabs). The nav is 글 / 논문 / 읽을거리 / 라이브러리 / 탐색; the Research surface is *labelled* 논문 (`nav.research`, `research.title`) but its URLs stay `/{lang}/research/`. Old `/library/{explainers,signals,weekly}…` URLs 301 to `/reading/…` (`vercel.json`). Record: `docs/decisions/site-structure.md` Revision 2026-10-23c.

> **Explainers collection (2026-10-22):** `explainers` is JSON-frontmatter like `resources`/`papers`, and its schema is an **allowlist** (`id`, `title`, `dek`, `canonicalLanguage` `ko`-only, `publishedAt`/`updatedAt`, `source { name, url, language ko|en|ja, kind paper|article }`, optional `ids { doi?, arxiv? }`, `authorship` enum `['bot']`, `review` (the shared `reviewMeta`), `tags`, optional `image`). Published means `review.status === 'approved'`, which a refine ties to `review.humanReviewed === true` and a `reviewedAt` date; filter through `getPublishedExplainers()` in `src/utils/explainers.ts`, never inline. Quotes from the source, model names/costs/token counts, verification-check results and private signals are never valid fields — `scripts/validate-explainers.mjs` (`npm run explainers:validate`, part of `content:validate`) rejects them by name; `contracts/research-os/` is deliberately not edited (it is vendored by the private repository). An explainer is never merged with a `papers` card: the detail page links to the card only when a DOI/arXiv id matches (`findPaperForExplainer()`), never by title. The two `fixture-*` entries are `review.status: "draft"` with a `TEMP:` title. Full spec: `docs/features/explainers.md`; decisions: `docs/decisions/site-structure.md` Revision 2026-10-22. Revision 2026-10-23 adds optional `claims` (max 8 `{ claim, judgement agree|doubt|unverified, check }`, rendered as the claims ledger after the body) and `signals` (lineage: ids of the Library signals it grew out of); an object-valued `signals` is still rejected as the private scores.

> **Signals and weekly notes (2026-10-23):** both are JSON-frontmatter allowlist collections like `explainers`, published only when `review.status === 'approved'` with `humanReviewed: true` and a `reviewedAt` date (`isPublishedRecord()` / `getPublishedSignals()` in `src/utils/signals.ts`, `getPublishedWeeklyNotes()` in `src/utils/weekly.ts`; never filter inline). `signals`: `id`, `title`, `url`, `source { name, language ko|en|ja, kind paper|article|release|post }`, `sourceDate`, `keptAt`, `verdict confirmed|doubt|try`, `why` (one line, max 200), `authorship bot|owner`, `review`, `tags`; the optional body is a short note. **Where a signal led is never stored on it**: explainers and blog posts declare `signals: string[]` (ids), the row derives "→ 해설 / → 글" links via `getSignalLineage()` and withholds unpublished ones; `scripts/validate-signals.mjs` rejects lineage fields by name, and `validate-explainers.mjs` / `validate-blog-content.mjs` check that a declared id exists. `weeklyNotes`: `issue` (positive integer = file name), `title`, `dek`, `weekOf` (a Monday), `publishedAt`, `resolved [{ question, outcome }]`, `openQuestions`, `authorship`, `review`, `tags`; body = the conclusions; the week's signals are derived from `keptAt` (`getSignalsForWeek()`), never listed. Forbidden-field names are shared in `scripts/lib/forbidden-fields.mjs`. The Library has four views (신호 / 해설 / 주간 노트 / 자료), a view with nothing published has no tab and no route, and `signals`/`explainers`/`weekly` are reserved slugs (`validate-picks.mjs`). Fixtures: `fixture-*` signals, weekly note `1.md`, `fixture-en-paper` claims, all `draft` with `TEMP:` titles. Full spec: `docs/features/signals-and-weekly.md`; decisions: `docs/decisions/site-structure.md` Revision 2026-10-23.

> **Picks collection:** `picks` is the one content collection with plain YAML frontmatter (`resources`/`papers`/`topics` use JSON frontmatter) — fields are `title`, `url`, optional `repo` (`owner/name`), `section` (`src/data/librarySections.ts` slug), `kind` (`src/data/libraryPolicy.ts`, e.g. `skill`/`tool`/`site`/`reference`), optional manual `tier`, optional `createdAt`, required `addedAt`/`checkedAt` (`YYYY-MM-DD`, quoted or unquoted), and `draft` (default `false`). The Markdown body is a short owner-written note — picks are hand-curated, live outside the research-os projection (no `itemId`, no review/provenance machinery), and a pick's `url` must never duplicate a `resources` entry's `url`/`repoUrl`. `src/utils/picks.ts` derives tier/freshness/star-count display from `src/data/popularity.json`. Three npm scripts manage the collection: `npm run picks:refresh` (refreshes `popularity.json` from the GitHub API), `npm run picks:check -- <slug>` (bumps a pick's `checkedAt` to today), and `npm run picks:validate` (part of `content:validate`).
>
> **Topic taxonomy lifecycle:** beyond the original Library fields, each topic carries `parent` (a topic id, or `null` — `null` is what makes a node a domain; nesting is not limited to two levels), `order` (display weight within its parent, default `0`), `aliases` (previous ids that must keep resolving after a rename), and `mergedInto` (set alongside `status: "archived"` when a topic is merged into another). Nothing is ever deleted — rename adds an alias, merge sets `mergedInto`, retire sets `status: "archived"`; routes and item references keep resolving. All four fields are optional/defaulted, so existing topic files validate unchanged. Full lifecycle spec: `docs/decisions/discover-direction.md` §Taxonomy. Enforced by `scripts/validate-taxonomy.mjs` (`npm run taxonomy:validate`, part of `content:validate`), which rejects an unresolved `parent`, a `parent`/`mergedInto` cycle, duplicate topic ids, a duplicate or id-colliding alias, an archived topic with an active child, and a paper/resource whose topic reference isn't active or merged into an active topic. Topic reference resolution (a stored id, a uniquely-owned alias, or a bounded `mergedInto` chain to an active topic) is shared logic in `scripts/lib/topic-resolution.mjs` (`buildTopicIndex()`, `isResolvableTopicReference()`, `resolveToActiveTopicId()`), used by `scripts/validate-library.mjs`, `scripts/validate-learning-paths.mjs`, and the Research hub (`src/utils/research.ts`) so the validators and the site cannot silently disagree about what a valid topic reference is.

> **Item notes (2026-10-23b, amended 2026-10-25):** *every published 자료 item has a page* (`getPublishedItemPageIds()`); a **note** fills it and a page without one is noindex and not in the sitemap (this supersedes 2026-10-23b's "a page iff a note"). `npm run note:new -- <item-id>` (`scripts/new-item-note.mjs`) writes a draft note with a placeholder body (the validator accepts an empty body only while `draft: true`). A note is a published `itemNotes` entry (`about: "resource:<id>"` / `"pick:<slug>"`, resolving to an approved resource / non-draft pick) or a pick with a non-empty Markdown body (`buildItemNoteIndex()` in `src/utils/item-notes.ts` is the one definition; never re-derive it). `src/content/resources/**` is never edited and the item's delivered `summary` is shown as delivered. Guardrails (own words, no copied description — `validate-item-notes.mjs` rejects a 40+ character run of the summary —, the item page shows the item's own list preview image as delivered (owner decision 2026-10-25, not backed by `canRepublishAssets`), no other logos/screenshots, grounded criticism, original always linked, no affiliate links): `docs/content/item-notes.md`. `npm run item-notes:validate` is part of `content:validate`; `item` is a reserved Library slug. `itemNotes` also has `authorship` (`owner` default | `bot`), `sources` (≤8 http(s) URLs, required for `bot`) and `reviewedAt` (required for a non-draft `bot` note; `buildItemNoteIndex()` skips a bot note without it); a bot note is a labelled AI draft written from public sources ("Bot drafts" in `docs/content/item-notes.md`). Fixture: `fixture-openkb.md` (the draft pick), `draft: true` with a `TEMP:` line; `fixture-en-paper` explainer links to the resource's site so a backlink appears when previewed.

> **Paper identity and provenance (2026-09-14):** `papers` carries a canonical work identity separate from its projection id — `id` (URL-bearing, human-chosen) and `itemId` (`itm-` + 26-char lowercase Crockford-base32 ULID, opaque, minted once, the join key to the private Research OS item and every note anchored to it). The legacy single-enum `decision` field is removed; it conflated acceptance status, honor, presentation format, and provenance into one value and could not express "accepted **and** oral". It is replaced by `acceptanceStatus` (`accepted`/`rejected`/`preprint`/`unknown`, default `unknown`), `honors` (array, max 4, default `[]`, e.g. `oral`/`spotlight`), and `presentationFormat` (nullable, e.g. `poster`) — all three registry-backed by `src/data/paperVocabularies.ts`, never a Zod enum. `provenance` (`VERIFIED`/`RADAR`, default `RADAR`) is the one other closed Zod enum in this repository besides `depth`: it drives destructive TTL in the private Research OS, so it is never assignable by assertion — `VERIFIED` requires both `review.humanReviewed: true` and a `venue` that resolves to a registry id. `source.openReviewId`/`semanticScholarId`/`arxivId` are replaced by `source.externalIds`, a bounded list (max 12) of `{ scheme, value }` entries — a list, not a map, because one work can carry both a preprint DOI and a publisher DOI — with `scheme` cross-checked against `src/data/identifierSchemes.ts` and any `doi` entry checked for well-formedness. `signals.hasCode`/`hasProjectPage` are now nullable (default `null`, not `false` — "not yet checked" is never "no"); `signals.topicScore`/`sourceScore`/`usefulnessScore`/`freshnessScore`/`totalScore` are removed outright (ranking inputs, not observations; no replacement field). Full spec: `docs/decisions/research-item-identity.md`. All render sites (`src/pages/[lang]/library.astro`, `src/pages/[lang]/library/[section].astro`) must call the `getAcceptanceStatusDisplayName()`/`getHonorDisplayName()`/`getVenueDisplayName()` display helpers — never render a stored id straight into a pill.

### Blog Content Layout

```
src/content/blog/
├── ko/          # Korean posts (primary language)
│   ├── devlog/
│   ├── paper-review/
│   ├── product_thinking/
│   ├── technical_note/
│   ├── review/
│   ├── notes/
│   ├── personal_log/
│   ├── retrospective/
│   └── study/
├── jp/          # Japanese (translations of ko/)
└── en/          # English (translations of ko/)
```

### Blog Post Frontmatter Schema

```yaml
---
title: string           # required
description: string     # required
pubDate: YYYY-MM-DD     # required
updatedDate: YYYY-MM-DD # optional
heroImage: string       # optional, public path e.g. /images/...
tags: string[]          # optional
category: string        # optional, normalized by normalizeCategory()
series: string          # optional, groups posts into a series
seriesOrder: number     # optional, ordering within series
draft: boolean          # optional, default false — hides from site when true
kind: post | log        # optional, default post — a log is a short dated work note, listed without a cover
stage: notes | growing | settled  # optional — how finished the writing is; shown only when declared
papers: string[]        # optional, `papers` entry ids this post is about (-> `explains`)
informedBy: string[]    # optional, blog slugs (no lang prefix, e.g. devlog/local_llm/snl_llm_01) that informed this post (-> `informed`, an Explore lineage edge); declared on the later post, withheld while the other post is a draft; e.g. a study note lists the devlog it grew out of
signals: string[]       # optional, Library signal ids (src/content/signals/<id>.md) this post grew out of (lineage, declared on the later artifact; shown as "→ 글" on the signal row; withheld while the signal is unpublished)
---
```

> **Draft system:** `draft: true` removes a post from all listings, the sitemap, RSS, and its own detail page. Every route reads blog content through `getAllPosts()` — **no route may call `getCollection('blog')` at all**, and `scripts/validate-blog-content.mjs` fails the build if one does. The rule used to be the weaker "pass your own `!data.draft` predicate", which was wrong twice over: its substring test matched only the bare `getCollection('blog')` form and skipped any route that passed arguments, and a draft filter alone is not what *published* means. `sitemap.xml.ts` and both `rss.xml.js` routes therefore advertised 15 quality-gate-excluded posts as live URLs — 404s submitted to search engines, dead links in every feed. Fixed 2026-09-23: `getAllPosts()` is the single definition of published, because it is the only place that applies both the draft filter and the quality gate.
>
> **Frontmatter quality gate:** `getAllPosts()` also excludes a non-draft post when its frontmatter is unedited template content (`getFrontmatterIssues()` in `src/utils/blog.ts`) — a placeholder `description` (or one under 10 characters), `tags` containing `tag1`/`tag2`/`tag`, `category` exactly `'category'`, or `series` exactly `'series 이름'`/`'series name'` — or when it shares the same language, `title`, and `pubDate` as another post (always a copy-paste mistake, so every copy is excluded). A post is published only when it is not a draft **and** has no placeholder frontmatter. `scripts/validate-blog-content.mjs` reports every excluded file and reason as a warning, not a build failure.

---

## Route Architecture (`src/pages/`)

```
src/pages/
├── index.astro                          → redirects to /ko/
├── api/
│   └── views.ts                         → POST/GET view counts (prerender=false)
├── rss.xml.js                           → /rss.xml — site-wide feed across all languages, linked from BaseHead on every page
├── sitemap.xml.ts                       → custom XML sitemap
└── [lang]/
    ├── index.astro                      → /ko/, /jp/, /en/ (home)
    ├── search.astro                     → /ko/search/ (Pagefind UI)
    ├── rss.xml.js                       → /ko/rss.xml per-language feed
    ├── library.astro                    → /ko/library/ (the 자료 list only: page label + category tabs (분야, `AreaTabs`) + `.resource-card` grid in the 980px frame, 3/2/1 columns; resources + picks; each card links to its item page)
    ├── reading/
    │   ├── index.astro                  → /ko/reading/ (읽을거리 front page = 해설 view; always generated, empty line while nothing is published; jp/en = same Korean list, noindex, canonical to ko)
    │   ├── explainers/[slug].astro      → /ko/reading/explainers/{id}/ (split reader; published explainers only; jp/en = same Korean text, noindex, canonical to ko)
    │   ├── signals/index.astro          → /ko/reading/signals/ (신호 view: dated ledger with verdict stamps + verdict filter; only while a signal is published)
    │   ├── weekly/index.astro           → /ko/reading/weekly/ (주간 노트 index: large serif issue numerals; only while a note is published)
    │   ├── weekly/[issue].astro         → /ko/reading/weekly/{n}/ (two-page notebook spread + last questions + open questions + prev/next)
    │   └── weekly/rss.xml.js            → /ko/reading/weekly/rss.xml (weekly notes feed; web + RSS are the only delivery, no email)
    ├── explore.astro                    → /ko/explore/ (relationship map: the records with a declared link on a pannable, zoomable, window-wide canvas with its mode switch and search (top right) and zoom inside it, no frame; no page title row, legend or help text; reads only the public artifact contract)
    ├── paths.astro                      → /ko/paths/ (learning paths index)
    ├── research.astro                   → /ko/research/ (Research hub: study log, reviews, paths, decks card, featured topics)
    ├── blog/
    │   ├── index.astro                  → /ko/blog/ (all posts, year-grouped, client-side filters)
    │   ├── [...slug].astro              → /ko/blog/{slug}/ (post detail)
    │   ├── categories.astro             → /ko/blog/categories/
    │   └── categories/[category].astro  → /ko/blog/categories/{cat}/
    ├── library/
    │   ├── item/[id].astro              → /ko/library/item/{id}/ (the page of one 자료 item; generated for EVERY published item, id = resource id or pick slug; the owner's note fills it, a page without a note is noindex and out of the sitemap)
    │   └── [section].astro              → /ko/library/{section}/ (pick sections, slugs from src/data/librarySections.ts; /library/useful-feeds/ 301s to /library/)
    ├── paths/
    │   └── [path].astro                 → /ko/paths/{id}/
    ├── research/
    │   ├── decks.astro                  → /ko/research/decks/ (decks moved out of the Library)
    │   └── topics/
    │       └── [topic].astro            → /ko/research/topics/{topic}/ (only active topics with ≥1 linked paper)
    └── reviews/
        └── [...slug].astro              → /ko/reviews/{slug}/ (detail only — index retired, see /ko/research/)
```

**i18n config:** `defaultLocale: 'ko'`, `prefixDefaultLocale: false` in `astro.config.mjs` — but the site explicitly links to `/ko/...`. All route helpers prefix the language; do not assume Korean URLs are prefix-free.

---

## Utility Functions (`src/utils/`)

| File | Key exports | What it does |
|---|---|---|
| `blog.ts` | `getAllPosts()`, `filterPostsByLanguage()`, `getPostsByLanguage()`, `normalizeCategory()`, `getCategoryCounts()`, `getSeriesPosts()`, `estimateWordCount()` | All blog query/filter/sort logic. **Start here for any blog listing change.** `getAllPosts()` filters `draft: true`. |
| `blog-publishing.ts` | `selectPublishedPosts()`, `getFrontmatterIssues()`, `isPublishable()`, `excludeDuplicates()` | The definition of a *published* post, with no `astro:content` import so Node scripts share it. `blog.ts` re-exports it and `getAllPosts()` uses it. |
| `artifacts/` | `buildHunbotArtifactExport()`, `resolveArtifactDomain()` (`adapters.ts`); `validateArtifactExports()`, `checkSchemaMatchesVocabulary()` (`validate.ts`); types (`contract.ts`) | Public artifact contract (`contracts/public-artifact/`, design: `docs/plans/2026-10-03-explore-living-atlas.md` §2). Pure adapters map blog/reviews/papers/picks/resources to `<kind>:<id>` artifacts with an explicit resolved domain; declared links become `explains` relations; links to unpublished items are withheld. `relatedTo` and unverified bases are rejected by name. Checked by `npm run artifacts:validate` (part of `content:validate`); `npm run artifacts:print` dumps the normalized export. Explore reads the validated artifact set through `artifacts/load.ts`. |
| `blog-routing.ts` | `getBlogUrlFromPost()`, `getBlogUrlFromId()`, `getBlogSlugFromId()`, `getBlogLanguageFromId()` | Converts content IDs → localized URLs. **Only source of truth for post URLs.** |
| `academic-review-routing.ts` | `getAcademicReviewUrlFromId()`, `getPublishedAcademicReviews()` | Same as blog-routing but for `academicReviews`. `getPublishedAcademicReviews()` is the single "published" filter (`!data.draft`) — every route/listing/sitemap reads through it, never `!data.draft` inline. |
| `homepage.ts` | `getHomepageData()` | Aggregates recent posts + library data for home page. |
| `library.ts` | `librarySections`, `getLibrarySectionPath()`, `getApprovedPapers()`, `getFeaturedPapers()`, `getLibraryItems()` | Library section metadata and URL helpers. `getLibraryItems(resources, picks, lang, explainers)` merges approved `resources`, published `picks` and (4th argument, the Library page only — not the home page) published `explainers` into the one Library list; an explainer item has `kind: 'explainer'` (a value of the existing 종류 facet) and an `explainer` payload (labels: `library-labels.ts`). `librarySections` no longer has a `'papers'` kind — the `ai-papers` section moved to the Research hub (`src/utils/research.ts`). |
| `research.ts` | `getStudyLog()`, `getSelectedNotYetStudied()`, `getReviewForPaper()`, `getPostsForPaper()`, `getTopicsWithLinkedPapers()`, `getReviewsForPapers()`, `getPostsForPapers()` | Research hub data: study log / selected-not-yet-studied paper splits, and the paper ⇄ review/post ⇄ topic linking derived at build time. Backs `research.astro` and `research/topics/[topic].astro`. |
| `learning-paths.ts` | `getPublishedLearningPaths()`, `getLearningPathUrl()` | Published learning paths and URLs. |
| `view-counter.ts` | `getDeploymentKeyNamespace()`, `isValidViewSlug()`, `getPageviewsKey()` | Validates input and builds namespaced keys for `src/pages/api/views.ts`, which reads and writes counters. |
| `responsive-public-images.ts` | `getResponsiveImageSet()` | Public image srcset helpers. |
| `remark-localized-blog-links.mjs` | Remark plugin | Rewrites relative MDX links to localized blog URLs at build time. |
| `canonicalization.ts` | `canonicalizeUrl()`, `normalizeTitle()`, `computeContentHash()`, `normalizeExternalIdentifier()`, `deriveDedupKey()` | URL canonicalization, CJK-safe title normalization, versioned content hashing, and identifier-index dedup-key derivation for the private Research OS pipeline. Not imported anywhere in the public site. **Vendored byte-for-byte by the private Research OS repository**, together with `contracts/research-os/research-item.schema.json`. Editing either file here means the copy there is stale; that repository's `npm run contract:sync` compares them exactly, and `INV-12` guards `CONTENT_HASH_FIELDS` specifically — a change to it leaves both copies individually valid while silently invalidating every stored hash. |
| `rehype-external-links.mjs` | Rehype plugin | Marks absolute `http(s)` links to hosts other than `hun-bot.dev` with `target="_blank"`, `rel="noopener noreferrer"`, and class `external-link` (CSS adds the ↗). Registered in `astro.config.mjs` `rehypePlugins` ahead of `rehypeKatex`. |
| `floating.ts` | `makeDraggable()`, `placePopover()`, `clearPopoverPlacement()` | Shared pointer-drag (4px click threshold, viewport + header clamping, sessionStorage position) and popover placement for the floating controls (TOC, filter). Imported by component scripts, so it is bundled, not inline. |
| `explainers.ts` | `isPublishedExplainer()`, `getPublishedExplainers()`, `getExplainerUrl()`, `getExplainerSlug()`, `findPaperForExplainer()`, `normalizeDoi()`, `normalizeArxivId()` | Pure helpers for the `explainers` collection: the single definition of *published* (approved + human reviewed), the localized detail URL, and the DOI/arXiv-id join to a `papers` card (never by title). No `astro:content` runtime import, so validators and tests load it. |
| `picks.ts` | `computePickTier()`, `getPickFacts()`, `getFreshnessBadges()`, `formatStarCount()`, `normalizePickUrl()`, `getPickSlug()` | Pure helpers for the `picks` collection: tier derivation (manual override, else GitHub stars via `src/data/popularity.json`, else `discovery`), freshness badges, star-count formatting, and the URL comparison key `scripts/validate-picks.mjs` uses for duplicate detection against `resources`. Deliberately separate from `canonicalization.ts` above. |
| `graph/` | `layoutBoard()`, `rankNodes()`, `CARD_W` (`board.ts`); `placeFloating()`, `placeAtCorner()` (`place.ts`); `resolveText()`, `resolveHref()`, `formatArtifactTime()` (`display.ts`) | Explore's pure modules. `layoutBoard()` takes card heights measured in the browser and returns every card position plus edge paths for the linked records only: layered DAG per connected group, arrows routed through reserved slots (never through a card), groups packed in rows. `placeFloating()` picks the spot beside a card for the inspector. Deterministic; tested without a browser in `test/graph-board.test.mjs`. |
| `artifacts/series.ts` | `buildSeriesIndex()`, `normalizeSeriesName()` | Language-independent series identity for blog posts from the existing `series` frontmatter: spellings on translations of one post, or that normalize alike, are one series; nothing is guessed beyond that. Feeds the optional `series` field of the public artifact contract. |
| `artifacts/load.ts` | `getPublicArtifactSet()` | Astro-side public artifact set: same adapters as the validator, merged with a committed Research OS export if present, validated; an invalid set fails the build. Pages read artifacts only through this. |
| `signals.ts` | `isPublishedRecord()`, `getPublishedSignals()`, `sortSignals()`, `groupSignalsByDay()`, `getLatestSignalDay()`, `getSignalLineage()`, `signalVerdicts` | Pure helpers for `signals`: the single definition of *published* (approved + human reviewed), newest-first day grouping, and the derived lineage (explainers and posts that declare the signal; unpublished ones withheld). |
| `weekly.ts` | `getPublishedWeeklyNotes()`, `getWeekRange()`, `getSignalsForWeek()`, `formatWeekRange()`, `getAdjacentIssues()`, `getWeeklyUrl()` | Pure helpers for `weeklyNotes`: published notes (newest issue first), the Monday-to-Sunday week, the signals whose `keptAt` falls in it, prev/next issue. |
| `item-notes.ts` | `parseAbout()`, `buildItemNoteIndex()`, `getItemUrl()`, `longestSharedRun()`, `findPageIdCollisions()` | Pure helpers for item notes: `about` parsing, the one definition of *has a page* (published note, or a pick with a body), the item URL, the copy-guardrail run length. |
| `backlinks.ts` | `extractLinks()`, `buildBacklinkIndex()`, `getBacklinks()`, `excerptAround()`, `normalizeSitePath()` | Pure backlink index built from actual links in published writing (posts, explainers, weekly notes, signals, item notes) to on-site paths and to items' own websites (`normalizePickUrl()` key). `backlinks-sources.ts` is the Astro-side loader (`getBacklinksFor()`). |
| `link-previews.ts` | `lookupPreview()`, `pickLocalized()`, payload types | Shared shape for the hover preview and `LinkCard`; `link-previews-load.ts` builds `/link-previews.json` (published targets only) at build time. |
| `reading-tabs.ts` | `getReadingTabs()`, `getReadingTabUrl()`, `reservedLibrarySlugs` | The Reading section's views (해설 / 신호 / 주간 노트): the tab list with labels (empty views omitted, no bar while nothing is published, the current view kept) and the slugs reserved against pick sections. |
| `reading-views.ts` | `getReadingViewData()` | Page-side loader (uses `astro:content`): the published explainers, signals and weekly notes, the language's posts for lineage, the tab list and `isEmpty`. The Reading pages read through it. |
| `library-views.ts` | `getLibraryViewData()` | Page-side loader: the 자료 items (resources + picks, with owner-note links) for `library.astro`. |
| `library-area-tabs.ts` | `getAreaTabs()`, `getMonogram()` | Pure: the Library's category tabs (전체 + the 분야 with items, with counts and tint names) and a card's monogram letters. |
| `display.ts` | `hashString()`, `pickVariant()`, `formatPostDate()` | Pure list-page display helpers: a stable FNV-1a hash and `pickVariant(seed, variants)` so a post/pick keeps the same thumbnail variant on every page and deploy (never an index), and `formatPostDate()` (`YYYY.MM.DD`, UTC). Used by `art/ResourceVisual.astro` and the list pages. |

---

## Components (`src/components/`)

### Global / Layout

| Component | Used in | What it does |
|---|---|---|
| `BaseHead.astro` | All layouts | `<head>`: canonical, hreflang, OG, fonts, analytics, theme bootstrap, JSON-LD |
| `AnalyticsConsent.astro` | `BaseHead` | Loads GoatCounter (cookie-free, always) and Google Analytics (only after consent). Shows the consent banner (`.consent-banner`, `global.css`) until the reader chooses; any `[data-consent-open]` element (the mobile menu's 분석 설정) reopens it. Choice: `hunbot.analytics.consent` in localStorage. |
| `Header.astro` | All pages | One bar of the same shape as the portfolio's: wordmark (left), places from `src/utils/site-nav.ts` (모든 글 / 탐색 / 라이브러리 / 논문 / 읽을거리, the current one underlined in accent), then search, language links (ko · jp · en; a language without this page is struck through) and the theme toggle. Nothing hides behind a menu; on a phone the places move to a second row. Owns the skip link. Decision: `docs/decisions/design-language-d.md`. |
| `SiteFooter.astro` | All pages | The places again, RSS, GitHub/LinkedIn, the portfolio link, the analytics setting and the Lab switch. |
| `ThemeInit.astro` | `BaseHead`, dev previews | Sets `html.dark` and the `theme-color` meta from the saved choice before first paint (light by default). The toggle script in `BaseHead` calls its `applyDocumentTheme()`. |
| `LocalizedLink.astro` | Various | Link that preserves current language prefix |
| `Breadcrumb.astro` | Blog posts | `Blog > Category > Post` trail |

### Blog

| Component | Used in | What it does |
|---|---|---|
| `blog/PostListCard.astro` | Blog listing, category pages | `.writing-entry` row: date · thumbnail · serif title / description / meta |
| `blog/PostRow.astro` | `blog/index.astro` | One post in the Writing archive (`.entry--post`): thumbnail → month.day → serif title → description (2 lines) → mono category · multi-post series; the whole row is the link. Styles: `src/styles/entry-list.css`. |
| `blog/PostThumb.astro` | `PostListCard`, home | 126×84 thumbnail: the post's `heroImage`, else `/images/blank.png` (the original default), both via `getResponsivePublicImage()` |
| `library/LibraryFilterBar.astro` | 신호 view | A visible inline filter bar under the tab bar (not sticky; scrolls with the page, collapses behind `필터 · n` below 640px): mono chips for 판단 · 출처 언어 · 출처 종류, result count at the right, `전체 해제` when anything is selected. Same `data-*` contract and behaviour as the blog filter: `public/scripts/blog-filters.js`, same URL params and localStorage. (The Library no longer uses it.) |
| `blog/BlogFilterBar.astro` | Blog listing | Floating draggable `필터` button (left of the content column via `--float-inset`; active-count badge, accent tint while filtered, and a one-click `×` clear beside it) opening a popover (bottom sheet below 640px) with every facet of the blog. Applies on selection; behaviour in `public/scripts/blog-filters.js`. The Library no longer uses it: it has the visible `library/LibraryFilterBar.astro`. |
| `TagList.astro` | `PostListCard`, post header | Renders tag chips |
| `CategoryBadge.astro` | Post rows | Normalized category chip (ai/devlog/review/misc) |
| `FormattedDate.astro` | Various | Locale-aware date display |
| `TableOfContents.astro` | Post detail, reviews | Compact dropdown TOC: a small draggable paper pill (`#toc-trigger`) opens a popover under it (max-height, internal scroll; closes on outside click / Esc / link click); active heading in accent; hidden when there are no headings. Never a permanent column |
| `ReadingControls.astro` | Post detail, reviews | Long-article navigation: 2px accent reading-progress line at the top and a small bottom-right back-to-top button with percentage; both appear after ~400px of scroll |
| `ViewCounter.astro` | Post detail | Fetches + POSTs view count via `/api/views` |
| `Term.astro` | MDX posts | Inline glossary term: click opens a note in the right margin (draggable via its title bar, pinnable). With `href` it becomes a "go to this post?" confirmation (chain-link underline). `href` may carry `#section`. |
| `series/SeriesRoute.astro` | Post detail | A series of two or more parts as a route of stops, the current one marked. Built from `src/utils/series-map.ts`. |
| `series/SeriesTimeline.astro` | Blog index | Every series as a row on a shared time axis; dots are posts, plain links with no script. Hosts the Lab mount. |
| `lab/LabSwitch.astro` | Footer, series timeline | Lab mode switch: off by default; only when on and WebGPU is available does it import `src/lab/timeline-field.js`. `docs/features/lab-mode.md`. |
| `diagrams/SecureBootChain.astro` | study/secure-boot post | Static inline-SVG diagram; colours come from tokens so it follows the theme |
| `GiscusComments.astro` | Post detail | Embeds Giscus comment widget |


| Component | Used in | What it does |
|---|---|---|

### Library

| Component | Used in | What it does |
|---|---|---|
| `library/LibraryIcon.astro` | Library pages, Research hub | Section icon display |
| `library/LibraryPageStyles.astro` | Library pages, Research hub, Paths, Decks | One `is:global` stylesheet for the rule-separated row/grid vocabulary (`.research-section`, `.knowledge-item` grid, paper rows, tabs, empty lines) built purely on tokens; also imports `lists.css`. Research, Paths and Decks pages reuse it rather than defining their own theme |
| `library/LibraryCard.astro` | home | One Library item (`getLibraryItems()`): preview image (or typographic card) → mono kind · topic → serif title, all one external link |
| `library/ResourceCard.astro` | `library.astro` | One Library item as a `.resource-card` in the grid: the item's preview image in a 2:1 frame when it has one, else the monogram tile (first letters, serif, 20% area tint + tint border) → `노트` badge top right (over the image corner) only with an owner note → bold title → delivered `summary` (4 lines) → kind + topic chips. The whole card is one internal link to `/{lang}/library/item/{id}/` (every item has a page). Filter data attributes on the `<li>`. |
| `library/AreaTabs.astro` | `library.astro` | The category tab row: 전체 + each 분야 with items, tinted `AreaIcon` + label + mono count; buttons with `aria-pressed` driving `blog-filters.js` (facet `area`); hidden until the script runs, scrolls sideways on narrow screens. |
| `library/AreaIcon.astro` | `AreaTabs` | One 20px line icon per 분야 (and 전체), `currentColor`. |
| `Backlinks.astro` | item page, `ExplainerPost`, `BlogPost`, weekly note page | "이 페이지를 언급한 글": rows of kind · date, title and the sentence around the link, from `getBacklinksFor()`; renders nothing when empty. |
| `LinkPreview.astro` | the same pages | Loads `src/scripts/link-preview.ts` (bundled) and `styles/link-preview.css`: an internal link in `.prose` shows a preview card on hover (300ms) or focus, `(hover: hover)` devices only, data from `/link-previews.json` fetched on the first hover; placed with `placePopover()`, never over the link; Esc / leave closes. External links untouched. |
| `LinkCard.astro` | MDX posts | `<LinkCard href="/ko/blog/..." />`: an inline card with the same preview facts (kind · reading time, title, description, the target's own image if any) and `읽기 →`. Fails the build when `href` is not a published on-site page. |
| `layouts/LibraryItemPost.astro` | `library/item/[id].astro` | The item page: breadcrumb, the item's preview image (2:1 frame) or monogram tile, eyebrow (kind · 분야 · topic), title, the delivered one-line summary marked as the item's own, dates + reading time and the note (`.prose`) when a note exists else one quiet "no note yet" line (and noindex), the original box (the only external link), backlinks, tags. |
| `library/ExplainerRow.astro` | `reading/index.astro` | One published explainer in the 해설 view, `.entry` grid, an on-site link with a 2px accent left rule: mono 해설 eyebrow + source-language chip, serif title, `dek`, compact badge · source name · read link; typographic plate (large serif 해설 + source code) when there is no image. Filter data attributes on the `<li>`. |
| `library/ProvenanceBadge.astro` | `ExplainerRow`, `layouts/ExplainerPost.astro` | Reusable authorship/review badge. `full` = `<details>` pill with fixed segments (AI 초안 / 직접 씀 · 사람이 검토함 / 검토 전 · review date) and a one-sentence panel; `compact` = inline text. Segments are fixed so state changes never shift the layout. |
| `SectionTabs.astro` | `reading/index.astro`, `signals/index.astro`, `weekly/index.astro` | The sticky tab row (just under the site header, paper ground, 1px rule) 해설 / 신호 / 주간 노트: real links, `aria-current="page"`, mono labels, a mono count, active = ink + 2px accent underline, scrolls sideways without a scrollbar on phones. Generic (label, tabs, current); the tab list comes from `getReadingTabs()`. |
| `library/Stamp.astro` | `SignalRow`, claims ledger | The verdict stamp: a bordered mono label rotated -2 degrees (`confirmed` in `--state-reviewed`, `doubt` in `--accent`, `try` in `--state-reading`, `unverified` dashed). Colour via `--stamp-color`; meaning is the label, not the colour. |
| `library/SignalRow.astro` | `signals/index.astro`, weekly spread (`compact`) | One signal: stamp, serif external-link title, the `why` line, optional note, source + language chip, and the derived "where it led" links. Carries `data-post-card` / `data-post-verdict` for the floating filter. |
| `library/SourceLanguageChip.astro` | `ExplainerRow`, `ExplainerPost` | Source-language chip: accent for a Japanese source (일본 자료), quiet for en/ko. |
| `library/PickCard.astro` | Library hub, section pages, home | One `picks` entry as a `.knowledge-item`: `art/ResourceVisual` → mono kind·section label → serif title → owner note → meta line (tier · ★ stars · freshness chips). Tier/stars/freshness still come from `picks.ts`. |

### Art / Research

| Component | Used in | What it does |
|---|---|---|
| `art/ResourceVisual.astro` | `library/PickCard.astro`, home | Generated illustration (plot / archive / mechanism / bars / blocks / sphere); each pick `kind` owns a variant family, the slug hash chooses within it. Pure CSS, `aria-hidden` |
| `research/PaperRow.astro` | `research.astro`, `research/topics/[topic].astro` | One paper as a reading-list row (`<li id="paper-<id>">`, a stable anchor from `getPaperAnchorId()` that public artifact hrefs point at): serif title, state chip (studied / reviewed / queue), review/post/source links, mono venue·year meta + topic chips. Venue/acceptance/honors always go through the registry display helpers |

### Explore

> **Explore (relationship map)** — plan, decisions and verification in `docs/plans/2026-10-08-explore-knowledge-graph.md`. It replaced the earlier Living Atlas timeline (the `atlas/` utilities, `Atlas.astro`, `atlas.css`, `atlasPolicy.ts` and their tests were removed). Nothing is inferred: projects are the declared series, links are the contract's relations (`informedBy`, `papers`), concepts do not exist in the contract yet.

| Component | Used in | What it does |
|---|---|---|
| `explore/KnowledgeGraph.astro` | `explore.astro` | Markup of the Explore canvas (viewport, zoom buttons, floating inspector, list mode, no-JS list) and the JSON payload. Styles: `src/styles/graph.css` (the map and its title use the window width, not the 980 px frame). |
| `explore/graph-client.ts` | `KnowledgeGraph.astro` | Camera (fit the connected graph, pan, wheel/pinch zoom, reset), cards and edges (built once per change of the drawn set), selection highlight, floating inspector (Esc / outside click closes), search over every record, URL state (`?focus=`, `?view=list&project=`), card-list mode. Dev only, in `graph-bench.ts` (separate chunk, loaded with `?bench`): test hook and `?bench&synthetic=N` invented graphs. Shared types: `graph-types.ts`. |

### Decks / Presentations

Decks render on `/{lang}/research/decks/`, not under the Library (`/{lang}/library/decks/` permanently redirects there).

| Component | Used in | What it does |
|---|---|---|
| `decks/PresentationEmbed.astro` | MDX posts | Main presentation embed (HTML/PDF/images) |
| `decks/HtmlDeckFrame.astro` | `PresentationEmbed` | Sandboxed iframe for local HTML decks |
| `decks/SlideImageDeck.astro` | `PresentationEmbed` | Image-based slide navigation |
| `decks/DeckFallback.astro` | `PresentationEmbed` | PDF/download fallback |

### Academic Reviews

| Component | Used in | What it does |
|---|---|---|
| `reviews/EquationNote.astro` | Review MDX | Styled equation block |
| `reviews/KeyTakeaways.astro` | Review MDX | Summary callout |
| `reviews/LimitationBlock.astro` | Review MDX | Limitations section |
| `reviews/MyCommentary.astro` | Review MDX | Author commentary aside |
| `reviews/ReferenceList.astro` | Review MDX | Reference list |
| `reviews/ResultHighlight.astro` | Review MDX | Result callout box |

---

## Styling (Direction D, 2026-12)

The blog shares the portfolio's visual language: white (dark: near-black) ground, ink text, 1px rules, one accent, per-language type and reading measure (ko 800px, ja 40em, en 720px). Decision: `docs/decisions/design-language-d.md`; working rules: `docs/ops/ui-conventions.md`. The earlier Atelier spec (`docs/plans/2026-10-03-atelier-redesign.md`) is history; class names such as `atelier-page` remain.

| File | Role |
|---|---|
| `src/styles/tokens.css` | The only colour definitions: `--paper*`, `--ink`, `--secondary`, `--faint`, `--rule*`, `--accent`, `--state-*`, `--area-*` (area tints: identity marks for the Library's 분야 only, never text or state), `--stage*`, `--lift-shadow`, plus font stacks, `--content-max` and the motion tokens (`--ease-standard/out/spring`, `--dur-1..5`: one easing family, one duration scale; every transition uses them, see `docs/ops/ui-conventions.md` Motion And Hover). Light values on `:root`, dark values on **`html.dark`** (set by `ThemeInit.astro` before first paint). Never key colours on `body.dark-theme` / `body.light-theme` — those classes arrive after DOMContentLoaded and would flash the wrong theme. |
| `src/styles/global.css` | Tailwind layers, base elements, `.skip-link`, `:focus-visible`, and the shared vocabulary: `.page-frame`, `.eyebrow`, `.column-heading`, `.subpage-intro`, `.rule-list`, `.chip`, `.state-chip--*`, `.btn-text`, `.btn-pill`. Imported by `BaseHead`. |
| `src/styles/prose.css` | Article shell (`.article-page`, single centred column) and the `.prose` body, Shiki dual theme. Imported by `BlogPost` and `AcademicReviewPost`. |
| `src/styles/lists.css` | Rule-separated list rows (`.writing-entry`, `.year-separator`, `.atelier-page`) for home, blog, categories, search, and the Library/Research pages (via `LibraryPageStyles`). |
| `src/styles/entry-list.css` | Editorial archive rows shared by Writing and Library: single column, thin rules, borderless thumbnails, quiet mono metadata (`.entry`, `.entry--post`, `.entry--item`, `.entry-thumb`, `.entry-desc`). |
| `src/styles/art.css` | Decorative pick illustrations (`.resource-art--*`). |
| `src/styles/academic-review.css` | Review MDX component styles. |
| `tailwind.config.mjs` | Maps the tokens to utilities (`text-ink`, `text-secondary`, `border-rule`, `bg-paper-deep`, `text-accent`, `font-serif`, `font-sans`, `font-mono`). |

The hover system (editorial-row plate, thumbnail zoom, card lift) lives in one "Hover system" block in `global.css`; no motion on the site is autonomous except the footer cat (`docs/decisions/creative-direction.md`, The Exceptions).

Rules: use **tokens, not `dark:` variants** — a token already follows the theme. No hard-coded colours or Tailwind palette classes (`slate-*`, `orange-*`) in `.astro`/`.css` (the only literals are the `theme-color` values in `ThemeInit.astro`, which cannot read CSS variables). Every `<main>` carries `atelier-page` (list/hub pages) or `article-page` (posts, reviews). Buttons are unstyled by default; opt in with `.btn-text` / `.btn-pill`.

---

## Layouts (`src/layouts/`)

| Layout | Route | What it wraps |
|---|---|---|
| `BlogPost.astro` | `[lang]/blog/[...slug].astro` | Full post page: `BaseHead` + `Header` + TOC + `ViewCounter` + `GiscusComments` (no site footer). Also handles series navigation and hreflang. |
| `AcademicReviewPost.astro` | `[lang]/reviews/[...slug].astro` | Review post page with structured review components. |
| `ExplainerPost.astro` | `[lang]/reading/explainers/[slug].astro` | Explainer page as a split reader: ≥1100px full-width, 48px toolbar (breadcrumb · title · 원문 보기) over two independently scrolling panes (source title page + claims ledger `#claim-n` left 45%, the explainer right 55%); <1100px one column, explainer first. `#claim-n` body links are numbered chips; `public/scripts/explainer-reader.js` scrolls and flashes the ledger entry. No comments/view counter/TOC. |

---

## Static Data (`src/data/`)

| File | Shape | Used by |
|---|---|---|
| `decks.ts` | `Deck[]` | `PresentationEmbed.astro`, Library deck section |
| `learningPaths.ts` | `LearningPath[]` | `/[lang]/paths/` pages |
| `mediaCompanions.ts` | `MediaCompanion[]` | Reserved for future YouTube companion feature |
| `reviewTopics.ts` | Review topic list | Academic review index |
| `discoverFacets.ts` | `contentTypes: ContentTypeDefinition[]`, `contentTypeIds`, `isValidContentType()` | The `contentType` facet registry for `resources` (docs/decisions/discover-direction.md#Facets). Data, not an enum — cross-referenced by `scripts/validate-library.mjs`. |
| `venues.ts` | `venues: VenueDefinition[]`, `venueIds`, `isValidVenueId()`, `resolveVenueId()`, `getVenueRegistryErrors()` | The venue registry for `papers.venue` and `topics.venues` (docs/decisions/research-discovery-system.md#Venue-Registry). Data, not an enum — cross-referenced (with alias resolution) by `scripts/validate-library.mjs`. Coverage is deliberately partial: only venues actually referenced by content, plus IEEE VIS. Every entry's `access` is `unverified` until a real licensing check is done. |
| `librarySections.ts` | `librarySections: LibrarySection[]`, `librarySectionSlugs`, `isLibrarySectionSlug()` | The `picks.section` registry (slug + ko/en/jp label + description). Data, not an enum — cross-referenced by `scripts/validate-picks.mjs` and `src/content.config.ts`'s `picks` schema. |
| `libraryPolicy.ts` | `pickTiers`, `pickTierIds`, `isPickTierId()`, `pickKinds`, `isPickKind()`, `freshnessPolicy`, `recentPicksLimit` | Policy data for `picks`: tier star-count thresholds (highest first), kind vocabulary, staleness windows, and the "recently added" strip size. |
| `publicArtifactVocabulary.ts` | kinds, domains, `relationTypes`, bases, `pipelineStages` | Registry for the public artifact contract; must equal the schema enums (validator fails on drift). No `relatedTo`, no candidate basis. |
| `artifactDomains.ts` | `blogCategoryDomains`, `artifactDomainOverrides` | The one place blog category → Explore domain is defined, plus per-artifact overrides. |
| `libraryAreas.ts` | `libraryAreas`, `getLibraryAreaId()`, `getLibraryArea()` | The Library's 분야 registry (id, labels, tags, `tint` token suffix): which resource tags / pick sections belong to 디자인, 코드·프론트엔드, AI 엔지니어링, … Unlisted tags fall into 기타. Drives the category tabs and the tint of each card's monogram. |
| `popularity.json` | `Record<"owner/name", { stars, createdAt, pushedAt, fetchedAt }>` | GitHub star-count snapshot for repo-backed `picks`, refreshed by `npm run picks:refresh` (`scripts/refresh-popularity.mjs`) — the only script that touches the network. |

---

## i18n (`src/i18n/`)

| File | What it has |
|---|---|
| `ui.ts` | `UILanguage` type (`'ko' \| 'jp' \| 'en'`), all UI strings keyed by language, `useTranslations(lang)` helper |

Translation strings for nav labels, button text, metadata labels, and page titles all live here. Do not hardcode UI strings in components.

---

## Public Scripts (`public/scripts/`)

| Script | Loaded on | What it does |
|---|---|---|
| `header-menu.js` | All pages | Mobile menu open/close + outside-click handler |
| `blog-filters.js` | `/[lang]/blog/`, Library (category tabs), 신호 view | Facet filtering (category/year/series, the Library's `area` tabs, or the signal chips); URL params + localStorage; parent-dependent chip lines, toggle chips, mobile `필터 · n` toggle; reveals `[data-js-only]` controls; keeps the active tab in view |
| `explainer-reader.js` | explainer detail page | A click on a body link to `#claim-n` scrolls the source pane to that ledger entry and flashes it once (reader-initiated; honours `prefers-reduced-motion`) |
| `language-suggest.js` | Blog posts | Suggests an existing translation from `navigator.language`; never redirects |
| `neuralNetwork.js` | (legacy, dormant) | Three.js neural network 3D visualization |
| `controlsManager.js` | (legacy, dormant) | Controls for 3D visualization |
| `themeManager.js` | (legacy, dormant) | Theme management for 3D visualization |

---

## Key Config Files

| File | Role |
|---|---|
| `astro.config.mjs` | Integrations (MDX, Tailwind, Vercel, Sitemap, RSS), i18n config, image config, Remark/Rehype plugins |
| `vercel.json` | Security headers (CSP, HSTS, X-Frame, Referrer-Policy), redirects, deployment config (`git.deploymentEnabled`: only `main` deploys; branches get no Vercel preview) |
| `tailwind.config.mjs` | Tailwind theme (content paths, custom tokens) |
| `src/content.config.ts` | Content Collection schemas (Zod). **Always check here before adding frontmatter.** |
| `src/consts.ts` | `SITE_TITLE`, `SITE_DESCRIPTION`, `SITE_URL`, `SUPPORTED_LANGUAGES` |
| `.env` | `REDIS_URL`, `REDIS_TOKEN` — never print or commit |

---

## Data Flow: Blog Post Lifecycle

```
src/content/blog/{lang}/{category}/{slug}.mdx
        │
        ▼
src/content.config.ts          ← Zod validation (schema check at build)
        │
        ▼
src/utils/blog.ts               ← getAllPosts() — applies publication filters and sorts by date
        │
        ├── Listing pages       src/pages/[lang]/blog/index.astro
        │                       src/pages/[lang]/index.astro (recent posts)
        │
        ├── Taxonomy pages      categories.astro, categories/[category].astro
        │
        ├── Detail page         src/pages/[lang]/blog/[...slug].astro
        │       │                └─ uses getBlogSlugFromId() → slug
        │       ▼
        │   src/layouts/BlogPost.astro
        │       ├── BaseHead.astro     (SEO, hreflang, OG)
        │       ├── TableOfContents    (heading scan)
        │       ├── ViewCounter        (GET /api/views?slug=...)
        │       └── GiscusComments     (post-load)
        │
        ├── RSS feed            src/pages/[lang]/rss.xml.js
        └── Sitemap             src/pages/sitemap.xml.ts
```

---

## Data Flow: View Counter

```
Client (browser)
    │ GET /api/views?slug={slug}      → reads Redis key pageviews:{slug} in the deployment namespace
    │ POST /api/views                 → increments if no recent hit from this IP
    ▼
src/pages/api/views.ts               (prerender = false, serverless)
    │
    ▼
src/utils/view-counter.ts            ← slug validation and namespaced Redis keys
    │
    ▼
Upstash Redis (server-side REST credentials)
```

---

## Data Flow: Research Hub

```
src/content/papers/**              ← papers (approved, studiedAt dated or null)
src/content/academic-reviews/**    ← academicReviews (draft filtered)
src/content/blog/**                ← via getAllPosts()
src/content/topics/**              ← topics (active only)
        │
        ▼
src/utils/research.ts
    ├── getStudyLog()               approved papers, studiedAt != null, newest first
    ├── getSelectedNotYetStudied()  approved papers, studiedAt == null
    ├── getReviewForPaper()         review.data.paperId === paper.data.id (derived, not declared)
    ├── getPostsForPaper()          post.data.papers.includes(paper.data.id)
    └── getTopicsWithLinkedPapers() active topics with ≥1 resolved paper (scripts/lib/topic-resolution.mjs)
        │
        ├── Hub                    src/pages/[lang]/research.astro (empty sections don't render)
        ├── Topic pages            src/pages/[lang]/research/topics/[topic].astro (generated only for qualifying topics)
        └── Sitemap                src/pages/sitemap.xml.ts (same qualifying-topic gate)
```

Retired: `/{lang}/reviews/` (index) and `/{lang}/library/ai-papers/` — both 301 to `/{lang}/research/` (`vercel.json`); `/{lang}/blog/page/{n}/` 302s to `/{lang}/blog/`. `/{lang}/reviews/{slug}/` detail pages are unchanged.

---

## Category Normalization

Raw `category` frontmatter values are messy. `normalizeCategory()` in `src/utils/blog.ts` maps them to 4 display buckets:

| Display | Maps from |
|---|---|
| `ai` | `'공부'`, `'勉強'`, `'paper'`, `'ai engineering'`, `'ai-frontier'` |
| `devlog` | `'devlog'`, `'app_devlog'`, `'on-the-block'`, `'local_llm_devlog'`, … |
| `review` | `'review'`, `'hackathon'`, `'paper_review'`, … |
| `misc` | everything else |

---

## Adding a New Blog Post

Follow the [writing guide](../content/writing/README.md) for local drafts, preview, and publication checks.

---

## Adding a New Feature / Route

1. Add the page under `src/pages/[lang]/`
2. Update `src/pages/sitemap.xml.ts` to include the new route
3. Update `src/i18n/ui.ts` for any new UI strings
4. Check CSP in `vercel.json` if new third-party domains are introduced (see `docs/ops/csp.md`)
5. Update this file if it changes the component/utility landscape

---

## Docs Index

```
docs/
├── architecture/
│   ├── overview.md          Full architecture narrative + route table
│   ├── dependency-map.md    NPM packages and their roles
│   ├── health-audit.md      Code/CSS/component health, stack assessment, tooling candidates
│   └── design-tokens-and-images.md  Token architecture + image pipeline proposals (staged)
├── content/
│   ├── workflow.md          Content review and publishing workflow
│   ├── snippets.md          VS Code snippets per content folder (.vscode/hunbot.code-snippets)
│   ├── item-notes.md        Owner notes on 자료 items: frontmatter, guardrails (own words, images, grounded criticism, always link the original), backlinks
│   └── public-images.md     Image size/format/naming guidelines
├── decisions/
│   ├── 2026-09-10-site-hardening.md  Session decision log: why each change was made
│   ├── authoring-editor-and-media.md  (proposed) Authoring axis: MDX/git as source, R2 media behind an S3 adapter + git Media Manifest + logical IDs, Component Registry, mdast round-trip, dev-only WYSIWYG editor
│   ├── creative-direction.md  Creative identity, interactive-module boundaries, gimmick test, build order
│   ├── discover-direction.md  Discover product direction, dynamic taxonomy, phased build order
│   ├── monetization.md      No monetization — current decision boundary
│   ├── product-boundaries.md  What stays public vs private (+ local preferences carve-out)
│   ├── research-item-identity.md  Canonical research item ID, external-ID map, provenance tier, status history; supersedes papers.decision / signals.totalScore
│   ├── research-os-data-contract.md  Corpus/personal-state/operational/projection boundary, versioned queue+API envelope, content hash, 1 KB record budget
│   ├── research-os-cloud-architecture.md  Private Research OS on AWS: $0/month invariant, serverless architecture, cost guardrails, free-tier model
│   ├── research-discovery-system.md  Research discovery → understanding → hypothesis → experiment loop: registry, provenance, graphs, reading paths, AI reader, notebook, gold sets
│   ├── security.md          Security risk register (SEC-001..SEC-012)
│   └── site-structure.md    Public IA: Writing / Papers / Reading / Library; research hub, study log, placeholder unpublishing, Discover deferred
├── plans/
│   └── research-os-pre-aws/  Pre-AWS readiness audit, task DAG, and per-task packets (AWS_READY gate)
├── features/
│   ├── explainers.md        Explainers: schema allowlist, validator, behaviour, fixtures
│   ├── signals-and-weekly.md  Reading views (해설 / 신호 / 주간 노트), signals and weekly notes: schemas, lineage, fixtures
│   ├── library-data-model.md  Content Collections for Library (resources/papers/topics)
│   ├── library-page.md      Library page (category tabs + card grid), hub and section pages
│   ├── learning-paths.md    Learning path routes and metadata
│   ├── presentation-embed.md  PresentationEmbed component spec
│   └── search.md            Pagefind setup and indexing
└── ops/
    ├── csp.md               Inline script inventory + CSP hardening plan
    ├── performance.md       Performance budget and build guardrails
    ├── seo.md               SEO/feed checklist and route contract
    ├── third-party.md       Approved third-party services and domains
    ├── ui-conventions.md    UI/accessibility rules and card patterns
    └── ui-ux-plan.md        Blog listing audit (F1-F9) + phased redesign plan
```

### Editorial articles (2026-11-18)

`src/components/editorial/` contains authored SVG covers, `WideFigure`, `Compare`,
`FolderTree` (native details), static-position `RelatedReading`, and the slide-led review tags `Slide`, `Prerequisites` and `Defense` (auto-imported in blog MDX by `src/utils/remark-editorial-components.mjs`; usage in `docs/content/writing/components.md`). A post's revision history comes from `src/data/post-revisions.json` (`npm run revisions:update`). Optional
`BlogPost.astro` uses the layout for all blog articles. `blog.editorial` provides optional authored metadata. The shared rules are in
`src/styles/editorial.css`. Local design demonstration: `/__drafts/editorial/`
(dev-only injected route, separate from the authored Astra draft).
Usage: `docs/content/writing/README.md`. Decisions: `docs/decisions/blog-authoring.md`.
