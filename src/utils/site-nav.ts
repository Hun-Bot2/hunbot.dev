// The site's primary navigation, in one place: which sections exist, which one
// the current page belongs to, the language links, and the way to the portfolio.
// The header and the footer both read it (docs/decisions/design-language-d.md).
import { getCollection } from 'astro:content';
import { PORTFOLIO_URL } from '../consts';
import { getDocumentLanguage, languages, type UILanguage } from '../i18n/ui';
import { getPublishedExplainers } from './explainers';
import { getPublishedSignals } from './signals';
import { getPublishedWeeklyNotes } from './weekly';

export type SectionId = 'blog' | 'research' | 'reading' | 'library' | 'explore';

type TranslationKey = 'nav.blog' | 'nav.research' | 'nav.reading' | 'nav.library' | 'nav.explore';

export type NavItem = {
	id: SectionId;
	labelKey: TranslationKey;
	href: string;
	/** 'page' on the section's own front page, 'true' anywhere below it. */
	current?: 'page' | 'true';
};

// Every section is always listed, and an empty one says so on its page
// (docs/decisions/site-structure.md, Revision 2026-10-23c #5). Setting this to
// true would leave a section with nothing published out of the navigation until
// its first entry; its routes would still build.
const HIDE_EMPTY_SECTIONS = false;

// Ordered by how a first visit unfolds (2026-12-13 refinement): the posts, the
// map that shows how they hang together, the curated material beside them, then
// the two study surfaces. Which sections exist is unchanged.
const SECTIONS: Array<{ id: SectionId; labelKey: TranslationKey; path: string; owns: string[] }> = [
	{ id: 'blog', labelKey: 'nav.blog', path: 'blog', owns: ['blog'] },
	{ id: 'explore', labelKey: 'nav.explore', path: 'explore', owns: ['explore'] },
	{ id: 'library', labelKey: 'nav.library', path: 'library', owns: ['library'] },
	// Reviews and learning paths belong to the Research surface.
	{ id: 'research', labelKey: 'nav.research', path: 'research', owns: ['research', 'reviews', 'paths'] },
	{ id: 'reading', labelKey: 'nav.reading', path: 'reading', owns: ['reading'] },
];

let emptySections: Promise<Set<SectionId>> | undefined;

function findEmptySections(): Promise<Set<SectionId>> {
	emptySections ??= (async () => {
		const empty = new Set<SectionId>();
		const [explainers, signals, weeklyNotes] = await Promise.all([
			getCollection('explainers'),
			getCollection('signals'),
			getCollection('weeklyNotes'),
		]);
		const reading =
			getPublishedExplainers(explainers).length +
			getPublishedSignals(signals).length +
			getPublishedWeeklyNotes(weeklyNotes).length;
		if (reading === 0) empty.add('reading');
		return empty;
	})();
	return emptySections;
}

/** The section a pathname belongs to, from the segment after the language. */
export function getSectionFromPath(pathname: string): { id: SectionId | null; isFront: boolean } {
	const segments = pathname.split('/').filter(Boolean);
	const section = SECTIONS.find((entry) => entry.owns.includes(segments[1] ?? ''));
	return { id: section?.id ?? null, isFront: segments.length === 2 && segments[1] === section?.path };
}

export async function getPrimaryNav(lang: UILanguage, pathname: string): Promise<NavItem[]> {
	const empty = HIDE_EMPTY_SECTIONS ? await findEmptySections() : new Set<SectionId>();
	const here = getSectionFromPath(pathname);
	return SECTIONS
		// The section being visited is always listed, so the reader can see where they are.
		.filter((section) => !empty.has(section.id) || section.id === here.id)
		.map((section) => ({
			id: section.id,
			labelKey: section.labelKey,
			href: `/${lang}/${section.path}/`,
			current: section.id === here.id ? (here.isFront ? 'page' : 'true') : undefined,
		}));
}

export type LanguageLink = {
	code: UILanguage;
	label: string;
	htmlLang: string;
	/** Absent when this page has no version in that language. */
	href?: string;
	current: boolean;
};

// Korean, Japanese, English: the order the posts are written in (Korean first,
// then its translations), and the owner's order (2026-12-13 refinement).
const LANGUAGE_ORDER: Array<{ code: UILanguage; label: string }> = [
	{ code: 'ko', label: languages.ko },
	{ code: 'jp', label: languages.jp },
	{ code: 'en', label: 'EN' },
];

/**
 * One link per language to this same page. `availableLangs` lists the languages
 * a post exists in; without it every language has the page.
 */
export function getLanguageLinks(pathname: string, lang: UILanguage, availableLangs?: readonly string[]): LanguageLink[] {
	const prefix = `/${lang}`;
	const rest = pathname === prefix ? '/' : pathname.startsWith(`${prefix}/`) ? pathname.slice(prefix.length) : pathname;
	const available = availableLangs && availableLangs.length > 0 ? new Set<string>([...availableLangs, lang]) : null;
	return LANGUAGE_ORDER.map(({ code, label }) => ({
		code,
		label,
		htmlLang: getDocumentLanguage(code),
		href: !available || available.has(code) ? `/${code}${rest}` : undefined,
		current: code === lang,
	}));
}

/** The portfolio in the reader's language, or null while no address is configured. */
export function getPortfolioUrl(lang: UILanguage, page: '' | 'about/' = ''): string | null {
	if (!PORTFOLIO_URL) return null;
	return `${PORTFOLIO_URL}/${getDocumentLanguage(lang)}/${page}`;
}
