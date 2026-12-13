import { chromium } from 'playwright';
const base = 'https://baithak-five-tau.vercel.app';
const room = 'tw-' + Math.random().toString(36).slice(2, 6);
const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'] });
const ctx = await browser.newContext({ permissions: ['camera','microphone'], viewport: { width: 390, height: 720 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const phone = await ctx.newPage();
const errs = []; phone.on('pageerror', (e) => errs.push(e.message));
await phone.goto(`${base}/room/${room}?name=Pawan`, { waitUntil: 'domcontentloaded' });
await phone.waitForTimeout(1800);
for (const n of ['Rhea','Aditi','Kabir','Meera','Dev','Nisha']) {
  const c = await browser.newContext({ permissions: ['camera','microphone'], viewport: { width: 800, height: 540 } });
  const p = await c.newPage();
  await p.goto(`${base}/room/${room}?name=${n}`, { waitUntil: 'domcontentloaded' });
  await phone.waitForTimeout(1200);
}
await phone.waitForTimeout(3000);
const cdp = await ctx.newCDPSession(phone);
const info = () => phone.evaluate(() => {
  const s = document.querySelector('[class*="strip"]');
  const cs = s && getComputedStyle(s);
  return { scrollH: s?.scrollHeight, clientH: s?.clientHeight, top: s?.scrollTop,
           overflowY: cs?.overflowY, touchAction: cs?.touchAction,
           cells: document.querySelectorAll('[class*="stripCell"]').length,
           more: document.querySelector('[class*="moreCount"]')?.textContent ?? null };
});
console.log('COLLAPSED', JSON.stringify(await info()));
await phone.screenshot({ path: '/downloads/baithak-touch-collapsed.png' });
await phone.evaluate(() => document.querySelector('[class*="moreTile"]')?.click());
await phone.waitForTimeout(800);
console.log('EXPANDED', JSON.stringify(await info()));
const c = await phone.evaluate(() => { const b = document.querySelector('[class*="strip"]').getBoundingClientRect(); return { x: Math.round(b.x + b.width/2), y: Math.round(b.y + b.height/2) }; });
console.log('STRIP-CENTRE', JSON.stringify(c));
await cdp.send('Input.synthesizeScrollGesture', { x: c.x, y: c.y, xDistance: 0, yDistance: -180, gestureSourceType: 'touch', speed: 600, repeatCount: 3 });
await phone.waitForTimeout(600);
console.log('AFTER-TOUCH-SWIPE', JSON.stringify(await info()));
await phone.screenshot({ path: '/downloads/baithak-touch-scrolled.png' });
for (let i = 1; i <= 4; i++) {
  await phone.evaluate(() => {
    const el = document.querySelector('[class*="stripCellDock"]') || document.querySelector('[aria-label="Dock my video"]');
    el?.click();
  });
  await phone.waitForTimeout(700);
  const self = await phone.evaluate(() => {
    const docked = document.querySelector('[class*="stripCellDock"]');
    const mine = docked ?? [...document.querySelectorAll('[class*="stripCell"]')].find((x) => x.textContent?.includes('(you)'));
    const v = mine?.querySelector('video');
    return { docked: !!docked, w: v?.videoWidth ?? 0, rs: v?.readyState ?? null, paused: v?.paused ?? null };
  });
  console.log('CYCLE-' + i, JSON.stringify(self));
}
await phone.screenshot({ path: '/downloads/baithak-touch-cycles.png' });
console.log('ERRORS', JSON.stringify(errs.slice(0, 3)));
await browser.close();
