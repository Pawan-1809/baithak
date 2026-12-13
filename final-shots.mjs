import { chromium } from 'playwright';
const base = 'https://baithak-five-tau.vercel.app';
const room = 'fin-' + Math.random().toString(36).slice(2, 6);
const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'] });
const errs = [];
// desktop, two peers
const ctxA = await browser.newContext({ permissions: ['camera','microphone'], viewport: { width: 1440, height: 900 } });
const a = await ctxA.newPage(); a.on('pageerror', e => errs.push('A ' + e.message));
await a.goto(`${base}/room/${room}?name=Pawan`, { waitUntil: 'networkidle' }); await a.waitForTimeout(3000);
const ctxB = await browser.newContext({ permissions: ['camera','microphone'], viewport: { width: 1440, height: 900 } });
const b = await ctxB.newPage(); b.on('pageerror', e => errs.push('B ' + e.message));
await b.goto(`${base}/room/${room}?name=Rhea`, { waitUntil: 'networkidle' }); await b.waitForTimeout(6000);
const state = async (p) => p.evaluate(() => ({
  tiles: [...document.querySelectorAll('video')].length,
  widths: [...document.querySelectorAll('video')].map(v => v.videoWidth),
}));
console.log('A', JSON.stringify(await state(a)), 'B', JSON.stringify(await state(b)));
await a.screenshot({ path: '/downloads/baithak-final-desktop-dark.png' });
// chat + minutes open
await a.evaluate(() => { const btns=[...document.querySelectorAll('button')]; btns.find(x=>x.getAttribute('aria-label')?.toLowerCase().includes('chat'))?.click(); });
await a.waitForTimeout(1200);
await a.screenshot({ path: '/downloads/baithak-final-desktop-panel.png' });
await a.evaluate(() => { const btns=[...document.querySelectorAll('button')]; btns.find(x=>x.getAttribute('aria-label')?.toLowerCase().includes('theme'))?.click(); });
await a.waitForTimeout(900);
await a.screenshot({ path: '/downloads/baithak-final-desktop-light.png' });
// phone 390
const ctxC = await browser.newContext({ permissions: ['camera','microphone'], viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const c = await ctxC.newPage(); c.on('pageerror', e => errs.push('C ' + e.message));
await c.goto(`${base}/room/${room}?name=Aditi`, { waitUntil: 'networkidle' }); await c.waitForTimeout(5000);
const audit = await c.evaluate(() => {
  const bar = document.querySelector('[class*="bar"]');
  return [...bar.querySelectorAll('button')].map(b => { const r=b.getBoundingClientRect(); const cs=getComputedStyle(b);
    return { label: b.getAttribute('aria-label'), visible: cs.display!=='none' && r.width>0, w: Math.round(r.width) }; });
});
console.log('PHONE', JSON.stringify(audit));
await c.screenshot({ path: '/downloads/baithak-final-phone.png' });
console.log('ERRORS', JSON.stringify(errs));
await browser.close();
