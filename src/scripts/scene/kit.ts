// Shared pieces: key mesh, studio light maps, metals, small geometry helpers. Units are centimetres.
import * as T from 'three';
import { MeshoptDecoder } from 'meshoptimizer/decoder';

export const KEY = {
  cutX: [0.62738, 1.00838, 1.38938, 1.77038, 2.15138],
  root: [0.27882, 0.10356, 0.33724, 0.16198, 0.2204],
  flat: 0.10668, bot: -0.42, top: 0.42, tip: 2.93,
};
/** Height of the key's cut edge at x, as pins feel it. Below the tip there is nothing to rest on. */
export function bitting(x: number) {
  if (x < -0.05 || x > KEY.tip) return -9;
  let y = KEY.top;
  for (let i = 0; i < 5; i++) y = Math.min(y, KEY.root[i] + Math.max(0, Math.abs(x - KEY.cutX[i]) - KEY.flat) * 1.08);
  const last = KEY.cutX[4] + KEY.flat;
  if (x > last) y = Math.min(y, 0.24);
  const ramp = KEY.tip - 0.34;
  if (x > ramp) y = Math.min(y, 0.24 - ((x - ramp) / 0.34) * 0.34);
  return y;
}

export async function loadKeyGeometry(url: string) {
  const [buf] = await Promise.all([fetch(url).then((r) => r.arrayBuffer()), MeshoptDecoder.ready]);
  const [nv, ni, vl, il] = new Uint32Array(buf, 0, 4);
  const v = new Uint8Array(nv * 12), x = new Uint8Array(ni * 4);
  MeshoptDecoder.decodeVertexBuffer(v, nv, 12, new Uint8Array(buf, 16, vl));
  MeshoptDecoder.decodeIndexBuffer(x, ni, 4, new Uint8Array(buf, 16 + vl, il));
  const i16 = new Int16Array(v.buffer), i8 = new Int8Array(v.buffer);
  const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), uv = new Float32Array(nv * 2);
  for (let i = 0; i < nv; i++) {
    for (let k = 0; k < 3; k++) {
      pos[i * 3 + k] = (i16[i * 6 + k] * 8) / 32767;
      nrm[i * 3 + k] = i8[i * 12 + 8 + k] / 127;
    }
    const py = (pos[i * 3 + 1] + 1.3) / 2.6;
    uv[i * 2] = (pos[i * 3] + 2.9) / 5.9;
    uv[i * 2 + 1] = pos[i * 3 + 2] >= 0 ? py : 1 - py; // the engraving reads the right way on both sides
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.BufferAttribute(nrm, 3));
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  g.setIndex(new T.BufferAttribute(new Uint32Array(x.buffer), 1));
  return g;
}

export function keyMaterial(normal: T.Texture, rough: T.Texture) {
  for (const t of [normal, rough]) { t.anisotropy = 8; t.colorSpace = T.NoColorSpace; }
  const m = new T.MeshPhysicalMaterial({
    color: 0xedc478, metalness: 1, roughness: 1, roughnessMap: rough, aoMap: rough, aoMapIntensity: 1,
    normalMap: normal, normalScale: new T.Vector2(1.7, 1.7), envMapIntensity: 1.1,
  });
  // the maps are projected flat through the key, so fade them on its thin edges
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vFace;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFace = smoothstep(.55,.95,abs(normal.z));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFace;')
      .replace('#include <roughnessmap_fragment>', 'vec4 tr = texture2D(roughnessMap, vRoughnessMapUv); float roughnessFactor = mix(.3, tr.g, vFace); diffuseColor.rgb *= mix(1., tr.r, vFace);')
      .replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale * vFace;');
  };
  return m;
}

type Box = { p: [number, number, number]; s: [number, number]; c: T.ColorRepresentation; i: number; to?: [number, number, number] };
/** A photo-studio light map made in code: soft boxes round a tinted room. */
export function studio(r: T.WebGLRenderer, room: [T.ColorRepresentation, T.ColorRepresentation], boxes: Box[], blur = 0.02) {
  const s = new T.Scene();
  const sky = new T.Mesh(new T.SphereGeometry(50, 32, 16), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    uniforms: { a: { value: new T.Color(room[0]) }, b: { value: new T.Color(room[1]) } },
    vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 a;uniform vec3 b;varying vec3 v;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(-.7,.8,v.y)),1.);}',
  }));
  s.add(sky);
  for (const b of boxes) {
    const m = new T.Mesh(new T.PlaneGeometry(b.s[0], b.s[1]), new T.MeshBasicMaterial({ color: new T.Color(b.c).multiplyScalar(b.i), side: T.DoubleSide }));
    m.position.set(...b.p); m.lookAt(...(b.to ?? [0, 0, 0])); s.add(m);
  }
  const g = new T.PMREMGenerator(r);
  const tex = g.fromScene(s, blur, 0.1, 100).texture;
  g.dispose();
  return tex;
}

/** Rounds the corners of a polyline: [x, y, radius][] -> Vector2[] */
export function rounded(pts: [number, number, number?][], seg = 6) {
  const out: T.Vector2[] = [];
  pts.forEach(([x, y, r = 0], i) => {
    const a = pts[i - 1], b = pts[i + 1];
    if (!r || !a || !b) { out.push(new T.Vector2(x, y)); return; }
    const P = new T.Vector2(x, y), u = new T.Vector2(a[0] - x, a[1] - y).normalize(), v = new T.Vector2(b[0] - x, b[1] - y).normalize();
    const half = Math.acos(T.MathUtils.clamp(u.dot(v), -1, 1)) / 2, d = r / Math.tan(half);
    const c = P.clone().addScaledVector(u.clone().add(v).normalize(), r / Math.sin(half));
    const s = P.clone().addScaledVector(u, d).sub(c), e = P.clone().addScaledVector(v, d).sub(c);
    let a0 = s.angle(), da = e.angle() - a0;
    if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
    for (let k = 0; k <= seg; k++) { const t = a0 + (da * k) / seg; out.push(new T.Vector2(c.x + Math.cos(t) * r, c.y + Math.sin(t) * r)); }
  });
  return out;
}
/** Surface of revolution about Z from [radius, z] points. */
export function turned(pts: [number, number, number?][], seg = 96) {
  return new T.LatheGeometry(rounded(pts), seg).rotateX(Math.PI / 2);
}
export function keyway(c = 0.014) {
  const p: [number, number][] = [
    [0.055, -0.42], [0.055, -0.275], [0.1, -0.275], [0.1, -0.03], [0.025, -0.03], [0.025, 0.17], [0.1, 0.17], [0.1, 0.42],
    [-0.1, 0.42], [-0.1, 0.355], [-0.05, 0.355], [-0.05, 0.185], [-0.1, 0.185], [-0.1, -0.085], [-0.015, -0.085], [-0.015, -0.255], [-0.1, -0.255], [-0.1, -0.42],
  ];
  return p.map(([x, y]) => new T.Vector2(x + Math.sign(x) * c, y + (y > 0.4 ? c : y < -0.4 ? -c : 0)));
}
export function radial(stops: [number, string][], size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d')!, r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([o, k]) => r.addColorStop(o, k)); g.fillStyle = r; g.fillRect(0, 0, size, size);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
/** Fine paint texture (roller stipple) as a tiling normal map. */
export function paint(size = 256, amp = 1) {
  const cells = 46, h = new Float32Array(size * size);
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const [n, a] of [[cells, 1], [cells * 2, 0.5], [12, 0.8]] as const) {
    const g = Float32Array.from({ length: n * n }, () => rnd() * 2 - 1);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const fx = (x / size) * n, fy = (y / size) * n, ix = fx | 0, iy = fy | 0;
      let u = fx - ix, v = fy - iy; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      const q = (i: number, j: number) => g[((iy + j) % n) * n + ((ix + i) % n)];
      h[y * size + x] += a * ((q(0, 0) * (1 - u) + q(1, 0) * u) * (1 - v) + (q(0, 1) * (1 - u) + q(1, 1) * u) * v);
    }
  }
  const d = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const at = (i: number, j: number) => h[((y + j + size) % size) * size + ((x + i + size) % size)];
    const nx = -(at(1, 0) - at(-1, 0)) * amp, ny = -(at(0, 1) - at(0, -1)) * amp, l = Math.hypot(nx, ny, 1), o = (y * size + x) * 4;
    d[o] = (nx / l) * 127 + 128; d[o + 1] = (ny / l) * 127 + 128; d[o + 2] = (1 / l) * 127 + 128; d[o + 3] = 255;
  }
  const t = new T.DataTexture(d, size, size); t.wrapS = t.wrapT = T.RepeatWrapping; t.generateMipmaps = true;
  t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const span = (x: number, a: number, b: number) => clamp01((x - a) / (b - a));
export const smooth = (x: number) => x * x * (3 - 2 * x);
export const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
