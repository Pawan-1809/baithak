import { chromium } from 'playwright';
const base = 'https://baithak-five-tau.vercel.app';
const room = 'sh-' + Math.random().toString(36).slice(2, 6);
const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'] });
const ctx = await browser.newContext({ permissions: ['camera','microphone'], viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
await page.goto(`${base}/room/${room}?name=Phone`, { waitUntil: 'networkidle' });
await page.waitForTimeout(3000);

const geom = () => page.evaluate(() => {
  const aside = document.querySelector('aside');
  const bar = document.querySelector('[class*="bar"]');
  const r = aside.getBoundingClientRect();
  const b = bar.getBoundingClientRect();
  const cs = getComputedStyle(aside);
  return {
    sheetTop: Math.round(r.top), sheetBottom: Math.round(r.bottom), sheetH: Math.round(r.height),
    sheetZ: cs.zIndex, transform: cs.transform,
    barTop: Math.round(b.top), barBottom: Math.round(b.bottom),
    vh: window.innerHeight,
    scrim: !!document.querySelector('[class*="sheetScrim"]'),
  };
});

console.log('CLOSED', JSON.stringify(await geom()));
await page.screenshot({ path: '/downloads/baithak-sheet-closed.png' });

// tap chat in the bottom bar
await page.locator('[class*="controls"] button[aria-label="Chat"]').tap();
await page.waitForTimeout(600);
console.log('HALF', JSON.stringify(await geom()));
await page.screenshot({ path: '/downloads/baithak-sheet-half.png' });

// expand
await page.getByRole('button', { name: 'Expand panel' }).tap();
await page.waitForTimeout(600);
console.log('FULL', JSON.stringify(await geom()));
await page.screenshot({ path: '/downloads/baithak-sheet-full.png' });

// back down
await page.getByRole('button', { name: 'Collapse panel' }).tap();
await page.waitForTimeout(600);
console.log('BACK-HALF', JSON.stringify(await geom()));

// drag the handle down to dismiss
const h = await page.evaluate(() => {
  const g = document.querySelector('[class*="sheetGrab"]').getBoundingClientRect();
  return { x: Math.round(g.x + g.width / 2), y: Math.round(g.y + g.height / 2) };
});
await page.mouse.move(h.x, h.y);
await page.mouse.down();
for (let i = 1; i <= 8; i++) { await page.mouse.move(h.x, h.y + i * 22); await page.waitForTimeout(30); }
await page.mouse.up();
await page.waitForTimeout(600);
console.log('AFTER-DRAG', JSON.stringify(await geom()));

// reopen then tap outside
await page.locator('[class*="controls"] button[aria-label="Chat"]').tap();
await page.waitForTimeout(500);
await page.mouse.click(195, 80);
await page.waitForTimeout(600);
console.log('AFTER-OUTSIDE-TAP', JSON.stringify(await geom()));

// minutes through the overflow menu
await page.getByRole('button', { name: 'More controls' }).tap();
await page.waitForTimeout(400);
await page.screenshot({ path: '/downloads/baithak-phone-menu.png' });
await page.locator('[class*="menuItem"]', { hasText: 'Minutes' }).tap();
await page.waitForTimeout(900);
const tabState = await page.evaluate(() => {
  const on = document.querySelector('[class*="tabOn"]');
  return { activeTab: on?.textContent?.trim(), body: document.querySelector('[class*="railBody"]')?.textContent?.slice(0, 60) };
});
console.log('MINUTES', JSON.stringify(tabState), JSON.stringify(await geom()));
await page.screenshot({ path: '/downloads/baithak-sheet-minutes.png' });

// tap targets in the sheet head
const targets = await page.evaluate(() => {
  const head = document.querySelector('[class*="railHead"]');
  return [...head.querySelectorAll('button')].map((b) => {
    const r = b.getBoundingClientRect();
    return { label: b.getAttribute('aria-label') || b.textContent.trim(), w: Math.round(r.width), h: Math.round(r.height) };
  });
});
console.log('HEAD-TARGETS', JSON.stringify(targets));
console.log('ERRORS', JSON.stringify(errs));
await browser.close();
