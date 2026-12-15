// Scene 1: the key, the porch at night, and the door it opens.
import * as T from 'three';
import { studio, radial, span, smooth, easeInOut, easeOut, lerp, bitting, KEY } from './kit';
import { buildDoor } from './door';

export const PAGE = 0xf2f5fa; // the colour of the rest of the page: what the open door lets out
const NIGHT = 0x0a1730;
const FOV = 28;
const PLUG_Z = 1.9;

type Pose = { p: T.Vector3; q: T.Quaternion };
const pose = (p: [number, number, number], e: [number, number, number], order: T.EulerOrder = 'YXZ'): Pose => ({ p: new T.Vector3(...p), q: new T.Quaternion().setFromEuler(new T.Euler(e[0], e[1], e[2], order)) });

export function nightScene(renderer: T.WebGLRenderer, keyGeo: T.BufferGeometry, keyMat: T.Material) {
  const scene = new T.Scene();
  scene.background = new T.Color(NIGHT);
  scene.fog = new T.Fog(NIGHT, 30, 150);
  scene.environment = studio(renderer, [0x16305e, 0x05080f], [
    { p: [16, 14, 10], s: [13, 13], c: 0xffd9a3, i: 13 },      // porch lamp
    { p: [-18, 10, 8], s: [5, 26], c: 0x9dc0ff, i: 5 },        // tall cool window
    { p: [0, 24, -4], s: [26, 4], c: 0xfff1dc, i: 7 },
    { p: [4, -6, 22], s: [20, 1.2], c: 0xffe7c4, i: 5 },
    { p: [-8, 3, 24], s: [2.4, 12], c: 0xffffff, i: 4.5 },
    { p: [14, -12, -10], s: [14, 5], c: 0x3f6ac0, i: 3 },
    { p: [-14, -14, -6], s: [10, 4], c: 0xffb866, i: 2.2 },
    { p: [-6, 2, 30], s: [34, 30], c: 0x9db4dd, i: 0.42 },
  ], 0.012);
  // the key carries its own, brighter light map so it reads as metal from the first frame
  const keyEnv = studio(renderer, [0x2c4270, 0x0a101c], [
    { p: [15, 13, 13], s: [15, 15], c: 0xffe3b8, i: 10 },
    { p: [-17, 5, 12], s: [6, 26], c: 0xbcd3ff, i: 5 },
    { p: [0, 22, 2], s: [30, 7], c: 0xfff4e2, i: 8 },
    { p: [3, 1, 26], s: [7, 22], c: 0xffe2ba, i: 2.3 },
    { p: [-9, -4, 24], s: [4, 20], c: 0xffd9a6, i: 1.5 },
    { p: [12, -13, 12], s: [16, 4], c: 0xffc987, i: 5 },
    { p: [-12, -14, -4], s: [14, 8], c: 0x6f94e2, i: 2.6 },
    { p: [20, 3, -9], s: [12, 16], c: 0xffdca6, i: 2.4 },
  ], 0.008);
  (keyMat as T.MeshPhysicalMaterial).envMap = keyEnv;
  const cam = new T.PerspectiveCamera(FOV, 1, 1, 600);

  const door = buildDoor(); scene.add(door.root); door.mats.brass.envMap = keyEnv;
  // own light maps, so each material's share of the sky can be dimmed on its own
  for (const m of Object.values(door.mats)) m.envMap ??= scene.environment;
  const key = new T.Group(); scene.add(key);
  const km = new T.Mesh(keyGeo, keyMat); km.castShadow = true; km.receiveShadow = true; key.add(km);

  // porch lamp
  const porch = new T.SpotLight(0xffd09a, 0, 170, 0.25, 1, 1.6);
  porch.position.set(17, 36, 40); porch.target.position.set(-1.5, 1.5, 0); scene.add(porch, porch.target);
  porch.castShadow = true; porch.shadow.mapSize.set(2048, 2048); porch.shadow.camera.near = 20; porch.shadow.camera.far = 90;
  porch.shadow.bias = -0.0006; porch.shadow.normalBias = 0.03; porch.shadow.radius = 5;
  const moon = new T.DirectionalLight(0x7fa6ff, 0.5); moon.position.set(-40, 26, 50); scene.add(moon);

  // the lit house behind the door
  const inside = new T.Group(); inside.position.set(-39.5, 6, 0); scene.add(inside);
  const room = new T.Mesh(new T.PlaneGeometry(420, 420), new T.MeshBasicMaterial({ color: PAGE, fog: false, toneMapped: false })); room.position.z = -70; inside.add(room);
  const warm = new T.Mesh(new T.PlaneGeometry(260, 260), new T.MeshBasicMaterial({ map: radial([[0, 'rgba(255,214,140,0)'], [0.35, 'rgba(255,205,130,.0)'], [0.75, 'rgba(255,196,112,.75)'], [1, 'rgba(255,190,100,.9)']]), transparent: true, fog: false, toneMapped: false, depthWrite: false })); warm.position.z = -69; inside.add(warm);
  const spill = new T.PointLight(0xffdca8, 0, 260, 1.1); spill.position.set(-30, 10, -26); scene.add(spill);
  const glowT = radial([[0, 'rgba(255,236,205,.95)'], [0.25, 'rgba(255,222,170,.42)'], [0.6, 'rgba(255,205,140,.1)'], [1, 'rgba(255,200,130,0)']]);
  const glow = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: glowT, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); glow.renderOrder = 5; scene.add(glow);

  // dust in the lamp light
  const N = 90, dp = new Float32Array(N * 3); for (let i = 0; i < N; i++) { dp[i * 3] = (Math.random() - 0.4) * 46; dp[i * 3 + 1] = (Math.random() - 0.4) * 34; dp[i * 3 + 2] = 4 + Math.random() * 56; }
  const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(dp, 3));
  const dust = new T.Points(dg, new T.PointsMaterial({ size: 0.26, map: radial([[0, 'rgba(255,226,180,.9)'], [1, 'rgba(255,226,180,0)']], 64), transparent: true, opacity: 0.32, depthWrite: false, blending: T.AdditiveBlending })); scene.add(dust);

  // ---- choreography
  const rest = pose([0, 0, PLUG_Z], [0, Math.PI / 2, 0]); // key axis points into the door, cuts up
  const K = {
    hero: pose([-14.5, -7.2, 52], [0.0, 0, 0]),
    mid: pose([5.4, 4.6, 27], [-0.15, 0.95, -0.42]),
    ready: { p: new T.Vector3(0, 0, PLUG_Z + KEY.tip + 2.6), q: rest.q.clone() },
  };
  // hanging, blade down and to the left, turned enough to show its thickness
  K.hero.q.setFromEuler(new T.Euler(0.16, -0.5, -Math.PI / 2 - 0.42, 'XYZ'));
  // on a phone it lies across the space above the headline
  const heroTall = new T.Quaternion().setFromEuler(new T.Euler(0.3, -0.34, -Math.PI / 2 - 1.02, 'XYZ'));
  const tgt = new T.Vector3(), off = new T.Vector3(), v = new T.Vector3(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), tw = new T.Quaternion(), X = new T.Vector3(1, 0, 0), e1 = new T.Euler();

  type View = { t: [number, number, number]; az: number; el: number; d: number; sx: number; sy: number };
  const mix = (a: View, b: View, k: number): View => ({ t: [0, 1, 2].map((i) => lerp(a.t[i], b.t[i], k)) as [number, number, number], az: lerp(a.az, b.az, k), el: lerp(a.el, b.el, k), d: lerp(a.d, b.d, k), sx: lerp(a.sx, b.sx, k), sy: lerp(a.sy, b.sy, k) });

  // upright screens: fit the lock between the header and the form, whatever height the form has
  const LOCK = 6.44, TAN = 2 * Math.tan((FOV * Math.PI) / 360);
  const fit = (a: View, h: number, [top, bottom]: [number, number], part: number): View => {
    const d = Math.max(a.d, (LOCK * h) / (TAN * part * (bottom - top)));
    const x = -a.t[0], y = -a.t[1], z = 1 - a.t[2], sa = Math.sin(a.az), ca = Math.cos(a.az), se = Math.sin(a.el), ce = Math.cos(a.el);
    const up = -x * sa * se + y * ce - z * ca * se, depth = d - (x * sa * ce + y * se + z * ca * ce);
    return { ...a, d, sy: ((top + bottom) / 2 - h / 2) / h + up / depth / TAN };
  };

  /** s: scroll in screens. 0–1 hero, then the lock. px/py: pointer −1..1 */
  function update(s: number, time: number, px: number, py: number, w: number, h: number, band?: [number, number]) {
    const tall = w / h < 0.9;
    const V: Record<string, View> = tall ? {
      hero: { t: [-14.5, -7.2, 52], az: 0.02, el: 0.02, d: 25, sx: 0, sy: -0.25 },
      look: { t: [0.5, 2.6, 2.2], az: 0.6, el: 0.2, d: 46, sx: -0.02, sy: w < 640 ? -0.33 : -0.22 },
      turn: { t: [0.5, 1.8, 2.2], az: 0.42, el: 0.26, d: 40, sx: -0.02, sy: w < 640 ? -0.32 : -0.21 },
      wide: { t: [-16, 3, 0], az: 0.0, el: 0.02, d: 190, sx: 0, sy: 0 },
      thru: { t: [-39.5, 4, -30], az: 0.0, el: 0.0, d: 34, sx: 0, sy: 0 },
    } : {
      hero: { t: [-14.5, -7.2, 52], az: 0.04, el: 0.02, d: 15.2, sx: 0.2, sy: 0.0 },
      look: { t: [0.4, 1.0, 4.2], az: 0.86, el: 0.22, d: 27, sx: 0.15, sy: 0.02 },
      turn: { t: [0.4, 0.9, 2.6], az: 0.6, el: 0.36, d: 23, sx: 0.17, sy: 0.02 },
      wide: { t: [-39.5, 4, 0], az: 0.06, el: 0.03, d: 165, sx: 0, sy: 0 },
      thru: { t: [-39.5, 4, -30], az: 0.0, el: 0.0, d: 34, sx: 0, sy: 0 },
    };
    if (tall && band) { V.look = fit(V.look, h, band, 0.8); V.turn = fit(V.turn, h, band, 0.88); }
    const fly = easeInOut(span(s, 0.04, 1.0));
    const ins = span(s, 1.12, 1.95), turn = easeInOut(span(s, 2.02, 2.5));
    const dip = smooth(span(s, 2.5, 2.68)) * (1 - smooth(span(s, 2.95, 3.2)));
    const open = easeInOut(span(s, 2.62, 3.75)), push = smooth(span(s, 3.2, 4.0));

    // camera
    let c = mix(V.hero, V.look, fly);
    c = mix(c, V.turn, smooth(span(s, 1.5, 2.3)));
    c = mix(c, V.wide, easeInOut(span(s, 2.5, 3.35)));
    c = mix(c, V.thru, push * push);
    const sway = (1 - open) * 0.05;
    const az = c.az + px * sway, el = c.el - py * sway * 0.7;
    tgt.set(...c.t);
    off.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(c.d);
    cam.position.copy(tgt).add(off); cam.lookAt(tgt);
    cam.fov = FOV; cam.aspect = w / h;
    cam.setViewOffset(w, h, -c.sx * w, -c.sy * h, w, h);

    // key: hangs, swings down in front of the keyway, goes in, turns
    const idle = 1 - smooth(span(s, 0.02, 0.5));
    const u = fly;
    v.copy(K.hero.p).multiplyScalar((1 - u) * (1 - u)).addScaledVector(K.mid.p, 2 * u * (1 - u)).addScaledVector(K.ready.p, u * u);
    key.position.copy(v);
    q1.copy(tall ? heroTall : K.hero.q);
    e1.set(Math.sin(time * 0.7) * 0.035 + py * 0.2, Math.sin(time * 0.5) * 0.11 + px * 0.42, Math.sin(time * 0.6 + 1) * 0.03);
    q2.setFromEuler(e1); tw.identity().slerp(q2, idle); q1.premultiply(tw);
    key.position.y += Math.sin(time * 0.9) * 0.09 * idle;
    key.quaternion.copy(q1).slerp(rest.q, smooth(span(u, 0.1, 0.97)));
    if (u >= 1) {
      key.position.copy(K.ready.p);
      const depth = insertion(ins);
      key.position.z = lerp(K.ready.p.z, PLUG_Z, depth);
      // a light rattle while the cuts ride over the pins
      const r = ins > 0.3 && ins < 1 ? Math.sin(depth * 70) * 0.008 * (1 - ins) : 0; key.position.y += r;
      key.quaternion.copy(rest.q);
    }
    // hinges on the left, jamb on the right: the key unlocks by turning away from the jamb, counter-clockwise
    const a = turn * Math.PI / 2;
    door.plug.rotation.z = a;
    if (turn > 0) key.quaternion.multiply(tw.setFromAxisAngle(X, -a)); // local X points into the door
    door.arm.rotation.z = dip * 0.5;
    door.bolt.position.x = door.bolt.userData.x ??= door.bolt.position.x; door.bolt.position.x -= turn * 2.2;

    // the door swings in and carries the key with it
    const th = open * 1.32;
    door.hinge.rotation.y = th;
    if (th > 0) {
      const hx = door.hinge.position.x, dx = key.position.x - hx, dz = key.position.z;
      key.position.x = hx + dx * Math.cos(th) + dz * Math.sin(th); key.position.z = -dx * Math.sin(th) + dz * Math.cos(th);
      key.quaternion.premultiply(q2.setFromAxisAngle(v.set(0, 1, 0), th));
    }

    // light: the porch comes up as the key arrives, then the house takes over
    const near = smooth(span(s, 0.15, 1.0));
    porch.intensity = lerp(1100, 2700, near) * (1 - 0.35 * open);
    moon.intensity = lerp(0.05, 0.22, near);
    for (const m of [door.mats.white, door.mats.trim, door.mats.wall]) m.envMapIntensity = lerp(0.05, 0.16, near);
    for (const m of [door.mats.black, door.mats.blackFace]) m.envMapIntensity = lerp(0.3, 1.0, near);
    (scene.fog as T.Fog).near = lerp(24, 120, near); (scene.fog as T.Fog).far = lerp(96, 420, near);
    spill.intensity = open * 520;
    inside.visible = open > 0;
    const gl = smooth(span(s, 2.72, 3.7));
    (glow.material as T.MeshBasicMaterial).opacity = Math.pow(gl, 1.6) * 0.8;
    const gw = lerp(26, 210, gl); glow.scale.set(gw * lerp(0.35, 1, gl), gw * 1.1, 1);
    glow.position.set(lerp(6, -39, smooth(span(s, 2.72, 3.4))), 5, 3); glow.quaternion.copy(cam.quaternion);
    dust.rotation.y = time * 0.01; dust.position.y = Math.sin(time * 0.2) * 0.8;
    (dust.material as T.PointsMaterial).opacity = 0.3 * (1 - smooth(span(s, 2.6, 2.9)));
  }
  return { scene, cam, update, key, door, porch };
}
/** Insertion is not linear: each pin catches, then lets go. */
export function insertion(t: number) {
  const b = smooth(t); return b + Math.sin(b * Math.PI * 10) * 0.008 * (b > 0.35 && b < 1 ? 1 : 0);
}
export { bitting };
