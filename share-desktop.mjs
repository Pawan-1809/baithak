import { chromium } from 'playwright';
const base = 'https://baithak-five-tau.vercel.app';
const room = 'sd-' + Math.random().toString(36).slice(2, 6);
const browser = await chromium.launch({ args: [
  '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream',
  '--auto-select-desktop-capture-source=Entire screen',
]});
const errs = [];
async function join(name) {
  const ctx = await browser.newContext({ permissions: ['camera','microphone'], viewport: { width: 1280, height: 800 } });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(name + ': ' + e.message));
  await p.goto(`${base}/room/${room}?name=${name}`, { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(2000);
  return p;
}
const viewer = await join('Pawan');
const sharer = await join('Rhea');
await viewer.waitForTimeout(1500);
await sharer.locator('button[aria-label="Share screen"]').click();
await viewer.waitForTimeout(5000);
const spot = await viewer.evaluate(() => {
  const s = document.querySelector('[class*="spot"]');
  const vid = s?.querySelector('video');
  return { chip: s?.querySelector('[class*="chip"]')?.textContent?.trim(), videoW: vid?.videoWidth ?? 0, videoH: vid?.videoHeight ?? 0 };
});
console.log('DESK-SPOT', JSON.stringify(spot));
await viewer.screenshot({ path: '/downloads/baithak-crowd-share-desktop.png' });
console.log('ERRORS', JSON.stringify(errs.slice(0, 3)));
await browser.close();
