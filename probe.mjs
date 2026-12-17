import { chromium } from 'playwright';
const base = 'https://baithak-five-tau.vercel.app';
const room = 'pb-' + Math.random().toString(36).slice(2, 6);
const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
async function join(name, size) {
  const ctx = await browser.newContext({ permissions: ['camera', 'microphone'], viewport: size });
  const p = await ctx.newPage();
  await p.goto(`${base}/room/${room}?name=${encodeURIComponent(name)}`, { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(1400);
  return p;
}
const view = await join('Pawan', { width: 1366, height: 768 });
for (const n of ['Aman', 'Rhea', 'Kabir', 'Meera', 'Dev']) { await join(n, { width: 1000, height: 640 }); }
await view.waitForTimeout(6000);
const info = await view.evaluate(() => [...document.querySelectorAll('[data-tile]')].map((e) => {
  const b = e.getBoundingClientRect();
  const cs = getComputedStyle(e);
  return { id: e.dataset.tile, box: [Math.round(b.width), Math.round(b.height), Math.round(b.x), Math.round(b.y)], op: cs.opacity, anim: cs.animationName, text: e.innerText.replace(/\n/g, '|'), vid: (()=>{const v=e.querySelector('video');return v? v.videoWidth+'x'+v.videoHeight+' rs'+v.readyState+' paused'+v.paused : 'none';})() };
}));
console.log(JSON.stringify(info, null, 0));
const cdp = await view.context().newCDPSession(view);
const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
(await import('node:fs')).writeFileSync('/downloads/live-6-grid2.png', Buffer.from(data, 'base64'));
await browser.close();
