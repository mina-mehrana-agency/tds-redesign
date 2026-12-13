// Renders the still pictures the page paints before (or instead of) WebGL.
import { chromium } from 'playwright-core'; import { writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process';
const tmp = process.argv[2];
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--no-proxy-server'] });
const jobs = [['hero-wide', 2400, 1000, 'shot(0)'], ['hero-tall', 900, 1200, 'shot(0)'], ['lock-wide', 2000, 1000, 'shot(2.4)'], ['lock-tall', 900, 1500, 'shot(2.4)'], ['pins', 1600, 900, 'shotB(1)', 1], ['key', 700, 1100, 'shotK()', 1]];
for (const [n, w, h, js, alpha] of jobs) {
  const p = await b.newPage({ viewport: { width: w, height: h } }); await p.goto('http://127.0.0.1:4650/lab' + (alpha ? '?alpha' : '')); await p.waitForFunction('window.ready', null, { timeout: 60000 });
  await p.evaluate(js); const d = await p.evaluate(() => document.getElementById('c').toDataURL('image/png')); writeFileSync(`${tmp}/${n}.png`, Buffer.from(d.split(',')[1], 'base64')); await p.close();
}
await b.close();
