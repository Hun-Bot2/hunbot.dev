// npm run review:new -- <ko|jp|en> <slug> [--deck <deck-id>]
//
// Starts a slide-led paper review as a blog draft
// (docs/decisions/engineering-journal.md, Phase 2). The sections are the
// order the review is defended in. With --deck, every slide of the deck is
// placed in order with room for the words beside it: the presentation
// already exists, and the review is that presentation written down.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { BLOG_LANGUAGES } from '../src/utils/blog-routing.ts';
import { DECKS_FILE, readDeckEntry } from './lib/deck-source.mjs';

const SECTIONS = {
	ko: ['선수 지식', '문제', '수학적 기초', '방법', '증거', '한계', '방어 질문'],
	jp: ['前提知識', '問題', '数学的基礎', '手法', '根拠', '限界', '想定質問'],
	en: ['Prerequisites', 'Problem', 'Mathematical foundations', 'Method', 'Evidence', 'Limitations', 'Defense questions'],
};
const HINTS = {
	ko: { slides: '슬라이드를 해당 절 아래로 옮기고, 태그 사이에 그 슬라이드에서 할 말을 쓴다.', prerequisite: '[글이나 자료 제목](/ko/...) — 왜 먼저 알아야 하는지', question: '질문', answer: '답' },
	jp: { slides: 'スライドを該当する節の下へ移し、タグの間にそのスライドで話す内容を書く。', prerequisite: '[記事や資料のタイトル](/jp/...) — 先に知っておく理由', question: '質問', answer: '答え' },
	en: { slides: 'Move each slide under its section and write what you would say beside it between the tags.', prerequisite: '[Post or resource title](/en/...) — why it comes first', question: 'Question', answer: 'Answer' },
};

const args = process.argv.slice(2);
const deckFlag = args.indexOf('--deck');
const deckId = deckFlag === -1 ? null : args[deckFlag + 1];
const positional = deckFlag === -1 ? args : [...args.slice(0, deckFlag), ...args.slice(deckFlag + 2)];
const [lang, slug, extra] = positional;

function fail(message) {
	console.error(message);
	process.exit(1);
}

if (extra || !BLOG_LANGUAGES.includes(lang) || !slug || !/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/.test(slug) || (deckFlag !== -1 && !deckId)) {
	fail('Usage: npm run review:new -- <ko|jp|en> <slug> [--deck <deck-id>]');
}

let deck = null;
if (deckId) {
	deck = readDeckEntry(deckId);
	if (!deck) fail(`No deck "${deckId}" in ${DECKS_FILE}.`);
	if (!deck.slideCount) fail(`Deck "${deckId}" has no slide images yet. Run: npm run deck:slides -- ${deckId}`);
}

// The slide's own text, when the PDF has a text layer, becomes the image's
// alt text: the author's words, not a generated description.
function slideText(page) {
	if (!deck?.pdfUrl) return '';
	try {
		const text = execFileSync('pdftotext', ['-f', String(page), '-l', String(page), '-layout', join('public', deck.pdfUrl), '-'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
		const flat = text.replace(/\s+/g, ' ').replace(/["{}<>]/g, '').trim();
		return flat.length > 160 ? flat.slice(0, 159).trimEnd() + '…' : flat;
	} catch {
		return '';
	}
}

const base = resolve('src/content/blog', lang, 'paper-review', slug);
for (const extension of ['.md', '.mdx']) {
	if (existsSync(base + extension)) fail('Review already exists: ' + relative(process.cwd(), base + extension));
}

const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
const [prerequisites, ...middle] = SECTIONS[lang];
const defense = middle.pop();
const hint = HINTS[lang];
const lines = [
	'---',
	"title: ''",
	"description: ''",
	`pubDate: '${today}'`,
	"category: 'paper_review'",
	"stage: 'notes'",
	'papers: []',
	'draft: true',
	'---',
	'',
	`<Prerequisites title="${prerequisites}">`,
	'',
	`- ${hint.prerequisite}`,
	'',
	'</Prerequisites>',
	'',
	...middle.flatMap((section) => [`## ${section}`, '']),
];
if (deck) {
	lines.push(`{/* ${hint.slides} */}`, '');
	for (let page = 1; page <= deck.slideCount; page += 1) {
		const alt = slideText(page);
		lines.push(`<Slide deck="${deck.id}" n={${page}}${alt ? ` alt="${alt}"` : ''}>`, '', '</Slide>', '');
	}
}
lines.push(`## ${defense}`, '', `<Defense q="${hint.question}">`, '', hint.answer, '', '</Defense>', '');

const path = base + '.mdx';
mkdirSync(dirname(path), { recursive: true });
writeFileSync(path, lines.join('\n'), { flag: 'wx' });
console.log(relative(process.cwd(), path));
console.log(`/__drafts/${lang}/paper-review/${slug}/`);
