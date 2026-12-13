import { chromium } from 'playwright';
const base = 'https://baithak-five-tau.vercel.app';
const room = 'tq-' + Math.random().toString(36).slice(2, 6);
const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'] });
const mctx = await browser.newContext({ permissions: ['camera','microphone'], viewport: { width: 390, height: 720 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const phone = await mctx.newPage();
const errs = []; phone.on('pageerror', (e) => errs.push(e.message));
await phone.goto(`${base}/room/${room}?name=Pawan`, { waitUntil: 'domcontentloaded' });
await phone.waitForTimeout(1500);
const dctx = await browser.newContext({ permissions: ['camera','microphone'], viewport: { width: 760, height: 500 } });
for (const n of ['Rhea','Aditi','Kabir','Meera']) {
  const p = await dctx.newPage();
  await p.goto(`${base}/room/${room}?name=${n}`, { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(600);
}
await phone.waitForTimeout(3000);
const cdp = await mctx.newCDPSession(phone);
// force the overflow condition on the same container the phone uses
await phone.evaluate(() => { document.querySelector('[class*="strip"]').style.maxHeight = '120px'; });
await phone.waitForTimeout(400);
const info = () => phone.evaluate(() => {
  const s = document.querySelector('[class*="strip"]');
  return { scrollH: s.scrollHeight, clientH: s.clientHeight, top: s.scrollTop, cells: document.querySelectorAll('[class*="stripCell"]').length };
});
console.log('FORCED-SHORT', JSON.stringify(await info()));
const c = await phone.evaluate(() => { const b = document.querySelector('[class*="strip"]').getBoundingClientRect(); return { x: Math.round(b.x + b.width/2), y: Math.round(b.y + b.height/2) }; });
await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: c.x, y: c.y }] });
for (let i = 1; i <= 8; i++) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: c.x, y: c.y - i * 8 }] });
  await phone.waitForTimeout(30);
}
await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
await phone.waitForTimeout(500);
console.log('AFTER-TOUCH-DRAG', JSON.stringify(await info()));
await phone.mouse.move(c.x, c.y);
await phone.mouse.wheel(0, 120);
await phone.waitForTimeout(400);
console.log('AFTER-WHEEL', JSON.stringify(await info()));
await phone.screenshot({ path: '/downloads/baithak-touch-scrolled.png' });
await phone.evaluate(() => { document.querySelector('[class*="strip"]').style.maxHeight = ''; });
await phone.waitForTimeout(300);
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
console.log('ERRORS', JSON.stringify(errs.slice(0,3)));
await browser.close();
