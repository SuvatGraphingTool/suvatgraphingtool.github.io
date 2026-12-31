// stages-paper3d.js — the stages of js/scene/setups-paper.js: a pump and what it lifts, a bullet into a hanging block, two
// motions along a course the engine runs. As js/render/stages-line3d.js: every number shown is the sketch's; what the
// question leaves out is chosen and not written.

import { quantityText } from './sketch2d.js';
import { T, num } from '../notation.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), TAU = Math.PI * 2, RAD = Math.PI / 180;
const n3 = (x) => num(Number(Number(x).toPrecision(3)), 6, { trim: true }), said = (s, x, u) => quantityText(s, x, u), INK = { text: '#1f1a14', halo: 'rgba(255,251,244,0.94)' };

/** those of the setups that are a plain motion along a course: the scene the course engine runs, on the numbers found */
export function paperCourse(res, words) {
  const v = (s, of) => (res.values || []).find((q) => q.sym === s && (!of || q.of === of) && fin(q.value))?.value, is = res.things?.[0]?.is || 'ball', g = v('g') || 9.8, thing = { id: is, is };
  if (res.setup === 'rebound') return { g, course: [{ piece: 'ground', is: /court|tennis/.test(words) ? 'grass' : /floor|table/.test(words) ? 'floor' : 'grass' }], things: [{ ...thing, start: { at: 'ground.start', height: v('h1') }, e: v('e'), bounces: 1 }], asks: [{ q: 'speed', thing: is, at: 'lands' }] };
  if (res.setup === 'flight_at') return { g, course: [{ piece: 'ground', is: 'grass' }], things: [{ ...thing, start: { at: 'ground.start' }, launch: { speed: v('u'), angle: v('theta') } }], asks: [{ q: 'height', thing: is, at: { time: v('t') } }] };
  if (res.setup === 'range_angle') return { g, course: [{ piece: 'ground', is: 'grass' }], things: [{ ...thing, start: { at: 'ground.start' }, launch: { speed: v('u'), angle: v('theta') } }], asks: [{ q: 'range', thing: is, at: 'lands' }] };
  if (res.setup === 'onto_higher') { const x = v('x'), h = v('h'), w = clamp(x * 0.3, 6, 60); return { g, course: [{ piece: 'ground', length: +(x - w / 2).toPrecision(6), is: 'grass' }, { piece: 'box', gap: 0, height: h, length: w, is: /green|golf/.test(words) ? 'grassy bank' : 'platform' }], things: [{ ...thing, start: { at: 'ground.start' }, launch: { speed: v('u'), angle: v('theta') } }], asks: [{ q: 'time', thing: is, at: 'lands' }] }; }
  if (res.setup === 'above_for') return { g, course: [{ piece: 'ground', is: 'grass' }], things: [{ ...thing, start: { at: 'ground.start' }, launch: { speed: v('u'), dir: 'up' } }], asks: [{ q: 'max height', thing: is, at: 'top' }] };
  if (res.setup === 'heard_splash') { const h = v('h'), from = /\b(cliff|bridge|tower)\b/.exec(words)?.[1]; return { g, course: from && !/\bwell\b|shaft/.test(words) ? [{ piece: 'cliff', height: h, is: from }, { piece: 'water' }] : [{ piece: 'well', depth: h }], things: [{ ...thing, start: { at: from && !/\bwell\b|shaft/.test(words) ? 'cliff.edge' : 'well.top' } }], asks: [{ q: 'time', thing: is, at: 'lands' }] }; }
  if (res.setup === 'catches_up') {
    const [V, a, w, n, tt] = ['V', 'a', 'w', 'n', 'T'].map((s) => v(s)); if (![V, a, n, tt].every(fin)) return null; const two = res.things[1]?.is || 'car', A = is === two ? `${is} A` : is, B = is === two ? `${two} B` : two;
    return { course: [{ piece: 'ground', is: /runner|horse|cheetah|gazelle|lion|zebra|dog|cat/.test(is) ? 'grass' : 'road' }], things: [{ id: A, is, start: { at: 'ground.start' }, moves: { speed: V }, story: [{ do: 'drive', accel: 0, until: { time: tt } }] }, { id: B, is: two, start: { at: 'ground.start' }, moves: { speed: 0 }, story: [...(w > 1e-9 ? [{ do: 'wait', until: { time: w } }] : []), { do: 'drive', accel: a, until: { time: n } }] }], asks: [{ q: 'distance', thing: A, at: 'end' }] };
  }
  return null;
}

/** what the question found, written on the course's own picture: the height it rebounds to, how long it is above a line, where they are level */
export function paperMarks(out, res) {
  const v = (s) => (res.values || []).find((q) => q.sym === s && fin(q.value))?.value, b = out.bodies[0], old = out.scene.marks, add = (f) => { out.scene.marks = (t) => [...(old?.(t) || []), ...f(t)]; }, x0 = b.pos(0).x, y0 = b.pos(0).y, w = Math.max(0.5, (out.scene.box.xHi - out.scene.box.xLo) * 0.06);
  if (res.setup === 'rebound') add(() => [{ x: x0 + w, y: y0, z: 0, label: said('', v('h1'), 'm').replace(/^[^\d]*/, '') }, { x: x0 - w, y: v('h2') + (y0 - v('h1')), z: 0, label: said('', v('h2'), 'm').replace(/^[^\d]*/, '') }]);
  if (res.setup === 'flight_at') { const p = b.pos(v('t')); add((t) => (t >= v('t') ? [{ x: p.x, y: p.y, z: 0, label: `(${n3(v('x'))}, ${n3(v('y'))})` }] : [])); }
  if (res.setup === 'range_angle') add(() => [{ x: x0 + w, y: y0 + w * 0.35, z: 0, label: `${n3(v('theta'))}° ${'or'} ${n3(v('phi'))}°` }]);
  if (res.setup === 'above_for') { const t1 = (v('u') - v('w')) / (v('g') || 9.8), t2 = t1 + v('T'), y = b.pos(t1).y; add((t) => [{ x: x0 + w, y, z: 0, label: said('', v('h'), 'm').replace(/^[^\d]*/, '') }, ...(t >= t1 ? [{ x: x0 - w, y: b.pos(clamp(t, t1, t2)).y, z: 0, label: T`${n3(Math.min(t, t2) - t1)} [s] ${'above it'}` }] : [])]); }
  return out;
}

/* ── a pump lifting water: a tank down in the ground, the pump on its slab, the pipe up to a spout, and the water that comes out of it ── */
export function pumpsUp({ words, v, like, mover, arrowAt }) {
  const m = v('m'), h = v('h') || 0, sp = v('v') || 0, tt = v('t'), P0 = v('P'); if (!(m > 0)) return null; const well = /\b(?:well|mine|underground|cellar|flooded|below|lake|river|pond|stream|reservoir)\b/.test(words), H = clamp(h || 1.2, 1.1, 3.2), tMax = 5, sx = 1.55, sy = H, V = sp > 0 ? clamp(sp * 0.35, 1.8, 4.2) : 1.1, fall = Math.sqrt((2 * (sy - 0.62)) / 9.8), reach = V * fall, X = sx + reach, pt = (s) => ({ x: sx + V * s, y: sy - 4.9 * s * s });
  return like('pumps_up', tMax, [mover('A', '', tMax, (t) => { const s = ((t * 0.9) % 1) * fall; return pt(s); }, (t) => { const s = ((t * 0.9) % 1) * fall; return { x: V, y: -9.8 * s }; }, { size: { lift: 0, r: 0.05, top: 0.05 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -2.1, xHi: X + 1, yLo: 0, yHi: sy + 0.75 }, cam: { fit: true, frame: 1.05, yaw: 14, pitch: 11, fov: 38, lookY: 0.45, lim: 65 },
    build(c) {
      const { P: K, THREE } = c, slab = K.rounded(1.5, 0.12, 1.2, 0.02, K.M.concrete), blue = K.paint(0x2c6fa3), steel = K.M.satin || K.M.steel; slab.position.set(0, 0.06, 0); c.add(slab, K.country(0, 26, { back: 11, trees: 30, seed: 27 }));
      // the pump: a motor with its fins, the round casing, its feet
      const body = K.mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.62, 40).rotateZ(Math.PI / 2), blue); body.position.set(-0.24, 0.46, 0); c.add(body); for (let i = 0; i < 9; i++) { const f = K.mesh(new THREE.TorusGeometry(0.205, 0.012, 8, 40).rotateY(Math.PI / 2), blue); f.position.set(-0.48 + i * 0.06, 0.46, 0); c.add(f); }
      const cap = K.mesh(new THREE.SphereGeometry(0.19, 30, 18), K.M.iron); cap.scale.x = 0.45; cap.position.set(-0.55, 0.46, 0); c.add(cap); const cas = K.mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.2, 44).rotateZ(Math.PI / 2), K.M.iron); cas.position.set(0.2, 0.46, 0); c.add(cas); for (const x of [-0.42, 0.02]) { const f = K.rounded(0.1, 0.2, 0.42, 0.02, K.M.iron); f.position.set(x, 0.21, 0); c.add(f); }
      const pipe = (pts, r, mt) => { const q = K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.08), 90, r, 18), mt); c.add(q); return q; };
      // where the water is: a pond with its bank, or an open tank
      const water = new THREE.MeshPhysicalMaterial({ color: 0x3f8fb0, roughness: 0.12, clearcoat: 0.9, transparent: true, opacity: 0.9 });
      if (well) { const d = K.mesh(new THREE.CircleGeometry(1, 60).rotateX(-Math.PI / 2), water, false); d.scale.set(1.9, 1, 1.5); d.position.set(-2.4, 0.025, 0.3); d.receiveShadow = true; c.add(d); for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU, s = 0.11 + 0.09 * Math.abs(Math.sin(i * 5.1)), r = K.mesh(new THREE.IcosahedronGeometry(s, 1), K.matt(i % 3 ? 0x8d8a82 : 0x77746c, { flatShading: true, roughness: 1 })); r.position.set(-2.4 + 1.93 * Math.cos(a), s * 0.35, 0.3 + 1.53 * Math.sin(a)); c.add(r); } }
      else { const tk = K.mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.7, 60, 1, true), K.matt(0x9aa7ad, { side: THREE.DoubleSide, metalness: 0.5, roughness: 0.45 })), wt = K.mesh(new THREE.CircleGeometry(0.74, 50).rotateX(-Math.PI / 2), water, false); tk.position.set(-1.75, 0.35, 0); wt.position.set(-1.75, 0.55, 0); c.add(tk, wt); }
      pipe([[-1.75, well ? -0.1 : 0.2, 0], [-1.75, 0.85, 0], [-1.6, 0.98, 0], [-0.9, 0.98, -0.28], [0.1, 0.9, -0.3], [0.32, 0.6, -0.12], [0.32, 0.46, 0]], 0.05, steel); pipe([[0.24, 0.7, 0], [0.24, sy - 0.22, 0], [0.34, sy, 0], [0.6, sy, 0], [sx, sy, 0]], 0.055, steel);
      for (const y of [0.78, sy - 0.32]) { const f = K.mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.04, 26), K.M.iron); f.position.set(0.24, y, 0); c.add(f); } const nz = K.mesh(new THREE.CylinderGeometry(0.062, 0.075, 0.12, 26).rotateZ(-Math.PI / 2), K.M.brass || steel); nz.position.set(sx, sy, 0); c.add(nz); const post = K.rounded(0.07, sy, 0.07, 0.01, K.M.oak || K.M.darkWood); post.position.set(1.15, sy / 2 - 0.05, -0.09); c.add(post);
      // what it fills: a trough, the water rising in it
      const tr = [[0, 0.02, 1.3, 0.04, 0.8], [0, 0.31, 1.3, 0.62, 0.04, 0.4], [0, 0.31, 1.3, 0.62, 0.04, -0.4]], wood = K.M.oak || K.M.darkWood; for (const [x, y, w, hh, d, z = 0] of tr) { const b = K.rounded(w, hh, d, 0.012, wood); b.position.set(X + x, y, z); c.add(b); } for (const s of [-1, 1]) { const b = K.rounded(0.04, 0.62, 0.8, 0.012, wood); b.position.set(X + s * 0.65, 0.31, 0); c.add(b); }
      const lv = K.mesh(new THREE.PlaneGeometry(1.24, 0.76).rotateX(-Math.PI / 2), water, false); lv.position.set(X, 0.2, 0); c.add(lv);
      const jet = K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 22 }, (_, i) => { const p = pt((i / 21) * fall); return new THREE.Vector3(p.x, p.y, 0); })), 60, 0.042, 12), new THREE.MeshPhysicalMaterial({ color: 0xa9dcf0, roughness: 0.08, transparent: true, opacity: 0.8, clearcoat: 1 }), false); c.add(jet);
      const n = 90, dr = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 8, 6), jet.material, n), M = new THREE.Matrix4(), rnd = K.rng(8), sd = Array.from({ length: n }, () => [rnd(), rnd() * TAU, rnd()]); c.add(dr);
      c.live((t) => { lv.position.y = 0.16 + 0.32 * (clamp(t, 0, tMax) / tMax); sd.forEach(([a, b, s], i) => { const q = (a + t * 1.3) % 1; if (i % 2) { const p = pt(q * fall); M.makeTranslation(p.x + 0.05 * Math.cos(b), p.y + 0.05 * Math.sin(b), 0.05 * Math.sin(b * 3)); } else M.makeTranslation(X + 0.36 * q * Math.cos(b), lv.position.y + 0.5 * q * (1 - q) * (0.5 + s), 0.3 * q * Math.sin(b)); dr.setMatrixAt(i, M); }); dr.instanceMatrix.needsUpdate = true; });
    },
    forces: () => [...(h > 0 ? [arrowAt(0.62, 0.72, 0, 1, sy - 0.95, said('h', h, 'm'), { z: 0.25, hue: 'disp' })] : []), ...(sp > 0 ? [arrowAt(sx + 0.12, sy + 0.2, 1, 0, 0.95, said('v', sp, 'm s^-1'), { z: 0.15, hue: 'vel' })] : [])],
    marks: () => [{ x: X, y: 0.78, z: 0.45, label: fin(tt) ? T`${n3(m)} [kg] ${'in'} ${n3(tt)} [s]` : T`${n3(m)} [kg]`, small: true }, ...(fin(P0) ? [{ x: -0.3, y: 0.98, z: 0.3, label: said('P', P0, 'W') }] : [])],
  });
}

/* ── a bullet into a block hung on strings: it goes in, and the two swing up together ── */
export function swingsUp({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const m1 = v('m', 'A') ?? v('m1'), m2 = v('m', 'B') ?? v('m2'), u = v('u'), V = v('V'), h = v('h'), L0 = v('L'), th0 = v('theta'); if (![m1, m2, u, V, h].every(fin)) return null; const L = 1.5, th = fin(th0) ? clamp(th0, 4, 120) : clamp(Math.acos(clamp(1 - h / (L0 || 2), -1, 1)) / RAD, 9, 62), tc = 1.5, rise = 1.3, hold = 1.1, tMax = tc + rise + hold, top = 2.35, B = 0.34, is = String(things[0]?.is || 'bullet'), wee = /bullet|pellet|shell/.test(is);
  const ang = (t) => (t < tc ? 0 : th * Math.sin((Math.PI / 2) * clamp((t - tc) / rise, 0, 1))), run = 3.1, q = (t) => { const a = ang(t) * RAD; return { x: L * Math.sin(a), y: top - L * Math.cos(a), a }; }, inX = -B / 2 - 0.02, px = (t) => (t < tc ? inX - (run * (tc - t)) / tc : null);
  return like('swings_up', tMax, [mover('B', '', tMax, q, () => ({ x: 0, y: 0 }), { size: { lift: 0, r: B / 2, top: B / 2 } })], {
    backdrop: 'room', mood: 'day', ruler: false, ink: INK, room: { x0: -4.2, x1: 3.2 }, box: { xLo: -2.6, xHi: Math.max(1.5, L * Math.sin(Math.min(th, 90) * RAD) + 0.6), yLo: 0.35, yHi: 2.6 }, cam: { fit: true, frame: 1.05, yaw: 12, pitch: 6, fov: 36, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), beam = K.rounded(1.9, 0.1, 0.16, 0.015, K.M.darkWood); beam.position.set(0, top + 0.05, 0); c.add(beam); for (const x of [-0.88, 0.88]) { const p = K.rounded(0.09, top + 0.1, 0.1, 0.012, K.M.darkWood), f = K.rounded(0.14, 0.07, 1, 0.012, K.M.darkWood); p.position.set(x, (top + 0.1) / 2, -0.34); f.position.set(x, 0.035, -0.2); c.add(p, f); const arm = K.rounded(0.07, 0.07, 0.4, 0.01, K.M.darkWood); arm.position.set(x, top, -0.17); c.add(arm); }
      const g = new THREE.Group(), b = K.block(B, B, B, 'wood'); b.position.y = -B / 2; g.add(b); c.add(g); const ghost = new THREE.Mesh(new THREE.BoxGeometry(B, B, B), new THREE.MeshBasicMaterial({ color: 0xb98a55, transparent: true, opacity: 0.22, depthWrite: false })); ghost.position.set(0, top - L, 0); ghost.visible = false; c.add(ghost);
      const shot = figureOf(c, O, is), s = wee ? 0.13 / Math.max(shot.L, 0.005) : clamp(0.24 / Math.max(shot.L, 0.05), 0.4, 3), pg = new THREE.Group(); shot.o.scale.multiplyScalar(s); shot.o.position.y = -(shot.h * s) / 2; pg.add(shot.o); c.add(pg);
      const cds = [-0.12, 0.12].map(() => K.cord(0.006)); c.add(...cds.map((x) => x.o));
      c.live((t, d, now) => { const p = q(t), w = ang(t) * RAD; g.position.set(p.x, p.y, 0); g.rotation.z = 0; ghost.visible = t > tc + 0.15; const x = px(t); if (x != null) pg.position.set(x - 0.05, top - L, 0.0); else pg.position.set(p.x - B / 2 + 0.015, p.y, 0); void w; cds.forEach((k, i) => { const dx = i ? 0.12 : -0.12; k.set({ x: dx, y: top, z: 0 }, { x: p.x + dx, y: p.y + B / 2, z: 0 }); }); shot.live?.({ now }); });
    },
    forces: (t) => { const p = q(t); if (t < tc) return [arrowAt(px(t) + 0.06, p.y + 0.16, 1, 0, 0.9, said('u', u, 'm s^-1'), { z: 0.1, hue: 'vel' })]; if (t < tc + rise * 0.45) return [arrowAt(p.x + B / 2 + 0.03, p.y, Math.cos(p.a), Math.sin(p.a), 0.6, said('V', V, 'm s^-1'), { z: 0.2, hue: 'vel' })]; return t > tc + rise ? [arrowAt(p.x + B / 2 + 0.16, top - L, 0, 1, Math.max(0.05, p.y - (top - L)), said('h', h, 'm'), { z: 0.2, hue: 'disp' })] : []; },
    marks: (t) => [{ x: 0.0, y: top - L - B / 2 - 0.12, z: 0.25, label: T`${n3(m2)} [kg]`, small: true }, ...(t < tc ? [{ x: px(t) - 0.1, y: top - L - 0.18, z: 0.1, label: T`${n3(m1)} [kg]`, small: true }] : []), ...(fin(th0) && t > tc + rise ? [{ x: 0.16, y: top - 0.42, z: 0.1, label: `${n3(th0)}°`, small: true }] : [])],
  });
}

/* ── one thing in flight that comes apart: a shell, a rocket and its last stage; the two pieces go on along the same line ── */
export function bursts({ words, v, like, mover, arrowAt }) {
  const m1 = v('m', 'A') ?? v('m1'), m2 = v('m2'), M = v('M'), u = v('u'), v1 = v('v1'), v2 = v('v2'); if (![m1, m2, u, v1, v2].every(fin)) return null;
  const space = /\b(?:rocket|space\w*|satellite|probe|capsule|module|meteor|asteroid)\b/.test(words), blast = /explo|burst/.test(words), tc = 1.6, tMax = tc + 2.2, y = 1.7, fast = Math.max(Math.abs(u), Math.abs(v1), Math.abs(v2)), k = 1.35 / fast;
  // (the faster in front: the nose; the other the tail. Each is as long as its share of the mass)
  const nose = v1 >= v2 ? { m: m1, w: v1, s: 'v_1' } : { m: m2, w: v2, s: 'v_2' }, tail = v1 >= v2 ? { m: m2, w: v2, s: 'v_2' } : { m: m1, w: v1, s: 'v_1' }, whole = 1.5, Ln = clamp((whole * nose.m) / M, 0.42, whole - 0.42), Lt = whole - Ln, x = (w) => (t) => (t < tc ? u * (t - tc) : w * (t - tc)) * k, xn = (t) => x(nose.w)(t) + Lt + Ln / 2 - whole / 2, xt = (t) => x(tail.w)(t) + Lt / 2 - whole / 2, ends = [0, tMax].flatMap((t) => [xn(t), xt(t)]);
  return like('bursts', tMax, [mover('A', '', tMax, (t) => ({ x: xn(t), y }), (t) => ({ x: t < tc ? u : nose.w, y: 0 }), { size: { lift: 0, r: Ln / 2, top: 0.2 } }), mover('B', '', tMax, (t) => ({ x: xt(t), y }), (t) => ({ x: t < tc ? u : tail.w, y: 0 }), { size: { lift: 0, r: Lt / 2, top: 0.2 }, second: true })], {
    backdrop: space ? 'hill' : 'field', mood: space ? 'moon' : 'day', ruler: false, ink: space ? { text: '#ffffff', halo: 'rgba(8,12,24,0.85)' } : INK, box: { xLo: Math.min(...ends) - 1, xHi: Math.max(...ends) + 1.5, yLo: space ? 0.5 : 0.2, yHi: 2.9 }, cam: { fit: true, frame: 1.05, yaw: 16, pitch: space ? 3 : 5, fov: 38, lookY: 0.5, lim: 65 },
    build(c) {
      const { P: K, THREE } = c, R = 0.19, col = space ? K.paint(0xe9ecef) : K.paint(0x59664a), band = K.M.brass || K.M.steel, a = new THREE.Group(), b = new THREE.Group(), lathe = (pts, m) => K.mesh(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), 56).rotateZ(-Math.PI / 2), m); if (!space) c.add(K.country(0, 30, { back: 13, trees: 30, seed: 41 }));
      const cone = Math.min(Ln * 0.75, 0.6); a.add(lathe([[0, Ln / 2], ...Array.from({ length: 14 }, (_, i) => [R * Math.sqrt(1 - (1 - (i + 1) / 14) ** 2), Ln / 2 - (cone * (i + 1)) / 14]), [R, -Ln / 2], [0, -Ln / 2]], col)); const r1 = K.mesh(new THREE.CylinderGeometry(R * 1.03, R * 1.03, 0.05, 48).rotateZ(Math.PI / 2), space ? K.paint(0xc8322c) : band); r1.position.x = -Ln / 2 + 0.05; a.add(r1);
      b.add(lathe([[0, Lt / 2], [R, Lt / 2], [R, -Lt / 2 + 0.12], [R * 0.82, -Lt / 2], [0, -Lt / 2]], col)); const r2 = K.mesh(new THREE.CylinderGeometry(R * 1.04, R * 1.04, 0.07, 48).rotateZ(Math.PI / 2), band); r2.position.x = -Lt / 2 + 0.2; b.add(r2);
      if (space) { const nz = lathe([[0.06, 0.1], [0.16, -0.12]], K.M.iron); nz.material = nz.material.clone(); nz.material.side = THREE.DoubleSide; nz.position.x = -Lt / 2 - 0.05; b.add(nz); for (let i = 0; i < 4; i++) { const f = K.rounded(0.3, 0.22, 0.02, 0.008, K.paint(0xc8322c)), q = new THREE.Group(); f.position.set(-Lt / 2 + 0.18, R + 0.08, 0); q.add(f); q.rotation.x = (i * TAU) / 4 + 0.5; b.add(q); }
        const st = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }), 380), M0 = new THREE.Matrix4(), rn = K.rng(29); for (let i = 0; i < 380; i++) { const s = 0.03 + 0.05 * rn(); M0.makeScale(s, s, s); M0.setPosition((rn() - 0.5) * 110, (rn() - 0.35) * 60, -30 - 25 * rn()); st.setMatrixAt(i, M0); } c.add(st); }
      c.add(a, b); const glow = new THREE.Mesh(new THREE.SphereGeometry(1, 30, 20), new THREE.MeshBasicMaterial({ color: 0xffc861, transparent: true, opacity: 0, depthWrite: false })), core = new THREE.Mesh(new THREE.SphereGeometry(1, 30, 20), new THREE.MeshBasicMaterial({ color: 0xfff4d6, transparent: true, opacity: 0, depthWrite: false })); c.add(glow, core); const bits = Array.from({ length: blast ? 16 : 0 }, (_, i) => { const q = K.mesh(new THREE.TetrahedronGeometry(0.035 + 0.02 * (i % 3)), K.M.iron, false); c.add(q); return q; });
      c.live((t) => { a.position.set(xn(t), y, 0); b.position.set(xt(t), y, 0); const s = t - tc, on = blast && s > 0 && s < 0.7; glow.visible = core.visible = on; if (on) { const q = s / 0.7, X = u * k * s * 0.5 + Lt - whole / 2; glow.position.set(X, y, 0); core.position.set(X, y, 0); glow.scale.setScalar(0.15 + 0.6 * Math.sqrt(q)); core.scale.setScalar(0.1 + 0.32 * Math.sqrt(q)); glow.material.opacity = 0.75 * (1 - q); core.material.opacity = 0.9 * (1 - q); } bits.forEach((q, i) => { q.visible = s > 0; const A = i * 2.399, r = 1.1 * Math.max(0, s); q.position.set(Lt - whole / 2 + u * k * Math.max(0, s) + 0.25 * r * Math.sin(i * 7), y + r * Math.sin(A) - (space ? 0 : 0.5 * s * s), r * Math.cos(A)); q.rotation.set(s * 6 + i, s * 4, 0); }); });
    },
    forces: (t) => { const at = (X, w, s, dy) => arrowAt(X, y + dy, Math.sign(w), 0, 0.35 + (0.85 * Math.abs(w)) / fast, said(s, Math.abs(w), 'm s^-1'), { z: 0.2, hue: 'vel' }); return t < tc ? [at((xn(t) + xt(t)) / 2, u, 'u', 0.4)] : [...(Math.abs(nose.w) > 1e-9 ? [at(xn(t), nose.w, nose.s, 0.4)] : []), ...(Math.abs(tail.w) > 1e-9 ? [at(xt(t), tail.w, tail.s, 0.4)] : [])]; },
    marks: (t) => (t < tc ? [{ x: (xn(t) + xt(t)) / 2, y: y - 0.42, z: 0.2, label: T`${n3(M)} [kg]`, small: true }] : [{ x: xn(t), y: y - 0.42, z: 0.2, label: T`${n3(nose.m)} [kg]`, small: true }, { x: xt(t), y: y - 0.42, z: 0.2, label: T`${n3(tail.m)} [kg]`, small: true }]),
  });
}
