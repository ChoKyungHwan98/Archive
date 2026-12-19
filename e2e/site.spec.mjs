import { test, expect } from '@playwright/test';
import { readFileSync, mkdirSync } from 'node:fs';

const data = JSON.parse(readFileSync(new URL('../dist/data.json', import.meta.url), 'utf8'));
const TOTAL = data.entries.length;
const SHOTS = 'test-results/screens';
mkdirSync(SHOTS, { recursive: true });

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

test('첫 화면: 카드와 분류가 모두 나오고 오류가 없다', async ({ page }, info) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await settle(page);
  await expect(page.locator('.card')).toHaveCount(TOTAL);
  await expect(page.locator('.group')).toHaveCount(data.categories.filter((c) => c.count > 0).length);
  await expect(page.locator('[data-result-count]')).toContainText(`${TOTAL}개`);
  // 가로로 넘치는 부분이 없어야 해요.
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  await page.screenshot({ path: `${SHOTS}/${info.project.name}-1-hero.png` });
  await page.locator('#results').scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${SHOTS}/${info.project.name}-2-cards.png` });
  await page.screenshot({ path: `${SHOTS}/${info.project.name}-0-full.png`, fullPage: true });
  expect(errors).toEqual([]);
});

test('검색: 글자를 넣으면 거르고, 지우면 돌아온다', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await settle(page, 300);
  const input = page.locator('[data-search]');
  await input.fill('three.js');
  await expect(page.locator('.card').first()).toBeVisible();
  const n = await page.locator('.card').count();
  expect(n).toBeGreaterThan(0);
  expect(n).toBeLessThan(TOTAL);
  await expect(page).toHaveURL(/q=three\.js/);
  await input.fill('없는검색어zzz');
  await expect(page.locator('.empty')).toBeVisible();
  await page.locator('.empty .btn').click();
  await expect(page.locator('.card')).toHaveCount(TOTAL);
  expect(errors).toEqual([]);
});

test('분류와 종류로 거른다', async ({ page }) => {
  await page.goto('/');
  await settle(page, 300);
  const motion = data.categories.find((c) => c.id === 'motion');
  await page.locator('.chip[data-cat="motion"]').click();
  await expect(page.locator('.card')).toHaveCount(motion.count);
  await expect(page).toHaveURL(/cat=motion/);
  await page.locator('.seg-btn[data-type="post"]').click();
  await expect(page.locator('.card')).toHaveCount(data.entries.filter((e) => e.category === 'motion' && e.type === 'post').length);
  await page.locator('[data-reset]').click();
  await expect(page.locator('.card')).toHaveCount(TOTAL);
});

test('자세히 보기: 열고, 넘기고, 닫는다', async ({ page }, info) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await settle(page, 600);
  const target = data.entries.find((e) => e.note) ?? data.entries[0];
  await page.locator(`.card[data-id="${target.id}"] .card-link`).click();
  const sheet = page.locator('[data-sheet]');
  await expect(sheet).toHaveAttribute('open', '');
  await expect(page.locator('#sheet-title')).toHaveText(target.title);
  await expect(page).toHaveURL(new RegExp(`#/${target.id}$`));
  if (target.note) await expect(page.locator('.d-note')).toHaveText(target.note);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${SHOTS}/${info.project.name}-3-sheet.png` });
  await page.keyboard.press('Escape');
  await expect(sheet).not.toHaveAttribute('open', '');
  await expect(page).not.toHaveURL(/#\//);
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

test('태그를 누르면 그 태그로 거른다', async ({ page }) => {
  await page.goto('/');
  await settle(page, 300);
  const e = data.entries.find((x) => x.tags.includes('애니메이션'));
  await page.locator(`.card[data-id="${e.id}"] .card-link`).click();
  await page.locator('.d-tag', { hasText: '애니메이션' }).click();
  await expect(page.locator('[data-sheet]')).not.toHaveAttribute('open', '');
  await expect(page.locator('[data-active-tag]')).toBeVisible();
  await expect(page.locator('.card')).toHaveCount(data.entries.filter((x) => x.tags.includes('애니메이션')).length);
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
