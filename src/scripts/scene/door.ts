// The front door from Trusted Door Solution's own job photo: white panelled door,
// square-rosette lever above a round matte black deadbolt with a brass plug.
import * as T from 'three';
import { turned, rounded, keyway, radial, paint } from './kit';

const HINGE = -85, EDGE = 5.9, BOTTOM = -100, TOPY = 113;

function quadStrip(rows: { p: [number, number, number]; n: [number, number, number]; ao: number }[][]) {
  const pos: number[] = [], nrm: number[] = [], col: number[] = [], uv: number[] = [], idx: number[] = [];
  const w = rows[0].length;
  rows.forEach((r) => r.forEach((q) => { pos.push(...q.p); nrm.push(...q.n); col.push(q.ao, q.ao, q.ao); uv.push(q.p[0] / 5, q.p[1] / 5); }));
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < w - 1; i++) {
    const a = j * w + i, b = a + 1, c = a + w, d = c + 1;
    // wind each quad to match the normal it was given
    const at = (k: number) => new T.Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
    const fn = at(c).sub(at(a)).cross(at(b).sub(at(a))), out = fn.x * (nrm[a * 3] + nrm[d * 3]) + fn.y * (nrm[a * 3 + 1] + nrm[d * 3 + 1]) + fn.z * (nrm[a * 3 + 2] + nrm[d * 3 + 2]);
    out >= 0 ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
/** Raised-and-fielded panel: an ogee moulding mitred round a rectangle. */
function panel(x0: number, y0: number, x1: number, y1: number) {
  const prof = rounded([[0, 0, 0], [0.25, 0, 0.18], [0.6, -0.42, 0.25], [1.1, -0.5, 0.3], [1.75, -1.15, 0.35], [2.7, -1.2, 0.3], [5.4, -0.42, 0.3], [5.9, -0.4, 0]], 5);
  const pts = prof.map((p, i) => {
    const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)];
    const t = new T.Vector2().subVectors(b, a).normalize();
    return { d: p.x, z: p.y, nd: -t.y, nz: t.x, ao: T.MathUtils.lerp(1, 0.55, T.MathUtils.smoothstep(-p.y, 0.1, 1.15)) };
  });
  const g = new T.Group(), geos: T.BufferGeometry[] = [];
  const sides: [number, number, number, number, number, number][] = [[x0, y0, x1, y0, 0, 1], [x1, y0, x1, y1, -1, 0], [x1, y1, x0, y1, 0, -1], [x0, y1, x0, y0, 1, 0]];
  for (const [ax, ay, bx, by, ix, iy] of sides) {
    const L = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / L, dy = (by - ay) / L;
    geos.push(quadStrip(pts.map((p) => [[ax + dx * p.d + ix * p.d, ay + dy * p.d + iy * p.d], [bx - dx * p.d + ix * p.d, by - dy * p.d + iy * p.d]].map(([x, y]) => ({ p: [x, y, p.z] as [number, number, number], n: [ix * p.nd, iy * p.nd, p.nz] as [number, number, number], ao: p.ao })))));
  }
  const e = 5.9;
  geos.push(flat(x0 + e, y0 + e, x1 - e, y1 - e, -0.4));
  return { geos, g };
}
function flat(x0: number, y0: number, x1: number, y1: number, z: number, ao = 1) {
  const q = (x: number, y: number) => ({ p: [x, y, z] as [number, number, number], n: [0, 0, 1] as [number, number, number], ao });
  return quadStrip([[q(x0, y0), q(x1, y0)], [q(x0, y1), q(x1, y1)]].reverse());
}

export function buildDoor() {
  const root = new T.Group();
  const stipple = paint(256, 0.16);
  const white = new T.MeshStandardMaterial({ color: 0xdfe4ec, roughness: 0.5, normalMap: stipple, normalScale: new T.Vector2(0.5, 0.5), vertexColors: true, side: T.DoubleSide });
  const black = new T.MeshPhysicalMaterial({ color: 0x1b1e22, metalness: 0.4, roughness: 0.37, envMapIntensity: 1 });
  const blackFace = new T.MeshPhysicalMaterial({ color: 0x121417, metalness: 0.35, roughness: 0.44 });
  const brass = new T.MeshPhysicalMaterial({ color: 0xe6b767, metalness: 1, roughness: 0.26 });
  const dark = new T.MeshStandardMaterial({ color: 0x1c1409, roughness: 0.8, metalness: 0.3 });
  const steel = new T.MeshStandardMaterial({ color: 0xb9bec6, metalness: 1, roughness: 0.32 });

  // ---- slab, hung on its hinge so it can swing
  const hinge = new T.Group(); hinge.position.set(HINGE, 0, 0); root.add(hinge);
  const slab = new T.Group(); slab.position.x = -HINGE; hinge.add(slab);
  const stile = 15, mid = (HINGE + EDGE) / 2, half = 5.2;
  const cols: [number, number][] = [[HINGE + stile, mid - half], [mid + half, EDGE - stile]];
  const rows: [number, number][] = [[BOTTOM + 22, -0.6], [20, 78], [88, TOPY - 13]];
  const add = (g: T.BufferGeometry, m: T.Material, p: T.Object3D = slab) => { const o = new T.Mesh(g, m); o.receiveShadow = true; p.add(o); return o; };
  const xs = [HINGE, cols[0][0], cols[0][1], cols[1][0], cols[1][1], EDGE - 0.12], ys = [BOTTOM, rows[0][0], rows[0][1], rows[1][0], rows[1][1], rows[2][0], rows[2][1], TOPY];
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
    if (i % 2 === 1 && j % 2 === 1) panel(xs[i], ys[j], xs[i + 1], ys[j + 1]).geos.forEach((g) => add(g, white));
    else add(flat(xs[i], ys[j], xs[i + 1], ys[j + 1], 0), white);
  }
  // eased edge and the door's thickness
  const edge = rounded([[EDGE - 0.12, 0, 0], [EDGE, 0, 0.11], [EDGE, -4.4, 0.11], [EDGE - 0.12, -4.4, 0]], 5);
  add(quadStrip(edge.map((p, i) => { const a = edge[Math.max(0, i - 1)], b = edge[Math.min(edge.length - 1, i + 1)], t = new T.Vector2().subVectors(b, a).normalize(); return [BOTTOM, TOPY].map((y) => ({ p: [p.x, y, p.y] as [number, number, number], n: [-t.y, 0, t.x] as [number, number, number], ao: 1 })); })), white);
  const plate = add(new T.BoxGeometry(0.16, 5.6, 2.5), steel); plate.position.set(EDGE - 0.02, 0, -2.2);
  const bolt = add(new T.BoxGeometry(2.4, 2.2, 1.5), steel); bolt.position.set(EDGE + 1.0, 0, -2.2);

  // ---- soft contact shade where the hardware meets the paint
  const shade = (size: number, x: number, y: number, sq = false) => {
    const t = radial(sq ? [[0, 'rgba(6,12,26,.8)'], [0.7, 'rgba(6,12,26,.0)'], [1, 'rgba(6,12,26,0)']] : [[0, 'rgba(6,12,26,.9)'], [0.8, 'rgba(6,12,26,.85)'], [0.86, 'rgba(6,12,26,.35)'], [1, 'rgba(6,12,26,0)']]);
    const m = new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.position.set(x, y, 0.02); slab.add(m);
  };
  shade(7.3, -0.22, -0.34);

  // ---- deadbolt
  const lock = new T.Group(); slab.add(lock);
  const cast = (o: T.Mesh) => { o.castShadow = o.receiveShadow = true; return o; };
  cast(add(turned([[3.2, 0], [3.22, 0.22, 0.1], [2.32, 1.72, 0.16], [2.16, 1.74, 0.06], [2.12, 1.5]]), black, lock));
  cast(add(turned([[2.1, 1.2], [2.1, 1.86, 0.1], [0.9, 1.86, 0.05], [0.88, 1.5]]), blackFace, lock));
  // fine machined line round the guard
  cast(add(new T.TorusGeometry(1.72, 0.018, 8, 96), new T.MeshStandardMaterial({ color: 0x08090a, roughness: 0.7 }), lock)).position.z = 1.86;
  const plug = new T.Group(); lock.add(plug);
  const face = new T.Shape(); face.absarc(0, 0, 0.82, 0, Math.PI * 2, false);
  const hole = new T.Path(keyway().reverse()); face.holes.push(hole);
  const pf = cast(add(new T.ExtrudeGeometry(face, { depth: 1.2, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 4, curveSegments: 72 }), brass, plug));
  pf.position.z = 0.66;
  const ring = cast(add(new T.TorusGeometry(0.6, 0.012, 8, 72), new T.MeshStandardMaterial({ color: 0x7a5521, metalness: 1, roughness: 0.5 }), plug)); ring.position.z = 1.9;
  add(new T.CircleGeometry(0.5, 24), dark, plug).position.z = 0.7;

  // ---- lever on a square rosette
  const lever = new T.Group(); lever.position.set(0.1, 8.75, 0); slab.add(lever);
  const sq = new T.Shape(); const a = 3.22; sq.moveTo(-a, -a); sq.lineTo(a, -a); sq.lineTo(a, a); sq.lineTo(-a, a); sq.closePath();
  const ros = cast(add(new T.ExtrudeGeometry(sq, { depth: 0.72, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 5 }), black, lever)); ros.position.z = 0;
  const arm = new T.Group(); lever.add(arm);
  cast(add(turned([[1.25, 0.7], [1.25, 1.05, 0.12], [0.98, 1.1, 0.08], [0.98, 3.2]]), black, arm));
  const L = new T.Shape(rounded([[1.02, 1.9, 0], [1.02, 4.55, 1.15], [-12.2, 5.0, 0.35], [-12.45, 3.75, 0.3], [-1.02, 3.35, 0.7], [-1.02, 1.9, 0]], 10));
  const armG = new T.ExtrudeGeometry(L, { depth: 1.9, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.17, bevelSegments: 6, curveSegments: 12 });
  // profile is drawn in X/Z as seen from above, then stood up along Y
  armG.rotateX(Math.PI / 2); armG.translate(0, 0.95, 0);
  cast(add(armG, black, arm));

  // ---- frame, casing and siding
  const trim = white.clone(); trim.color.set(0xe4e8ef);
  const frame = new T.Group(); root.add(frame);
  const g = 0.32;
  const jamb = (x: number, dir: number) => {
    const pr = rounded([[0, -14, 0], [0, -0.7, 0.2], [0.5, -0.7, 0], [0.5, 1.1, 0.25], [1.6, 1.5, 0.3], [2.4, 1.1, 0.25], [7.6, 1.5, 0.3], [8.4, 1.9, 0.3], [9.2, 1.9, 0.2], [9.2, -0.4, 0]], 5);
    const o = add(quadStrip(pr.map((p, i) => { const a0 = pr[Math.max(0, i - 1)], b0 = pr[Math.min(pr.length - 1, i + 1)], t = new T.Vector2().subVectors(b0, a0).normalize(); return [BOTTOM, TOPY + 10].map((y) => ({ p: [x + dir * p.x, y, p.y] as [number, number, number], n: [-t.y * dir, 0, t.x] as [number, number, number], ao: p.y < -0.5 ? 0.6 : 1 })); })), trim, frame); o.castShadow = true;
  };
  jamb(EDGE + g, 1); jamb(HINGE - g, -1);
  const head = add(new T.BoxGeometry(EDGE - HINGE + 2 * g + 18.4, 9, 2.2), trim, frame); head.geometry.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(72).fill(1), 3)); head.position.set(mid, TOPY + 5, 0.4);
  const strike = add(new T.BoxGeometry(0.1, 5.6, 2.6), steel, frame); strike.position.set(EDGE + g - 0.02, 0, -2.2);
  const boards: { p: [number, number, number]; n: [number, number, number]; ao: number }[][] = [];
  const wall = new T.MeshStandardMaterial({ color: 0x41587f, roughness: 0.72, vertexColors: true, normalMap: stipple, normalScale: new T.Vector2(0.35, 0.35), side: T.DoubleSide });
  for (let y = BOTTOM; y < TOPY + 40; y += 12.5) {
    const row = (yy: number, z: number, ny: number, nz: number, ao: number) => boards.push([EDGE + 9, EDGE + 190].map((x) => ({ p: [x, yy, z], n: [0, ny, nz], ao })));
    row(y, 1.15, 0.07, 1, 1); row(y + 12.3, 0.2, 0.07, 1, 0.82); row(y + 12.3, 0.2, -1, 0.2, 0.2); row(y + 12.5, 1.15, -1, 0.2, 0.35);
  }
  const right = add(quadStrip(boards), wall, frame);
  const left = right.clone(); left.position.x = -(EDGE + 190 - HINGE + 9); frame.add(left);
  return { root, hinge, plug, arm, bolt, lock, mats: { white, trim, wall, black, blackFace, brass, steel } };
}
