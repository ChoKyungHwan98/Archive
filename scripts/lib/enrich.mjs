// 사이트를 만들 때 인터넷에서 자동으로 붙이는 정보.
// - GitHub 리포: 별 수, 마지막 업데이트, 라이선스, 보관(archived) 여부
// - 모든 주소: 지금 열리는지 (링크 상태)
// - 끊긴 주소: 웨이백 머신에 보관본이 있으면 그 주소
// 여기서 무엇이 실패해도 사이트 만들기는 멈추지 않아요. 모르는 건 "확인 못 함"으로 남겨요.

const UA = 'archive-link-checker/1.0 (+https://github.com/ChoKyungHwan98/Archive)';
const TIMEOUT_MS = 12000;

// 사람이 아닌 접속을 막는 사이트라서 열어 보지 않는 곳
const SKIP_HOSTS = [/(^|\.)x\.com$/, /(^|\.)twitter\.com$/, /(^|\.)instagram\.com$/, /(^|\.)linkedin\.com$/, /(^|\.)facebook\.com$/];

async function fetchWithTimeout(url, init = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { redirect: 'follow', ...init, signal: ctrl.signal, headers: { 'user-agent': UA, ...(init.headers ?? {}) } });
  } finally {
    clearTimeout(timer);
  }
}

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next;
      next += 1;
      out[i] = await fn(items[i], i);
    }
  });
  await Promise.all(workers);
  return out;
}

/** 404, 410만 "끊김"으로 봐요. 403, 429, 5xx, 시간 초과는 사이트가 막은 것일 수 있어 "확인 못 함"으로 둬요. */
export function classifyStatus(code) {
  if (code >= 200 && code < 400) return 'ok';
  if (code === 404 || code === 410) return 'dead';
  return 'unknown';
}

async function checkUrl(url) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      let res = await fetchWithTimeout(url, { method: 'HEAD' });
      if (res.status === 405 || res.status === 403 || res.status === 501) {
        res = await fetchWithTimeout(url, { method: 'GET' });
        res.body?.cancel?.();
      }
      const status = classifyStatus(res.status);
      if (status !== 'unknown' || attempt === 1) return { status, http: res.status };
    } catch (e) {
      if (attempt === 1) return { status: 'unknown', http: 0, error: e.name === 'AbortError' ? 'timeout' : 'network' };
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
  return { status: 'unknown', http: 0 };
}

async function waybackFor(url) {
  try {
    const res = await fetchWithTimeout(`https://archive.org/wayback/available?url=${encodeURIComponent(url)}`);
    if (!res.ok) return '';
    const json = await res.json();
    const snap = json?.archived_snapshots?.closest;
    if (snap?.available && typeof snap.url === 'string') return snap.url.replace(/^http:/, 'https:');
  } catch {
    // 보관본 조회 실패는 무시해요.
  }
  return '';
}

async function githubMeta(repo, token) {
  const headers = { accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' };
  if (token) headers.authorization = `Bearer ${token}`;
  try {
    const res = await fetchWithTimeout(`https://api.github.com/repos/${repo}`, { headers });
    if (res.status === 404) return { status: 'dead', http: 404 };
    if (!res.ok) return { status: 'unknown', http: res.status };
    const j = await res.json();
    return {
      status: 'ok',
      http: 200,
      stars: j.stargazers_count ?? null,
      pushedAt: j.pushed_at ?? null,
      license: j.license?.spdx_id && j.license.spdx_id !== 'NOASSERTION' ? j.license.spdx_id : null,
      archivedRepo: Boolean(j.archived),
      movedTo: j.full_name && j.full_name.toLowerCase() !== repo.toLowerCase() ? j.full_name : null,
    };
  } catch (e) {
    return { status: 'unknown', http: 0, error: e.name === 'AbortError' ? 'timeout' : 'network' };
  }
}

/**
 * keep: true 자료의 내 복사본(포크)이 있는지 봐요.
 * 포크 이름은 자료 파일 이름(id) 또는 원본 리포 이름, 둘 중 하나면 찾아요.
 * @returns {Promise<{state: 'have'|'missing'|'unknown', url?: string}>}
 */
export async function findFork(upstream, { owner, id, token }) {
  const headers = { accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' };
  if (token) headers.authorization = `Bearer ${token}`;
  const names = [...new Set([id, upstream.split('/')[1]])];
  let unknown = false;
  for (const name of names) {
    try {
      const res = await fetchWithTimeout(`https://api.github.com/repos/${owner}/${name}`, { headers });
      if (res.status === 404) continue;
      if (!res.ok) { unknown = true; continue; }
      const j = await res.json();
      const parent = (j.parent?.full_name || '').toLowerCase();
      const source = (j.source?.full_name || '').toLowerCase();
      if (j.fork && (parent === upstream.toLowerCase() || source === upstream.toLowerCase())) {
        return { state: 'have', url: j.html_url };
      }
    } catch {
      unknown = true;
    }
  }
  return { state: unknown ? 'unknown' : 'missing' };
}

/**
 * @param {object[]} entries loadAll()이 돌려준 자료들
 * @returns {Promise<Record<string, object>>} id별 자동 정보
 */
export async function enrich(entries, { token = process.env.GITHUB_TOKEN, owner = '', log = console.log } = {}) {
  const checkedAt = new Date().toISOString();
  const results = await mapLimit(entries, 6, async (e) => {
    const host = new URL(e.url).hostname;
    let info;
    if (e.repo) {
      info = await githubMeta(e.repo, token);
    } else if (SKIP_HOSTS.some((re) => re.test(host))) {
      info = { status: 'skipped', http: 0 };
    } else {
      info = await checkUrl(e.url);
    }
    if (e.keep && e.repo && owner) {
      // 원본이 옮겨졌으면 옮겨진 이름으로 찾아요.
      info.fork = await findFork(info.movedTo || e.repo, { owner, id: e.id, token });
    }
    if (info.status === 'dead' && !e.archive) {
      const wb = await waybackFor(e.url);
      if (wb) info.wayback = wb;
    }
    return [e.id, { ...info, checkedAt }];
  });
  const meta = Object.fromEntries(results);
  const count = (s) => Object.values(meta).filter((m) => m.status === s).length;
  log(`링크 확인: 열림 ${count('ok')}, 끊김 ${count('dead')}, 확인 못 함 ${count('unknown')}, 건너뜀 ${count('skipped')}`);
  const forks = entries.filter((e) => e.keep);
  if (forks.length) {
    const have = forks.filter((e) => meta[e.id]?.fork?.state === 'have').length;
    log(`복사본(포크): 남길 자료 ${forks.length}개 중 ${have}개 있음`);
    for (const e of forks) if (meta[e.id]?.fork?.state === 'missing') log(`  복사본 없음: entries/${e.id}.md → https://github.com/${e.repo}/fork`);
  }
  for (const [id, m] of Object.entries(meta)) {
    if (m.status === 'dead') log(`  끊김: entries/${id}.md (${m.http})${m.wayback ? ` 보관본 ${m.wayback}` : ''}`);
  }
  return meta;
}
