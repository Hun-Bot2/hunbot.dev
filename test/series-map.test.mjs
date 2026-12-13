import assert from 'node:assert/strict';
import test from 'node:test';
import { buildSeriesMap, findSeriesOrderConflicts, getSeriesAnchor, spreadPositions } from '../src/utils/series-map.ts';

const post = (id, pubDate, data = {}) => ({ id, data: { title: id, pubDate: new Date(`${pubDate}T00:00:00Z`), ...data } });

const posts = [
	post('ko/devlog/blog/b2', '2025-10-28', { series: '블로그 개발일지', seriesOrder: 2 }),
	post('ko/devlog/blog/b6', '2026-02-06', { series: '블로그 개발일지', seriesOrder: 6 }),
	post('ko/devlog/blog/b1', '2025-11-02', { series: '블로그  개발일지', seriesOrder: 1 }),
	post('ko/devlog/llm/one', '2026-02-12', { series: '로컬 LLM 개발일지', seriesOrder: 1, informedBy: ['devlog/blog/b6'] }),
	post('ko/notes/loose', '2025-12-01'),
];

test('a series with two or more posts is a line, in declared order then date', () => {
	const map = buildSeriesMap(posts);
	assert.equal(map.lines.length, 1);
	assert.deepEqual(map.lines[0].stops.map((stop) => stop.id), ['ko/devlog/blog/b1', 'ko/devlog/blog/b2', 'ko/devlog/blog/b6']);
	assert.deepEqual(map.lines[0].stops.map((stop) => stop.index), [1, 2, 3]);
	// Spellings that differ only in spacing are one series; the most used one names it.
	assert.equal(map.lines[0].name, '블로그 개발일지');
});

test('one-post series and posts outside a series are kept apart from the lines', () => {
	const map = buildSeriesMap(posts);
	assert.deepEqual(map.singles.map((line) => line.name), ['로컬 LLM 개발일지']);
	assert.deepEqual(map.loose.map((stop) => stop.id), ['ko/notes/loose']);
	assert.equal(map.postCount, 5);
});

test('the axis runs from the first month to the month after the last, and dots sit on their dates', () => {
	const map = buildSeriesMap(posts);
	assert.equal(map.axis.start.toISOString().slice(0, 10), '2025-10-01');
	assert.equal(map.axis.end.toISOString().slice(0, 10), '2026-03-01');
	for (const stop of [...map.lines.flatMap((line) => line.stops), ...map.loose]) {
		assert.ok(stop.x >= 0 && stop.x <= 100, `${stop.id} is on the axis`);
	}
	const [first, second] = map.lines[0].stops;
	assert.ok(first.x > second.x, 'a stop keeps its date even when it is earlier in reading order');
	assert.equal(map.axis.ticks.length, 5);
	assert.deepEqual(map.axis.ticks.filter((tick) => tick.label).map((tick) => tick.label), ['2025.10', '2026.01']);
});

test('lineage is only what informedBy declares, shown from both ends', () => {
	const map = buildSeriesMap(posts);
	const single = map.singles[0].stops[0];
	assert.deepEqual(single.informedBy, [{ title: 'ko/devlog/blog/b6', url: '/ko/blog/devlog/blog/b6/' }]);
	const source = map.lines[0].stops.find((stop) => stop.id === 'ko/devlog/blog/b6');
	assert.deepEqual(source.informs.map((link) => link.url), ['/ko/blog/devlog/llm/one/']);
	assert.deepEqual(map.loose[0].informedBy, []);
});

test('reading time adds up per line, and is unknown when any part is', () => {
	const known = buildSeriesMap(posts, { minutes: () => 4 });
	assert.equal(known.lines[0].minutes, 12);
	const partly = buildSeriesMap(posts, { minutes: (entry) => (entry.id.endsWith('b6') ? null : 4) });
	assert.equal(partly.lines[0].minutes, null);
});

test('no posts gives an empty map, not an error', () => {
	const map = buildSeriesMap([]);
	assert.deepEqual([map.lines, map.singles, map.loose, map.axis.ticks, map.postCount], [[], [], [], [], 0]);
});

test('dots closer than the minimum gap are moved apart, in order and inside the axis', () => {
	assert.deepEqual(spreadPositions([10, 10, 10], 2), [10, 12, 14]);
	assert.deepEqual(spreadPositions([99, 100, 100], 2), [96, 98, 100]);
	assert.deepEqual(spreadPositions([50, 20], 2), [50, 20]);
	assert.deepEqual(spreadPositions([], 2), []);
});

test('a series anchor is stable for the spellings of one series and safe in a URL fragment', () => {
	assert.equal(getSeriesAnchor('Blog Devlog'), 'series-blog-devlog');
	assert.equal(getSeriesAnchor('blog_devlog'), 'series-blog-devlog');
	assert.equal(getSeriesAnchor('블로그 개발일지'), 'series-블로그-개발일지');
	assert.equal(getSeriesAnchor('Resume & Portfolio'), 'series-resume-portfolio');
	assert.equal(getSeriesAnchor('  '), 'series-untitled');
});

test('parts of a series that share an order, or have none, are reported per language', () => {
	const conflicts = findSeriesOrderConflicts([
		post('ko/a/one', '2026-01-01', { series: 'Alpha', seriesOrder: 1 }),
		post('ko/a/two', '2026-01-02', { series: 'alpha', seriesOrder: 1 }),
		post('ko/a/three', '2026-01-03', { series: 'Alpha', seriesOrder: 3 }),
		post('ko/a/four', '2026-01-04', { series: 'Alpha' }),
		post('en/a/one', '2026-01-01', { series: 'Alpha', seriesOrder: 1 }),
		post('ko/b/only', '2026-01-01', { series: 'Solo' }),
	]);
	assert.deepEqual(conflicts.map((conflict) => [conflict.lang, conflict.order, conflict.posts]), [
		['ko', null, ['ko/a/four']],
		['ko', 1, ['ko/a/one', 'ko/a/two']],
	]);
});
