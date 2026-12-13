// Scene 2: the same lock cut open. The key lifts five real pin stacks to the shear line.
import * as T from 'three';
import { studio, turned, rounded, radial, KEY, bitting, span, smooth, lerp } from './kit';

const SHEAR = 0.82, TOPB = 2.62, LEN = 3.15;
// REST: where the pin tips hang with no key (the height of the key's nose). DRIVER: long enough that every driver crosses the shear line then.
const REST = -0.1, DRIVER = 0.6;

class Helix extends T.Curve<T.Vector3> {
  constructor(public r: number, public turns: number) { super(); }
  getPoint(t: number, o = new T.Vector3()) { const a = t * this.turns * Math.PI * 2; return o.set(Math.cos(a) * this.r, t, Math.sin(a) * this.r); }
}

export function pinScene(renderer: T.WebGLRenderer, keyGeo: T.BufferGeometry, keyMat: T.MeshPhysicalMaterial) {
  const scene = new T.Scene();
  const env = studio(renderer, [0xf3eee6, 0xa39c90], [
    { p: [10, 16, 14], s: [16, 16], c: 0xffffff, i: 7 }, { p: [-18, 4, 10], s: [6, 26], c: 0xffffff, i: 5 },
    { p: [18, -2, 6], s: [5, 22], c: 0xfff0d8, i: 4 }, { p: [0, 2, 26], s: [5, 26], c: 0xffffff, i: 2.2 },
    { p: [2, -16, 6], s: [26, 6], c: 0x26324a, i: 1 }, { p: [-9, 0, 24], s: [5, 26], c: 0x1a2438, i: 1 },
  ], 0.01);
  scene.environment = env;
  const cam = new T.PerspectiveCamera(24, 1, 1, 200);
  // drawn with the key travelling +X, then mirrored so it arrives from the right edge of the screen
  const all = new T.Group(); all.position.set(LEN / 2, -0.75, 0); scene.add(all);
  const rig = new T.Group(); rig.scale.x = -1; all.add(rig);

  const black = new T.MeshPhysicalMaterial({ color: 0x1d232c, metalness: 0.5, roughness: 0.36 });
  const cut = new T.MeshPhysicalMaterial({ color: 0x2b3648, metalness: 0.7, roughness: 0.42 });
  const brass = new T.MeshPhysicalMaterial({ color: 0xe3b25f, metalness: 1, roughness: 0.27 });
  const brassIn = new T.MeshPhysicalMaterial({ color: 0x8d6428, metalness: 1, roughness: 0.5 });
  const steel = new T.MeshPhysicalMaterial({ color: 0xd9dee6, metalness: 1, roughness: 0.2 });
  const hollow = new T.MeshStandardMaterial({ color: 0x0c1017, roughness: 0.8, metalness: 0.2 });
  const mesh = (g: T.BufferGeometry, m: T.Material | T.Material[], p: T.Object3D = rig) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const solid = (pts: [number, number, number?][], depth: number, m: T.Material, bevel = 0.035) => {
    const g = new T.ExtrudeGeometry(new T.Shape(rounded(pts, 6)), { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 4, curveSegments: 8 });
    g.translate(0, 0, -depth - bevel); return mesh(g, [m, m]);
  };

  // housing, sliced down the middle: comb above the plug, cradle below
  const R = 0.128, w = R + 0.012, xs = KEY.cutX;
  const comb: [number, number, number?][] = [[-0.02, SHEAR + 0.015]];
  for (const x of xs) comb.push([x - w, SHEAR + 0.015], [x - w, TOPB], [x + w, TOPB], [x + w, SHEAR + 0.015]);
  comb.push([LEN + 0.12, SHEAR + 0.015], [LEN + 0.12, 3.02], [-0.02, 3.02, 0.22]);
  solid(comb, 1.25, cut, 0.014);
  solid([[-0.02, -SHEAR - 0.015], [LEN + 0.12, -SHEAR - 0.015], [LEN + 0.12, -1.42], [-0.02, -1.42, 0.22]], 1.25, cut);
  solid([[LEN + 0.14, -1.42], [LEN + 0.5, -1.42, 0.1], [LEN + 0.5, 3.02, 0.1], [LEN + 0.14, 3.02]], 1.25, black);
  // bores
  for (const x of xs) {
    const b = mesh(new T.CylinderGeometry(w, w, TOPB - 0.43, 24, 1, true, Math.PI / 2, Math.PI), hollow); (b.material as T.Material).side = T.DoubleSide; b.position.set(x, (TOPB + 0.43) / 2, 0.0);
    b.castShadow = false;
  }
  // plug
  const top: [number, number, number?][] = [[0, 0.44]];
  for (const x of xs) top.push([x - w, 0.44], [x - w, SHEAR], [x + w, SHEAR], [x + w, 0.44]);
  // split between the pins so the plug reads as one brass body with bores
  let from = 0.0; const plugG = new T.Group(); rig.add(plugG);
  const block = (a: number, b: number, y0: number, y1: number, d = 0.8) => { const g = new T.ExtrudeGeometry(new T.Shape(rounded([[a, y0], [b, y0], [b, y1], [a, y1]], 4)), { depth: d, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelOffset: -0.018, bevelSegments: 3 }); g.translate(0, 0, -d - 0.018); return mesh(g, brass, plugG); };
  for (const x of xs) { block(from, x - w, 0.44, SHEAR); from = x + w; }
  block(from, LEN, 0.44, SHEAR); block(0, LEN, -SHEAR, -0.44);
  const back = mesh(new T.PlaneGeometry(LEN, 0.9), brassIn, plugG); back.position.set(LEN / 2, 0, -0.13); back.castShadow = false;
  // the plug face is flush at x = 0: that is what the key's shoulder stops against
  block(LEN - 0.02, LEN + 0.1, -0.44, 0.44, 0.7);

  // pin stacks: brass key pin, steel driver, spring
  const springG = new T.TubeGeometry(new Helix(0.086, 7), 190, 0.017, 6, false);
  const stacks = xs.map((x, i) => {
    const len = SHEAR - KEY.root[i];
    const kp = mesh(turned([[0, 0], [0.05, 0.0, 0.02], [R - 0.012, 0.1, 0.03], [R - 0.012, len, 0.02], [0, len]], 32).rotateX(-Math.PI / 2), brass); kp.position.x = x;
    const dp = mesh(turned([[0, 0], [R - 0.012, 0, 0.025], [R - 0.012, DRIVER, 0.025], [0, DRIVER]], 32).rotateX(-Math.PI / 2), steel); dp.position.x = x;
    const sp = mesh(springG, steel); sp.position.x = x;
    return { x, len, kp, dp, sp, y: 0 };
  });
  const key = mesh(keyGeo, keyMat.clone(), all); key.rotation.y = Math.PI; const km = key.material as T.MeshPhysicalMaterial; km.onBeforeCompile = keyMat.onBeforeCompile; km.envMap = env; km.envMapIntensity = 1.05;

  // shear line
  const lineM = new T.MeshBasicMaterial({ color: 0xffb53a, transparent: true, opacity: 0, toneMapped: false });
  const line = new T.Mesh(new T.BoxGeometry(LEN + 0.5, 0.022, 0.02), lineM); line.position.set(LEN / 2 - 0.05, SHEAR + 0.008, 0.17); line.renderOrder = 4; rig.add(line);
  const halo = new T.Mesh(new T.PlaneGeometry(LEN + 2.2, 0.8), new T.MeshBasicMaterial({ map: radial([[0, 'rgba(255,190,80,.75)'], [0.5, 'rgba(255,180,70,.2)'], [1, 'rgba(255,180,70,0)']]), transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); halo.position.set(LEN / 2, SHEAR, 0.18); rig.add(halo);

  const sh = new T.Mesh(new T.PlaneGeometry(7.4, 2.2), new T.MeshBasicMaterial({ map: radial([[0, 'rgba(20,38,72,.42)'], [0.45, 'rgba(20,38,72,.2)'], [1, 'rgba(20,38,72,0)']]), transparent: true, depthWrite: false, toneMapped: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.set(LEN / 2, -1.62, -0.3); rig.add(sh);

  const sun = new T.DirectionalLight(0xfff4e0, 1.6); sun.position.set(4, 9, 9); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 2, far: 26 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4; scene.add(sun);

  /** t: 0 key outside … 1 all pins on the line. dy: how far the section is from its pinned place, px */
  function update(t: number, time: number, px: number, py: number, w0: number, h: number, dy = 0) {
    const tall = w0 / h < 0.9;
    // two short stops on the way in, one per step
    const k = t < 0.34 ? lerp(-3.75, -2.15, smooth(span(t, 0.04, 0.34))) : t < 0.66 ? lerp(-2.15, -0.95, smooth(span(t, 0.4, 0.66))) : lerp(-0.95, 0, smooth(span(t, 0.7, 0.94)));
    key.position.set(-k, Math.sin(k * 26) * (k > -2.5 && k < -0.02 ? 0.006 : 0), 0);
    let set = 1;
    for (const s of stacks) {
      let b = REST;
      for (const o of [-0.045, 0, 0.045]) b = Math.max(b, bitting(s.x - k + o));
      s.kp.position.y = b; const ktop = b + s.len; s.dp.position.y = ktop + 0.004;
      const y0 = s.dp.position.y + DRIVER; s.sp.position.y = y0; s.sp.scale.set(1, Math.max(0.1, TOPB - 0.02 - y0), 1);
      set *= 1 - span(Math.abs(b - KEY.root[xs.indexOf(s.x)]), 0.0, 0.03);
    }
    const on = smooth(span(t, 0.92, 0.985)) * set;
    lineM.opacity = on; (halo.material as T.MeshBasicMaterial).opacity = on;
    const az = 0.34 + px * 0.16 + Math.sin(time * 0.4) * 0.015, el = 0.2 - py * 0.1, vis = 2 * Math.tan((12 * Math.PI) / 180), d = Math.max(16.2, (tall ? (w0 < 640 ? 8.6 : 7.1) : 13) / (vis * (w0 / h)));
    cam.position.set(Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d); cam.lookAt(0, 0, 0);
    cam.aspect = w0 / h;
    cam.setViewOffset(w0, h, tall ? 0.155 * w0 : -0.145 * w0, (tall ? (w0 < 640 ? 0.235 : 0.2) * h : 0) - dy, w0, h);
  }
  return { scene, cam, update };
}
