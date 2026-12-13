import { chromium } from 'playwright';
const base = 'https://baithak-five-tau.vercel.app';
const room = 'dk-' + Math.random().toString(36).slice(2, 6);
const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'] });
async function join(name) {
  const c = await browser.newContext({ permissions: ['camera','microphone'], viewport: { width: 1280, height: 800 } });
  const p = await c.newPage();
  await p.goto(`${base}/room/${room}?name=${name}`, { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(2000);
  return p;
}
const a = await join('Pawan');
const b = await join('Rhea');
const c = await join('Aditi');
await a.waitForTimeout(5000);
const spot = await a.evaluate(() => document.querySelector('[class*="spot"]')?.querySelector('[class*="chip"]')?.textContent?.trim());
console.log('DESK-SPOTLIGHT', JSON.stringify(spot));
await a.screenshot({ path: '/downloads/baithak-crowd-desktop.png' });
await browser.close();
