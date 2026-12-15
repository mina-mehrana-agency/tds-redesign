// One fixed canvas, two scenes. It draws only while one of its three windows in the page is on screen.
import * as T from 'three';
import { loadKeyGeometry, keyMaterial, clamp01, span, smooth, lerp } from './kit';
import { nightScene } from './night';
import { pinScene } from './pins';

const END = 4; // screens of scroll from the first frame to "through the door"

export async function start() {
  const root = document.documentElement, canvas = document.querySelector<HTMLCanvasElement>('[data-canvas]')!;
  const stage = document.querySelector<HTMLElement>('[data-stage]')!, steps = document.querySelector<HTMLElement>('[data-steps]')!, final = document.querySelector<HTMLElement>('[data-final]')!;
  const still = document.querySelector<HTMLElement>('[data-still]')!, wash = document.querySelector<HTMLElement>('[data-wash]')!, panel = document.querySelector<HTMLElement>('[data-panel]')!;
  const veil = document.querySelector<HTMLElement>('.stage__veil')!, text = document.querySelector<HTMLElement>('.hero__text')!;
  const list = document.querySelector<HTMLElement>('[data-steplist]')!, items = [...list.children] as HTMLElement[];

  const coarse = matchMedia('(pointer: coarse)').matches;
  let r: T.WebGLRenderer;
  try { r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { root.classList.remove('gl'); return; }
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.setClearColor(0, 0);
  let dpr = Math.min(devicePixelRatio || 1, coarse ? 2 : 1.6), w = 0, h = 0;
  const head = document.querySelector<HTMLElement>('[data-top]')!;
  let band: [number, number] = [80, 400]; // what the form leaves free above itself on upright screens
  const measure = () => { const top = head.offsetTop + head.offsetHeight + 8; band = [top, Math.max(panel.offsetTop - 8, top + 110)]; };
  const size = () => { w = canvas.clientWidth; h = canvas.clientHeight; r.setPixelRatio(dpr); r.setSize(w, h, false); measure(); };
  new ResizeObserver(measure).observe(panel);
  size(); addEventListener('resize', () => { if (canvas.clientWidth !== w || canvas.clientHeight !== h) size(); });

  const tl = new T.TextureLoader();
  const [geo, n, o] = await Promise.all([loadKeyGeometry('/3d/key.bin'), tl.loadAsync('/3d/key-n.webp'), tl.loadAsync('/3d/key-r.webp')]);

  const mat = keyMaterial(n, o), night = nightScene(r, geo, mat);
  if (coarse) night.porch.shadow.mapSize.set(1024, 1024);
  let pins: ReturnType<typeof pinScene> | null = null;
  const makePins = () => { if (!pins) { pins = pinScene(r, geo, mat); pins.update(0.5, 0, 0, 0, w, h); pins.cam.updateProjectionMatrix(); } };
  // shaders compile off the main thread, then one hidden draw uploads the rest, so nothing stalls when it is first seen
  let prep = 0, lastY = -1, quiet = 0; // 0 not built, 1 compiling, 2 compiled, 3 ready
  const prepare = () => {
    if (prep === 0) { makePins(); prep = 1; compile(pins!.scene, pins!.cam).then(() => (prep = Math.max(prep, 2))); }
    else if (prep === 2) { prep = 3; r.render(pins!.scene, pins!.cam); } // painted over by the real frame that follows
  };
  const compile = (scene: T.Scene, cam: T.PerspectiveCamera) => r.compileAsync(scene, cam).catch(() => {});

  let mx = 0, my = 0, px = 0, py = 0;
  if (!coarse) addEventListener('pointermove', (e) => { mx = (e.clientX / innerWidth) * 2 - 1; my = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });

  const t0 = performance.now(); let last = t0, s = -1, p = -1, f = -1, shown = false, slow = 0, count = 0;
  const follow = (cur: number, to: number, dt: number) => (cur < 0 || Math.abs(to - cur) > 1.6 ? to : cur + (to - cur) * (1 - Math.exp(-dt * 8)));

  function frame(now: number) {
    requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    const dt = Math.min(0.1, (now - last) / 1000), time = (now - t0) / 1000; last = now;
    const a = stage.getBoundingClientRect(), b = steps.getBoundingClientRect(), c = final.getBoundingClientRect(), vh = innerHeight;
    px += (mx - px) * (1 - Math.exp(-dt * 5)); py += (my - py) * (1 - Math.exp(-dt * 5));
    let drew = true;
    // the second scene is made ready while the page rests, or behind the white of the open door
    quiet = scrollY === lastY ? quiet + dt : 0; lastY = scrollY;
    if (prep < 3 && shown && (quiet > 0.35 || s > 3.85)) prepare();
    if (a.bottom > h * 0.98 || (a.bottom > 0 && s >= 0 && s < END - 0.02)) {
      s = follow(s, Math.max(0, Math.min(END, -a.top / h)), dt);
      night.update(s, time, px, py, w, h, band); night.cam.updateProjectionMatrix(); r.render(night.scene, night.cam);
      wash.style.opacity = String(smooth(span(s, 3.3, 3.85)));
      const out = String(1 - smooth(span(s, 2.56, 2.85))), tall = w / h < 0.9;
      panel.style.opacity = veil.style.opacity = out; panel.style.visibility = s > 2.86 ? 'hidden' : '';
      // the headline makes room for the key before the two can cross
      text.style.opacity = String(1 - smooth(tall ? span(s, 0.1, 0.4) : span(s, 0.42, 0.75)));
    } else if (b.top < vh && b.bottom > 0) {
      makePins();
      const room = Math.max(1, b.height - h), t = clamp01(-b.top / room);
      p = follow(p, t, dt);
      const dy = b.top > 0 ? b.top : b.bottom < h ? b.bottom - h : 0;
      pins!.update(p * 1.04, time, px, py, w, h, dy); pins!.cam.updateProjectionMatrix(); r.render(pins!.scene, pins!.cam);
      const on = t < 0.33 ? 0 : t < 0.66 ? 1 : 2; items.forEach((li, i) => li.classList.toggle('is-on', i <= on)); list.style.setProperty('--p', String(clamp01(p * 1.05)));
    } else if (c.top < vh && c.bottom > 0) {
      f = follow(f, clamp01(1 - c.top / vh), dt);
      night.update(lerp(1.4, 2.46, f), time, px, py, w, h); night.cam.updateProjectionMatrix(); r.render(night.scene, night.cam);
    } else { drew = false; s = -1; }
    const vis = drew ? 'visible' : 'hidden';
    if (canvas.style.visibility !== vis) canvas.style.visibility = vis;
    if (drew && !shown) { shown = true; root.classList.add('gl-on'); setTimeout(() => (still.style.visibility = 'hidden'), 700); }
    // step the resolution down on slow machines rather than dropping frames
    if (drew && time > 2.5) { count++; if (dt > 0.03) slow++; if (count > 50) { if (slow > 20 && dpr > 0.8) { dpr = Math.max(0.8, dpr * 0.85); size(); } count = slow = 0; } }
  }
  night.update(3.2, 0, 0, 0, w, h); night.cam.updateProjectionMatrix(); await compile(night.scene, night.cam); r.render(night.scene, night.cam);
  requestAnimationFrame(frame);
}
