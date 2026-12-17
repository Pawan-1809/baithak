import { chromium } from 'playwright';
import fs from 'node:fs';
const base = 'https://baithak-five-tau.vercel.app';
const room = 'fn-' + Math.random().toString(36).slice(2, 6);
const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
async function join(name, size, mobile) {
  const ctx = await browser.newContext({ permissions: ['camera', 'microphone'], viewport: size, isMobile: !!mobile, hasTouch: !!mobile, deviceScaleFactor: mobile ? 2 : 1 });
  const p = await ctx.newPage();
  await p.goto(`${base}/room/${room}?name=${encodeURIComponent(name)}`, { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(1600);
  return p;
}
const view = await join('Pawan', { width: 1366, height: 768 });
const cdp = await view.context().newCDPSession(view);
const snap = async (path) => { const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path, Buffer.from(data, 'base64')); };
const boxes = () => view.evaluate(() => [...document.querySelectorAll('[data-tile]')].map((e) => { const b = e.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height), Math.round(b.x), Math.round(b.y)]; }));

await join('Aman', { width: 1100, height: 700 });
await view.waitForTimeout(2600);
await snap('/downloads/fin-2-grid.png');
console.log('2', JSON.stringify(await boxes()));
const aman = await view.evaluate(() => [...document.querySelectorAll('[data-tile]')][1].dataset.tile);
await view.click(`[data-tile="${aman}"]`); await view.waitForTimeout(500);
await snap('/downloads/fin-2-tile-menu.png');
await view.click('[aria-label="Pin"]'); await view.waitForTimeout(900);
await snap('/downloads/fin-2-pinned.png');
console.log('2pin', JSON.stringify(await boxes()));
await view.click(`[data-tile="${aman}"]`); await view.waitForTimeout(250);
await view.click(`[data-tile="${aman}"]`); await view.waitForTimeout(350);
await view.click('[aria-label="Full screen"]'); await view.waitForTimeout(900);
await snap('/downloads/fin-2-fullscreen.png');
console.log('2fs', JSON.stringify(await view.evaluate(() => ({ fs: !!document.fullscreenElement }))));
await view.evaluate(() => document.fullscreenElement && document.exitFullscreen());
await view.waitForTimeout(600);
await view.click(`[data-tile="${aman}"]`); await view.waitForTimeout(250);
await view.click(`[data-tile="${aman}"]`); await view.waitForTimeout(350);
await view.click('[aria-label="Unpin"]'); await view.waitForTimeout(600);

for (const n of ['Rhea', 'Kabir', 'Meera', 'Dev']) await join(n, { width: 1000, height: 640 });
await view.waitForTimeout(4500);
await snap('/downloads/fin-6-grid.png');
console.log('6', JSON.stringify(await boxes()));
const d = await view.evaluate(() => [...document.querySelectorAll('[data-tile]')][3].dataset.tile);
await view.click(`[data-tile="${d}"]`); await view.waitForTimeout(400);
await view.click('[aria-label="Pin"]'); await view.waitForTimeout(900);
await snap('/downloads/fin-6-pinned.png');
console.log('6pin', JSON.stringify(await boxes()));
await browser.close();
