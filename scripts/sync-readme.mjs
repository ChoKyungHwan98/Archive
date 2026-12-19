#!/usr/bin/env node
// README.md 의 자료 목록 부분을 entries/ 내용에 맞춰 다시 써요.
//   npm run sync            README 고치기
//   npm run sync -- --check README가 최신인지 검사만 하기 (최신이 아니면 실패)
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { ROOT, loadAll, hasErrors, formatProblems } from './lib/entries.mjs';

const START = '<!-- 자료목록:시작 (npm run sync 가 자동으로 쓰는 부분이라 직접 고치지 마세요) -->';
const END = '<!-- 자료목록:끝 -->';
const README = path.join(ROOT, 'README.md');
const checkOnly = process.argv.includes('--check');

const { entries, categories, problems } = await loadAll();
if (hasErrors(problems)) {
  console.error(formatProblems(problems));
  console.error('\n자료에 오류가 있어 README를 고치지 않았어요.');
  process.exit(1);
}

const esc = (s) => String(s).replace(/([\\[\]|*_`<>])/g, '\\$1');

const lines = [START, ''];
lines.push(`자료 ${entries.length}개 · 분류 ${categories.length}개`, '');
for (const c of categories) {
  const items = entries
    .filter((e) => e.category === c.id)
    .sort((a, b) => b.added.localeCompare(a.added) || a.title.localeCompare(b.title, 'ko'));
  if (!items.length) continue;
  lines.push(`### ${c.name} (${items.length})`, '');
  for (const e of items) lines.push(`- [${esc(e.title)}](${e.url}) · ${esc(e.summary)}`);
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

if (next === current) {
  console.log('README 목록이 최신이에요.');
} else if (checkOnly) {
  console.error('README 목록이 최신이 아니에요. npm run sync 를 실행해 주세요.');
  process.exit(1);
} else {
  await writeFile(README, next, 'utf8');
  console.log('README 목록을 고쳤어요.');
}
