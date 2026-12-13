// City outlines (OpenStreetMap) -> projected SVG paths in src/lib/cities.json
import { readFileSync, writeFileSync } from 'node:fs';
const dir = process.argv[2], K = 1000 / 0.56, lon0 = -123.27, lat0 = 49.41, c = Math.cos((49.28 * Math.PI) / 180);
const P = ([x, y]) => [(x - lon0) * K * c * 1.62, (lat0 - y) * K * 1.62];
const out = {};
for (const [file, id] of [['Coquitlam', 'Coquitlam'], ['Burnaby', 'Burnaby'], ['Port_Moody', 'Port Moody'], ['Port_Coquitlam', 'Port Coquitlam'], ['Vancouver', 'Vancouver'], ['District_of_North_Vancouver', 'North Vancouver District'], ['City_of_North_Vancouver', 'North Vancouver'], ['New_Westminster', 'New Westminster']]) {
  const g = JSON.parse(readFileSync(`${dir}/${file}.json`, 'utf8')).find(x => x.geojson.type === 'Polygon');
  const r = g.geojson.coordinates[0].map(P), b = [Math.min(...r.map(p => p[0])), Math.min(...r.map(p => p[1])), Math.max(...r.map(p => p[0])), Math.max(...r.map(p => p[1]))];
  out[id] = { d: 'M' + r.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L') + 'Z', b: b.map(Math.round), c: P([+g.lon, +g.lat]).map(Math.round) };
}
out._home = P([-122.8905, 49.2646]).map(Math.round);
writeFileSync('src/lib/cities.json', JSON.stringify(out)); for (const k in out) console.log(k, out[k].b ?? out[k], out[k].c ?? '');
