import { chromium } from 'playwright';
const base = process.env.BASE || 'http://localhost:3100';
const room = 'mt-' + Math.random().toString(36).slice(2, 6);
const tag = process.env.TAG || 'local';
const browser = await chromium.launch({
  args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--use-file-for-fake-video-capture=/tmp/portrait2.y4m'],
});
const errs = [];
async function join(name, size, mobile) {
  const ctx = await browser.newContext({ permissions: ['camera', 'microphone'], viewport: size, isMobile: !!mobile, hasTouch: !!mobile, deviceScaleFactor: mobile ? 2 : 1 });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(name + ': ' + e.message));
  await p.goto(`${base}/room/${room}?name=${encodeURIComponent(name)}`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(2200);
  return p;
}
const boxes = (p) => p.evaluate(() => {
  const b = (el) => { const r = el.getBoundingClientRect(); return { id: el.dataset.tile, w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y), ar: +(r.width / r.height).toFixed(2) }; };
  const tiles = [...document.querySelectorAll('[data-tile]')];
  const fit = document.querySelector('[class*="fit_"]');
  const f = fit?.getBoundingClientRect();
  return {
    tiles: tiles.map(b),
    fit: f ? { w: Math.round(f.width), h: Math.round(f.height), sh: fit.scrollHeight, ch: fit.clientHeight } : null,
    vids: [...document.querySelectorAll('[data-tile] video')].map((v) => ({ w: Math.round(v.getBoundingClientRect().width), h: Math.round(v.getBoundingClientRect().height), src: v.videoWidth + 'x' + v.videoHeight, fit: getComputedStyle(v).objectFit })),
    fs: !!document.fullscreenElement,
  };
});
const shot = async (p, name) => { await p.screenshot({ path: `/downloads/${tag}-${name}.png` }); };

const view = await join('Pawan', { width: 1366, height: 768 });
await shot(view, '1-grid');
console.log('1', JSON.stringify(await boxes(view)));

await join('Aman', { width: 1100, height: 700 });
await view.waitForTimeout(2600);
await shot(view, '2-grid-1366');
console.log('2', JSON.stringify(await boxes(view)));

// side panel open (the default), then closed so the grid gets the space
await shot(view, '2-panel-open');
console.log('2panel-open', JSON.stringify(await boxes(view)));
await view.click('[aria-label="Chat"]');
await view.waitForTimeout(700);
await shot(view, '2-panel-closed');
console.log('2panel-closed', JSON.stringify(await boxes(view)));
await view.click('[aria-label="Chat"]');
await view.waitForTimeout(600);

await view.setViewportSize({ width: 1920, height: 1080 });
await view.waitForTimeout(700);
await shot(view, '2-grid-1920');
console.log('2-1920', JSON.stringify(await boxes(view)));
await view.setViewportSize({ width: 1366, height: 768 });
await view.waitForTimeout(500);

// a phone looking at the same 2-person call
const phone = await join('Rhea', { width: 390, height: 780 }, true);
await phone.waitForTimeout(1500);
await shot(phone, '2-phone-portrait');
console.log('phone-p', JSON.stringify(await boxes(phone)));
await phone.setViewportSize({ width: 780, height: 390 });
await phone.waitForTimeout(700);
await shot(phone, '2-phone-landscape');
console.log('phone-l', JSON.stringify(await boxes(phone)));

// tile menu -> pin -> fullscreen, on the desktop viewer
const aman = await view.evaluate(() => [...document.querySelectorAll('[data-tile]')].map((e) => e.dataset.tile).find((id) => id !== 'self' && !id.includes('self')) ?? null);
const target = await view.evaluate(() => { const t = [...document.querySelectorAll('[data-tile]')]; return t[t.length - 1].dataset.tile; });
await view.click(`[data-tile="${target}"]`);
await view.waitForTimeout(400);
await shot(view, '2-tile-menu');
await view.click('[aria-label="Pin"]');
await view.waitForTimeout(800);
await shot(view, '2-pinned');
console.log('2pinned', JSON.stringify(await boxes(view)));
await view.click(`[data-tile="${target}"]`);
await view.waitForTimeout(250);
await view.click(`[data-tile="${target}"]`);
await view.waitForTimeout(350);
await view.click('[aria-label="Full screen"]');
await view.waitForTimeout(900);
await shot(view, '2-fullscreen');
console.log('2fs', JSON.stringify(await boxes(view)));
await view.evaluate(() => document.fullscreenElement && document.exitFullscreen());
await view.waitForTimeout(600);
await view.click(`[data-tile="${target}"]`);
await view.waitForTimeout(250);
await view.click(`[data-tile="${target}"]`);
await view.waitForTimeout(350);
await view.click('[aria-label="Unpin"]');
await view.waitForTimeout(600);

// three people
await join('Kabir', { width: 1000, height: 640 });
await view.waitForTimeout(2800);
await shot(view, '3-grid');
console.log('3', JSON.stringify(await boxes(view)));

// six people
for (const n of ['Meera', 'Dev', 'Nisha']) await join(n, { width: 1000, height: 640 });
await view.waitForTimeout(4000);
await shot(view, '6-grid');
console.log('6', JSON.stringify(await boxes(view)));
const t6 = await view.evaluate(() => { const t = [...document.querySelectorAll('[data-tile]')]; return t[2].dataset.tile; });
await view.click(`[data-tile="${t6}"]`);
await view.waitForTimeout(300);
await view.click('[aria-label="Pin"]');
await view.waitForTimeout(800);
await shot(view, '6-pinned');
console.log('6pinned', JSON.stringify(await boxes(view)));
await phone.waitForTimeout(500);
await shot(phone, '6-phone-pinned');

console.log('ERRORS', JSON.stringify(errs));
await browser.close();
