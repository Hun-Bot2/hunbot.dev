import assert from 'node:assert/strict';

const sourceLabels = { complete: '확인', partial: '부분 집계', unavailable: '미확인' };
const ciGroups = [['pr', 'PR'], ['main', 'main push'], ['manual', '수동 실행']];
const ciStatuses = [
	['success', '성공'], ['failure', '실패'], ['cancelled', '취소'],
	['pending', '진행 중'], ['other', '기타'],
];
const deploymentStatuses = [
	['ready', '준비 완료'], ['error', '오류'], ['canceled', '취소'],
	['pending', '진행 중'], ['other', '기타'],
];

export function renderBlogReport(snapshot) {
	const period = reportPeriod(snapshot?.weekOf);
	const collected = utcInstant(snapshot.collectedAt);
	assert.ok(collected >= period.end, '완결된 주의 스냅샷이 필요합니다.');
	assert.ok(
		snapshot.blogOrigin === 'https://hun-bot.dev' || snapshot.blogOrigin === 'https://example.invalid',
		'블로그 원본 주소를 확인할 수 없습니다.',
	);

	const body = [
		`기간 ${snapshot.weekOf} 00:00 ~ ${period.endDate} 00:00 KST (종료 시각 제외)`,
		`수집 시각 ${collected.toISOString()}`,
		'',
		...renderCI(snapshot.ci),
		'',
		...renderDeployments(snapshot.cd, collected),
		'',
		...renderTraffic(snapshot.traffic, snapshot.blogOrigin),
	].join('\n');

	return {
		periodKey: `weekly/${snapshot.weekOf}`,
		subject: `[hun-bot.dev] 주간 운영 보고 · ${snapshot.weekOf}`,
		body,
	};
}

function reportPeriod(weekOf) {
	assert.match(weekOf ?? '', /^\d{4}-\d{2}-\d{2}$/, '주 시작일을 YYYY-MM-DD로 지정합니다.');
	const monday = new Date(`${weekOf}T00:00:00Z`);
	assert.ok(
		monday.getUTCDay() === 1 && monday.toISOString().startsWith(weekOf),
		'주 시작일은 유효한 월요일이어야 합니다.',
	);
	monday.setUTCDate(monday.getUTCDate() + 7);
	const endDate = monday.toISOString().slice(0, 10);
	return { endDate, end: new Date(`${endDate}T00:00:00+09:00`) };
}

function utcInstant(value) {
	assert.match(value ?? '', /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/, '수집 시각은 UTC ISO 형식이어야 합니다.');
	const instant = new Date(value);
	assert.ok(Number.isFinite(+instant), '수집 시각을 확인할 수 없습니다.');
	const normalized = value.includes('.') ? value : value.replace(/Z$/, '.000Z');
	assert.equal(instant.toISOString(), normalized, '유효한 수집 시각이어야 합니다.');
	return instant;
}

function heading(source, label) {
	assert.ok(source && Object.hasOwn(sourceLabels, source.status), '소스의 집계 상태가 필요합니다.');
	if (source.status === 'complete') return `${label} · ${sourceLabels.complete}`;
	return `${label} · ${sourceLabels[source.status]} · ${oneLine(source.reason)}`;
}

function renderCI(source) {
	const lines = [heading(source, 'CI')];
	if (source.status === 'unavailable') return lines;

	const latestByRun = new Map();
	const seen = new Set();
	for (const run of source.attempts) {
		assert.ok(Number.isSafeInteger(run.id) && run.id > 0, 'CI 실행 ID가 필요합니다.');
		assert.ok(Number.isSafeInteger(run.attempt) && run.attempt > 0, 'CI 시도 ID가 필요합니다.');
		assert.ok(ciGroups.some(([key]) => key === run.group), 'CI 그룹을 확인할 수 없습니다.');
		assert.ok(ciStatuses.some(([key]) => key === run.status), 'CI 실행 상태를 확인할 수 없습니다.');
		const key = `${run.id}/${run.attempt}`;
		assert.ok(!seen.has(key), '중복된 CI 시도가 있습니다.');
		seen.add(key);
		const latest = latestByRun.get(run.id);
		assert.ok(!latest || latest.group === run.group, 'CI 실행의 그룹이 일치하지 않습니다.');
		if (!latest || run.attempt > latest.attempt) latestByRun.set(run.id, run);
	}
	const runs = [...latestByRun.values()];
	for (const [group, label] of ciGroups) {
		const counts = countByStatus(runs.filter(run => run.group === group), ciStatuses);
		const eligible = counts.success + counts.failure;
		const rate = source.status === 'complete' && eligible > 0
			? ` · 통과율 ${percentage(counts.success / eligible)} (${counts.success}/${eligible})`
			: '';
		lines.push(`- ${label} · ${formatCounts(counts, ciStatuses)}${rate}`);
	}
	const timings = runs
		.filter(run => (run.status === 'success' || run.status === 'failure') && Number.isFinite(run.durationSeconds) && run.durationSeconds >= 0)
		.map(run => run.durationSeconds)
		.sort((a, b) => a - b);
	if (timings.length && source.status === 'complete') {
		const middle = Math.floor(timings.length / 2);
		const median = timings.length % 2 ? timings[middle] : timings[middle - 1] / 2 + timings[middle] / 2;
		lines.push(`- 실행 시간 중앙값 ${median}초 (n=${timings.length})`);
	} else {
		lines.push('- 실행 시간 중앙값 미산출');
	}
	const failed = runs.filter(run => run.status === 'failure');
	for (const run of failed) {
		lines.push(`- 실패 · 실행 ${run.id}, 시도 ${run.attempt}${run.failedStep ? ` · ${oneLine(run.failedStep)}` : ''}${reference(run.url)}`);
	}
	return lines;
}

function renderDeployments(source, collected) {
	const lines = [heading(source, '프로덕션 배포')];
	if (source.status !== 'unavailable') {
		const ids = new Set();
		for (const item of source.deployments) {
			const id = oneLine(item.id);
			assert.ok(!ids.has(id), '중복된 배포 ID가 있습니다.');
			assert.ok(deploymentStatuses.some(([key]) => key === item.status), '배포 상태를 확인할 수 없습니다.');
			ids.add(id);
		}
		lines.push(`- ${formatCounts(countByStatus(source.deployments, deploymentStatuses), deploymentStatuses)}`);
		for (const item of source.deployments.filter(item => item.status === 'error')) {
			lines.push(`- 실패 · ${oneLine(item.id)}${reference(item.url)}`);
		}
	}
	const current = source.serving;
	if (!current) {
		lines.push('- 현재 서빙 · 미확인');
	} else {
		const observed = utcInstant(current.observedAt);
		assert.ok(observed <= collected, '서빙 확인 시각이 수집 시각보다 늦습니다.');
		lines.push(`- 현재 서빙 · ${gitSha(current.sha)} · ${observed.toISOString()}${reference(current.url)}`);
	}
	return lines;
}

function renderTraffic(source, blogOrigin) {
	const lines = [heading(source, 'GoatCounter 방문 집계')];
	if (source.status === 'complete') {
		const visits = count(source.visits);
		lines.push(`- 이번 주 ${visits}회`);
		if (source.previousVisits == null) {
			lines.push('- 전주 비교 미산출');
		} else {
			const previous = count(source.previousVisits);
			const change = visits - previous;
			const delta = change > 0 ? `+${change}` : change;
			const rate = previous ? percentage(change / previous) : '증감률 미산출';
			lines.push(`- 전주 ${previous}회 · ${delta}회 · ${rate}`);
		}
	}
	lines.push(heading(source.referrers, '유입 출처'));
	if (source.referrers.status === 'complete') {
		const referrers = rankedRows(source.referrers.rows, referrerLabel);
		for (const item of referrers) {
			lines.push(`- ${item.key} · ${item.visits}회`);
		}
		if (referrers.length === 0) lines.push('- 집계된 유입 출처 없음');
	}
	lines.push(heading(source.posts, '인기 글'));
	if (source.posts.status === 'complete') {
		const posts = rankedRows(source.posts.rows, row => postUrl(row.path, blogOrigin));
		for (const item of posts) {
			lines.push(`- ${oneLine(item.row.title)} · ${item.visits}회 · ${item.key}`);
		}
		if (posts.length === 0) lines.push('- 집계된 게시글 없음');
	}
	return lines;
}

function rankedRows(rows, keyFor) {
	const keys = new Set();
	const items = rows.map(row => {
		const key = keyFor(row);
		assert.ok(!keys.has(key), '순위 입력에 중복 항목이 있습니다.');
		keys.add(key);
		return { row, key, visits: count(row.visits) };
	});
	return items.filter(item => item.visits > 0)
		.sort((a, b) => b.visits - a.visits || (a.key < b.key ? -1 : 1))
		.slice(0, 5);
}

function referrerLabel(row) {
	const label = oneLine(row.label);
	assert.doesNotMatch(label, /[/?#@]/, '유입 출처는 URL 대신 집계 이름으로 제공해야 합니다.');
	return label;
}

function postUrl(rawPath, origin) {
	const path = decodeURIComponent(oneLine(rawPath));
	assert.match(path, /^\/(ko|jp|en)\/blog\/(?!categories\/)(?:[\p{L}\p{M}\p{N}._~-]+\/)+$/u, '공개 블로그 글 경로가 필요합니다.');
	assert.doesNotMatch(path, /\/\.{1,2}\//, '공개 블로그 글 경로가 필요합니다.');
	return new URL(path, origin).href;
}

function gitSha(value) {
	assert.match(value ?? '', /^[0-9a-f]{40}$/, '배포 SHA가 필요합니다.');
	return value.slice(0, 12);
}

function oneLine(text) {
	assert.ok(typeof text === 'string' && text.trim() && !/[\p{Cc}\u2028\u2029]/u.test(text), '비어 있거나 줄바꿈이 포함된 입력입니다.');
	return text.trim();
}

function reference(url) {
	if (!url) return '';
	assert.match(url, /^https:\/\/(github\.com|vercel\.com|example\.invalid)\/[a-zA-Z0-9/_-]+$/, '허용된 출처 링크가 필요합니다.');
	return ` · ${url}`;
}

function count(value) {
	assert.ok(Number.isSafeInteger(value) && value >= 0, '집계 수치는 0 이상의 정수여야 합니다.');
	return value;
}

function percentage(ratio) {
	return `${(ratio * 100).toFixed(1)}%`;
}

function countByStatus(rows, statuses) {
	const counts = Object.fromEntries(statuses.map(([key]) => [key, 0]));
	for (const row of rows) counts[row.status]++;
	return counts;
}

function formatCounts(counts, statuses) {
	return statuses.map(([key, label]) => `${label} ${counts[key]}`).join(' · ');
}
