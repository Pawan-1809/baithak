import { chromium } from 'playwright';
const base = 'https://baithak-five-tau.vercel.app';
const room = 'tc-' + Math.random().toString(36).slice(2, 6);
const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'] });
const ctx = await browser.newContext({ permissions: ['camera','microphone'], viewport: { width: 390, height: 700 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const phone = await ctx.newPage();
const errs = [];
phone.on('pageerror', (e) => errs.push(e.message));
await phone.goto(`${base}/room/${room}?name=Pawan`, { waitUntil: 'domcontentloaded' });
await phone.waitForTimeout(2500);
for (const n of ['Rhea','Aditi','Kabir','Meera','Dev','Nisha']) {
  const c = await browser.newContext({ permissions: ['camera','microphone'], viewport: { width: 820, height: 560 } });
  const p = await c.newPage();
  await p.goto(`${base}/room/${room}?name=${n}`, { waitUntil: 'domcontentloaded' });
  await phone.waitForTimeout(1800);
}
await phone.waitForTimeout(4000);

const cdp = await ctx.newCDPSession(phone);
const stripInfo = () => phone.evaluate(() => {
  const s = document.querySelector('[class*="strip"]');
  const cells = [...document.querySelectorAll('[class*="stripCell"]')];
  return {
    scrollH: s?.scrollHeight, clientH: s?.clientHeight, scrollTop: s?.scrollTop,
    cells: cells.length,
    more: document.querySelector('[class*="moreCount"]')?.textContent ?? null,
  };
});
console.log('COLLAPSED', JSON.stringify(await stripInfo()));
await phone.screenshot({ path: '/downloads/baithak-touch-collapsed.png' });

// open the +N view, then swipe with a real touch gesture
const more = phone.locator('[class*="moreTile"]').first();
if (await more.count()) { await more.tap(); await phone.waitForTimeout(800); }
console.log('EXPANDED', JSON.stringify(await stripInfo()));
const box = await phone.evaluate(() => {
  const s = document.querySelector('[class*="strip"]').getBoundingClientRect();
  return { x: Math.round(s.x + s.width / 2), y: Math.round(s.y + s.height / 2) };
});
await cdp.send('Input.synthesizeScrollGesture', {
  x: box.x, y: box.y, xDistance: 0, yDistance: -220, gestureSourceType: 'touch', speed: 700, repeatCount: 2,
});
await phone.waitForTimeout(700);
console.log('AFTER-SWIPE', JSON.stringify(await stripInfo()));
await phone.screenshot({ path: '/downloads/baithak-touch-scrolled.png' });

// dock / undock four times, checking the self video every time
for (let i = 1; i <= 4; i++) {
  const dock = phone.locator('[class*="stripCellDock"]');
  if (await dock.count()) {
    await dock.tap();
  } else {
    await phone.locator('[aria-label="Dock my video"]').first().tap();
  }
  await phone.waitForTimeout(900);
  const self = await phone.evaluate(() => {
    const cells = [...document.querySelectorAll('[class*="stripCell"]')];
    const mine = cells.find((c) => c.textContent?.includes('(you)')) ?? document.querySelector('[class*="stripCellDock"]');
    const v = mine?.querySelector('video');
    return { docked: !!document.querySelector('[class*="stripCellDock"]'), w: v?.videoWidth ?? 0, paused: v?.paused ?? null, readyState: v?.readyState ?? null };
  });
  console.log('CYCLE-' + i, JSON.stringify(self));
}
await phone.screenshot({ path: '/downloads/baithak-touch-cycles.png' });
console.log('ERRORS', JSON.stringify(errs.slice(0, 4)));
await browser.close();
