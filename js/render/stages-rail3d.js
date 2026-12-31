// stages-rail3d.js — a train right through a tunnel, over a bridge or past a platform, as a model railway cut open to look
// into: the train and the place as long as each other says (one scale along the line, chosen for the screen; the height is
// the model's own), so that it can be seen that the front has the place AND the train's own length to go.
// Every number shown is the sketch's (js/scene/setups-short.js).

import { quantityText } from './sketch2d.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), bare = (x, u) => quantityText('', x, u).replace(/^[^\d−-]*/, '');

/** an engine and its coaches, front at x = 0 and L long behind it, h high */
export function modelTrain(K, THREE, L, h) {
  const g = new THREE.Group(), n = clamp(Math.round(L / (h * 2.6)), 1, 9), gap = n > 1 ? h * 0.12 : 0, one = (L - gap * (n - 1)) / n, w = h * 0.72, red = K.paint(0xb8322c), cream = K.paint(0xf3ead6), dark = K.matt(0x23272d), glass = new THREE.MeshStandardMaterial({ color: 0x2b3f52, roughness: 0.15, metalness: 0.4 }), steel = K.M.steel, wheels = [];
  for (let i = 0; i < n; i++) {
    const x1 = -i * (one + gap), xm = x1 - one / 2, add = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
    add(K.rounded(one, h * 0.34, w, h * 0.05, red), xm, h * 0.4, 0); add(K.rounded(one - h * 0.02, h * 0.36, w * 0.97, h * 0.05, cream), xm, h * 0.7, 0); add(K.rounded(one * 0.98, h * 0.12, w * 0.86, h * 0.055, dark), xm, h * 0.92, 0); add(K.rounded(one * 0.9, h * 0.1, w * 0.6, h * 0.02, dark), xm, h * 0.2, 0);
    if (i === 0) { add(K.rounded(h * 0.1, h * 0.26, w * 0.8, h * 0.03, glass), x1 - h * 0.02, h * 0.71, 0); add(K.rounded(h * 0.1, h * 0.1, w * 0.9, h * 0.03, K.paint(0xf0b42a)), x1 - h * 0.01, h * 0.34, 0); }
    const k = Math.max(1, Math.floor((one - h * 0.3) / (h * 0.36))), dx = (one - h * 0.3) / k; for (const z of [-1, 1]) for (let j = 0; j < k; j++) add(K.rounded(dx * 0.66, h * 0.2, h * 0.02, h * 0.01, glass), x1 - h * 0.15 - dx * (j + 0.5), h * 0.72, z * w * 0.487);
    for (const s of [0.2, 0.8]) for (const e of [-1, 1]) for (const z of [-1, 1]) { const q = K.mesh(new THREE.CylinderGeometry(h * 0.115, h * 0.115, h * 0.07, 22).rotateX(Math.PI / 2), steel); add(q, x1 - one * s + e * h * 0.16, h * 0.115, z * w * 0.4); wheels.push(q); }
    if (i) add(K.rounded(gap * 1.4, h * 0.08, w * 0.2, h * 0.01, dark), x1 + gap / 2, h * 0.24, 0);
  }
  return { g, roll: (s) => { for (const q of wheels) q.rotation.z = -s / (h * 0.115); } };
}

export function rightThrough({ words, v, like, mover, arrowAt, figureOf, makeObjects }) {
  const L = v('L'), D = v('D'), sp = v('v'), all = v('s'); if (![L, D, sp, all].every((x) => fin(x) && x > 0)) return null;
  const is = /\btunnel\b/.test(words) ? 'tunnel' : /\b(?:bridge|viaduct)\b/.test(words) ? 'bridge' : 'platform';
  const wide = 21, k = wide / (2 * L + D), l = L * k, d = D * k, run = l + d, h = clamp(l * 0.42, 0.62, 1.35), tMax = 7, X0 = -run / 2 + l / 2, front = (t) => X0 + (run * clamp(t, 0, tMax)) / tMax, xe = X0 + d, top = is === 'tunnel' ? h * 1.32 : 0, low = is === 'bridge' ? -3 : 0, Y = -low;   // (over a valley the line is up in the air, and the ground is the valley's)
  return like('right-through', tMax, [mover('A', '', tMax, (t) => ({ x: front(t), y: Y + 0.12 }), () => ({ x: sp, y: 0 }), { size: { lift: h / 2, r: h / 2, top: h } })], {
    backdrop: 'field', mood: 'day', ruler: false, box: { xLo: X0 - l - 0.5, xHi: X0 + run + 1, yLo: 0, yHi: Y + (is === 'tunnel' ? 3.6 : h * 2.4) }, cam: { fit: true, frame: 1.03, yaw: 14, pitch: is === 'bridge' ? 7 : 11, fov: 36, lookY: 0.4, lim: 60 },
    build(c0) {
      const up = new c0.THREE.Group(); up.position.y = Y; c0.add(up); const c = Object.assign(Object.create(c0), { add: (...q) => up.add(...q), live: (f) => c0.live(f) });
      const { P: K, THREE } = c, O = makeObjects(THREE, c.TEX), rnd = K.rng(29), R = (a, b) => a + rnd() * (b - a), grass = K.matt(0x8fb56a, { roughness: 1 }), soil = K.matt(0x9a7250, { roughness: 1 }), brick = K.matt(0xa9634c, { roughness: 1 }), stone = K.matt(0xc4bdae, { roughness: 1 });
      const put = (m, x, y, z) => { m.position.set(x, y, z); c.add(m); return m; }, slab = (x0, x1, y0, y1, z0, z1, m, r = 0.02) => put(K.rounded(x1 - x0, y1 - y0, z1 - z0, r, m), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      const far = 60, w = h * 0.72;
      // the line: ballast, sleepers, two rails
      const ballast = K.matt(0xb5aa98, { roughness: 1 }), n = 260, sl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.05, w * 1.35), K.M.darkWood, n), M = new THREE.Matrix4(), X9 = Math.max(run / 2 + l + 6, 24); slab(-X9, X9, -0.02, 0.05, -w, w, ballast, 0.01); for (let i = 0; i < n; i++) sl.setMatrixAt(i, M.makeTranslation(-X9 + ((i + 0.5) / n) * 2 * X9, 0.07, 0)); sl.castShadow = true; c.add(sl); for (const z of [-1, 1]) slab(-X9, X9, 0.09, 0.13, z * w * 0.4 - 0.015, z * w * 0.4 + 0.015, K.M.steel, 0.005);
      if (is === 'tunnel') {
        // a hill cut down its length: the bore open to us, earth where it is cut, grass over the top, brick at each mouth
        const m = Math.min(2.6, 1.2 + d * 0.12), hi = top + 0.5 + Math.min(1.5, d * 0.16), rise = (x) => { const e = Math.max(0, Math.min(x - (X0 - m), xe + m - x)); return hi * (1 - Math.exp((-e * 1.65) / m)) * (1 + 0.05 * Math.sin(x * 1.9) + 0.03 * Math.sin(x * 4.3)); }, hill = (hole) => { const s = new THREE.Shape(), N = 48, a = hole ? X0 - 0.1 : X0 - m, b = hole ? xe + 0.1 : xe + m; s.moveTo(a, 0); if (hole) { s.lineTo(X0, 0); s.lineTo(X0, top); s.lineTo(xe, top); s.lineTo(xe, 0); } s.lineTo(b, 0); for (let i = 0; i <= N; i++) { const x = b - ((b - a) * i) / N; s.lineTo(x, Math.max(rise(x), 0.001)); } s.closePath(); return s; };
        const cut = (s, z0, z1) => { const q = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false }), soil); q.position.z = z0; q.castShadow = q.receiveShadow = true; c.add(q); };
        const turf = (a, b, z0, z1) => { const s = new THREE.Shape(), N = 48, X = (i) => a + ((b - a) * i) / N; for (let i = 0; i <= N; i++) (i ? s.lineTo(X(i), rise(X(i)) + 0.02) : s.moveTo(X(i), rise(X(i)) + 0.02)); for (let i = N; i >= 0; i--) s.lineTo(X(i), rise(X(i)) + 0.14); s.closePath(); const q = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false }), K.matt(0x7fae55, { roughness: 1, side: THREE.DoubleSide })); q.position.z = z0; q.castShadow = q.receiveShadow = true; c.add(q); }; turf(X0 - m, xe + m, -w * 1.05 - 5.05, -w * 1.05 + 0.05); turf(X0 - 0.14, xe + 0.14, -w * 1.05, w * 1.0); cut(hill(true), -w * 1.05, w * 0.95); cut(hill(false), -w * 1.05 - 5, -w * 1.05);
        slab(X0, xe, 0, top, -w * 1.05, -w * 1.05 + 0.04, K.matt(0x6e625a, { roughness: 1 })); slab(X0, xe, top - 0.07, top, -w, w * 0.98, brick); for (const x of [X0, xe]) { slab(x - 0.09, x + 0.09, 0, top + 0.02, w * 0.84, w * 1.04, brick); slab(x - 0.12, x + 0.12, top - 0.02, top + 0.24, -w * 1.15, w * 1.08, brick); slab(x - 0.16, x + 0.16, top + 0.24, top + 0.32, -w * 1.2, w * 1.12, stone); }
        for (let i = 0; i < 9; i++) { const x = X0 + (d * (i + 0.5)) / 9; put(K.mesh(new THREE.SphereGeometry(0.045, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe6a0 }), false), x, top - 0.16, -w * 0.98); }
      } else if (is === 'bridge') {
        for (const [a, b] of [[-far, X0], [xe, far]]) { const m0 = 2.2, s = new THREE.Shape(), lft = b === X0, e = lft ? b : a, f = lft ? a : b, q = lft ? 1 : -1; s.moveTo(f, low); s.lineTo(f, -0.02); s.lineTo(e, -0.02); s.bezierCurveTo(e + q * 0.5, -0.4, e + q * 0.8, low + 0.3, e + q * m0, low); s.closePath(); const g = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: w * 2.6, bevelEnabled: false }), grass); g.position.z = -w * 1.3; g.castShadow = g.receiveShadow = true; c.add(g); } const wt = K.mesh(new THREE.PlaneGeometry(Math.min(d * 0.7, 9), 60), new THREE.MeshPhysicalMaterial({ color: 0x3a86a3, roughness: 0.16, clearcoat: 1 }), false); wt.rotation.x = -Math.PI / 2; wt.receiveShadow = true; put(wt, (X0 + xe) / 2, low + 0.02, -18);
        // a viaduct: a wall of arches with a parapet either side
        const na = clamp(Math.round(d / 1.7), 1, 9), sp1 = d / na, s = new THREE.Shape(); s.moveTo(X0, low); s.lineTo(X0, -0.02); s.lineTo(xe, -0.02); s.lineTo(xe, low); for (let i = na - 1; i >= 0; i--) { const a = X0 + i * sp1, p = sp1 * 0.12, r = sp1 / 2 - p, yc = Math.max(low + 0.2, -0.32 - r * 0.9); s.lineTo(a + sp1 - p, low); s.lineTo(a + sp1 - p, yc); for (let j = 1; j < 16; j++) { const q = (j / 16) * Math.PI; s.lineTo(a + sp1 / 2 + r * Math.cos(q), yc + r * 0.9 * Math.sin(q)); } s.lineTo(a + p, yc); s.lineTo(a + p, low); } s.closePath();
        const q = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: w * 2, bevelEnabled: false }), brick); q.position.z = -w; q.castShadow = q.receiveShadow = true; c.add(q); for (const z of [-w * 1.04, w * 0.96]) slab(X0, xe, -0.06, 0.13, z, z + w * 0.08, stone);
      } else {
        // a platform behind the line, a canopy on posts, a bench or two, people waiting
        slab(X0, xe, 0, h * 0.3, -w * 0.62 - 1.7, -w * 0.62, stone); slab(X0, xe, h * 0.3, h * 0.31, -w * 0.62 - 0.14, -w * 0.62 - 0.06, K.paint(0xf4d03f), 0.002);
        const cx = (X0 + xe) / 2, cw = Math.min(d * 0.55, 6); slab(cx - cw / 2, cx + cw / 2, h * 2.1, h * 2.2, -w * 0.62 - 1.7, -w * 0.62 - 0.25, K.paint(0x2f6b4f)); for (const u of [-0.45, -0.15, 0.15, 0.45]) slab(cx + u * cw - 0.03, cx + u * cw + 0.03, h * 0.3, h * 2.1, -w * 0.62 - 1.2, -w * 0.62 - 1.14, K.paint(0x2f6b4f), 0.01);
        for (let i = 0; i < 5; i++) { const f = figureOf(c, O, ['woman', 'man', 'girl', 'man', 'woman'][i], { scale: h * 0.4, second: i % 2 > 0 }); f.o.position.set(cx + (i - 2) * cw * 0.2 + R(-0.1, 0.1), h * 0.3, -w * 0.62 - 0.75 + R(-0.2, 0.2)); f.o.rotation.y = -Math.PI / 2; c.add(f.o); }
      }
      const leaf = [0x4d8a3c, 0x5f9a45, 0x3f7a3a].map((q) => K.matt(q, { roughness: 0.95, flatShading: true })); for (let i = 0; i < 34; i++) { const H = R(1, 2), t = new THREE.Group(), x = -X9 + (i / 33) * 2 * X9 + R(-0.4, 0.4), mid = x > X0 - 3 && x < xe + 3; const tk = K.mesh(new THREE.CylinderGeometry(0.05, 0.08, H * 0.5, 9), K.M.darkWood); tk.position.y = H * 0.25; t.add(tk); for (let j = 0; j < 4; j++) { const b = K.mesh(new THREE.IcosahedronGeometry(H * R(0.24, 0.36), 1), leaf[(i + j) % 3]); b.position.set(R(-0.25, 0.25), H * R(0.55, 0.85), R(-0.25, 0.25)); t.add(b); } t.position.set(x, low, mid ? -R(8, 12) : -R(3, 10)); c.add(t); }
      // how long the place is, laid along the line in front of it
      const ink = new THREE.MeshBasicMaterial({ color: 0x2a2f36 }), bar = (x0, x1, y, z) => { const b = K.mesh(new THREE.BoxGeometry(x1 - x0, 0.025, 0.025), ink, false); put(b, (x0 + x1) / 2, y, z); for (const x of [x0, x1]) put(K.mesh(new THREE.BoxGeometry(0.025, 0.26, 0.025), ink, false), x, y, z); }; bar(X0, xe, 0.06, w * 1.7);
      const tr = modelTrain(K, THREE, l, h); tr.g.position.y = 0.13; c.add(tr.g); c.live((t) => { tr.g.position.x = front(t); tr.roll(front(t) - X0); });
    },
    forces: (t) => [arrowAt(front(t) + 0.1, Y + 0.13 + h * 0.6, 1, 0, 1.5, bare(sp, 'm s^-1'), { z: h * 0.72, hue: 'vel' })],
    marks: (t) => [{ x: front(t) - l / 2, y: Y + (is === 'tunnel' ? 0.13 + h * 1.02 : 0.2 + h * 1.15), z: h * 0.36, label: `train ${bare(L, 'm')}`, small: true }, { x: (X0 + xe) / 2, y: Y - (is === 'bridge' ? 0.5 : 0) + 0.02, z: h * 1.22 + 0.35, label: `${/viaduct|station/.exec(words)?.[0] || is} ${bare(D, 'm')}`, small: true }, ...(t >= tMax - 1e-6 ? [{ x: X0 + run - l / 2, y: Y + 0.5 + h * 1.5, z: 0, label: `${bare(all, 'm')} in all` }] : [])],
  });
}
