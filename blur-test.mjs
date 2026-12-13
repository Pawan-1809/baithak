import { chromium } from 'playwright';
const base = 'https://baithak-five-tau.vercel.app';
const room = 'bl-' + Math.random().toString(36).slice(2, 6);
const args = [
  '--use-fake-device-for-media-stream',
  '--use-fake-ui-for-media-stream',
  '--use-file-for-fake-video-capture=/tmp/portrait2.y4m',
  '--autoplay-policy=no-user-gesture-required',
];
const browser = await chromium.launch({ args });
const errs = [];
const netfail = [];
const mk = async (name) => {
  const ctx = await browser.newContext({ permissions: ['camera', 'microphone'], viewport: { width: 1280, height: 820 } });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(name + ': ' + e.message));
  p.on('response', (r) => { if (r.status() >= 400) netfail.push(r.status() + ' ' + r.url().slice(0, 90)); });
  await p.goto(`${base}/room/${room}?name=${name}`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(3000);
  return p;
};
const a = await mk('Pawan');
const b = await mk('Rhea');
await a.waitForTimeout(3000);
await a.screenshot({ path: '/downloads/baithak-blur-before.png' });

const t0 = Date.now();
await a.locator('button[aria-label="Blur background"]').click();
await a.waitForTimeout(9000);
const toast = await a.evaluate(() => document.querySelector('[class*="toast"]')?.textContent ?? null);
const label = await a.evaluate(() => document.querySelector('button[aria-label*="blur" i]')?.getAttribute('aria-label'));
console.log('TOAST', JSON.stringify(toast), 'LABEL', JSON.stringify(label), 'ms', Date.now() - t0);
await a.waitForTimeout(1500);
await a.screenshot({ path: '/downloads/baithak-blur-portrait-self.png' });
await b.waitForTimeout(1500);
await b.screenshot({ path: '/downloads/baithak-blur-portrait-remote.png' });

// does the remote actually receive a moving video track (the canvas), not a frozen frame
const remote = await b.evaluate(() => [...document.querySelectorAll('video')].map((v) => ({ w: v.videoWidth, h: v.videoHeight, rs: v.readyState })));
console.log('REMOTE', JSON.stringify(remote));
console.log('NETFAIL', JSON.stringify(netfail.slice(0, 6)));
console.log('ERRORS', JSON.stringify(errs.slice(0, 6)));
await browser.close();
