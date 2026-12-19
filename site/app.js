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
  _search: normalize([e.title, e.summary, e.why, e.note, e.domain, e.repo, e.source, CATS.get(e.category)?.name, TYPES[e.type], ...(e.tags || [])].join(' ')),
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
const state = { q: '', cat: 'all', type: 'all', sort: 'category', tag: '' };

function readUrlState() {
  const p = new URLSearchParams(location.search);
  state.q = (p.get('q') || '').slice(0, 100);
  state.cat = CATS.has(p.get('cat')) ? p.get('cat') : 'all';
  state.type = p.get('type') && TYPES[p.get('type')] ? p.get('type') : 'all';
  state.sort = SORTS.includes(p.get('sort')) ? p.get('sort') : 'category';
  state.tag = (p.get('tag') || '').slice(0, 40);
}

function writeUrlState() {
  const p = new URLSearchParams();
  if (state.q) p.set('q', state.q);
  if (state.cat !== 'all') p.set('cat', state.cat);
  if (state.type !== 'all') p.set('type', state.type);
  if (state.sort !== 'category') p.set('sort', state.sort);
  if (state.tag) p.set('tag', state.tag);
  const qs = p.toString();
  const hash = location.hash.startsWith('#/') && sheet?.open ? location.hash : '';
  const url = `${location.pathname}${qs ? `?${qs}` : ''}${hash}`;
  history.replaceState(history.state, '', url);
}

function terms() {
  return normalize(state.q).split(/\s+/).filter(Boolean);
}

function matches(e, { ignore } = {}) {
  if (ignore !== 'cat' && state.cat !== 'all' && e.category !== state.cat) return false;
  if (ignore !== 'type' && state.type !== 'all' && e.type !== state.type) return false;
  if (state.tag && !(e.tags || []).includes(state.tag)) return false;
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

function cardEl(e, ts) {
  const cat = CATS.get(e.category);
  const card = el('article', {
    class: 'card',
    style: { '--hue': cat?.hue ?? 200 },
    dataset: { id: e.id },
  });
  card.style.viewTransitionName = `c-${e.id}`;

  const link = el('a', { class: 'card-link', href: `#/${e.id}`, 'aria-label': `${e.title} 자세히 보기` });
  link.addEventListener('click', (ev) => {
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button === 1) return;
    ev.preventDefault();
    openSheet(e.id, { push: true });
  });

  const open = el('a', {
    class: 'card-open', href: e.url, target: '_blank', rel: 'noopener noreferrer',
    'aria-label': `${e.title} 새 탭에서 열기`, title: '새 탭에서 열기',
  }, svgIcon(ICON.external));

  const title = el('h3', { class: 'card-title' }, link);
  link.append(highlight(e.title, ts));

  const foot = el('div', { class: 'card-foot' },
    el('span', { class: 'grow', text: e.repo || e.domain }),
    e.note ? el('span', { class: 'card-note', text: '메모', title: '직접 쓴 메모가 있어요' }) : null,
    typeof e.meta?.stars === 'number' ? el('span', { class: 'card-stars', text: `★ ${formatStars(e.meta.stars)}`, title: `별 ${e.meta.stars.toLocaleString('ko-KR')}개` }) : null,
  );

  card.append(
    coverEl(e),
    open,
    el('div', { class: 'card-body' },
      el('div', { class: 'card-meta' },
        el('span', { class: 'card-cat', text: cat?.name ?? '' }),
        el('span', { class: 'sep', 'aria-hidden': 'true' }),
        el('span', { text: TYPES[e.type] ?? e.type }),
      ),
      title,
      el('p', { class: 'card-summary' }, highlight(e.summary, ts)),
      el('ul', { class: 'card-tags', 'aria-label': '태그' }, (e.tags || []).slice(0, 4).map((t) => el('li', { text: t }))),
    ),
    foot,
  );
  return card;
}

/* ---------------- 그리기 ---------------- */
const resultsEl = $('[data-results]');
let firstRender = true;
const enterObserver = 'IntersectionObserver' in window
  ? new IntersectionObserver((items) => {
    let n = 0;
    for (const it of items) {
      if (!it.isIntersecting) continue;
      const card = it.target;
      card.style.setProperty('--delay', `${Math.min(n, 8) * 55}ms`);
      n += 1;
      card.classList.add('is-in');
      card.classList.remove('will-enter');
      enterObserver.unobserve(card);
    }
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 })
  : null;

function render() {
  const ts = terms();
  const list = sortList(ENTRIES.filter((e) => matches(e)));
  visible = list;

  const frag = document.createDocumentFragment();
  if (!list.length) {
    frag.append(el('div', { class: 'empty' },
      el('div', { class: 'empty-art', 'aria-hidden': 'true', text: '∅' }),
      el('p', { text: state.q ? `"${state.q}" 와 맞는 자료가 없어요.` : '조건에 맞는 자료가 없어요.' }),
      el('button', { class: 'btn btn-ghost', type: 'button', onclick: resetAll, text: '모두 보기' }),
    ));
  } else if (state.sort === 'category') {
    let gi = 0;
    for (const cat of DATA.categories) {
      const items = list.filter((e) => e.category === cat.id);
      if (!items.length) continue;
      gi += 1;
      const head = el('header', { class: 'group-head' },
        el('span', { class: 'group-index', text: String(gi).padStart(2, '0') }),
        el('h2', { class: 'group-title', text: cat.name, id: `g-${cat.id}` }),
        el('span', { class: 'group-count', text: `${items.length}개` }),
        cat.description ? el('p', { class: 'group-desc', text: cat.description }) : null,
      );
      head.style.viewTransitionName = `g-${cat.id}`;
      frag.append(el('section', { class: 'group', 'aria-labelledby': `g-${cat.id}` }, head,
        el('div', { class: 'grid' }, items.map((e) => cardEl(e, ts)))));
    }
  } else {
    frag.append(el('div', { class: 'grid' }, list.map((e) => cardEl(e, ts))));
  }

  resultsEl.replaceChildren(frag);

  const cards = $$('.card', resultsEl);
  if (firstRender && enterObserver && motionOK()) {
    for (const c of cards) {
      c.classList.add('will-enter');
      enterObserver.observe(c);
    }
  } else enterObserver?.disconnect();
  firstRender = false;

  updateControls(list.length);
}

function updateControls(count) {
  // 결과 수
  const rc = $('[data-result-count]');
  rc.replaceChildren(el('strong', { text: String(count) }), `개 / 전체 ${ENTRIES.length}개`);

  // 분류 칩 수 (다른 조건은 그대로 두고 센 값)
  for (const chip of $$('.chip', $('[data-chips]'))) {
    const id = chip.dataset.cat;
    const n = ENTRIES.filter((e) => matches(e, { ignore: 'cat' }) && (id === 'all' || e.category === id)).length;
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

  const tagPill = $('[data-active-tag]');
  tagPill.hidden = !state.tag;
  tagPill.textContent = state.tag ? `#${state.tag}` : '';
  tagPill.setAttribute('aria-label', `${state.tag} 태그 거르기 끄기`);

  const filtered = state.q || state.cat !== 'all' || state.type !== 'all' || state.tag;
  $('[data-reset]').hidden = !filtered;
  $('[data-search-clear]').hidden = !state.q;
  $('[data-sort]').value = state.sort;
}

function moveIndicator(indicator, target) {
  if (!indicator || !target) return;
  indicator.style.width = `${target.offsetWidth}px`;
  indicator.style.transform = `translateX(${target.offsetLeft}px)`;
}

function update(change, { scroll = true } = {}) {
  Object.assign(state, change);
  writeUrlState();
  withTransition(render);
  if (scroll) {
    // 목록 맨 위가 조절판 아래로 오게
    const controls = $('[data-controls]');
    const top = resultsEl.getBoundingClientRect().top + scrollY - controls.offsetHeight - parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topbar-h') || '60') + 1;
    if (scrollY > top) scrollTo({ top, behavior: motionOK() ? 'smooth' : 'auto' });
  }
}

function resetAll() {
  $('[data-search]').value = '';
  update({ q: '', cat: 'all', type: 'all', tag: '' });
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
  $('[data-active-tag]').addEventListener('click', () => update({ tag: '' }));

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

  window.addEventListener('resize', () => {
    moveIndicator($('[data-chip-indicator]'), $('.chip[aria-selected="true"]'));
    moveIndicator($('.seg-indicator'), $('.seg-btn[aria-checked="true"]'));
  }, { passive: true });
  // 글꼴이 늦게 오거나 화면 크기가 바뀌면 칩 너비가 바뀌어서, 크기가 바뀔 때마다 다시 맞춰요.
  const realign = () => {
    moveIndicator($('[data-chip-indicator]'), $('.chip[aria-selected="true"]'));
    moveIndicator($('.seg-indicator'), $('.seg-btn[aria-checked="true"]'));
  };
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

function sheetContent(e) {
  const cat = CATS.get(e.category);
  const m = e.meta;
  const archiveUrl = e.archive || m?.wayback || '';

  const copyBtn = el('button', { class: 'btn btn-ghost', type: 'button' }, svgIcon(ICON.copy), '주소 복사');
  copyBtn.addEventListener('click', async () => {
    const ok = await copyText(e.url);
    toast(ok ? '주소를 복사했어요' : '복사하지 못했어요');
  });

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
      closeSheet().then(() => update({ tag: t, cat: 'all', type: 'all', q: '' }));
      $('[data-search]').value = '';
    });
    return b;
  });

  return [
    coverEl(e, { big: true }),
    el('h2', { class: 'd-title', id: 'sheet-title', text: e.title }),
    el('p', { class: 'd-domain', text: e.url.replace(/^https?:\/\//, '').replace(/\/$/, '') }),
    el('div', { class: 'd-actions' },
      el('a', { class: 'btn btn-primary', href: e.url, target: '_blank', rel: 'noopener noreferrer' }, svgIcon(ICON.external), '열기'),
      copyBtn,
      archiveUrl ? el('a', { class: 'btn btn-ghost', href: archiveUrl, target: '_blank', rel: 'noopener noreferrer' }, svgIcon(ICON.archive), '보관본') : null,
    ),
    el('section', { class: 'd-section' }, el('h3', { class: 'd-label', text: '무엇인가' }), el('p', { class: 'd-text', text: e.summary })),
    el('section', { class: 'd-section' }, el('h3', { class: 'd-label', text: '왜 쓸모 있나' }), el('p', { class: 'd-text', text: e.why })),
    e.note ? el('section', { class: 'd-section' }, el('h3', { class: 'd-label', text: '직접 쓴 메모' }), el('blockquote', { class: 'd-note', text: e.note })) : null,
    e.details ? el('section', { class: 'd-section' }, el('h3', { class: 'd-label', text: '더 적어 둔 것' }), el('p', { class: 'd-text d-details', text: e.details })) : null,
    el('section', { class: 'd-section' }, el('h3', { class: 'd-label', text: '태그' }), el('div', { class: 'd-tags' }, tagButtons)),
    el('section', { class: 'd-section' }, el('h3', { class: 'd-label', text: '정보' }), meta),
    el('p', { class: 'd-domain', style: { marginTop: '18px' }, text: `분류: ${cat?.name ?? ''} · 종류: ${TYPES[e.type] ?? e.type}` }),
  ];
}

function fillSheet(e, { animate = false } = {}) {
  currentId = e.id;
  const cat = CATS.get(e.category);
  $('[data-sheet-kicker]').textContent = `${cat?.name ?? ''} / ${TYPES[e.type] ?? e.type}`;
  sheetBody.replaceChildren(...sheetContent(e).flat().filter(Boolean));
  sheetBody.scrollTop = 0;
  if (animate && motionOK()) {
    sheetBody.classList.remove('is-swapping');
    void sheetBody.offsetWidth;
    sheetBody.classList.add('is-swapping');
  }
  const list = visible.length ? visible : ENTRIES;
  const i = list.findIndex((x) => x.id === e.id);
  $('[data-sheet-prev]').disabled = i <= 0;
  $('[data-sheet-next]').disabled = i === -1 || i >= list.length - 1;
  document.title = `${e.title} · Archive`;
}

function openSheet(id, { push = false } = {}) {
  const e = BY_ID.get(id);
  if (!e) return;
  if (sheet.open && !closing) {
    fillSheet(e, { animate: true });
  } else {
    lastFocus = document.activeElement;
    fillSheet(e);
    closing = false;
    sheet.classList.remove('is-closing');
    sheet.showModal();
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(() => requestAnimationFrame(() => sheet.classList.add('is-open')));
    $('[data-sheet-close]').focus({ preventScroll: true });
  }
  const hash = `#/${id}`;
  if (location.hash !== hash) {
    if (push && !pushedEntry) {
      history.pushState({ sheet: id }, '', `${location.pathname}${location.search}${hash}`);
      pushedEntry = true;
    } else {
      history.replaceState(history.state, '', `${location.pathname}${location.search}${hash}`);
    }
  }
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
    sheet.classList.remove('is-closing');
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
    const m = /^#\/([a-z0-9-]+)$/.exec(location.hash);
    if (m && BY_ID.has(m[1])) openSheet(m[1]);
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

  // 흘러가는 태그 줄
  const counts = new Map();
  for (const e of ENTRIES) for (const t of e.tags || []) counts.set(t, (counts.get(t) || 0) + 1);
  const tags = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko')).slice(0, 28).map(([t]) => t);
  const track = $('[data-marquee]');
  const row = () => tags.map((t) => el('span', { class: 'marquee-item', text: t }));
  track.append(...row(), ...row());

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
setupSheet();
// 주소로 들어온 분류 칩이 화면 밖에 있으면 보이게 옮겨요.
{
  const chips = $('[data-chips]');
  const active = $('.chip[aria-selected="true"]', chips);
  if (active && active.offsetLeft + active.offsetWidth > chips.clientWidth) chips.scrollLeft = active.offsetLeft - 24;
}
window.__archiveReady = true;
