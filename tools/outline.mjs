// compares H1–H6 of the live page (saved html) with the local one
import { chromium } from 'playwright-core'; import { readFileSync } from 'node:fs';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--no-proxy-server'] });
const p = await b.newPage({ javaScriptEnabled: true }); const get = () => p.evaluate(() => [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((h) => h.tagName + ' ' + h.textContent.replace(/\s+/g, ' ').trim()));
const raw = readFileSync(process.argv[2], 'utf8').replace(/<script[\s\S]*?<\/script>/g, ''); await p.setContent(raw, { waitUntil: 'domcontentloaded' }); const live = await get();
await p.goto('http://127.0.0.1:4650/'); const mine = await get(); console.log(live.length, mine.length);
live.forEach((h, i) => h !== mine[i] && console.log('DIFF', i, '|', h, '|', mine[i])); console.log(JSON.stringify(live) === JSON.stringify(mine) ? 'SAME' : 'not same');
const l = await p.evaluate(() => [...document.images].filter((i) => !i.hasAttribute('alt')).length); console.log('img without alt', l);
const ids = await p.evaluate(() => [...document.querySelectorAll('a[href^="#"],a[href^="/#"]')].map((a) => a.getAttribute('href').replace('/', '')).filter((h) => h.length > 1 && !document.querySelector(h))); console.log('dead anchors', ids);
console.log('links', await p.evaluate(() => [...new Set([...document.querySelectorAll('a')].map((a) => a.getAttribute('href')))].join(' ')));
await b.close();
