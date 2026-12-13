// numbers behind the cutaway: what each pin does with no key, on the way in, and with the key home
import { readFileSync } from 'node:fs';
const t = readFileSync('src/scripts/scene/kit.ts', 'utf8'), KEY = eval('(' + t.match(/export const KEY = (\{[\s\S]*?\});/)[1] + ')');
const bit = eval('(' + t.match(/export function (bitting\(x: number\) \{[\s\S]*?\n\})/)[1].replace('bitting(x: number)', 'function(x)') + ')');
const p = readFileSync('src/scripts/scene/pins.ts', 'utf8'), SHEAR = +p.match(/SHEAR = ([\d.]+)/)[1], REST = +(p.match(/let b = (-[\d.]+)/)?.[1] ?? p.match(/REST = (-[\d.]+)/)[1]), DRV = +(p.match(/DRIVER = ([\d.]+)/)?.[1] ?? 0.5);
for (const [n, k] of [['no key', -3.75], ['step 1 stop', -2.15], ['step 2 stop', -0.95], ['home', 0]]) console.log(n.padEnd(12), KEY.cutX.map((x, i) => { let b = REST; for (const o of [-0.045, 0, 0.045]) b = Math.max(b, bit(x - k + o)); const len = SHEAR - KEY.root[i], kt = b + len, dt = kt + DRV; const st = Math.abs(kt - SHEAR) < 0.006 ? 'CLEAR' : kt < SHEAR && dt > SHEAR ? 'driver blocks ' + (dt - SHEAR).toFixed(3) : kt > SHEAR ? 'key pin blocks ' + (kt - SHEAR).toFixed(3) : 'NOT BLOCKED'; return st; }).join(' | '));
