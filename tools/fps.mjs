// frame times while scrolling the whole 3D part at a steady pace. node tools/fps.mjs w h dpr [url]
import { chromium } from 'playwright-core';
const [, , w, h, dpr = 1, url = 'http://127.0.0.1:4650/'] = process.argv;
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--no-proxy-server'] });
const p = await (await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr })).newPage(); await p.goto(url, { waitUntil: 'load' });
await p.waitForFunction(() => document.documentElement.classList.contains('gl-on'), null, { timeout: 60000 });
console.log('GPU', await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'); return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL); }));
await p.waitForTimeout(3500);
const run = (from, to) => p.evaluate(([from, to]) => new Promise((ok) => {
  document.documentElement.style.scrollBehavior = 'auto'; const a = eval(from), z = eval(to), T = Math.abs(z - a) / innerHeight * 900, t0 = performance.now(), d = [], slow = []; let l = t0;
  const f = (n) => { d.push(n - l); if (n - l > 60) slow.push(Math.round(n - l) + '@' + Math.round(scrollY / innerHeight * 10) / 10); l = n; const k = Math.min(1, (n - t0) / T); scrollTo(0, a + (z - a) * k); k < 1 ? requestAnimationFrame(f) : (d.shift(), d.sort((x, y) => x - y), ok({ frames: d.length, avg: +(d.reduce((x, y) => x + y) / d.length).toFixed(1), p95: +d[(d.length * 0.95) | 0].toFixed(1), max: +d.at(-1).toFixed(1), slow: slow.slice(1).join(' ') })); };
  requestAnimationFrame(f);
}), [from, to]);
const top = (s) => `document.querySelector('${s}').getBoundingClientRect().top+scrollY`;
console.log('door  ', await run('0', 'innerHeight*4')); console.log('pins  ', await run(top('.steps'), top('.services'))); console.log('flat  ', await run(top('.services'), top('.final'))); console.log('door 2', await run('0', 'innerHeight*4'));
console.log('canvas', await p.evaluate(() => { const c = document.querySelector('canvas'); return c.width + 'x' + c.height; }));
await b.close();
