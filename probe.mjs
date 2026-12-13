import { chromium } from 'playwright';
const base = 'https://baithak-five-tau.vercel.app';
const room = 'pr-' + Math.random().toString(36).slice(2, 6);
const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'] });
const ctx = await browser.newContext({ permissions: ['camera','microphone'], viewport: { width: 1280, height: 800 } });
const page = await ctx.newPage();
await page.goto(`${base}/room/${room}?name=Aarush`, { waitUntil: 'networkidle' });
await page.waitForTimeout(3000);
await page.click('button[aria-label="Whiteboard"]');
await page.waitForTimeout(4000);
const info = await page.evaluate(() => {
  const all = [...document.querySelectorAll('*')];
  const deepest = all.filter((el) => (el.textContent || '').includes('Shapes') && ![...el.children].some((c) => (c.textContent || '').includes('Shapes')));
  const el = deepest[0];
  if (!el) return { found: false };
  const chain = [];
  let cur = el;
  for (let i = 0; i < 6 && cur; i++) { chain.push({ tag: cur.tagName, cls: String(cur.className).slice(0, 120) }); cur = cur.parentElement; }
  return { found: true, chain, text: el.textContent.slice(0, 120) };
});
console.log(JSON.stringify(info, null, 1).slice(0, 2500));
await browser.close();
