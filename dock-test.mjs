import { chromium } from 'playwright';
const base = 'https://baithak-five-tau.vercel.app';
const room = 'dk2-' + Math.random().toString(36).slice(2, 6);
const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'] });
const ctx = await browser.newContext({ permissions: ['camera','microphone'], viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const phone = await ctx.newPage();
await phone.goto(`${base}/room/${room}?name=Pawan`, { waitUntil: 'domcontentloaded' });
await phone.waitForTimeout(2500);
const state = () => phone.evaluate(() => {
  const dock = document.querySelector('[class*="dock__"], [class*="dock_"]');
  const more = document.querySelector('[class*="moreCount"]');
  const cells = [...document.querySelectorAll('[class*="stripCell"]')];
  return {
    docked: !!dock,
    more: more?.textContent ?? null,
    cells: cells.length,
    selfInStrip: cells.some((c) => c.textContent?.includes('(you)')),
  };
});
console.log('AT-1', JSON.stringify(await state()));
for (const n of ['Rhea','Aditi','Kabir','Meera']) {
  const c = await browser.newContext({ permissions: ['camera','microphone'], viewport: { width: 900, height: 600 } });
  const p = await c.newPage();
  await p.goto(`${base}/room/${room}?name=${n}`, { waitUntil: 'domcontentloaded' });
  await phone.waitForTimeout(2200);
}
await phone.waitForTimeout(4000);
console.log('AT-5', JSON.stringify(await state()));
await phone.screenshot({ path: '/downloads/baithak-dock-docked.png' });
// tap to restore into the grid
await phone.locator('[class*="dock"]').first().tap();
await phone.waitForTimeout(700);
console.log('RESTORED', JSON.stringify(await state()));
await phone.screenshot({ path: '/downloads/baithak-dock-restored.png' });
// tap own tile to dock again
await phone.locator('[aria-label="Dock my video"]').first().tap();
await phone.waitForTimeout(700);
console.log('RE-DOCKED', JSON.stringify(await state()));
await browser.close();
