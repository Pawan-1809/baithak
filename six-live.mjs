import { chromium } from 'playwright';
const base = 'https://baithak-five-tau.vercel.app';
const room = 'sx-' + Math.random().toString(36).slice(2, 6);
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
const snap = async (path) => {
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  (await import('node:fs')).writeFileSync(path, Buffer.from(data, 'base64'));
};
for (const n of ['Aman', 'Rhea', 'Kabir', 'Meera', 'Dev']) { await join(n, { width: 1000, height: 640 }); }
await view.waitForTimeout(4500);
const geo = await view.evaluate(() => {
  const r = (el) => { const b = el.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; };
  return { tiles: [...document.querySelectorAll('[data-tile]')].map((e) => r(e)), fit: r(document.querySelector('[class*="fit_"]')), count: document.querySelectorAll('[data-tile]').length };
});
console.log('6', JSON.stringify(geo));
await snap('/downloads/live-6-grid.png');
const id = await view.evaluate(() => [...document.querySelectorAll('[data-tile]')][2].dataset.tile);
await view.click(`[data-tile="${id}"]`); await view.waitForTimeout(500);
await snap('/downloads/live-6-tile-menu.png');
await view.click('[aria-label="Pin"]'); await view.waitForTimeout(900);
await snap('/downloads/live-6-pinned.png');
console.log('pinned', JSON.stringify(await view.evaluate(() => [...document.querySelectorAll('[data-tile]')].map((e) => { const b = e.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height), Math.round(b.x)]; }))));
await browser.close();
