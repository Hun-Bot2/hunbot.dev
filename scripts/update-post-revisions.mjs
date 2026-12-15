// npm run revisions:update
//
// Writes src/data/post-revisions.json: for every blog entry, the days on which
// its file changed by MIN_CHANGED_LINES lines or more after its publication
// day (scripts/lib/post-revisions.mjs has the exact rule). Read from git history, so run it in a full clone (not a shallow
// one) and commit the result. Uncommitted edits are not history yet.
// docs/decisions/engineering-journal.md, Phase 1.
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { MIN_CHANGED_LINES, parseRevisions, readPubDay } from './lib/post-revisions.mjs';

const root = process.cwd();
const blog = join(root, 'src/content/blog');
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

if (git('rev-parse', '--is-shallow-repository').trim() === 'true') {
	console.error('This is a shallow clone: history is incomplete. Nothing was written.');
	process.exit(1);
}

const files = readdirSync(blog, { recursive: true, withFileTypes: true })
	.filter((entry) => entry.isFile() && /\.mdx?$/.test(entry.name))
	.map((entry) => join(entry.parentPath, entry.name))
	.sort();

const posts = {};
for (const file of files) {
	const path = relative(root, file);
	const revisions = parseRevisions(git('log', '--follow', '--numstat', '--date=short', '--format=@%ad', '--', path), {
		after: readPubDay(readFileSync(file, 'utf8')),
	});
	// The same id the content collection gives the entry: its path, lower-cased, without the extension.
	if (revisions.length > 0) posts[relative(blog, file).replace(/\.mdx?$/, '').toLowerCase()] = revisions;
}

writeFileSync(join(root, 'src/data/post-revisions.json'), `${JSON.stringify({ minChangedLines: MIN_CHANGED_LINES, posts }, null, '\t')}\n`);
console.log(`${Object.keys(posts).length} of ${files.length} entries have revisions → src/data/post-revisions.json`);
