// veil3d.js — the moment before a 3D scene: a frosted veil over the stage while it is made.
//
// Opening a scene in three dimensions is heavy the first time: three.js and the
// place's modules arrive, the geometry and materials are built, the shaders are
// compiled, the first frames are drawn. Done in front of the student, that is a
// stutter. So it is done behind this: a white veil, a little see-through, the stage
// blurred under it, the scene's name and a thin line that fills as the work goes.
// When the place has been drawn twice where nobody sees it, the veil fades (250 ms)
// and the first frame the student sees is an ordinary one.
//
// Who asks for it: js/render/lab.js (every experiment and scenario on the 3D stage),
// js/render/range3d.js (the bullet), js/render/scene3d.js (openScene, the whiteboard's
// boxes). Each says `want(host)` while it is waiting and `hold(promise, host)` for the
// work; the veil goes when no work is held and nobody has wanted it for a moment —
// so it never stays up over a stage that has gone back to 2D, and never drops while
// the work is still going.
//
// The line moves on the compositor (a transform), so it stays smooth even while a
// long build has the main thread. White in both themes, as asked (a little more see-through over the dark one);
// reduced motion: no
// blur coming and going, only the fade. Text is 13 px and up (CLAUDE.md rule 3).

const CSS = `
.v3d{position:absolute;inset:0;z-index:30;display:grid;place-items:center;pointer-events:auto;border-radius:inherit;
  background:rgba(250,250,248,.72);animation:v3d-in .18s ease-out;-webkit-backdrop-filter:blur(14px) saturate(1.05);backdrop-filter:blur(14px) saturate(1.05);
  color:#17181b;font-family:var(--font, Inter, system-ui, sans-serif);opacity:0;transition:opacity .25s ease}
.v3d.on{opacity:1}
.v3d-box{display:grid;gap:12px;justify-items:center;text-align:center;padding:0 24px;max-width:min(420px,90%)}
.v3d-k{font-size:13px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:rgba(23,24,27,.55)}
.v3d-n{font-size:18px;font-weight:600;letter-spacing:-.01em;line-height:1.3}
.v3d-bar{position:relative;width:220px;max-width:70vw;height:2px;border-radius:1px;background:rgba(23,24,27,.12);overflow:hidden;margin-top:4px}
.v3d-fill{position:absolute;inset:0;background:#17181b;transform-origin:0 50%;transform:scaleX(.04);transition:transform .45s cubic-bezier(.2,.7,.2,1)}
.v3d-run{position:absolute;top:0;bottom:0;left:0;width:30%;background:linear-gradient(90deg,transparent,rgba(23,24,27,.35),transparent);animation:v3d-run 1.3s ease-in-out infinite}
@keyframes v3d-in{from{opacity:0}to{opacity:1}}
@keyframes v3d-run{from{transform:translateX(-100%)}to{transform:translateX(340%)}}
:root[data-theme='dark'] .v3d{background:rgba(246,246,243,.66)}
.v3d.quiet{opacity:0!important;-webkit-backdrop-filter:none;backdrop-filter:none;transition:none}
@media (prefers-reduced-motion: reduce){.v3d{transition:opacity .12s linear}.v3d-run{display:none}.v3d-fill{transition:none}}
`;

const veils = new Map();   // host -> { el, fill, holds, wantAt, timer }
let styled = false, name = '';
const has = () => typeof document !== 'undefined';

function mount(host) {
  if (!has() || !host) return null;
  let v = veils.get(host);
  if (v) return v;
  if (!styled) { const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); styled = true; }
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  const el = document.createElement('div'); el.className = 'v3d'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
  el.innerHTML = '<div class="v3d-box"><div class="v3d-k">Setting up in 3D</div><div class="v3d-n"></div><div class="v3d-bar"><div class="v3d-fill"></div><div class="v3d-run"></div></div></div>';
  el.querySelector('.v3d-n').textContent = name;
  // a press on the veil is nobody's: the stage under it is not ready for it
  for (const t of ['pointerdown', 'pointerup', 'click', 'wheel']) el.addEventListener(t, (e) => { e.stopPropagation(); }, { passive: true });
  host.appendChild(el);
  v = { el, fill: el.querySelector('.v3d-fill'), holds: 0, wantAt: 0, p: 0.04, timer: 0 };
  veils.set(host, v);
  el.classList.add('on');   // (at once: the work that follows may hold the page, and the veil must be up before it)
  quiet(host, v);
  watch(host, v);
  return v;
}

/* One screen at a time: where the stage already has a card of its own up over it (an experiment's gate,
   marked data-holds-veil), the veil keeps out of sight and the card says that the place is being made. */
function quiet(host, v) {
  const card = host.querySelector('[data-holds-veil]:not([hidden])');
  v.el.classList.toggle('quiet', !!card);
}

/* It goes when nothing is held and nobody has wanted it for a few frames. */
function watch(host, v) {
  clearInterval(v.timer);
  v.timer = setInterval(() => {
    quiet(host, v);
    if (v.holds > 0 || performance.now() - v.wantAt < 350) return;
    clearInterval(v.timer);
    v.fill.style.transform = 'scaleX(1)';
    v.el.classList.remove('on');
    veils.delete(host);
    setTimeout(() => v.el.remove(), 280);
  }, 60);
}

/** The scene's name, for the next veil (the app says which scenario is open). */
export function label(s) { name = s || ''; for (const v of veils.values()) { const n = v.el.querySelector('.v3d-n'); if (n.textContent !== name) n.textContent = name; } }

/** This stage is waiting for its 3D place: put the veil up (or keep it up). */
export function want(host) { const v = mount(host); if (v) v.wantAt = performance.now(); return !!v; }

/** Keep the veil up over `host` until `work` settles. */
export function hold(work, host) {
  const v = mount(host);
  if (!v) return work;
  v.holds++; v.wantAt = performance.now();
  const end = () => { v.holds = Math.max(0, v.holds - 1); v.wantAt = performance.now() - 200; };
  Promise.resolve(work).then(end, end);
  return work;
}

/** How far the work has got, 0 to 1, for the line. */
export function progress(host, p) {
  const v = veils.get(host);
  if (!v || !(p > v.p)) return;
  v.p = Math.min(1, p); v.fill.style.transform = `scaleX(${v.p})`;
}

/** Is a veil up over `host`? */
export const up = (host) => veils.has(host);

/** How far the work under the veil over `host` has got, 0 to 1 (null when there is none). */
export const done = (host) => (veils.has(host) ? veils.get(host).p : null);

/** One frame for the veil to be painted in, before the next piece of heavy work. */
export const yieldFrame = () => new Promise((res) => {
  if (typeof requestAnimationFrame === 'undefined') return res();
  requestAnimationFrame(() => setTimeout(res, 0));
});
