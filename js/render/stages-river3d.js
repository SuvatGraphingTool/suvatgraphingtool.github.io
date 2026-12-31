// stages-river3d.js — A BOAT ROWED ALONG A RIVER, and A CLOTH PULLED FROM UNDER WHAT STANDS ON IT. Stages as
// js/render/sketch3d.js makes them: every number was solved for; the current's streaks and the boat keep to its speeds.

import { quantityText } from './sketch2d.js';
import { T, num } from '../notation.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const n3 = (x) => num(Number(Number(x).toPrecision(4)), 6, { trim: true }), said = (s, x, u) => quantityText(s, x, u), INK = { text: '#1f1a14', halo: 'rgba(255,251,244,0.94)' };

/* ── along a river, against its current or with it: speed through the water, the current, and what is left along the bank ── */
export function alongRiver({ res, words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const u = v('u'), cc = v('c'), V = v('V'), s0 = v('s'), up = res.setup === 'against_stream'; if (![u, cc, V].every(fin) || !(Math.abs(V) > 1e-9)) return null;
  const tMax = 7, S = 9, B = 7.5, dir = Math.sign(V), k = S / (Math.abs(V) * tMax), x = (t) => dir * (-S / 2 + (S * clamp(t, 0, tMax)) / tMax), flow = (up ? -1 : 1) * cc * k, big = Math.max(u, cc, Math.abs(V)), len = (f) => 0.35 + (2.2 * Math.abs(f)) / big, is = things[0]?.is || 'boat', swims = /swim|duck|fish|salmon|dog/.test(is), motor = /ferry|barge|motor|launch|ship/.test(`${is} ${words}`) && !/\brow/.test(words), hw = S / 2 + 3.6;
  return like('along_river', tMax, [mover('A', '', tMax, (t) => ({ x: x(t), y: 0.1 }), () => ({ x: V, y: 0 }), { noPath: true, zAt: () => 0.4, size: { lift: 0.4, r: 1.2, top: 1.2 } })], {
    backdrop: 'field', mood: 'day', ruler: false, ink: INK, box: { xLo: -hw, xHi: hw, yLo: -0.6, yHi: 4.6 }, cam: { fit: true, frame: 1.0, yaw: 6, pitch: 22, fov: 38, lookY: 0.4, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), rnd = K.rng(29), R = (a, b) => a + rnd() * (b - a), wt = K.mesh(new THREE.PlaneGeometry(400, B), new THREE.MeshPhysicalMaterial({ color: 0x3a86a3, roughness: 0.16, clearcoat: 1 }), false); wt.rotation.x = -Math.PI / 2; wt.position.y = 0.02; wt.receiveShadow = true; c.add(wt);
      for (const q of [-1, 1]) { const sand = K.rounded(400, 0.34, 0.9, 0.12, K.matt(0xc9b184, { roughness: 1 })), gr = K.rounded(400, 0.4, 60, 0.1, K.matt(q < 0 ? 0x86ad63 : 0x8fb56a, { roughness: 1 })); sand.position.set(0, 0, q * (B / 2 + 0.35)); gr.position.set(0, 0.04, q * (B / 2 + 30.7)); c.add(sand, gr); }
      const reed = K.matt(0x6f8a3e, { roughness: 1 }), rm = new THREE.InstancedMesh(new THREE.ConeGeometry(0.035, 0.7, 5), reed, 170), M = new THREE.Matrix4(); for (let i = 0; i < 170; i++) rm.setMatrixAt(i, M.makeTranslation(R(-22, 22), 0.38, i % 4 ? -(B / 2 + R(-0.1, 0.4)) : B / 2 + R(-0.05, 0.35))); rm.castShadow = true; c.add(rm);
      const trees = K.country(0, 26, { back: B / 2 + 5, trees: 30, seed: 12 }); trees.position.y = 0.2; c.add(trees);
      // two posts on the far bank, as far apart as it goes: red and white, a board on each
      for (const q of [-1, 1]) for (let i = 0; i < 4; i++) { const p = K.mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.36, 16), K.paint(i % 2 ? 0xf4f1ea : 0xd23b30)); p.position.set((q * S) / 2, 0.38 + i * 0.36, -B / 2 - 0.6); c.add(p); }
      const st = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false }), streaks = Array.from({ length: 60 }, () => { const q = new THREE.Mesh(new THREE.PlaneGeometry(R(0.6, 1.7), 0.05).rotateX(-Math.PI / 2), st); q.position.set(0, 0.035, R(-B / 2 + 0.3, B / 2 - 0.3)); q.userData.x = R(-18, 18); c.add(q); return q; });
      const g = new THREE.Group(), oars = []; let f = null; g.rotation.y = dir < 0 ? Math.PI : 0; c.add(g);
      if (/duck|fish|salmon|dog/.test(is)) { f = figureOf(c, O, is, {}); const q = 1.2 / Math.max(f.L, 1e-3); f.o.scale.multiplyScalar(q); f.o.position.y = /dog/.test(is) ? -0.35 : 0; g.add(f.o); }
      else if (swims) { f = figureOf(c, O, 'person', {}); f.o.rotation.z = -Math.PI / 2 + 0.06; f.o.position.set(-0.85, 0.05, 0); g.add(f.o); }
      else if (motor) { const b = figureOf(c, O, 'boat', {}), q = 3.4 / Math.max(b.L, 1e-3); b.o.scale.multiplyScalar(q); g.add(b.o); }
      else {
        // a rowing boat: a clinker hull, open, its thwarts, whoever rows with their back to the way it goes, an oar in each hand
        const hull = O.build({ parts: [{ s: 'ball', d: [3.3, 1.0, 1.25], at: [0, 0.2, 0], m: 'gloss', c: '#c8502c' }, { s: 'ball', d: [3.0, 0.85, 1.05], at: [0, 0.36, 0], m: 'wood', c: '#a9713f' }] }), rim = K.mesh(new THREE.TorusGeometry(1, 0.035, 10, 64).rotateX(Math.PI / 2), K.M.darkWood); rim.scale.set(1.56, 1, 0.56); rim.position.y = 0.42; const cut = K.mesh(new THREE.SphereGeometry(1, 32, 12), K.matt(0x6f4826), false); cut.scale.set(1.5, 0.02, 0.52); cut.position.y = 0.405; hull.scale.y = 0.62; hull.position.y = 0.05; g.add(hull, cut, rim);
        for (const X of [-0.7, 0.1, 0.85]) { const s = K.rounded(0.24, 0.05, 1.0, 0.015, K.M.oak); s.position.set(X, 0.45, 0); g.add(s); }
        f = figureOf(c, O, /\b(girl|boy|woman|man|child)\b/.exec(words)?.[1] || 'person', {}); f.o.rotation.y = Math.PI; f.o.position.set(0.25, 0.47 - f.h * 0.255, 0); g.add(f.o);
        for (const q of [-1, 1]) { const o = new THREE.Group(), sh = K.mesh(new THREE.CylinderGeometry(0.022, 0.022, 2.1, 10).rotateX(Math.PI / 2), K.M.oak), bl = K.rounded(0.16, 0.03, 0.5, 0.01, K.paint(0xf4f1ea)); sh.position.z = q * 0.55; bl.position.z = q * 1.75; o.add(sh, bl); o.position.set(-0.35, 0.5, q * 0.56); o.userData.q = q; g.add(o); oars.push(o); }
      }
      c.live((t, done, now) => { const w = (t / tMax) * 11 * Math.PI, X = x(t); g.position.set(X, 0.03 * Math.sin((now || 0) / 500), 0.4); for (const e of streaks) { const a = e.userData.x + flow * t; e.position.x = ((((a + 18) % 36) + 36) % 36) - 18; } for (const o of oars) { o.rotation.y = -o.userData.q * 0.45 * Math.cos(w); o.rotation.x = o.userData.q * (0.14 + 0.1 * Math.sin(w)); }
        if (oars.length) f.live({ act: 'stand', now, pose: { hN: 1.5, hF: 1.5, kN: 0.55, kF: 0.55, lean: 0.1 - 0.25 * Math.cos(w), sN: 1.25, sF: 1.25, eN: 0.35 + 0.3 * Math.cos(w), eF: 0.35 + 0.3 * Math.cos(w), aN: 0.15, aF: 0.15 } }); else if (f?.person) { const a = w * 1.3; f.live({ act: 'stand', now, pose: { sN: Math.PI - a, sF: -a, eN: 0.25, eF: 0.25, aN: 0.12, aF: 0.12, head: 0.5, hN: 0.2 * Math.sin(a * 2), hF: -0.2 * Math.sin(a * 2), kN: 0.12, kF: 0.12, lean: 0 } }); } else { f?.step?.(X); f?.live?.({ now }); } });
    },
    forces: (t) => { const X = x(t), at = (y, f, label) => arrowAt(X - (Math.sign(f) * len(f)) / 2, y, Math.sign(f), 0, len(f), label, { z: 0.4, hue: 'vel' }); return [at(1.95, u, said('u', u, 'm s^-1')), at(2.45, up ? -cc : cc, said('c', cc, 'm s^-1')), at(2.95, V, said('V', Math.abs(V), 'm s^-1'))]; },
    marks: (t) => [...(s0 > 0 ? [{ x: 0, y: 1.0, z: -B / 2 - 0.6, label: T`${n3(s0)} [m]` }] : []), ...(fin(v('t')) && t >= tMax - 1e-6 ? [{ x: x(tMax) - dir * 1.2, y: 3.5, z: 0.4, label: said('t', v('t'), 's'), bare: true }] : [])],
  });
}

/* ── a cloth whipped from under what stands on it: friction all that drags it along, the while the cloth slides beneath ── */
export function clothPulled({ res, words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const m = v('m'), a = v('a') ?? v('mu') * (v('g') || 9.8), light = !(m > 0) || !!(res.values || []).find((q) => q.sym === 'm')?.assumed, Fr = light ? null : v('F'), W = m * (v('g') || 9.8); if (!(a > 0)) return null;
  const top = 0.75, tMax = 4, noun = things[0]?.is && !/^(?:block|particle|object)$/.test(things[0].is) ? things[0].is : 'plate', slow = 0.1 / Math.max(0.5 * a, 1e-6), s = (t) => 0.1 * Math.min(1, clamp(t, 0, tMax) / 3) ** 2, cloth = (t) => 1.75 * Math.min(1, clamp(t, 0, tMax) / 3) ** 2 * 1.1, x0 = -0.3, on = (t) => t < 3;
  return like('cloth_pulled', tMax, [mover('A', '', tMax, (t) => ({ x: x0 + s(t), y: top }), (t) => ({ x: a * t * slow, y: 0 }), { noPath: true, size: { lift: 0.03, r: 0.13, top: 0.1 } })], {
    backdrop: 'room', mood: 'evening', ruler: false, ink: INK, room: { home: 'living', x0: -2.2, x1: 2.6 }, box: { xLo: -1.0, xHi: 2.3, yLo: 0.1, yHi: 1.95 }, cam: { fit: true, frame: 1.08, yaw: 16, pitch: 14, fov: 38, lookY: 0.5, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), tb = figureOf(c, O, 'table', {}); c.add(tb.o);
      const cl = new THREE.Group(), white = K.matt(0xb8433a, { roughness: 1, side: THREE.DoubleSide }), stripe = K.matt(0xf6efe2, { roughness: 1, side: THREE.DoubleSide }), sheet = K.rounded(1.5, 0.006, 0.86, 0.002, white); sheet.position.set(0, top + 0.004, 0); cl.add(sheet); for (const x of [-0.6, -0.3, 0, 0.3, 0.6]) { const q = K.mesh(new THREE.PlaneGeometry(0.05, 0.86).rotateX(-Math.PI / 2), stripe, false); q.position.set(x, top + 0.0085, 0); cl.add(q); } c.add(cl);
      const f = figureOf(c, O, noun, { kg: m }), g = new THREE.Group(), k = Math.min(1.6, 0.34 / Math.max(f.L, f.h, 1e-3)); f.o.scale.multiplyScalar(Math.max(k, 1)); g.add(f.o); c.add(g);
      const p = figureOf(c, O, /\b(girl|boy|woman|man|child)\b/.exec(words)?.[1] || 'person'); p.o.position.set(1.62, 0, 0); p.o.rotation.y = Math.PI; c.add(p.o); let hat = null; if (/magic/.test(words)) { hat = O.build({ parts: [{ s: 'cyl', r: 0.17, h: 0.012, at: [0, 0, 0], m: 'black' }, { s: 'cyl', r: 0.11, h: 0.2, at: [0, 0.1, 0], m: 'black' }] }); hat.position.set(1.62, p.h * 0.985, 0); c.add(hat); }
      c.live((t, d, now) => { const q = cloth(t); cl.position.set(q, 0, 0); cl.rotation.z = 0; const over = Math.max(0, q - 0.05); sheet.scale.x = 1; if (q > 1.5) cl.rotation.z = -Math.min(0.5, (q - 1.5) * 1.6); g.position.set(x0 + s(t), top + (on(t) ? 0.008 : 0.001), 0); p.o.position.x = 1.62 + 0.55 * Math.min(1, over / 1.6); if (hat) { hat.position.set(p.o.position.x - 0.115, p.h * 0.975, 0); hat.rotation.z = 0.12; } p.live({ act: 'stand', now, pose: { sN: 1.0 - 0.3 * Math.min(1, over), sF: 1.0 - 0.3 * Math.min(1, over), eN: 0.35, eF: 0.35, aN: 0.2, aF: 0.2, lean: 0.12, hN: 0.18, hF: -0.18, kN: 0.1, kF: 0.1 } }); });
    },
    forces: (t) => { const x = x0 + s(t), z = 0.2; if (!on(t)) return []; return [...(m > 0 && !light ? [arrowAt(x, top + 0.05, 0, -1, 0.42, T`${n3(W)} [N]`, { z }), arrowAt(x, top + 0.12, 0, 1, 0.42, said('R', W, 'N'), { z })] : []), arrowAt(x + 0.16, top + 0.03, 1, 0, 0.3, fin(Fr) ? said('F', Fr, 'N') : 'Friction', { z }), arrowAt(x - 0.15, top + 0.66, 1, 0, 0.32, said('a', a, 'm s^-2'), { z, hue: 'acc' })]; },
    marks: () => [{ x: 0.55, y: top + 0.3, z: 0.3, label: T`mu = ${n3(v('mu'))}`, small: true, bare: true }],
  });
}
