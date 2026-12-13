// Turns `git log --follow --numstat` output for one file into its revisions.
// Pure, so node --test can read it (test/post-revisions.test.mjs).

/** Changes smaller than this are frontmatter edits, typo fixes and mass renames, not revisions. */
export const MIN_CHANGED_LINES = 8;

/**
 * @param {string} log lines of `@<YYYY-MM-DD>` followed by `<added>\t<removed>\t<path>`, newest commit first
 * @param {{ after?: string, minChangedLines?: number }} [options] `after`: the entry's publication day;
 *        changes on or before it are drafting, not revision
 * @returns {Array<{date: string, added: number, removed: number}>} one entry per day, newest first
 */
export function parseRevisions(log, { after = '', minChangedLines = MIN_CHANGED_LINES } = {}) {
	const commits = [];
	let date = null;
	for (const line of log.split('\n')) {
		if (line.startsWith('@')) {
			date = line.slice(1).trim();
			continue;
		}
		const match = /^(\d+)\t(\d+)\t/.exec(line);
		if (match && date) commits.push({ date, added: Number(match[1]), removed: Number(match[2]) });
	}
	commits.reverse(); // oldest first
	// The first commit is the entry being written, not a revision of it.
	commits.shift();

	const days = new Map();
	for (let index = 0; index < commits.length; index += 1) {
		const commit = commits[index];
		const next = commits[index + 1];
		// A file emptied in one commit and filled again in the next was regenerated
		// or moved through a stub. Neither half says the author revised the text.
		if (commit.added === 0 && commit.removed > 0 && next && next.removed === 0 && next.added > 0) {
			index += 1;
			continue;
		}
		if (commit.date <= after) continue;
		const day = days.get(commit.date) ?? { date: commit.date, added: 0, removed: 0 };
		day.added += commit.added;
		day.removed += commit.removed;
		days.set(commit.date, day);
	}
	return [...days.values()].filter((day) => day.added + day.removed >= minChangedLines).sort((a, b) => b.date.localeCompare(a.date));
}

/** The publication day declared in an entry's frontmatter, as YYYY-MM-DD, or '' when it has none. */
export function readPubDay(source) {
	const frontmatter = /^---\n([\s\S]*?)\n---/.exec(source)?.[1] ?? '';
	const value = /^pubDate:\s*['"]?([^'"\n]+)/m.exec(frontmatter)?.[1]?.trim();
	if (!value) return '';
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}
