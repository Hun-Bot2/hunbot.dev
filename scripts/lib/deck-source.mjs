// Reads one deck's entry from src/data/decks.ts as text, for the authoring
// scripts (deck:slides, review:new). The file is TypeScript and its entries
// are plain object literals, so the two scalar fields the scripts need are
// read with a pattern instead of loading the module.
import { readFileSync } from 'node:fs';

export const DECKS_FILE = 'src/data/decks.ts';

export function readDeckEntry(deckId, source = readFileSync(DECKS_FILE, 'utf8')) {
	const start = source.indexOf(`id: '${deckId}'`);
	if (start === -1) return null;
	const next = source.indexOf("\n\t{\n\t\tid: '", start);
	const block = source.slice(start, next === -1 ? source.length : next);
	const scalar = (field) => block.match(new RegExp(`\\b${field}:\\s*(?:'([^']*)'|(\\d+)|null)`));
	const pdf = scalar('pdfUrl');
	const pages = scalar('pdfPageCount');
	const slidesDir = block.match(/`(\/decks\/[A-Za-z0-9._\/-]+\/slides)\/\$\{/)?.[1]
		?? block.match(/'(\/decks\/[A-Za-z0-9._\/-]+\/slides)\/\d+\.[a-z]+'/)?.[1]
		?? null;
	const listed = block.match(/length:\s*(\d+)/)?.[1] ?? null;
	const literal = [...block.matchAll(/'\/decks\/[A-Za-z0-9._\/-]+\/slides\/\d+\.[a-z]+'/g)].length;
	return {
		id: deckId,
		pdfUrl: pdf?.[1] ?? null,
		pdfPageCount: pages?.[2] ? Number(pages[2]) : null,
		slidesDir,
		slideCount: listed ? Number(listed) : literal,
	};
}
