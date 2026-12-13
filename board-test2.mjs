import { chromium } from 'playwright';
const base = 'https://baithak-five-tau.vercel.app';
const room = 'bk-' + Math.random().toString(36).slice(2, 6);
const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required'] });
async function join(name) {
  const ctx = await browser.newContext({ permissions: ['camera','microphone'], viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.goto(`${base}/room/${room}?name=${name}`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.body.innerText.includes('in the room'), null, { timeout: 30000 });
  return page;
}
const a = await join('Aarush');
const b = await join('Ankit');
await a.waitForTimeout(4000);

await a.click('button[aria-label="Whiteboard"]');
await a.waitForTimeout(3000);
const probe = await a.evaluate(() => {
  const classes = [...document.querySelectorAll('[class*="welcome" i]')].map(e => e.className).slice(0, 6);
  return { welcome: classes, canvasCount: document.querySelectorAll('canvas').length };
});
// try to dismiss the overlay with Escape, then draw
await a.keyboard.press('Escape');
await a.waitForTimeout(500);
const box = await a.locator('.excalidraw').first().boundingBox();
// pick the rectangle tool from the toolbar, the way a person would
await a.mouse.click(box.x + 400, box.y + 300);
await a.waitForTimeout(200);
await a.keyboard.press('2');
await a.waitForTimeout(400);
await a.mouse.move(box.x + 200, box.y + 160);
await a.mouse.down();
await a.waitForTimeout(120);
await a.mouse.move(box.x + 420, box.y + 320, { steps: 18 });
await a.waitForTimeout(120);
await a.mouse.up();
await a.waitForTimeout(2500);
await a.waitForTimeout(3000);
await a.screenshot({ path: '/downloads/baithak-board3-a.png' });

await b.click('button[aria-label="Whiteboard"]');
await b.waitForTimeout(5000);
await b.screenshot({ path: '/downloads/baithak-board3-b.png' });
console.log(JSON.stringify({ room, probe }, null, 1));
await browser.close();
