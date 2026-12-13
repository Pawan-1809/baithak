import { chromium } from 'playwright';
const base = 'https://baithak-five-tau.vercel.app';
const room = 'ma-' + Math.random().toString(36).slice(2, 6);
const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'] });
for (const w of [390, 360]) {
  const ctx = await browser.newContext({ permissions: ['camera','microphone'], viewport: { width: w, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto(`${base}/room/${room}?name=M${w}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(3500);
  const buttons = await page.evaluate(() => {
    const bar = document.querySelector('[class*="bar"]');
    if (!bar) return null;
    return [...bar.querySelectorAll('button')].map((b) => {
      const r = b.getBoundingClientRect();
      const cs = getComputedStyle(b);
      return { label: b.getAttribute('aria-label'), visible: cs.display !== 'none' && r.width > 0, w: Math.round(r.width), x: Math.round(r.x) };
    });
  });
  const overflow = await page.evaluate(() => {
    const bar = document.querySelector('[class*="bar"]');
    if (!bar) return null;
    const r = bar.getBoundingClientRect();
    return { barRight: Math.round(r.right), viewport: window.innerWidth, scrollW: document.documentElement.scrollWidth };
  });
  console.log(JSON.stringify({ w, buttons, overflow }));
  await page.screenshot({ path: `/downloads/baithak-phone-${w}.png` });
  await ctx.close();
}
await browser.close();
