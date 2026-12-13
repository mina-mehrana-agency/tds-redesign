// node tools/shot.mjs outDir w h "name@scroll@js,..." [flags: nojs,reduced,touch]
// scroll: 120vh | #id | #id+0.5 (screens) | pixels.  In js write ;; for a comma.
import { chromium } from 'playwright-core';
const [, , dir, w, h, list, flags = ''] = process.argv;
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--no-proxy-server'] });
const c = await b.newContext({ viewport: { width: +w, height: +h }, isMobile: flags.includes('touch'), hasTouch: flags.includes('touch'), javaScriptEnabled: !flags.includes('nojs'), reducedMotion: flags.includes('reduced') ? 'reduce' : 'no-preference' });
const p = await c.newPage();
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 300)));
p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('response', (r) => r.status() >= 400 && console.log(r.status(), r.url()));
await p.goto(process.env.URL || 'http://127.0.0.1:4650/', { waitUntil: 'load' });
if (!flags.includes('nojs') && !flags.includes('reduced')) await p.waitForFunction(() => document.documentElement.classList.contains('gl-on'), null, { timeout: 60000 }).catch(() => console.log('no gl-on'));
await p.waitForTimeout(900);
for (const it of list.split(',')) {
  const [n, at, js] = it.split('@');
  await p.evaluate((a) => {
    document.documentElement.style.scrollBehavior = 'auto';
    let y = +a;
    if (a.endsWith('vh')) y = (parseFloat(a) * innerHeight) / 100;
    else if (/^[#.]/.test(a)) { const [s, o] = a.split('+'); y = document.querySelector(s).getBoundingClientRect().top + scrollY + (+o || 0) * innerHeight; }
    scrollTo(0, y);
  }, at);
  await p.waitForTimeout(1400);
  if (js) { await p.evaluate(js.replaceAll(';;', ',')); await p.waitForTimeout(1500); }
  await p.screenshot({ path: `${dir}/${n}.jpg`, type: 'jpeg', quality: 86 });
}
console.log(JSON.stringify(await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, H: document.documentElement.scrollHeight }))));
await b.close();
