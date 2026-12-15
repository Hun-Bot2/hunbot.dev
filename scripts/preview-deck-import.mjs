import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
	copyFileSync, createReadStream, mkdirSync, mkdtempSync, readFileSync,
	realpathSync, rmSync, statSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const digest = /^[a-f0-9]{64}$/;
const annotationFields = ['title', 'alt', 'notes', 'sources'];
const [pdfPath, mapPath, previousPath, ...extra] = process.argv.slice(2);

try {
	if (!pdfPath || !mapPath || extra.length) {
		throw new Error('Usage: npm run deck:preview -- <source.pdf> <page-map.json> [previous-manifest.json]');
	}
	const map = readJson(mapPath, 'Page map');
	validateSelection(map, 'Page map');
	for (const slide of map.slides) {
		for (const field of Object.keys(slide)) {
			if (field !== 'id' && field !== 'page' && !annotationFields.includes(field)) {
				throw new Error(`Unknown page-map field for ${slide.id}: ${field}.`);
			}
		}
	}
	const previous = previousPath ? readJson(previousPath, 'Previous manifest') : null;
	if (previousPath) {
		validateSelection(previous, 'Previous manifest');
		if (previous.deckId !== map.deckId || !digest.test(previous.revision) ||
			previous.slides.some((slide) => !digest.test(slide.imageSha256))) {
			throw new Error('Previous manifest must be a generated preview for this deck ID.');
		}
	}
	if (!statSync(pdfPath).isFile()) throw new Error('PDF input must be a regular file.');

	const manifestPath = await createPreview(pdfPath, map, previous);
	console.log(manifestPath);
} catch (error) {
	console.error(error.message);
	process.exitCode = 1;
}

async function createPreview(input, map, previous) {
	const tempRoot = realpathSync(tmpdir());
	const repoRoot = realpathSync(fileURLToPath(new URL('../', import.meta.url)));
	const tempLocation = relative(repoRoot, tempRoot);
	if (!isAbsolute(tempLocation) && tempLocation !== '..' && !tempLocation.startsWith(`..${sep}`)) {
		throw new Error('Use a temporary directory outside this repository for deck previews.');
	}
	const output = mkdtempSync(join(tempRoot, 'hunbot-deck-'));
	const snapshot = join(output, 'input.pdf');
	try {
		// Hash and render the same bytes even if the export is replaced during import.
		copyFileSync(input, snapshot);
		const info = poppler('pdfinfo', [snapshot]);
		const pageCount = Number(info.match(/^Pages:\s+(\d+)$/m)?.[1]);
		if (!Number.isSafeInteger(pageCount) || pageCount < 1 || !/^Encrypted:\s+no\b/m.test(info)) {
			throw new Error('Expected an unencrypted PDF with a readable page count.');
		}
		if (map.slides.some(({ page }) => page > pageCount)) {
			throw new Error(`Page map references a page outside the ${pageCount}-page PDF.`);
		}
		const hash = createHash('sha256');
		for await (const chunk of createReadStream(snapshot)) hash.update(chunk);
		const revision = hash.digest('hex');
		const renderer = poppler('pdftoppm', ['-v']).split('\n')[0];
		const previousSlides = new Map(previous?.slides.map((slide) => [slide.id, slide]));
		mkdirSync(join(output, 'slides'));
		mkdirSync(join(output, 'thumbnails'));
		const slides = map.slides.toSorted((a, b) => a.page - b.page).map((slide) => {
			const oldSlide = previousSlides.get(slide.id);
			return renderSlide(snapshot, output, map.deckId, slide, oldSlide);
		});
		const changes = describeChanges(slides, previousSlides);
		const manifest = {
			deckId: map.deckId,
			revision,
			previousRevision: previous?.revision ?? null,
			pageCount,
			renderer,
			slides,
			changes,
		};
		rmSync(snapshot);
		const manifestPath = join(output, 'manifest.json');
		writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, { flag: 'wx' });
		return manifestPath;
	} catch (error) {
		rmSync(output, { recursive: true, force: true });
		throw error;
	}
}

function renderSlide(snapshot, output, deckId, current, previous) {
	const { id, page } = current;
	const selection = ['-f', String(page), '-l', String(page)];
	const pageInfo = poppler('pdfinfo', [...selection, snapshot]);
	const size = pageInfo.match(/^Page(?:\s+\d+)?\s+size:\s+([\d.]+)\s+x\s+([\d.]+)\s+pts\b/m);
	const rotation = Number(pageInfo.match(/^Page(?:\s+\d+)?\s+rot:\s+(\d+)$/m)?.[1]);
	const [widthPt, heightPt] = size?.slice(1).map(Number) ?? [];
	if (!(widthPt > 0 && heightPt > 0) || ![0, 90, 180, 270].includes(rotation)) {
		throw new Error(`Could not determine dimensions and rotation for PDF page ${page}.`);
	}
	const image = `slides/${id}.jpg`;
	const thumbnail = `thumbnails/${id}.jpg`;
	renderJpeg(image, '1440', '88');
	renderJpeg(thumbnail, '320', '78');
	const annotations = {};
	for (const field of annotationFields) {
		const value = current[field] ?? previous?.[field];
		if (value !== undefined) annotations[field] = value;
	}
	return {
		id, page,
		anchor: `${deckId}-slide-${id}`,
		sourceFragment: `#page=${page}`,
		widthPt, heightPt, rotation, image, thumbnail,
		imageSha256: createHash('sha256').update(readFileSync(join(output, image))).digest('hex'),
		...annotations,
	};

	function renderJpeg(path, edge, quality) {
		const target = join(output, path);
		poppler('pdftoppm', [...selection, '-cropbox', '-singlefile', '-scale-to', edge,
			'-jpeg', '-jpegopt', `quality=${quality}`, snapshot, target.slice(0, -4)]);
		if (statSync(target).size === 0) throw new Error(`Empty image for PDF page ${page}.`);
	}
}

function describeChanges(slides, previous) {
	const currentIds = new Set(slides.map((slide) => slide.id));
	const changes = [];
	for (const slide of slides) {
		const before = previous.get(slide.id);
		if (!before) {
			changes.push({ id: slide.id, toPage: slide.page });
			continue;
		}
		const visual = before.imageSha256 !== slide.imageSha256;
		const annotations = annotationFields.some((field) => JSON.stringify(before[field]) !== JSON.stringify(slide[field]));
		if (before.page !== slide.page || visual || annotations) {
			changes.push({ id: slide.id, fromPage: before.page, toPage: slide.page, visual, annotations });
		}
	}
	for (const [id, slide] of previous) {
		if (!currentIds.has(id)) changes.push({ id, fromPage: slide.page });
	}
	return changes;
}

function validateSelection(data, label) {
	if (typeof data?.deckId !== 'string' || data.deckId.length > 80 || !slug.test(data.deckId) ||
		!Array.isArray(data.slides) || data.slides.length === 0) {
		throw new Error(`${label} requires a deck ID and at least one slide.`);
	}
	const ids = new Set();
	const pages = new Set();
	for (const slide of data.slides) {
		if (typeof slide?.id !== 'string' || slide.id.length > 80 || !slug.test(slide.id) ||
			!Number.isSafeInteger(slide.page) || slide.page < 1 || ids.has(slide.id) || pages.has(slide.page)) {
			throw new Error(`${label} requires unique lowercase slide IDs and unique positive page numbers.`);
		}
		for (const field of annotationFields) {
			if (!Object.hasOwn(slide, field)) continue;
			const value = slide[field];
			const valid = field === 'sources'
				? Array.isArray(value) && value.every((source) => typeof source === 'string' && source.trim())
				: typeof value === 'string';
			if (!valid) throw new Error(`${label}: invalid ${field} for ${slide.id}.`);
		}
		ids.add(slide.id);
		pages.add(slide.page);
	}
}

function readJson(path, label) {
	try {
		return JSON.parse(readFileSync(path, 'utf8'));
	} catch {
		throw new Error(`${label} file could not be read as JSON.`);
	}
}

function poppler(command, args) {
	const result = spawnSync(command, args, { encoding: 'utf8', env: { ...process.env, LC_ALL: 'C' } });
	if (result.error?.code === 'ENOENT') throw new Error(`${command} from Poppler is required for local previews.`);
	if (result.status !== 0) throw new Error(`${command} could not inspect or render the PDF.`);
	return result.stdout || result.stderr;
}
