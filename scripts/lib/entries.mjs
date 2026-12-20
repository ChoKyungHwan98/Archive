// 자료 파일과 분류 파일을 읽어 오는 공용 코드.
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml, parseDocument } from 'yaml';
import { FILENAME_RE, checkEntry, domainOf, urlKey, githubRepoOf } from './schema.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const ENTRIES_DIR = path.join(ROOT, 'entries');
export const CATEGORIES_FILE = path.join(ROOT, 'data', 'categories.yml');

const FRONT_MATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n([\s\S]*))?$/;

/** "---" 사이 칸과 그 아래 본문을 나눠요. */
export function splitFrontMatter(text) {
  const src = text.replace(/^\uFEFF/, '');
  const m = FRONT_MATTER_RE.exec(src);
  if (!m) return null;
  return { yaml: m[1], body: (m[2] ?? '').trim() };
}

export function parseYamlStrict(src) {
  const doc = parseDocument(src, { uniqueKeys: true, prettyErrors: true });
  if (doc.errors.length) {
    throw new Error(doc.errors.map((e) => e.message.split('\n')[0]).join(' / '));
  }
  return doc.toJS();
}

export async function loadCategories() {
  const raw = await readFile(CATEGORIES_FILE, 'utf8');
  const list = parseYamlStrict(raw);
  const errors = [];
  if (!Array.isArray(list) || list.length === 0) {
    errors.push('data/categories.yml 은 분류 목록이어야 해요.');
    return { categories: [], errors };
  }
  const seen = new Set();
  const categories = [];
  list.forEach((c, i) => {
    const where = `data/categories.yml ${i + 1}번째 분류`;
    if (!c || typeof c !== 'object') { errors.push(`${where}: 형식이 잘못됐어요.`); return; }
    if (typeof c.id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(c.id)) errors.push(`${where}: id는 영어 소문자와 - 로 적어 주세요.`);
    if (seen.has(c.id)) errors.push(`${where}: id "${c.id}" 가 겹쳐요.`);
    seen.add(c.id);
    if (typeof c.name !== 'string' || !c.name.trim()) errors.push(`${where}: name이 비어 있어요.`);
    if (typeof c.description !== 'string' || !c.description.trim()) errors.push(`${where}: description이 비어 있어요. 어떤 자료가 들어 있는지 쉬운 말로 적어 주세요.`);
    const hue = Number.isInteger(c.hue) && c.hue >= 0 && c.hue < 360 ? c.hue : null;
    if (hue === null) errors.push(`${where}: hue는 0~359 사이 정수여야 해요.`);
    categories.push({ id: c.id, name: c.name, description: c.description ?? '', hue: hue ?? 0 });
  });
  return { categories, errors };
}

/**
 * 모든 자료를 읽고 검사해요.
 * @returns {{entries: object[], categories: object[], problems: {file: string, errors: string[], warnings: string[]}[]}}
 */
export async function loadAll({ today = new Date() } = {}) {
  const { categories, errors: catErrors } = await loadCategories();
  const problems = [];
  if (catErrors.length) problems.push({ file: 'data/categories.yml', errors: catErrors, warnings: [] });
  const categoryIds = categories.map((c) => c.id);

  let files = [];
  try {
    files = (await readdir(ENTRIES_DIR)).filter((f) => !f.startsWith('.')).sort();
  } catch {
    problems.push({ file: 'entries/', errors: ['entries 폴더가 없어요.'], warnings: [] });
  }

  const entries = [];
  const byUrl = new Map();
  for (const file of files) {
    const rel = `entries/${file}`;
    const errors = [];
    const warnings = [];
    if (!file.endsWith('.md')) {
      if (file !== 'README.md') warnings.push('entries 폴더에는 .md 파일만 두세요. 이 파일은 무시해요.');
      if (warnings.length) problems.push({ file: rel, errors, warnings });
      continue;
    }
    if (!FILENAME_RE.test(file)) errors.push('파일 이름은 영어 소문자, 숫자, - 만 써서 지어 주세요. 예: bruno-simon.md');
    const id = file.replace(/\.md$/, '');
    const text = await readFile(path.join(ENTRIES_DIR, file), 'utf8');
    const parts = splitFrontMatter(text);
    if (!parts) {
      errors.push('파일 맨 위가 --- 로 시작하고, 칸들 다음에 --- 로 닫혀야 해요.');
      problems.push({ file: rel, errors, warnings });
      continue;
    }
    let data;
    try {
      data = parseYamlStrict(parts.yaml);
    } catch (e) {
      errors.push(`칸을 읽다가 문법 오류가 났어요: ${e.message}`);
      problems.push({ file: rel, errors, warnings });
      continue;
    }
    const check = checkEntry(id, data, { categoryIds, today });
    errors.push(...check.errors);
    warnings.push(...check.warnings);

    if (data && typeof data.url === 'string') {
      const key = urlKey(data.url);
      if (byUrl.has(key)) errors.push(`같은 주소가 ${byUrl.get(key)} 에도 있어요. 하나만 남겨 주세요.`);
      else byUrl.set(key, rel);
    }

    if (errors.length || warnings.length) problems.push({ file: rel, errors, warnings });
    if (errors.length) continue;

    const gh = data.type === 'repo' ? githubRepoOf(data.url) : null;
    entries.push({
      id,
      title: data.title.trim(),
      url: data.url,
      type: data.type,
      category: data.category,
      tags: data.tags.map((t) => t.trim()),
      summary: data.summary.trim(),
      difference: data.difference.trim(),
      why: data.why.trim(),
      detail: data.detail.trim(),
      note: data.note ? String(data.note).trim() : '',
      added: String(data.added),
      source: data.source.trim(),
      sourceUrl: data.source_url ?? '',
      archive: data.archive ?? '',
      keep: data.keep === true,
      image: data.image ?? '',
      details: parts.body,
      domain: domainOf(data.url),
      repo: gh ? `${gh.owner}/${gh.repo}` : '',
    });
  }

  // 같은 분류 안에서 "다른 점"이 겹치면 구별이 안 되니까 잡아요.
  const seenDiff = new Map();
  for (const e of entries) {
    const key = `${e.category}::${e.difference}`;
    if (seenDiff.has(key)) {
      problems.push({ file: `entries/${e.id}.md`, errors: [`"difference" 칸이 entries/${seenDiff.get(key)}.md 와 똑같아요. 둘이 어떻게 다른지 적어 주세요.`], warnings: [] });
    } else seenDiff.set(key, e.id);
  }

  return { entries, categories, problems };
}

export function hasErrors(problems) {
  return problems.some((p) => p.errors.length > 0);
}

export function formatProblems(problems) {
  const lines = [];
  for (const p of problems) {
    for (const e of p.errors) lines.push(`  ✗ ${p.file}: ${e}`);
    for (const w of p.warnings) lines.push(`  ! ${p.file}: ${w}`);
  }
  return lines.join('\n');
}

export { parseYaml };
