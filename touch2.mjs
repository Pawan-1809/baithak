import { chromium } from 'playwright';
const base = 'https://baithak-five-tau.vercel.app';
const room = 'tz-' + Math.random().toString(36).slice(2, 6);
const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'] });
const ctx = await browser.newContext({ permissions: ['camera','microphone'], viewport: { width: 390, height: 560 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const phone = await ctx.newPage();
const errs = [];
phone.on('pageerror', (e) => errs.push(e.message));
await phone.goto(`${base}/room/${room}?name=Pawan`, { waitUntil: 'domcontentloaded' });
await phone.waitForTimeout(2500);
for (const n of ['Rhea','Aditi','Kabir','Meera']) {
  const c = await browser.newContext({ permissions: ['camera','microphone'], viewport: { width: 820, height: 560 } });
  const p = await c.newPage();
  await p.goto(`${base}/room/${room}?name=${n}`, { waitUntil: 'domcontentloaded' });
  await phone.waitForTimeout(1800);
}
await phone.waitForTimeout(3500);
const cdp = await ctx.newCDPSession(phone);
const info = () => phone.evaluate(() => {
  const s = document.querySelector('[class*="strip"]');
  const cells = [...document.querySelectorAll('[class*="stripCell"]')];
  return { scrollH: s?.scrollHeight, clientH: s?.clientHeight, top: s?.scrollTop, cells: cells.length,
           more: document.querySelector('[class*="moreCount"]')?.textContent ?? null };
});
const centre = (sel) => phone.evaluate((q) => {
  const el = document.querySelector(q);
  if (!el) return null;
  const b = el.getBoundingClientRect();
  return { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) };
}, sel);

console.log('COLLAPSED', JSON.stringify(await info()));
await phone.screenshot({ path: '/downloads/baithak-touch-collapsed.png' });

const moreC = await centre('[class*="moreTile"]');
if (moreC) {
  await phone.mouse.click(moreC.x, moreC.y);
  await phone.waitForTimeout(800);
  console.log('EXPANDED', JSON.stringify(await info()));
} else {
  console.log('EXPANDED', 'no more-tile at this count');
}
const stripBox = await centre('[class*="strip"]');
await cdp.send('Input.synthesizeScrollGesture', { x: stripBox.x, y: stripBox.y, xDistance: 0, yDistance: -200, gestureSourceType: 'touch', speed: 700, repeatCount: 2 });
await phone.waitForTimeout(700);
console.log('AFTER-TOUCH-SWIPE', JSON.stringify(await info()));
await phone.screenshot({ path: '/downloads/baithak-touch-scrolled.png' });

for (let i = 1; i <= 4; i++) {
  const dockC = await centre('[class*="stripCellDock"]');
  const target = dockC ?? await centre('[aria-label="Dock my video"]');
  if (!target) { console.log('CYCLE-' + i, 'no target'); break; }
  await phone.mouse.click(target.x, target.y);
  await phone.waitForTimeout(900);
  const self = await phone.evaluate(() => {
    const docked = document.querySelector('[class*="stripCellDock"]');
    const mine = docked ?? [...document.querySelectorAll('[class*="stripCell"]')].find((c) => c.textContent?.includes('(you)'));
    const v = mine?.querySelector('video');
    return { docked: !!docked, w: v?.videoWidth ?? 0, rs: v?.readyState ?? null, paused: v?.paused ?? null };
  });
  console.log('CYCLE-' + i, JSON.stringify(self));
}
await phone.screenshot({ path: '/downloads/baithak-touch-cycles.png' });
console.log('ERRORS', JSON.stringify(errs.slice(0, 4)));
await browser.close();
