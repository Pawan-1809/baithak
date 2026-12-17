import { chromium } from 'playwright';
import fs from 'node:fs';
const base = 'https://baithak-five-tau.vercel.app';
const room = 's2-' + Math.random().toString(36).slice(2, 6);
const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
async function join(name, size) {
  const ctx = await browser.newContext({ permissions: ['camera', 'microphone'], viewport: size });
  const p = await ctx.newPage();
  await p.goto(`${base}/room/${room}?name=${encodeURIComponent(name)}`, { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(1500);
  return p;
}
const view = await join('Pawan', { width: 1366, height: 768 });
const cdp = await view.context().newCDPSession(view);
const snap = async (path) => { await view.bringToFront(); await view.waitForTimeout(1200); const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path, Buffer.from(data, 'base64')); };
for (const n of ['Aman', 'Rhea', 'Kabir', 'Meera', 'Dev']) await join(n, { width: 1000, height: 640 });
await view.waitForTimeout(4500);
await snap('/downloads/fin-6-grid.png');
const d = await view.evaluate(() => [...document.querySelectorAll('[data-tile]')][3].dataset.tile);
await view.click(`[data-tile="${d}"]`); await view.waitForTimeout(450);
await snap('/downloads/fin-6-tile-menu.png');
await view.click('[aria-label="Pin"]'); await view.waitForTimeout(1000);
await snap('/downloads/fin-6-pinned.png');
console.log('ok', JSON.stringify(await view.evaluate(() => ({ menu: !!document.querySelector('[class*="tileMenu"]'), n: document.querySelectorAll('[data-tile]').length }))));
await browser.close();
