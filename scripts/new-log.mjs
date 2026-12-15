// npm run log:new -- [ko|jp|en] "<what today's entry is about>"
//
// Starts a log entry: a short dated note on work in progress
// (docs/decisions/engineering-journal.md, Phase 1). One file per day,
// `src/content/blog/<lang>/log/<year>/<mm-dd>.md`; a second entry on the same
// day gets `-2`. It starts as a draft: publishing stays a separate decision.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { BLOG_LANGUAGES } from '../src/utils/blog-routing.ts';

const args = process.argv.slice(2);
const lang = BLOG_LANGUAGES.includes(args[0]) ? args.shift() : 'ko';
const title = args.join(' ').trim();
if (!title) {
	console.error('Usage: npm run log:new -- [ko|jp|en] "<title>"');
	process.exit(1);
}

// The author's day: Korea time, whatever the machine's zone.
const now = new Date(Date.now() + 9 * 3600 * 1000).toISOString();
const [year, month, day] = now.slice(0, 10).split('-');
let slug = `log/${year}/${month}-${day}`;
for (let n = 2; existsSync(resolve('src/content/blog', lang, `${slug}.md`)); n += 1) slug = `log/${year}/${month}-${day}-${n}`;

const path = resolve('src/content/blog', lang, `${slug}.md`);
mkdirSync(dirname(path), { recursive: true });
writeFileSync(path, `---
title: ${JSON.stringify(title)}
description: ''
pubDate: '${year}-${month}-${day}'
kind: 'log'
category: 'log'
stage: 'notes'
draft: true
---

<!-- description 한 줄을 채우고, 아래는 필요한 것만 남깁니다. -->

## 해본 것

## 막힌 것

## 정한 것
`, { flag: 'wx' });
console.log(relative(process.cwd(), path));
console.log(`/__drafts/${lang}/${slug}/`);
