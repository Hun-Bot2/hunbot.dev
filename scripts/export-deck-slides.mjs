// npm run deck:slides -- <deck-id>
//
// Renders a deck's PDF into slide images so the deck can be read inline
// (PresentationEmbed, and <Slide> in a review). Works for any PDF, including
// one exported from Figma Slides. Rendering uses pdftoppm from poppler on the
// author's machine; nothing is added to the site's dependencies and nothing
// runs at build time. The images are committed like any other public asset.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DECKS_FILE, readDeckEntry } from './lib/deck-source.mjs';

const WIDTH = 1600;
const QUALITY = 82;
const [deckId, extra] = process.argv.slice(2);

function fail(message) {
	console.error(message);
	process.exit(1);
}

if (!deckId || extra) fail('Usage: npm run deck:slides -- <deck-id>');
const deck = readDeckEntry(deckId);
if (!deck) fail(`No deck "${deckId}" in ${DECKS_FILE}. Add its entry first.`);
if (!deck.pdfUrl) fail(`Deck "${deckId}" has no pdfUrl to render.`);

const pdfPath = join('public', deck.pdfUrl);
if (!existsSync(pdfPath)) fail(`Missing file: ${pdfPath}`);
const outDir = join(dirname(pdfPath), 'slides');
const publicDir = dirname(deck.pdfUrl) + '/slides';

try {
	execFileSync('pdftoppm', ['-v'], { stdio: 'ignore' });
} catch {
	fail('pdftoppm was not found. Install poppler (macOS: brew install poppler) and run again.');
}

if (existsSync(outDir) && readdirSync(outDir).length > 0) {
	fail(`${outDir} already has files. Remove the folder first if the slides should be rendered again.`);
}
mkdirSync(outDir, { recursive: true });

const prefix = join(outDir, 'render');
try {
	execFileSync('pdftoppm', ['-jpeg', '-jpegopt', `quality=${QUALITY},progressive=y`, '-scale-to-x', String(WIDTH), '-scale-to-y', '-1', pdfPath, prefix], { stdio: 'inherit' });
} catch {
	rmSync(outDir, { recursive: true, force: true });
	fail(`pdftoppm could not render ${pdfPath}.`);
}

const rendered = readdirSync(outDir)
	.map((name) => ({ name, page: Number(name.match(/^render-(\d+)\.jpg$/)?.[1]) }))
	.filter((file) => Number.isInteger(file.page))
	.sort((a, b) => a.page - b.page);
if (rendered.length === 0) fail(`No pages were rendered from ${pdfPath}.`);
for (const { name, page } of rendered) {
	renameSync(join(outDir, name), join(outDir, `${String(page).padStart(3, '0')}.jpg`));
}

const count = rendered.length;
console.log(`${count} slide image(s) written to ${outDir}`);
console.log(`\nIn ${DECKS_FILE}, set these fields on "${deckId}":\n`);
console.log(`\t\ttype: 'slides',`);
console.log(`\t\tpdfPageCount: ${count},`);
console.log(`\t\tslides: Array.from(`);
console.log(`\t\t\t{ length: ${count} },`);
console.log(`\t\t\t(_, index) => \`${publicDir}/\${String(index + 1).padStart(3, '0')}.jpg\`,`);
console.log(`\t\t),`);
console.log('\nLook through the images before committing: they are published as they are.');
