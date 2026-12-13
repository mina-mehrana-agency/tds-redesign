// Simplifies a raw mesh (pos/nrm/idx) and packs it with meshopt into one small .bin
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptSimplifier as S, MeshoptEncoder as E } from 'meshoptimizer';
await S.ready; await E.ready;
const [,, src, out, target = '36000', err = '0.0012'] = process.argv;
const f32 = p => { const b = readFileSync(p); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); };
const pos = f32(src + '.pos').slice(), nrm = f32(src + '.nrm').slice();
const ib = readFileSync(src + '.idx'); let idx = new Uint32Array(ib.buffer, ib.byteOffset, ib.length / 4).slice();
const [simp, e] = S.simplifyWithAttributes(idx, pos, 3, nrm, 3, [0.35, 0.35, 0.35], null, +target * 3, +err, []);
idx = simp;
const [remap, count] = E.reorderMesh(idx, true, true);
const scale = 8 / 32767;
const vb = new ArrayBuffer(count * 12), i16 = new Int16Array(vb), i8 = new Int8Array(vb);
for (let i = 0; i < remap.length; i++) { const r = remap[i]; if (r === 0xffffffff) continue;
  for (let k = 0; k < 3; k++) { i16[r * 6 + k] = Math.round(pos[i * 3 + k] / scale); i8[r * 12 + 8 + k] = Math.round(nrm[i * 3 + k] * 127); } }
const ve = E.encodeVertexBuffer(new Uint8Array(vb), count, 12);
const ie = E.encodeIndexBuffer(new Uint8Array(idx.buffer, idx.byteOffset, idx.byteLength), idx.length, 4);
const head = new Uint32Array([count, idx.length, ve.length, ie.length]);
writeFileSync(out, Buffer.concat([Buffer.from(head.buffer), Buffer.from(ve), Buffer.from(ie)]));
console.log('tris', idx.length / 3, 'verts', count, 'err', e, 'bytes', 16 + ve.length + ie.length);
