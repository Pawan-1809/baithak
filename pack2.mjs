import { chromium } from 'playwright';
const base = 'https://baithak-five-tau.vercel.app';
const room = 'pn-' + Math.random().toString(36).slice(2, 6);
const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'] });
const mctx = await browser.newContext({ permissions: ['camera','microphone'], viewport: { width: 390, height: 720 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const phone = await mctx.newPage();
const errs = []; phone.on('pageerror', (e) => errs.push(e.message));
await phone.goto(`${base}/room/${room}?name=Pawan`, { waitUntil: 'domcontentloaded' });
await phone.waitForTimeout(1400);
const dctx = await browser.newContext({ permissions: ['camera','microphone'], viewport: { width: 760, height: 500 } });
const pages = [];
for (const n of ['Rhea','Aditi','Kabir','Meera','Dev','Nisha']) {
  const p = await dctx.newPage();
  await p.goto(`${base}/room/${room}?name=${n}`, { waitUntil: 'domcontentloaded' });
  pages.push(p);
  await phone.waitForTimeout(500);
}
const audit = () => phone.evaluate(() => {
  const stripEl = document.querySelector('[class*="strip"]');
  const sb = stripEl.getBoundingClientRect();
  const cells = [...document.querySelectorAll('[class*="stripCell"]')];
  const vis = (r) => r.bottom > sb.top + 1 && r.top < sb.bottom - 1 && r.right > sb.left + 1 && r.left < sb.right - 1;
  const dock = document.querySelector('[class*="stripCellDock"]');
  const db = dock?.getBoundingClientRect();
  const under = db ? cells.filter((c) => c !== dock && vis(c.getBoundingClientRect()) && !((c.getBoundingClientRect().right < db.left) || (c.getBoundingClientRect().left > db.right) || (c.getBoundingClientRect().bottom < db.top) || (c.getBoundingClientRect().top > db.bottom))).length : 0;
  const more = document.querySelector('[class*="moreTile"]');
  const mb = more?.getBoundingClientRect();
  const barTop = document.querySelector('[class*="controls"]').getBoundingClientRect().top;
  return {
    people: document.querySelector('[class*="who"]')?.textContent?.trim(),
    cells: cells.length,
    emptyCells: cells.filter((c) => !c.querySelector('[class*="chip"]') && !c.className.includes('more')).length,
    more: document.querySelector('[class*="moreCount"]')?.textContent ?? null,
    moreVisibleAboveBar: mb ? (mb.bottom <= barTop && vis(mb)) : null,
    stripBox: [Math.round(sb.top), Math.round(sb.bottom)],
    dockBox: db ? [Math.round(db.top), Math.round(db.bottom)] : null,
    underDock: under,
    clipped: cells.filter((c) => { const r = c.getBoundingClientRect(); return vis(r) && r.bottom > sb.bottom + 1; }).length,
    stripH: Math.round(sb.height),
  };
});
await phone.waitForTimeout(3500);
console.log('AT-7', JSON.stringify(await audit()));
await phone.screenshot({ path: '/downloads/baithak-pack-7.png' });
await phone.evaluate(() => document.querySelector('[class*="moreTile"]')?.click());
await phone.waitForTimeout(700);
const expanded = await phone.evaluate(() => {
  const s = document.querySelector('[class*="strip"]');
  const cells = [...document.querySelectorAll('[class*="stripCell"]')];
  const sb = s.getBoundingClientRect();
  const pill = document.querySelector('[class*="showLess"]');
  const pb = pill?.getBoundingClientRect();
  return {
    cells: cells.length,
    scrollTop: s.scrollTop,
    showLess: !!pill,
    showLessOnScreen: pb ? (pb.top >= 0 && pb.bottom <= window.innerHeight && pb.right <= window.innerWidth) : null,
    wholeRowsOnly: cells.every((c) => { const r = c.getBoundingClientRect(); return r.bottom <= sb.top + 1 || r.top >= sb.bottom - 1 || r.bottom <= sb.bottom + 1; }),
    scrollable: s.scrollHeight > s.clientHeight,
  };
});
console.log('EXPANDED', JSON.stringify(expanded));
await phone.screenshot({ path: '/downloads/baithak-pack-7-all.png' });
await phone.evaluate(() => document.querySelector('[class*="showLess"]')?.click());
await phone.waitForTimeout(600);
console.log('AFTER-SHOW-LESS', JSON.stringify(await phone.evaluate(() => ({
  cells: document.querySelectorAll('[class*="stripCell"]').length,
  pill: !!document.querySelector('[class*="showLess"]'),
  stripH: Math.round(document.querySelector('[class*="strip"]').getBoundingClientRect().height),
}))));
await pages[4].close(); await pages[5].close();
await phone.waitForTimeout(2500);
console.log('AT-5', JSON.stringify(await audit()));
await phone.screenshot({ path: '/downloads/baithak-pack-5.png' });
console.log('ERRORS', JSON.stringify(errs.slice(0,3)));
await browser.close();
