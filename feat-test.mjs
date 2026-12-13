import { chromium } from 'playwright';
const base = 'https://baithak-five-tau.vercel.app';
const room = 'ft-' + Math.random().toString(36).slice(2, 6);
const browser = await chromium.launch({
  args: [
    '--use-fake-device-for-media-stream',
    '--use-fake-ui-for-media-stream',
    '--auto-select-desktop-capture-source=Entire screen',
    '--autoplay-policy=no-user-gesture-required',
  ],
});
async function join(name) {
  const ctx = await browser.newContext({ permissions: ['camera','microphone'], viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(String(e).slice(0, 150)));
  await page.goto(`${base}/room/${room}?name=${name}`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.body.innerText.includes('in the room'), null, { timeout: 30000 });
  return { page, errs };
}
const a = await join('Aarush');
const b = await join('Ankit');
await a.page.waitForTimeout(6000);
const before = await b.page.evaluate(() => [...document.querySelectorAll('video')].map(v => v.videoWidth));

// blur on A
await a.page.click('button[aria-label="Blur camera"]');
await a.page.waitForTimeout(4000);
const blurState = await a.page.evaluate(() => document.body.innerHTML.includes('Blur off'));
const afterBlur = await b.page.evaluate(() => [...document.querySelectorAll('video')].map(v => v.videoWidth));
await b.page.screenshot({ path: '/downloads/baithak-blur-remote.png' });

// screen share on A
await a.page.click('button[aria-label="Share screen"]');
await a.page.waitForTimeout(6000);
const presenting = await b.page.evaluate(() => document.body.innerText.includes('presenting'));
await b.page.screenshot({ path: '/downloads/baithak-share-remote.png' });

// fullscreen on A
await a.page.click('button[aria-label="Fullscreen"]');
await a.page.waitForTimeout(1500);
const fs = await a.page.evaluate(() => Boolean(document.fullscreenElement));

console.log(JSON.stringify({ room, before, afterBlur, blurState, presenting, fullscreen: fs, aErrs: a.errs, bErrs: b.errs }, null, 1));
await browser.close();
