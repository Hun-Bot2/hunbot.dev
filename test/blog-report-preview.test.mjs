import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { renderBlogReport } from '../scripts/lib/blog-report.mjs';

const demoPath = new URL('./fixtures/blog-report/weekly.json', import.meta.url);
const demo = () => JSON.parse(readFileSync(demoPath, 'utf8'));

test('the weekly preview uses the latest CI attempt, reports the serving deployment and ranks posts', () => {
	const input = demo();
	input.ci.attempts.reverse();
	const report = renderBlogReport(input);

	assert.equal(report.periodKey, 'weekly/2026-11-23');
	assert.match(report.body, /2026-11-23 00:00 ~ 2026-11-30 00:00 KST/);
	assert.match(report.body, /PR · 성공 1 · 실패 0/);
	assert.match(report.body, /main push .*진행 중 1.*100\.0% \(1\/1\)/);
	assert.match(report.body, /중앙값 60초 \(n=3\)/);
	assert.match(report.body, /실패 · 실행 15, 시도 1/);
	assert.doesNotMatch(report.body, /실패 · 실행 12/);
	assert.match(report.body, /준비 완료 1 · 오류 1/);
	assert.match(report.body, /현재 서빙 .*\/deployments\/demo-older-release/);
	assert.match(report.body, /전주 64회 · \+16회 · 25\.0%/);
	assert.match(report.body, /30회 · https:\/\/example\.invalid\/ko\/blog\/example\/\n- Example article · 12회/);
});

test('a confirmed zero is observable without dividing by a previous zero', () => {
	const input = demo();
	input.ci.attempts = [];
	input.cd.deployments = [];
	input.traffic.visits = 0;
	input.traffic.previousVisits = 0;
	input.traffic.referrers.rows = [];
	input.traffic.posts.rows = [];
	const { body } = renderBlogReport(input);

	assert.match(body, /CI · 확인\n- PR · 성공 0 · 실패 0/);
	assert.match(body, /이번 주 0회\n- 전주 0회 · 0회 · 증감률 미산출/);
	assert.match(body, /집계된 유입 출처 없음/);
	assert.match(body, /집계된 게시글 없음/);
	assert.doesNotMatch(body, /통과율|NaN|Infinity/);
});

test('unavailable or partially collected sources do not become zero totals or a complete ranking', () => {
	const input = demo();
	input.ci = { status: 'unavailable', reason: '조회 권한 없음' };
	input.cd = { ...input.cd, status: 'partial', reason: '배포 목록 일부 누락', serving: null };
	input.traffic.status = 'unavailable';
	input.traffic.reason = '조회 일시 실패';
	input.traffic.posts.status = 'partial';
	input.traffic.posts.reason = '다음 페이지 미수집';
	const { body } = renderBlogReport(input);

	assert.match(body, /CI · 미확인 · 조회 권한 없음/);
	assert.match(body, /프로덕션 배포 · 부분 집계 · 배포 목록 일부 누락/);
	assert.match(body, /현재 서빙 · 미확인/);
	assert.match(body, /GoatCounter 방문 집계 · 미확인/);
	assert.match(body, /인기 글 · 부분 집계 · 다음 페이지 미수집/);
	assert.doesNotMatch(body, /이번 주|전주 64회|Example article/);
});

test('a report requires a completed KST week and reuses the same period key when regenerated', () => {
	const input = demo();
	input.collectedAt = '2026-11-29T14:59:59Z';
	assert.throws(() => renderBlogReport(input), /완결된 주/);
	input.collectedAt = '2026-11-29T15:00:00Z';
	input.cd.serving = null;
	assert.equal(renderBlogReport(input).periodKey, renderBlogReport(demo()).periodKey);
	input.weekOf = '2026-11-24';
	assert.throws(() => renderBlogReport(input), /월요일/);
});

test('rejects duplicate CI attempts and refuses non-post routes or raw referral URLs', () => {
	const input = demo();
	input.ci.attempts.push(input.ci.attempts[0]);
	assert.throws(() => renderBlogReport(input), /중복된 CI 시도/);
	input.ci.attempts.pop();
	input.traffic.posts.rows[0].path = '/en/blog/categories/example/';
	assert.throws(() => renderBlogReport(input), /공개 블로그 글 경로/);
	input.traffic.posts.rows[0].path = '/en/blog/%2e%2e/example/';
	assert.throws(() => renderBlogReport(input), /공개 블로그 글 경로/);
	input.traffic.referrers.rows[0].label = 'https://example.invalid/?secret=fixture';
	assert.throws(() => renderBlogReport(input), /집계 이름/);
});

test('the CLI reads only the local fixture by default and accepts a local snapshot path', () => {
	const script = fileURLToPath(new URL('../scripts/preview-blog-report.mjs', import.meta.url));
	const builtIn = spawnSync(process.execPath, [script], { cwd: '/tmp', encoding: 'utf8' });
	assert.equal(builtIn.status, 0, builtIn.stderr);
	assert.match(builtIn.stdout, /^\[합성 데이터 미리보기\] weekly\/2026-11-23/);

	const provided = spawnSync(process.execPath, [script, fileURLToPath(demoPath)], { encoding: 'utf8' });
	assert.equal(provided.status, 0, provided.stderr);
	assert.match(provided.stdout, /^\[로컬 미리보기\] weekly\/2026-11-23/);
});
