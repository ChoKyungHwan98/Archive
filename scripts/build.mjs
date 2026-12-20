#!/usr/bin/env node
// 자료 파일을 읽어 dist/ 에 카드형 사이트를 만들어요.
//   npm run build            인터넷 없이 만들기 (별 수, 링크 상태 없음)
//   npm run build -- --online 별 수, 링크 상태, 보관본 주소까지 붙여서 만들기 (배포 때 사용)
import { appendFile, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { ROOT, loadAll, hasErrors, formatProblems } from './lib/entries.mjs';
import { TYPES } from './lib/schema.mjs';
import { enrich } from './lib/enrich.mjs';

const online = process.argv.includes('--online');
// --sample 1200: 자료가 많을 때도 화면이 버티는지 보려고, 진짜 자료를 복제해 dist/big/ 에 시험용 사이트를 만들어요. (배포하지 않아요)
const sampleArg = process.argv.indexOf('--sample');
const sample = sampleArg !== -1 ? Number(process.argv[sampleArg + 1]) || 1200 : 0;
const CONFIG = JSON.parse(await readFile(path.join(ROOT, 'data', 'config.json'), 'utf8'));
const SITE_DIR = path.join(ROOT, 'site');
const DIST_DIR = sample ? path.join(ROOT, 'dist', 'big') : path.join(ROOT, 'dist');

const loaded = await loadAll();
const { categories, problems } = loaded;
let { entries } = loaded;
if (problems.length) console.log(formatProblems(problems));
if (hasErrors(problems)) {
  console.error('\n자료에 오류가 있어 사이트를 만들지 않았어요. npm run validate 로 확인해 주세요.');
  process.exit(1);
}

if (sample) {
  const base = entries;
  entries = Array.from({ length: sample }, (_, i) => {
    const e = base[i % base.length];
    const n = Math.floor(i / base.length);
    if (n === 0) return e;
    return { ...e, id: `${e.id}-${n}`, title: `${e.title} ${n + 1}`, url: `${e.url}#${n}`, keep: false, added: e.added };
  });
}

let meta = {};
if (online) {
  try {
    meta = await enrich(entries, { owner: CONFIG.owner });
  } catch (e) {
    console.warn(`자동 정보를 붙이지 못했어요 (사이트는 그대로 만들어요): ${e.message}`);
  }
}

const catIndex = new Map(categories.map((c, i) => [c.id, i]));
const sorted = [...entries].sort(
  (a, b) => catIndex.get(a.category) - catIndex.get(b.category) || b.added.localeCompare(a.added) || a.title.localeCompare(b.title, 'ko'),
);

const data = {
  version: 1,
  generatedAt: new Date().toISOString(),
  online,
  owner: CONFIG.owner,
  repo: CONFIG.repo,
  types: TYPES,
  categories: categories.map((c) => ({ ...c, count: entries.filter((e) => e.category === c.id).length })),
  entries: sorted.map((e) => ({ ...e, meta: meta[e.id] ?? null })),
};

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

// <script> 안에 넣는 JSON: </script> 로 끊기지 않게 < 를 바꿔 둬요.
const inlineJson = JSON.stringify(data).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

const noscript = [
  '<noscript><div class="noscript">',
  '<p>자바스크립트가 꺼져 있어 간단한 목록으로 보여 드려요.</p>',
  ...categories.map((c) => {
    const items = sorted.filter((e) => e.category === c.id);
    if (!items.length) return '';
    return `<h2>${escapeHtml(c.name)}</h2><ul>${items
      .map((e) => `<li><a href="${escapeHtml(e.url)}" rel="noopener noreferrer">${escapeHtml(e.title)}</a> · ${escapeHtml(e.summary)}</li>`)
      .join('')}</ul>`;
  }),
  '</div></noscript>',
].join('\n');

const template = await readFile(path.join(SITE_DIR, 'index.html'), 'utf8');
for (const marker of ['<!--ARCHIVE_DATA-->', '<!--ARCHIVE_NOSCRIPT-->']) {
  if (!template.includes(marker)) {
    console.error(`site/index.html 에 ${marker} 표시가 없어요.`);
    process.exit(1);
  }
}
// 바뀐 파일을 브라우저가 옛 것으로 들고 있지 않도록 주소 뒤에 내용 표시(?v=...)를 붙여요.
const version = async (file) => createHash('sha256').update(await readFile(path.join(SITE_DIR, file))).digest('hex').slice(0, 10);
const cssV = await version('styles.css');
const jsV = await version('app.js');

const html = template
  .replace('href="styles.css"', `href="styles.css?v=${cssV}"`)
  .replace('src="app.js"', `src="app.js?v=${jsV}"`)
  .replace('<!--ARCHIVE_DATA-->', () => `<script id="archive-data" type="application/json">${inlineJson}</script>`)
  .replace('<!--ARCHIVE_NOSCRIPT-->', () => noscript)
  .replaceAll('__ENTRY_COUNT__', String(entries.length));

await rm(DIST_DIR, { recursive: true, force: true });
await mkdir(DIST_DIR, { recursive: true });
await cp(SITE_DIR, DIST_DIR, { recursive: true, filter: (src) => !src.endsWith(`${path.sep}index.html`) || path.dirname(src) !== SITE_DIR });
if (sample) {
  await writeFile(path.join(DIST_DIR, 'index.html'), html, 'utf8');
  await writeFile(path.join(DIST_DIR, 'data.json'), `${JSON.stringify(data)}\n`, 'utf8');
  console.log(`시험용 사이트를 만들었어요: dist/big/ (자료 ${entries.length}개)`);
  process.exit(0);
}
await writeFile(path.join(DIST_DIR, 'index.html'), html, 'utf8');
await writeFile(path.join(DIST_DIR, 'data.json'), `${JSON.stringify(data, null, 2)}\n`, 'utf8');
await writeFile(path.join(DIST_DIR, '.nojekyll'), '', 'utf8');

// GitHub Actions에서 돌 때는 실행 요약에 링크 점검 결과를 남겨요.
if (online && process.env.GITHUB_STEP_SUMMARY) {
  const label = { ok: '열림', dead: '끊김', unknown: '확인 못 함', skipped: '건너뜀' };
  const rows = sorted
    .map((e) => [e, meta[e.id]])
    .filter(([, m]) => m && m.status !== 'ok' && m.status !== 'skipped');
  const lines = ['## 링크 점검', '', `자료 ${entries.length}개 중 확인이 필요한 것 ${rows.length}개`, ''];
  if (rows.length) {
    lines.push('| 자료 | 상태 | 응답 | 보관본 |', '|---|---|---|---|');
    for (const [e, m] of rows) lines.push(`| [${e.title}](${e.url}) (\`entries/${e.id}.md\`) | ${label[m.status]} | ${m.http || m.error || '-'} | ${m.wayback ? `[보기](${m.wayback})` : '-'} |`);
  }
  const keeps = sorted.filter((e) => e.keep);
  if (keeps.length) {
    const missing = keeps.filter((e) => meta[e.id]?.fork?.state !== 'have');
    lines.push('', '## 복사본(포크)', '', `남길 자료 ${keeps.length}개 중 복사본 있음 ${keeps.length - missing.length}개`, '');
    for (const e of missing) lines.push(`- ${e.title}: 아직 없음 → [포크하기](https://github.com/${e.repo}/fork)`);
  }
  await appendFile(process.env.GITHUB_STEP_SUMMARY, `${lines.join('\n')}\n`).catch(() => {});
}

console.log(`사이트를 만들었어요: dist/ (자료 ${entries.length}개${online ? ', 자동 정보 포함' : ''})`);
