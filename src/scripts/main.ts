const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
const root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = matchMedia('(pointer: coarse)').matches;

// ---- 3D starts after the page has painted; the still picture holds the first frame until then
if (root.classList.contains('gl')) {
  const go = () => import('./scene/stage').then((m) => m.start()).catch((e) => { console.error(e); root.classList.remove('gl'); });
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 900 }) : setTimeout(go, 200));
  document.readyState === 'complete' ? idle() : addEventListener('load', idle, { once: true });
}

// ---- header takes the tone of whatever is under it
const bar = $('[data-top]'), tones = $$('[data-tone]');
let tick = 0;
function onScroll() {
  tick = 0;
  const under = tones.find((e) => { const r = e.getBoundingClientRect(); return r.top <= 36 && r.bottom > 36; });
  const st = $('[data-stage]').getBoundingClientRect(), lit = st.bottom > 36 && root.classList.contains('gl') && -st.top / innerHeight > 3.4;
  bar.dataset.on = lit ? 'light' : under?.dataset.tone ?? 'dark'; bar.classList.toggle('is-stuck', scrollY > 24);
  // the call bar waits while the lock and its three steps share the screen
  const sr = $('[data-steps]').getBoundingClientRect(), pinned = root.classList.contains('gl') && sr.top < innerHeight * 0.5 && sr.bottom > innerHeight * 0.6;
  $('[data-dock]').classList.toggle('is-up', st.bottom < innerHeight && !pinned && $('[data-final]').getBoundingClientRect().top > innerHeight * 0.6);
}
addEventListener('scroll', () => { tick ||= requestAnimationFrame(onScroll); }, { passive: true }); onScroll();
const closeMenus = (except?: Element) => $$<HTMLDetailsElement>('[data-menu],[data-sheet]').forEach((d) => d !== except && (d.open = false));
document.addEventListener('click', (e) => { const t = e.target as Element; closeMenus(t.closest('a') ? undefined : t.closest('[data-menu],[data-sheet]') ?? undefined); });
addEventListener('keydown', (e) => e.key === 'Escape' && closeMenus());
const menu = $<HTMLDetailsElement>('[data-menu]');
if (!coarse) {
  let out = 0;
  menu.addEventListener('pointerenter', () => { clearTimeout(out); menu.open = true; });
  menu.addEventListener('pointerleave', () => { out = window.setTimeout(() => (menu.open = false), 180); });
  $('summary', menu).addEventListener('click', (e) => { if ((e as MouseEvent).detail) { e.preventDefault(); menu.open = true; } });
}

// ---- segmented controls: one pill that slides
function pill(seg: HTMLElement) {
  const on = $('[aria-checked="true"],[aria-pressed="true"]', seg), p = $('.seg__pill', seg);
  if (!on) { p.style.opacity = '0'; return; }
  p.style.opacity = '1'; p.style.width = on.offsetWidth + 'px'; p.style.transform = `translateX(${on.offsetLeft}px)`;
}
$$('.seg').forEach((s) => { pill(s); new ResizeObserver(() => pill(s)).observe(s); });
document.fonts?.ready.then(() => $$('.seg').forEach(pill));

// ---- What's happening?
// One form, nothing to switch. Only "Car key" asks one thing more, and it opens beside the answer, so nothing moves.
const ask = $<HTMLFormElement>('[data-ask]'), need = $<HTMLSelectElement>('select', ask), car = $('.ask__car', ask), msg = $('[data-msg]', ask);
const field = (n: string) => $<HTMLInputElement>(`[name=${n}]`, ask);

// the browser's white list cannot be styled, so a list of our own drives the real <select> behind it
function listbox(sel: HTMLSelectElement) {
  const label = sel.labels![0], opts = [...sel.options].filter((o) => o.value), blank = sel.options[0].text;
  const box = document.createElement('div'); box.className = 'pick';
  box.innerHTML = `<button type="button" class="pick__btn" id="${sel.id}-btn" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-controls="${sel.id}-list" aria-labelledby="${label.id} ${sel.id}-btn"></button><ul class="pick__list" id="${sel.id}-list" role="listbox" aria-labelledby="${label.id}" hidden>${opts.map((o, i) => `<li role="option" id="${sel.id}-${i}" aria-selected="false">${o.text}</li>`).join('')}</ul>`;
  const btn = $('button', box), list = $('ul', box), items = $$('li', list); let at = -1, typed = '', timer = 0;
  sel.hidden = true; sel.after(box); label.htmlFor = btn.id;
  const isOpen = () => !list.hidden;
  const move = (i: number) => { at = Math.max(0, Math.min(items.length - 1, i)); items.forEach((li, k) => li.classList.toggle('is-at', k === at)); btn.setAttribute('aria-activedescendant', items[at].id); items[at].scrollIntoView({ block: 'nearest' }); };
  const open = () => {
    const r = btn.getBoundingClientRect(), below = innerHeight - r.bottom - 14, above = r.top - $('[data-top]').getBoundingClientRect().bottom - 14;
    list.hidden = false; list.style.maxHeight = ''; const want = list.offsetHeight, up = below < want && above > below;
    list.classList.toggle('is-up', up); list.style.maxHeight = Math.max(130, up ? above : below) + 'px';
    btn.setAttribute('aria-expanded', 'true'); move(Math.max(0, sel.selectedIndex - 1));
  };
  const close = () => { list.hidden = true; btn.setAttribute('aria-expanded', 'false'); btn.removeAttribute('aria-activedescendant'); };
  const choose = (i: number) => { sel.value = opts[i].value; sel.dispatchEvent(new Event('change', { bubbles: true })); close(); };
  const show = () => { btn.textContent = sel.value || blank; btn.classList.toggle('is-blank', !sel.value); items.forEach((li, i) => li.setAttribute('aria-selected', String(opts[i].value === sel.value))); };
  sel.addEventListener('change', show); show();
  btn.addEventListener('click', () => (isOpen() ? close() : open()));
  btn.addEventListener('blur', close);
  list.addEventListener('pointerdown', (e) => e.preventDefault()); // keeps the focus on the button
  list.addEventListener('pointermove', (e) => { const i = items.indexOf((e.target as Element).closest('li')!); if (i > -1 && i !== at) move(i); });
  list.addEventListener('click', (e) => { const i = items.indexOf((e.target as Element).closest('li')!); if (i > -1) choose(i); });
  btn.addEventListener('keydown', (e) => {
    const step = ({ ArrowDown: 1, ArrowUp: -1 } as Record<string, number>)[e.key];
    if (step) { e.preventDefault(); isOpen() ? move(at + step) : open(); }
    else if (e.key === 'Escape' && isOpen()) { e.preventDefault(); close(); }
    else if (isOpen() && (e.key === 'Home' || e.key === 'End')) { e.preventDefault(); move(e.key === 'Home' ? 0 : items.length - 1); }
    else if (isOpen() && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); choose(at); }
    else if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey) { // type the first letters to jump
      typed += e.key.toLowerCase(); clearTimeout(timer); timer = window.setTimeout(() => (typed = ''), 700);
      const i = opts.findIndex((o) => o.text.toLowerCase().startsWith(typed)); if (i > -1) { if (!isOpen()) open(); move(i); }
    }
  });
  return btn;
}
const needBtn = listbox(need);

// each field only takes what belongs in it, while typing, pasting and autofilling
const latin = (s: string) => s.replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) & 15)); // digits from a Persian or Arabic keyboard
const phoneDigits = (s: string) => latin(s).replace(/\D/g, '').replace(/^1/, '').slice(0, 10); // no area code starts with 1, so a leading 1 is +1
const phone = (s: string) => phoneDigits(s).replace(/^(\d{3})(\d)/, '$1-$2').replace(/^(\d{3}-\d{3})(\d)/, '$1-$2');
const clean: Record<string, (s: string) => string> = {
  name: (s) => s.replace(/[^\p{L}\p{M}\s'’.-]/gu, '').replace(/^\s+/, '').replace(/\s{2,}/g, ' '),
  phone,
  email: (s) => latin(s).replace(/[^\x21-\x7e]/g, ''),
};
for (const [n, fix] of Object.entries(clean)) {
  const el = field(n);
  const run = () => {
    const was = el.value, now = fix(was); if (now === was) return;
    const caret = el.type === 'email' ? null : el.selectionStart, left = caret === null ? 0 : phoneDigits(was.slice(0, caret)).length;
    el.value = now; if (caret === null) return;
    let c = Math.min(now.length, fix(was.slice(0, caret)).length);
    if (n === 'phone') { c = 0; for (let d = 0; c < now.length && d < left; c++) if (now[c] !== '-') d++; }
    el.setSelectionRange(c, c);
  };
  el.addEventListener('input', (e) => { if (!(e as InputEvent).isComposing) run(); });
  el.addEventListener('compositionend', run); el.addEventListener('change', run);
}
const tel = field('phone'), lone = () => tel.selectionStart === tel.selectionEnd;
// a full number takes no more digits, and Backspace steps over the dash to the digit before it
tel.addEventListener('beforeinput', (e) => { if (e.inputType === 'insertText' && lone() && phoneDigits(tel.value).length === 10) e.preventDefault(); });
tel.addEventListener('keydown', (e) => { const c = tel.selectionStart!; if (e.key === 'Backspace' && lone() && tel.value[c - 1] === '-') tel.setSelectionRange(c - 1, c - 1); });
const rules: [string, HTMLElement, () => boolean, string][] = [
  ['service', needBtn, () => !!need.value, 'Choose what you need.'],
  ['name', field('name'), () => (field('name').value.match(/\p{L}/gu) ?? []).length > 1, 'Type your name, letters only.'],
  ['phone', field('phone'), () => /^[2-9]\d\d-[2-9]\d\d-\d{4}$/.test(field('phone').value), 'Type a 10-digit phone number, like 604-555-0123.'],
  ['email', field('email'), () => !field('email').value || /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[a-z]{2,}$/i.test(field('email').value), 'Check the email address.'],
];
msg.id = 'ask-msg';
const mark = (el: HTMLElement, bad: boolean) => { if (bad) { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', msg.id); } else { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); } };
/** marks every wrong field, names the first one */
const check = () => { const bad = rules.filter(([, el, ok]) => { const b = !ok(); mark(el, b); return b; }); msg.textContent = bad[0]?.[3] ?? ''; msg.classList.toggle('is-bad', bad.length > 0); return bad; };
// a field is judged when it is left, not while it is being typed
for (const [n, el, ok, text] of rules) {
  if (n === 'service') { need.addEventListener('change', () => { if (el.hasAttribute('aria-invalid')) check(); }); continue; }
  el.addEventListener('blur', () => { const filled = !!(el as HTMLInputElement).value, b = filled && !ok(); if (b) { mark(el, true); msg.textContent = text; msg.classList.add('is-bad'); } });
  el.addEventListener('input', () => { if (el.hasAttribute('aria-invalid') && ok()) { mark(el, false); const next = rules.find((r) => r[1].hasAttribute('aria-invalid')); msg.textContent = next?.[3] ?? ''; } });
}

// An email is Latin whatever the keyboard is set to: on a Persian, Russian or Greek layout the key still writes its own
// Latin letter. Where the key is unknown (phone keyboards, pasting) the field says what it needs instead of staying silent.
const mail = field('email'), foreign = /[^\x00-\x7f]/;
const keyOf = (e: KeyboardEvent) => {
  const [, l, d] = e.code.match(/^(?:Key([A-Z])|Digit(\d))$/) ?? [];
  return l ? l.toLowerCase() : d ? (e.shiftKey ? ')!@#$%^&*('[+d] : d) : ({ Minus: e.shiftKey ? '_' : '-', Equal: e.shiftKey ? '+' : '=', Period: '.' } as Record<string, string>)[e.code] ?? '';
};
mail.addEventListener('keydown', (e) => {
  if (e.key.length !== 1 || !foreign.test(e.key) || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || !e.code) return;
  e.preventDefault(); const ch = keyOf(e); if (ch && !document.execCommand('insertText', false, ch)) { mail.value += ch; mail.dispatchEvent(new Event('input', { bubbles: true })); }
});
const LATIN = 'Use English letters for the email.';
mail.addEventListener('beforeinput', (e) => { if (foreign.test((e.data ?? e.dataTransfer?.getData('text') ?? '').replace(/[۰-۹٠-٩]/g, ''))) setTimeout(() => { msg.textContent = LATIN; msg.classList.add('is-bad'); }); else if (msg.textContent === LATIN) msg.textContent = ''; });
mail.addEventListener('blur', () => { if (msg.textContent === LATIN) msg.textContent = ''; });

const asked = () => { const on = need.value === 'Car key'; car.hidden = !on; ask.classList.toggle('is-car', on); };
need.addEventListener('change', asked);
// links that already say what is wrong fill in the answer
const hash = () => { const v = ({ '#car': 'Car key', '#help': 'Locked out' } as Record<string, string>)[location.hash]; if (v) { need.value = v; need.dispatchEvent(new Event('change')); } };
addEventListener('hashchange', hash); hash();
ask.addEventListener('submit', (e) => {
  e.preventDefault(); const bad = check(); if (bad.length) return bad[0][1].focus();
  msg.textContent = 'Local design preview: this form is not connected yet, nothing was sent.';
});
$$('[data-locate]').forEach((b) => b.addEventListener('click', () => {
  const go = (t: string) => location.assign(`sms:+16045518179?&body=${encodeURIComponent(t)}`), l = $('span', b), was = l.textContent;
  if (!navigator.geolocation) return go("Hi Kam, I'm locked out at: ");
  l.textContent = 'Finding you…';
  navigator.geolocation.getCurrentPosition(
    (p) => { l.textContent = was; go(`Hi Kam, I'm locked out. I'm here: https://maps.google.com/?q=${p.coords.latitude.toFixed(5)},${p.coords.longitude.toFixed(5)}`); },
    () => { l.textContent = was; go("Hi Kam, I'm locked out at: "); }, { timeout: 8000, maximumAge: 60000 });
}));
$$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(b.dataset.copy!); b.classList.add('is-done'); setTimeout(() => b.classList.remove('is-done'), 1600); } catch { /* clipboard blocked: the number is on screen */ }
}));

// ---- key tags hang from the rod and swing with the scroll
const rack = $('[data-rack]');
if (!still) {
  const tags = $$('[data-swing]', rack).map((el, i) => ({ el, a: 0, v: 0, k: 1 - (i % 3) * 0.14, s: i % 2 ? 1 : -1 }));
  let on = false, y = scrollY, run = 0;
  const loop = () => {
    const dy = scrollY - y; y = scrollY; let alive = Math.abs(dy) > 0.1;
    for (const t of tags) {
      t.v += -t.a * 0.018 * t.k - t.v * 0.032 + Math.max(-40, Math.min(40, dy)) * 0.0042 * t.s * t.k; t.a += t.v;
      t.el.style.setProperty('--a', t.a.toFixed(3) + 'deg'); if (Math.abs(t.a) + Math.abs(t.v) > 0.02) alive = true;
    }
    run = on || alive ? requestAnimationFrame(loop) : 0;
  };
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !run) { y = scrollY; run = requestAnimationFrame(loop); } }, { rootMargin: '80px' }).observe(rack);
  tags.forEach((t) => t.el.addEventListener('pointerenter', (e) => { const r = t.el.getBoundingClientRect(); t.v += (e.clientX < r.left + r.width / 2 ? -1 : 1) * 0.32; }));
}

// ---- service doors: choosing a group opens its doors
const doors = $('[data-doors]'), groups = $('[data-groups]'), door = $$('.door', doors);
groups.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('button'); if (!b) return; const was = b.getAttribute('aria-pressed') === 'true';
  $$('button', groups).forEach((x) => x.setAttribute('aria-pressed', String(x === b && !was))); pill(groups);
  door.forEach((d) => { const m = !was && d.dataset.g === b.dataset.g; d.classList.toggle('is-open', m); d.classList.toggle('is-dim', !was && !m); });
  if (!was && doors.scrollWidth > doors.clientWidth + 4) { const f = door.find((d) => d.dataset.g === b.dataset.g)!; doors.scrollTo({ left: f.offsetLeft - doors.offsetLeft - 20, behavior: 'smooth' }); }
});
new IntersectionObserver((es, o) => es.forEach((e) => { if (e.isIntersecting) { doors.classList.add('is-in'); o.disconnect(); } }), { threshold: 0.2 }).observe(doors);

// ---- before / after: the old double doors swing open on the new locks
const swap = $('[data-swap]'), knob = $('.swap__knob', swap);
let open = 0.12;
const setOpen = (v: number) => { open = Math.min(1, Math.max(0, v)); swap.style.setProperty('--o', open.toFixed(3)); knob.setAttribute('aria-valuenow', String(Math.round(open * 100))); };
const fromX = (x: number) => { const r = swap.getBoundingClientRect(); setOpen((x - r.left - r.width * 0.1) / (r.width * 0.8)); };
swap.addEventListener('pointerdown', (e) => { swap.setPointerCapture(e.pointerId); swap.classList.remove('is-auto'); swap.classList.add('is-drag'); fromX(e.clientX); });
swap.addEventListener('pointermove', (e) => swap.classList.contains('is-drag') && fromX(e.clientX));
['pointerup', 'pointercancel'].forEach((n) => swap.addEventListener(n, () => swap.classList.remove('is-drag')));
knob.addEventListener('keydown', (e) => { const d = { ArrowRight: 0.08, ArrowUp: 0.08, ArrowLeft: -0.08, ArrowDown: -0.08 }[e.key]; if (d) { e.preventDefault(); setOpen(open + d); } });
if (!still) new IntersectionObserver((es, o) => es.forEach((e) => {
  if (!e.isIntersecting) return; o.disconnect(); swap.classList.add('is-auto'); setOpen(0.62); setTimeout(() => swap.classList.remove('is-auto'), 1700);
}), { threshold: 0.55 }).observe(swap);

// ---- photo drum
const ring = $('[data-ring]'), view = $('.ring__view', ring), drum = $('.ring__drum', ring), shots = $$('li', drum), N = shots.length, STEP = 360 / N;
let ang = 0, vel = 0, goal: number | null = null, drag = false, seen = false, raf = 0, hold = false;
const shade = shots.map(() => -1);
const paint = () => {
  drum.style.setProperty('--r', ang.toFixed(2) + 'deg');
  shots.forEach((li, i) => {
    const f = Math.abs(((((ang + i * STEP) % 360) + 540) % 360) - 180), s = Math.round(Math.max(0, Math.min(1, (f - 18) / 70)) * 24) / 24;
    if (s !== shade[i]) { shade[i] = s; li.style.setProperty('--s', String(s)); li.classList.toggle('is-front', f < STEP / 2); li.classList.toggle('is-back', f > 96); }
  });
};
const spin = () => {
  if (goal !== null) { const d = goal - ang; ang += d * 0.085; if (Math.abs(d) < 0.05) { ang = goal; goal = null; } }
  else if (!drag) { vel *= 0.95; ang += vel; if (!still && !hold && Math.abs(vel) < 0.05) ang -= 0.06; }
  paint(); raf = seen ? requestAnimationFrame(spin) : 0;
};
new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) raf = requestAnimationFrame(spin); }).observe(ring); paint();
const snapTo = (i: number) => { const t = -i * STEP; goal = t + Math.round((ang - t) / 360) * 360; };
let x0 = 0, a0 = 0, lx = 0;
view.addEventListener('pointerdown', (e) => { drag = true; goal = null; vel = 0; x0 = lx = e.clientX; a0 = ang; view.setPointerCapture(e.pointerId); });
view.addEventListener('pointermove', (e) => { if (!drag) return; vel = (e.clientX - lx) * 0.14; lx = e.clientX; ang = a0 + (e.clientX - x0) * 0.24; });
['pointerup', 'pointercancel'].forEach((n) => view.addEventListener(n, () => { drag = false; }));
view.addEventListener('pointerenter', () => (hold = true)); view.addEventListener('pointerleave', () => (hold = false));
view.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); snapTo(Math.round(-ang / STEP) + d); } });
const filter = $('[data-filter]', ring);
filter.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('button'); if (!b) return; const g = b.dataset.g;
  $$('button', filter).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); pill(filter);
  shots.forEach((li) => li.classList.toggle('is-dim', g !== 'all' && li.dataset.g !== g));
  hold = g !== 'all'; snapTo(shots.findIndex((li) => g === 'all' || li.dataset.g === g));
});

// ---- map: a city in the list rises on the map, and the other way round
const lands = $$<SVGGElement>('.land'), links = $$<HTMLAnchorElement>('[data-city]', $('[data-cities]')), HOME: Record<string, string> = { Burquitlam: 'Coquitlam' };
const lift = (n?: string) => {
  lands.forEach((l) => l.classList.toggle('is-up', !!n && l.dataset.city === (HOME[n] ?? n)));
  links.forEach((a) => a.classList.toggle('is-on', !!n && a.dataset.city === n));
};
links.forEach((a) => { ['pointerenter', 'focus'].forEach((n) => a.addEventListener(n, () => lift(a.dataset.city))); ['pointerleave', 'blur'].forEach((n) => a.addEventListener(n, () => lift())); });
lands.forEach((l) => { l.addEventListener('pointerenter', () => lift(l.dataset.city)); l.addEventListener('pointerleave', () => lift()); l.addEventListener('click', () => links.find((a) => a.dataset.city === l.dataset.city)?.click()); });
const find = $<HTMLFormElement>('[data-find]'), inp = $<HTMLInputElement>('input', find);
const match = () => {
  const q = inp.value.trim().toLowerCase(), has = (a: HTMLElement) => a.dataset.city!.toLowerCase().includes(q);
  links.forEach((a) => a.parentElement!.classList.toggle('is-out', !!q && !has(a)));
  const hit = q ? links.filter(has) : [], best = hit.find((a) => a.dataset.city!.toLowerCase().startsWith(q)) ?? hit[0];
  lift(best?.dataset.city); return best;
};
inp.addEventListener('input', match); find.addEventListener('submit', (e) => { e.preventDefault(); match()?.click(); });
new IntersectionObserver((es, o) => es.forEach((e) => { if (e.isIntersecting) { $('[data-map]').classList.add('is-in'); o.disconnect(); } }), { threshold: 0.3 }).observe($('[data-map]'));
