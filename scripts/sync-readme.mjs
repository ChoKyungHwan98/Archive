#!/usr/bin/env node
// entries/ 내용으로 만드는 파일 두 개를 맞춰요. 둘 다 직접 고치지 않아요.
//   README.md 의 자료 목록 부분  사람이 GitHub에서 훑어보는 목록
//   data/index.json             AI나 다른 도구가 자료 전체를 한 번에 읽는 목록 (중복 확인, 검색용)
//   npm run sync             두 파일 고치기
//   npm run sync -- --check  최신인지 검사만 하기 (최신이 아니면 실패)
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { ROOT, loadAll, hasErrors, formatProblems } from './lib/entries.mjs';

const START = '<!-- 자료목록:시작 (npm run sync 가 자동으로 쓰는 부분이라 직접 고치지 마세요) -->';
const END = '<!-- 자료목록:끝 -->';
const README = path.join(ROOT, 'README.md');
const INDEX = path.join(ROOT, 'data', 'index.json');
const checkOnly = process.argv.includes('--check');

const { entries, categories, problems } = await loadAll();
if (hasErrors(problems)) {
  console.error(formatProblems(problems));
  console.error('\n자료에 오류가 있어 README를 고치지 않았어요.');
  process.exit(1);
}

const esc = (s) => String(s).replace(/([\\[\]|*_`<>])/g, '\\$1');

// 자료가 많아져도 README가 끝없이 길어지지 않게, 분류마다 최근 것만 보여 주고 나머지는 사이트로 보내요.
const PER_CATEGORY = 10;
const SITE = JSON.parse(await readFile(path.join(ROOT, 'data', 'config.json'), 'utf8')).site;

const lines = [START, ''];
lines.push(`자료 ${entries.length}개 · 분류 ${categories.length}개 · 분류마다 최근 ${PER_CATEGORY}개까지 보여요. 전부 찾아보려면 [사이트](${SITE})에서요.`, '');
for (const c of categories) {
  const items = entries
    .filter((e) => e.category === c.id)
    .sort((a, b) => b.added.localeCompare(a.added) || a.title.localeCompare(b.title, 'ko'));
  if (!items.length) continue;
  lines.push(`### ${c.name} (${items.length})`, '');
  for (const e of items.slice(0, PER_CATEGORY)) lines.push(`- [${esc(e.title)}](${e.url}) · ${esc(e.summary)}`);
  if (items.length > PER_CATEGORY) lines.push(`- 그리고 ${items.length - PER_CATEGORY}개 더 · [사이트에서 보기](${SITE}?cat=${c.id})`);
  lines.push('');
}
lines.push(END);
const block = lines.join('\n');

const current = await readFile(README, 'utf8');
const s = current.indexOf(START.slice(0, 20));
const t = current.indexOf(END);
if (s === -1 || t === -1 || t < s) {
  console.error(`README.md 에 목록 표시(${START.slice(0, 20)}... / ${END})가 없어요.`);
  process.exit(1);
}
const next = `${current.slice(0, s)}${block}${current.slice(t + END.length)}`;

// 기계용 목록: 날짜 같은 바뀌는 값 없이, 자료 내용만으로 정해지게 만들어요.
const index = {
  note: '자동으로 만드는 파일이에요. 직접 고치지 말고 entries/ 를 고친 뒤 npm run sync 를 실행하세요.',
  count: entries.length,
  categories: categories.map((c) => ({ id: c.id, name: c.name, count: entries.filter((e) => e.category === c.id).length })),
  entries: [...entries]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((e) => ({
      id: e.id,
      title: e.title,
      url: e.url,
      type: e.type,
      category: e.category,
      tags: e.tags,
      summary: e.summary,
      difference: e.difference,
      ...(e.keep ? { keep: true } : {}),
      added: e.added,
      file: `entries/${e.id}.md`,
    })),
};
const nextIndex = `${JSON.stringify(index, null, 2)}\n`;
const currentIndex = await readFile(INDEX, 'utf8').catch(() => '');

const stale = [];
if (next !== current) stale.push('README.md');
if (nextIndex !== currentIndex) stale.push('data/index.json');

if (!stale.length) {
  console.log('README 목록과 data/index.json 이 최신이에요.');
} else if (checkOnly) {
  console.error(`${stale.join(', ')} 이(가) 최신이 아니에요. npm run sync 를 실행해 주세요.`);
  process.exit(1);
} else {
  if (next !== current) await writeFile(README, next, 'utf8');
  if (nextIndex !== currentIndex) await writeFile(INDEX, nextIndex, 'utf8');
  console.log(`${stale.join(', ')} 을(를) 고쳤어요.`);
}
