import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { readFile } from 'node:fs/promises';
import { playFight, mapPoint } from './play-fight.mjs';

const base = process.env.ABYSS_URL ?? 'http://127.0.0.1:5173';
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--disable-webgl', '--no-sandbox', '--disable-dev-shm-usage'],
});
const key = 'abyss-fishing-v2';
const saved = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
const errors = [];
async function screenshot(page, name) {
  if (process.env.ABYSS_SHIP_SCREENSHOTS)
    await page.screenshot({ path: join(process.env.ABYSS_SHIP_SCREENSHOTS, name + '.png') });
}
async function open(context) {
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.route('https://fonts.googleapis.com/**', r=>r.abort());
  await page.goto(base);
  await page.locator('#game canvas').waitFor();
  await page.locator('.ship-board').waitFor();
  return page;
}
function tank(page, index) {
  return page.locator(`.ship-tank[data-tank="${index}"]`);
}
async function bothCabinsReady(...pages) {
  await Promise.all(pages.map(async page => {
    await page.locator('.ship-cabin').waitFor();
    await page.locator('.ship-fade').waitFor({ state: 'hidden' });
  }));
}
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await open(context);
  const start = await saved(page);
  await page.locator('#aim-shoal').click();
  await page.locator('#cast-aim').click();
  await page.keyboard.press('e');
  assert.equal(await page.locator('.ship-cabin').isHidden(), true);
  await playFight(page);
  await page.locator('.ship-board').waitFor();
  const afterCatch = await saved(page);
  assert.ok(afterCatch.gold > start.gold && afterCatch.counts.some(Boolean));
  const boat = await mapPoint(page, 356, 141);
  await page.mouse.move(boat.x, boat.y);
  await page.waitForFunction(() => document.querySelector('#game canvas').classList.contains('boat-hover'));
  await screenshot(page, 'abyss-ship-ocean');
  await page.keyboard.press('e');
  await page.locator('.ship-cabin').waitFor();
  await tank(page, 0).click();
  assert.equal(await page.locator('.ship-place').count(), 1);
  await page.locator('.ship-place').click();
  await tank(page, 0).locator('.ship-swimmer canvas').waitFor();
  const assigned = await saved(page);
  assert.ok(assigned.ship.tanks[0]);
  await tank(page, 1).click();
  assert.equal(await page.locator('.ship-place').count(), 0);
  await page.locator('.ship-picker-close').click();
  await screenshot(page, 'abyss-ship-cabin');
  await page.keyboard.press('e');
  await page.locator('.ship-cabin').waitFor({ state: 'hidden' });
  await page.locator('#cast-aim').click();
  await playFight(page);
  await page.locator('.ship-board').waitFor();
  await page.mouse.click(boat.x, boat.y);
  await page.locator('.ship-cabin').waitFor();
  assert.equal(await page.locator('#minigame').isHidden(), true);
  await page.waitForFunction(() => !document.querySelector('.ship-claim').disabled, null, { timeout: 18000 });
  await page.locator('.ship-fade').waitFor({ state: 'hidden' });
  const beforeClaim = await saved(page);
  await page.locator('.ship-claim').evaluate(el => {
    el.click();
    el.click();
  });
  await page.waitForFunction(n => JSON.parse(localStorage.getItem('abyss-fishing-v2')).gold > n, beforeClaim.gold);
  const paid = await saved(page);
  assert.ok(paid.ship.balance < 1000000);
  await page.waitForFunction(n=>Number(document.getElementById('gold').textContent.replaceAll(',', ''))===n,paid.gold);
  assert.equal(Number((await page.locator('#gold').textContent()).replaceAll(',', '')), paid.gold);
  console.log('PASS 실제 낚시 성공, 배 호버, 키보드 진입, 배치 제한, 바깥 낚시, 배 클릭, 골드 수령');

  // An established save keeps this test focused on the existing 780 G upgrade/expansion route.
  paid.gold = 1500;
  await page.evaluate(({ key, paid }) => localStorage.setItem(key, JSON.stringify(paid)), { key, paid });
  await page.reload();
  await page.locator('.ship-board').waitFor();
  await page.locator('#pole').click();
  await page.locator('#boat-up').click();
  await page.locator('#close-modal').click();
  assert.equal((await saved(page)).boat, 1);
  assert.match(await page.locator('#boat-effect').textContent(), /쿨다운 15초/);
  await page.locator('.ship-board').click();
  await tank(page, 3).click();
  await tank(page, 3).getByText('물고기 배치').waitFor();
  assert.equal((await saved(page)).ship.tanks.length, 4);
  await page.locator('.ship-exit').click();
  await page.reload();
  await page.locator('.ship-board').click();
  await tank(page, 0).locator('.ship-swimmer canvas').waitFor();
  assert.ok((await saved(page)).gold === 720 && (await saved(page)).ship.tanks.length === 4);
  await tank(page, 0).click();
  await page.locator('.ship-remove').click();
  await tank(page, 0).getByText('물고기 배치').waitFor();
  await tank(page, 0).click();
  assert.ok(await page.locator('.ship-place').count() > 0);
  console.log('PASS 기존 어선/그물 강화, 수족관 해금, 새로고침 유지, 물고기 회수');

  await page.locator('.ship-exit').click();
  await page.locator('.ship-board').waitFor();
  await page.locator('#settings').click();
  await page.locator('#help').click();
  await page.keyboard.press('e');
  assert.equal(await page.locator('.ship-cabin').isHidden(), true);
  const download = page.waitForEvent('download');
  await page.locator('#export').click();
  const exported = JSON.parse(await readFile(await (await download).path(), 'utf8'));
  assert.equal(exported.ship.tanks.length, 4);
  assert.ok(exported.ship.settledAt > 0);
  exported.ship.balance = 3750000;
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#save-file').setInputFiles({
    name: 'abyss-save-test.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(exported)),
  });
  await page.locator('#modal').waitFor({ state: 'hidden' });
  assert.equal((await saved(page)).ship.balance, 3750000);
  const otherTab = await open(context);
  await page.locator('.ship-board').click();
  await otherTab.locator('.ship-board').click();
  await bothCabinsReady(page, otherTab);
  await Promise.all([page.locator('.ship-claim').click(), otherTab.locator('.ship-claim').click()]);
  await page.waitForFunction(n => JSON.parse(localStorage.getItem('abyss-fishing-v2')).gold === n + 3, exported.gold);
  const collected = await saved(page);
  assert.equal(collected.ship.balance, 750000);
  console.log('PASS 팝업 진입 차단, JSON 내보내기·가져오기, 두 탭 동시 수령 중복 방지');

  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const phone = await open(mobile);
  const mobileBoat = await mapPoint(phone, 356, 141);
  await phone.touchscreen.tap(mobileBoat.x, mobileBoat.y);
  await phone.locator('.ship-cabin').waitFor();
  await tank(phone, 0).tap();
  assert.match(await phone.locator('.ship-fish-list').textContent(), /배치할 수 있는 물고기가 없습니다/);
  assert.equal(await phone.locator('.ship-cabin').evaluate(el => el.scrollWidth <= el.clientWidth), true);
  assert.ok((await phone.locator('.ship-picker-close').boundingBox()).y >= 0);
  await screenshot(phone, 'abyss-ship-mobile');
  assert.deepEqual(errors, []);
  console.log('PASS 모바일 실제 배 터치, 수족관 목록, 가로 넘침 없음');
} finally {
  await browser.close();
}
