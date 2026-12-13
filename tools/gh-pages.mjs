// node tools/gh-pages.mjs dist tds-redesign
// The GitHub preview is served from /<repo>/ instead of /. Astro's `base` moves its own bundles; this moves the rest:
// files from public/ and the site's own links. The real site never runs this.
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs'; import { join } from 'node:path';
const [,, dir, repo] = process.argv, base = '/' + repo;
const pub = readdirSync('public').map((n) => n.replace(/[.]/g, '\\.')).join('|');
const asset = new RegExp(`(["'\`(=,\\s])/(?=(?:${pub})(?:["'\`/)\\s]))`, 'g'), link = new RegExp(`((?:href|src|action)=["']|url=)/(?!/|${repo}(?:[/"'#]))`, 'g');
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
let n = 0;
for (const f of walk(dir).filter((f) => /\.(html|css|js)$/.test(f))) {
  const a = readFileSync(f, 'utf8'); let b = a.replace(asset, (m, q) => { n++; return q + base + '/'; });
  if (f.endsWith('.html')) b = b.replace(link, (m, q) => { n++; return q + base + '/'; });
  if (b !== a) writeFileSync(f, b);
}
console.log(n + ' addresses moved under ' + base);
