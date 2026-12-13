import { chromium } from 'playwright';
const base = 'https://baithak-five-tau.vercel.app';
const room = 'ui-' + Math.random().toString(36).slice(2, 6);
const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required'] });

async function ctx(w, h, isMobile = false) {
  return browser.newContext({
    permissions: ['camera','microphone'],
    viewport: { width: w, height: h },
    isMobile,
    hasTouch: isMobile,
    deviceScaleFactor: 2,
  });
}
const errors = [];
const a = await ctx(1280, 800);
const pa = await a.newPage();
pa.on('pageerror', e => errors.push('A: ' + String(e).slice(0,160)));
await pa.goto(`${base}/room/${room}?name=Aarush`, { waitUntil: 'networkidle' });
await pa.waitForTimeout(5000);
await pa.screenshot({ path: '/downloads/baithak-ui-dark.png' });

// light mode
await pa.click('button[aria-label="Switch theme"]');
await pa.waitForTimeout(1200);
await pa.screenshot({ path: '/downloads/baithak-ui-light.png' });

// phone
const m = await ctx(390, 844, true);
const pm = await m.newPage();
pm.on('pageerror', e => errors.push('M: ' + String(e).slice(0,160)));
await pm.goto(`${base}/room/${room}?name=Mahima`, { waitUntil: 'networkidle' });
await pm.waitForTimeout(5000);
await pm.screenshot({ path: '/downloads/baithak-ui-phone.png' });
await pm.click('button[aria-label="Chat"]');
await pm.waitForTimeout(1500);
await pm.screenshot({ path: '/downloads/baithak-ui-phone-chat.png' });

// 360 wide
const m2 = await ctx(360, 780, true);
const pm2 = await m2.newPage();
await pm2.goto(`${base}/room/${room}?name=Sahil`, { waitUntil: 'networkidle' });
await pm2.waitForTimeout(4000);
await pm2.screenshot({ path: '/downloads/baithak-ui-phone360.png' });

const stats = await pa.evaluate(() => ({
  videos: [...document.querySelectorAll('video')].map(v => [v.videoWidth, v.videoHeight]),
  theme: document.documentElement.dataset.theme,
}));
console.log(JSON.stringify({ room, stats, errors }, null, 1));
await browser.close();
