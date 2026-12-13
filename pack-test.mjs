import { chromium } from 'playwright';
const base = 'https://baithak-five-tau.vercel.app';
const room = 'pk-' + Math.random().toString(36).slice(2, 6);
const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'] });
const mctx = await browser.newContext({ permissions: ['camera','microphone'], viewport: { width: 390, height: 720 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const phone = await mctx.newPage();
const errs = []; phone.on('pageerror', (e) => errs.push(e.message));
await phone.goto(`${base}/room/${room}?name=Pawan`, { waitUntil: 'domcontentloaded' });
await phone.waitForTimeout(1500);
const dctx = await browser.newContext({ permissions: ['camera','microphone'], viewport: { width: 760, height: 500 } });
const names = ['Rhea','Aditi','Kabir','Meera','Dev','Nisha'];
const pages = [];
for (const n of names) {
  const p = await dctx.newPage();
  await p.goto(`${base}/room/${room}?name=${n}`, { waitUntil: 'domcontentloaded' });
  pages.push(p);
  await phone.waitForTimeout(600);
}
const audit = () => phone.evaluate(() => {
  const strip = document.querySelector('[class*="strip"]');
  const cells = [...document.querySelectorAll('[class*="stripCell"]')];
  const dock = document.querySelector('[class*="stripCellDock"]');
  const dockBox = dock?.getBoundingClientRect();
  const overlap = dockBox ? cells.filter((c) => {
    if (c === dock) return false;
    const b = c.getBoundingClientRect();
    return !(b.right < dockBox.left || b.left > dockBox.right || b.bottom < dockBox.top || b.top > dockBox.bottom);
  }).length : 0;
  const more = document.querySelector('[class*="moreTile"]');
  const mb = more?.getBoundingClientRect();
  return {
    people: document.querySelector('[class*="who"]')?.textContent?.trim(),
    cells: cells.length,
    named: cells.filter((c) => c.querySelector('[class*="chip"]')).length,
    more: document.querySelector('[class*="moreCount"]')?.textContent ?? null,
    moreFullyVisible: mb ? (mb.top >= 0 && mb.bottom <= window.innerHeight - 0 && mb.bottom <= (document.querySelector('[class*="controls"]').getBoundingClientRect().top)) : null,
    cellsUnderDock: overlap,
    scrollH: strip?.scrollHeight, clientH: strip?.clientHeight,
  };
});
await phone.waitForTimeout(3500);
console.log('AT-5', JSON.stringify(await audit()));
await phone.screenshot({ path: '/downloads/baithak-pack-5.png' });
await pages[4].close(); await pages[5].close();
await phone.waitForTimeout(2500);
console.log('AT-4', JSON.stringify(await audit()));
await pages[0].close(); await pages[1].close();
await phone.waitForTimeout(2500);
console.log('AT-2', JSON.stringify(await audit()));
console.log('ERRORS', JSON.stringify(errs.slice(0,3)));
await browser.close();
