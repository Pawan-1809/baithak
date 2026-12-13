import { chromium } from 'playwright';
const base = 'https://baithak-five-tau.vercel.app';
const room = 'cw-' + Math.random().toString(36).slice(2, 6);
const browser = await chromium.launch({ args: [
  '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream',
  '--auto-select-desktop-capture-source=Entire screen',
]});
const errs = [];
async function join(name, mobile) {
  const ctx = await browser.newContext({
    permissions: ['camera', 'microphone'],
    viewport: mobile ? { width: 390, height: 780 } : { width: 1180, height: 720 },
    isMobile: !!mobile, hasTouch: !!mobile, deviceScaleFactor: mobile ? 2 : 1,
  });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(name + ': ' + e.message));
  await p.goto(`${base}/room/${room}?name=${name}`, { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(2200);
  return p;
}
const phone = await join('Pawan', true);
for (const n of ['Rhea', 'Aditi', 'Kabir', 'Meera']) await join(n, false);
const desk = await join('Desk', false);
await phone.waitForTimeout(3000);

// the +N view on the phone, and whether it scrolls
const moreBtn = phone.locator('[class*="moreTile"]').first();
console.log('MORE-TILE', await moreBtn.count(), await moreBtn.textContent().catch(() => ''));
await moreBtn.tap();
await phone.waitForTimeout(800);
const scroll = await phone.evaluate(() => {
  const s = document.querySelector('[class*="stripAll"]');
  if (!s) return null;
  const before = s.scrollTop;
  s.scrollTop = 300;
  return { scrollable: s.scrollHeight > s.clientHeight, before, after: s.scrollTop };
});
console.log('SCROLL', JSON.stringify(scroll));
await phone.screenshot({ path: '/downloads/baithak-crowd-all.png' });
await moreBtn.tap();
await phone.waitForTimeout(500);

// a screen share must take the spotlight on both a phone and a desktop viewer
await desk.locator('button[aria-label="Share screen"]').click();
await phone.waitForTimeout(5000);
const check = (p) => p.evaluate(() => {
  const spot = document.querySelector('[class*="spot"]');
  const chip = spot?.querySelector('[class*="chip"]')?.textContent?.trim();
  const vid = spot?.querySelector('video');
  return { spotChip: chip, videoW: vid?.videoWidth ?? 0, sharing: chip?.includes('presenting') ?? false };
});
console.log('PHONE-SPOT', JSON.stringify(await check(phone)));
console.log('DESK-SPOT', JSON.stringify(await check(desk)));
await phone.screenshot({ path: '/downloads/baithak-crowd-share-phone.png' });
await desk.screenshot({ path: '/downloads/baithak-crowd-share-desktop.png' });
console.log('ERRORS', JSON.stringify(errs.slice(0, 4)));
await browser.close();
