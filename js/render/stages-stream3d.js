// stages-stream3d.js — up a river and down it: the same boat twice, side by side, one against the current and one with it,
// seen from the bank and a little above. The streaks on the water go at the current's own pace, so that the boat going down
// gains on them and the one going up drives through them. Every speed shown is the sketch's (js/scene/setups-short.js).

import { quantityText } from './sketch2d.js';
import { riverBoat } from './models3d/roadsters.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), said = (s, x, u) => quantityText(s, x, u);

export function upAndDown({ words, things, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const u = v('u'), cur = v('c'), A = v('A') ?? u - cur, B = v('B') ?? u + cur; if (![u, cur, A, B].every(fin) || !(A > 0) || !(cur > 0)) return null;
  // (over a distance both go the whole of it, so the one going down is there first; with no distance, the same few seconds of each)
  const d = v('d'), t1 = v('t1') ?? (fin(d) ? d / A : null), t2 = v('t2') ?? (fin(d) ? d / B : null), run = 11, tMax = 7, slow = fin(d) ? run / tMax : run / tMax * (A / B), fast = slow * (B / A), W = 7.6, zUp = -1.75, zDn = 1.75, is = things[0]?.is || 'boat', swims = /swim|duck/.test(is), X0 = run / 2, up = (t) => X0 - slow * clamp(t, 0, tMax), dn = (t) => -X0 + Math.min(run, fast * clamp(t, 0, tMax)), len = (q) => 0.7 + (2.5 * q) / B, flow = (slow * cur) / A;
  return like('up-and-down', tMax, [mover('A', '', tMax, (t) => ({ x: dn(t), y: 0.2 }), () => ({ x: B, y: 0 }), { zAt: () => zDn, size: { lift: 0.4, r: 0.8, top: 0.8 } }), mover('B', '', tMax, (t) => ({ x: up(t), y: 0.2 }), () => ({ x: -A, y: 0 }), { zAt: () => zUp, size: { lift: 0.4, r: 0.8, top: 0.8 } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: -X0 - 1.6, xHi: X0 + 1.6, yLo: -0.6, yHi: 4.6 }, cam: { fit: true, frame: 1.12, yaw: 0, pitch: 39, fov: 38, lookY: 0.3, lim: 60 },
    build(c) {
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), rnd = K.rng(47), R = (a, b) => a + rnd() * (b - a), wt = K.mesh(new THREE.PlaneGeometry(400, W), new THREE.MeshPhysicalMaterial({ color: 0x3a86a3, roughness: 0.16, clearcoat: 1 }), false); wt.rotation.x = -Math.PI / 2; wt.position.y = 0.02; wt.receiveShadow = true; c.add(wt);
      for (const q of [-1, 1]) { const sand = K.rounded(400, 0.34, 0.9, 0.12, K.matt(0xc9b184, { roughness: 1 })), gr = K.rounded(400, 0.4, 60, 0.1, K.matt(q < 0 ? 0x86ad63 : 0x8fb56a, { roughness: 1 })); sand.position.set(0, 0, q * (W / 2 + 0.35)); gr.position.set(0, 0.04, q * (W / 2 + 30.7)); c.add(sand, gr); }
      // trees on the far bank, reeds at both edges, a landing stage to set off from at each end
      const leaf = [0x4d8a3c, 0x5f9a45, 0x3f7a3a].map((h) => K.matt(h, { roughness: 0.95, flatShading: true })); for (let i = 0; i < 26; i++) { const h = R(1.7, 3.2), t = new THREE.Group(), tk = K.mesh(new THREE.CylinderGeometry(0.08, 0.13, h * 0.5, 10), K.M.darkWood); tk.position.y = h * 0.25; t.add(tk); for (let j = 0; j < 4; j++) { const b = K.mesh(new THREE.IcosahedronGeometry(h * R(0.24, 0.36), 1), leaf[(i + j) % 3]); b.position.set(R(-0.4, 0.4), h * R(0.55, 0.85), R(-0.4, 0.4)); t.add(b); } t.position.set(-X0 * 2.4 + (i / 25) * X0 * 4.8 + R(-0.5, 0.5), 0.2, -W / 2 - R(2, 10)); c.add(t); }
      const rm = new THREE.InstancedMesh(new THREE.ConeGeometry(0.035, 0.6, 5), K.matt(0x6f8a3e, { roughness: 1 }), 180), M = new THREE.Matrix4(); for (let i = 0; i < 180; i++) rm.setMatrixAt(i, M.makeTranslation(R(-X0 * 2.2, X0 * 2.2), 0.35, (i % 2 ? 1 : -1) * (W / 2 + R(-0.1, 0.35)))); rm.castShadow = true; c.add(rm);
      if (fin(d)) for (const s of [-1, 1]) for (const q of [-1, 1]) { const p = K.mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.5, 14), K.paint(0xf4f1ea)), k = K.mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.4, 14), K.paint(0xd23b30)); p.position.set(s * X0, 0.75, q * (W / 2 + 0.2)); k.position.set(s * X0, 1.2, q * (W / 2 + 0.2)); c.add(p, k); }
      const st = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42, depthWrite: false }), hw = X0 * 2.2, streaks = Array.from({ length: 52 }, () => { const q = new THREE.Mesh(new THREE.PlaneGeometry(R(0.6, 1.6), 0.045).rotateX(-Math.PI / 2), st); q.position.set(0, 0.035, R(-W / 2 + 0.3, W / 2 - 0.3)); q.userData.x = R(-hw, hw); c.add(q); return q; });
      const craft = (second) => {
        const g = new THREE.Group(); let f = null; if (/duck/.test(is)) { f = figureOf(c, O, 'duck', { scale: 2 }); f.o.position.y = -0.1; g.add(f.o); return { g, f }; }
        if (swims) { f = figureOf(c, O, 'person', { scale: 1.1 }); f.o.rotation.z = -Math.PI / 2 + 0.06; f.o.position.set(-0.95, 0.02, 0); g.add(f.o); return { g, f, legs: true }; }
        if (/canoe|kayak|row|raft|dinghy/.test(`${is} ${words}`)) { g.add(O.build({ parts: [{ s: 'ball', d: [3, 0.7, 0.95], at: [0, 0.18, 0], m: 'gloss', c: second ? '#2f6fa8' : '#c8502c' }, { s: 'ball', d: [2.5, 0.5, 0.72], at: [0, 0.36, 0], m: 'darkwood' }] })); const p = figureOf(c, O, 'person', { scale: 0.9 }); p.o.position.set(-0.1, -0.35, 0); g.add(p.o); return { g }; }
        const b = riverBoat(THREE, {}), h = new THREE.Group(); h.add(b.o || b); h.scale.setScalar(0.34); g.add(h); return { g };
      };
      const a = craft(false), b = craft(true); a.g.position.z = zDn; b.g.position.z = zUp; b.g.rotation.y = Math.PI; c.add(a.g, b.g);
      c.live((t, done, now) => {
        const w = 0.03 * Math.sin((now || 0) / 500); a.g.position.set(dn(t), swims ? 0.02 : w, zDn); b.g.position.set(up(t), swims ? 0.02 : -w, zUp);
        for (const e of streaks) { const X = e.userData.x + flow * clamp(t, 0, tMax); e.position.x = ((((X + hw) % (2 * hw)) + 2 * hw) % (2 * hw)) - hw; }
        for (const q of [a, b]) if (q.legs) { const k = clamp(t, 0, tMax) * 5.6; q.f.live({ act: 'stand', now, pose: { sN: Math.PI - k, sF: -k, eN: 0.25, eF: 0.25, aN: 0.12, aF: 0.12, head: 0.5, hN: 0.2 * Math.sin(k * 2), hF: -0.2 * Math.sin(k * 2), kN: 0.12, kF: 0.12, fN: 0.9, fF: 0.9, lean: 0 } }); } else q.f?.step?.(clamp(t, 0, tMax));
      });
    },
    forces: (t) => [arrowAt(dn(t) + (swims ? 1 : 1.6), 0.55, 1, 0, len(B), said('', B, 'm s^-1').replace(/^[^\d]*/, ''), { z: zDn, hue: 'vel' }), arrowAt(up(t) - (swims ? 1 : 1.6), 0.55, -1, 0, len(A), said('', A, 'm s^-1').replace(/^[^\d]*/, ''), { z: zUp, hue: 'vel' }), arrowAt(-len(cur) / 2, 0.12, 1, 0, len(cur), `current ${said('', cur, 'm s^-1').replace(/^[^\d]*/, '')}`, { z: 0, hue: 'vel' })],
    marks: (t) => [{ x: dn(t) - 0.6, y: 1.15, z: zDn - 0.3, label: 'downstream', small: true }, { x: up(t) + 0.6, y: 1.15, z: zUp - 0.3, label: 'upstream', small: true }, ...(fin(d) && t >= tMax - 1e-6 && fin(t1) && fin(t2) ? [{ x: -X0, y: 0.9, z: zUp - 1.4, label: said('', t1, 's').replace(/^[^\d]*/, ''), small: true }, { x: X0, y: 0.9, z: zDn + 1.4, label: said('', t2, 's').replace(/^[^\d]*/, ''), small: true }] : [])],
  });
}
