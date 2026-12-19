#!/usr/bin/env node
// 모든 자료 파일을 검사해요. 오류가 하나라도 있으면 실패(종료 코드 1)로 끝나요.
//   npm run validate
import { loadAll, hasErrors, formatProblems } from './lib/entries.mjs';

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
