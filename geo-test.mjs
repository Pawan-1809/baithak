import { chromium } from 'playwright';
const base = process.env.BASE || 'http://localhost:3100';
const room = 'gt-' + Math.random().toString(36).slice(2, 6);
const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
async function join(name, size) {
  const ctx = await browser.newContext({ permissions: ['camera', 'microphone'], viewport: size });
  const p = await ctx.newPage();
  await p.goto(`${base}/room/${room}?name=${encodeURIComponent(name)}`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(1800);
  return p;
}
const geo = (p) => p.evaluate(() => {
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), b: Math.round(b.bottom), r: Math.round(b.right) }; };
  const fit = document.querySelector('[class*="fit_"]');
  const grid = document.querySelector('[class*="meetGrid"]');
  const frame = document.querySelector('[class*="frame_"]');
  const tiles = [...document.querySelectorAll('[data-tile]')].map((e) => ({ id: e.dataset.tile, ...r(e) }));
  return {
    fit: r(fit), grid: r(grid), frame: r(frame),
    rows: tiles.length,
    tileH: tiles[0]?.h, tileB: tiles.map((t) => t.b),
    overflowY: fit ? fit.scrollHeight - fit.clientHeight : null,
    docW: [document.documentElement.scrollWidth, document.documentElement.clientWidth],
    bodyH: [document.body.scrollHeight, window.innerHeight],
    minB: tiles.length ? Math.min(...tiles.map((t) => t.b)) : 0,
  };
});
const view = await join('Pawan', { width: 1366, height: 768 });
const names = ['Aman', 'Rhea', 'Kabir', 'Meera', 'Dev', 'Nisha'];
const out = {};
out['1'] = await geo(view);
for (const n of names) { await join(n, { width: 1000, height: 640 }); await view.waitForTimeout(1800); out[String(Object.keys(out).length + 1)] = await geo(view); }
console.log(JSON.stringify(out, null, 1));
await view.click('[aria-label="Chat"]'); await view.waitForTimeout(700);
out.panelClosed = await geo(view);
console.log('CLOSED', JSON.stringify(out.panelClosed));
await browser.close();
