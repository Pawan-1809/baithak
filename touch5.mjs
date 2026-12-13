import { chromium } from 'playwright';
const base = 'https://baithak-five-tau.vercel.app';
const room = 'tx-' + Math.random().toString(36).slice(2, 6);
const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'] });
const mctx = await browser.newContext({ permissions: ['camera','microphone'], viewport: { width: 390, height: 720 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const phone = await mctx.newPage();
const errs = []; phone.on('pageerror', (e) => errs.push(e.message));
await phone.goto(`${base}/room/${room}?name=Pawan`, { waitUntil: 'domcontentloaded' });
await phone.waitForTimeout(1500);
const dctx = await browser.newContext({ permissions: ['camera','microphone'], viewport: { width: 760, height: 500 } });
for (const n of ['Rhea','Aditi','Kabir','Meera','Dev','Nisha']) {
  const p = await dctx.newPage();
  await p.goto(`${base}/room/${room}?name=${n}`, { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(700);
}
await phone.waitForTimeout(3500);
const info = () => phone.evaluate(() => {
  const s = document.querySelector('[class*="strip"]');
  return { scrollH: s?.scrollHeight, clientH: s?.clientHeight, top: s?.scrollTop,
           cells: document.querySelectorAll('[class*="stripCell"]').length,
           more: document.querySelector('[class*="moreCount"]')?.textContent ?? null };
});
console.log('COLLAPSED', JSON.stringify(await info()));
await phone.screenshot({ path: '/downloads/baithak-touch-collapsed.png' });
await phone.evaluate(() => document.querySelector('[class*="moreTile"]')?.click());
await phone.waitForTimeout(700);
console.log('EXPANDED', JSON.stringify(await info()));
const c = await phone.evaluate(() => { const b = document.querySelector('[class*="strip"]').getBoundingClientRect(); return { x: Math.round(b.x + b.width/2), y: Math.round(b.y + b.height/2) }; });
const cdp = await mctx.newCDPSession(phone);
await cdp.send('Input.synthesizeScrollGesture', { x: c.x, y: c.y, xDistance: 0, yDistance: -160, gestureSourceType: 'touch', speed: 600, repeatCount: 3 });
await phone.waitForTimeout(600);
console.log('AFTER-SWIPE', JSON.stringify(await info()));
await phone.screenshot({ path: '/downloads/baithak-touch-scrolled.png' });
console.log('ERRORS', JSON.stringify(errs.slice(0,3)));
await browser.close();
