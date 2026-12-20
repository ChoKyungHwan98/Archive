#!/usr/bin/env node
// 모든 자료 파일을 검사해요. 오류가 하나라도 있으면 실패(종료 코드 1)로 끝나요.
//   npm run validate
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ROOT, loadAll, hasErrors, formatProblems } from './lib/entries.mjs';

const { entries, categories, problems } = await loadAll();
const errorCount = problems.reduce((n, p) => n + p.errors.length, 0);
const warnCount = problems.reduce((n, p) => n + p.warnings.length, 0);

if (problems.length) console.log(formatProblems(problems));

if (hasErrors(problems)) {
  console.error(`\n검사 실패: 오류 ${errorCount}개, 주의 ${warnCount}개. 위 내용을 고친 뒤 다시 실행해 주세요.`);
  process.exit(1);
}

const perCat = categories.map((c) => `${c.name} ${entries.filter((e) => e.category === c.id).length}`).join(' · ');
console.log(`검사 통과: 자료 ${entries.length}개 (${perCat})${warnCount ? `, 주의 ${warnCount}개` : ''}`);

// 받은 링크(inbox.md)에 아직 정리하지 않은 링크가 있으면 알려 줘요. 실패로 보지는 않아요.
const inbox = await readFile(path.join(ROOT, 'inbox.md'), 'utf8').catch(() => '');
const marker = inbox.indexOf('<!-- 이 줄 아래에 붙여 넣으세요 -->');
const pending = marker === -1 ? [] : inbox.slice(marker).split('\n').filter((l) => /https?:\/\//.test(l));
if (pending.length) console.log(`알림: inbox.md 에 아직 정리하지 않은 링크가 ${pending.length}개 있어요.`);
