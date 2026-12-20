#!/usr/bin/env node
// 새 자료 파일의 틀을 만들어요.
//   npm run new -- <주소> [파일이름]
// 예) npm run new -- https://github.com/excalidraw/excalidraw
// 만든 뒤에는 파일을 열어 TODO 칸을 채우고 npm run validate 로 검사해요.
import { writeFile, access } from 'node:fs/promises';
import path from 'node:path';
import { ENTRIES_DIR, loadAll } from './lib/entries.mjs';
import { cleanUrl, urlKey, githubRepoOf, domainOf } from './lib/schema.mjs';

const [rawUrl, rawName] = process.argv.slice(2);
if (!rawUrl) {
  console.error('주소를 같이 적어 주세요. 예) npm run new -- https://github.com/owner/repo');
  process.exit(1);
}

let url;
try {
  url = cleanUrl(rawUrl);
} catch {
  console.error(`주소를 읽을 수 없어요: ${rawUrl}`);
  process.exit(1);
}

const { entries } = await loadAll();
const dup = entries.find((e) => urlKey(e.url) === urlKey(url));
if (dup) {
  console.error(`이미 있는 자료예요: entries/${dup.id}.md`);
  process.exit(1);
}

const gh = githubRepoOf(url);
const type = gh ? 'repo' : /(^|\.)(x|twitter)\.com$/.test(new URL(url).hostname) ? 'post' : /(^|\.)(youtube\.com|youtu\.be|vimeo\.com)$/.test(new URL(url).hostname) ? 'video' : 'site';

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'entry';
const base = slugify(rawName ?? (gh ? gh.repo : domainOf(url).replace(/\.(com|dev|io|org|net|app|studio|co)$/, '')));

let id = base;
for (let i = 2; ; i += 1) {
  try {
    await access(path.join(ENTRIES_DIR, `${id}.md`));
    id = `${base}-${i}`;
  } catch {
    break;
  }
}

const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
const title = gh ? gh.repo : domainOf(url);

const body = `---
title: ${title}
url: ${url}
type: ${type}
category: TODO
tags: [TODO]
summary: TODO 이걸로 무엇을 할 수 있는지 쉬운 말 한 줄 (50자 이하)
difference: TODO 같은 분류의 비슷한 자료와 무엇이 다른지 (90자 이하)
why: TODO 언제 꺼내 쓰는지
detail: TODO 원본을 읽고 쓴 정확한 설명 (어려운 말은 여기에)
# note: 사용자가 직접 쓴 말만 그대로 넣어요. 없으면 이 줄을 지워요.
added: ${today}
source: TODO 어디서 알게 됐는지
---
`;

const file = path.join(ENTRIES_DIR, `${id}.md`);
await writeFile(file, body, 'utf8');
console.log(`만들었어요: entries/${id}.md`);
console.log('TODO 칸을 채운 뒤 npm run validate 로 검사해 주세요.');
