import { readFileSync } from 'node:fs';
import { renderBlogReport } from './lib/blog-report.mjs';

const args = process.argv.slice(2);
const demo = new URL('../test/fixtures/blog-report/weekly.json', import.meta.url);

try {
	if (args.length > 1 || args[0]?.startsWith('-')) {
		throw new Error('사용법 · npm run report:preview -- [스냅샷.json]');
	}
	const report = renderBlogReport(readSnapshot(args[0] ?? demo));
	const previewLabel = args.length ? '로컬 미리보기' : '합성 데이터 미리보기';
	console.log(`[${previewLabel}] ${report.periodKey}\n${report.subject}\n\n${report.body}`);
} catch (error) {
	console.error(error.message);
	process.exitCode = 1;
}

function readSnapshot(path) {
	try {
		return JSON.parse(readFileSync(path, 'utf8'));
	} catch {
		throw new Error('스냅샷 파일을 읽거나 JSON으로 해석할 수 없습니다.');
	}
}
