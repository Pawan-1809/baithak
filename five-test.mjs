import { chromium } from 'playwright';
const base = 'https://baithak-five-tau.vercel.app';
const room = 'fv-' + Math.random().toString(36).slice(2, 6);
const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'] });
const ctx = await browser.newContext({ permissions: ['camera','microphone'], viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const phone = await ctx.newPage();
await phone.goto(`${base}/room/${room}?name=Pawan`, { waitUntil: 'domcontentloaded' });
await phone.waitForTimeout(3000);
for (const n of ['Rhea', 'Aditi', 'Kabir', 'Meera']) {
  const c = await browser.newContext({ permissions: ['camera','microphone'], viewport: { width: 1000, height: 640 } });
  const p = await c.newPage();
  await p.goto(`${base}/room/${room}?name=${n}`, { waitUntil: 'domcontentloaded' });
  await phone.waitForTimeout(2500);
}
await phone.waitForTimeout(5000);
const info = await phone.evaluate(() => {
  const spot = document.querySelector('[class*="spot"]');
  const cell = document.querySelector('[class*="stripCell"]');
  const b = (el) => el ? [Math.round(el.getBoundingClientRect().width), Math.round(el.getBoundingClientRect().height)] : null;
  return {
    spotlight: spot?.querySelector('[class*="chip"]')?.textContent?.trim(),
    spot: b(spot), cell: b(cell),
    vids: [...document.querySelectorAll('video')].map((v) => v.videoWidth),
    more: document.querySelector('[class*="moreCount"]')?.textContent,
  };
});
console.log('FIVE', JSON.stringify(info));
await phone.screenshot({ path: '/downloads/baithak-crowd-5.png' });
await browser.close();
