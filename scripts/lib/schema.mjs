// 자료 한 개(entries/*.md)의 칸 규칙.
// 규칙을 바꾸면 AGENTS.md의 표도 같이 바꿔 주세요.

import { readFileSync } from 'node:fs';

// 칸 규칙의 원본은 data/schema.json 이에요. 어떤 도구(Node, 파이썬, AI)든 같은 파일을 읽게 하려고 JSON으로 두었어요.
export const SCHEMA = JSON.parse(readFileSync(new URL('../../data/schema.json', import.meta.url), 'utf8'));
export const TYPES = SCHEMA.types;
export const FIELDS = Object.fromEntries(
  Object.entries(SCHEMA.fields).map(([k, f]) => [k, f.kind === 'enum' ? { ...f, values: Object.keys(TYPES) } : f]),
);
// summary(한 줄 설명)와 difference(다른 점)에 쓰지 않는 어려운 말.
export const JARGON = SCHEMA.jargon;
// summary, difference에 그대로 써도 되는 영어 이름 (그 밖의 영어는 자료 이름에 있는 낱말만 돼요)
export const PLAIN_NAMES = SCHEMA.plain_names.names;

/** 글에서 설명 없이 쓴 영어 낱말을 찾아요. 숫자로 시작하는 것(2D, 3D)과 한 글자는 빼요. */
export function unknownEnglish(text, title = '') {
  const allowed = new Set([...PLAIN_NAMES, ...(String(title).match(/[A-Za-z][A-Za-z0-9]*/g) || [])].map((w) => w.toLowerCase()));
  const words = String(text).match(/(?<![A-Za-z0-9])[A-Za-z][A-Za-z0-9]+/g) || [];
  return [...new Set(words.filter((w) => !allowed.has(w.toLowerCase())))];
}

export const FILENAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;
export const GITHUB_REPO_RE = /^https:\/\/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)\/?$/;

// 추적용 주소 꼬리표. 주소에 남아 있으면 오류로 잡아요.
const TRACKING_PARAM_RE = /^(utm_[a-z_]+|fbclid|gclid|dclid|msclkid|mc_cid|mc_eid|igshid|ref_src|ref_url|si|s|t)$/i;
// s, t는 X(트위터)에서 붙는 공유 꼬리표라서 x.com, twitter.com에서만 막아요.
const X_ONLY_PARAMS = new Set(['s', 't']);

/** 주소에서 추적 꼬리표와 # 뒤쪽을 뺀 깨끗한 주소를 돌려줘요. */
export function cleanUrl(raw) {
  const u = new URL(String(raw).trim());
  u.hash = '';
  const isX = /(^|\.)(x|twitter)\.com$/i.test(u.hostname);
  for (const key of [...u.searchParams.keys()]) {
    if (TRACKING_PARAM_RE.test(key) && (!X_ONLY_PARAMS.has(key.toLowerCase()) || isX)) {
      u.searchParams.delete(key);
    }
  }
  let out = u.toString();
  // 쿼리가 다 빠지면 남는 "?"를 정리
  out = out.replace(/\?$/, '');
  return out;
}

/** 같은 자료인지 비교할 때 쓰는 주소 형태 (대소문자, 끝 슬래시, www 무시). */
export function urlKey(raw) {
  try {
    const u = new URL(cleanUrl(raw));
    const host = u.hostname.toLowerCase().replace(/^www\./, '');
    const path = u.pathname.replace(/\/+$/, '').toLowerCase();
    return `${host}${path}${u.search}`;
  } catch {
    return String(raw);
  }
}

export function domainOf(raw) {
  try {
    return new URL(raw).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function githubRepoOf(raw) {
  const m = GITHUB_REPO_RE.exec(String(raw));
  if (!m) return null;
  return { owner: m[1], repo: m[2].replace(/\.git$/, '') };
}

function isValidDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

function charLength(s) {
  return [...s].length;
}

/**
 * 자료 하나를 검사해요.
 * @returns {{errors: string[], warnings: string[]}}
 */
export function checkEntry(id, data, { categoryIds, today = new Date() }) {
  const errors = [];
  const warnings = [];
  const err = (m) => errors.push(m);

  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    err('파일 맨 위 --- 사이 칸들을 읽지 못했어요.');
    return { errors, warnings };
  }

  for (const key of Object.keys(data)) {
    if (!(key in FIELDS)) err(`모르는 칸 "${key}" 이 있어요. 오타인지 확인해 주세요. (쓸 수 있는 칸: ${Object.keys(FIELDS).join(', ')})`);
  }

  for (const [key, rule] of Object.entries(FIELDS)) {
    const v = data[key];
    if (v === undefined || v === null || v === '') {
      if (rule.required) err(`"${key}" 칸이 비어 있어요.`);
      continue;
    }
    switch (rule.kind) {
      case 'string': {
        if (typeof v !== 'string') { err(`"${key}" 칸은 글자여야 해요.`); break; }
        const n = charLength(v.trim());
        if (n < rule.min) err(`"${key}" 칸이 너무 짧아요. (${n}자)`);
        if (n > rule.max) err(`"${key}" 칸이 너무 길어요. (${n}자, 최대 ${rule.max}자)`);
        if (/\bTODO\b/.test(v)) err(`"${key}" 칸에 TODO가 남아 있어요.`);
        break;
      }
      case 'plain': {
        if (typeof v !== 'string') { err(`"${key}" 칸은 글자여야 해요.`); break; }
        const t = v.trim();
        const n = charLength(t);
        if (n < rule.min) err(`"${key}" 칸이 너무 짧아요. (${n}자)`);
        if (n > rule.max) err(`"${key}" 칸이 너무 길어요. (${n}자, 최대 ${rule.max}자) 한눈에 읽히게 줄여 주세요.`);
        if (/\bTODO\b/.test(v)) err(`"${key}" 칸에 TODO가 남아 있어요.`);
        const found = JARGON.filter((w) => (/^[A-Z]+$/.test(w) ? new RegExp(`\\b${w}\\b`).test(t) : t.includes(w)));
        if (found.length) err(`"${key}" 칸에 어려운 말(${found.join(', ')})이 있어요. 무엇을 할 수 있는지 쉬운 말로 바꾸고, 정확한 설명은 detail 칸에 적어 주세요.`);
        const eng = unknownEnglish(t, data.title);
        if (eng.length) err(`"${key}" 칸에 설명 없는 영어(${eng.join(', ')})가 있어요. 개발을 모르는 사람이 알아듣게 우리말로 풀어 주세요. 꼭 필요한 이름이면 data/schema.json 의 plain_names 에 더해요.`);
        break;
      }
      case 'url': {
        if (typeof v !== 'string') { err(`"${key}" 칸은 주소여야 해요.`); break; }
        let u;
        try { u = new URL(v); } catch { err(`"${key}" 칸 주소를 읽을 수 없어요: ${v}`); break; }
        if (u.protocol !== 'https:' && u.protocol !== 'http:') { err(`"${key}" 칸은 http(s) 주소여야 해요.`); break; }
        if (u.protocol === 'http:') warnings.push(`"${key}" 칸이 http 주소예요. https가 되는지 확인해 주세요.`);
        if (u.username || u.password) err(`"${key}" 칸 주소에 계정 정보가 들어 있어요.`);
        const cleaned = cleanUrl(v);
        if (cleaned !== v) err(`"${key}" 칸 주소에 추적 꼬리표나 # 뒤쪽이 남아 있어요. 이렇게 바꿔 주세요: ${cleaned}`);
        break;
      }
      case 'enum':
        if (!rule.values.includes(v)) err(`"${key}" 칸은 ${rule.values.join(', ')} 중 하나여야 해요. (지금: ${v})`);
        break;
      case 'category':
        if (!categoryIds.includes(v)) err(`분류 "${v}" 가 data/categories.yml에 없어요. (있는 분류: ${categoryIds.join(', ')})`);
        break;
      case 'tags': {
        if (!Array.isArray(v)) { err('"tags" 칸은 [태그1, 태그2] 형태의 목록이어야 해요.'); break; }
        if (v.length < rule.min || v.length > rule.max) err(`태그는 ${rule.min}~${rule.max}개로 적어 주세요. (지금 ${v.length}개)`);
        const seen = new Set();
        for (const t of v) {
          if (typeof t !== 'string' || !t.trim()) { err('비어 있거나 글자가 아닌 태그가 있어요.'); continue; }
          if (charLength(t) > 24) err(`태그 "${t}" 가 너무 길어요.`);
          if (t !== t.trim()) err(`태그 "${t}" 앞뒤에 빈칸이 있어요.`);
          if (/[A-Z]/.test(t)) err(`태그 "${t}" 의 영어는 소문자로 적어 주세요.`);
          const k = t.toLowerCase();
          if (seen.has(k)) err(`태그 "${t}" 가 두 번 들어 있어요.`);
          seen.add(k);
        }
        break;
      }
      case 'date': {
        const s = typeof v === 'string' ? v : String(v);
        if (!isValidDate(s)) { err(`"${key}" 칸은 2026-12-20 같은 날짜여야 해요. (지금: ${s})`); break; }
        const limit = new Date(today.getTime() + 2 * 24 * 3600 * 1000);
        if (new Date(`${s}T00:00:00Z`) > limit) err(`"${key}" 날짜가 미래예요: ${s}`);
        break;
      }
      default:
        break;
    }
  }

  if (typeof data.summary === 'string' && typeof data.difference === 'string' && data.summary.trim() === data.difference.trim()) {
    err('"summary"와 "difference" 칸이 같아요. difference에는 같은 분류의 다른 자료와 무엇이 다른지 적어 주세요.');
  }
  if (typeof data.summary === 'string' && typeof data.detail === 'string' && data.summary.trim() === data.detail.trim()) {
    err('"summary"와 "detail" 칸이 같아요. summary는 쉬운 한 줄, detail은 정확한 설명이에요.');
  }
  if (data.type === 'repo' && typeof data.url === 'string' && !GITHUB_REPO_RE.test(data.url)) {
    err('type이 repo면 url은 https://github.com/주인/리포 형태여야 해요.');
  }
  if (data.type !== 'repo' && typeof data.url === 'string' && GITHUB_REPO_RE.test(data.url)) {
    warnings.push('GitHub 리포 주소인데 type이 repo가 아니에요.');
  }
  if (typeof data.archive === 'string' && !/^https:\/\/web\.archive\.org\//.test(data.archive)) {
    warnings.push('"archive" 칸은 보통 웨이백 머신(web.archive.org) 주소예요.');
  }
  if (!/^[a-z0-9-]+$/.test(id)) err(`파일 이름 "${id}" 은 영어 소문자, 숫자, - 만 쓸 수 있어요.`);

  return { errors, warnings };
}
