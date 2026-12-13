// The series map: the blog's posts arranged as reading paths on one time axis
// (docs/decisions/design-language-d.md, "Refinement 2026-12-13").
//
// Everything here is read from frontmatter and nothing is inferred: a line is
// a declared `series`, a stop's place on it is `seriesOrder` then `pubDate`
// (the same order as the post's own previous / next links), its place on the
// axis is `pubDate`, and a link between two posts is a declared `informedBy`.
//
// Pure: no astro:content and no filesystem, so node --test can read it.

import { normalizeSeriesName } from './artifacts/series.ts';
import { getBlogSlugFromId, getBlogUrlFromId } from './blog-routing.ts';

export type MapPost = {
	id: string;
	data: {
		title: string;
		description?: string;
		pubDate: Date;
		series?: string;
		seriesOrder?: number;
		category?: string;
		informedBy?: string[];
	};
};

export type StopLink = { title: string; url: string };

export type SeriesStop = {
	id: string;
	title: string;
	description: string;
	url: string;
	date: Date;
	/** 1-based place in its series; 1 for a post outside a series. */
	index: number;
	/** Reading time in minutes, or null where it cannot be estimated. */
	minutes: number | null;
	/** Place on the shared time axis, 0 to 100. */
	x: number;
	/** The raw series text of the post, '' when it has none. */
	seriesName: string;
	/** Declared lineage: posts this one grew out of, and posts that grew out of it. */
	informedBy: StopLink[];
	informs: StopLink[];
};

export type SeriesLine = {
	key: string;
	/** In-page anchor of the line on the map page. */
	anchor: string;
	name: string;
	stops: SeriesStop[];
	first: Date;
	last: Date;
	/** Sum of the stops' reading times, or null when any is unknown. */
	minutes: number | null;
	/** The display bucket of the line's posts (ai, devlog, review, misc). */
	bucket: string;
};

export type AxisTick = { x: number; label: string | null };

export type SeriesMap = {
	/** Series with two or more posts, most recently active first. */
	lines: SeriesLine[];
	/** Series that have one post so far, newest first. */
	singles: SeriesLine[];
	/** Posts outside any series, newest first. */
	loose: SeriesStop[];
	axis: { start: Date; end: Date; ticks: AxisTick[] };
	postCount: number;
};

export type SeriesMapOptions = {
	/** Reading time of a post in minutes, or null. */
	minutes?: (post: MapPost) => number | null;
	/** Display bucket of a raw category. */
	bucket?: (category: string | undefined) => string;
	/**
	 * Smallest distance between two dots on one row, in axis percent. Dots
	 * closer than this are moved apart so each stays a separate target.
	 */
	minGap?: number;
};

/** In-page anchor of a series on the map page; stable while the spelling is. */
export function getSeriesAnchor(seriesName: string): string {
	const key = normalizeSeriesName(seriesName).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
	return `series-${key || 'untitled'}`;
}

/** Sort like `sortPostsBySeries` in blog.ts: declared order, then date. */
function bySeriesOrder(a: MapPost, b: MapPost): number {
	const aOrder = a.data.seriesOrder ?? Number.MAX_SAFE_INTEGER;
	const bOrder = b.data.seriesOrder ?? Number.MAX_SAFE_INTEGER;
	if (aOrder !== bOrder) return aOrder - bOrder;
	return a.data.pubDate.valueOf() - b.data.pubDate.valueOf();
}

function monthStart(date: Date, addMonths = 0): Date {
	return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + addMonths, 1));
}

function monthLabel(date: Date): string {
	return `${date.getUTCFullYear()}.${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

/**
 * Move values that sit closer than `minGap` apart, keeping their order and
 * staying inside 0..100. Values are taken and returned in the given order.
 */
export function spreadPositions(values: readonly number[], minGap: number): number[] {
	const order = values.map((value, index) => ({ value, index })).sort((a, b) => a.value - b.value || a.index - b.index);
	const placed: number[] = [];
	for (const [i, entry] of order.entries()) {
		placed.push(i === 0 ? entry.value : Math.max(entry.value, placed[i - 1] + minGap));
	}
	// Whatever was pushed past the end is pulled back from the right.
	let limit = 100;
	for (let i = placed.length - 1; i >= 0; i--) {
		placed[i] = Math.min(placed[i], limit);
		limit = placed[i] - minGap;
	}
	const result = new Array<number>(values.length);
	order.forEach((entry, i) => {
		result[entry.index] = Math.max(0, Math.round(placed[i] * 100) / 100);
	});
	return result;
}

/**
 * @param posts the published posts of ONE language
 */
export function buildSeriesMap(posts: readonly MapPost[], options: SeriesMapOptions = {}): SeriesMap {
	const minutesOf = options.minutes ?? (() => null);
	const bucketOf = options.bucket ?? ((category) => category ?? 'misc');

	if (posts.length === 0) {
		const now = monthStart(new Date());
		return { lines: [], singles: [], loose: [], axis: { start: now, end: monthStart(now, 1), ticks: [] }, postCount: 0 };
	}

	const times = posts.map((post) => post.data.pubDate.valueOf());
	const start = monthStart(new Date(Math.min(...times)));
	const end = monthStart(new Date(Math.max(...times)), 1);
	const span = end.valueOf() - start.valueOf();
	const xOf = (date: Date) => Math.round(((date.valueOf() - start.valueOf()) / span) * 10000) / 100;

	// Month ticks. Every month is a tick; a label goes on the first month and on
	// each quarter (each January once the range is longer than three years).
	const months = Math.round(span / (30.44 * 24 * 3600 * 1000));
	const ticks: AxisTick[] = [];
	for (let cursor = start, i = 0; cursor.valueOf() < end.valueOf(); cursor = monthStart(cursor, 1), i++) {
		const month = cursor.getUTCMonth();
		const labelled = months > 36 ? month === 0 : month % 3 === 0;
		// The first month is labelled unless a labelled month follows right after.
		const first = i === 0 && (months > 36 ? month < 9 : month % 3 !== 2);
		ticks.push({ x: xOf(cursor), label: labelled || first ? monthLabel(cursor) : null });
	}

	// Declared lineage, both ways, among these posts.
	const bySlug = new Map(posts.map((post) => [getBlogSlugFromId(post.id), post]));
	const toLink = (post: MapPost): StopLink => ({ title: post.data.title, url: getBlogUrlFromId(post.id) });
	const informs = new Map<string, StopLink[]>();
	const informedBy = new Map<string, StopLink[]>();
	for (const post of posts) {
		for (const ref of post.data.informedBy ?? []) {
			const source = bySlug.get(ref.trim().toLowerCase());
			if (!source || source.id === post.id) continue;
			informedBy.set(post.id, [...(informedBy.get(post.id) ?? []), toLink(source)]);
			informs.set(source.id, [...(informs.get(source.id) ?? []), toLink(post)]);
		}
	}

	const toStop = (post: MapPost, index: number): SeriesStop => ({
		id: post.id,
		title: post.data.title,
		description: post.data.description ?? '',
		url: getBlogUrlFromId(post.id),
		date: post.data.pubDate,
		index,
		minutes: minutesOf(post),
		x: xOf(post.data.pubDate),
		seriesName: post.data.series?.trim() ?? '',
		informedBy: informedBy.get(post.id) ?? [],
		informs: informs.get(post.id) ?? [],
	});

	const groups = new Map<string, MapPost[]>();
	const loosePosts: MapPost[] = [];
	for (const post of posts) {
		const name = post.data.series?.trim();
		if (!name) {
			loosePosts.push(post);
			continue;
		}
		const key = normalizeSeriesName(name);
		groups.set(key, [...(groups.get(key) ?? []), post]);
	}

	const allLines = [...groups].map(([key, members]): SeriesLine => {
		const ordered = [...members].sort(bySeriesOrder);
		const stops = ordered.map((post, i) => toStop(post, i + 1));
		// The most used spelling names the line (ties: the smallest), as in artifacts/series.ts.
		const spellings = new Map<string, number>();
		for (const post of members) spellings.set(post.data.series!.trim(), (spellings.get(post.data.series!.trim()) ?? 0) + 1);
		const name = [...spellings].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0][0];
		const buckets = new Map<string, number>();
		for (const post of members) buckets.set(bucketOf(post.data.category), (buckets.get(bucketOf(post.data.category)) ?? 0) + 1);
		const dates = stops.map((stop) => stop.date.valueOf());
		return {
			key,
			anchor: getSeriesAnchor(name),
			name,
			stops,
			first: new Date(Math.min(...dates)),
			last: new Date(Math.max(...dates)),
			minutes: stops.every((stop) => stop.minutes !== null) ? stops.reduce((sum, stop) => sum + stop.minutes!, 0) : null,
			bucket: [...buckets].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0][0],
		};
	});

	const byRecent = (a: SeriesLine, b: SeriesLine) => b.last.valueOf() - a.last.valueOf() || (a.key < b.key ? -1 : 1);
	const lines = allLines.filter((line) => line.stops.length > 1).sort(byRecent);
	const singles = allLines.filter((line) => line.stops.length === 1).sort(byRecent);
	const loose = loosePosts
		.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf())
		.map((post) => toStop(post, 1));

	// Dots that would overlap on a row are moved apart.
	const minGap = options.minGap ?? 1.7;
	const spread = (stops: SeriesStop[]) => {
		const xs = spreadPositions(stops.map((stop) => stop.x), minGap);
		stops.forEach((stop, i) => {
			stop.x = xs[i];
		});
	};
	for (const line of lines) spread(line.stops);
	spread([...singles.map((line) => line.stops[0]), ...loose]);

	return { lines, singles, loose, axis: { start, end, ticks }, postCount: posts.length };
}

export type SeriesOrderConflict = { lang: string; series: string; order: number | null; posts: string[] };

/**
 * Parts of one series, in one language, that share a `seriesOrder` or have
 * none. Their place on the route then falls back to the publication date,
 * which is rarely the order the author meant. Reported by `npm run post:audit`.
 */
export function findSeriesOrderConflicts(posts: MapPost[]): SeriesOrderConflict[] {
	const groups = new Map<string, { lang: string; series: string; order: number | null; posts: string[] }>();
	const sizes = new Map<string, number>();
	for (const post of posts) {
		const name = post.data.series?.trim();
		if (!name) continue;
		const lang = post.id.split('/')[0];
		const line = `${lang}\u0000${normalizeSeriesName(name)}`;
		sizes.set(line, (sizes.get(line) ?? 0) + 1);
		const order = post.data.seriesOrder ?? null;
		const key = `${line}\u0000${order}`;
		const group = groups.get(key) ?? { lang, series: name, order, posts: [] };
		group.posts.push(post.id);
		groups.set(key, group);
	}
	return [...groups.entries()]
		.filter(([key, group]) => (sizes.get(key.slice(0, key.lastIndexOf('\u0000'))) ?? 0) > 1 && (group.order === null || group.posts.length > 1))
		.map(([, group]) => ({ ...group, posts: group.posts.sort() }))
		.sort((a, b) => `${a.lang}${a.series}`.localeCompare(`${b.lang}${b.series}`) || (a.order ?? -1) - (b.order ?? -1));
}
