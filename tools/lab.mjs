// node tools/lab.mjs out.jpg "0,0.5,1" [w] [h] [cols] [jsBefore]
import { chromium } from 'playwright-core'; import { writeFileSync } from 'node:fs';
const [,, out, list, w = 1200, h = 720, cols = 2, js = ''] = process.argv;
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--no-proxy-server'] });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('console', m.text().slice(0, 400)); }); p.on('pageerror', e => console.log('ERR', e.message));
await p.goto('http://127.0.0.1:4650/lab'); await p.waitForFunction('window.ready', null, { timeout: 60000 });
if (js) await p.evaluate(js);
const shots = [], ms = [];
for (const s of list.split(',')) { await p.evaluate(v => window.shot(v), +s); ms.push((await p.evaluate(v => window.shot(v), +s) ?? 0).toFixed(0)); shots.push((await p.screenshot({ type: 'jpeg', quality: 92 })).toString('base64')); }
console.log('ms', ms.join(' '), await p.evaluate(() => { const g = R.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(e.UNMASKED_RENDERER_WEBGL) + ' tris ' + R.info.render.triangles + ' calls ' + R.info.render.calls; }));
const n = Math.min(+cols, shots.length), rows = Math.ceil(shots.length / n), sw = Math.round(1600 / n), sh = Math.round(sw * h / w);
const q = await b.newPage({ viewport: { width: sw * n, height: sh * rows } });
await q.setContent('<body style="margin:0;display:grid;grid-template-columns:repeat(' + n + ',' + sw + 'px)">' + shots.map(x => `<img style="width:${sw}px;height:${sh}px" src="data:image/jpeg;base64,${x}">`).join('')); await q.waitForTimeout(300);
await q.screenshot({ path: out, type: 'jpeg', quality: 88 }); await b.close();
