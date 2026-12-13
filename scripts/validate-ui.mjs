import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

import { ui } from '../src/i18n/ui.ts';

const root = process.cwd();
const read = (path) => readFileSync(join(root, path), 'utf8');
const packageJson = JSON.parse(read('package.json'));
const header = read('src/components/Header.astro');
const globalCss = read('src/styles/global.css');
const blogPost = read('src/layouts/BlogPost.astro');

assert.match(packageJson.scripts?.['ui:validate'] ?? '', /validate-ui\.mjs/);
assert.match(header, /class="skip-link"/);
assert.match(header, /href="#main-content"/);
assert.match(header, /nav\.skip/);
assert.match(globalCss, /\.skip-link/);
assert.match(globalCss, /:focus-visible/);
assert.match(blogPost, /<article class="editorial-grid"[^>]*>\s*<header class="article-header">/,
	'The blog header should use the article grid for alignment.');
assert.equal([...blogPost.matchAll(/class="[^"]*\beditorial-grid\b[^"]*"/g)].length, 1,
	'The blog header and body should share one article grid.');

for (const lang of ['ko', 'jp', 'en']) {
	assert.ok(ui[lang]?.['nav.skip'], `${lang} nav.skip copy is required.`);
	assert.ok(ui[lang]?.['nav.explore'], `${lang} nav.explore copy is required.`);
}
// The header renders the sections listed in src/utils/site-nav.ts.
const siteNav = read('src/utils/site-nav.ts');
assert.match(header, /getPrimaryNav/, 'Header should render the primary navigation from src/utils/site-nav.ts.');
assert.match(siteNav, /labelKey: 'nav\.explore', path: 'explore'/, 'The navigation should link to Explore (docs/plans/2026-10-03-explore-living-atlas.md §4.1).');
assert.match(header, /aria-current=\{item\.current\}/, 'The header should mark the current section.');
// Refinement 2026-12-13 (docs/decisions/design-language-d.md): the language
// order, the reading measure, and the series map.
assert.match(siteNav, /code: 'ko'[\s\S]*code: 'jp'[\s\S]*code: 'en'/, 'The language switch is ordered Korean, Japanese, English.');
const tokens = read('src/styles/tokens.css');
assert.match(tokens, /--measure: 800px;\s*--prose-size: 18px;/, 'The reading measure and the text size are set together (about 44 Korean characters a line).');
assert.match(tokens, /html:lang\(en\) \{\s*--measure: 720px;\s*--prose-size: 20px;/, 'English keeps under 80 characters a line.');
assert.match(read('src/styles/prose.css'), /\.prose \{[^}]*font-size: var\(--prose-size\)/, 'The prose size comes from the token that is set with the measure.');
const explorePage = read('src/pages/[lang]/explore.astro');
assert.ok(
	explorePage.indexOf('<SeriesTimeline') > -1 && explorePage.indexOf('<SeriesTimeline') < explorePage.indexOf('<SeriesRoute') && explorePage.indexOf('<SeriesRoute') < explorePage.indexOf('<KnowledgeGraph'),
	'Explore: the overview first, then each series as a route, then the relationship map.',
);
assert.match(explorePage, /<h1 class="eyebrow kg-title">/, 'Explore leads with the same page label as every other section.');
assert.match(blogPost, /<SeriesRoute\b[^>]*currentId=\{postId\}/, 'A post in a series shows the whole route with its own stop marked.');
assert.match(read('src/components/series/SeriesRoute.astro'), /aria-current="page"/, 'The stop being read is marked for assistive technology, not by colour alone.');
assert.match(read('src/pages/[lang]/index.astro'), /<SeriesTimeline\b/, 'The home page opens with the overview of what the blog holds.');
// Lab mode (docs/features/lab-mode.md): off costs nothing, and the page under it is unchanged.
const labSwitch = read('src/components/lab/LabSwitch.astro');
assert.match(labSwitch, /await import\('\.\.\/\.\.\/lab\/timeline-field\.js'\)/, 'The WebGPU piece is a separate chunk, imported only when the switch is on.');
assert.doesNotMatch(labSwitch, /^import .*timeline-field/m, 'The WebGPU piece must never be a static import.');
assert.match(labSwitch, /role="switch"/, 'Lab mode is a real switch.');
assert.match(labSwitch, /prefers-reduced-motion: reduce/, 'Lab mode honours reduced motion.');
const timeline = read('src/components/series/SeriesTimeline.astro');
assert.match(timeline, /<canvas class="tl-lab" data-lab-canvas aria-hidden="true" hidden>/, 'The lab canvas is hidden until the reader turns Lab mode on.');
assert.match(timeline, /\.tl-lab \{[^}]*pointer-events: none/, 'The lab canvas takes no pointer events: every dot stays a link.');
assert.doesNotMatch(read('vercel.json'), /wasm-unsafe-eval/, 'Lab mode needs no WebAssembly exception in the CSP.');
// Type per language (design-language-d.md, Refinement 2026-12-13 #8).
const globalType = read('src/styles/global.css');
assert.match(globalType, /font-synthesis-style: none/, 'Hangul and kana are never slanted.');
assert.match(globalType, /word-break: auto-phrase/, 'Short Japanese text breaks between phrases.');
assert.match(tokens, /html:lang\(ja\) \{\s*--measure: 40em;/, 'Japanese keeps 40 characters a line.');
assert.doesNotMatch(read('src/utils/series-map.ts'), /from 'astro:content'|\.tags\b/, 'The series map reads declared series, order, dates and informedBy only; nothing is inferred from tags.');

const pagesWithHeader = [
	'src/layouts/BlogPost.astro',
	'src/pages/[lang]/blog/categories.astro',
	'src/pages/[lang]/blog/categories/[category].astro',
	'src/pages/[lang]/blog/index.astro',
	'src/pages/[lang]/index.astro',
	'src/pages/[lang]/library.astro',
	// Pick section pages (docs/decisions/site-structure.md#3,5) — one route
	// generated per src/data/librarySections.ts slug.
	'src/pages/[lang]/library/[section].astro',
	// Reading section (docs/decisions/site-structure.md, Revision 2026-10-23c).
	'src/pages/[lang]/reading/index.astro',
	'src/pages/[lang]/reading/signals/index.astro',
	'src/layouts/ExplainerPost.astro',
	'src/pages/[lang]/paths.astro',
	'src/pages/[lang]/paths/[path].astro',
	'src/pages/[lang]/research.astro',
	// Decks moved off the Library onto Research (docs/decisions/site-structure.md#2).
	'src/pages/[lang]/research/decks.astro',
	'src/pages/[lang]/research/topics/[topic].astro',
	'src/pages/[lang]/search.astro',
	// Explore / Living Atlas (docs/plans/2026-10-03-explore-living-atlas.md §4.1).
	'src/pages/[lang]/explore.astro',
];

for (const page of pagesWithHeader) {
	assert.match(read(page), /<main\s+id="main-content"/, `${page} should expose #main-content.`);
}

for (const outputRoot of [join(root, 'dist/client'), join(root, '.vercel/output/static')]) {
	if (!existsSync(outputRoot)) continue;

	const samplePages = [
		'ko/index.html',
		'ko/blog/index.html',
		'ko/library/index.html',
		'ko/reading/index.html',
		// Newer Research routes should get the same #main-content spot check
		// as the older sample pages above, not just a source-level assert
		// (docs/decisions/site-structure.md#2).
		'ko/research/decks/index.html',
		'ko/paths/index.html',
		'ko/search/index.html',
		'ko/explore/index.html',
	];

	for (const page of samplePages) {
		const outputPath = join(outputRoot, page);
		if (!existsSync(outputPath)) continue;

		const html = readFileSync(outputPath, 'utf8');
		if (!html.includes('skip-link') && !html.includes('id="main-content"')) continue;

		assert.match(html, /skip-link/);
		assert.match(html, /id="main-content"/, `${relative(root, outputPath)} should include main-content.`);
	}
}

console.log('Validated shared UI accessibility conventions.');
