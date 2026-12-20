import { test, expect } from '@playwright/test';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';

const data = JSON.parse(readFileSync(new URL('../dist/data.json', import.meta.url), 'utf8'));
const TOTAL = data.entries.length;
const SHOTS = 'test-results/screens';
mkdirSync(SHOTS, { recursive: true });
// 분류별로 볼 때 분류마다 보이는 최대 수, 한 줄로 볼 때 한 번에 그리는 수 (site/app.js 와 같아야 해요)
const GROUP_CAP = { cards: 8, list: 12 };
const PAGE = { cards: 48, list: 100 };
const groupedCount = (cap, d = data) => d.categories.reduce((n, c) => n + Math.min(c.count, cap), 0);

// 사이트 검색이 보는 칸과 같은 칸으로 기대 값을 셉니다.
const catName = (id) => data.categories.find((c) => c.id === id)?.name ?? '';
const searchText = (e) => [e.title, e.summary, e.difference, e.why, e.detail, e.note, e.domain, e.repo, e.source, catName(e.category), data.types[e.type], ...e.tags].join(' ').toLowerCase();

// 화면에서 난 오류를 모아요. 바깥 이미지·글꼴을 못 불러온 것은 빼요.
function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push(`console: ${m.text()}`);
  });
  return errors;
}

async function settle(page, ms = 1400) {
  await page.waitForFunction(() => window.__archiveReady === true);
  await page.waitForTimeout(ms);
}

async function noOverflow(page) {
  const vw = page.viewportSize().width;
  const widths = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    inner: window.innerWidth,
    wide: [...document.querySelectorAll('body *')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.right > document.documentElement.clientWidth + 1 && !el.closest('.chips, .sheet, .tray-list'); })
      .slice(0, 5)
      .map((el) => `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}`),
  }));
  expect(widths.inner, '화면 너비가 기기보다 넓어졌어요').toBeLessThanOrEqual(vw);
  expect(widths.doc).toBeLessThanOrEqual(vw + 1);
  expect(widths.wide, '화면 밖으로 넘치는 요소').toEqual([]);
}

test('첫 화면: 하고 싶은 일 타일, 카드, 분류가 나오고 오류가 없다', async ({ page }, info) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await settle(page);
  await expect(page.locator('.card')).toHaveCount(groupedCount(GROUP_CAP.cards));
  await expect(page.locator('.group')).toHaveCount(data.categories.filter((c) => c.count > 0).length);
  await expect(page.locator('.ptile')).toHaveCount(data.categories.filter((c) => c.count > 0).length);
  await expect(page.locator('[data-result-count]')).toContainText(`${TOTAL}개`);
  // 흘러가던 태그 줄은 뺐어요.
  await expect(page.locator('.marquee')).toHaveCount(0);
  // 모든 카드에 쉬운 한 줄 설명과 "다른 점"이 있어요.
  const missing = await page.locator('.card').evaluateAll((cards) => cards.filter((c) => !c.querySelector('.card-summary')?.textContent || !c.querySelector('.card-diff')?.textContent).length);
  expect(missing).toBe(0);
  await noOverflow(page);
  await page.screenshot({ path: `${SHOTS}/${info.project.name}-1-hero.png` });
  await page.locator('#results').scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${SHOTS}/${info.project.name}-2-cards.png` });
  await page.screenshot({ path: `${SHOTS}/${info.project.name}-0-full.png`, fullPage: true });
  expect(errors).toEqual([]);
});

test('타일을 누르면 그 분류만 보여 준다', async ({ page }) => {
  await page.goto('/');
  await settle(page, 300);
  const c = data.categories.find((x) => x.count > 0);
  await page.locator(`.ptile[data-cat="${c.id}"]`).click();
  await expect(page).toHaveURL(new RegExp(`cat=${c.id}`));
  await expect(page.locator('.card')).toHaveCount(Math.min(c.count, PAGE.cards));
});

test('검색: 모든 칸에서 찾고, 지우면 돌아온다', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await settle(page, 300);
  const input = page.locator('[data-search]');
  for (const word of ['three.js', '움직']) {
    await input.fill(word);
    await expect(page).toHaveURL(/q=/);
    const expected = data.entries.filter((e) => searchText(e).includes(word)).length;
    expect(expected).toBeGreaterThan(0);
    await expect(page.locator('.card')).toHaveCount(Math.min(expected, groupedCount(GROUP_CAP.cards, { categories: data.categories.map((c) => ({ count: data.entries.filter((e) => e.category === c.id && searchText(e).includes(word)).length })) })));
  }
  await expect(page.locator('.card mark').first()).toBeVisible();
  await input.fill('없는검색어zzz');
  await expect(page.locator('.empty')).toBeVisible();
  await page.locator('.empty .btn').click();
  await expect(page.locator('.card')).toHaveCount(groupedCount(GROUP_CAP.cards));
  expect(errors).toEqual([]);
});

test('분류와 종류로 거른다', async ({ page }) => {
  await page.goto('/');
  await settle(page, 300);
  const cat = [...data.categories].sort((a, b) => b.count - a.count)[0];
  await page.locator(`.chip[data-cat="${cat.id}"]`).click();
  await expect(page.locator('.card')).toHaveCount(Math.min(cat.count, PAGE.cards));
  await expect(page).toHaveURL(new RegExp(`cat=${cat.id}`));
  // 선택 표시가 고른 칩 자리에 정확히 와 있어야 해요.
  await page.waitForTimeout(700);
  const gap = await page.evaluate(() => {
    const a = document.querySelector('.chip[aria-selected="true"]').getBoundingClientRect();
    const b = document.querySelector('[data-chip-indicator]').getBoundingClientRect();
    return Math.max(Math.abs(a.left - b.left), Math.abs(a.width - b.width));
  });
  expect(gap).toBeLessThan(2);
  await page.locator('.seg-btn[data-type="repo"]').click();
  await expect(page.locator('.card')).toHaveCount(data.entries.filter((e) => e.category === cat.id && e.type === 'repo').length);
  await page.locator('[data-reset]').click();
  await expect(page.locator('.card')).toHaveCount(groupedCount(GROUP_CAP.cards));
});

test('목록으로 보기: 한 줄씩 보이고, 다시 열어도 유지된다', async ({ page }, info) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await settle(page, 300);
  await page.locator('[data-view="list"]').click();
  await expect(page).toHaveURL(/view=list/);
  await expect(page.locator('.row')).toHaveCount(groupedCount(GROUP_CAP.list));
  await expect(page.locator('.card')).toHaveCount(0);
  await expect(page.locator('.row .row-diff').first()).not.toBeEmpty();
  await noOverflow(page);
  await page.locator('#results').scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${SHOTS}/${info.project.name}-5-list.png` });
  await page.goto('/');
  await settle(page, 300);
  await expect(page.locator('.row').first()).toBeVisible();
  await page.locator('[data-view="cards"]').click();
  await expect(page.locator('.row')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('더 거르기: 태그를 여러 개 고르고 끈다', async ({ page }) => {
  await page.goto('/');
  await settle(page, 300);
  await page.locator('[data-filter-toggle]').click();
  await expect(page.locator('[data-filters]')).toBeVisible();
  const counts = {};
  for (const e of data.entries) for (const t of e.tags) counts[t] = (counts[t] || 0) + 1;
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
  await page.locator(`[data-filters] .fchip[data-tag="${top}"]`).click();
  const withTop = data.entries.filter((e) => e.tags.includes(top));
  await expect(page.locator('.card')).toHaveCount(groupedCount(GROUP_CAP.cards, { categories: data.categories.map((c) => ({ count: withTop.filter((e) => e.category === c.id).length })) }));
  await expect(page.locator('[data-active-filters] .tag-pill')).toHaveText(`#${top}`);
  await expect(page.locator('[data-filter-count]')).toHaveText('1');
  // 두 번째 태그: 둘 다 붙은 것만
  const second = Object.keys(counts).find((t) => t !== top && withTop.some((e) => e.tags.includes(t)));
  if (second) {
    await page.locator(`[data-filters] .fchip[data-tag="${second}"]`).click();
    await expect(page.locator('.card')).toHaveCount(withTop.filter((e) => e.tags.includes(second)).length);
    await expect(page.locator('[data-filter-count]')).toHaveText('2');
  }
  await page.locator('[data-active-filters] .tag-pill').first().click();
  await page.locator('[data-reset]').click();
  await expect(page.locator('.card')).toHaveCount(groupedCount(GROUP_CAP.cards));
});

test('자세히 보기: 열고, 같은 분류와 복사본을 보여 주고, 닫는다', async ({ page }, info) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await settle(page, 600);
  const target = data.entries.find((e) => e.note) ?? data.entries[0];
  await page.locator(`.card[data-id="${target.id}"] .card-link`).click();
  const sheet = page.locator('[data-sheet]');
  await expect(sheet).toHaveAttribute('open', '');
  await expect(page.locator('#sheet-title')).toHaveText(target.title);
  await expect(page.locator('.d-lead')).toHaveText(target.summary);
  await expect(page).toHaveURL(new RegExp(`#/${target.id}$`));
  if (target.note) await expect(page.locator('.d-note')).toHaveText(target.note);
  const sameCat = data.entries.filter((e) => e.category === target.category).length - 1;
  await expect(page.locator('.sib')).toHaveCount(Math.min(sameCat, 6));
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${SHOTS}/${info.project.name}-3-sheet.png` });
  await page.keyboard.press('Escape');
  await expect(sheet).not.toHaveAttribute('open', '');
  await expect(page).not.toHaveURL(/#\//);

  const kept = data.entries.find((e) => e.keep);
  if (kept) {
    await page.goto(`/#/${kept.id}`);
    await settle(page, 400);
    await expect(page.locator('.d-fork')).toBeVisible();
    await expect(page.locator('.d-fork a')).toHaveAttribute('href', kept.meta?.fork?.state === 'have' ? kept.meta.fork.url : `https://github.com/${kept.repo}/fork`);
  }
  expect(errors).toEqual([]);
});

test('주소로 바로 자세히 보기를 연다', async ({ page }) => {
  const e = data.entries[3];
  await page.goto(`/#/${e.id}`);
  await settle(page, 300);
  await expect(page.locator('[data-sheet]')).toHaveAttribute('open', '');
  await expect(page.locator('#sheet-title')).toHaveText(e.title);
  await page.locator('[data-sheet-close]').click();
  await expect(page.locator('[data-sheet]')).not.toHaveAttribute('open', '');
});

test('나란히 보기: 담아서 표로 비교하고, 분류 한눈에 보기도 연다', async ({ page }, info) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await settle(page, 400);
  const ids = data.entries.slice(0, 3).map((e) => e.id);
  for (const id of ids) {
    await page.locator(`.card[data-id="${id}"]`).hover();
    await page.locator(`.card[data-id="${id}"] .pick`).click();
  }
  await expect(page.locator('[data-tray]')).toBeVisible();
  await expect(page.locator('.tray-item')).toHaveCount(3);
  await noOverflow(page);
  await page.locator('[data-tray-open]').click();
  await expect(page.locator('[data-sheet]')).toHaveAttribute('open', '');
  await expect(page).toHaveURL(new RegExp(`#/vs/${ids.join('\\+')}$`));
  await expect(page.locator('.cmp thead th')).toHaveCount(4);
  await expect(page.locator('.cmp tbody tr').first().locator('td').first()).toHaveText(data.entries[0].summary);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${SHOTS}/${info.project.name}-6-compare.png` });
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-sheet]')).not.toHaveAttribute('open', '');
  await page.locator('[data-tray-clear]').click();
  await expect(page.locator('[data-tray]')).toBeHidden();

  const cat = [...data.categories].sort((a, b) => b.count - a.count)[0];
  await page.locator('.group').filter({ has: page.locator(`#g-${cat.id}`) }).locator('.group-btn').click();
  await expect(page).toHaveURL(new RegExp(`#/same/${cat.id}$`));
  await expect(page.locator('.lineup-item, .cmp thead th')).toHaveCount(cat.count > 4 ? cat.count : cat.count + 1);
  expect(errors).toEqual([]);
});

test('태그를 누르면 그 태그로 거른다', async ({ page }) => {
  await page.goto('/');
  await settle(page, 300);
  const e = data.entries.find((x) => x.tags.length);
  const tag = e.tags[0];
  await page.locator(`.card[data-id="${e.id}"] .card-link`).click();
  await page.locator('.d-tag', { hasText: tag }).first().click();
  await expect(page.locator('[data-sheet]')).not.toHaveAttribute('open', '');
  await expect(page.locator('[data-active-filters] .tag-pill')).toHaveText(`#${tag}`);
  await expect(page.locator('.card')).toHaveCount(data.entries.filter((x) => x.tags.includes(tag)).length);
});

test('밝은 화면으로 바꾸고, 다시 열어도 유지된다', async ({ page }, info) => {
  await page.goto('/');
  await settle(page, 300);
  const before = await page.evaluate(() => document.documentElement.dataset.theme);
  await page.locator('[data-theme-toggle]').click();
  await page.waitForTimeout(900);
  const after = await page.evaluate(() => document.documentElement.dataset.theme);
  expect(after).not.toBe(before);
  await page.screenshot({ path: `${SHOTS}/${info.project.name}-4-theme.png` });
  await page.reload();
  await settle(page, 300);
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe(after);
});

test('키보드: / 로 검색 칸에 간다', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', '휴대폰은 키보드 단축키가 없어요');
  await page.goto('/');
  await settle(page, 300);
  await page.keyboard.press('/');
  await expect(page.locator('[data-search]')).toBeFocused();
});

// 자료가 1200개일 때도 버티는지: npm run build -- --sample 1200 이 만든 dist/big/ 로 확인해요.
const BIG = new URL('../dist/big/data.json', import.meta.url);
test('자료가 1200개여도 한 번에 다 그리지 않고, 나눠서 이어 보여 준다', async ({ page }, info) => {
  test.skip(!existsSync(BIG), 'dist/big 이 없어요 (npm run build -- --sample 1200)');
  const big = JSON.parse(readFileSync(BIG, 'utf8'));
  const errors = watchErrors(page);
  const t0 = Date.now();
  await page.goto('/big/');
  await page.waitForFunction(() => window.__archiveReady === true);
  expect(Date.now() - t0, '1200개를 여는 데 너무 오래 걸려요').toBeLessThan(6000);
  await page.waitForTimeout(500);
  await expect(page.locator('.card')).toHaveCount(groupedCount(GROUP_CAP.cards, big));
  await expect(page.locator('.group-more')).toHaveCount(big.categories.filter((c) => c.count > GROUP_CAP.cards).length);
  await page.locator('.group-more').first().click();
  await expect(page).toHaveURL(/cat=/);
  const catId = new URL(page.url()).searchParams.get('cat');
  const cat = big.categories.find((c) => c.id === catId);
  await expect(page.locator('.card')).toHaveCount(Math.min(PAGE.cards, cat.count));
  if (cat.count > PAGE.cards) {
    await expect(page.locator('[data-more] button')).toContainText('남음');
    // 끝까지 내리면 다음 묶음이 저절로 붙어요.
    await page.locator('[data-more]').scrollIntoViewIfNeeded();
    await expect.poll(async () => page.locator('.card').count()).toBeGreaterThan(PAGE.cards);
  }
  await page.locator('[data-view="list"]').click();
  // 목록 한 줄은 짧아서, 첫 묶음(100개)을 그린 뒤 끝이 화면 가까이 오면 다음 묶음이 바로 붙을 수 있어요.
  await expect.poll(async () => page.locator('.row').count()).toBeGreaterThanOrEqual(Math.min(PAGE.list, cat.count));
  expect(await page.locator('.row').count()).toBeLessThanOrEqual(cat.count);
  await noOverflow(page);
  await page.screenshot({ path: `${SHOTS}/${info.project.name}-7-big.png` });
  expect(errors).toEqual([]);
});
