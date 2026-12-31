// stages-more3d.js — more places for a sketch to stand in (js/render/sketch3d.js picks one by its arrangement): a drum
// going round with something in it, a thing thrown up by a spring, a climb at a steady speed, a smooth run down, and two
// that throw each other apart. Each takes the numbers the laws found (js/scene/laws.js) and stages them; where a run is
// too quick or too long to be watched it is slowed or shortened by one factor, and no ruler is shown.

import { quantityText } from './sketch2d.js';
import { T, num } from '../notation.js';
import { objectOf } from '../scene/objects.js';
import { airliner, lightPlane } from './models3d/airliner.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), TAU = Math.PI * 2;
const n3 = (x) => num(Number(Number(x).toPrecision(3)), 6, { trim: true });
const INK = { text: '#1f1a14', halo: 'rgba(255,251,244,0.94)' };
const said = (s, x, u) => quantityText(s, x, u), bare = (x, u) => quantityText('', x, u).replace(/^[^\d−-]*/, '');

/* ── inside a drum going round: a dryer or a washing machine with its door off, or a big wheel ── */
export function drumRound({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const r = v('r'), w = v('omega'), m = v('m'), g = v('g') || 9.8, Rb = v('R'), Nt = v('N'); if (![r, w].every(fin) || !(r > 0) || !(w > 0)) return null;
  const wheel = r > 1.6 || /\bwheel\b/.test(words), k = wheel ? Math.min(1, 6 / r) : r < 0.3 ? 0.3 / r : r > 0.7 ? 0.7 / r : 1, R = r * k, turn = TAU / w, slow = turn < 1.6 ? 1.6 / turn : turn > 7 ? 7 / turn : 1, tMax = clamp(turn * slow * 2.25, 3.6, 16), noun = things[0]?.is || (wheel ? 'person' : 'sock');
  const cy = wheel ? R + 0.9 : 0.12 + Math.max(0.42, R + 0.14), a = (t) => -Math.PI / 2 + (w * clamp(t, 0, tMax)) / slow, ps = (t, q = R) => ({ x: q * Math.cos(a(t)), y: cy + q * Math.sin(a(t)) }), P = (t) => ps(t, wheel ? R : R - 0.02), big = m * (g + w * w * r), half = Math.max(0.36, R + 0.1);
  return like('drum', tMax, [mover('A', '', tMax, P, (t) => ({ x: -w * r * Math.sin(a(t)), y: w * r * Math.cos(a(t)) }), { noPath: false, size: { lift: 0, r: 0.08, top: 0.08 } })], {
    backdrop: wheel ? 'field' : 'room', mood: 'day', ruler: false, ink: INK, ...(wheel ? {} : { room: { home: 'kitchen', x0: -2.2, x1: 2.2, back: -1.2, front: 4, h: 2.7, stand: null } }),
    box: wheel ? { xLo: -R - 1.6, xHi: R + 1.6, yLo: 0, yHi: cy + R + 1.4 } : { xLo: -half - 0.25, xHi: half + 0.25, yLo: 0, yHi: cy + half + 0.2 }, cam: { fit: true, frame: 1.12, yaw: wheel ? 20 : 12, pitch: wheel ? 5 : 4, fov: 36, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), spin = new THREE.Group(), steel = K.M.satin; spin.position.set(0, cy, 0); c.add(spin);
      if (wheel) {
        const white = K.paint(0xf2efe8), red = K.paint(0xc8322c); for (const z of [-0.7, 0.7]) { const ring = K.mesh(new THREE.TorusGeometry(R, 0.09, 12, 96), white); ring.position.z = z; spin.add(ring); const in2 = K.mesh(new THREE.TorusGeometry(R * 0.72, 0.05, 10, 80), red); in2.position.z = z; spin.add(in2); for (let i = 0; i < 12; i++) { const s = K.mesh(new THREE.CylinderGeometry(0.035, 0.035, R, 10), white); s.position.set(Math.cos((i * TAU) / 12) * R * 0.5, Math.sin((i * TAU) / 12) * R * 0.5, z); s.rotation.z = (i * TAU) / 12 - Math.PI / 2; spin.add(s); } }
        const hub = K.mesh(new THREE.CylinderGeometry(0.28, 0.28, 2.1, 24).rotateX(Math.PI / 2), red); spin.add(hub); for (const z of [-1.05, 1.05]) for (const s of [-1, 1]) { const L = Math.hypot(cy, R * 0.42), leg = K.mesh(new THREE.CylinderGeometry(0.1, 0.14, L, 12), white); leg.position.set(s * R * 0.21, cy / 2, z); leg.rotation.z = s * Math.atan2(R * 0.42, cy); c.add(leg); }
        c.add(K.country(0, 30, { back: 14, trees: 34, seed: 15 }));
      } else {
        // the machine: its white case, the round opening, and the drum of holed steel behind it, going round
        const D = 0.56, case0 = K.paint(0xf4f4f1), sh = new THREE.Shape(), H = cy + half; sh.moveTo(-half, 0); sh.lineTo(half, 0); sh.lineTo(half, H); sh.lineTo(-half, H); sh.closePath(); const hole = new THREE.Path(); hole.absarc(0, cy, R + 0.012, 0, TAU, true); sh.holes.push(hole);
        const front = K.mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false, curveSegments: 72 }), case0); front.position.z = 0.1; c.add(front); for (const s of [-1, 1]) { const q = K.rounded(0.03, H, D, 0.01, case0); q.position.set(s * (half - 0.015), H / 2, 0.1 - D / 2); c.add(q); } const lid = K.rounded(2 * half + 0.02, 0.03, D + 0.05, 0.01, case0); lid.position.set(0, H + 0.01, 0.11 - D / 2); c.add(lid);
        const rim = K.mesh(new THREE.TorusGeometry(R + 0.02, 0.018, 14, 90), steel); rim.position.set(0, cy, 0.135); c.add(rim); const dial = K.mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.03, 32).rotateX(Math.PI / 2), steel); dial.position.set(half * 0.62, H - 0.055, 0.145); c.add(dial); for (let i = 0; i < 3; i++) { const b = K.mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.012, 20).rotateX(Math.PI / 2), K.paint([0x2f77b5, 0x3f8f5a, 0xc8322c][i])); b.position.set(-half * 0.7 + i * 0.05, H - 0.055, 0.137); c.add(b); }
        const wall = new THREE.MeshStandardMaterial({ color: 0xb9c0c6, metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide }), tube = K.mesh(new THREE.CylinderGeometry(R, R, D - 0.08, 72, 1, true).rotateX(Math.PI / 2), wall); tube.position.z = 0.1 - (D - 0.08) / 2; spin.add(tube); const bk = K.mesh(new THREE.CircleGeometry(R, 72), new THREE.MeshStandardMaterial({ color: 0x8d959c, metalness: 0.6, roughness: 0.45 })); bk.position.z = 0.1 - D + 0.09; spin.add(bk);
        const holes = new THREE.InstancedMesh(new THREE.CircleGeometry(0.008, 10), new THREE.MeshBasicMaterial({ color: 0x22262a }), 150), m4 = new THREE.Matrix4(); let i = 0; for (let ring = 1; ring <= 5; ring++) for (let j = 0; j < ring * 10; j++) { const q = (j / (ring * 10)) * TAU, rr = (R * ring) / 5.6; holes.setMatrixAt(i++, m4.makeTranslation(rr * Math.cos(q), rr * Math.sin(q), 0.1 - D + 0.092)); } spin.add(holes);
        for (let b = 0; b < 3; b++) { const vane = K.rounded(0.05, 0.035, D - 0.12, 0.012, K.paint(0xdfe3e6)), q = (b * TAU) / 3 + 0.9; vane.position.set((R - 0.018) * Math.cos(q), (R - 0.018) * Math.sin(q), 0.1 - (D - 0.08) / 2); vane.rotation.z = q + Math.PI / 2; spin.add(vane); }
      }
      const f = figureOf(c, O, noun, { kg: m }), fit = wheel ? (f.person ? 1 : clamp(0.9 / Math.max(f.L, f.h), 0.1, 6)) : clamp((R * 0.62) / Math.max(f.L, f.h), 0.05, 4), q = new THREE.Group(); f.o.scale.multiplyScalar(fit); q.add(f.o); c.add(q);
      const seat = wheel ? new THREE.Group() : null; if (seat) { const pod = K.paint(0x2f77b5), fl = K.rounded(1.2, 0.08, 1.0, 0.03, pod), bk = K.rounded(1.2, 0.5, 0.07, 0.03, pod); fl.position.y = -1.95; bk.position.set(0, -1.7, -0.5); seat.add(fl, bk); for (const x of [-0.56, 0.56]) { const p = K.mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.95, 8), K.M.steel); p.position.set(x, -0.98, -0.45); p.rotation.x = 0.0; seat.add(p); } const bar = K.mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 8).rotateZ(Math.PI / 2), K.M.steel); bar.position.z = -0.45; seat.add(bar); f.o.position.y = -1.9; q.add(seat); }
      c.live((t, done, now) => { const p = P(t); spin.rotation.z = a(t); q.position.set(p.x, p.y, wheel ? 0 : -0.06); if (!wheel) q.rotation.z = a(t) + Math.PI / 2; f.live?.({ act: 'stand', now }); });
    },
    forces: (t) => { if (!fin(m)) { const p = P(t), u = a(t), o = [arrowAt(p.x, p.y, -Math.sin(u), Math.cos(u), R * 0.42, said('v', v('v'), 'm s^-1'), { z: 0.9, hue: 'vel' })]; if (fin(v('a')) && /accelerat/.test(words)) o.push(arrowAt(p.x, p.y, -Math.cos(u), -Math.sin(u), R * 0.36, said('a', v('a'), 'm s^-2'), { z: 0.9, hue: 'acc' })); return o; } const p = P(t), u = a(t), s = Math.sin(u), low = s < -0.94, top = s > 0.94, up = low || wheel, len = (F) => R * (0.22 + (0.72 * Math.abs(F)) / big), z = wheel ? 0.8 : 0.16, out = [arrowAt(p.x, p.y, 0, -1, len(m * g), low || top ? said('m g', m * g, 'N') : T`m g`, { z })];
      if ((low && fin(Rb)) || (top && fin(Nt))) { const F = low ? Rb : Nt; if (Math.abs(F) > 1e-9) out.push(arrowAt(p.x, p.y, 0, up === F > 0 ? 1 : -1, len(F), said(low ? 'R' : 'N', Math.abs(F), 'N'), { z })); } return out; },
    marks: () => [{ x: 0, y: cy - R, label: 'lowest point', small: true }],
  });
}

/* ── thrown up by a spring: pressed down on a bench, let go, off the spring as it straightens, up to its highest point ── */
export function sprungUp({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const m = v('m'), k = v('k'), x = v('x'), g = v('g') || 9.8, h = v('h') ?? (0.5 * k * x * x) / (m * g); if (![m, k, x, h].every(fin) || !(h > x)) return null;
  // the run as it is: pushed till the spring is straight, then on its own weight alone
  const dt = 2e-4, S = [[0, 0]]; { let s = 0, u = 0; for (let i = 0; i < 60000; i++) { const acc = s < x ? (k * (x - s)) / m - g : -g, um = u + (acc * dt) / 2; s += um * dt; const a2 = s < x ? (k * (x - s)) / m - g : -g; u = um + (a2 * dt) / 2; S.push([s, u]); if (u <= 0 && s > x) break; } }
  const real = (S.length - 1) * dt, tMax = clamp(real * 4, 3, 7) + 1.2, run = tMax - 1.2 - 0.6, at = (t) => S[clamp(Math.round(((clamp(t - 0.6, 0, run) / run) * real) / dt), 0, S.length - 1)], q = Math.min(1, 1.6 / h) * (h < 0.25 ? 0.25 / h : 1), H = h * q, X = x * q, l0 = Math.max(X * 1.45, 0.16), top = 0.92, y0 = top + 0.03 + l0 - X, y = (t) => y0 + at(t)[0] * q, jack = /jack-in-the-box|jack in the box/.test(words), noun = jack ? 'clown' : things[0]?.is || 'ball';
  return like('sprung', tMax, [mover('A', '', tMax, (t) => ({ x: 0, y: y(t) }), (t) => ({ x: 0, y: at(t)[1] }), { noPath: false, size: { lift: 0.05, r: 0.08, top: 0.14 } })], {
    backdrop: 'room', mood: 'day', ruler: false, ink: INK, room: { x0: -2.4, x1: 2.4 }, box: { xLo: -0.55 - H * 0.2, xHi: 0.55 + H * 0.2, yLo: top - 0.12, yHi: y0 + H + 0.24 }, cam: { fit: true, frame: 1.12, yaw: 16, pitch: 8, fov: 36, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX); c.add(K.bench(-1.6, 1.6, top, 0.85)); const plate = K.mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.03, 40), K.M.iron); plate.position.y = top + 0.015; c.add(plate);
      const turns = 7, pts = Array.from({ length: turns * 20 + 1 }, (_, i) => { const u = i / (turns * 20); return new THREE.Vector3(0.048 * Math.cos(u * turns * TAU), u, 0.048 * Math.sin(u * turns * TAU)); }), coil = K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 24, 0.0052, 8), K.M.steel), cap = K.mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 32), K.M.satin); coil.position.y = top + 0.03; c.add(coil, cap);
      if (jack) { const col = [0xc8322c, 0x2f77b5, 0xe0a02c, 0x3f8f5a], s = 0.24, hh = Math.min(0.2, l0 - X + 0.02), box = new THREE.Group(); [[0, s / 2], [s / 2, 0], [0, -s / 2], [-s / 2, 0]].forEach(([bx, bz], i) => { if (!i) return; const w = K.rounded(bx ? 0.012 : s, hh, bx ? s : 0.012, 0.004, K.paint(col[i])); w.position.set(bx, top + hh / 2, bz); box.add(w); }); const fr = K.rounded(s, hh * 0.42, 0.012, 0.004, K.paint(col[0])); fr.position.set(0, top + hh * 0.21, s / 2); const lid = K.rounded(s, 0.012, s, 0.004, K.paint(col[2])); lid.position.set(0, top + hh + s / 2, -s / 2 - 0.01); lid.rotation.x = Math.PI / 2; box.add(fr, lid); c.add(box); }
      let f; if (jack) { const O2 = O.build({ size: [0.16, 0.2, 0.14], parts: [{ s: 'cyl', r: 0.052, r2: 0.03, h: 0.08, at: [0, 0.04, 0], m: 'cloth', c: '#2f77b5' }, { s: 'ball', d: [0.09, 0.095, 0.09], at: [0, 0.12, 0], m: 'gloss', c: '#f0c9a8' }, { s: 'ball', d: [0.024, 0.024, 0.024], at: [0, 0.12, 0.047], m: 'gloss', c: '#d6262b' }, { s: 'cone', r: 0.042, h: 0.075, at: [0, 0.195, 0], m: 'cloth', c: '#e0a02c' }, { s: 'ball', d: [0.022, 0.022, 0.022], at: [0, 0.236, 0], m: 'gloss', c: '#d6262b' }, ...[-1, 1].flatMap((s) => [{ s: 'ball', d: [0.042, 0.042, 0.042], at: [s * 0.047, 0.142, 0], m: 'cloth', c: '#e2552c' }, { s: 'ball', d: [0.011, 0.014, 0.008], at: [s * 0.018, 0.135, 0.042], m: 'gloss', c: '#17191d' }]), { s: 'box', d: [0.03, 0.006, 0.006], at: [0, 0.095, 0.044], m: 'gloss', c: '#a3242a' }] }); f = { o: O2, h: 0.24, L: 0.12 }; }
      else { f = figureOf(c, O, noun, { kg: m }); const s = clamp(0.17 / Math.max(f.L, f.h), 0.02, 3); f.o.scale.multiplyScalar(s); f = { ...f, h: f.h * s }; } c.add(f.o);
      c.live((t, done, now) => { const s = at(t)[0] * q, l = Math.min(l0, l0 - X + s); coil.scale.y = l; cap.position.y = top + 0.03 + l; f.o.position.y = y(t) + 0.006; f.live?.({ now, act: 'stand' }); });
    },
    forces: (t) => { const [s, u] = at(t), out = [arrowAt(0, y(t) + 0.08, 0, -1, 0.16, T`m g`, { z: 0.12 })], push = k * (x - s); if (push > 0) out.push(arrowAt(-0.1, y(t), 0, 1, 0.1 + (0.2 * push) / (k * x), T`${n3(push)} [N]`, { z: 0.12 })); if (u > 0.02) out.push(arrowAt(0.12, y(t) + 0.08, 0, 1, 0.08 + (0.24 * u) / Math.max(...S.map((e) => e[1])), T`${n3(u)} [m s^-1]`, { z: 0.12, hue: 'vel' })); return out; },
    marks: (t) => [{ x: -0.34, y: y0, label: 'let go here', small: true }, ...(t >= tMax - 1.25 ? [{ x: -0.34, y: y0 + H, label: T`${n3(h)} [m] ${'up'}` }] : [])],
  });
}

/* ── a steady climb: up a tree, a rope or a wall, hand over hand, the same distance every second ── */
export function climbsUp({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const m = v('m'), sp = v('v'), P0 = v('P'), W = v('W'); if (![m, sp].every(fin) || !(sp > 0)) return null;
  const noun = things[0]?.is || 'person', tMax = 5, rise = clamp(sp * tMax, 0.9, 4.5), y0 = 0.55, y = (t) => y0 + (rise * clamp(t, 0, tMax)) / tMax, top = y0 + rise + 2.2, tree = /\b(tree|trunk|branch|woodpecker|squirrel)\b/.test(words), wall = /\b(wall|cliff|rock|building|skyscraper|tower)\b/.test(words) && !tree, free = /\b(balloon|helicopter|drone|rocket|bird|flies|rises|eagle|lift|crane|winch|hoist)\b/.test(words) && !tree && !wall;
  return like('climbs', tMax, [mover('A', '', tMax, (t) => ({ x: 0, y: y(t) }), () => ({ x: 0, y: sp }), { size: { lift: 0.4, r: 0.4, top: 0.9 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -1.7, xHi: 1.7, yLo: 0, yHi: top }, cam: { fit: true, frame: 1.08, yaw: 18, pitch: 5, fov: 36, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), f = figureOf(c, O, noun, { kg: m }), big = Math.max(f.L, f.h), s = clamp(0.62 / big, 1, 4), g = new THREE.Group(), it = new THREE.Group(); if (!f.person) f.o.scale.multiplyScalar(s); const L = f.L * (f.person ? 1 : s), H = f.h * (f.person ? 1 : s); let near = 0.1;
      if (tree) { const bark = K.matt(0x6a5138, { roughness: 1 }), trunk = K.mesh(new THREE.CylinderGeometry(0.24, 0.36, top + 3, 18, 12), bark); trunk.position.set(0.32, (top + 3) / 2, 0); c.add(trunk); near = 0.02; for (let i = 0; i < 26; i++) { const a = i * 2.4, b = K.rounded(0.03, 0.3 + 0.2 * ((i * 7) % 5) / 5, 0.05, 0.01, K.matt(i % 2 ? 0x57422d : 0x7b6044, { roughness: 1 })); const yy = 0.2 + (i / 26) * top, rr = 0.355 - 0.115 * (yy / (top + 3)); b.position.set(0.32 + rr * Math.cos(a), yy, rr * Math.sin(a)); b.rotation.y = -a; c.add(b); } const br = K.mesh(new THREE.CylinderGeometry(0.05, 0.1, 1.5, 10), bark); br.position.set(1.0, top - 0.5, -0.2); br.rotation.z = -1.1; c.add(br); for (const [lx, ly, lz] of [[1.6, top - 0.1, -0.2], [1.2, top + 0.4, -0.5], [0.2, top + 1.2, 0]]) { const lf = K.mesh(new THREE.IcosahedronGeometry(0.75, 2), K.matt(0x4c7a37, { roughness: 1, flatShading: true })); lf.position.set(lx, ly, lz); c.add(lf); } }
      else if (wall) { const w = K.rounded(1.2, top + 3, 3.4, 0.02, K.matt(0xa7785f, { roughness: 1 })); w.position.set(0.95, (top + 3) / 2, -0.3); c.add(w); for (let i = 0; i * 0.32 < top + 1; i++) { const h = K.rounded(0.07, 0.06, 0.1, 0.02, K.paint([0xe0a02c, 0x2f77b5, 0xc8322c][i % 3])); h.position.set(0.33, 0.3 + i * 0.32, (i % 2 ? 1 : -1) * 0.18); c.add(h); } }
      else if (!free) { const rope = K.mesh(new THREE.CylinderGeometry(0.018, 0.018, top + 0.6, 10), K.M.cord), beam = K.rounded(0.16, 0.16, 3, 0.02, K.M.darkWood); rope.position.set(0.14, (top + 0.6) / 2, 0); beam.position.set(0.14, top + 0.6, 0); c.add(rope, beam); for (const z of [-1.4, 1.4]) { const p = K.rounded(0.14, top + 0.6, 0.14, 0.02, K.M.darkWood); p.position.set(0.14, (top + 0.6) / 2, z); c.add(p); } }
      // (an animal goes up a trunk or a wall on its feet: turned to stand on it)
      if (!f.person && !free) { f.o.position.set(-L * 0.05, -0.0, 0); it.rotation.z = Math.PI / 2; it.add(f.o); it.position.set(near, 0, 0); if (tree) it.position.x = 0.02; } else it.add(f.o); g.add(it); c.add(g, K.country(0, 26, { back: 12, trees: 32, seed: 19 })); void H;
      c.live((t, done, now) => { const q = y(t), u = (t / tMax) * rise * 5; g.position.set(tree && !f.person ? 0 : f.person ? -0.16 : 0, q, tree || wall ? 0 : 0); f.step?.(t * 0.5); if (f.person) f.live({ act: 'stand', now, pose: { sN: 2.6 + 0.4 * Math.sin(u), sF: 2.6 - 0.4 * Math.sin(u), eN: 0.5 - 0.35 * Math.sin(u), eF: 0.5 + 0.35 * Math.sin(u), aN: 0.05, aF: 0.05, hN: 0.7 + 0.35 * Math.sin(u), hF: 0.7 - 0.35 * Math.sin(u), kN: 1.1, kF: 1.1, lean: 0.04 } }); else f.live?.({ now }); });
    },
    forces: (t) => [arrowAt(-0.42, y(t) + 0.3, 0, -1, 0.8, fin(W) ? T`${n3(W)} [N]` : T`m g`, { z: 0.3 }), arrowAt(-0.72, y(t) + 0.3, 0, 1, 0.7, T`${n3(sp)} [m s^-1]`, { z: 0.3, hue: 'vel' })],
    marks: () => (fin(P0) ? [{ x: -1.1, y: 0.12, z: 0.4, label: bare(P0, 'W') }] : []),
  });
}

/* ── a smooth run down: a half pipe from lip to lip, or a hill with a dip at its foot, the speed the height gives it ── */
export function smoothRun({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const h = v('h'), u = v('u') || 0, V = v('v'), g = v('g') || 9.8; if (![h, V].every(fin) || !(h > 0)) return null;
  const pipe = /half-?\s?pipe|quarter-?\s?pipe|\bbowl\b/.test(words), q = h > 6 ? 6 / h : h < 1.4 ? 1.4 / h : 1, H = h * q, flatL = pipe ? H * 0.7 : H, runL = pipe ? H : H * 2;
  // the shape, from the top at the left: a quarter circle in and one out; or a smooth hill and a level run
  const curve = []; if (pipe) { for (let i = 0; i <= 40; i++) { const a = (i / 40) * (Math.PI / 2); curve.push([-flatL / 2 - H * Math.cos(a), H - H * Math.sin(a)]); } for (let i = 1; i <= 40; i++) { const a = (i / 40) * (Math.PI / 2); curve.push([flatL / 2 + H * Math.sin(a), H - H * Math.cos(a)]); } } else { for (let i = 0; i <= 70; i++) { const s = i / 70; curve.push([-runL / 2 + runL * s - flatL / 2, (H * (1 + Math.cos(Math.PI * (0.2 + 0.8 * s)))) / (1 + Math.cos(0.2 * Math.PI))]); } curve.push([runL / 2 + flatL / 2, 0]); }
  const seg = [0]; for (let i = 1; i < curve.length; i++) seg.push(seg[i - 1] + Math.hypot(curve[i][0] - curve[i - 1][0], curve[i][1] - curve[i - 1][1])); const total = seg.at(-1), spot = (s) => { const x = clamp(s, 0, total); let i = 1; while (i < seg.length - 1 && seg[i] < x) i++; const p = (x - seg[i - 1]) / Math.max(seg[i] - seg[i - 1], 1e-9), a = curve[i - 1], b = curve[i]; return { x: a[0] + (b[0] - a[0]) * p, y: a[1] + (b[1] - a[1]) * p, th: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
  // how fast at each height is energy's; how long each bit takes follows from it
  const now = (y) => Math.sqrt(Math.max(u * u + 2 * g * (h - y / q), 0)), rec = [[0, 0]]; { let s = total * 0.004, t = 0; const dt = 0.004; while (s < total - 1e-3 && t < 40) { const w = Math.max(now(spot(s).y), 0.04 * V) * q; s += w * dt; t += dt; rec.push([t, s]); } } const Tm = rec.at(-1)[0], tMax = Tm, sAt = (t) => { const i = clamp(Math.round(clamp(t, 0, tMax) / 0.004), 0, rec.length - 1); return rec[i][1]; };
  const sLow = seg[pipe ? 40 : 70] + (pipe ? 0 : flatL * 0.2), noun = things[0]?.is || 'child', sits = /slide|chute|toboggan|flume/.test(words), coaster = /roller-?\s?coaster/.test(words), snow = /\b(snow|ski\w*|toboggan|sledge|sled)\b/.test(words);
  return like('smooth', tMax, [mover('A', '', tMax, (t) => { const p = spot(sAt(t)); return { x: p.x, y: p.y }; }, (t) => { const p = spot(sAt(t)), w = now(p.y); return { x: w * Math.cos(p.th), y: w * Math.sin(p.th) }; }, { noPath: false, size: { lift: 0.8, r: 0.4, top: 1.7 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: curve[0][0] - 1.2, xHi: curve.at(-1)[0] + 0.8, yLo: 0, yHi: H + 2.3 }, cam: { fit: true, frame: 1.06, yaw: 18, pitch: 10, fov: 38, lookY: 0.45, lim: 65 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), W = pipe ? 3.6 : coaster ? 1.3 : sits ? 1.1 : 2.8, sh = new THREE.Shape(); sh.moveTo(curve[0][0] - (pipe ? 1.1 : 0.8), 0); sh.lineTo(curve[0][0] - (pipe ? 1.1 : 0.8), H); for (const [x, y] of curve) sh.lineTo(x, Math.max(y, 0.02)); if (pipe) { sh.lineTo(curve.at(-1)[0] + 1.1, H); sh.lineTo(curve.at(-1)[0] + 1.1, 0); } else sh.lineTo(curve.at(-1)[0], 0); sh.closePath();
      const body = snow ? K.matt(0xeef3f7, { roughness: 1 }) : pipe ? K.matt(0xc9b18c, { roughness: 0.7 }) : sits ? K.paint(0x2f77b5) : K.M.concrete;
      if (coaster) { for (const z of [-0.42, 0.42]) { const t = K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curve.map(([x, y]) => new THREE.Vector3(x, y + 0.02, z))), 200, 0.06, 10), K.paint(0xc8322c)); c.add(t); } for (let s = 0.3; s < total; s += 0.7) { const p = spot(s), tie = K.rounded(0.09, 0.05, 0.95, 0.01, K.M.steel); tie.position.set(p.x, p.y - 0.05, 0); tie.rotation.z = p.th; c.add(tie); } for (let s = 0.5; s < total; s += 2) { const p = spot(s); if (p.y < 0.5) continue; for (const z of [-0.6, 0.6]) { const leg = K.mesh(new THREE.CylinderGeometry(0.06, 0.08, p.y, 10), K.paint(0xf2efe8)); leg.position.set(p.x, p.y / 2 - 0.05, z); c.add(leg); } } }
      else { const e = K.mesh(new THREE.ExtrudeGeometry(sh, { depth: W, bevelEnabled: false }), body); e.position.z = -W / 2; c.add(e); if (sits) for (const z of [-W / 2, W / 2]) c.add(K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curve.map(([x, y]) => new THREE.Vector3(x, y + 0.16, z))), 160, 0.09, 10), K.paint(0xe0a02c))); if (pipe) for (const x of [curve[0][0], curve.at(-1)[0]]) { const cope = K.mesh(new THREE.CylinderGeometry(0.05, 0.05, W, 14).rotateX(Math.PI / 2), K.M.steel); cope.position.set(x, H, 0); c.add(cope); } }
      c.add(K.country(0, Math.max(26, runL * 2.4), { back: 13, trees: 34, seed: 27 }));
      const g = new THREE.Group(), lie = new THREE.Group(), f = figureOf(c, O, coaster && /particle|child|person/.test(noun) ? 'roller coaster car' : noun, { kg: v('m') }), tooBig = Math.max(f.h, f.L) > H * 0.8 ? (H * 0.8) / Math.max(f.h, f.L) : 1; f.o.scale.multiplyScalar(tooBig); lie.add(f.o); g.add(lie); c.add(g); if (snow && f.person && /toboggan|sledge|sled/.test(words)) { const sl = O.build(objectOf('sledge')); g.add(sl); lie.position.y = 0.3; }
      c.live((t, done, nw) => { const s = sAt(t), p = spot(s); g.position.set(p.x, p.y + (coaster ? 0.08 : sits ? 0.02 : 0), 0); g.rotation.z = p.th; if (f.person) { const sit = sits || /toboggan|sledge|sled/.test(words); f.live({ act: sit ? 'sit' : 'stand', now: nw, pose: sit ? { hN: 1.45, hF: 1.45, kN: 0.25, kF: 0.25, sN: 0.5, sF: 0.5, eN: 0.5, eF: 0.5, lean: 0.22 } : { hN: 0.75, hF: 0.35, kN: 0.95, kF: 0.75, sN: 1.0, sF: -0.7, eN: 0.35, eF: 0.35, aN: 0.5, aF: 0.5, lean: 0.32 } }); if (sit) lie.position.y = (snow ? 0.3 : 0.06) - 0.06 * f.h; } else f.live?.({ now: nw }); f.spin ? f.spin(s) : f.roll?.(s); });
    },
    forces: (t) => { const p = spot(sAt(t)), w = now(p.y), low = p.y < 0.02 * H, L = 0.35 + (1.5 * w) / Math.max(V, 1e-6), out = [arrowAt(p.x, p.y + 0.9, 0, -1, 0.9, T`m g`, { z: 0.5 })]; if (w > 0.03 * V) out.push(arrowAt(p.x + 0.2 * Math.cos(p.th), p.y + 0.55, Math.cos(p.th), Math.sin(p.th), L, low ? said('v', V, 'm s^-1') : T`${n3(w)} [m s^-1]`, { z: 0.5, hue: 'vel' })); return out; },
    marks: () => [{ x: curve[0][0] - 0.5, y: H, z: 0.6, label: T`${n3(h)} [m]` }, ...(sLow ? [] : [])],
  });
}

/* ── flying through moving air, seen from above and behind: the nose one way, the wind another, the track between them ── */
/** … or a boat through the water, and the current that carries it */
export function windFlight({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const V = v('V'), B = v('B'), W = v('W'), D = v('D'), S = v('S'), C = v('C'); if (![V, B, W, D, S, C].every(fin)) return null; const rad = Math.PI / 180, E = (b) => ({ x: Math.sin(b * rad), z: -Math.cos(b * rad) });
  const k = 11 / Math.max(V, S, W, 1e-9), e = E(B), w = E(D), s = E(C), L = S * k, tMax = 6, p1 = { x: e.x * V * k, z: e.z * V * k }, p2 = { x: s.x * L, z: s.z * L }, mid = { x: (Math.min(0, p1.x, p2.x) + Math.max(0, p1.x, p2.x)) / 2, z: (Math.min(0, p1.z, p2.z) + Math.max(0, p1.z, p2.z)) / 2 }, at = (x, z) => ({ x: x - mid.x, z: z - mid.z }), O0 = at(0, 0), P1 = at(p1.x, p1.z), P2 = at(p2.x, p2.z), u = (t) => clamp(t / (tMax - 1.2), 0, 1), pos = (t) => ({ x: O0.x + p2.x * u(t), z: O0.z + p2.z * u(t) });
  const noun = things[0]?.is || 'aeroplane', sea = /\b(?:current|tide|stream|still water)\b/.test(words), fly = sea ? 0.05 : 2.4, plane = !sea && /\b(aircraft|aeroplane|airplane|plane|jet|glider)\b/.test(noun), hw = 11, hd = 8, unit = (sym, x) => said(sym, x, 'm s^-1');
  return like('windy', tMax, [mover('A', '', tMax, (t) => ({ x: pos(t).x, y: fly }), () => ({ x: S * s.x, y: 0 }), { zAt: (t) => pos(t).z, size: { lift: 0.6, r: 1.6, top: 1.4 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -hw, xHi: hw, yLo: -1, yHi: hd }, cam: { fit: true, frame: 1, yaw: 0, pitch: 50, fov: 38, lookY: 0.32, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), ground = K.mesh(new THREE.PlaneGeometry(900, 900), sea ? new THREE.MeshPhysicalMaterial({ color: 0x2f7b98, roughness: 0.22, clearcoat: 0.8 }) : K.matt(0x86ab69, { roughness: 1 }), false); ground.rotation.x = -Math.PI / 2; ground.position.y = sea ? 0.03 : 0; ground.receiveShadow = true; c.add(ground);
      // the country underneath: fields in their hedges, a lane and a few small trees, far below
      const cols = [0x93b56c, 0xb9b765, 0x7fa55f, 0xcdbf74, 0x9dbd77, 0x88a95a]; if (!sea) for (let i = -7; i <= 7; i++) for (let j = -6; j <= 5; j++) { const h = Math.abs((i * 37 + j * 91 + i * j * 13) % 6), q = new THREE.Mesh(new THREE.PlaneGeometry(3.86, 3.36).rotateX(-Math.PI / 2), K.matt(cols[h], { roughness: 1 })); q.position.set(i * 4 + (j % 2) * 0.9, 0.012, j * 3.5); q.receiveShadow = true; c.add(q); }
      const lane = new THREE.Mesh(new THREE.PlaneGeometry(90, 0.34).rotateX(-Math.PI / 2), K.matt(0xcfc9ba, { roughness: 1 })); lane.position.set(0, 0.03, 3.4); lane.rotation.y = 0.16; if (!sea) c.add(lane);
      const tuft = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.26, 1), K.matt(0x3f6d35, { roughness: 1, flatShading: true }), 90), m4 = new THREE.Matrix4(); for (let i = 0; i < 90; i++) m4.makeTranslation(((i * 7.13) % 44) - 22, 0.16, ((i * 3.77) % 30) - 16), tuft.setMatrixAt(i, m4); tuft.castShadow = true; if (!sea) c.add(tuft);
      // north, on the ground at the corner
      const wh = new THREE.MeshBasicMaterial({ color: 0xffffff }), nx = -hw + 1.6, nz = -2.4, pin = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 1.7).rotateX(-Math.PI / 2), wh); pin.position.set(nx, 0.06, nz); const tip = new THREE.Mesh(new THREE.CircleGeometry(0.34, 3, Math.PI / 6 + Math.PI / 3).rotateX(-Math.PI / 2), wh); tip.position.set(nx, 0.06, nz - 1); c.add(pin, tip);
      const dots = Array.from({ length: 30 }, (_, i) => { const q = new THREE.Mesh(new THREE.CircleGeometry(0.1, 14).rotateX(-Math.PI / 2), wh), a = i / 29; q.position.set(O0.x + p2.x * a, 0.07, O0.z + p2.z * a); q.userData.a = a; c.add(q); return q; });
      let o, prop = null, f = null; if (plane && /\bjet|aircraft\b/.test(noun) && V > 90) { const A = airliner(THREE, {}); o = A.o; A.gear?.(0); } else if (plane) { const A = lightPlane(THREE, {}); o = A.o; prop = A.spin; } else { f = figureOf(c, O, noun); o = f.o; }
      const bx = new THREE.Box3().setFromObject(o), z = bx.getSize(new THREE.Vector3()), g = new THREE.Group(), q = new THREE.Group(); o.position.sub(bx.getCenter(new THREE.Vector3())); q.add(o); q.scale.setScalar(2.7 / Math.max(z.x, z.z, z.y)); g.add(q); g.rotation.y = Math.atan2(-e.z, e.x); c.add(g);
      // the wind itself: pale streaks blowing across, all one way
      const st = Array.from({ length: 26 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.045).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false })); m.rotation.y = Math.atan2(-w.z, w.x); m.userData.p = [((i * 5.3) % 24) - 12, ((i * 3.1) % 17) - 8.5, 1.2 + (i % 4) * 0.5]; c.add(m); return m; });
      c.live((t, done, now) => { const p = pos(t); g.position.set(p.x, fly + 0.04 * Math.sin((now || 0) / 600), p.z); for (const d of dots) d.visible = d.userData.a <= u(t); st.forEach((m) => { const [a, b, y] = m.userData.p, r = ((t * W * k) / tMax) * 1.4, wrap = (x, h) => ((((x + h) % (2 * h)) + 2 * h) % (2 * h)) - h; m.position.set(wrap(a + w.x * r, 13), y, wrap(b + w.z * r, 9)); }); prop?.(now || 0); f?.live?.({ now, act: 'fly' }); });
    },
    forces: (t) => { const p = pos(t), A = (x, z, d, len, label) => ({ ...arrowAt(x, fly + 0.3, d.x, 0, len, label, { z, dz: d.z, hue: 'vel' }), solid: true }); if (t < tMax - 1.25) return [A(p.x + e.x * 1.4, p.z + e.z * 1.4, e, V * k * 0.42, unit('V', V)), A(p.x + w.x * 0.4, p.z + w.z * 0.4, w, Math.max(0.9, W * k * 0.42), unit('W', W))];
      return [A(O0.x, O0.z, e, V * k, unit('V', V)), A(P1.x, P1.z, w, W * k, unit('W', W)), A(O0.x, O0.z, s, L, unit('S', S))]; },
    marks: (t) => [{ x: -hw + 1.6, y: 0.1, z: -4.1, label: 'N' }, ...(t >= tMax - 1.25 ? [{ x: P2.x, y: 0.2, z: P2.z + 0.9, label: T`${'bearing'} ${num(Math.round(C * 10) / 10)}°` }] : [])],
  });
}

/* ── a board over a pool, held down at its end and propped a little way along, somebody out at the far end of it ── */
export function overBoard({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const L = v('L'), d = v('d'), x3 = v('x'), M = v('M') || 0, D = v('D'), U = v('U'), W = v('W'); if (![L, d, D, U, W].every(fin) || !(L > 0)) return null;
  const k = clamp(L, 2.6, 6) / L, X = (x) => (x - L * 0.5) * k, half = (L * k) / 2, H = 1.45, G0 = 0.4, th = 0.07, g = v('g') || 9.8, who = M ? things[1]?.is || 'diver' : null, big = Math.max(D, U, W, M * g), len = (f) => 0.3 + (0.95 * f) / big, edge = X(d) + 0.45, tMax = 4;
  return like('board', tMax, [mover('b', '', tMax, () => ({ x: 0, y: H }), () => ({ x: 0, y: 0 }), { size: { lift: 0, r: half, top: 0.3 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -half - 0.9, xHi: half + 0.9, yLo: 0, yHi: H + (who ? 2.35 : 1.6) }, cam: { fit: true, frame: 1.1, yaw: 18, pitch: 13, fov: 38, lookY: 0.45, lim: 65 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), tile = K.matt(0xe6e1d5, { roughness: 0.8 }), wet = new THREE.MeshPhysicalMaterial({ color: 0x3fa9c9, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.9 });
      // the deck round three sides of the pool, its rim, the water a hand below it
      const deck = (x0, x1, z0, z1) => { const q = K.rounded(x1 - x0, G0, z1 - z0, 0.02, tile); q.position.set((x0 + x1) / 2, G0 / 2, (z0 + z1) / 2); c.add(q); }, x9 = half + 9; deck(-half - 5, edge, -6, 5); deck(edge, x9, -6, -4.2); deck(x9, x9 + 3, -6, 5); const water = new THREE.Mesh(new THREE.PlaneGeometry(x9 - edge, 12, 40, 30).rotateX(-Math.PI / 2), wet); water.position.set((edge + x9) / 2, G0 - 0.14, 1.8); water.receiveShadow = true; c.add(water);
      for (let i = 0; i * 0.5 < x9 - edge; i++) { const q = K.rounded(0.46, 0.04, 0.24, 0.01, K.paint(i % 2 ? 0x2f77b5 : 0xf4f4f1)); q.position.set(edge + 0.25 + i * 0.5, G0 + 0.02, -4.08); c.add(q); } for (const z of [-2.2, 1.0]) for (let i = 0; i * 0.3 < x9 - edge; i++) { const f = K.mesh(new THREE.SphereGeometry(0.07, 12, 8), K.paint(i % 4 < 2 ? 0xc8322c : 0xf4f4f1)); f.position.set(edge + 0.2 + i * 0.3, G0 - 0.12, z); c.add(f); }
      const pl = K.rounded(2 * half, th, 0.5, 0.02, K.paint(0x9fd0de)), grip = K.rounded(half * 0.9, 0.008, 0.46, 0.003, K.matt(0xeeeae0, { roughness: 1 })); pl.position.y = H + th / 2; grip.position.set(half * 0.5, H + th + 0.003, 0); c.add(pl, grip);
      // the end: a block bolted down over it; the prop: a roller on its stand
      const base = K.rounded(0.42, H - G0, 0.62, 0.03, K.M.concrete), clampB = K.rounded(0.3, 0.06, 0.62, 0.01, K.M.steel); base.position.set(X(0) + 0.16, (H + G0) / 2, 0); clampB.position.set(X(0) + 0.14, H + th + 0.03, 0); c.add(base, clampB); for (const z of [-0.24, 0.24]) { const b = K.mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.05, 6), K.M.iron); b.position.set(X(0) + 0.14, H + th + 0.08, z); c.add(b); }
      const roll = K.mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.6, 28).rotateX(Math.PI / 2), K.M.steel); roll.position.set(X(d), H - 0.075, 0); c.add(roll); for (const z of [-0.27, 0.27]) for (const s of [-1, 1]) { const l = K.mesh(new THREE.CylinderGeometry(0.03, 0.03, H - G0, 12), K.M.steel); l.position.set(X(d) + s * 0.1, (H + G0 - 0.07) / 2, z); l.rotation.z = s * 0.2; c.add(l); }
      if (who) { const f = figureOf(c, O, who, { kg: M }); f.o.position.set(clamp(X(x3), -half + 0.2, half - 0.2), H + th, 0); c.add(f.o); c.live((t, dn, now) => f.live?.({ act: 'stand', now })); } c.add(K.country(0, 30, { back: 16, trees: 30, seed: 12 }));
    },
    forces: () => [arrowAt(X(0) + 0.02, H, 0, -1, len(D), said('D', D, 'N'), { z: 0.42 }), arrowAt(X(d), H + th, 0, 1, len(U), said('U', U, 'N'), { z: 0.3 }), arrowAt(0, H, 0, -1, len(W), said('W', W, 'N'), { z: 0.3 }), ...(M ? [arrowAt(clamp(X(x3), -half + 0.2, half - 0.2), H, 0, -1, len(M * g), T`${n3(M * g)} [N]`, { z: 0.3 })] : [])],
    marks: () => [{ x: (X(0) + X(d)) / 2, y: G0 + 0.1, z: 0.6, label: T`${n3(d)} [m]`, small: true }],
  });
}

/* ── hauled on a rope by whatever pulls it: a horse and its barge, a husky and its sledge ── */
export function hauled({ words, v, like, mover, arrowAt, castPlain, figureOf, makeObjects }) {
  const a = v('a'), D = v('D'), Te = v('T'), R1 = v('R1'), R2 = v('R2'), m1 = v('m1') ?? v('m', 'A'), m2 = v('m2') ?? v('m', 'B'); if (![a, m1, m2].every(fin)) return null;
  const { names } = castPlain(words, { A: m1, B: m2 }), who = names.A, what = names.B || (/\bbarge\b/.test(words) ? 'barge' : null); if (!who || !what || /\b(car|lorry|truck|van|tractor|bus|locomotive|engine|coach|taxi|jeep)\b/.test(who)) return null;
  const canal = /\b(barge|boat|canoe|narrowboat|raft)\b/.test(what), snow = /\b(sledge|sled|sleigh|snow|ice|husky|huskies)\b/.test(words), tMax = 6, s = (t) => 0.5 * a * clamp(t, 0, tMax) ** 2 * (a > 0.6 ? 0.6 / a : 1), big = Math.max(D || 0, Te || 0, R1 || 0, R2 || 0, 1e-6), len = (f) => 1.1 + (1.5 * f) / big, z1 = canal ? 1.5 : 0.4, z2 = canal ? -2.1 : 0.4, sz = {};
  const LB = canal ? 7.6 : 1.9, gap = canal ? 3.6 : 1.5, xB = -gap - LB / 2;
  return like('hauled', tMax, [mover('A', '', tMax, (t) => ({ x: s(t), y: 0 }), (t) => ({ x: a * t, y: 0 }), { size: { lift: 0.8, r: 1.2, top: 1.9 }, line: true })], {
    backdrop: snow ? 'snow' : 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: xB - LB / 2 - 0.8, xHi: s(tMax) + 3.4, yLo: 0, yHi: 3 }, cam: { fit: true, frame: 1.06, yaw: 16, pitch: 12, fov: 38, lookY: 0.35, lim: 70 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), flat = (w, d, x, z, m, y) => { const q = K.mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m, false); q.position.set(x, y, z); q.receiveShadow = true; c.add(q); };
      flat(300, 200, 0, 0, snow ? K.matt(0xf1f5f8, { roughness: 1 }) : K.matt(0x8db26b, { roughness: 1 }), -0.02);
      if (canal) { flat(300, 1.7, 0, z1, K.matt(0xcbb892, { roughness: 1 }), 0.01); flat(300, 4.8, 0, -2.2, new THREE.MeshPhysicalMaterial({ color: 0x4d7f86, roughness: 0.12, clearcoat: 0.9 }), 0.012); for (const z of [0.28, -4.7]) { const e = K.rounded(300, 0.16, 0.24, 0.02, K.M.concrete); e.position.set(0, 0.06, z); c.add(e); } }
      const A = figureOf(c, O, who, { kg: m1 }), gA = new THREE.Group(); gA.add(A.o); gA.position.z = z1; c.add(gA); const B = what === 'barge' ? { o: O.build(objectOf('barge')), L: 7.6, h: 1.7 } : figureOf(c, O, what, { kg: m2 }), gB = new THREE.Group(), kb = LB / B.L; B.o.scale.multiplyScalar(clamp(kb, 0.3, 3)); gB.add(B.o); gB.position.set(xB, canal ? -0.12 : 0, z2); c.add(gB); sz.hA = A.person ? A.h * 0.55 : A.h * 0.52; sz.LA = A.L; sz.hB = canal ? 0.75 : 0.32;
      const rope = K.mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 8), K.M.cord), up = new THREE.Vector3(0, 1, 0); c.add(rope); c.add(snow ? K.country(0, 34, { back: 14, trees: 26, seed: 8, winter: true }) : K.country(0, 34, { back: 14, trees: 34, seed: 8 }));
      c.live((t, done, now) => { const q = s(t); gA.position.x = q; gB.position.x = q + xB; const p = new THREE.Vector3(q - A.L * 0.12, sz.hA, z1), e = new THREE.Vector3(q + xB + LB / 2 - 0.1, sz.hB, z2), d = p.clone().sub(e); rope.position.copy(e).addScaledVector(d, 0.5); rope.scale.y = d.length(); rope.quaternion.setFromUnitVectors(up, d.normalize()); A.step?.(q); if (A.person) A.live({ act: q > 0 ? 'walk' : 'stand', now, s: q }); B.roll?.(q); });
    },
    forces: (t) => { const x = s(t), out = []; if (D > 0) out.push(arrowAt(x + 1.2, 1.1, 1, 0, len(D), said('D', D, 'N'), { z: z1 })); if (Te > 0) out.push(arrowAt(x + xB + LB / 2, 0.8, 1, 0, len(Te), said('T', Te, 'N'), { z: z2 + 0.2 })); if (R2 > 0) out.push(arrowAt(x + xB - LB / 2, 0.7, -1, 0, len(R2), said('R_2', R2, 'N'), { z: z2 })); if (R1 > 0) out.push(arrowAt(x - 0.9, 1.5, -1, 0, len(R1), said('R_1', R1, 'N'), { z: z1 })); return out; },
    marks: () => [],
  });
}

/** who or what does the pulling, read off the words: "a husky pulls a sledge" */
const pullerIn = (words) => { const m = /\b(?:an?|the|her|his|one|two)\s+((?:[a-z-]+\s+){0,2}?[a-z-]+)\s+(?:of mass [\d.]+ ?kg\s+)?(?:is |are )?(?:pull(?:s|ing)?|drag(?:s|ging)?|haul(?:s|ing)?|tow(?:s|ing)?)\b/.exec(words); return m ? m[1].split(' ').at(-1) : null; };

/* ── dragged along the level on a rope at an angle: a husky and its sledge, a child and a toy, a man and a crate ── */
export function dragged({ words, things, v, like, mover, arrowAt, castPlain, figureOf, makeObjects }) {
  const m = v('m'), Pq = v('P'), th = v('theta'), a = v('a') || 0, R = v('R'), Fr = v('F'); if (![m, Pq, th].every(fin) || th < 3 || th > 70 || !/pull|drag|haul|tow/.test(words)) return null;
  const { names, sizeOf } = castPlain(words, { A: m }), what = names.A || things[0]?.is || 'crate', who = pullerIn(words), g = v('g') || 9.8, snow = /\b(snow|ice|husky|huskies|sledge|sled|sleigh)\b/.test(words) && !/grass|sand/.test(words), rad = (th * Math.PI) / 180;
  const [LB, hB] = sizeOf(what, m), real = 0.5 * Math.abs(a) * 16, k = real > 5 ? 5 / real : 1, steady = !a && /constant|steady|uniform/.test(words), tMax = 4, s = (t) => (steady ? 0.8 * clamp(t, 0, tMax) : 0.5 * a * clamp(t, 0, tMax) ** 2 * k), big = Math.max(Pq, m * g, 1e-9), len = (f) => 0.35 + (0.95 * Math.abs(f)) / big;
  const see = { y1: 1, x1: 1.4 }, y0 = Math.max(0.12, hB * 0.45);
  return like('dragged', tMax, [mover('A', '', tMax, (t) => ({ x: s(t), y: 0 }), (t) => ({ x: steady ? 0.8 : a * t, y: 0 }), { size: { lift: hB / 2, r: LB / 2, top: hB }, line: true })], {
    backdrop: snow ? 'snow' : 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -LB / 2 - 1.3, xHi: s(tMax) + LB / 2 + 3.2, yLo: 0, yHi: Math.max(2, hB + 1.3) }, cam: { fit: true, frame: 1.08, yaw: 18, pitch: 9, fov: 38, lookY: 0.4, lim: 65 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), B = figureOf(c, O, what, { kg: m }), gB = new THREE.Group(), A = figureOf(c, O, who || 'person', {}), gA = new THREE.Group(); gB.add(B.o); gA.add(A.o); c.add(gB, gA);
      if (snow) { const f = K.mesh(new THREE.PlaneGeometry(400, 300).rotateX(-Math.PI / 2), K.matt(0xf1f5f8, { roughness: 1 }), false); f.position.y = 0.004; f.receiveShadow = true; c.add(f); }
      // the rope leaves the thing at the angle the question gives, and is as long as it takes to reach whoever pulls
      const up = A.person ? A.h * 0.55 : A.h * 0.58, y1 = Math.max(up, y0 + 0.14), gap = clamp((y1 - y0) / Math.tan(rad), 0.35, 3.2), yT = y0 + gap * Math.tan(rad); see.y1 = yT; see.x1 = LB / 2 + gap; const cd = K.cord(0.012); c.add(cd.o); const behind = A.person ? 0.12 : A.L * 0.18;
      c.add(K.country(0, 26, { back: 11, trees: 30, seed: 31 }));
      c.live((t, done, now) => { const q = s(t); gB.position.x = q; gA.position.x = q + see.x1 + behind; cd.set({ x: q + LB / 2 - 0.03, y: y0, z: 0 }, { x: q + see.x1, y: Math.min(yT, y1 + 0.25), z: 0 }); A.step?.(q); if (A.person) A.live({ act: 'stand', now, pose: { lean: -0.2, sN: -0.5, sF: -0.35, eN: 0.3, eF: 0.3, aN: 0.12, aF: 0.12, hN: 0.35 * Math.sin(q * 3), hF: -0.35 * Math.sin(q * 3), kN: 0.2 + 0.25 * Math.max(0, Math.sin(q * 3 + 1.6)), kF: 0.2 + 0.25 * Math.max(0, -Math.sin(q * 3 + 1.6)) } }); B.roll?.(q); });
    },
    forces: (t) => { const x = s(t), z = 0.45, out = [arrowAt(x + LB / 2, y0, Math.cos(rad), Math.sin(rad), len(Pq), T`${n3(Pq)} [N]`, { z }), arrowAt(x, y0, 0, -1, len(m * g), T`${n3(m * g)} [N]`, { z })]; if (R > 0) out.push(arrowAt(x, hB, 0, 1, len(R), said('R', R, 'N'), { z })); if (Fr > 0) out.push(arrowAt(x - LB / 2, 0.06, -1, 0, len(Fr), said('F', Fr, 'N'), { z })); if (a) out.push({ ...arrowAt(x, hB + 0.75, Math.sign(a), 0, 0.7, said('a', Math.abs(a), 'm s^-2'), { z, hue: 'acc' }) }); return out; },
    marks: (t) => [{ x: s(t) + LB / 2 + 0.75, y: y0 + 0.08, z: 0.3, label: `${n3(th)}°`, small: true }],
  });
}

/* ── hung from two ropes at their own angles: a chandelier from its ceiling, a pair of boots off a wire between poles ── */
export function hungByTwo({ words, things, v, like, mover, arrowAt, castPlain, figureOf, makeObjects }) {
  const m = v('m'), a1 = v('theta1'), a2 = v('theta2'), T1 = v('T1'), T2 = v('T2'), g = v('g') || 9.8; if (![a1, a2, T1, T2].every(fin) || !(a1 > 0) || !(a2 > 0) || a1 >= 89 || a2 >= 89) return null; const tan = (d) => Math.tan((d * Math.PI) / 180), sn = (d) => Math.sin((d * Math.PI) / 180), cs = (d) => Math.cos((d * Math.PI) / 180);
  const W = v('W') ?? m * g, { names, sizeOf } = castPlain(words, { A: m || 0 }), what = names.A || (things[0]?.is && !/load|particle|weight|mass/.test(things[0].is) ? things[0].is : null) || 'weight', [L0, h0] = names.A ? sizeOf(what, m) : [0.35, 0.3], wire = /\b(wire|washing line|clothes ?line|tightrope|telephone|telegraph|poles?|trees?|lamp ?posts?|street|traffic lights?|cable car|zip)\b/.test(words) && !/\bceiling\b/.test(words);
  const H = clamp(3.4 / (tan(a1) + tan(a2)), 0.22, 1.25), xl = -H * tan(a1), xr = H * tan(a2), fit = clamp(0.95 / Math.max(L0, h0), 0.05, Math.max(1, 0.3 / Math.max(L0, h0))), hh = h0 * fit, top = wire ? 3.4 : 2.9, knot = top - H, big = Math.max(T1, T2, W, 1e-9), len = (f) => 0.22 + (0.6 * f) / big, x9 = Math.max(-xl, xr) + 0.5;
  return like('two-ropes', 4, [mover('A', '', 4, () => ({ x: 0, y: knot }), () => ({ x: 0, y: 0 }), { size: { lift: 0, r: 0.3, top: 0.2 } })], {
    backdrop: wire ? 'field' : 'room', mood: 'day', ruler: false, ink: INK, ...(wire ? {} : { room: { home: 'living', x0: -x9 - 1.2, x1: x9 + 1.2, back: -1.7, front: 4, h: top, stand: null } }), box: { xLo: xl - 0.45, xHi: xr + 0.45, yLo: wire ? 0.6 : Math.max(0, knot - hh - 1), yHi: top + (wire ? 0.35 : 0.02) }, cam: { fit: true, frame: 1.1, yaw: 14, pitch: 2, fov: 38, lookY: 0.52, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), chain = /\bchains?\b/.test(words), r = chain ? 0.02 : 0.011, mat = chain ? K.M.steel : wire ? K.M.black : K.M.cord;
      for (const x of [xl, xr]) { const l = Math.hypot(x, H); if (chain) { const n = Math.max(6, Math.round(l / 0.075)); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, k = K.mesh(new THREE.TorusGeometry(0.03, 0.0085, 8, 16), mat); k.scale.set(0.7, 1.45, 1); k.position.set(x * u, knot + H * u, 0); k.rotation.set(0, 0, Math.atan2(-x, H)); k.rotateY(i % 2 ? Math.PI / 2 : 0); c.add(k); } } else { const q = K.mesh(new THREE.CylinderGeometry(r, r, l, 10), mat); q.position.set(x / 2, knot + H / 2, 0); q.rotation.z = Math.atan2(-x, H); c.add(q); }
        if (wire) { const p = K.mesh(new THREE.CylinderGeometry(0.09, 0.12, top + 0.35, 16), K.M.darkWood), arm = K.rounded(0.12, 0.1, 1.1, 0.02, K.M.darkWood); p.position.set(x + Math.sign(x) * 0.09, (top + 0.35) / 2, 0); arm.position.set(x + Math.sign(x) * 0.09, top + 0.1, 0); c.add(p, arm); for (const z of [-0.45, 0.45]) { const s = K.mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.12, 12), K.paint(0xf4f4f1)); s.position.set(x + Math.sign(x) * 0.09, top + 0.2, z); c.add(s); } } else { const pl = K.mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 28), K.M.brass), ey = K.mesh(new THREE.TorusGeometry(0.024, 0.007, 8, 18), K.M.brass); pl.position.set(x, top - 0.01, 0); ey.position.set(x, top - 0.035, 0); c.add(pl, ey); } }
      if (!wire) { const ce = K.rounded(2 * x9 + 3, 0.05, 5.2, 0.01, new THREE.MeshBasicMaterial({ color: 0xe6e1d6 })); ce.position.set(0, top + 0.025, 0.85); ce.castShadow = false; c.add(ce); }
      const ring = K.mesh(new THREE.TorusGeometry(0.032, 0.009, 10, 24), K.M.brass); ring.position.set(0, knot, 0); c.add(ring); const f = figureOf(c, O, what === 'weight' ? 'load' : what, { kg: m }), q = new THREE.Group(); f.o.scale.multiplyScalar(fit); f.o.position.y = -hh - 0.04; q.add(f.o); q.position.y = knot; c.add(q); if (wire) c.add(K.country(0, 24, { back: 11, trees: 30, seed: 17 }));
      c.live((t, done, now) => { q.rotation.y = 0.05 * Math.sin((now || 0) / 1300); f.live?.({ act: 'stand', now }); });
    },
    forces: () => [arrowAt(0, knot, -sn(a1), cs(a1), len(T1), said('T_1', T1, 'N'), { z: 0.14 }), arrowAt(0, knot, sn(a2), cs(a2), len(T2), said('T_2', T2, 'N'), { z: 0.14 }), arrowAt(0, knot - hh * 0.5, 0, -1, len(W) + hh * 0.5, T`${n3(W)} [N]`, { z: 0.3 })],
    marks: () => [],
  });
}

/* ── raised on the forks of a truck: the truck stands, the load goes up its mast ── */
export function forkLift({ words, v, like, mover, arrowAt, castPlain, figureOf, makeObjects }) {
  const h = v('h'), m = v('m'), T0 = v('t'), Pw = v('P'), g = v('g') || 9.8; if (!(h > 0) || !fin(m) || !/fork-?\s?lift/.test(words)) return null; const { names, sizeOf } = castPlain(words, { A: m }), what = names.A && !/fork/.test(names.A) ? names.A : 'crate', [L0, h0] = sizeOf(what, m), k = Math.min(1, 5 / h), H = h * k, fit = clamp(1.05 / Math.max(L0, h0), 0.2, 2.2), LB = L0 * fit, hB = h0 * fit, tMax = clamp(T0 || 5, 3, 8), y = (t) => 0.16 + (H * clamp(t, 0, tMax)) / tMax, mast = Math.max(2.2, H + 0.9), xM = 1.02;
  return like('forks', tMax, [mover('A', '', tMax, (t) => ({ x: xM + 0.14 + LB / 2, y: y(t) }), () => ({ x: 0, y: H / tMax }), { size: { lift: hB / 2, r: LB / 2, top: hB } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -2.6, xHi: xM + LB + 1.7, yLo: 0, yHi: Math.max(mast, H + hB) + 0.7 }, cam: { fit: true, frame: 1.1, yaw: 24, pitch: 7, fov: 38, lookY: 0.48, lim: 65 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), truck = objectOf('forklift'), tr = O.build({ ...truck, parts: truck.parts.filter((p) => !((p.at?.[0] || 0) > 0.25 && !/rubber|gloss|black/.test(p.m) || /wood|card|parcel/.test(p.m))) }); tr.position.x = xM - 0.32; c.add(tr); const steel = K.M.satin, dark = K.paint(0x2c3036), yard = K.rounded(26, 0.06, 12, 0.02, K.M.concrete); yard.position.y = -0.03; c.add(yard);
      // the mast, as tall as the lift needs; the carriage and its two forks, going up it; its chain
      for (const z of [-0.34, 0.34]) { const p = K.rounded(0.09, mast, 0.09, 0.01, dark); p.position.set(xM, mast / 2 + 0.05, z); c.add(p); } for (const yy of [0.3, mast * 0.5, mast]) { const b = K.rounded(0.07, 0.09, 0.7, 0.01, dark); b.position.set(xM - 0.03, yy, 0); c.add(b); }
      const car = new THREE.Group(), pl = K.rounded(0.06, 0.55, 0.78, 0.01, dark); pl.position.set(xM + 0.09, 0.3, 0); car.add(pl); for (const z of [-0.24, 0.24]) { const f = K.rounded(LB * 0.5 + 0.55, 0.05, 0.12, 0.01, steel); f.position.set(xM + 0.12 + (LB * 0.5 + 0.55) / 2, -0.03, z); car.add(f); } const it = figureOf(c, O, what, { kg: m }); it.o.scale.multiplyScalar(fit); it.o.position.set(xM + 0.14 + LB / 2, 0, 0); car.add(it.o); c.add(car);
      const ch = K.mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 8), K.M.steel); c.add(ch, K.country(0, 30, { back: 13, trees: 30, seed: 21 })); c.live((t, d, now) => { const q = y(t); car.position.y = q; ch.position.set(xM + 0.02, (q + 0.5 + mast) / 2, 0); ch.scale.y = Math.max(0.05, mast - q - 0.5); it.live?.({ act: 'stand', now }); });
    },
    forces: (t) => [arrowAt(xM + 0.14 + LB / 2, y(t) + hB * 0.5, 0, -1, 1.1, T`${n3(m * g)} [N]`, { z: 0.7 }), arrowAt(xM + LB + 0.55, y(t), 0, 1, 0.8, T`${n3(h / (T0 || tMax))} [m s^-1]`, { z: 0.4, hue: 'vel' })],
    marks: () => [{ x: xM + LB + 0.75, y: 0.16 + H, label: T`${n3(h)} [m]` }, ...(fin(Pw) ? [{ x: -1.9, y: mast * 0.95, label: bare(Pw, 'W') }] : [])],
  });
}
