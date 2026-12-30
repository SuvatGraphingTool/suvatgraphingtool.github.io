// dress.js — what somebody wears: js/scene/people.js says it in a few words, this puts it on the figure
// (js/render/models3d/figure.js). All of it hangs from the figure's own joints, in body heights, so it moves as they do.

/** @param fig  a figure (its userData.parts)   @param W  what they wear, from dressOf() */
export function dress(THREE, fig, W) {
  const P = fig?.userData?.parts; if (!P || !W) return fig;
  const { look, neck, chest, waist, pelvis, shoulder, elbow, hip, knee, ankle } = P;
  const std = (color, roughness = 0.8, metalness = 0, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more });
  const put = (j, geo, m, x = 0, y = 0, z = 0, r = [0, 0, 0], s = [1, 1, 1]) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.set(...r); q.scale.set(...s); q.castShadow = q.receiveShadow = true; j.add(q); return q; };
  const lathe = (pts, n = 28) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n), ball = (r) => new THREE.SphereGeometry(r, 20, 14), cyl = (a, b, h, n = 24) => new THREE.CylinderGeometry(a, b, h, n), hx = 0.03, hy = 0.1;
  const paint = (k, c) => { if (c != null && look[k]) { look[k].color.set(c); if (W.metal) { look[k].metalness = 0.75; look[k].roughness = 0.32; } } };
  if (W.skin != null) for (const k of ['skin', 'arm', 'shin', 'glove']) paint(k, W.skin);
  for (const k of ['top', 'arm', 'leg', 'shin', 'shoe', 'hair']) paint(k, W[k]);
  if (W.wide) for (const j of [chest]) j.scale.z *= W.wide;
  if (W.belly) put(waist, ball(0.088), look.top, 0.022 * W.belly, 0.05, 0, [0, 0, 0], [W.belly * 0.92, 1.12, 1.18 * Math.sqrt(W.belly)]);
  // on the head
  const hat = { bobble: () => { put(neck, lathe([[0.073, 0], [0.07, 0.035], [0.045, 0.09], [0.015, 0.135], [0, 0.14]]), std(W.hatC, 0.95), hx - 0.004, hy + 0.022, 0, [0, 0, 0.18]); put(neck, new THREE.TorusGeometry(0.071, 0.014, 10, 28), std(0xf6f6f2, 1), hx, hy + 0.028, 0, [Math.PI / 2, 0.12, 0]); put(neck, ball(0.022), std(0xf6f6f2, 1), hx - 0.034, hy + 0.158, 0); },
    pointy: () => { const m = std(W.hatC, 0.9); put(neck, cyl(0.13, 0.13, 0.007, 36), m, hx - 0.004, hy + 0.034, 0, [0, 0, 0.12]); put(neck, lathe([[0.072, 0], [0.05, 0.08], [0.026, 0.17], [0, 0.25]]), m, hx - 0.006, hy + 0.034, 0, [0, 0, 0.2]); put(neck, cyl(0.0725, 0.0735, 0.018), std(0xe0b030, 0.5, 0.5), hx - 0.007, hy + 0.045, 0, [0, 0, 0.14]); },
    crown: () => { const g = std(0xe8b93a, 0.25, 0.95); put(neck, new THREE.CylinderGeometry(0.066, 0.062, 0.03, 28, 1, true), std(0xe8b93a, 0.25, 0.95, { side: THREE.DoubleSide }), hx - 0.004, hy + 0.06, 0, [0, 0, 0.1]); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; put(neck, new THREE.ConeGeometry(0.012, 0.034, 8), g, hx - 0.006 + 0.063 * Math.cos(a), hy + 0.09, 0.063 * Math.sin(a)); } },
    pirate: () => { const m = std(0x1b1a1e, 0.9), sh = new THREE.Shape(); sh.moveTo(-0.14, 0); sh.quadraticCurveTo(0, -0.02, 0.14, 0); sh.quadraticCurveTo(0.1, 0.05, 0.03, 0.09); sh.quadraticCurveTo(0, 0.1, -0.03, 0.09); sh.quadraticCurveTo(-0.1, 0.05, -0.14, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: false }); put(neck, ball(0.072), m, hx - 0.004, hy + 0.028, 0, [0, 0, 0], [1.04, 0.85, 1.02]); put(neck, g, m, hx + 0.062, hy + 0.03, 0, [0, Math.PI / 2, 0]); put(neck, g.clone(), m, hx - 0.082, hy + 0.03, 0, [0, Math.PI / 2, 0]); put(neck, ball(0.02), std(0xf6f6f2, 0.8), hx + 0.078, hy + 0.075, 0, [0, 0, 0], [0.4, 1, 1]); },
    knight: () => { const m = std(0xb9c0c8, 0.28, 0.85); put(neck, ball(0.079), m, hx - 0.002, hy + 0.004, 0, [0, 0, 0], [1.02, 1.16, 0.98]); put(neck, new THREE.BoxGeometry(0.012, 0.012, 0.1), std(0x14161a, 0.9), hx + 0.073, hy + 0.018, 0); put(neck, lathe([[0, 0], [0.012, 0.01], [0.02, 0.06], [0.006, 0.12], [0, 0.125]]), std(W.tabard || 0xb4232a, 0.95), hx - 0.03, hy + 0.08, 0, [0, 0, 0.5], [1.5, 1, 0.6]); },
    police: () => { const m = std(0x16203a, 0.7); put(neck, cyl(0.082, 0.071, 0.032), m, hx - 0.004, hy + 0.062, 0, [0, 0, 0.06]); put(neck, cyl(0.0715, 0.0715, 0.02), std(0xf4f4f0, 0.7), hx - 0.004, hy + 0.04, 0, [0, 0, 0.06]); put(neck, cyl(0.05, 0.05, 0.005), std(0x0e0f12, 0.25), hx + 0.052, hy + 0.034, 0, [0, 0, -0.2]); put(neck, ball(0.011), std(0xd8dce0, 0.2, 0.9), hx + 0.074, hy + 0.06, 0); },
    hard: () => { const m = std(W.hatC, 0.4); put(neck, new THREE.SphereGeometry(0.08, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2), m, hx - 0.002, hy + 0.026, 0, [0, 0, 0.06], [1.08, 0.92, 1]); put(neck, cyl(0.093, 0.095, 0.008, 30), m, hx + 0.006, hy + 0.027, 0, [0, 0, 0.06], [1.08, 1, 0.98]); put(neck, new THREE.BoxGeometry(0.14, 0.012, 0.016), m, hx - 0.002, hy + 0.097, 0); },
    chef: () => { const m = std(0xfafaf6, 0.95); put(neck, cyl(0.07, 0.068, 0.05), m, hx - 0.004, hy + 0.062, 0); for (let i = 0; i < 7; i++) put(neck, ball(0.036), m, hx - 0.004 + 0.045 * Math.cos(i * 0.9), hy + 0.108, 0.045 * Math.sin(i * 0.9)); put(neck, ball(0.05), m, hx - 0.004, hy + 0.12, 0); },
    straw: () => { const m = std(0xdcb86a, 0.95); put(neck, cyl(0.135, 0.14, 0.008, 34), m, hx - 0.004, hy + 0.036, 0, [0, 0, 0.08]); put(neck, lathe([[0.072, 0], [0.068, 0.045], [0.05, 0.062], [0, 0.066]]), m, hx - 0.005, hy + 0.038, 0, [0, 0, 0.08]); put(neck, cyl(0.0735, 0.0735, 0.014), std(0x8a2a24, 0.9), hx - 0.005, hy + 0.047, 0, [0, 0, 0.08]); },
    cowboy: () => { const m = std(0x7a4a28, 0.9); put(neck, cyl(0.13, 0.13, 0.008, 34), m, hx - 0.004, hy + 0.036, 0, [0, 0, 0.06], [1.05, 1, 0.82]); for (const s of [-1, 1]) put(neck, cyl(0.02, 0.02, 0.17, 10), m, hx, hy + 0.045, s * 0.1, [0, 0, Math.PI / 2], [0.5, 1, 1]); put(neck, lathe([[0.071, 0], [0.062, 0.06], [0.05, 0.078], [0, 0.07]]), m, hx - 0.005, hy + 0.038, 0, [0, 0, 0.06]); },
    cap: () => { const m = std(W.hatC, 0.85); put(neck, new THREE.SphereGeometry(0.073, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2), m, hx - 0.002, hy + 0.024, 0, [0, 0, 0.05]); put(neck, cyl(0.045, 0.045, 0.005), m, hx + 0.066, hy + 0.028, 0, [0, 0, -0.12]); },
    viking: () => { const m = std(0x9aa2aa, 0.35, 0.85), h = std(0xf0e8d2, 0.6); put(neck, new THREE.SphereGeometry(0.077, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), m, hx - 0.002, hy + 0.02, 0, [0, 0, 0.05], [1, 1.05, 1]); for (const s of [-1, 1]) { put(neck, cyl(0.013, 0.019, 0.05, 12), h, hx - 0.002, hy + 0.055, s * 0.088, [s * 1.05, 0, 0]); put(neck, new THREE.ConeGeometry(0.013, 0.07, 12), h, hx - 0.002, hy + 0.1, s * 0.118, [s * 0.2, 0, 0]); } },
    mask: () => { put(neck, ball(0.0715), std(W.top, 0.95), hx - 0.001, hy, 0, [0, 0, 0], [1, 1.08, 0.97]); put(neck, new THREE.BoxGeometry(0.02, 0.022, 0.088), std(0xd69a72, 0.7), hx + 0.063, hy + 0.012, 0); } }[W.hat]; hat?.();
  if (W.beard != null) { const m = std(W.beard, 0.98); put(neck, ball(0.046), m, hx + 0.036, hy - 0.046, 0, [0, 0, 0.35], [0.85, 1.25, 1.1]); put(neck, ball(0.02), m, hx + 0.066, hy - 0.022, 0, [0, 0, 0], [0.6, 0.45, 1.8]); }
  if (W.long) put(neck, ball(0.062), look.hair, hx - 0.036, hy - 0.026, 0, [0, 0, -0.12], [0.72, 1.6, 1.12]);
  if (W.bun) put(neck, ball(0.026), look.hair, hx - 0.03, hy + 0.08, 0);
  if (W.frizz) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) put(neck, ball(0.03), look.hair, hx - 0.02 + 0.012 * (i % 2), hy + 0.05 - i * 0.026, s * (0.066 + 0.01 * (i % 2)));
  if (W.nose != null) put(neck, ball(0.019), std(W.nose, 0.35), hx + 0.07, hy - 0.008, 0);
  if (W.patch) { put(neck, ball(0.018), std(0x111114, 0.8), hx + 0.055, hy + 0.014, 0.026, [0, 0, 0], [0.5, 1, 1]); put(neck, new THREE.TorusGeometry(0.068, 0.0028, 6, 30), std(0x111114, 0.8), hx, hy + 0.018, 0, [Math.PI / 2 - 0.25, 0, 0]); }
  if (W.eyes) for (const s of [-1, 1]) put(neck, ball(0.026), std(0x0c0e12, 0.12), hx + 0.045, hy + 0.012, s * 0.03, [s * 0.5, 0, 0], [0.55, 1.25, 0.9]);
  // on the body
  const over = (color, k = 1.06, lo = -0.03, hi = 0.17, front = false) => put(chest, front ? new THREE.CylinderGeometry(0.09 * k, 0.083 * k, hi - lo, 24, 1, true, Math.PI * 0.2, Math.PI * 0.6) : new THREE.CylinderGeometry(0.09 * k, 0.083 * k, hi - lo, 28, 1, true), std(color, 0.85, 0, { side: THREE.DoubleSide }), 0, (lo + hi) / 2 - 0.02, 0, [0, 0, 0], [1, 1, 1.22]);
  if (W.waistcoat != null) over(W.waistcoat, 1.05); if (W.vest != null) over(W.vest, 1.07, -0.02, 0.15); if (W.tabard != null) over(W.tabard, 1.08, -0.06, 0.15); if (W.band != null) for (const y of [0.02, 0.09]) put(chest, new THREE.CylinderGeometry(0.0935, 0.0925, 0.018, 28, 1, true), std(W.band, 0.5, 0, { side: THREE.DoubleSide }), 0, y, 0, [0, 0, 0], [1, 1, 1.22]);
  if (W.bib != null) { over(W.bib, 1.03, 0.02, 0.17, true); put(chest, W.tie != null ? new THREE.BoxGeometry(0.006, 0.12, 0.022) : ball(0.014), std(W.tie ?? 0x111114, 0.7), 0.093, W.tie != null ? 0.07 : 0.142, 0, [0, 0, 0], W.tie != null ? [1, 1, 1] : [0.7, 0.8, 2]); }
  if (W.bibs != null) over(W.bibs, 1.04, -0.06, 0.09, true);
  if (W.apron != null) { over(W.apron, 1.05, -0.06, 0.12, true); }
  if (W.belt != null) { put(pelvis, new THREE.CylinderGeometry(0.087, 0.087, 0.024, 28, 1, true), std(W.belt, 0.6, 0, { side: THREE.DoubleSide }), 0.004, 0.055, 0, [0, 0, 0], [W.belly || 1, 1, 1.22 * Math.sqrt(W.belly || 1)]); }
  if (W.ruff != null) put(neck, new THREE.TorusGeometry(0.05, 0.02, 8, 26), std(W.ruff, 0.95), 0, 0.012, 0, [Math.PI / 2, 0, 0]);
  const flare = (color, len, a, b, y = 0.04) => put(pelvis, new THREE.CylinderGeometry(a, b, len, 32, 1, true), std(color, 0.9, 0, { side: THREE.DoubleSide }), 0, y - len / 2, 0, [0, 0, 0], [1, 1, 1.12]);
  if (W.robe != null) flare(W.robe, 0.38, 0.088, 0.135); if (W.coat != null) flare(W.coat, 0.2, 0.09, 0.105, 0.05); if (W.skirt != null) flare(W.skirt, 0.4, 0.085, 0.19);
  if (W.tutu != null) for (const k of [0, 1, 2]) put(pelvis, cyl(0.09, 0.19 - k * 0.02, 0.022, 40), std(W.tutu, 1, 0, { transparent: true, opacity: 0.85, side: THREE.DoubleSide }), 0, 0.035 - k * 0.018, 0);
  if (W.cape != null) { const n = 10, pos = [], idx = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= 6; j++) { const u = i / n, s = (j / 6) * 2 - 1; pos.push(-0.085 - 0.07 * u * u - 0.02 * Math.cos(s * 6) * u, 0.15 - 0.46 * u, s * (0.095 + 0.05 * u)); } for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const a = i * 7 + j; idx.push(a, a + 1, a + 7, a + 1, a + 8, a + 7); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); put(chest, g, std(W.cape, 0.85, 0, { side: THREE.DoubleSide })); }
  if (W.bigShoes) for (const s of ['N', 'F']) put(ankle[s], ball(0.05), look.shoe, 0.075, -0.008, 0, [0, 0, 0], [1.7, 0.62, 0.95]);
  // a tail for legs: it curls behind as it leaps
  if (W.tail != null) {
    for (const s of ['N', 'F']) hip[s].visible = false;
    const m = std(W.tail, 0.35, 0.25), pts = [[0, 0.05], [0.0, -0.08], [-0.02, -0.22], [-0.09, -0.35], [-0.19, -0.42]], cv = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0))), R = [0.088, 0.09, 0.07, 0.045, 0.022], seg = 24, ring = 18, pos = [], idx = [];
    for (let i = 0; i <= seg; i++) { const u = i / seg, p = cv.getPoint(u), t = cv.getTangent(u), q = u * 4, k = Math.min(3, Math.floor(q)), r = R[k] + (R[k + 1] - R[k]) * (q - k), nx = -t.y, ny = t.x; for (let j = 0; j <= ring; j++) { const a = (j / ring) * Math.PI * 2; pos.push(p.x + nx * r * Math.cos(a), p.y + ny * r * Math.cos(a), r * 1.12 * Math.sin(a)); } }
    for (let i = 0; i < seg; i++) for (let j = 0; j < ring; j++) { const a = i * (ring + 1) + j; idx.push(a, a + ring + 1, a + 1, a + 1, a + ring + 1, a + ring + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); m.side = THREE.DoubleSide; put(pelvis, g, m);
    for (const s of [-1, 1]) put(pelvis, ball(0.05), m, -0.225, -0.425, s * 0.055, [s * 0.75, 0, 0.9], [0.35, 1.5, 0.85]);
  }
  // arms held out in front, whatever the legs do
  if (W.reach) { const go = fig.userData.animate; fig.userData.animate = (o = {}) => go(o.act === 'jump' ? o : { ...o, pose: { sN: 1.45, sF: 1.6, eN: 0.12, eF: 0.05, aN: 0.05, aF: 0.05, ...(o.act === 'run' ? { lean: -0.05, head: 0.15 } : {}), ...(o.pose || {}) } }); }
  return fig;
}
