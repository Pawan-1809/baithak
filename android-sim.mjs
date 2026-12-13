import { chromium } from 'playwright';
const base = 'https://baithak-five-tau.vercel.app';
const room = 'an-' + Math.random().toString(36).slice(2, 6);
const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'] });
const ctx = await browser.newContext({
  permissions: ['camera','microphone'],
  viewport: { width: 360, height: 560 },
  isMobile: true, hasTouch: true, deviceScaleFactor: 2,
});
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
await page.addInitScript(() => {
  document.addEventListener('DOMContentLoaded', () => {
    const st = document.createElement('style');
    st.textContent = ':root{--safe-b:24px}';
    document.head.appendChild(st);
  });
});
await page.goto(`${base}/room/${room}?name=Phone`, { waitUntil: 'networkidle' });
await page.waitForTimeout(3200);

const geom = () => page.evaluate(() => {
  const r = (el) => { const b = el.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height) }; };
  const sheet = document.querySelector('aside');
  const bar = document.querySelector('[class*="controls"]');
  const scrim = document.querySelector('[class*="sheetScrim"]');
  return {
    vv: Math.round(window.visualViewport?.height ?? window.innerHeight),
    innerH: window.innerHeight,
    shell: r(document.querySelector('[class*="shell"]')),
    sheet: r(sheet),
    bar: r(bar),
    barOpacity: getComputedStyle(bar).opacity,
    scrim: scrim ? r(scrim) : null,
    barhVar: getComputedStyle(document.documentElement).getPropertyValue('--barh').trim(),
    safeB: getComputedStyle(document.documentElement).getPropertyValue('--safe-b').trim(),
  };
});

console.log('CLOSED', JSON.stringify(await geom()));
await page.screenshot({ path: '/downloads/baithak-android-closed.png' });

await page.locator('[class*="controls"] button[aria-label="Chat"]').tap();
await page.waitForTimeout(600);
console.log('HALF', JSON.stringify(await geom()));
await page.screenshot({ path: '/downloads/baithak-android-half.png' });

await page.locator('[class*="controls"] button[aria-label="Camera off"]').tap();
await page.waitForTimeout(400);
const camOff = await page.locator('[class*="controls"] button[aria-label="Camera on"]').count();
console.log('BAR-TAPPABLE-WHILE-HALF', camOff === 1);
await page.locator('[class*="controls"] button[aria-label="Camera on"]').tap();
await page.waitForTimeout(400);

await page.getByRole('button', { name: 'Expand panel' }).tap();
await page.waitForTimeout(700);
console.log('EXPANDED', JSON.stringify(await geom()));
await page.screenshot({ path: '/downloads/baithak-android-expanded.png' });

await page.getByRole('button', { name: 'Collapse panel' }).tap();
await page.waitForTimeout(700);
console.log('COLLAPSED-BACK', JSON.stringify(await geom()));
console.log('ERRORS', JSON.stringify(errs));
await browser.close();
