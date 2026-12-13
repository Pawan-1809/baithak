import { chromium } from 'playwright';
const base = 'https://baithak-five-tau.vercel.app';
const room = 'cr-' + Math.random().toString(36).slice(2, 6);
const browser = await chromium.launch({
  args: [
    '--use-fake-device-for-media-stream',
    '--use-fake-ui-for-media-stream',
    '--auto-select-desktop-capture-source=Entire screen',
  ],
});
const errs = [];
const names = ['Pawan', 'Rhea', 'Aditi', 'Kabir', 'Meera', 'Dev', 'Nisha', 'Arjun', 'Tara'];

async function join(name, mobile, size) {
  const ctx = await browser.newContext({
    permissions: ['camera', 'microphone'],
    viewport: mobile ? { width: 390, height: 780 } : size,
    isMobile: !!mobile, hasTouch: !!mobile, deviceScaleFactor: mobile ? 2 : 1,
  });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(name + ': ' + e.message));
  await p.goto(`${base}/room/${room}?name=${name}`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(2500);
  return p;
}

const layout = (p) => p.evaluate(() => {
  const q = (sel) => [...document.querySelectorAll(sel)];
  const box = (el) => { const b = el.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; };
  const spot = document.querySelector('[class*="spot__"], [class*="spot_"]');
  const tiles = q('[class*="tile__"], [class*="tile_"]').filter((el) => el.className.includes('tile') && !el.className.includes('tileVideo') && !el.className.includes('tileUnder') && !el.className.includes('tileOff') && !el.className.includes('tileSelf'));
  const chips = q('[class*="chip"]').map((c) => c.textContent.trim());
  return {
    people: document.querySelector('[class*="who"]')?.textContent?.trim(),
    spot: spot ? box(spot) : null,
    tiles: tiles.length,
    chips,
    more: document.querySelector('[class*="moreCount"]')?.textContent ?? null,
  };
});

// one phone participant is the one we photograph
const phone = await join(names[0], true);
console.log('1', JSON.stringify(await layout(phone)));
await phone.screenshot({ path: '/downloads/baithak-crowd-1.png' });

const two = await join(names[1], true);
await phone.waitForTimeout(2500);
console.log('2', JSON.stringify(await layout(phone)));
await phone.screenshot({ path: '/downloads/baithak-crowd-2.png' });

for (const n of names.slice(2, 5)) { await join(n, false, { width: 1100, height: 700 }); }
await phone.waitForTimeout(4000);
console.log('5', JSON.stringify(await layout(phone)));
await phone.screenshot({ path: '/downloads/baithak-crowd-5.png' });

for (const n of names.slice(5, 9)) { await join(n, false, { width: 1000, height: 640 }); }
await phone.waitForTimeout(5000);
console.log('9', JSON.stringify(await layout(phone)));
await phone.screenshot({ path: '/downloads/baithak-crowd-9.png' });

// open the +N view and confirm it scrolls
const more = await phone.locator('[class*="moreTile"]').first();
if (await more.count()) {
  await more.tap();
  await phone.waitForTimeout(700);
  const scrolled = await phone.evaluate(() => {
    const s = document.querySelector('[class*="stripAll"]');
    if (!s) return null;
    const before = s.scrollTop;
    s.scrollTop = 400;
    return { canScroll: s.scrollHeight > s.clientHeight, before, after: s.scrollTop, h: Math.round(s.clientHeight) };
  });
  console.log('ALL-SCROLL', JSON.stringify(scrolled));
  await phone.screenshot({ path: '/downloads/baithak-crowd-9-all.png' });
  await phone.locator('[class*="moreTile"]').first().tap();
  await phone.waitForTimeout(500);
}

// desktop viewer with a screen share spotlighted
const desk = await join('Desk', false, { width: 1280, height: 820 });
await desk.waitForTimeout(2000);
const sharer = await join('Sharer', false, { width: 1000, height: 700 });
await desk.waitForTimeout(2500);
await sharer.locator('button[aria-label="Share screen"]').click();
await desk.waitForTimeout(4500);
console.log('DESK-SHARE', JSON.stringify(await layout(desk)));
await desk.screenshot({ path: '/downloads/baithak-crowd-desktop-share.png' });
console.log('ERRORS', JSON.stringify(errs.slice(0, 5)));
await browser.close();
