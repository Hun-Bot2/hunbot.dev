import { readArtifactSources } from './lib/read-artifact-sources.mjs';
import { buildSeriesIndex } from '../src/utils/artifacts/series.ts';
import { getBlogLanguageFromId, getBlogSlugFromId } from '../src/utils/blog-routing.ts';
import { selectPublishedPosts } from '../src/utils/blog-publishing.ts';
import { findSeriesOrderConflicts } from '../src/utils/series-map.ts';

const { blog } = readArtifactSources(process.cwd());
const published = selectPublishedPosts(blog);
const translations = new Map();
for (const post of published) {
	const slug = getBlogSlugFromId(post.id);
	const records = translations.get(slug) ?? [];
	records.push({ lang: getBlogLanguageFromId(post.id), series: post.data.series });
	translations.set(slug, records);
}
const series = buildSeriesIndex(translations);
// A log entry has no cover by design.
const unillustrated = published.filter(post => !post.data.heroImage && post.data.kind !== 'log');
const coverReview = unillustrated.map(post => ({
	id: post.id,
	title: post.data.title,
	motif: post.data.editorial?.motif ?? null,
}));
console.log(JSON.stringify({
	published: published.length,
	seriesPosts: published.filter(post => post.data.series).length,
	series: new Set([...series.bySlug.values()].filter(Boolean).map(record => record.id)).size,
	seriesNameConflicts: series.inconsistent,
	// Parts that share a seriesOrder (or have none) are ordered by date on the series map.
	seriesOrderConflicts: findSeriesOrderConflicts(published),
	generatedCovers: coverReview.filter(cover => cover.motif).length,
	coverReview: coverReview.filter(cover => !cover.motif),
}, null, 2));
