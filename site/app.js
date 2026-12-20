// Archive · 자료 보관함 화면 코드
// 데이터는 빌드할 때 index.html 안 <script id="archive-data">에 들어가요.
// 자료 글자는 모두 textContent로 넣어서, 자료 안의 글이 코드로 실행되지 않게 해요.

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const smallScreen = matchMedia('(max-width: 720px)');
const motionOK = () => !reducedMotion.matches;

/* ---------------- 데이터 ---------------- */
let DATA;
try {
  DATA = JSON.parse($('#archive-data').textContent);
} catch (e) {
  DATA = { categories: [], entries: [], types: {}, generatedAt: null };
  console.error('자료를 읽지 못했어요.', e);
}
const CATS = new Map(DATA.categories.map((c, i) => [c.id, { ...c, index: i }]));
const TYPES = DATA.types || {};
const ENTRIES = DATA.entries.map((e) => ({
  ...e,
  _search: normalize([e.title, e.summary, e.difference, e.why, e.detail, e.note, e.domain, e.repo, e.source, CATS.get(e.category)?.name, TYPES[e.type], ...(e.tags || [])].join(' ')),
}));
const BY_ID = new Map(ENTRIES.map((e) => [e.id, e]));

function normalize(s) {
  return String(s || '').toLowerCase().normalize('NFC');
}

/* ---------------- 작은 도구 ---------------- */
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k === 'style') {
      for (const [prop, val] of Object.entries(v)) {
        if (prop.startsWith('--')) node.style.setProperty(prop, String(val));
        else node.style[prop] = val;
      }
    }
    else if (k === 'dataset') Object.assign(node.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
    else if (k === 'href' || k === 'src') node.setAttribute(k, safeUrl(v));
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return node;
}

function svgIcon(path) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', path);
  svg.append(p);
  return svg;
}
const ICON = {
  external: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
  copy: 'M8 8h11v12H8zM5 16H4V4h12v1',
  archive: 'M4 5h16v4H4zM5 9v10h14V9M10 13h4',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  plus: 'M12 5v14M5 12h14',
  fork: 'M5 5a2 2 0 1 0 4 0a2 2 0 1 0-4 0M15 5a2 2 0 1 0 4 0a2 2 0 1 0-4 0M10 19a2 2 0 1 0 4 0a2 2 0 1 0-4 0M7 7v1.5a3 3 0 0 0 3 3h4a3 3 0 0 0 3-3V7M12 11.5V17',
  columns: 'M4 5h7v14H4zM13 5h7v14h-7z',
};

function safeUrl(u) {
  try {
    const url = new URL(u, location.href);
    if (url.protocol === 'http:' || url.protocol === 'https:') return url.href;
  } catch {
    /* 무시 */
  }
  return '#';
}

function formatStars(n) {
  if (typeof n !== 'number') return '';
  if (n >= 1000) return `${(n / 1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, '')}k`;
  return String(n);
}

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00+09:00` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Seoul' }).format(d);
}

function relativeDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const days = Math.round((Date.now() - d.getTime()) / 86400000);
  if (days <= 0) return '오늘';
  if (days === 1) return '어제';
  if (days < 30) return `${days}일 전`;
  if (days < 365) return `${Math.round(days / 30)}개월 전`;
  return `${Math.floor(days / 365)}년 넘게 전`;
}

/** 검색어와 맞는 부분에 <mark>를 씌운 글을 만들어요. */
function highlight(text, terms) {
  const frag = document.createDocumentFragment();
  if (!terms.length) {
    frag.append(text);
    return frag;
  }
  const lower = normalize(text);
  const ranges = [];
  for (const t of terms) {
    let i = lower.indexOf(t);
    while (i !== -1 && t) {
      ranges.push([i, i + t.length]);
      i = lower.indexOf(t, i + t.length);
    }
  }
  if (!ranges.length) {
    frag.append(text);
    return frag;
  }
  ranges.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else merged.push([...r]);
  }
  let pos = 0;
  for (const [s, e] of merged) {
    if (s > pos) frag.append(text.slice(pos, s));
    frag.append(el('mark', { text: text.slice(s, e) }));
    pos = e;
  }
  if (pos < text.length) frag.append(text.slice(pos));
  return frag;
}

let toastTimer;
function toast(message) {
  const t = $('[data-toast]');
  t.textContent = message;
  t.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('is-visible'), 1800);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = el('textarea', { style: { position: 'fixed', opacity: '0' } });
    ta.value = text;
    document.body.append(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

/** 지원하는 브라우저에서는 화면 바뀜을 부드럽게 이어 붙여요. */
function withTransition(update, { theme = false } = {}) {
  if (!document.startViewTransition || !motionOK()) {
    update();
    return Promise.resolve();
  }
  if (theme) document.documentElement.classList.add('theme-switching');
  const vt = document.startViewTransition(update);
  return vt.finished.catch(() => {}).finally(() => document.documentElement.classList.remove('theme-switching'));
}

/* ---------------- 상태 (주소창과 같이 움직여요) ---------------- */
const SORTS = ['category', 'recent', 'stars', 'name'];
const VIEWS = ['cards', 'list'];
// 태그 말고 더 거를 수 있는 조건
const FLAGS = { note: '직접 쓴 메모', keep: '복사본 남기는 것', dead: '링크 문제' };
const MAX_PICKS = 4;
// 자료가 많아도 화면이 끝없이 길어지지 않게: 분류별로 볼 때는 분류마다 몇 개만, 한 줄로 볼 때는 조금씩 나눠서 그려요.
const GROUP_CAP = { cards: 8, list: 12 };
const PAGE = { cards: 48, list: 100 };

const state = { q: '', cat: 'all', type: 'all', sort: 'category', tags: [], has: [], view: 'cards' };
const picks = new Set(); // 나란히 볼 자료
let shown = 0; // 한 줄로 이어 볼 때 지금까지 그린 수
let tagsExpanded = false;

function storage(kind, key, value) {
  try {
    const s = kind === 'local' ? localStorage : sessionStorage;
    if (value === undefined) return s.getItem(key);
    s.setItem(key, value);
  } catch {
    /* 저장 못 해도 괜찮아요 */
  }
  return null;
}

function readUrlState() {
  const p = new URLSearchParams(location.search);
  state.q = (p.get('q') || '').slice(0, 100);
  state.cat = CATS.has(p.get('cat')) ? p.get('cat') : 'all';
  state.type = p.get('type') && TYPES[p.get('type')] ? p.get('type') : 'all';
  state.sort = SORTS.includes(p.get('sort')) ? p.get('sort') : 'category';
  state.tags = [...new Set((p.get('tag') || '').split(',').map((t) => t.trim().slice(0, 40)).filter(Boolean))].slice(0, 6);
  state.has = [...new Set((p.get('has') || '').split(',').filter((f) => f in FLAGS))];
  const v = p.get('view') || storage('local', 'archive-view');
  state.view = VIEWS.includes(v) ? v : 'cards';
  try {
    for (const id of JSON.parse(storage('session', 'archive-picks') || '[]')) if (BY_ID.has(id) && picks.size < MAX_PICKS) picks.add(id);
  } catch {
    /* 무시 */
  }
}

function writeUrlState() {
  const p = new URLSearchParams();
  if (state.q) p.set('q', state.q);
  if (state.cat !== 'all') p.set('cat', state.cat);
  if (state.type !== 'all') p.set('type', state.type);
  if (state.sort !== 'category') p.set('sort', state.sort);
  if (state.tags.length) p.set('tag', state.tags.join(','));
  if (state.has.length) p.set('has', state.has.join(','));
  if (state.view !== 'cards') p.set('view', state.view);
  const qs = p.toString().replace(/%2C/g, ',');
  const hash = location.hash.startsWith('#/') && sheet?.open ? location.hash : '';
  history.replaceState(history.state, '', `${location.pathname}${qs ? `?${qs}` : ''}${hash}`);
}

function terms() {
  return normalize(state.q).split(/\s+/).filter(Boolean);
}

function hasFlag(e, f) {
  if (f === 'note') return Boolean(e.note);
  if (f === 'keep') return Boolean(e.keep || e.meta?.fork?.state === 'have');
  if (f === 'dead') return e.meta?.status === 'dead' || Boolean(e.meta?.archivedRepo);
  return false;
}

function matches(e, { ignore } = {}) {
  if (ignore !== 'cat' && state.cat !== 'all' && e.category !== state.cat) return false;
  if (ignore !== 'type' && state.type !== 'all' && e.type !== state.type) return false;
  if (ignore !== 'tags' && state.tags.length && !state.tags.every((t) => (e.tags || []).includes(t))) return false;
  if (ignore !== 'has' && state.has.length && !state.has.every((f) => hasFlag(e, f))) return false;
  const ts = terms();
  return ts.every((t) => e._search.includes(t));
}

function sortList(list) {
  const arr = [...list];
  const byName = (a, b) => a.title.localeCompare(b.title, 'ko');
  switch (state.sort) {
    case 'recent':
      return arr.sort((a, b) => b.added.localeCompare(a.added) || byName(a, b));
    case 'stars':
      return arr.sort((a, b) => (b.meta?.stars ?? -1) - (a.meta?.stars ?? -1) || byName(a, b));
    case 'name':
      return arr.sort(byName);
    default:
      return arr.sort((a, b) => CATS.get(a.category).index - CATS.get(b.category).index || b.added.localeCompare(a.added) || byName(a, b));
  }
}

let visible = []; // 지금 보이는 순서 (자세히 보기의 이전/다음에 씀)

/* ---------------- 나란히 볼 자료 담기 ---------------- */
function pickButton(e) {
  const on = picks.has(e.id);
  const b = el('button', {
    class: 'pick', type: 'button', dataset: { pick: e.id }, 'aria-pressed': String(on),
    'aria-label': `${e.title} 나란히 보기에 ${on ? '담음' : '담기'}`, title: '나란히 보기에 담기',
  }, svgIcon(ICON.plus), svgIcon(ICON.check));
  b.addEventListener('click', (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    togglePick(e.id);
  });
  return b;
}

function togglePick(id) {
  if (picks.has(id)) picks.delete(id);
  else if (picks.size >= MAX_PICKS) {
    toast(`나란히 보기는 ${MAX_PICKS}개까지 담을 수 있어요`);
    return;
  } else picks.add(id);
  storage('session', 'archive-picks', JSON.stringify([...picks]));
  syncPicks();
}

function syncPicks() {
  for (const b of $$('[data-pick]')) {
    const e = BY_ID.get(b.dataset.pick);
    const on = picks.has(b.dataset.pick);
    b.setAttribute('aria-pressed', String(on));
    if (b.classList.contains('pick')) b.setAttribute('aria-label', `${e?.title ?? ''} 나란히 보기에 ${on ? '담음' : '담기'}`);
    else b.lastChild.textContent = on ? '나란히 보기에 담음' : '나란히 보기에 담기';
  }
  updateTray();
}

function updateTray() {
  const tray = $('[data-tray]');
  const list = $('[data-tray-list]');
  const ids = [...picks];
  tray.hidden = ids.length === 0;
  document.body.classList.toggle('has-tray', ids.length > 0);
  list.replaceChildren(...ids.map((id) => {
    const e = BY_ID.get(id);
    const x = el('button', { class: 'tray-item', type: 'button', style: { '--hue': CATS.get(e.category)?.hue ?? 200 }, 'aria-label': `${e.title} 빼기` },
      el('span', { class: 'tray-dot', 'aria-hidden': 'true' }), el('span', { class: 'tray-name', text: e.title }), el('span', { class: 'tray-x', 'aria-hidden': 'true', text: '×' }));
    x.addEventListener('click', () => togglePick(id));
    return x;
  }));
  $('[data-tray-count]').textContent = `${ids.length}/${MAX_PICKS}`;
  const go = $('[data-tray-open]');
  go.disabled = ids.length < 2;
  go.title = ids.length < 2 ? '두 개 이상 담으면 나란히 볼 수 있어요' : '';
}

/* ---------------- 카드 ---------------- */
function coverEl(e, { big = false } = {}) {
  const hue = CATS.get(e.category)?.hue ?? 200;
  const imgSrc = e.image || (e.repo ? `https://opengraph.githubassets.com/archive/${e.repo}` : '');
  const glyphText = e.type === 'repo' ? e.title : (e.domain || e.title).replace(/\.(com|dev|io|org|net|app|studio|co|kr)$/, '');
  const cover = el('div', { class: `cover${big ? ' d-cover' : ''}`, style: { '--hue': hue, '--len': Math.max(6, [...glyphText].length) } },
    el('span', { class: 'cover-domain', text: e.repo || e.domain }),
    el('span', { class: 'cover-glyph', text: glyphText, 'aria-hidden': 'true' }),
  );
  if (imgSrc) {
    const img = el('img', { class: 'cover-img', src: imgSrc, alt: '', loading: big ? 'eager' : 'lazy', decoding: 'async', referrerpolicy: 'no-referrer' });
    img.addEventListener('load', () => {
      img.classList.add('is-loaded');
      cover.classList.add('has-img');
    }, { once: true });
    img.addEventListener('error', () => img.remove(), { once: true });
    cover.append(img);
  }
  const m = e.meta;
  if (m?.status === 'dead') cover.append(el('span', { class: 'cover-badge is-dead', text: '링크 끊김' }));
  else if (m?.archivedRepo) cover.append(el('span', { class: 'cover-badge is-archived', text: '보관된 리포' }));
  return cover;
}

function badges(e) {
  const out = [];
  if (e.note) out.push(el('span', { class: 'badge badge-note', text: '메모', title: '직접 쓴 메모가 있어요' }));
  if (e.meta?.fork?.state === 'have') out.push(el('span', { class: 'badge badge-fork', text: '복사본', title: '내 GitHub에 복사본(포크)이 있어요' }));
  else if (e.keep) out.push(el('span', { class: 'badge badge-fork is-todo', text: '복사본 남길 것', title: '복사본을 남기기로 한 자료예요' }));
  return out;
}

function entryLink(e, cls, ts) {
  const link = el('a', { class: cls, href: `#/${e.id}`, 'aria-label': `${e.title} 자세히 보기` }, highlight(e.title, ts));
  link.addEventListener('click', (ev) => {
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button === 1) return;
    ev.preventDefault();
    openSheet(e.id, { push: true });
  });
  return link;
}

function openLink(e, cls) {
  return el('a', {
    class: cls, href: e.url, target: '_blank', rel: 'noopener noreferrer',
    'aria-label': `${e.title} 새 탭에서 열기`, title: '새 탭에서 열기',
  }, svgIcon(ICON.external));
}

function cardEl(e, ts) {
  const cat = CATS.get(e.category);
  const card = el('article', { class: 'card', style: { '--hue': cat?.hue ?? 200 }, dataset: { id: e.id } });
  card.style.viewTransitionName = `c-${e.id}`;

  const foot = el('div', { class: 'card-foot' },
    el('span', { class: 'grow', text: e.repo || e.domain }),
    ...badges(e),
    typeof e.meta?.stars === 'number' ? el('span', { class: 'card-stars', text: `★ ${formatStars(e.meta.stars)}`, title: `별 ${e.meta.stars.toLocaleString('ko-KR')}개` }) : null,
  );

  card.append(
    coverEl(e),
    pickButton(e),
    openLink(e, 'card-open'),
    el('div', { class: 'card-body' },
      el('div', { class: 'card-meta' },
        el('span', { class: 'card-cat', text: cat?.name ?? '' }),
        el('span', { class: 'sep', 'aria-hidden': 'true' }),
        el('span', { text: TYPES[e.type] ?? e.type }),
      ),
      el('h3', { class: 'card-title' }, entryLink(e, 'card-link', ts)),
      el('p', { class: 'card-summary' }, highlight(e.summary, ts)),
      e.difference ? el('p', { class: 'card-diff' }, el('span', { class: 'card-diff-label', text: '다른 점' }), highlight(e.difference, ts)) : null,
      el('ul', { class: 'card-tags', 'aria-label': '태그' }, (e.tags || []).slice(0, 4).map((t) => el('li', { text: t }))),
    ),
    foot,
  );
  return card;
}

/** 목록 보기의 한 줄: 이름, 한 줄 설명, 다른 점을 한눈에 */
function rowEl(e, ts, { showCat = true } = {}) {
  const cat = CATS.get(e.category);
  const row = el('article', { class: 'row', style: { '--hue': cat?.hue ?? 200 }, dataset: { id: e.id } });
  row.append(
    pickButton(e),
    el('div', { class: 'row-main' },
      el('h3', { class: 'row-title' }, entryLink(e, 'row-link', ts)),
      el('p', { class: 'row-summary' }, highlight(e.summary, ts)),
    ),
    el('p', { class: 'row-diff' }, highlight(e.difference || '', ts)),
    el('div', { class: 'row-meta' },
      showCat ? el('span', { class: 'row-cat', text: cat?.name ?? '' }) : null,
      el('span', { class: 'row-type', text: TYPES[e.type] ?? e.type }),
      ...badges(e),
      typeof e.meta?.stars === 'number' ? el('span', { class: 'row-stars', text: `★ ${formatStars(e.meta.stars)}` }) : null,
    ),
    openLink(e, 'row-open'),
  );
  return row;
}

function itemsEl(items, ts, opts = {}) {
  if (state.view === 'list') {
    return el('div', { class: 'rows', dataset: { pageList: '' } }, items.map((e) => rowEl(e, ts, opts)));
  }
  return el('div', { class: 'grid', dataset: { pageList: '' } }, items.map((e) => cardEl(e, ts)));
}

/* ---------------- 그리기 ---------------- */
const resultsEl = $('[data-results]');
let firstRender = true;
const enterObserver = 'IntersectionObserver' in window
  ? new IntersectionObserver((items) => {
    let n = 0;
    for (const it of items) {
      if (!it.isIntersecting) continue;
      const node = it.target;
      node.style.setProperty('--delay', `${Math.min(n, 8) * 55}ms`);
      n += 1;
      node.classList.add('is-in');
      node.classList.remove('will-enter');
      enterObserver.unobserve(node);
    }
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 })
  : null;
// 목록 끝에 가까워지면 다음 묶음을 저절로 그려요.
const moreObserver = 'IntersectionObserver' in window
  ? new IntersectionObserver((items) => {
    if (items.some((it) => it.isIntersecting)) loadMore();
  }, { rootMargin: '600px 0px' })
  : null;

function groupHead(cat, count, gi, { link = false } = {}) {
  const lineup = el('button', { class: 'group-btn', type: 'button', text: '나란히 보기' });
  lineup.addEventListener('click', () => openLineup(cat.id, { push: true }));
  const head = el('header', { class: 'group-head' },
    el('span', { class: 'group-index', text: String(gi).padStart(2, '0') }),
    el('h2', { class: 'group-title', id: `g-${cat.id}` }, link ? el('a', { href: `?cat=${cat.id}`, text: cat.name, onclick: (ev) => { ev.preventDefault(); update({ cat: cat.id }); } }) : cat.name),
    el('div', { class: 'group-side' }, el('span', { class: 'group-count', text: `${count}개` }), count > 1 ? lineup : null),
    cat.description ? el('p', { class: 'group-desc', text: cat.description }) : null,
  );
  head.style.viewTransitionName = `g-${cat.id}`;
  return head;
}

function moreEl(rest) {
  const btn = el('button', { class: 'btn btn-ghost more-btn', type: 'button', text: `더 보기 · ${rest}개 남음` });
  btn.addEventListener('click', loadMore);
  const box = el('div', { class: 'more', dataset: { more: '' } }, btn);
  moreObserver?.observe(box);
  return box;
}

function render() {
  const ts = terms();
  const list = sortList(ENTRIES.filter((e) => matches(e)));
  visible = list;
  moreObserver?.disconnect();

  const frag = document.createDocumentFragment();
  const grouped = state.sort === 'category' && state.cat === 'all';
  if (!list.length) {
    frag.append(el('div', { class: 'empty' },
      el('div', { class: 'empty-art', 'aria-hidden': 'true', text: '∅' }),
      el('p', { text: state.q ? `"${state.q}" 와 맞는 자료가 없어요.` : '조건에 맞는 자료가 없어요.' }),
      el('button', { class: 'btn btn-ghost', type: 'button', onclick: resetAll, text: '모두 보기' }),
    ));
  } else if (grouped) {
    let gi = 0;
    const cap = GROUP_CAP[state.view];
    for (const cat of DATA.categories) {
      const items = list.filter((e) => e.category === cat.id);
      if (!items.length) continue;
      gi += 1;
      const extra = items.length - cap;
      const all = el('button', { class: 'btn btn-ghost group-more', type: 'button', text: `${cat.name} ${items.length}개 모두 보기` });
      all.addEventListener('click', () => update({ cat: cat.id }));
      frag.append(el('section', { class: 'group', 'aria-labelledby': `g-${cat.id}` },
        groupHead(cat, items.length, gi, { link: extra > 0 }),
        itemsEl(items.slice(0, cap), ts, { showCat: false }),
        extra > 0 ? el('div', { class: 'more' }, all) : null));
    }
  } else {
    shown = Math.min(list.length, PAGE[state.view]);
    const cat = state.cat !== 'all' ? CATS.get(state.cat) : null;
    const box = el('section', { class: 'group', 'aria-label': cat ? cat.name : '자료' },
      cat ? groupHead(cat, list.length, cat.index + 1) : null,
      itemsEl(list.slice(0, shown), ts, { showCat: !cat }));
    if (shown < list.length) box.append(moreEl(list.length - shown));
    frag.append(box);
  }

  resultsEl.replaceChildren(frag);
  resultsEl.classList.toggle('is-list', state.view === 'list');

  const items = $$('.card, .row', resultsEl);
  if (firstRender && enterObserver && motionOK()) {
    for (const c of items) {
      c.classList.add('will-enter');
      enterObserver.observe(c);
    }
  } else enterObserver?.disconnect();
  firstRender = false;

  updateControls(list);
}

/** 한 줄로 볼 때 다음 묶음을 이어서 그려요. 이미 그린 것은 그대로 둬요. */
function loadMore() {
  const box = $('[data-more]', resultsEl);
  const target = $('[data-page-list]', resultsEl);
  if (!box || !target || shown >= visible.length) return;
  const ts = terms();
  const next = visible.slice(shown, shown + PAGE[state.view]);
  shown += next.length;
  const showCat = state.cat === 'all';
  target.append(...next.map((e) => (state.view === 'list' ? rowEl(e, ts, { showCat }) : cardEl(e, ts))));
  const rest = visible.length - shown;
  if (rest > 0) box.querySelector('button').textContent = `더 보기 · ${rest}개 남음`;
  else {
    moreObserver?.unobserve(box);
    box.remove();
  }
}

function countBy(list, key) {
  const m = new Map();
  for (const e of list) for (const k of key(e)) m.set(k, (m.get(k) || 0) + 1);
  return m;
}

function updateControls(list) {
  const count = list.length;
  const rc = $('[data-result-count]');
  rc.replaceChildren(el('strong', { text: String(count) }), `개 / 전체 ${ENTRIES.length}개`);

  // 분류 칩 수 (다른 조건은 그대로 두고 센 값)
  const catCounts = countBy(ENTRIES.filter((e) => matches(e, { ignore: 'cat' })), (e) => [e.category, 'all']);
  for (const chip of $$('.chip', $('[data-chips]'))) {
    const id = chip.dataset.cat;
    const n = catCounts.get(id) || 0;
    chip.querySelector('.chip-count').textContent = String(n);
    chip.classList.toggle('is-empty', n === 0 && id !== state.cat);
    const sel = id === state.cat;
    chip.setAttribute('aria-selected', String(sel));
    chip.tabIndex = sel ? 0 : -1;
  }
  moveIndicator($('[data-chip-indicator]'), $('.chip[aria-selected="true"]'));

  for (const b of $$('.seg-btn', $('[data-types]'))) {
    const sel = b.dataset.type === state.type;
    b.setAttribute('aria-checked', String(sel));
    b.tabIndex = sel ? 0 : -1;
  }
  moveIndicator($('.seg-indicator'), $('.seg-btn[aria-checked="true"]'));

  for (const b of $$('[data-view]')) b.setAttribute('aria-pressed', String(b.dataset.view === state.view));

  renderFilters(list);

  // 켜 둔 조건을 하나씩 끌 수 있는 표시
  const pills = [
    ...state.tags.map((t) => ({ label: `#${t}`, aria: `${t} 태그 거르기 끄기`, off: () => update({ tags: state.tags.filter((x) => x !== t) }) })),
    ...state.has.map((f) => ({ label: FLAGS[f], aria: `${FLAGS[f]} 거르기 끄기`, off: () => update({ has: state.has.filter((x) => x !== f) }) })),
  ];
  $('[data-active-filters]').replaceChildren(...pills.map((p) => el('button', { class: 'tag-pill', type: 'button', 'aria-label': p.aria, text: p.label, onclick: p.off })));

  const n = state.tags.length + state.has.length;
  const fb = $('[data-filter-toggle]');
  fb.querySelector('[data-filter-count]').textContent = n ? String(n) : '';
  fb.classList.toggle('has-active', n > 0);

  const filtered = state.q || state.cat !== 'all' || state.type !== 'all' || n;
  $('[data-reset]').hidden = !filtered;
  $('[data-search-clear]').hidden = !state.q;
  $('[data-sort]').value = state.sort;
}

/** 더 거르기 판: 지금 결과에 있는 태그와 조건을 수와 함께 보여 줘요. */
function renderFilters(list) {
  const panel = $('[data-filters]');
  const tagCounts = countBy(list, (e) => e.tags || []);
  for (const t of state.tags) if (!tagCounts.has(t)) tagCounts.set(t, 0);
  const tags = [...tagCounts.entries()].sort((a, b) => {
    const sa = state.tags.includes(a[0]); const sb = state.tags.includes(b[0]);
    return (sb - sa) || b[1] - a[1] || a[0].localeCompare(b[0], 'ko');
  });
  const LIMIT = 24;
  const showTags = tagsExpanded ? tags : tags.slice(0, LIMIT);
  const tagBtns = showTags.map(([t, n]) => {
    const on = state.tags.includes(t);
    const b = el('button', { class: 'fchip', type: 'button', 'aria-pressed': String(on), dataset: { tag: t } },
      el('span', { text: t }), el('span', { class: 'fchip-count', text: String(n) }));
    b.addEventListener('click', () => update({ tags: on ? state.tags.filter((x) => x !== t) : [...state.tags, t].slice(0, 6) }, { scroll: false }));
    return b;
  });
  if (tags.length > LIMIT) {
    const more = el('button', { class: 'fchip fchip-more', type: 'button', text: tagsExpanded ? '접기' : `태그 ${tags.length - LIMIT}개 더` });
    more.addEventListener('click', () => { tagsExpanded = !tagsExpanded; renderFilters(visible); });
    tagBtns.push(more);
  }

  const base = ENTRIES.filter((e) => matches(e, { ignore: 'has' }));
  const flagBtns = Object.entries(FLAGS).map(([f, label]) => {
    const total = ENTRIES.filter((e) => hasFlag(e, f)).length;
    const on = state.has.includes(f);
    if (!total && !on) return null;
    const n = base.filter((e) => state.has.every((x) => hasFlag(e, x)) && hasFlag(e, f)).length;
    const b = el('button', { class: 'fchip', type: 'button', 'aria-pressed': String(on), dataset: { flag: f } },
      el('span', { text: label }), el('span', { class: 'fchip-count', text: String(n) }));
    b.addEventListener('click', () => update({ has: on ? state.has.filter((x) => x !== f) : [...state.has, f] }, { scroll: false }));
    return b;
  }).filter(Boolean);

  panel.replaceChildren(
    el('div', { class: 'fgroup' }, el('p', { class: 'fgroup-title', text: '태그 (여러 개 고르면 모두 붙은 것만)' }), el('div', { class: 'fchips' }, tagBtns.length ? tagBtns : el('span', { class: 'fnone', text: '지금 결과에는 태그가 없어요' }))),
    flagBtns.length ? el('div', { class: 'fgroup' }, el('p', { class: 'fgroup-title', text: '상태' }), el('div', { class: 'fchips' }, flagBtns)) : null,
  );
}

function moveIndicator(indicator, target) {
  if (!indicator || !target) return;
  indicator.style.width = `${target.offsetWidth}px`;
  indicator.style.transform = `translateX(${target.offsetLeft}px)`;
}

function scrollToResults() {
  const controls = $('[data-controls]');
  const top = resultsEl.getBoundingClientRect().top + scrollY - controls.offsetHeight - parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topbar-h') || '60') + 1;
  return top;
}

function update(change, { scroll = true } = {}) {
  Object.assign(state, change);
  writeUrlState();
  if (change.view) storage('local', 'archive-view', change.view);
  withTransition(render);
  if (scroll) {
    // 목록 맨 위가 조절판 아래로 오게
    const top = scrollToResults();
    if (scrollY > top) scrollTo({ top, behavior: motionOK() ? 'smooth' : 'auto' });
  }
}

function resetAll() {
  $('[data-search]').value = '';
  update({ q: '', cat: 'all', type: 'all', tags: [], has: [] });
}

/* ---------------- 조절판 만들기 ---------------- */
function buildControls() {
  // 분류 칩
  const chips = $('[data-chips]');
  const makeChip = (id, name) => {
    const chip = el('button', { class: 'chip', type: 'button', role: 'tab', dataset: { cat: id }, 'aria-selected': 'false' },
      el('span', { text: name }), el('span', { class: 'chip-count', text: '0' }));
    chip.addEventListener('click', () => {
      update({ cat: id });
      chip.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: motionOK() ? 'smooth' : 'auto' });
    });
    return chip;
  };
  chips.append(makeChip('all', '전체'), ...DATA.categories.map((c) => makeChip(c.id, c.name)));
  chips.addEventListener('keydown', (ev) => {
    if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
    const list = $$('.chip', chips);
    const i = list.indexOf(document.activeElement);
    if (i === -1) return;
    const next = list[(i + (ev.key === 'ArrowRight' ? 1 : -1) + list.length) % list.length];
    next.focus();
    next.click();
    ev.preventDefault();
  });

  // 종류 버튼: 실제로 있는 종류만
  const seg = $('[data-types]');
  const present = Object.keys(TYPES).filter((t) => ENTRIES.some((e) => e.type === t));
  seg.append(el('span', { class: 'seg-indicator', 'aria-hidden': 'true' }));
  for (const [id, name] of [['all', '전체'], ...present.map((t) => [t, TYPES[t]])]) {
    const b = el('button', { class: 'seg-btn', type: 'button', role: 'radio', dataset: { type: id }, 'aria-checked': 'false', text: name });
    b.addEventListener('click', () => update({ type: id }));
    seg.append(b);
  }
  seg.addEventListener('keydown', (ev) => {
    if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
    const list = $$('.seg-btn', seg);
    const i = list.indexOf(document.activeElement);
    if (i === -1) return;
    const next = list[(i + (ev.key === 'ArrowRight' ? 1 : -1) + list.length) % list.length];
    next.focus();
    next.click();
    ev.preventDefault();
  });

  // 카드로 보기 / 목록으로 보기
  for (const b of $$('[data-view]')) b.addEventListener('click', () => update({ view: b.dataset.view }, { scroll: false }));

  // 더 거르기 판 열고 닫기
  const ft = $('[data-filter-toggle]');
  const panel = $('[data-filters]');
  ft.addEventListener('click', () => {
    const open = panel.hidden;
    panel.hidden = !open;
    ft.setAttribute('aria-expanded', String(open));
  });
  if (state.tags.length || state.has.length) {
    panel.hidden = false;
    ft.setAttribute('aria-expanded', 'true');
  }

  // 하고 싶은 일로 찾기 (첫 화면)
  const purpose = $('[data-purpose]');
  for (const c of DATA.categories) {
    if (!c.count) continue;
    const tile = el('button', { class: 'ptile', type: 'button', style: { '--hue': c.hue ?? 200 }, dataset: { cat: c.id } },
      el('span', { class: 'ptile-name', text: c.name }),
      el('span', { class: 'ptile-count', text: `${c.count}` }));
    tile.addEventListener('click', () => {
      update({ cat: c.id }, { scroll: false });
      requestAnimationFrame(() => scrollTo({ top: scrollToResults(), behavior: motionOK() ? 'smooth' : 'auto' }));
    });
    purpose.append(tile);
  }

  // 나란히 보기 담는 곳
  $('[data-tray-open]').addEventListener('click', () => openCompare([...picks], { push: true }));
  $('[data-tray-clear]').addEventListener('click', () => {
    picks.clear();
    storage('session', 'archive-picks', '[]');
    syncPicks();
  });

  // 검색
  const input = $('[data-search]');
  input.value = state.q;
  let t;
  input.addEventListener('input', () => {
    clearTimeout(t);
    t = setTimeout(() => update({ q: input.value.trim() }, { scroll: false }), 90);
  });
  input.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && input.value) {
      ev.preventDefault();
      input.value = '';
      update({ q: '' }, { scroll: false });
    } else if (ev.key === 'Enter') {
      input.blur();
      const top = resultsEl.getBoundingClientRect().top + scrollY - 160;
      if (scrollY < top) scrollTo({ top, behavior: motionOK() ? 'smooth' : 'auto' });
    }
  });
  $('[data-search-clear]').addEventListener('click', () => {
    input.value = '';
    update({ q: '' }, { scroll: false });
    input.focus();
  });

  $('[data-sort]').addEventListener('change', (ev) => update({ sort: ev.target.value }));
  $('[data-reset]').addEventListener('click', resetAll);

  // 단축키: / 또는 Ctrl/⌘+K 로 검색 칸
  document.addEventListener('keydown', (ev) => {
    const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
    if ((ev.key === '/' && !typing) || ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k')) {
      if (sheet.open) return;
      ev.preventDefault();
      input.focus({ preventScroll: true });
      input.select();
      const top = $('[data-controls]').offsetTop - parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topbar-h') || '60');
      if (scrollY < top) scrollTo({ top, behavior: motionOK() ? 'smooth' : 'auto' });
    }
  });

  // 글꼴이 늦게 오거나 화면 크기가 바뀌면 칩 너비가 바뀌어서, 크기가 바뀔 때마다 다시 맞춰요.
  const realign = () => {
    moveIndicator($('[data-chip-indicator]'), $('.chip[aria-selected="true"]'));
    moveIndicator($('.seg-indicator'), $('.seg-btn[aria-checked="true"]'));
  };
  window.addEventListener('resize', realign, { passive: true });
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(() => requestAnimationFrame(realign));
    for (const node of [...$$('.chip', chips), ...$$('.seg-btn', seg)]) ro.observe(node);
  }
  document.fonts?.ready.then(realign);
  document.fonts?.addEventListener?.('loadingdone', realign);
}

/* ---------------- 자세히 보기 ---------------- */
const sheet = $('[data-sheet]');
const sheetBody = $('[data-sheet-body]');
let currentId = null;
let lastFocus = null;
let closing = false;
let pushedEntry = false; // 자세히 보기를 열 때 방문 기록을 하나 더했는지

function statusRow(m) {
  if (!m) return null;
  const label = {
    ok: '열림',
    dead: '끊김',
    unknown: '확인 못 함',
    skipped: '자동 확인 안 함',
  }[m.status] ?? '확인 못 함';
  const sub = m.status === 'skipped' ? '이 사이트는 자동 확인을 막아요' : m.checkedAt ? `${relativeDate(m.checkedAt)} 확인` : '';
  return [el('dt', { text: '링크 상태' }), el('dd', {}, el('span', { class: `status-dot ${m.status}`, text: label }), sub ? el('span', { class: 'status-sub', text: sub }) : null)];
}

/** 내 복사본(포크) 칸: 있으면 바로 열고, 없으면 포크하는 곳으로 */
function forkSection(e) {
  const f = e.meta?.fork;
  if (!e.keep && f?.state !== 'have') return null;
  let body;
  if (f?.state === 'have') {
    body = [
      el('p', { class: 'd-text', text: '내 GitHub에 복사본이 있어요. 원본이 지워지거나 바뀌어도 여기서 볼 수 있어요.' }),
      el('div', { class: 'd-actions' }, el('a', { class: 'btn btn-ghost', href: f.url, target: '_blank', rel: 'noopener noreferrer' }, svgIcon(ICON.fork), '내 복사본 열기')),
    ];
  } else {
    const msg = !DATA.online || f?.state === 'unknown'
      ? '복사본을 남기기로 한 자료예요. 있는지는 배포할 때 확인해요.'
      : '복사본을 남기기로 했는데 아직 없어요. GitHub에서 포크해 두면 다음 배포 때 여기에 저절로 연결돼요.';
    body = [
      el('p', { class: 'd-text', text: msg }),
      e.repo ? el('div', { class: 'd-actions' }, el('a', { class: 'btn btn-ghost', href: `https://github.com/${e.repo}/fork`, target: '_blank', rel: 'noopener noreferrer' }, svgIcon(ICON.fork), 'GitHub에서 포크하기')) : null,
    ];
  }
  return el('section', { class: 'd-section d-fork' }, el('h3', { class: 'd-label', text: '내 복사본' }), ...body);
}

/** 같은 분류의 다른 자료: 다른 점을 바로 비교해 볼 수 있게 */
function siblingsSection(e) {
  const cat = CATS.get(e.category);
  const sibs = ENTRIES.filter((x) => x.category === e.category && x.id !== e.id);
  if (!sibs.length) return null;
  const LIMIT = 6;
  const items = sibs.slice(0, LIMIT).map((x) => {
    const b = el('button', { class: 'sib', type: 'button' },
      el('span', { class: 'sib-title', text: x.title }),
      el('span', { class: 'sib-diff', text: x.difference || x.summary }));
    b.addEventListener('click', () => openSheet(x.id));
    return b;
  });
  const all = el('button', { class: 'btn btn-ghost', type: 'button', text: `${cat?.name ?? ''} ${sibs.length + 1}개 나란히 보기` });
  all.addEventListener('click', () => openLineup(e.category));
  return el('section', { class: 'd-section' },
    el('h3', { class: 'd-label', text: '같은 분류의 다른 자료' }),
    el('div', { class: 'sibs' }, items),
    sibs.length > LIMIT ? el('p', { class: 'd-muted d-small', text: `그 밖에 ${sibs.length - LIMIT}개 더 있어요.` }) : null,
    el('div', { class: 'd-actions' }, all));
}

function sheetContent(e) {
  const cat = CATS.get(e.category);
  const m = e.meta;
  const archiveUrl = e.archive || m?.wayback || '';

  const copyBtn = el('button', { class: 'btn btn-ghost', type: 'button' }, svgIcon(ICON.copy), '주소 복사');
  copyBtn.addEventListener('click', async () => {
    const ok = await copyText(e.url);
    toast(ok ? '주소를 복사했어요' : '복사하지 못했어요');
  });
  const pickBtn = el('button', { class: 'btn btn-ghost', type: 'button', dataset: { pick: e.id }, 'aria-pressed': String(picks.has(e.id)) },
    svgIcon(ICON.columns), el('span', { text: picks.has(e.id) ? '나란히 보기에 담음' : '나란히 보기에 담기' }));
  pickBtn.addEventListener('click', () => togglePick(e.id));

  const meta = el('dl', { class: 'd-meta' },
    el('dt', { text: '추가한 날' }), el('dd', { text: formatDate(e.added) }),
    el('dt', { text: '알게 된 곳' }), el('dd', {}, e.sourceUrl ? el('a', { href: e.sourceUrl, target: '_blank', rel: 'noopener noreferrer', text: e.source }) : e.source),
    typeof m?.stars === 'number' ? [el('dt', { text: '별' }), el('dd', { text: `${m.stars.toLocaleString('ko-KR')}개` })] : null,
    m?.pushedAt ? [el('dt', { text: '마지막 업데이트' }), el('dd', { text: `${formatDate(m.pushedAt)} (${relativeDate(m.pushedAt)})` })] : null,
    m?.license ? [el('dt', { text: '라이선스' }), el('dd', { text: m.license })] : null,
    m?.archivedRepo ? [el('dt', { text: '리포 상태' }), el('dd', { text: '주인이 보관(archived) 처리해서 더 이상 업데이트되지 않아요' })] : null,
    m?.movedTo ? [el('dt', { text: '옮겨진 주소' }), el('dd', { text: m.movedTo })] : null,
    statusRow(m),
  );

  const tagButtons = (e.tags || []).map((t) => {
    const b = el('button', { class: 'd-tag', type: 'button', text: t, 'aria-label': `${t} 태그로 거르기` });
    b.addEventListener('click', () => {
      closeSheet().then(() => update({ tags: [t], cat: 'all', type: 'all', q: '', has: [] }));
      $('[data-search]').value = '';
    });
    return b;
  });

  return [
    coverEl(e, { big: true }),
    el('h2', { class: 'd-title', id: 'sheet-title', text: e.title }),
    el('p', { class: 'd-lead', text: e.summary }),
    el('p', { class: 'd-domain', text: e.url.replace(/^https?:\/\//, '').replace(/\/$/, '') }),
    el('div', { class: 'd-actions' },
      el('a', { class: 'btn btn-primary', href: e.url, target: '_blank', rel: 'noopener noreferrer' }, svgIcon(ICON.external), '열기'),
      copyBtn,
      archiveUrl ? el('a', { class: 'btn btn-ghost', href: archiveUrl, target: '_blank', rel: 'noopener noreferrer' }, svgIcon(ICON.archive), '보관본') : null,
      pickBtn,
    ),
    e.difference ? el('section', { class: 'd-section' }, el('h3', { class: 'd-label', text: '비슷한 것과 다른 점' }), el('p', { class: 'd-text', text: e.difference })) : null,
    el('section', { class: 'd-section' }, el('h3', { class: 'd-label', text: '언제 꺼내 쓰나' }), el('p', { class: 'd-text', text: e.why })),
    e.detail ? el('section', { class: 'd-section' }, el('h3', { class: 'd-label', text: '자세한 설명' }), el('p', { class: 'd-text d-muted', text: e.detail })) : null,
    e.note ? el('section', { class: 'd-section' }, el('h3', { class: 'd-label', text: '직접 쓴 메모' }), el('blockquote', { class: 'd-note', text: e.note })) : null,
    e.details ? el('section', { class: 'd-section' }, el('h3', { class: 'd-label', text: '더 적어 둔 것' }), el('p', { class: 'd-text d-details', text: e.details })) : null,
    forkSection(e),
    siblingsSection(e),
    el('section', { class: 'd-section' }, el('h3', { class: 'd-label', text: '태그' }), el('div', { class: 'd-tags' }, tagButtons)),
    el('section', { class: 'd-section' }, el('h3', { class: 'd-label', text: '정보' }), meta),
    el('p', { class: 'd-domain', style: { marginTop: '18px' }, text: `분류: ${cat?.name ?? ''} · 종류: ${TYPES[e.type] ?? e.type}` }),
  ];
}

function swapAnimate(animate) {
  sheetBody.scrollTop = 0;
  if (animate && motionOK()) {
    sheetBody.classList.remove('is-swapping');
    void sheetBody.offsetWidth;
    sheetBody.classList.add('is-swapping');
  }
}

function fillSheet(e, { animate = false } = {}) {
  currentId = e.id;
  const cat = CATS.get(e.category);
  sheet.classList.remove('is-compare');
  $('[data-sheet-kicker]').textContent = `${cat?.name ?? ''} / ${TYPES[e.type] ?? e.type}`;
  sheetBody.replaceChildren(...sheetContent(e).flat().filter(Boolean));
  swapAnimate(animate);
  const list = visible.length ? visible : ENTRIES;
  const i = list.findIndex((x) => x.id === e.id);
  $('[data-sheet-prev]').hidden = false;
  $('[data-sheet-next]').hidden = false;
  $('[data-sheet-prev]').disabled = i <= 0;
  $('[data-sheet-next]').disabled = i === -1 || i >= list.length - 1;
  document.title = `${e.title} · Archive`;
}

/** 나란히 보기 표: 고른 자료(4개까지)를 칸마다 같은 줄에 맞춰 보여 줘요. */
function compareTable(items) {
  const rows = [
    ['한 줄 설명', (e) => e.summary],
    ['다른 점', (e) => e.difference],
    ['언제 꺼내 쓰나', (e) => e.why],
    ['종류', (e) => `${CATS.get(e.category)?.name ?? ''} · ${TYPES[e.type] ?? e.type}`],
    ['별', (e) => (typeof e.meta?.stars === 'number' ? `${e.meta.stars.toLocaleString('ko-KR')}개` : '-')],
    ['마지막 업데이트', (e) => (e.meta?.pushedAt ? relativeDate(e.meta.pushedAt) : '-')],
    ['직접 쓴 메모', (e) => e.note || '-'],
  ];
  const head = el('tr', {}, el('th', { scope: 'col', class: 'cmp-corner' }, el('span', { class: 'sr-only', text: '항목' })),
    items.map((e) => {
      const open = el('button', { class: 'cmp-name', type: 'button', text: e.title, style: { '--hue': CATS.get(e.category)?.hue ?? 200 } });
      open.addEventListener('click', () => openSheet(e.id));
      return el('th', { scope: 'col' }, open,
        el('a', { class: 'cmp-open', href: e.url, target: '_blank', rel: 'noopener noreferrer', text: '열기' }));
    }));
  const body = rows.map(([label, get]) => el('tr', {}, el('th', { scope: 'row', text: label }), items.map((e) => el('td', { text: get(e) || '-' }))));
  return el('div', { class: 'cmp-wrap' }, el('table', { class: 'cmp', style: { '--n': items.length } }, el('thead', {}, head), el('tbody', {}, body)));
}

/** 한 분류 줄 세워 보기: 이름, 한 줄 설명, 다른 점을 한 줄씩 */
function lineupList(items) {
  return el('ol', { class: 'lineup' }, items.map((e) => {
    const b = el('button', { class: 'lineup-item', type: 'button' },
      el('span', { class: 'lineup-title', text: e.title }),
      el('span', { class: 'lineup-summary', text: e.summary }),
      el('span', { class: 'lineup-diff', text: e.difference }));
    b.addEventListener('click', () => openSheet(e.id));
    return el('li', {}, b);
  }));
}

function fillCompare(view, { animate = false } = {}) {
  currentId = null;
  sheet.classList.add('is-compare');
  $('[data-sheet-prev]').hidden = true;
  $('[data-sheet-next]').hidden = true;
  let title; let kicker; let content; let lead;
  if (view.kind === 'vs') {
    const items = view.ids.map((id) => BY_ID.get(id)).filter(Boolean);
    kicker = '나란히 보기';
    title = `${items.length}개 나란히 보기`;
    lead = '같은 줄끼리 읽으면 무엇이 다른지 바로 보여요. 이름을 누르면 자세히 볼 수 있어요.';
    content = compareTable(items);
  } else {
    const cat = CATS.get(view.cat);
    const items = sortList(ENTRIES.filter((e) => e.category === view.cat));
    kicker = '분류 한눈에 보기';
    title = cat?.name ?? '';
    lead = `${items.length}개를 "다른 점" 위주로 한 줄씩 세웠어요.`;
    content = items.length <= MAX_PICKS ? compareTable(items) : lineupList(items);
  }
  $('[data-sheet-kicker]').textContent = kicker;
  sheetBody.replaceChildren(
    el('h2', { class: 'd-title', id: 'sheet-title', text: title }),
    el('p', { class: 'd-lead', text: lead }),
    content,
  );
  swapAnimate(animate);
  document.title = `${title} · Archive`;
}

/** 판 열기. 이미 열려 있으면 내용만 바꿔요. */
function showSheet(hash, fill, { push = false } = {}) {
  if (sheet.open && !closing) {
    fill(true);
  } else {
    lastFocus = document.activeElement;
    fill(false);
    closing = false;
    sheet.classList.remove('is-closing');
    sheet.showModal();
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(() => requestAnimationFrame(() => sheet.classList.add('is-open')));
    $('[data-sheet-close]').focus({ preventScroll: true });
  }
  if (location.hash !== hash) {
    if (push && !pushedEntry) {
      history.pushState({ sheet: hash }, '', `${location.pathname}${location.search}${hash}`);
      pushedEntry = true;
    } else {
      history.replaceState(history.state, '', `${location.pathname}${location.search}${hash}`);
    }
  }
}

function openSheet(id, opts) {
  const e = BY_ID.get(id);
  if (!e) return;
  showSheet(`#/${id}`, (animate) => fillSheet(e, { animate }), opts);
}

function openCompare(ids, opts) {
  const valid = [...new Set(ids)].filter((id) => BY_ID.has(id)).slice(0, MAX_PICKS);
  if (valid.length < 2) return;
  showSheet(`#/vs/${valid.join('+')}`, (animate) => fillCompare({ kind: 'vs', ids: valid }, { animate }), opts);
}

function openLineup(cat, opts) {
  if (!CATS.has(cat)) return;
  showSheet(`#/same/${cat}`, (animate) => fillCompare({ kind: 'same', cat }, { animate }), opts);
}

/** 방문 기록에서 한 칸 뒤로 가고, 다 갈 때까지 기다려요. */
function goBack() {
  return new Promise((resolve) => {
    let done = false;
    const end = () => {
      if (done) return;
      done = true;
      window.removeEventListener('popstate', end);
      resolve();
    };
    window.addEventListener('popstate', end);
    history.back();
    setTimeout(end, 500);
  });
}

function closeSheet({ fromHistory = false } = {}) {
  if (!sheet.open || closing) return Promise.resolve();
  closing = true;
  sheet.classList.remove('is-open');
  sheet.classList.add('is-closing');
  const finish = async () => {
    sheet.close();
    sheet.classList.remove('is-closing', 'is-compare');
    closing = false;
    currentId = null;
    document.documentElement.style.overflow = '';
    document.title = 'Archive · 자료 보관함';
    if (!fromHistory && location.hash.startsWith('#/')) {
      if (pushedEntry) await goBack();
      else history.replaceState(null, '', `${location.pathname}${location.search}`);
    }
    pushedEntry = false;
    // 보던 카드로 초점을 돌려줘요.
    const back = lastFocus && document.contains(lastFocus) ? lastFocus : null;
    back?.focus({ preventScroll: true });
  };
  return new Promise((resolve) => {
    const wait = motionOK() ? (smallScreen.matches ? 320 : 300) : 0;
    setTimeout(() => finish().then(resolve), wait);
  });
}

function stepSheet(dir) {
  if (!currentId) return;
  const list = visible.length ? visible : ENTRIES;
  const i = list.findIndex((x) => x.id === currentId);
  const next = list[i + dir];
  if (next) openSheet(next.id);
}

function setupSheet() {
  $('[data-sheet-close]').addEventListener('click', () => closeSheet());
  $('[data-sheet-prev]').addEventListener('click', () => stepSheet(-1));
  $('[data-sheet-next]').addEventListener('click', () => stepSheet(1));
  sheet.addEventListener('cancel', (ev) => {
    ev.preventDefault();
    closeSheet();
  });
  // 판 바깥(어두운 부분)을 누르면 닫기
  sheet.addEventListener('pointerdown', (ev) => {
    if (ev.target === sheet) closeSheet();
  });
  sheet.addEventListener('keydown', (ev) => {
    if (ev.target.closest('input, textarea, select')) return;
    if (ev.key === 'ArrowLeft') stepSheet(-1);
    if (ev.key === 'ArrowRight') stepSheet(1);
  });

  // 모바일: 손잡이 부분을 아래로 끌면 닫기
  const panel = $('[data-sheet-panel]');
  let startY = null;
  let dy = 0;
  panel.addEventListener('touchstart', (ev) => {
    if (!smallScreen.matches) return;
    const fromHead = ev.target.closest('.sheet-head, .sheet-grab');
    if (!fromHead && sheetBody.scrollTop > 0) return;
    if (ev.target.closest('.cmp-wrap')) return;
    startY = ev.touches[0].clientY;
    dy = 0;
  }, { passive: true });
  panel.addEventListener('touchmove', (ev) => {
    if (startY === null) return;
    dy = Math.max(0, ev.touches[0].clientY - startY);
    if (dy > 0) {
      panel.style.transition = 'none';
      panel.style.transform = `translateY(${dy}px)`;
    }
  }, { passive: true });
  panel.addEventListener('touchend', () => {
    if (startY === null) return;
    panel.style.transition = '';
    panel.style.transform = '';
    if (dy > 110) closeSheet();
    startY = null;
  });

  const syncFromHash = () => {
    const h = location.hash;
    let m;
    if ((m = /^#\/vs\/([a-z0-9+-]+)$/.exec(h))) openCompare(m[1].split('+'));
    else if ((m = /^#\/same\/([a-z0-9-]+)$/.exec(h)) && CATS.has(m[1])) openLineup(m[1]);
    else if ((m = /^#\/([a-z0-9-]+)$/.exec(h)) && BY_ID.has(m[1])) openSheet(m[1]);
    else if (sheet.open) closeSheet({ fromHistory: true });
  };
  window.addEventListener('popstate', syncFromHash);
  window.addEventListener('hashchange', syncFromHash);
  syncFromHash();
}

/* ---------------- 첫 화면 꾸밈 ---------------- */
function setupHero() {
  // 숫자
  const latest = ENTRIES.reduce((a, e) => (e.added > a ? e.added : a), '');
  $('[data-stat="latest"]').textContent = latest ? latest.replaceAll('-', '.') : '-';
  $('[data-stat="categories"]').textContent = String(DATA.categories.filter((c) => c.count > 0).length);
  $('[data-stat="entries"]').textContent = String(ENTRIES.length);
  $('[data-total-count]').textContent = String(ENTRIES.length);
  if (motionOK()) {
    for (const node of $$('[data-count-up]')) {
      const target = Number(node.textContent) || 0;
      const start = performance.now() + 760;
      const dur = 1100;
      node.textContent = '0';
      const tick = (now) => {
        const p = Math.min(1, Math.max(0, (now - start) / dur));
        node.textContent = String(Math.round(target * (1 - (1 - p) ** 4)));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }

  // 큰 글자: 마우스가 가까운 글자일수록 굵기가 바뀌어요.
  const word = $('[data-wordmark]');
  const chars = $$('.wm-char', word);
  if (finePointer.matches && motionOK() && chars.length) {
    let raf = 0;
    let px = -9999;
    const hero = $('[data-hero]');
    hero.addEventListener('pointermove', (ev) => {
      px = ev.clientX;
      if (!raf) raf = requestAnimationFrame(apply);
    });
    hero.addEventListener('pointerleave', () => {
      px = -9999;
      if (!raf) raf = requestAnimationFrame(apply);
    });
    function apply() {
      raf = 0;
      for (const c of chars) {
        const r = c.getBoundingClientRect();
        const d = Math.abs(px - (r.left + r.width / 2));
        const f = Math.max(0, 1 - d / 260);
        c.style.setProperty('--w', String(Math.round(860 - f * 640)));
      }
    }
  }

  setupField();
}

/** 첫 화면 뒤의 점 무늬: 마우스 근처 점이 커지고 밀려나요. */
function setupField() {
  const canvas = $('[data-field]');
  const hero = $('[data-hero]');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const GAP = 26;
  let w = 0; let h = 0; let dpr = 1; let dots = [];
  let pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999 };
  let running = false; let inView = true; let raf = 0; let t0 = performance.now();

  function size() {
    const r = hero.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = Math.max(1, Math.round(r.width));
    h = Math.max(1, Math.round(r.height));
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dots = [];
    const ox = (w % GAP) / 2;
    const oy = (h % GAP) / 2;
    for (let y = oy; y < h; y += GAP) for (let x = ox; x < w; x += GAP) dots.push({ x, y, o: Math.random() * Math.PI * 2 });
    if (!motionOK()) draw(performance.now());
  }

  const accent = () => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#d4ff3a';
  const base = () => getComputedStyle(document.documentElement).getPropertyValue('--field-dot').trim() || '255,255,255';
  let ACC = accent(); let BASE = base();

  function draw(now) {
    const t = (now - t0) / 1000;
    pointer.x += (pointer.tx - pointer.x) * 0.12;
    pointer.y += (pointer.ty - pointer.y) * 0.12;
    ctx.clearRect(0, 0, w, h);
    const R = 150;
    for (const d of dots) {
      const dx = d.x - pointer.x;
      const dy = d.y - pointer.y;
      const dist = Math.hypot(dx, dy);
      const f = dist < R ? (1 - dist / R) ** 2 : 0;
      const wave = motionOK() ? Math.sin(t * 0.9 + d.x * 0.012 + d.y * 0.018 + d.o * 0.2) * 0.5 + 0.5 : 0.5;
      const push = f * 14;
      const x = d.x + (dist ? (dx / dist) * push : 0);
      const y = d.y + (dist ? (dy / dist) * push : 0);
      const r = 0.7 + wave * 0.35 + f * 2.2;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      if (f > 0.04) {
        ctx.fillStyle = ACC;
        ctx.globalAlpha = 0.25 + f * 0.75;
      } else {
        ctx.fillStyle = `rgb(${BASE})`;
        ctx.globalAlpha = 0.07 + wave * 0.08;
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    raf = 0;
    if (!running) return;
    draw(now);
    raf = requestAnimationFrame(loop);
  }
  function start() {
    if (running || !motionOK() || !inView || document.hidden) return;
    running = true;
    raf = requestAnimationFrame(loop);
  }
  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  hero.addEventListener('pointermove', (ev) => {
    const r = canvas.getBoundingClientRect();
    pointer.tx = ev.clientX - r.left;
    pointer.ty = ev.clientY - r.top;
    if (pointer.x < -1000) { pointer.x = pointer.tx; pointer.y = pointer.ty; }
  }, { passive: true });
  hero.addEventListener('pointerleave', () => { pointer.tx = -9999; pointer.ty = -9999; });

  new ResizeObserver(() => size()).observe(hero);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([it]) => {
      inView = it.isIntersecting;
      if (inView) start(); else stop();
    }).observe(hero);
  }
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  reducedMotion.addEventListener?.('change', () => (motionOK() ? start() : (stop(), draw(performance.now()))));
  window.addEventListener('archive:theme', () => { ACC = accent(); BASE = base(); if (!running) draw(performance.now()); });

  size();
  start();
}

/* ---------------- 테마 ---------------- */
function setupTheme() {
  const btn = $('[data-theme-toggle]');
  const label = () => {
    const dark = document.documentElement.dataset.theme === 'dark';
    btn.setAttribute('aria-label', dark ? '밝은 화면으로 바꾸기' : '어두운 화면으로 바꾸기');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0a0a0b' : '#f3f1ea');
  };
  label();
  btn.addEventListener('click', (ev) => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    const r = btn.getBoundingClientRect();
    const x = ev.clientX || r.left + r.width / 2;
    const y = ev.clientY || r.top + r.height / 2;
    const root = document.documentElement;
    root.style.setProperty('--tx', `${x}px`);
    root.style.setProperty('--ty', `${y}px`);
    root.style.setProperty('--tr', `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
    withTransition(() => {
      root.dataset.theme = next;
      label();
    }, { theme: true }).then(() => window.dispatchEvent(new Event('archive:theme')));
    try { localStorage.setItem('archive-theme', next); } catch { /* 저장 못 해도 괜찮아요 */ }
  });
}

/* ---------------- 스크롤에 따라 ---------------- */
function setupScroll() {
  const topbar = $('[data-topbar]');
  const controls = $('[data-controls]');
  const toTop = $('[data-to-top]');
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = scrollY;
    topbar.classList.toggle('is-scrolled', y > 8);
    const stuck = controls.getBoundingClientRect().top <= parseFloat(getComputedStyle(topbar).height) + 1;
    controls.classList.toggle('is-stuck', stuck);
    toTop.hidden = y < innerHeight * 1.2;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();
  toTop.addEventListener('click', () => scrollTo({ top: 0, behavior: motionOK() ? 'smooth' : 'auto' }));

  // 카드 위 빛이 마우스를 따라가요.
  if (finePointer.matches) {
    resultsEl.addEventListener('pointermove', (ev) => {
      const card = ev.target.closest('.card');
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${ev.clientX - r.left}px`);
      card.style.setProperty('--my', `${ev.clientY - r.top}px`);
    }, { passive: true });
  }
}

function setupFooter() {
  const node = $('[data-built]');
  if (!DATA.generatedAt) return;
  const when = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Seoul' }).format(new Date(DATA.generatedAt));
  node.textContent = `마지막으로 만든 때: ${when}${DATA.online ? '' : ' · 링크 상태 없이 만든 화면'}`;
}

/* ---------------- 시작 ---------------- */
readUrlState();
buildControls();
setupTheme();
setupHero();
setupScroll();
setupFooter();
render();
updateTray();
setupSheet();
// 주소로 들어온 분류 칩이 화면 밖에 있으면 보이게 옮겨요.
{
  const chips = $('[data-chips]');
  const active = $('.chip[aria-selected="true"]', chips);
  if (active && active.offsetLeft + active.offsetWidth > chips.clientWidth) chips.scrollLeft = active.offsetLeft - 24;
}
window.__archiveReady = true;
