import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanUrl, urlKey, checkEntry, githubRepoOf } from '../scripts/lib/schema.mjs';
import { splitFrontMatter, loadAll } from '../scripts/lib/entries.mjs';
import { classifyStatus } from '../scripts/lib/enrich.mjs';

const ok = {
  title: '예시',
  url: 'https://github.com/owner/repo',
  type: 'repo',
  category: 'game-dev',
  tags: ['테스트', 'godot'],
  summary: '예시로 만든 자료 한 줄 요약',
  why: '검사 코드를 확인할 때',
  added: '2026-12-20',
  source: '직접 모음',
};
const opts = { categoryIds: ['game-dev'], today: new Date('2026-12-20T00:00:00Z') };

test('추적 꼬리표와 # 뒤쪽을 뺀다', () => {
  assert.equal(cleanUrl('https://github.com/a/b?utm_source=chatgpt.com'), 'https://github.com/a/b');
  assert.equal(cleanUrl('https://github.com/a/b#source-layout'), 'https://github.com/a/b');
  assert.equal(cleanUrl('https://x.com/u/status/1?s=20&t=abc'), 'https://x.com/u/status/1');
  assert.equal(cleanUrl('https://example.com/search?q=1&utm_medium=x'), 'https://example.com/search?q=1');
  assert.equal(cleanUrl('https://example.com/page?t=5'), 'https://example.com/page?t=5');
});

test('같은 주소를 알아본다', () => {
  assert.equal(urlKey('https://www.Example.com/a/'), urlKey('https://example.com/a'));
  assert.equal(urlKey('https://github.com/Owner/Repo'), urlKey('https://github.com/owner/repo/'));
});

test('올바른 자료는 통과한다', () => {
  const r = checkEntry('example', ok, opts);
  assert.deepEqual(r.errors, []);
});

test('잘못된 칸을 잡는다', () => {
  const cases = [
    [{ ...ok, url: 'https://github.com/a/b?utm_source=x' }, '추적 꼬리표'],
    [{ ...ok, type: 'blog' }, '"type" 칸은'],
    [{ ...ok, category: 'nope' }, '분류 "nope"'],
    [{ ...ok, tags: [] }, '태그는'],
    [{ ...ok, tags: ['Godot'] }, '소문자'],
    [{ ...ok, tags: ['a', 'a'] }, '두 번'],
    [{ ...ok, added: '2026-13-01' }, '날짜여야'],
    [{ ...ok, added: '2030-01-01' }, '미래'],
    [{ ...ok, summary: 'TODO 쓰기 전에 남은 표시' }, 'TODO'],
    [{ ...ok, extra: 1 }, '모르는 칸'],
    [{ ...ok, url: 'https://example.com' }, 'type이 repo면'],
    [{ ...ok, url: 'javascript:alert(1)' }, 'http(s)'],
    [{ ...ok, title: undefined }, '"title" 칸이 비어'],
  ];
  for (const [data, expected] of cases) {
    const r = checkEntry('example', data, opts);
    assert.ok(r.errors.some((e) => e.includes(expected)), `"${expected}" 오류가 나와야 해요. 실제: ${JSON.stringify(r.errors)}`);
  }
});

test('GitHub 리포 주소를 나눈다', () => {
  assert.deepEqual(githubRepoOf('https://github.com/excalidraw/excalidraw'), { owner: 'excalidraw', repo: 'excalidraw' });
  assert.equal(githubRepoOf('https://github.com/excalidraw'), null);
});

test('파일 맨 위 칸과 본문을 나눈다', () => {
  const p = splitFrontMatter('---\ntitle: a\n---\n\n더 적은 메모\n');
  assert.equal(p.yaml, 'title: a');
  assert.equal(p.body, '더 적은 메모');
  assert.equal(splitFrontMatter('title: a'), null);
});

test('링크 상태: 404와 410만 끊김으로 본다', () => {
  assert.equal(classifyStatus(200), 'ok');
  assert.equal(classifyStatus(301), 'ok');
  assert.equal(classifyStatus(404), 'dead');
  assert.equal(classifyStatus(410), 'dead');
  assert.equal(classifyStatus(403), 'unknown');
  assert.equal(classifyStatus(500), 'unknown');
});

test('리포 안의 실제 자료가 모두 검사를 통과한다', async () => {
  const { entries, problems } = await loadAll();
  const errs = problems.flatMap((p) => p.errors.map((e) => `${p.file}: ${e}`));
  assert.deepEqual(errs, []);
  assert.ok(entries.length > 0);
});
