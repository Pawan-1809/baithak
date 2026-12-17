import { chromium } from 'playwright';
import fs from 'node:fs';
const base = 'https://baithak-five-tau.vercel.app';
const room = 'pp-' + Math.random().toString(36).slice(2, 6);
const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
async function join(name, size, mobile) {
  const ctx = await browser.newContext({ permissions: ['camera', 'microphone'], viewport: size, isMobile: !!mobile, hasTouch: !!mobile, deviceScaleFactor: mobile ? 2 : 1 });
  const p = await ctx.newPage();
  await p.goto(`${base}/room/${room}?name=${encodeURIComponent(name)}`, { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(1800);
  return p;
}
const phone = await join('Pawan', { width: 390, height: 780 }, true);
await join('Aman', { width: 1100, height: 700 });
await phone.waitForTimeout(3000);
const cdp = await phone.context().newCDPSession(phone);
const snap = async (p) => { await phone.bringToFront(); await phone.waitForTimeout(1200); const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(p, Buffer.from(data, 'base64')); };
await snap('/downloads/fin-phone-grid.png');
const other = await phone.evaluate(() => [...document.querySelectorAll('[data-tile]')].map((e) => e.dataset.tile).pop());
await phone.tap(`[data-tile="${other}"]`); await phone.waitForTimeout(500);
await snap('/downloads/fin-phone-tile-menu.png');
await phone.tap('[aria-label="Pin"]'); await phone.waitForTimeout(1000);
await snap('/downloads/fin-phone-pinned.png');
console.log(JSON.stringify(await phone.evaluate(() => [...document.querySelectorAll('[data-tile]')].map((e) => { const b = e.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height), Math.round(b.x), Math.round(b.y)]; }))));
await browser.close();
