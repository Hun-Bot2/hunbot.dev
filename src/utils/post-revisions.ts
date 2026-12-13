// Revision history of blog entries (docs/decisions/engineering-journal.md, Phase 1).
//
// `src/data/post-revisions.json` is written by `npm run revisions:update` from
// the repository's git history and committed. It is read here, not computed at
// build time, because a deployment build is a shallow clone with no history.
import data from '../data/post-revisions.json';

export type PostRevision = { date: string; added: number; removed: number };

const revisions = data.posts as Record<string, PostRevision[]>;

/** Days on which an entry's text was meaningfully changed after it was first committed; newest first. */
export function getPostRevisions(id: string): PostRevision[] {
	return revisions[id.toLowerCase()] ?? [];
}
