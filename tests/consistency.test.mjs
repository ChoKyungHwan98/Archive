// 규칙 문서(AGENTS.md)와 코드, 설정이 서로 맞는지 확인해요.
// 한쪽만 바꾸고 다른 쪽을 잊으면 여기서 실패해서, 어느 컴퓨터·어느 AI에서 일해도 같은 규칙을 따르게 돼요.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const schema = JSON.parse(read('data/schema.json'));
const agents = read('AGENTS.md');

test('AGENTS.md 칸 표가 data/schema.json 과 같다', () => {
  const table = [...agents.matchAll(/^\| `([a-z_]+)` \| (예|아니요) \|/gm)].map((m) => ({ key: m[1], required: m[2] === '예' }));
  const inDoc = Object.fromEntries(table.map((r) => [r.key, r.required]));
  for (const [key, rule] of Object.entries(schema.fields)) {
    assert.ok(key in inDoc, `AGENTS.md 칸 표에 \`${key}\` 줄이 없어요.`);
    assert.equal(inDoc[key], rule.required, `AGENTS.md 에서 \`${key}\` 의 "꼭" 표시가 schema.json 과 달라요.`);
  }
  for (const key of Object.keys(inDoc)) assert.ok(key in schema.fields, `AGENTS.md 칸 표의 \`${key}\` 가 schema.json 에 없어요.`);
});

test('AGENTS.md 의 글자 수 제한이 data/schema.json 과 같다', () => {
  for (const key of ['summary', 'difference', 'why', 'detail', 'title']) {
    const max = schema.fields[key].max;
    const line = agents.split('\n').find((l) => l.startsWith(`| \`${key}\` |`));
    assert.ok(line.includes(`${max}자`), `AGENTS.md 의 \`${key}\` 줄에 "${max}자" 가 있어야 해요.`);
  }
});

test('쓰지 않는 말 목록이 AGENTS.md 와 data/schema.json 에서 같다', () => {
  const section = agents.split('### summary와 difference에 쓰지 않는 말')[1]?.split('\n\n')[1] ?? '';
  const inDoc = [...section.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
  assert.deepEqual([...inDoc].sort(), [...schema.jargon].sort());
});

test('그대로 써도 되는 영어 이름 목록이 AGENTS.md 와 data/schema.json 에서 같다', () => {
  const line = agents.split('\n').find((l) => l.includes('`plain_names` 에 있어요:')) ?? '';
  assert.ok(line, 'AGENTS.md 에 plain_names 목록 줄이 없어요.');
  const inDoc = [...line.split('에 있어요:')[1].split('(')[0].matchAll(/`([^`]+)`/g)].map((m) => m[1]);
  assert.deepEqual([...inDoc].sort(), [...schema.plain_names.names].sort());
});

test('새 자료 틀에 꼭 필요한 칸이 모두 있다', () => {
  const tpl = read('scripts/new-entry.mjs');
  for (const [key, rule] of Object.entries(schema.fields)) {
    if (rule.required) assert.match(tpl, new RegExp(`^${key}: `, 'm'), `scripts/new-entry.mjs 틀에 ${key} 칸이 없어요.`);
  }
});

test('분류마다 이름, 설명, 색이 있다', async () => {
  const { loadCategories } = await import('../scripts/lib/entries.mjs');
  const { categories: cats, errors } = await loadCategories();
  assert.deepEqual(errors, []);
  assert.ok(cats.length > 0);
  for (const c of cats) {
    assert.ok(c.name && c.description, `분류 ${c.id} 에 name 이나 description 이 없어요.`);
    assert.equal(typeof c.hue, 'number', `분류 ${c.id} 에 hue 가 없어요.`);
  }
});

test('사이트 코드와 화면 검사가 같은 숫자를 쓴다', () => {
  const app = read('site/app.js');
  const spec = read('e2e/site.spec.mjs');
  for (const name of ['GROUP_CAP', 'PAGE']) {
    const a = app.match(new RegExp(`const ${name} = (\\{[^}]+\\})`))?.[1];
    const b = spec.match(new RegExp(`const ${name} = (\\{[^}]+\\})`))?.[1];
    assert.ok(a && b, `${name} 를 찾지 못했어요.`);
    assert.equal(a.replace(/\s/g, ''), b.replace(/\s/g, ''), `${name} 가 site/app.js 와 e2e/site.spec.mjs 에서 달라요.`);
  }
});

test('설정의 주인 계정이 리포 주소와 같다', () => {
  const config = JSON.parse(read('data/config.json'));
  const pkg = JSON.parse(read('package.json'));
  assert.ok(pkg.repository.url.includes(`github.com/${config.owner}/${config.repo}`), 'data/config.json 과 package.json 의 리포 주소가 달라요.');
  assert.ok(config.site.toLowerCase().startsWith(`https://${config.owner.toLowerCase()}.github.io/${config.repo.toLowerCase()}`));
});

test('검사와 배포 순서가 지켜진다', () => {
  const check = read('.github/workflows/check.yml');
  const deploy = read('.github/workflows/deploy.yml');
  const order = (text, steps) => steps.map((s) => text.indexOf(s));
  const c = order(check, ['npm run validate', 'npm test', 'npm run sync -- --check', 'npm run build', 'npm run build:sample', 'npm run e2e']);
  assert.ok(c.every((i) => i !== -1), 'check.yml 에 빠진 단계가 있어요.');
  assert.deepEqual([...c].sort((a, b) => a - b), c, 'check.yml 단계 순서가 바뀌었어요.');
  const d = order(deploy, ['npm run validate', 'npm test', 'npm run build:online', 'upload-pages-artifact']);
  assert.ok(d.every((i) => i !== -1), 'deploy.yml 에 빠진 단계가 있어요.');
  assert.deepEqual([...d].sort((a, b) => a - b), d, 'deploy.yml 단계 순서가 바뀌었어요. 검사를 통과해야 배포돼요.');
});

test('줄바꿈을 어느 컴퓨터에서나 같게 둔다', () => {
  assert.match(read('.gitattributes'), /\* text=auto eol=lf/);
  assert.ok(existsSync(new URL('../.nvmrc', import.meta.url)));
});

test('README 목록과 data/index.json 이 최신이다', () => {
  execFileSync(process.execPath, ['scripts/sync-readme.mjs', '--check'], { cwd: new URL('..', import.meta.url), stdio: 'pipe' });
});
