import assert from 'node:assert/strict';
import test from 'node:test';
import { parseRevisions, readPubDay } from '../scripts/lib/post-revisions.mjs';

const log = (...commits) => commits.map(([date, added, removed]) => `@${date}\n\n${added}\t${removed}\tsrc/content/blog/ko/a.mdx`).join('\n');

test('the commit that created the entry is not a revision', () => {
	assert.deepEqual(parseRevisions(log(['2026-01-01', 120, 0])), []);
});

test('changes are grouped by day, newest first, and small ones are dropped', () => {
	const revisions = parseRevisions(log(
		['2026-03-02', 1, 1],
		['2026-02-10', 20, 5],
		['2026-02-10', 4, 4],
		['2026-01-20', 9, 0],
		['2026-01-01', 120, 0],
	));
	assert.deepEqual(revisions, [
		{ date: '2026-02-10', added: 24, removed: 9 },
		{ date: '2026-01-20', added: 9, removed: 0 },
	]);
});

test('a file emptied and then filled again is not two revisions', () => {
	const revisions = parseRevisions(log(
		['2026-09-10', 115, 0],
		['2026-04-15', 0, 88],
		['2025-11-18', 88, 0],
	));
	assert.deepEqual(revisions, []);
});

test('a removal that is not followed by a refill is kept', () => {
	assert.deepEqual(parseRevisions(log(['2026-02-01', 0, 30], ['2026-01-01', 100, 0])), [{ date: '2026-02-01', added: 0, removed: 30 }]);
});

test('changes on or before the publication day are drafting, not revision', () => {
	const revisions = parseRevisions(log(
		['2026-06-23', 30, 12],
		['2026-06-21', 40, 10],
		['2026-06-10', 50, 0],
		['2026-06-01', 10, 0],
	), { after: '2026-06-21' });
	assert.deepEqual(revisions, [{ date: '2026-06-23', added: 30, removed: 12 }]);
});

test('a rename line with no line counts is ignored', () => {
	assert.deepEqual(parseRevisions('@2026-02-01\n\n0\t0\tsrc/{a => b}/x.mdx\n@2026-01-01\n\n10\t0\tsrc/a/x.mdx'), []);
});

test('the publication day comes from frontmatter only', () => {
	assert.equal(readPubDay("---\ntitle: 'x'\npubDate: '2026-06-21'\n---\nbody"), '2026-06-21');
	assert.equal(readPubDay('---\ntitle: x\npubDate: 2026-06-21T09:00:00+09:00\n---\n'), '2026-06-21');
	assert.equal(readPubDay('pubDate: 2026-06-21\n'), '');
	assert.equal(readPubDay(''), '');
});
