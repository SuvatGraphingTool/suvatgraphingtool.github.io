// kits3d.js — the ten mechanics kits stood up in three dimensions, each as
// DATA over one kit of parts (js/render/parts3d.js).
//
// Each entry turns a kit's solved motion `f` into what the 3D stage takes (a
// `like`, js/render/stage3.js): the movers, where each is at any time, and a
// setting — which room or place, which parts stand where — plus the forces
// and the marks the overlay draws over the picture. Every position is the
// engine's own, read at the time asked for (rule 4): a pulley's particles are
// where f.towards puts them along the lines js/render/pulley.js lays out (the
// same layout the flat stage draws, so the two views agree), the plank tips
// by f.tipAngle, the bob goes round at f.phi. What is chosen here is only
// staging: how tall the bench is, how far back the wall stands.
//
// A setting is built by its `build(c)` from the parts c.P, in the motion's
// own metres (x along, y up, z towards the student), and registers anything
// that moves with c.live(fn(t)). Nothing in it decides where a mover is.

import { layout } from './pulley.js';
import { outline } from './com.js';
import { castNow } from '../scene/cast.js';
import { T, num } from '../notation.js';

const fin = (x) => typeof x === 'number' && isFinite(x);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const RAD = Math.PI / 180;
const sf = (x) => num(Number(Number(x).toPrecision(3)), 6, { trim: true });
const N = (x) => T`${sf(x)} [N]`;
/** A mover the setting draws itself: the stage only needs where it is (for the camera, its path, its arrows and its name). */
function mover(key, name, tMax, pos, vel, o = {}) {
  const at = (t) => clamp(t, 0, tMax);
  return { key, name, sprite: 'none', t0: 0, tEnd: tMax, pos: (t) => pos(at(t)), vel: (t) => (t < 0 || t > tMax ? { x: 0, y: 0 } : vel(at(t))), speed(t) { const v = this.vel(t); return Math.hypot(v.x, v.y, v.z || 0); }, ...o };
}
const still = (key, name, p, o = {}) => mover(key, name, 1e9, () => p, () => ({ x: 0, y: 0 }), { noPath: true, ...o });
function boxOf(pts, pad = 0.3) {
  let xLo = Infinity, xHi = -Infinity, yLo = Infinity, yHi = -Infinity;
  for (const p of pts) { xLo = Math.min(xLo, p.x); xHi = Math.max(xHi, p.x); yLo = Math.min(yLo, p.y); yHi = Math.max(yHi, p.y); }
  return { xLo: xLo - pad, xHi: xHi + pad, yLo: Math.max(0, yLo - pad), yHi: yHi + pad };
}
const sample = (tMax, n, fn) => { const out = []; for (let i = 0; i <= n; i++) out.push(fn((tMax * i) / n)); return out; };
/** words over a kit: dark on a pale halo, readable over grass, a bench or a sky in either theme */
const INK = { text: '#1f1a14', halo: 'rgba(255,251,244,0.94)' };
const like = (id, tMax, bodies, scene) => ({ kind: 'lab', any3: true, kit3: id, id: `kit:${id}`, tMax, bodies, units: ['m'], title: '', scene: { props: [], ink: INK, ...scene } });
/** A force drawn where it acts: from (x, y, z), `len` metres long along (dx, dy), labelled. */
const force = (x, y, dx, dy, len, label, z = 0) => ({ x, y, z, dx: dx * len, dy: dy * len, label });

/* ── a pulley: a lab bench, the pulley clamped at its edge, the particles on the bench, a wedge, or hanging ── */
function pulley(f) {
  // (the question names what is joined — a monkey, a piano: at their own size, not weights on a bench)
  const who = castNow(); if (who?.names?.A || who?.names?.B) return who.hoist(f, who, { like, mover, force, N });
  const L0 = layout(f), tMax = f.tMax, hangs = L0.lines.A.p.hang || L0.lines.B.p.hang, flat = L0.lines.A.p.flat || L0.lines.B.p.flat;
  // A RIG ON A BENCH, AS THE 2D HAS IT. Where a particle hangs or lies on a table, a long run (no floor given: the engine
  // runs it for its own time, and A may go ten metres) is drawn as the flat stage draws it, a model on a lab bench: the
  // whole layout taken down to bench size, every part by the same factor. The numbers are the engine's, in metres.
  const k = (hangs || flat) ? Math.min(1, (hangs ? 0.82 : 0.5) / Math.max(-L0.floorY + L0.r, 1e-6)) : 1;
  const sc = (q) => ({ x: q.x * k, y: q.y * k });
  const Lo = k === 1 ? L0 : { ...L0, k, L: L0.L * k, r: L0.r * k, b: L0.b * k, floorY: L0.floorY * k,
    d0: { A: L0.d0.A * k, B: L0.d0.B * k }, planeEnd: Object.fromEntries(Object.entries(L0.planeEnd).map(([n, v]) => [n, v * k])),
    lines: Object.fromEntries(Object.entries(L0.lines).map(([n, l]) => [n, { ...l, attach: sc(l.attach) }])), at: (n, t) => sc(L0.at(n, t)) };
  // the floor the layout stands on: the room's own floor where a particle hangs to it, else the top of the bench
  // (a set-up too big for a bench — a long slope for a long run — stands outdoors, its blocks crates)
  const big = -Lo.floorY + Lo.r > 2.2, base = hangs || big ? 0 : 0.92, oy = base - Lo.floorY, gB = k < 1 ? 1.5 : 1, s = big ? Lo.b * 0.8 : clamp(Lo.b * 0.8 * gB, 0.05, 0.16);   // (on a model bench the masses a little larger than the model, to be seen)
  const kgS = Math.max(f.A.m, f.B.m);
  const P = (n, t) => { const q = Lo.at(n, t), l = Lo.lines[n]; return l.p.hang ? { x: q.x, y: q.y + oy } : { x: q.x + l.dir.x * s * 0.5, y: q.y + oy + l.dir.y * s * 0.5 }; };
  const V = (n, t) => { const l = Lo.lines[n], v = f.speedOf[n](t); return { x: -l.dir.x * v, y: -l.dir.y * v }; };
  // a hanging particle's point is its middle (the layout stands it half its size above the floor it meets)
  const mass = (n) => ({ lift: 0, r: Math.max(0.08, Lo.b * gB * 0.5), top: Lo.lines[n].p.hang ? Lo.b * gB * 0.75 : s * 0.9 });
  const bodies = ['A', 'B'].map((n, i) => mover(n, `${f[n].name || n}`, tMax, (t) => P(n, t), (t) => V(n, t), { kg: f[n].m, second: i === 1, size: mass(n), noPath: true }));
  // (the frame takes in the whole rig: each slope's foot as well as where the particles go)
  const feet = ['A', 'B'].filter((n) => !Lo.lines[n].p.hang && !Lo.lines[n].p.flat).map((n) => { const l = Lo.lines[n], e = Lo.planeEnd[n]; return { x: l.attach.x + l.dir.x * e, y: oy + l.attach.y + l.dir.y * e }; });
  const pts = [{ x: 0, y: oy + Lo.r }, { x: -0.3, y: base }, { x: 0.3, y: base }, ...feet, ...['A', 'B'].flatMap((n) => sample(tMax, 30, (t) => P(n, t)))];
  const box = boxOf(pts, 0.25);
  return like('pulley', tMax, bodies, {
    backdrop: big ? 'field' : 'room', mood: 'evening', room: { x0: box.xLo - 2.5, x1: box.xHi + 2.5 }, box: { ...box, yLo: 0 }, ...(k < 1 ? { ruler: false } : {}),
    cam: { fit: true, frame: big ? 1.1 : k < 1 ? 1.35 : 1.2, // (one hangs past the end of a wedge or a table: seen from the side it hangs on, or what holds the pulley is in front of it)
    yaw: (big ? 10 : 24) * (hangs ? Math.sign(['A', 'B'].reduce((x, n) => x + (Lo.lines[n].p.hang ? Lo.lines[n].attach.x : 0), 0)) * -1 || 1 : 1), pitch: big ? 12 : ['A', 'B'].some((n) => Lo.lines[n].p.flat) ? 15 : 10, fov: 40, lookY: 0.55, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, py = oy, R = Lo.r;
      const wheel = K.pulley(R); wheel.o.position.set(0, py, 0); c.add(wheel.o);
      c.live((t) => { const up = f.up || 'A'; wheel.wheel.rotation.z = (up === 'A' ? 1 : -1) * f.towards[up](Math.min(t, f.t1 ?? Infinity)) * k / R; });
      // what holds the pulley: the edge of the bench (a table), the top of the wedge, or a stand
      const table = ['A', 'B'].find((n) => Lo.lines[n].p.flat);
      const planes = ['A', 'B'].filter((n) => !Lo.lines[n].p.hang && !Lo.lines[n].p.flat);
      if (table) {
        const l = Lo.lines[table], top = py + l.attach.y - s * 0.5, x1 = l.sx * (R * 1.3), x0 = l.sx * (Lo.planeEnd[table] + 0.6);
        // a bench where it is bench height; a drop longer than that, a tall table on four legs, the mass hanging past its end to the floor
        const xa = Math.min(x0, x1), xb = Math.max(x0, x1);
        // (a mass hanging off it: an open table on four legs, as the flat stage draws it, the mass clear of it to the floor)
        if (top < 1.15 && !hangs) c.add(K.bench(xa, xb, top, 0.7));
        else {
          const slab = K.rounded(xb - xa, 0.05, 0.75, 0.012, K.M.oak); slab.position.set((xa + xb) / 2, top - 0.025, 0); c.add(slab);
          for (const lx of [xa + 0.08, xb - 0.08]) for (const lz of [-0.3, 0.3]) { const leg = K.rounded(0.06, top - 0.05, 0.06, 0.01, K.M.darkWood); leg.position.set(lx, (top - 0.05) / 2, lz); c.add(leg); }
          for (const lz of [-0.3, 0.3]) { const rail = K.rounded(xb - xa - 0.16, 0.05, 0.03, 0.008, K.M.darkWood); rail.position.set((xa + xb) / 2, 0.22, lz); c.add(rail); }
          const apron = K.rounded(xb - xa - 0.1, 0.09, 0.66, 0.01, K.M.darkWood); apron.position.set((xa + xb) / 2, top - 0.095, 0); c.add(apron);
        }
        const cl = K.rounded(0.05, 0.12, 0.06, 0.01, K.M.black); cl.position.set(l.sx * R * 0.6, top - 0.05, 0); c.add(cl);
        const arm = K.rounded(0.03, py - top + 0.02, 0.025, 0.006, K.M.satin); arm.position.set(l.sx * R * 0.6, (py + top) / 2, 0.05); c.add(arm);
      } else if (!planes.length) {
        // both hang: a heavy stand on the bench behind, its arm reaching out over the floor
        // both hang: a heavy stand at the end of a bench, its arm out past the end, the masses hanging clear of it to the floor
        const bt = 0.92, ex = -R - Lo.b * 0.5 - 0.22, b = K.bench(ex - 2.2, ex, bt, 0.75); c.add(b);
        const sx = ex - 0.25, armY = py + R + 0.06, st = K.stand(Math.max(0.3, armY - bt + 0.06), 0); st.position.set(sx + 0.08, bt, -0.035); c.add(st);
        const arm = K.mesh(new THREE.CylinderGeometry(0.007, 0.007, -sx + 0.02, 10), K.M.steel); arm.rotation.z = Math.PI / 2; arm.position.set(sx / 2, armY, -0.035); c.add(arm);
        const boss = K.rounded(0.04, 0.04, 0.04, 0.006, K.M.black); boss.position.set(sx, armY, -0.035); c.add(boss);
        const strap = K.rounded(0.014, armY - py + 0.01, 0.006, 0.002, K.M.satin); strap.position.set(0, (armY + py) / 2, -0.03); c.add(strap);
      }
      for (const n of planes) {
        const l = Lo.lines[n], deg = l.p.alpha, len = Lo.planeEnd[n] + 0.02, foot = { x: l.attach.x + l.dir.x * len, y: py + l.attach.y + l.dir.y * len };
        // the face under the line, half a block below it (outdoors, a concrete ramp the size of the run)
        const w = K.wedge(len, deg, big ? 1.1 : 0.42, -l.sx, big ? K.M.concrete : null); w.position.set(foot.x - l.nor.x * s * 0.5, foot.y - l.nor.y * s * 0.5, 0); c.add(w);
      }
      if (planes.length && base > 0) { const bx0 = Math.min(...pts.map((p) => p.x)) - 0.6, bx1 = Math.max(...pts.map((p) => p.x)) + 0.6; const b = K.bench(bx0, bx1, base, 0.8); c.add(b); }
      // the particles and the string
      const things = {}, cords = {};
      for (const n of ['A', 'B']) {
        const l = Lo.lines[n];
        if (l.p.hang) { things[n] = K.slotted(f[n].m, 1.3); things[n].scale.setScalar((Lo.b * gB) / things[n].userData.height); }
        else { things[n] = K.block(s, s * 0.8, s * 1.2, big ? 'parcel' : 'wood'); things[n].rotation.z = Math.atan2(-l.dir.y, -l.dir.x) + (l.sx < 0 ? 0 : Math.PI); }
        c.add(things[n]); cords[n] = K.cord(0.0035); c.add(cords[n].o);
      }
      const over = K.mesh(new THREE.TorusGeometry(R * 0.86, 0.0035, 6, 32, Math.PI), K.M.cord); over.position.set(0, py, 0); c.add(over);
      c.live((t) => {
        for (const n of ['A', 'B']) {
          const l = Lo.lines[n], q = Lo.at(n, t), m = things[n], top = { x: q.x, y: q.y + oy };
          if (l.p.hang) { m.position.set(q.x, q.y + oy - Lo.b * gB * 0.5, 0); top.y = q.y + oy + Lo.b * gB * 0.5; }
          else { const p = P(n, t); m.position.set(p.x - l.nor.x * s * 0.4, p.y - l.nor.y * s * 0.4, 0); }
          const rim = { x: l.attach.x, y: py + l.attach.y };
          const slack = f.taut && !f.taut(t) && n === f.up ? 0.04 : 0;
          cords[n].set(rim, top, slack);
        }
      });
    },
    forces(t) {
      const F = f.forces?.(t); if (!F) return [];
      const big = Math.max(f.A.W || 0, f.B.W || 0, 1e-6), k = 0.32 / big, out = [];
      for (const n of ['A', 'B']) {
        const l = Lo.lines[n], q = P(n, t), c = { x: q.x, y: q.y };
        if (F[n].T > 1e-6) out.push(force(c.x, c.y + (l.p.hang ? 0.02 : 0), -l.dir.x, -l.dir.y, F[n].T * k, `Tension ${N(F[n].T)}`));
        out.push(force(c.x, c.y, 0, -1, F[n].W * k, `Weight ${N(F[n].W)}`));
        if (!l.p.hang && F[n].R > 1e-6) out.push(force(c.x, c.y, l.nor.x, l.nor.y, F[n].R * k, `Reaction ${N(F[n].R)}`));
      }
      return out;
    },
  });
}

/* ── a plank on two brick piers over a stream: someone walks out on it, and it tips ── */
function beam(f) {
  const tMax = f.tMax, H = 0.9, th = 0.07, L = f.L, pivX = f.tipAbout === 'C' ? f.c : f.d, sgn = f.tipAbout === 'C' ? 1 : -1;
  const ang = (t) => (f.tipAngle ? f.tipAngle(t) : 0) * sgn;
  // a point on the plank's top, carried round as it tips about the pier's top
  const on = (x, t, up = 0) => { const a = ang(t), dx = x - pivX, dy = up; return { x: pivX + dx * Math.cos(a) - dy * Math.sin(a), y: H + dx * Math.sin(a) + dy * Math.cos(a) }; };
  const bodies = [];
  if (f.person) bodies.push(mover('p', 'Person', tMax, (t) => on(f.where(t), t), (t) => ({ x: f.vel(t), y: 0 }), { size: { lift: 0.9, r: 0.3, top: 1.8 }, person: true, noPath: true }));
  else bodies.push(still('g', '', on(L / 2, 0)));
  const box = { xLo: -0.8, xHi: L + 0.8, yLo: 0, yHi: H + (f.person ? 2 : 0.8) };
  return like('beam', tMax, bodies, {
    backdrop: 'field', box, mood: 'evening',
    cam: { fit: true, frame: 1.25, yaw: 24, pitch: 12, fov: 42, lookY: 0.45, lim: 70 },
    build(c) {
      const { P: K, THREE } = c;
      // the stream between the piers, the bank either side
      const sx0 = Math.min(f.c, f.d) + 0.3, sx1 = Math.max(f.c, f.d) - 0.3;
      if (sx1 - sx0 > 0.3) {
        const bed = K.mesh(new THREE.PlaneGeometry(sx1 - sx0, 5), K.matt(0x4f6f6a, { roughness: 0.15, metalness: 0.1, envMapIntensity: 1.2 }), false); bed.rotation.x = -Math.PI / 2; bed.position.set((sx0 + sx1) / 2, 0.015, -0.4); c.add(bed);
        for (const x of [sx0, sx1]) { const bank = K.mesh(new THREE.BoxGeometry(0.25, 0.09, 5), K.matt(0x6d5a40)); bank.position.set(x, 0.03, -0.4); c.add(bank); }
      }
      for (const x of [f.c, f.d]) { const p = K.pier(H - th - 0.05, 0.36); p.position.set(x, 0, 0); c.add(p); }
      const plankG = new THREE.Group(); plankG.position.set(pivX, H, 0); c.add(plankG);
      const pl = K.plank(L, th, 0.34); pl.position.set(L / 2 - pivX, -th / 2, 0); plankG.add(pl);
      // its ends lettered on the wood, as the paper names them
      if (f.loaded) {
        const rock = K.mesh(new THREE.DodecahedronGeometry(0.11, 1), K.matt(0x8a8680, { flatShading: true })); plankG.add(rock);
        c.live((t) => { const fall = f.placed(t) ? 0 : 1.2 * (1 - clamp(t / 0.8, 0, 1)) ** 2 + 0.02; rock.position.set(f.b - pivX, 0.1 + fall, 0); rock.visible = f.placed(t) || t > 0.05; });
      }
      if (f.person) {
        const fig = c.person(); fig.scale.setScalar(1.75); plankG.add(fig);
        c.live((t, done, now) => { fig.position.set(f.where(t) - pivX, 0, 0); fig.userData.animate?.(f.vel(t) > 0.05 ? { act: 'run', dist: f.where(t) / 1.75 * 0.55, now } : { act: 'stand', now }); });
      }
      c.live((t) => { plankG.rotation.z = ang(t); });
    },
    forces(t) {
      const R = f.reactions ? f.reactions(t) : { RC: f.RC, RD: f.RD }, big = Math.max(f.W, f.wp || 0, f.w || 0, R.RC || 0, R.RD || 0, 1e-6), k = 1.1 / big, out = [];
      if (f.tipAngle && f.tipAngle(t) > 0.01) return out;
      for (const [x, v, n] of [[f.c, R.RC, 'C'], [f.d, R.RD, 'D']]) if (v > 1e-6) { const p = on(x, t, -th - 0.02); out.push(force(p.x, p.y, 0, 1, v * k, `Reaction at ${n} ${N(v)}`, 0.2)); }
      const down = (x, w, label) => { const p = on(x, t); out.push(force(p.x, p.y, 0, -1, w * k, `${label} ${N(w)}`, -0.2)); };
      down(f.G, f.W, 'Plank');
      if (f.loaded && f.placed(t)) down(f.b, f.w, 'Load');
      if (f.person && f.wp > 0) down(f.where(t), f.wp, 'Person');
      return out;
    },
    marks: () => [{ ...on(0, 0, 0.02), label: 'A' }, { ...on(L, 0, 0.02), label: 'B' }],
  });
}

/* ── a straight line: an air track on the lab bench, a glider on it ── */
function trackScene(id, f, { pos, vel, len = 0.2, color, marks = [], forces = null }) {
  const tMax = f.tMax, top = 0.92 + 0.13, P0 = pos, xs0 = sample(tMax, 120, P0);
  // (a run longer than a bench is a model of it on the air track, as the flat stage draws it: one factor for every distance)
  const k = Math.min(1, 2.4 / Math.max(Math.max(0, ...xs0) - Math.min(0, ...xs0), 1e-6));
  pos = (t) => P0(t) * k; marks = marks.map((m) => ({ ...m, x: m.x * k }));
  const xs = xs0.map((x) => x * k), lo = Math.min(0, ...xs), hi = Math.max(0, ...xs), span = Math.max(hi - lo, 0.6);
  const bodies = [mover('g', '', tMax, (t) => ({ x: pos(t), y: top }), (t) => ({ x: vel(t), y: 0 }), { size: { lift: 0.05, r: len * 0.6, top: 0.12 }, line: true })];
  const box = { xLo: lo - 0.3, xHi: hi + 0.3, yLo: 0, yHi: top + 0.4 };
  return like(id, tMax, bodies, {
    backdrop: 'room', room: { x0: lo - 2.5, x1: hi + 2.5 }, box, ruler: k < 1 ? false : top - 0.09,
    cam: { fit: true, yaw: 20, pitch: 19, fov: 40, near: 1.35, far: span * 1.15 + 1.3, lookY: 0.8, lim: 70 },
    build(c) {
      const K = c.P, x0 = lo - span * 0.08 - 0.15, x1 = hi + span * 0.08 + 0.15;
      c.add(K.bench(x0 - 0.5, x1 + 0.5, 0.92, 0.75));
      const tr = K.airTrack(x1 - x0); tr.position.set((x0 + x1) / 2, 0.92, 0); c.add(tr);
      const gl = K.glider(len); if (color) gl.children[2].material = K.paint(color); c.add(gl);
      c.live((t) => { gl.position.set(pos(clamp(t, 0, tMax)), 0.92, 0); });
    },
    marks: () => [{ x: 0, y: top, label: 'O' }, ...marks],
    forces,
  });
}
const calculus = (f) => trackScene('calculus', f, { pos: f.pos, vel: f.vel, marks: (f.rest || []).filter((t) => t > 0 && t < f.tMax).map((t) => ({ x: f.pos(t), y: 0.92 + 0.13, label: `at rest, ${T`t = ${sf(t)} [s]`}`, small: true })) });

/* ── a slope from O: a wooden ramp on the bench (or, level, the air track), a parcel along it ── */
function slopeScene(id, f, { dist, vel, alpha, string = null, forces = null, marks = [] }) {
  const tMax = f.tMax, a = alpha * RAD, u = { x: Math.cos(a), y: -Math.sin(a) }, n = { x: Math.sin(a), y: Math.cos(a) };
  const ds = sample(tMax, 120, dist), lo = Math.min(0, ...ds), hi = Math.max(...ds, string ? string.l : 0, 0.3);
  const s = 0.11, run = (hi + s + 0.25) * u.x, drop = (hi + s + 0.25) * -u.y, base = drop > 0.55 ? 0 : 0.92;
  const O = { x: 0, y: base + drop + s * 0.5 + 0.02 };      // the peg, at the top of the ramp
  const at = (d) => ({ x: O.x + u.x * d, y: O.y + u.y * d });
  const P = (t) => { const q = at(dist(t) + s * 0.5); return { x: q.x, y: q.y }; };
  const bodies = [mover('p', '', tMax, P, (t) => ({ x: u.x * vel(t), y: u.y * vel(t) }), { size: { lift: 0, r: 0.1, top: s }, noPath: false })];
  const pts = [O, at(hi + s), at(lo), { x: -0.3, y: 0.92 }];
  const box = boxOf(pts, 0.25);
  return like(id, tMax, bodies, {
    backdrop: 'room', room: { x0: box.xLo - 2.5, x1: box.xHi + 2.5 }, box: { ...box, yLo: 0 },
    cam: { fit: true, frame: base > 0 ? 1.1 : 1.3, yaw: base > 0 ? 12 : 18, pitch: base > 0 ? 12 : 22, fov: 40, lookY: 0.5, lim: 70 },
    build(c) {
      const K = c.P, THREE = c.THREE;
      if (base > 0) c.add(K.bench(Math.min(-0.5, at(lo).x - 0.4), Math.max(run, at(hi).x) + 0.6, base, 0.8));
      else { const bb = K.bench(-1.4, run + 1.4, 0.92, 0.7); bb.position.z = -0.95; c.add(bb); }
      const top0 = Math.min(lo - s * 0.4, -0.06);   // (the slope reaches past O, wherever the parcel goes above it)
      if (alpha > 0.5 && base > 0) {
        // a wooden wedge on the bench, its face the slope
        const S = (d) => ({ x: O.x + u.x * d + n.x * -s * 0.5, y: O.y + u.y * d + n.y * -s * 0.5 }), toe = S(hi + s + 0.25), len = (hi + s + 0.25 - top0) ;
        const w = K.wedge(len, alpha, 0.4, -1); w.position.set(toe.x, base + Math.max(0, toe.y - base), 0); c.add(w);
      } else if (alpha > 0.5) {
        // an inclined board, its top end on a trestle, its foot on the floor
        const len = hi + s + 0.3 - top0, bd = K.plank(len, 0.035, 0.5), mid = at(top0 + len / 2); bd.rotation.z = -a; bd.position.set(mid.x - n.x * (s * 0.5 + 0.015), mid.y - n.y * (s * 0.5 + 0.015), 0); c.add(bd);
        const tp = at(top0), topY = tp.y - s * 0.5 - 0.05; for (const z of [-0.22, 0.22]) { const leg = K.rounded(0.06, topY - base, 0.06, 0.01, K.M.darkWood); leg.position.set(tp.x + 0.08, base + (topY - base) / 2, z); c.add(leg); }
        const cap = K.rounded(0.14, 0.05, 0.56, 0.01, K.M.darkWood); cap.position.set(tp.x + 0.08, topY, 0); c.add(cap);
        const brace = K.rounded(0.04, 0.04, 0.44, 0.008, K.M.darkWood); brace.position.set(tp.x + 0.08, base + 0.25, 0); c.add(brace);
      }
      else { const pl = K.plank(Math.max(hi - lo, 0.3) + 0.6, 0.04, 0.36); pl.position.set((lo + hi) / 2, base + 0.02, 0); c.add(pl); }
      // the peg at O
      const peg = K.mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 12), K.M.brass); peg.rotation.x = Math.PI / 2; peg.position.set(O.x, O.y, 0); c.add(peg);
      const box3 = K.block(s * 1.3, s, s, 'parcel'); c.add(box3); box3.rotation.z = -a;
      const cd = string ? K.cord(0.005, K.M.elastic) : null; if (cd) c.add(cd.o);
      c.live((t) => {
        const d = dist(clamp(t, 0, tMax)), p = at(d + s * 0.65);
        box3.position.set(p.x - n.x * s * 0.5, p.y - n.y * s * 0.5, 0);
        if (cd) { const e = at(d), slack = d < string.l ? Math.min(0.06, (string.l - d) * 0.35) : 0; cd.set(O, e, d < 0 ? 0 : slack, 0.005 * Math.sqrt(string.l / Math.max(d, string.l))); cd.o.visible = d > 0.005; }
      });
    },
    marks: () => [{ ...O, label: 'O' }, ...marks.map((m) => ({ ...at(m.d + s * 0.5), label: m.label, small: true }))],
    forces: forces ? (t) => forces(t, P(t), u, n) : null,
  });
}

/* ── an elastic string: hung from a clamp stand, or from a peg on a ramp ── */
function elastic(f) {
  if (f.alpha < 89.5) return slopeScene('elastic', f, { dist: f.dist || f.pos, vel: f.vel, alpha: f.alpha, string: { l: f.l },
    marks: [{ d: f.l, label: 'natural length' }, { d: f.de, label: 'equilibrium' }],
    forces: (t, p, u) => { const Tn = f.tension ? f.tension(t) : 0; return Tn > 1e-6 ? [force(p.x, p.y, -u.x, -u.y, 0.25, `Tension ${N(Tn)}`)] : []; } });
  const tMax = f.tMax, dist0 = f.dist || f.pos, ds = sample(tMax, 120, dist0), lo = Math.min(0, ...ds), hi0 = Math.max(...ds, f.l);
  // a person on a bungee cord: a jump from a bridge, at its true size
  if (hi0 > 4 && f.m >= 20) return bungee(f, dist0, hi0);
  // a long drop for a small mass: a model on the stand, every length by one factor (the numbers are the engine's)
  const k = Math.min(1, 1.5 / hi0), dist = (t) => dist0(t) * k, hi = hi0 * k;
  const O = { x: 0, y: hi + 0.45 }, at = (d) => ({ x: 0, y: O.y - d * k });
  const bodies = [mover('p', '', tMax, (t) => at(dist0(t)), (t) => ({ x: 0, y: -f.vel(t) }), { kg: f.m, size: { lift: -0.08, r: 0.08, top: 0.04 }, noPath: true })];
  const box = { xLo: -0.9, xHi: 0.9, yLo: 0, yHi: O.y + 0.2 };
  return like('elastic', tMax, bodies, {
    backdrop: 'room', room: { x0: -3, x1: 3 }, box,
    cam: { fit: true, frame: 1.05, yaw: 20, pitch: 8, fov: 40, lookY: 0.5, lim: 70 },
    build(c) {
      const K = c.P, THREE = c.THREE;
      const st = K.stand(O.y + 0.15, 0); st.position.set(0.08 - 0.25, 0, 0); c.add(st);
      const arm = K.mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.3, 10), K.M.steel); arm.rotation.z = Math.PI / 2; arm.position.set(-0.04, O.y, 0); c.add(arm);
      const m = K.slotted(f.m, 1.3), cd = K.cord(0.005, K.M.elastic); c.add(m, cd.o);
      c.live((t) => { const d = dist0(clamp(t, 0, tMax)), e = at(d); m.position.set(0, e.y - m.userData.height, 0); cd.set(O, e, d < f.l ? Math.min(0.05, (f.l - d) * k * 0.3) : 0, 0.005 * Math.sqrt(f.l / Math.max(d, f.l))); });
      void lo;
    },
    marks: () => [{ ...O, label: 'O' }, { ...at(f.l), label: 'natural length', small: true }, { ...at(f.de), label: 'equilibrium', small: true }],
    forces: (t) => { const Tn = f.tension ? f.tension(t) : 0, W = f.m * (f.g || 9.8), k = 0.3 / Math.max(W, Tn, 1e-6), e = at(dist0(t)); const out = [force(0.06, e.y - 0.08, 0, -1, W * k, `Weight ${N(W)}`)]; if (Tn > 1e-6) out.push(force(-0.06, e.y, 0, 1, Tn * k, `Tension ${N(Tn)}`)); return out; },
  });
}

/* ── a bungee jump: a concrete bridge over a river, the cord tied at its rail, the jumper on the end of it ── */
function bungee(f, dist, hi) {
  const tMax = f.tMax, g = f.g || 9.8, deck = hi + 1.75 + 6, O = { x: 0, y: deck }, at = (d) => ({ x: 0, y: O.y - d });
  // the dive: upright on the platform's edge, over and head first in the first few metres of the fall
  const flip = (d) => { const u = clamp(d / 3.5, 0, 1); return u * u * (3 - 2 * u); };
  const bodies = [mover('p', '', tMax, (t) => at(dist(t)), (t) => ({ x: 0, y: -f.vel(t) }), { kg: f.m, size: { lift: -0.9, r: 0.5, top: 0.2 }, noPath: true })];
  const box = { xLo: -12, xHi: 12, yLo: 0, yHi: O.y + 2 };
  return like('elastic', tMax, bodies, {
    backdrop: 'field', mood: 'evening', box,
    cam: {
      fit: true, frame: 1.05, yaw: 18, pitch: 4, fov: 40, lookY: 0.5, lim: 80,
      // close on the jumper, from a little below the deck and off to the side, the bridge above in shot
      place({ aspect, t, wide }) {
        const span = O.y + 4, wfov = 44, dw = (span / 2) / Math.tan((wfov * RAD) / 2) * 1.05;
        if (wide) return { pos: [dw * 0.35, O.y * 0.5, dw * 0.95], look: [0, O.y * 0.48, 0], fov: wfov };
        // near the top, the platform and the jumper together; as the cord pays out, from above and beside, looking down past
        // the jumper to the river, the cord running up out of the picture to the bridge
        const e = at(dist(clamp(t, 0, tMax))), gap = O.y - e.y, u = clamp(gap / 12, 0, 1), d = (8 + 4 * u) / Math.min(1, aspect / 1.5);
        return { pos: [d * 0.3, e.y + 2.2 + 3.5 * u, d], look: [0, e.y - 0.2 - 1.6 * u, 0], fov: 44 };
      },
    },
    build(c) {
      const K = c.P, THREE = c.THREE, conc = K.matt(0xa8a49c, { roughness: 0.9 });
      // the river far below, and its banks
      const water = K.mesh(new THREE.PlaneGeometry(120, 40), K.matt(0x3d5f6a, { roughness: 0.12, metalness: 0.2, envMapIntensity: 1.3 }), false); water.rotation.x = -Math.PI / 2; water.position.set(0, 0.04, 2); c.add(water);
      // the bridge: a deck across, on two tall piers, a rail along its edge, the jump platform jutting out over the river
      const span = 40, dk = K.mesh(new THREE.BoxGeometry(span, 1.1, 6), conc); dk.position.set(0, deck - 0.55, -3.4); c.add(dk);
      for (const x of [-15, 15]) { const pr = K.mesh(new THREE.BoxGeometry(2, deck - 1.1, 3.2), conc); pr.position.set(x, (deck - 1.1) / 2, -3.4); c.add(pr); }
      const plat = K.rounded(2.2, 0.25, 1.9, 0.03, K.M.steel); plat.position.set(0, deck - 0.12, -0.25); c.add(plat);
      for (const x of [-1.05, 1.05]) { const post = K.mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 10), K.M.steel); post.position.set(x, deck + 0.55, -0.25); c.add(post); }
      const bar = K.mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.1, 10), K.M.steel); bar.rotation.z = Math.PI / 2; bar.position.set(0, deck + 1.1, -0.25); c.add(bar);
      for (let x = -span / 2 + 0.6; x < span / 2; x += 1.2) { if (Math.abs(x) < 1.3) continue; const p = K.mesh(new THREE.BoxGeometry(0.08, 1.0, 0.08), K.M.steel); p.position.set(x, deck + 0.5, -0.5); c.add(p); }
      const top = K.mesh(new THREE.BoxGeometry(span, 0.06, 0.1), K.M.steel); top.position.set(0, deck + 1.0, -0.5); c.add(top);
      // the cord, from the bar to the ankles; the jumper upside down from the moment the feet leave, arms out
      const cd = K.cord(0.03, K.M.elastic); c.add(cd.o);
      const fig = c.person(); fig.scale.setScalar(1.75); c.add(fig);
      c.live((t, done, now) => {
        const d = dist(clamp(t, 0, tMax)), e = at(d), k = flip(d);
        fig.position.set(0.25 * (1 - k), e.y, 0.15 * (1 - k)); fig.rotation.z = Math.PI * k;
        fig.userData.animate?.({ act: 'stand', now, pose: { lean: -0.15 * (1 - k), head: -0.3 * k, sN: 0.4 + 2.2 * k, sF: 0.4 + 2.2 * k, aN: 0.25 + 0.3 * k, aF: 0.25 + 0.3 * k, eN: 0.2, eF: 0.2, hN: 0.05, hF: -0.05, kN: 0.08, kF: 0.08, fN: 0.6 * k, fF: 0.6 * k, gN: 0.3, gF: 0.3 } });
        // the cord: from the bar, down over the platform's lip, to the ankles; slack (hanging in a loop) until it is taut
        cd.set({ x: 0, y: deck + 1.1, z: -0.25 }, { x: 0, y: e.y, z: 0 }, d < f.l ? Math.min(4, (f.l - d) * 0.35) : 0, 0.03 * Math.sqrt(f.l / Math.max(d, f.l)));
      });
    },
    marks: () => [{ ...O, label: 'O' }, { ...at(f.l), label: 'natural length', small: true }, { ...at(f.de), label: 'equilibrium', small: true }],
    forces: (t) => { const Tn = f.tension ? f.tension(t) : 0, W = f.m * g, k = 2.2 / Math.max(W, Tn, 1e-6), e = at(dist(t)); const out = [force(0.5, e.y - 0.9, 0, -1, W * k, `Weight ${N(W)}`)]; if (Tn > 1e-6) out.push(force(-0.5, e.y, 0, 1, Tn * k, `Tension ${N(Tn)}`)); return out; },
  });
}

const varforce = (f) => (f.alpha > 0.5
  ? slopeScene('varforce', f, { dist: f.pos, vel: f.vel, alpha: f.alpha, marks: [...(fin(f.xs) ? [{ d: f.xs, label: 'fastest here' }] : []), ...(fin(f.xStop) ? [{ d: f.xStop, label: 'stops' }] : [])],
    forces: (t, p, u) => { const F = f.force(f.pos(t)); return Math.abs(F) > 1e-6 ? [force(p.x, p.y + 0.06, Math.sign(F) * u.x, Math.sign(F) * u.y, 0.22, `Force ${N(Math.abs(F))}`)] : []; } })
  : trackScene('varforce', f, { pos: f.pos, vel: f.vel, color: 0x2f6fb0, marks: [...(fin(f.xs) ? [{ x: f.xs, y: 1.012, label: 'fastest here', small: true }] : []), ...(fin(f.xStop) ? [{ x: f.xStop, y: 1.012, label: 'stops', small: true }] : [])],
    forces: (t) => { const F = f.force(f.pos(t)), x = f.pos(t); return Math.abs(F) > 1e-6 ? [force(x, 1.1, Math.sign(F), 0, 0.25, `Force ${N(Math.abs(F))}`)] : []; } }));

/* ── two meet on a line: railway trucks on their line, or two gliders on an air track ── */
function collision(f) {
  // (two things the question names: on their own ground, at their own size)
  const who = castNow(); if (who?.meet && !who.onRails(who)) return who.meet(f, who, { like, mover });
  const tMax = f.tMax, heavy = Math.max(f.mA, f.mB) >= 50;
  const xs0 = [...sample(tMax, 80, f.xA), ...sample(tMax, 80, f.xB)];
  // (gliders on an air track: a run longer than a bench is a model of it, as the flat stage draws it — every distance
  // taken down by one factor, the numbers still the engine's)
  const k = heavy ? 1 : Math.min(1, 2.6 / Math.max(Math.max(...xs0) - Math.min(...xs0), 1e-6));
  const xs = xs0.map((x) => x * k), lo = Math.min(...xs), hi = Math.max(...xs);
  if (!heavy) {
    const top = 0.92 + 0.13, gl = 0.18;
    const A = (t) => ({ x: f.xA(t) * k - gl / 2, y: top }), B = (t) => ({ x: f.xB(t) * k + gl / 2, y: top });
    const bodies = [mover('A', 'A', tMax, A, (t) => ({ x: f.velA(t), y: 0 }), { kg: f.mA, line: true, size: { lift: 0.06, r: 0.12, top: 0.13 } }), mover('B', 'B', tMax, B, (t) => ({ x: f.velB(t), y: 0 }), { kg: f.mB, second: true, line: true, size: { lift: 0.06, r: 0.12, top: 0.13 } })];
    const span = hi - lo + 0.4;
    return like('collision', tMax, bodies, {
      backdrop: 'room', room: { x0: lo - 2.5, x1: hi + 2.5 }, box: { xLo: lo - 0.4, xHi: hi + 0.4, yLo: 0, yHi: top + 0.4 }, ruler: k < 1 ? false : 0.92,
      cam: { fit: true, yaw: 22, pitch: 12, fov: 40, near: 1.4, far: span * 1.2 + 1.2, lookY: 0.75, lim: 70 },
      build(c) {
        const K = c.P, x0 = lo - gl - 0.2, x1 = hi + gl + 0.2;
        c.add(K.bench(x0 - 0.4, x1 + 0.4, 0.92, 0.75));
        const tr = K.airTrack(x1 - x0); tr.position.set((x0 + x1) / 2, 0.92, 0); c.add(tr);
        const a = K.glider(gl), b = K.glider(gl); b.children[2].material = K.paint(0x2f6fb0); c.add(a, b);
        c.live((t) => { a.position.set(A(t).x, 0.92, 0); b.position.set(B(t).x, 0.92, 0); });
      },
      marks: () => [{ x: 0, y: top + 0.01, label: 'where they meet', small: true }],
    });
  }
  const len = 6.2, gap = len * 0.46 + 0.385 - len / 2;   // (the buffer pads touch when they meet: js/render/parts3d.js truck)
  const A = (t) => ({ x: f.xA(t) - len / 2 - gap, y: 0.57 }), B = (t) => ({ x: f.xB(t) + len / 2 + gap, y: 0.57 });
  const bodies = [mover('A', 'A', tMax, A, (t) => ({ x: f.velA(t), y: 0 }), { kg: f.mA, line: true, size: { lift: 1.6, r: 3.4, top: 2.8 } }), mover('B', 'B', tMax, B, (t) => ({ x: f.velB(t), y: 0 }), { kg: f.mB, second: true, line: true, size: { lift: 1.6, r: 3.4, top: 2.8 } })];
  return like('collision', tMax, bodies, {
    backdrop: 'field', box: { xLo: lo - len - 2, xHi: hi + len + 2, yLo: 0, yHi: 4 }, mood: 'evening',
    cam: { fit: true, yaw: 26, pitch: 8, fov: 44, near: 13, far: Math.max(24, (hi - lo) * 0.9 + 12), lookY: 0.12, lim: 75 },
    build(c) {
      const K = c.P, r = K.rails(lo - 80, hi + 80); c.add(r);
      const ta = K.truck(len, 0x7a2e24), tb = K.truck(len, 0x2c4a6e); c.add(ta.o, tb.o);
      c.live((t) => { const a = A(t), b = B(t); ta.o.position.set(a.x, 0.572, 0); tb.o.position.set(b.x, 0.572, 0); for (const w of ta.wheels) w.rotation.z = -a.x / ta.r; for (const w of tb.wheels) w.rotation.z = -b.x / tb.r; });
    },
  });
}

/* ── a car driven at a power, up or down a hill road ── */
function power(f) {
  const tMax = f.tMax, a = Math.asin(clamp(f.sa || 0, -1, 1)) * (f.up ? 1 : -1), c0 = Math.cos(a), s0 = Math.sin(a);
  const S = f.pos(tMax), at = (s) => ({ x: s * c0, y: s * s0 });
  const bodies = [mover('car', 'Car', tMax, (t) => at(f.pos(t)), (t) => ({ x: f.vel(t) * c0, y: f.vel(t) * s0 }), { tilt: a, size: { lift: 0.75, r: 2.4, top: 1.6 }, line: true })];
  const box = { xLo: -6, xHi: S * c0 + 6, yLo: Math.min(0, S * s0), yHi: Math.max(0, S * s0) + 4 };
  return like('power', tMax, bodies, {
    backdrop: 'hill', box, tilt: a, mood: 'day',
    cam: { fit: true, yaw: 30, pitch: 8, fov: 44, near: 7.5, far: Math.max(30, S * 0.8 + 16), lookY: 0.2, lim: 80 },
    build(c) {
      const K = c.P, THREE = c.THREE, g = new THREE.Group(); g.rotation.z = a; c.add(g);
      const x0 = -260, x1 = S + 600;
      const ground = K.mesh(new THREE.PlaneGeometry(x1 - x0, 900), c.grass((x1 - x0) / 9, 900 / 9), false); ground.rotation.x = -Math.PI / 2; ground.position.set((x0 + x1) / 2, -0.02, -300); g.add(ground);
      g.add(K.road(x0, x1, S > 400 ? 50 : S > 120 ? 20 : 10));
      g.add(K.country((x0 + x1) / 2, Math.min(x1 - x0, 700), { back: 12, trees: 60, seed: 5 }));
      const car = K.car(0xb8322c); g.add(car.o);
      c.live((t) => { const s = f.pos(clamp(t, 0, tMax)); car.o.position.set(s, 0, 1.6); for (const w of car.wheels) w.rotation.z = -s / car.r; });
    },
    forces(t) {
      const v = f.vel(t), Fd = !f.tCut || t < f.tCut ? f.P / Math.max(v, 0.5) : 0, p = at(f.pos(t)), big = Math.max(Fd, f.R, Math.abs(f.Wd || 0), 1e-6), k = 3.2 / big, out = [];
      const y = p.y + 0.8;
      if (Fd > 1e-6) out.push(force(p.x + 2.2 * c0, y + 2.2 * s0, c0, s0, Fd * k, `Driving force ${N(Fd)}`, 1.6));
      if (f.R > 1e-6) out.push(force(p.x - 2.2 * c0, y - 2.2 * s0, -c0, -s0, f.R * k, `Resistance ${N(f.R)}`, 1.6));
      // the weight's part along the road, downhill (the engine's own number: f.Wd)
      if (Math.abs(f.Wd || 0) > 1e-6) { const dn = s0 > 0 ? -1 : 1; out.push(force(p.x, y + 1.0, dn * c0, dn * s0, Math.abs(f.Wd) * k, `Weight down the slope ${N(Math.abs(f.Wd))}`, -0.6)); }
      return out;
    },
  });
}

/* ── a conical pendulum: a bob on a string from a gantry on the bench, going round ── */
function circular(f) {
  const tMax = f.tMax, A = { x: 0, y: 0.92 + 0.12 + f.h + Math.max(0.18, f.L * 0.35) }, r = f.r;
  const P = (t) => { const p = f.phi(t); return { x: r * Math.cos(p), y: A.y - f.h, z: r * Math.sin(p) }; };
  const bodies = [mover('bob', '', tMax, (t) => { const q = P(t); return { x: q.x, y: q.y }; }, (t) => { const p = f.phi(t), v = f.v; return { x: -v * Math.sin(p), y: 0, z: v * Math.cos(p) }; }, { zAt: (t) => P(t).z, kg: f.m, size: { lift: 0, r: 0.06, top: 0.06 } })];
  const box = { xLo: -r - 0.3, xHi: r + 0.3, yLo: Math.max(0.6, A.y - f.h - 0.5), yHi: A.y + 0.15 };
  return like('circular', tMax, bodies, {
    backdrop: 'room', room: { x0: -3, x1: 3 }, box,
    cam: { fit: true, frame: 1.05, yaw: 16, pitch: 16, fov: 40, lookY: 0.55, lim: 70 },
    build(c) {
      const K = c.P, THREE = c.THREE, W = Math.max(r * 3.2, 0.7);
      c.add(K.bench(-W / 2 - 0.5, W / 2 + 0.5, 0.92, 0.9));
      for (const sx of [-1, 1]) { const st = K.mesh(new THREE.CylinderGeometry(0.012, 0.012, A.y - 0.92 + 0.04, 12), K.M.steel); st.position.set(sx * W / 2, (A.y + 0.92) / 2 + 0.02, -0.25); c.add(st); const ft = K.rounded(0.24, 0.025, 0.16, 0.008, K.M.black); ft.position.set(sx * W / 2, 0.9325, -0.25); c.add(ft); }
      const bar = K.mesh(new THREE.CylinderGeometry(0.012, 0.012, W, 12), K.M.steel); bar.rotation.z = Math.PI / 2; bar.position.set(0, A.y + 0.04, -0.25); c.add(bar);
      const arm = K.mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.25, 10), K.M.steel); arm.rotation.x = Math.PI / 2; arm.position.set(0, A.y + 0.04, -0.125); c.add(arm);
      const hook = K.mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.04, 8), K.M.brass); hook.position.set(0, A.y + 0.02, 0); c.add(hook);
      const b = named(c, Math.min(0.17, Math.max(0.07, r * 0.26)), { top: true }) || K.bob(Math.min(0.09, Math.max(0.04, r * 0.13))), cd = K.cord(0.003); c.add(b, cd.o);
      // the cone the string sweeps out, faintly, and its axis: the picture the question is named for
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, f.h, 72, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd666, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false }));
      cone.rotation.x = Math.PI; cone.position.set(0, A.y - f.h / 2, 0); c.add(cone);
      const axis = K.mesh(new THREE.CylinderGeometry(0.002, 0.002, f.h, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 })); axis.position.set(0, A.y - f.h / 2, 0); c.add(axis);
      const orbit = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0025, 6, 120), new THREE.MeshBasicMaterial({ color: 0xffd666, transparent: true, opacity: 0.55 })); orbit.rotation.x = Math.PI / 2; orbit.position.set(0, A.y - f.h, 0); c.add(orbit);
      // the circle it goes round, a fine line on the bench beneath (its shadow already says where it is)
      const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.003, r + 0.003, 96), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 })); ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.942, 0); c.add(ring);
      c.live((t) => { const q = P(clamp(t, 0, tMax)); b.position.set(q.x, q.y, q.z); cd.set(A, { x: q.x, y: q.y + 0.02, z: q.z }); });
    },
    marks: () => [{ ...A, label: 'A' }, { x: 0, y: A.y - f.h, label: 'centre', small: true }],
    forces(t) {
      const q = P(t), W = f.m * (f.g || 9.8), k = 0.28 / Math.max(f.T, W, 1e-6), dx = A.x - q.x, dy = A.y - q.y, dz = -q.z, l = Math.hypot(dx, dy, dz) || 1;
      return [{ x: q.x, y: q.y, z: q.z, dx: (dx / l) * f.T * k, dy: (dy / l) * f.T * k, dz: (dz / l) * f.T * k, label: `Tension ${N(f.T)}` }, { x: q.x, y: q.y, z: q.z, dx: 0, dy: -W * k, label: `Weight ${N(W)}` }];
    },
  });
}

/* ── strings to a knot, or a parcel held on a slope ── */
function statics(f) {
  if (f.mode === 'plane' || f.alpha != null && f.a1 == null) {
    const tMax = f.tMax, a = f.alpha * RAD, u = { x: Math.cos(a), y: Math.sin(a) }, n = { x: -Math.sin(a), y: Math.cos(a) }, len = 1.3, s = 0.16, base = 0.92;
    const foot = { x: -len * Math.cos(a) / 2, y: base }, C = { x: foot.x + u.x * len * 0.6 + n.x * s * 0.5, y: foot.y + u.y * len * 0.6 + n.y * s * 0.5 };
    const th = (f.horiz ? -f.alpha : f.theta || 0) * RAD, pd = { x: Math.cos(a + th), y: Math.sin(a + th) };
    const bodies = [still('p', '', C, { size: { lift: 0, r: 0.14, top: s } })];
    return like('statics', tMax, bodies, {
      backdrop: 'room', room: { x0: -3, x1: 3 }, box: { xLo: foot.x - 0.3, xHi: -foot.x + 0.5, yLo: 0, yHi: base + len * Math.sin(a) + 0.4 },
      cam: { fit: true, frame: 1.1, yaw: 22, pitch: 10, fov: 40, lookY: 0.55, lim: 70 },
      build(c) {
        const K = c.P;
        c.add(K.bench(foot.x - 0.5, -foot.x + 0.8, base, 0.8));
        const w = K.wedge(len, f.alpha, 0.4, 1); w.position.set(foot.x, base, 0); c.add(w);
        const p = K.block(s * 1.3, s, s, 'parcel'); p.rotation.z = a; p.position.set(C.x - n.x * s * 0.5, C.y - n.y * s * 0.5, 0); c.add(p);
        if (f.theta > 0 && !f.horiz) { const cd = K.cord(0.003); cd.set(C, { x: C.x + pd.x * 0.5, y: C.y + pd.y * 0.5 }); c.add(cd.o); }
      },
      forces(t) {
        const Pn = f.Pt ? f.Pt(t) : f.P, R = f.Rt ? f.Rt(t) : f.R, F = f.Ft ? f.Ft(t) : f.F, W = f.R / Math.cos(a) || Pn, big = Math.max(Pn, R, Math.abs(F), W, 1e-6), k = 0.42 / big, out = [];
        if (Pn > 1e-6) out.push(f.theta > 0 && !f.horiz ? force(C.x, C.y, pd.x, pd.y, Pn * k, `Force ${N(Pn)}`) : force(C.x - pd.x * (Pn * k + s * 0.6), C.y - pd.y * (Pn * k + s * 0.6), pd.x, pd.y, Pn * k, `Force ${N(Pn)}`));
        if (R > 1e-6) out.push(force(C.x, C.y, n.x, n.y, R * k, `Reaction ${N(R)}`));
        if (Math.abs(F) > 1e-6) out.push(force(C.x - n.x * s * 0.5, C.y - n.y * s * 0.5, Math.sign(F) * u.x, Math.sign(F) * u.y, Math.abs(F) * k, `Friction ${N(Math.abs(F))}`));
        return out;
      },
    });
  }
  // (a chandelier from its ceiling, boots off a wire: drawn as what they are)
  const who = castNow(); if (who?.names?.A && who.hung && !f.pulleys) { const L = who.hung(f, who, { like, mover }); if (L) return L; }
  // strings: a beam overhead, two strings down to a knot, the weight hanging from it
  const tMax = f.tMax, K0 = { x: 0, y: 1.55 }, top = 2.25, a1 = f.a1 * RAD, a2 = f.a2 * RAD;
  const end = (a, side) => (a < 1e-3 ? { x: side * 0.95, y: K0.y } : { x: K0.x + side * Math.cos(a) * ((top - K0.y) / Math.sin(a)), y: top });
  const E1 = end(a1, -1), E2 = end(a2, 1), hang = { x: 0, y: K0.y - 0.32 };
  const bodies = [still('k', '', K0, { size: { lift: 0, r: 0.1, top: 0.08 } })];
  const xLo = Math.min(E1.x, -0.6) - 0.3, xHi = Math.max(E2.x, 0.6) + 0.3;
  return like('statics', tMax, bodies, {
    // (framed on the strings and the weight: the frame's legs are allowed off the edges)
    backdrop: 'room', room: { x0: xLo - 2, x1: xHi + 2 }, box: { xLo: Math.min(E1.x, -0.45) - 0.12, xHi: Math.max(E2.x, 0.45) + 0.12, yLo: hang.y - 0.35, yHi: top + 0.12 },
    cam: { fit: true, frame: 1.08, yaw: 12, pitch: 5, fov: 40, lookY: 0.5, lim: 70 },
    build(c) {
      const K = c.P, THREE = c.THREE;
      const beamW = xHi - xLo, b = K.rounded(beamW, 0.1, 0.12, 0.015, K.M.darkWood); b.position.set((xLo + xHi) / 2, top + 0.05, 0); c.add(b);
      for (const sx of [xLo + 0.08, xHi - 0.08]) { const leg = K.rounded(0.05, top + 0.05, 0.05, 0.01, K.M.darkWood); leg.position.set(sx, (top + 0.05) / 2, 0); c.add(leg); }
      const knot = K.mesh(new THREE.TorusGeometry(0.018, 0.005, 8, 20), K.M.brass); knot.position.set(K0.x, K0.y, 0); c.add(knot);
      for (const [E, a] of [[E1, a1], [E2, a2]]) {
        const cd = K.cord(0.0045); cd.set(K0, E); c.add(cd.o);
        if (f.pulleys) { const pw = K.pulley(0.04); pw.o.position.set(E.x, E.y - 0.04, 0); c.add(pw.o); }
        else if (a < 1e-3) { const post = K.rounded(0.06, top, 0.06, 0.01, K.M.darkWood); post.position.set(E.x + Math.sign(E.x) * 0.03, top / 2, 0); c.add(post); }
        else { const eye = K.mesh(new THREE.TorusGeometry(0.012, 0.004, 6, 14), K.M.steel); eye.position.set(E.x, E.y, 0); c.add(eye); }
      }
      const W = f.W, m = K.slotted(W / 9.8, 0.8), cd = K.cord(0.0045); m.position.set(0, hang.y - m.userData.height + 0.05, 0); cd.set(K0, { x: 0, y: hang.y + 0.05 }); c.add(m, cd.o);
    },
    forces() {
      const big = Math.max(f.T1, f.T2, f.W, 1e-6), k = 0.45 / big, out = [];
      out.push(force(K0.x, K0.y, -Math.cos(a1), Math.sin(a1), f.T1 * k, `Tension ${N(f.T1)}`));
      out.push(force(K0.x, K0.y, Math.cos(a2), Math.sin(a2), f.T2 * k, `Tension ${N(f.T2)}`));
      out.push(force(K0.x + 0.05, K0.y, 0, -1, f.W * k, `Weight ${N(f.W)}`));
      return out;
    },
  });
}

/* ── a centre of mass: the solid cut through on a turned plinth, or the lamina on its stand ── */
function com(f) {
  const tMax = f.tMax, pieces = f.pieces || [];
  let lo = 0, hi = 0, wide = 0.1;
  for (const p of pieces) { if (p.shape === 'particle') { lo = Math.min(lo, p.x); hi = Math.max(hi, p.x); continue; } for (const [x, y] of outline(p)) { wide = Math.max(wide, Math.abs(x)); lo = Math.min(lo, y); hi = Math.max(hi, y); } }
  // (a solid a metre across is shown as a model on the bench, at a scale: every length below is the engine's times k, and
  // the labels say the engine's own numbers)
  const k = Math.min(1, 0.42 / Math.max(2 * wide, hi - lo, 1e-6)); lo *= k; hi *= k; wide *= k;
  const base = 0.92 + 0.14 + Math.max(0.05, -lo) + 0.06, G = { x: 0, y: base + f.X * k };
  const bodies = [still('G', '', G, { size: { lift: 0, r: 0.05, top: 0.05 } })];
  const box = { xLo: -wide - 0.4, xHi: wide + 0.4, yLo: 0.8, yHi: base + hi + 0.2 };
  return like('com', tMax, bodies, {
    backdrop: 'room', room: { x0: -3, x1: 3 }, box,
    cam: { fit: true, frame: 1.15, yaw: 24, pitch: 14, fov: 38, lookY: 0.5, lim: 80 },
    build(c) {
      const K = c.P, THREE = c.THREE;
      c.add(K.bench(-wide - 0.8, wide + 0.8, 0.92, 0.9));
      const pl = K.plinth(base - 0.92 - Math.max(0.05, -lo) + 0.02, Math.max(0.12, wide * 0.6)); pl.position.set(0, 0.92, -0.05); c.add(pl);
      const brass = K.M.brass, hollow = K.matt(0x2a2418, { side: THREE.BackSide, roughness: 0.6 }), face = K.paint(0xc89a46, { clearcoat: 0.4, roughness: 0.35, metalness: 0.6 });
      const g = new THREE.Group(); g.position.set(0, base, -0.05); g.scale.setScalar(k); c.add(g);
      const solids = pieces.filter((p) => p.S?.solid);
      const toV = (pts) => pts.map(([x, y]) => ({ x, y }));
      // (a hole that meets the edge, as a cut-away on the same flat face does, is drawn a hair inside it: a hole touching its outline is not cut)
      const inside = (pts, side) => { const e = Math.max(wide / k, 0.01) * 0.004; return pts.map((q) => ({ x: q.x * 0.995, y: q.y * 0.995 + (side || -1) * e })); };
      // the solids, revolved and cut through: the back half, and the cut face where the paper's cross-section is
      for (const p of solids) {
        const top = p.shape === 'hemisphere' ? p.side * p.r : p.side * p.h;
        const prof = [{ x: 0, y: top }, ...outline(p).filter(([x]) => x > 1e-9).map(([x, y]) => ({ x, y })), { x: 0, y: 0 }];
        if (p.shape === 'hemisphere') prof.splice(1, 0);
        g.add(K.revolve(prof, p.op < 0 ? hollow : brass, true));
      }
      // the cut face: every added piece's section, the removed ones as holes in it
      const add = pieces.filter((p) => p.op > 0 && p.shape !== 'particle'), cut = pieces.filter((p) => p.op < 0 && p.shape !== 'particle');
      for (const p of add) { const lam = K.lamina(toV(outline(p)), (p.S?.solid ? 0.004 : 0.02) / k, p.S?.solid ? face : brass, cut.filter((q) => q.side === p.side).map((q) => inside(toV(outline(q)), q.side).reverse())); lam.position.z = p.S?.solid ? 0.002 / k : 0; g.add(lam); }
      for (const p of pieces.filter((q) => q.shape === 'particle')) { const s = K.mesh(new THREE.SphereGeometry(0.02 / k, 18, 12), K.M.black); s.position.set(0, p.x, 0.01); g.add(s); }
    },
    marks: () => [{ x: 0, y: base, z: -0.03, label: 'O' }, { x: 0, y: G.y, z: 0.03, label: `G, ${T`${sf(Math.abs(f.X))} [m]`} ${f.X < 0 ? 'below' : 'above'} O`, dot: true }],
  });
}

/* ── round a vertical circle: a bob on a string or a rod from a pivot on a stand, a bead on a wire hoop,
   a ball round the inside of a loop, or one over the top of a fixed dome ── */
/** the thing the question names for a kit's one body, across `size` at most, or null: hung by its top, or its feet to the
 *  outside of a circle whose track is `round` further out */
function named(c, size, { top = false, round = 0, real = false } = {}) {
  const who = castNow(), n = who?.names?.A; if (!n || !who.figure) return null;
  const f = who.figure(c, n, {}), g = new c.THREE.Group(), k = Math.min(size / Math.max(f.L, f.h), real ? 1 : Infinity); f.o.scale.multiplyScalar(k); f.o.position.y = top ? -f.h * k * 0.5 : round ? -round : -f.h * k * 0.5; g.add(f.o);
  g.userData.named = true; g.userData.w = f.L * k; return g;
}

function vcircle(f) {
  const tMax = f.tMax, a = f.a, hold = f.hold, out = !!f.outside, dome = f.ground === 'hemisphere';
  // the centre: a pivot high enough that the circle clears the floor; a dome's own centre on (or a ball's above) the ground
  const C = { x: 0, y: out ? (dome ? 0 : a) : a + 0.3 + Math.max(0.05, a * 0.1) };
  const br = clamp(a * 0.075, 0.035, 0.3);
  const P = (t) => { const q = f.xy(clamp(t, 0, tMax)); return { x: C.x + q.x, y: Math.max(br * 0.6, C.y + q.y) }; };
  const V = (t) => f.velXY(clamp(t, 0, tMax));
  const big = a > 1.3;
  const bodies = [mover('p', '', tMax, P, V, { kg: f.m || undefined, line: true, size: { lift: 0, r: br, top: br } })];
  const pts = sample(tMax, 160, P).concat([{ x: C.x - a, y: C.y }, { x: C.x + a, y: C.y }, { x: 0, y: C.y + a + 0.15 }, { x: 0, y: 0 }]);
  const box = boxOf(pts, Math.max(0.25, a * 0.25));
  return like('vcircle', tMax, bodies, {
    backdrop: big ? 'field' : 'room', mood: big ? 'evening' : undefined, room: { x0: box.xLo - 2.5, x1: box.xHi + 2.5 }, box: { ...box, yLo: 0 },
    cam: { fit: true, frame: 1.02, yaw: 14, pitch: 8, fov: 40, lookY: 0.5, lim: 70 },
    build(c) {
      const K = c.P, THREE = c.THREE, steel = K.M.steel, it = hold === 'bead' || out ? null : named(c, clamp(a * 0.42, 0.12, 2.6), { round: hold === 'inside' ? br : 0, real: hold === 'inside' });
      const ball = hold === 'bead' ? K.mesh(new THREE.TorusGeometry(br * 0.7, br * 0.42, 14, 28), K.paint(0xd6452f)) : it || K.bob(br);
      c.add(ball);
      // the circle itself, a fine line in its plane, wherever no hoop or loop already draws it
      if (hold === 'string' || hold === 'rod') { const ring = new THREE.Mesh(new THREE.TorusGeometry(a, Math.max(0.003, a * 0.004), 6, 160), new THREE.MeshBasicMaterial({ color: 0xffd666, transparent: true, opacity: 0.4 })); ring.position.set(C.x, C.y, 0); c.add(ring); }
      if (!out && hold !== 'inside') {
        // a stand from the floor behind the circle, an arm out to the pivot at its centre
        const back = -Math.max(0.3, a * 0.25), H = C.y + 0.12;
        const post = K.mesh(new THREE.CylinderGeometry(0.03, 0.03, H, 16), steel); post.position.set(C.x - a - 0.35, H / 2, back); c.add(post);
        const foot = K.rounded(0.7, 0.05, 0.5, 0.015, K.M.black); foot.position.set(C.x - a - 0.35, 0.025, back); c.add(foot);
        const beam = K.mesh(new THREE.CylinderGeometry(0.022, 0.022, a + 0.35, 14), steel); beam.rotation.z = Math.PI / 2; beam.position.set(C.x - (a + 0.35) / 2, C.y + 0.1, back); c.add(beam);
        const axle = K.mesh(new THREE.CylinderGeometry(0.014, 0.014, -back, 12), steel); axle.rotation.x = Math.PI / 2; axle.position.set(C.x, C.y + 0.1 * 0, back / 2); c.add(axle);
        const drop = K.mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.1, 10), steel); drop.position.set(C.x, C.y + 0.05, back); c.add(drop);
        const hub = K.mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 20), K.M.brass); hub.rotation.x = Math.PI / 2; hub.position.set(C.x, C.y, 0.01); c.add(hub);
      }
      if (hold === 'bead' || hold === 'inside') {
        // a wire hoop, or a steel loop-the-loop track the ball runs round the inside of, held up by the same stand
        const hoop = hold === 'bead' ? K.mesh(new THREE.TorusGeometry(a, Math.max(0.004, br * 0.18), 10, 200), steel)
          : K.mesh(new THREE.CylinderGeometry(a + br, a + br, Math.max(br * 4, it ? a * 0.34 : 0), 160, 1, true), K.matt(0x9aa4ad, { metalness: 0.6, roughness: 0.35, side: THREE.DoubleSide }));
        if (hold === 'inside') {
          hoop.rotation.x = Math.PI / 2;
          // the loop stands on two splayed feet and a floor plate
          for (const sx of [-1, 1]) { const leg = K.mesh(new THREE.BoxGeometry(0.06, C.y - a + 0.35, 0.06), steel); leg.position.set(C.x + sx * a * 0.42, (C.y - a + 0.35) / 2, 0); leg.rotation.z = sx * 0.35; c.add(leg); }
          const plate = K.rounded(a * 1.6, 0.04, Math.max(0.5, br * 6), 0.01, K.M.black); plate.position.set(C.x, 0.02, 0); c.add(plate);
        }
        hoop.position.set(C.x, C.y, 0); c.add(hoop);
      }
      if (out) {
        // the fixed dome or ball, smooth and polished, the particle over its top
        const sph = K.mesh(new THREE.SphereGeometry(a - br, 96, 48, 0, Math.PI * 2, 0, dome ? Math.PI / 2 : Math.PI), K.matt(0xd8dde3, { metalness: 0.3, roughness: 0.18 }));
        sph.position.set(C.x, C.y, 0); c.add(sph);
      }
      const link = hold === 'string' ? K.cord(Math.max(0.003, br * 0.08)) : hold === 'rod' ? K.cord(Math.max(0.006, br * 0.16), steel) : null;
      if (link) c.add(link.o);
      c.live((t) => {
        const p = P(t); ball.position.set(p.x, p.y, 0); if (it) it.rotation.z = Math.atan2(p.y - C.y, p.x - C.x) + Math.PI / 2;
        if (link) { const d = Math.hypot(p.x - C.x, p.y - C.y); link.set({ x: C.x, y: C.y, z: 0.02 }, { x: p.x, y: p.y, z: 0 }, hold === 'string' ? Math.max(0, a - d) * 0.6 : 0); }
      });
    },
    marks: () => (out ? [] : [{ x: C.x, y: C.y + 0.06, label: 'O' }]),
    forces(t) {
      // (the engine's force is per unit mass, as the flat stage reads it: with no mass given, both are said in m g)
      const g = f.g || 9.8, m = f.m || 1, p = P(t), F = f.forceAt(clamp(t, 0, tMax)) * m, W = m * g, k = Math.max(0.3, a * 0.45) / Math.max(Math.abs(F), W, 1e-6);
      const say = (x) => (f.m ? N(x) : T`${sf(x / W)} m g`);
      const dx = C.x - p.x, dy = C.y - p.y, l = Math.hypot(dx, dy) || 1, s = (out ? -1 : 1) * Math.sign(F);
      const name = hold === 'string' || hold === 'rod' ? 'Tension' : 'Reaction', o = [force(p.x, p.y, 0, -1, W * k, f.m ? `Weight ${N(W)}` : T`m g`)];
      if (Math.abs(F) > 1e-6) o.push(force(p.x, p.y, (dx / l) * s, (dy / l) * s, Math.abs(F) * k, `${name} ${say(Math.abs(F))}`));
      return o;
    },
  });
}

/* ── a ladder against a wall: its foot on the ground, its top on a brick wall (or over a rail), a person climbing ── */
function ladder(f) {
  if (f.setup !== 'ladder') return null;
  const tMax = f.tMax, th = f.theta, L = f.L, cs = Math.cos(th), sn = Math.sin(th), rail = f.top === 'rail', reach = rail ? f.AC : L;
  const along = (s, up = 0) => ({ x: s * cs - up * sn, y: s * sn + up * cs });
  const xw = reach * cs + 0.03, Hw = rail ? reach * sn : L * sn + 0.9;
  const bodies = [];
  if (f.wp > 0) bodies.push(mover('p', 'Person', tMax, (t) => along(f.xAt(t)), (t) => ({ x: f.vel(t) * cs, y: f.vel(t) * sn }), { size: { lift: 0.9, r: 0.3, top: 1.8 }, person: true, noPath: true }));
  else bodies.push(still('g', '', along(f.xG)));
  const box = { xLo: -1.2, xHi: xw + 0.9, yLo: 0, yHi: Math.max(L * sn, Hw) + (f.wp > 0 ? 0.9 : 0.4) };
  return like('ladder', tMax, bodies, {
    backdrop: 'field', mood: 'evening', box,
    cam: { fit: true, frame: 1.2, yaw: 26, pitch: 8, fov: 42, lookY: 0.45, lim: 70 },
    build(c) {
      const K = c.P, THREE = c.THREE;
      // the wall: brick, as the paper's figure has it (a rail: a low wall the ladder rests over, its top a coping)
      const brick = K.matt(0xb8775a, { map: c.tiled(c.TEX.stone(), 3.2 / 1.2, Math.max(1, Hw / 1.2)), roughness: 0.92 });
      const wall = K.mesh(new THREE.BoxGeometry(0.34, Hw, 3.2), brick); wall.position.set(xw + 0.17, Hw / 2, 0); c.add(wall);
      const cope = K.rounded(0.42, 0.06, 3.3, 0.012, K.M.concrete); cope.position.set(xw + 0.17, Hw + 0.03, 0); c.add(cope);
      // the ladder: two aluminium stiles, a rung every 30 cm, rubber feet; tilted about its foot to θ
      const G = new THREE.Group(); G.rotation.z = th; c.add(G);
      const alu = K.matt(0xc9ced3, { metalness: 0.75, roughness: 0.32 }), wd = 0.46;
      for (const z of [-wd / 2, wd / 2]) {
        const st = K.rounded(L, 0.075, 0.03, 0.008, alu); st.position.set(L / 2, 0.04, z); G.add(st);
        const ft = K.rounded(0.1, 0.05, 0.05, 0.01, K.M.black); ft.position.set(0.04, 0.0, z); G.add(ft);
      }
      for (let s = 0.25; s < L - 0.05; s += 0.3) { const r = K.mesh(new THREE.CylinderGeometry(0.016, 0.016, wd, 12), alu); r.rotation.x = Math.PI / 2; r.position.set(s, 0.04, 0); G.add(r); }
      if (f.wp > 0) {
        // the climber, facing the wall, feet on a rung, reaching up for the next ones; still, once at the top of the climb
        const fig = c.person(); fig.scale.setScalar(1.75); c.add(fig);
        c.live((t, done, now) => {
          const s = f.xAt(t), moving = f.vel(t) > 0.01, ph = (s / 0.3) * Math.PI, w = moving ? Math.sin(ph) : 0;
          const q = along(s, 0.1); fig.position.set(q.x - 0.16, q.y, 0);
          fig.userData.animate?.({ act: 'stand', now, pose: { lean: -0.32, chest: -0.1, head: 0.35, sN: 2.05 + 0.25 * w, sF: 2.05 - 0.25 * w, aN: 0.1, aF: 0.1, eN: 0.55, eF: 0.55, hN: 0.55 + 0.45 * Math.max(0, w), hF: 0.55 + 0.45 * Math.max(0, -w), kN: 0.7 + 0.6 * Math.max(0, w), kF: 0.7 + 0.6 * Math.max(0, -w), fN: -0.25, fF: -0.25, gN: 1.0, gF: 1.0 } });
        });
      }
    },
    marks: (t) => {
      const o = [{ ...along(0, -0.02), label: 'A' }, { ...along(reach, 0.12), label: 'B' }, { x: 0.75, y: 0.22, label: T`theta = ${num(f.thDeg, 1)}°`, small: true }];
      const fa = f.forcesAt(clamp(t ?? 0, 0, tMax));
      if (fa.limited || (f.slips && t >= f.t1)) o.push({ x: 0.3, y: 0.02, label: 'on the point of slipping', small: true });
      return o;
    },
    forces(t) {
      const o = f.forcesAt(clamp(t, 0, tMax)), big = Math.max(o.R, f.W, f.wp || 0, 1e-6), k0 = 1.2 / big, k = k0, sh = (f1) => Math.max(0.42, f1 * k0), out = [];   // (a small force is still an arrow you can see)
      out.push(force(0, 0, 0, 1, o.R * k, `R ${N(o.R)}`));
      if (o.F > 1e-6) out.push(force(0, 0.02, 1, 0, sh(o.F), `F ${N(o.F)}`));
      const B = along(reach);
      if (rail) { if (o.N > 1e-6) out.push(force(B.x, B.y, -sn, cs, o.N * k, `N ${N(o.N)}`)); }
      else { if (o.S > 1e-6) out.push(force(B.x, B.y, -1, 0, sh(o.S), `S ${N(o.S)}`)); if (o.Fw > 1e-6) out.push(force(B.x, B.y, 0, 1, o.Fw * k, `${N(o.Fw)}`)); }
      const G = along(f.xG); out.push(force(G.x, G.y, 0, -1, f.W * k, `${N(f.W)}`, 0.25));
      if (f.wp > 0) { const p = along(f.xAt(t)); out.push(force(p.x, p.y, 0, -1, f.wp * k, `${N(f.wp)}`, -0.25)); }
      return out;
    },
  });
}

const ADAPT = { pulley, beam, calculus, statics, collision, power, elastic, circular, com, varforce, vcircle, ladder };

/** The 3D scene of a kit's solved motion, or null where this kit has none (then its own stage draws). */
export function kitLike(K, f) {
  const fn = ADAPT[K?.id] || ADAPT[f?.kind];
  if (!fn || !f || !(f.tMax > 0)) return null;
  try {
    const out = fn(f);
    // the instants the film slows for: the floor met, the impact, the tip, the engine cut
    if (out) { out.moments = [f.t1, f.tc, f.tTip, f.tCut].filter((x) => fin(x) && x > 0 && x < f.tMax); out.still = ['com', 'statics'].includes(K?.id || f.kind); }
    return out;
  } catch (e) { console.error('kits3d', K?.id, e); return null; }
}
export const KITS3D = Object.keys(ADAPT);
