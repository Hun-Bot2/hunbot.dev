# AGENTS.md

> Start here for rules. Open the [documentation index](docs/README.md) or [code map](docs/architecture/code-map.md) as the task requires.

## 1. Project Context

This repository is `hun-bot.dev`, a multilingual personal tech blog built with Astro 5, MDX, Astro Content Collections, Tailwind CSS, and Vercel serverless deployment. Preserve the current stack and static-first publishing model unless the user explicitly asks for a migration.

Expected project shape:
- Astro pages and layouts under `src/pages`, `src/layouts`, and `src/components`.
- Blog content under `src/content/blog/{ko,jp,en}/...` as Markdown/MDX.
- Public images, PDFs, fonts, and browser scripts under `public/`.
- The only public serverless API is `/api/views`, backed by Upstash Redis. `npm run product:validate` enforces the API allowlist.
- Human review is required before publishing generated translations and curated content. See the [content workflow](docs/content/workflow.md).

Do not recommend or implement migration to Next.js, Remix, a CMS, Supabase, or a full-stack architecture unless a later task explicitly asks for it.

### Blog writing tasks

For a new user-requested blog draft, use `npm run post:new -- <ko|jp|en> <folder/slug>`.
For changes to an existing article, edit its current file. See [writing](docs/content/writing/README.md)
for preview and publishing, and [components](docs/content/writing/components.md) for the MDX tags.
When changing covers or series, run `npm run post:audit`. When changing blog metadata or
rendering, run `npm run blog:validate` and the build. Keep publication a separate editorial decision.

## 2. Non-Negotiable Constraints

- Do not change the framework, deployment adapter, package manager, or deployment architecture without explicit instruction.
- Do not introduce large migrations or broad rewrites for narrow tasks.
- Keep diffs small, focused, and reviewable.
- Do not expose, print, commit, or summarize secret values. A root `.env` file exists; treat it as sensitive.
- Preserve existing URL behavior, language routing, canonical URLs, `hreflang`, RSS, sitemap, robots, and SEO metadata unless the task is specifically about changing them.
- Preserve the static-first Astro approach. Add or expand serverless APIs only when necessary.
- Do not add dependencies unless the task clearly requires them and the tradeoff is explained.
- Do not refactor unrelated files while editing content or UI.

## 3. Development Commands

Package manager: `npm` (`package-lock.json` is present).

- Install from the lockfile: `npm ci`
- Dev server: `npm run dev` (`astro dev`)
- Build: `npm run build` (Astro and the static Pagefind index)
- Preview: `npm run preview` (`astro preview`)
- Astro CLI passthrough: `npm run astro`
- Test: `npm test` (`node --test test/*.test.mjs`)
- Node: **24**, pinned in `.nvmrc` and matching CI and the Vercel serverless runtime.
  `engines` allows `>=24`, so a newer local Node installs and runs without complaint —
  and will happily accept syntax and CLI behaviour that Node 24 rejects. Run `nvm use`
  before trusting a local green run; a suite that passes only on your machine has not passed.

## 4. Architecture Conventions

- Treat `src/content.config.ts` as the frontmatter schema. Use `getAllPosts()` for public blog content so detail pages, listings, RSS, and sitemap share the draft and publication-quality filters. Frontmatter-free previews are served only by the development server.
- Keep content language directories as `ko`, `jp`, and `en`. Content IDs include the language prefix; route code removes that prefix when building URLs.
- Localized routes live under `src/pages/[lang]/`. Blog detail, index, and category pages are language scoped. Tags are exposed through the blog's filters.
- Although Astro i18n has `ko` as the default locale, the current site heavily uses `/ko/...` links and root redirects to `/ko/`. Do not assume Korean URLs are unprefixed without checking the existing route helpers and generated output.
- `BaseHead.astro` owns global CSS import, canonical links, alternate `hreflang`, Open Graph/Twitter metadata, font loading, analytics scripts, and structured data. Treat it as SEO-critical.
- `src/pages/rss.xml.js`, `src/pages/sitemap.xml.ts`, `public/robots.txt`, and the `@astrojs/sitemap` integration are discovery-critical. Preserve feed and sitemap behavior unless explicitly changing it.
- Use public asset paths such as `/images/...` and `/assets/...` for content frontmatter and MDX images. Do not move public assets into `src/assets` without a deliberate image-pipeline change.
- Keep API routes minimal. Dynamic serverless routes should set `export const prerender = false` when needed, validate inputs, and avoid logging sensitive details.
- Keep the Vercel security headers in `vercel.json` intact or tighter. Do not broadly weaken CSP to solve a local rendering issue.

## 5. Testing and Verification

When changing code or content, choose verification based on risk:

- Run `npm run build` for route, content collection, MDX, RSS, sitemap, and Astro integration changes.
- Manually verify affected localized pages at `/ko/...`, `/jp/...`, and `/en/...` when touching routing, language pickers, `BaseHead`, or content IDs.
- Run `npm test` for changes to tested helpers and validators. Add a focused case when existing tests would miss the regression.
- For public route or metadata changes, run `npm run routes:validate`, `npm run seo:validate`, and `npm run links:validate` after the build. For public assets use `npm run perf:budget`.
- For API or CSP changes, use the relevant `npm run product:validate`, `npm run views:validate`, and `npm run csp:validate` checks. See [CI](.github/workflows/ci.yml) for the full sequence.
- Report checks that failed, were skipped, or were blocked by unrelated working-tree changes.

## 6. Security Rules

- Never print or commit `.env` contents, API tokens, Redis credentials, verification secrets, private URLs, or credentials.
- Validate API inputs such as `slug`; do not trust client-supplied paths or Redis key fragments.
- Keep rate limiting and abuse protection for view-count APIs at least as strong as the current IP-plus-TTL Redis lock.
- Avoid logging raw request headers, IP-derived keys, tokens, or third-party payloads.
- Do not weaken CSP, frame, referrer, or permissions headers without explicit approval and a safer replacement.
- Do not store raw third-party content, scraped data, or generated summaries/translations unless the source, license, and publication intent are clear.

## 7. Review Guidelines

Flag these as high priority in future reviews:

- Broken localized URLs, especially `/ko`, `/jp`, `/en` route mismatches.
- Canonical, `hreflang`, Open Graph, RSS, sitemap, or robots regressions.
- Astro build failures, MDX/frontmatter schema failures, or generated route changes.
- API input validation gaps, Redis key injection risks, or view-count abuse protection regressions.
- Unnecessary dependencies or package-manager churn.
- Large diffs without tests or a clear manual verification checklist.
- Accidental content route changes caused by renames, case changes, folder moves, or language-prefix handling.
- SEO regressions in `BaseHead.astro`, RSS, sitemap, or public metadata.
- Secret exposure in code, logs, docs, screenshots, generated files, or examples.

## 8. Library / Resource Curation Guidance

For the Library section (`src/content/resources/`, `src/content/papers/`, `src/content/topics/`):

- Keep approved public data separate from private candidate data and unpublished notes.
- AI-generated summaries or translations must be human-reviewed before publication.
- Open-source resources should include license, source URL, author/project attribution, and retrieval/update date when practical.
- Do not mirror third-party assets, raw datasets, or full-text resources unless license and permission are clear.
- Prefer linking and summarizing over copying. Store only the metadata and excerpts needed for the public blog experience.
- See `docs/features/library-data-model.md` for the full schema and review workflow.
