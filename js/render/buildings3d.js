// buildings3d.js — what stands tall and gets things dropped off it: a house, a block of flats with its balconies, an
// office tower, a lighthouse, a clock tower, the Eiffel Tower, the tower at Pisa, a windmill, a chimney, a mast, a barn.
//
// Each stands with its edge at x and the place the thing leaves at height h, both the engine's: a roof has its top
// there; a window has its sill there and the building goes on above it; a balcony has its rail there. The motion is at
// z = 0 and goes off to the right, so the building is behind and to the left. Dressing: nothing is measured from it.

const TAU = Math.PI * 2;

/** which building the words mean, and whether the thing leaves through an opening part of the way up */
export function buildingOf(is, h) {
  const w = String(is || '').toLowerCase();
  const opening = /window|sill/.test(w) ? 'window' : /balcony/.test(w) ? 'balcony' : /stor(e?y|ies)|floor/.test(w) ? 'window' : null;
  let kind = /castle|keep|fort|turret|battlement/.test(w) ? 'castle' : /eiffel/.test(w) ? 'eiffel' : /pisa|leaning/.test(w) ? 'pisa' : /lighthouse/.test(w) ? 'lighthouse' : /big ben|clock|steeple|spire|church|minaret|bell/.test(w) ? 'clock' : /windmill/.test(w) ? 'windmill'
    : /chimney|silo|cooling/.test(w) ? 'chimney' : /mast|pylon|radio|antenna|water tower|crane/.test(w) ? 'mast' : /barn|garage|shed/.test(w) ? 'barn' : /skyscraper|office|empire|shard|burj/.test(w) ? 'office'
      : /house|bungalow|cottage|bedroom/.test(w) ? 'house' : /flat|apartment|hotel|balcony/.test(w) ? 'flats' : null;
  if (!kind) kind = h > 32 ? 'office' : opening && h < 7 ? 'house' : h > 12 || opening ? 'flats' : /tower/.test(w) ? 'castle' : 'house';
  if (kind === 'house' && h > 12) kind = 'flats';
  return { kind, opening };
}

export function makeBuildings(THREE, { std, mesh, at, tex, TEX, tiled }) {
  const matt = (color, o = {}) => std({ color, roughness: 0.88, ...o });
  const box = (L, H, W, x, y, z, m, cast = true) => at(mesh(new THREE.BoxGeometry(L, H, W), m, cast), x, y, z);
  const cyl = (r0, r1, H, x, y, z, m, n = 28) => at(mesh(new THREE.CylinderGeometry(r1, r0, H, n), m), x, y, z);
  const bar = (a, b, r, m) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), q = mesh(new THREE.BoxGeometry(r, d.length(), r), m); q.position.copy(A).addScaledVector(d, 0.5); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return q; };
  const paper = (n, w, h, f) => (tex ? tex(n, w, h, f) : null);
  const brick = (w, h, c = '#a9583f') => {
    const t = paper(`bd-brick-${c}`, 256, 256, (g, W, H) => { g.fillStyle = '#cbbfae'; g.fillRect(0, 0, W, H); let s = 3; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { g.fillStyle = c; g.globalAlpha = 0.8 + r() * 0.2; g.fillRect(x * W / 4 + (y % 2 ? W / 8 : 0) + 2, y * H / 8 + 2, W / 4 - 4, H / 8 - 4); } g.globalAlpha = 1; });
    return std({ ...(t ? { map: tiled(t, Math.max(1, w / 0.92), Math.max(1, h / 0.62)), color: 0xffffff } : { color: new THREE.Color(c) }), roughness: 0.93 });
  };
  const stone = (w, h, color = 0xcfc4b0) => std({ ...(TEX?.stone ? { map: tiled(TEX.stone(), Math.max(1, w / 2.4), Math.max(1, h / 2.4)) } : {}), color, roughness: 0.92 });
  const white = matt(0xf4f2ec, { roughness: 0.5 }), dark = matt(0x23282e, { roughness: 0.5 }), glass = std({ color: 0x3d5468, roughness: 0.08, metalness: 0.35, envMapIntensity: 1.4 }), iron = std({ color: 0x2f343a, roughness: 0.5, metalness: 0.7 });

  /** a sash window; face 'z' looks at the camera, 'x' along the motion */
  function pane(g, face, x, y, z, w, h, { open = false, lintel = true } = {}) {
    const q = new THREE.Group(); q.position.set(x, y, z); if (face === 'x') q.rotation.y = Math.PI / 2;
    if (open) { q.add(box(w, h, 0.04, 0, 0, 0, matt(0x2a2622, { roughness: 1 }), false)); for (const s of [-1, 1]) { const leaf = new THREE.Group(); leaf.position.set(s * w / 2, 0, 0.05); leaf.rotation.y = -s * 1.95; leaf.add(box(w / 2, h, 0.03, -s * w / 4, 0, 0, glass), box(w / 2, 0.05, 0.05, -s * w / 4, h / 2, 0, white), box(w / 2, 0.05, 0.05, -s * w / 4, -h / 2, 0, white), box(0.05, h, 0.05, -s * w / 2, 0, 0, white)); q.add(leaf); } }
    else q.add(box(w, h, 0.04, 0, 0, 0, glass, false), box(0.05, h, 0.07, 0, 0, 0.01, white, false), box(w, 0.045, 0.07, 0, h * 0.08, 0.01, white, false));
    for (const [L, H, dx, dy] of [[w + 0.12, 0.07, 0, h / 2], [0.07, h, -w / 2, 0], [0.07, h, w / 2, 0]]) q.add(box(L, H, 0.1, dx, dy, 0.02, white, false));
    q.add(box(w + 0.24, 0.07, 0.16, 0, -h / 2 - 0.035, open ? 0 : 0.05, matt(0xd9d2c4)));
    if (lintel) q.add(box(w + 0.3, 0.2, 0.05, 0, h / 2 + 0.14, 0.015, matt(0xd9d2c4), false));
    g.add(q);
  }
  function door(g, x, z, colour = 0x2f5a4a) {
    g.add(box(1.24, 2.3, 0.08, x, 1.15, z, white), box(1, 2.1, 0.06, x, 1.05, z + 0.03, matt(colour, { roughness: 0.4 })), box(1.7, 0.16, 0.7, x, 0.08, z + 0.3, matt(0xb9b2a4)), box(1.8, 0.1, 0.8, x, 2.55, z + 0.34, matt(0xe9e4d8)));
    for (const [dx, dy, H] of [[-0.23, 0.5, 0.6], [0.23, 0.5, 0.6], [-0.23, 1.45, 0.9], [0.23, 1.45, 0.9]]) g.add(box(0.34, H, 0.03, x + dx, dy, z + 0.06, matt(colour, { roughness: 0.6 }), false));
    g.add(at(mesh(new THREE.SphereGeometry(0.04, 12, 8), std({ color: 0xd6aa52, metalness: 0.9, roughness: 0.25 })), x + 0.36, 1.05, z + 0.09));
  }

  /** walls with rows of windows: the front face and the face the thing leaves from */
  function storeyed(g, { L, D, H, z0, fl, bays, sideBays, wall, w = 1.15, wh = 1.35, skip, open, doorAt, balconies }) {
    // z0: the front face; the building runs back from it. fl: the floor levels
    const zc = z0 - D / 2;
    g.add(box(L, H, D, -L / 2, H / 2, zc, wall));
    fl.forEach((y, i) => {
      const cy = y + 0.9 + wh / 2; if (cy + wh / 2 > H - 0.05) return;
      for (let k = 0; k < bays; k++) { const x = -L + (L / bays) * (k + 0.5); if (i === 0 && k === doorAt) continue; pane(g, 'z', x, cy, z0 + 0.01, w, wh); if (balconies && i > 0) balcony(g, 'z', x, y, z0, w + 0.9); }
      for (let k = 0; k < sideBays; k++) { const z = -(D / sideBays) * k; if (z < z0 - D + 0.8) continue; const it = open && open.i === i && k === 0; if (balconies && i > 0 && k === 0 && !open?.rail) balcony(g, 'x', 0, y, z, w + 0.9); if (it && open.rail) continue; pane(g, 'x', 0.01, it ? open.sill + wh / 2 : cy, z, w, wh, { open: it }); }
    });
    if (doorAt >= 0) door(g, -L + (L / bays) * (doorAt + 0.5), z0 + 0.02);
  }
  function balcony(g, face, x, y, z, w, out = 1.1) {
    const q = new THREE.Group(); q.position.set(x, y, z); if (face === 'x') q.rotation.y = Math.PI / 2;
    q.add(box(w, 0.16, out, 0, -0.08, out / 2, matt(0xdcd6ca)), box(w, 0.05, 0.05, 0, 1, out - 0.03, iron), box(w, 0.04, 0.04, 0, 0.12, out - 0.03, iron));
    for (const s of [-1, 1]) q.add(box(0.05, 0.05, out, s * (w / 2 - 0.03), 1, out / 2, iron), box(0.05, 1, 0.05, s * (w / 2 - 0.03), 0.5, out - 0.03, iron));
    const n = Math.round(w / 0.14); for (let i = 1; i < n; i++) q.add(box(0.016, 0.9, 0.016, -w / 2 + (w / n) * i, 0.55, out - 0.03, iron, false));
    g.add(q);
  }
  /** a pitched roof over [−L, 0] × [z0 − D, z0], its eaves at H, the ridge along the front */
  function pitched(g, L, D, H, z0, rise, tile = 0x7d4a3a) {
    const m = matt(tile, { roughness: 0.95 }), sl = Math.hypot(D / 2 + 0.4, rise), a = Math.atan2(rise, D / 2 + 0.0);
    for (const s of [-1, 1]) { const r = box(L + 0.7, 0.14, sl, 0, 0, 0, m); r.position.set(-L / 2, H + rise / 2 - 0.02, z0 - D / 2 + s * (D / 4 + 0.1)); r.rotation.x = s * a; g.add(r); for (let k = 1; k < 9; k++) { const u = k / 9 - 0.5, t = box(L + 0.72, 0.03, 0.05, 0, 0, 0, matt(tile, { roughness: 1 }), false); t.position.set(-L / 2, H + rise / 2 - 0.02 - s * u * sl * Math.sin(a) * s + 0.08, z0 - D / 2 + s * (D / 4 + 0.1) + u * sl * Math.cos(a) * 1); t.rotation.x = s * a; if (s > 0) t.position.y = H + rise / 2 - u * sl * Math.sin(a) + 0.07; else t.position.y = H + rise / 2 + u * sl * Math.sin(a) + 0.07; g.add(t); } }
    const tri = new THREE.Shape(); tri.moveTo(-D / 2, 0); tri.lineTo(D / 2, 0); tri.lineTo(0, rise); tri.closePath();
    for (const x of [-L, 0]) { const q = mesh(new THREE.ExtrudeGeometry(tri, { depth: 0.12, bevelEnabled: false }), brick(1, 1)); q.rotation.y = Math.PI / 2; q.position.set(x - (x ? 0 : 0.12), H, z0 - D / 2); g.add(q); }
    g.add(box(0.7, 1.7, 0.7, -L * 0.72, H + rise + 0.2, z0 - D / 2, brick(1, 2)), box(0.84, 0.12, 0.84, -L * 0.72, H + rise + 1.05, z0 - D / 2, matt(0xcfc7b8)));
    for (const dx of [-0.16, 0.16]) g.add(cyl(0.1, 0.09, 0.35, -L * 0.72 + dx, H + rise + 1.28, z0 - D / 2, matt(0xb5623f), 12));
  }
  /** a flat roof at H: a coping, a low parapet on the sides nothing leaves by */
  function flat(g, L, D, H, z0) {
    const c = matt(0xd5cfc3);
    g.add(box(L + 0.12, 0.12, D + 0.2, -L / 2 - 0.06, H - 0.06, z0 - D / 2, c), box(0.25, 0.5, D, -L + 0.12, H + 0.25, z0 - D / 2, c), box(L, 0.5, 0.25, -L / 2, H + 0.25, z0 - D + 0.12, c));
    g.add(box(1.6, 1, 1.4, -L * 0.7, H + 0.5, z0 - D * 0.65, matt(0xaab0b4)), box(0.06, 2.4, 0.06, -L * 0.4, H + 1.2, z0 - D * 0.75, iron)); for (const y of [1.7, 2, 2.3]) g.add(box(0.9, 0.03, 0.03, -L * 0.4, H + y, z0 - D * 0.75, iron, false));
  }

  function build({ what, x, h }) {
    const g = new THREE.Group(), { kind, opening } = buildingOf(what, h); g.position.x = x;
    const z0 = 1.7;
    if (['house', 'flats', 'office', 'barn'].includes(kind)) {
      if (kind === 'barn') {
        const L = Math.max(7, h * 1.6), D = 6, red = matt(0x9a3328, { roughness: 0.95 }); g.add(box(L, h - 0.1, D, -L / 2, (h - 0.1) / 2, z0 - D / 2, red), box(L + 0.3, 0.12, D + 0.4, -L / 2 - 0.15, h - 0.06, z0 - D / 2, matt(0x6d7276)));
        for (let k = 0.3; k < L; k += 0.32) g.add(box(0.025, h - 0.15, 0.02, -k, (h - 0.1) / 2, z0 + 0.01, matt(0x7e2820), false)); const dh = Math.min(h * 0.75, 3), dw = Math.min(3, L * 0.4);
        g.add(box(dw + 0.2, dh + 0.1, 0.05, -L / 2, dh / 2, z0 + 0.03, white), box(dw, dh, 0.05, -L / 2, dh / 2, z0 + 0.05, matt(0x86291f))); for (const s of [-1, 1]) g.add(bar([-L / 2, 0, z0 + 0.09], [-L / 2 + s * dw / 2, dh, z0 + 0.09], 0.1, white), bar([-L / 2 + s * dw / 2, 0, z0 + 0.09], [-L / 2, dh, z0 + 0.09], 0.1, white));
        return g;
      }
      const rail = opening === 'balcony', level = opening ? Math.max(0, h - (rail ? 1 : 0.9)) : h, ideal = kind === 'office' ? 3.6 : 2.9;
      const n = opening ? Math.max(level < 1.2 ? 0 : 1, Math.round(level / ideal)) : Math.max(1, Math.round(h / ideal)), st = n ? level / n : ideal, up = opening ? (kind === 'house' ? 1 : Math.min(4, 1 + Math.round(n / 3))) : 0;
      const H = opening ? level + st * up : h, fl = Array.from({ length: n + up }, (_, i) => i * st);
      const L = kind === 'house' ? 8.4 : kind === 'flats' ? Math.max(12, Math.min(20, H * 0.7)) : Math.max(16, H * 0.3), D = kind === 'house' ? 7 : L * 0.72, back = rail ? -1.1 : 0;
      const body = new THREE.Group(); body.position.x = back; g.add(body);
      if (kind === 'office' || H > 42) {
        // glass and steel: the windows are a texture, the mullions real
        const t = paper('bd-curtain', 128, 128, (c, W, HH) => { const q = c.createLinearGradient(0, 0, 0, HH); q.addColorStop(0, '#8fb2cb'); q.addColorStop(0.75, '#4f7088'); q.addColorStop(0.78, '#d6dade'); q.addColorStop(1, '#c4cace'); c.fillStyle = q; c.fillRect(0, 0, W, HH); c.fillStyle = '#e6e9eb'; c.fillRect(0, 0, 6, HH); c.fillRect(W / 2 - 2, 0, 4, HH * 0.76); });
        const m = (w) => std({ ...(t ? { map: tiled(t, Math.max(1, Math.round(w / 2.6)), fl.length) } : { color: 0x6f8ea4 }), roughness: 0.2, metalness: 0.35, envMapIntensity: 1.1 });
        const mx = m(D), mz = m(L), top = matt(0xb9bec2), b = mesh(new THREE.BoxGeometry(L, H, D), [mx, mx, top, top, mz, mz]); b.position.set(-L / 2, H / 2, z0 - D / 2); body.add(b);
        for (const [px, pz] of [[0, z0], [-L, z0], [0, z0 - D]]) body.add(box(0.5, H, 0.5, px - (px ? -0.2 : 0.22), H / 2, pz + (pz === z0 ? -0.22 : 0.2), matt(0xdfe2e4, { roughness: 0.4 })));
        body.add(box(L * 0.4, 3, 0.2, -L / 2, 1.5, z0 + 0.05, glass), box(L * 0.46, 0.25, 1.8, -L / 2, 3.2, z0 + 0.8, matt(0xdfe2e4)));
        if (opening) { if (rail) balcony(body, 'x', 0, level, 0, 2.4); else pane(body, 'x', 0.03, h + 0.7, 0, 1.4, 1.4, { open: true, lintel: false }); }
      } else {
        const wall = kind === 'house' ? brick(L, H) : matt(0xe7dcc8, { roughness: 0.95 }), bays = Math.max(2, Math.round(L / 2.9));
        storeyed(body, { L, D, H, z0, fl, bays, sideBays: Math.max(1, Math.floor((D - z0) / 2.6)), wall, open: opening ? { i: n, sill: h, rail } : null, doorAt: bays >> 1, balconies: kind === 'flats' });
        if (kind === 'flats') for (const y of fl.slice(1)) body.add(box(L + 0.06, 0.18, D + 0.06, -L / 2, y - 0.09, z0 - D / 2, matt(0xcfc2aa), false));
        if (rail) { balcony(body, 'x', 0, level, 0, 2.4); body.add(box(0.06, 2.1, 1.7, 0.01, level + 1.05, 0, dark), box(0.05, 2, 0.75, 0.05, level + 1.02, -0.42, glass)); }
      }
      if (kind === 'house' && opening) pitched(body, L, D, H, z0, 2.5); else flat(body, L, D, H, z0);
      return g;
    }
    if (kind === 'eiffel') {
      // four legs curving in to one shaft, three platforms, the lattice between: the thing leaves the top, at h
      const m = std({ color: 0x7a5b43, roughness: 0.7, metalness: 0.35 }), half = (u) => h * (0.19 * (1 - u) ** 2.6 + 0.008 + 0.012 * (1 - u)), cx = -half(1) - 0.2, N = 22;
      const rib = (u, sx, sz, o = 0) => { const w = half(u) * (1 - o); return [cx + sx * w, u * h * 0.985, sz * w]; };
      for (let i = 0; i < N; i++) { const u0 = i / N, u1 = (i + 1) / N, t = h * 0.011 * (1 - u0 * 0.72);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) { g.add(bar(rib(u0, sx, sz), rib(u1, sx, sz), t, m)); if (u0 < 0.55) { const o = u0 < 0.18 ? 0.42 : 0.42 + (u0 - 0.18) * 1.2; const inn = (u, k) => { const w = half(u), i2 = w * (1 - Math.min(0.96, o)); return k ? [cx + sx * i2, u * h * 0.985, sz * w] : [cx + sx * w, u * h * 0.985, sz * i2]; }; for (const k of [0, 1]) g.add(bar(inn(u0, k), inn(u1, k), t * 0.7, m), bar(rib(u0, sx, sz), inn(u1, k), t * 0.45, m), bar(inn(u0, k), rib(u1, sx, sz), t * 0.45, m)); } }
        if (u0 >= 0.4) for (const s of [-1, 1]) g.add(bar(rib(u0, -1, s), rib(u1, 1, s), t * 0.5, m), bar(rib(u0, 1, s), rib(u1, -1, s), t * 0.5, m), bar(rib(u0, s, -1), rib(u1, s, 1), t * 0.5, m), bar(rib(u0, s, 1), rib(u1, s, -1), t * 0.5, m)); }
      for (const [u, k] of [[0.19, 1.12], [0.37, 1.18], [0.97, 1.6]]) { const w = half(u) * 2 * k; g.add(box(w, h * 0.012, w, cx, u * h, 0, m), box(w * 1.04, h * 0.006, w * 1.04, cx, u * h + h * 0.012, 0, matt(0x8f6e54))); }
      for (const s of [-1, 1]) { const w = half(0.0) * 0.62, arch = new THREE.TorusGeometry(w, h * 0.006, 6, 30, Math.PI); g.add(at(mesh(arch, m), cx, h * 0.045, s * half(0.1))); const a2 = at(mesh(arch, m), cx + s * half(0.1), h * 0.045, 0); a2.rotation.y = Math.PI / 2; g.add(a2); }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(h * 0.085, h * 0.012, h * 0.085, cx + sx * half(0) * 0.82, h * 0.006, sz * half(0) * 0.82, matt(0xc9bda8)));
      g.add(cyl(h * 0.006, h * 0.001, h * 0.07, cx, h * 1.02, 0, m, 8));
      return g;
    }
    if (kind === 'lighthouse') {
      const r0 = Math.max(1.6, h * 0.15), r1 = r0 * 0.62, cx = -r1 - 0.7, n = 6; for (let i = 0; i < n; i++) { const a = r0 + (r1 - r0) * (i / n), b = r0 + (r1 - r0) * ((i + 1) / n); g.add(cyl(a, b, h / n, cx, (h / n) * (i + 0.5), 0, matt(i % 2 ? 0xc8352c : 0xf6f3ec, { roughness: 0.6 }), 40)); }
      g.add(cyl(r1 + 0.7, r1 + 0.7, 0.16, cx, h - 0.08, 0, matt(0x2d3238), 40)); for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; if (Math.cos(a) > 0.9) continue; g.add(box(0.04, 0.9, 0.04, cx + Math.cos(a) * (r1 + 0.62), h + 0.45, Math.sin(a) * (r1 + 0.62), iron)); }
      const ring = at(mesh(new THREE.TorusGeometry(r1 + 0.62, 0.03, 6, 48, TAU * 0.9), iron), cx, h + 0.9, 0); ring.rotation.set(Math.PI / 2, 0, TAU * 0.05); g.add(ring);
      const R = r1 * 0.68; g.add(cyl(R, R, R * 1.7, cx, h + R * 0.85, 0, std({ color: 0xffe9a8, emissive: 0xffd76a, emissiveIntensity: 0.7, roughness: 0.15, transparent: true, opacity: 0.75 }), 16), at(mesh(new THREE.ConeGeometry(R * 1.25, R * 1.1, 24), matt(0xb52c24, { roughness: 0.5 })), cx, h + R * 2.25, 0)); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; g.add(box(0.05, R * 1.7, 0.05, cx + Math.cos(a) * R, h + R * 0.85, Math.sin(a) * R, iron)); }
      g.add(at(box(1.1, 2.2, 0.2, 0, 0, 0, matt(0x2d4a63)), cx, 1.1, r0 - 0.02)); for (const u of [0.35, 0.6, 0.82]) g.add(box(0.5, 0.8, 0.16, cx, h * u, r0 + (r1 - r0) * u, dark));
      return g;
    }
    if (kind === 'pisa') {
      const R = h * 0.135, a = 0.07, t = new THREE.Group(), m = matt(0xf0e8d8, { roughness: 0.8 }), n = 8, f = h / n; t.rotation.z = -a; t.position.set(-R - h * a * 0.55, 0, 0);
      for (let i = 0; i < n; i++) { const y = f * i, last = i === n - 1, r = last ? R * 0.74 : R; t.add(cyl(r * 0.84, r * 0.84, f, 0, y + f / 2, 0, m, 36), cyl(r * 1.04, r * 1.04, f * 0.1, 0, y + f * 0.95, 0, matt(0xe2d8c4), 48)); const k = last ? 12 : 24; for (let j = 0; j < k; j++) { const q = (j / k) * TAU; t.add(cyl(f * 0.045, f * 0.04, f * 0.78, Math.cos(q) * r * 0.97, y + f * 0.42, Math.sin(q) * r * 0.97, m, 8)); } }
      g.add(t); return g;
    }
    if (kind === 'clock') {
      const w = Math.max(2.6, h * 0.17), wall = stone(w, h, 0xd6c49c), z = -w / 2 + 1, cx = -w / 2, church = /church|steeple|spire/.test(what);
      g.add(box(w, h - 0.2, w, cx, (h - 0.2) / 2, z, wall), box(w + 0.4, 0.3, w + 0.4, cx - 0.2, h - 0.15, z, matt(0xbfae88)));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(w * 0.12, h, w * 0.12, cx + sx * w * 0.46, h / 2, z + sz * w * 0.46, stone(1, h, 0xc7b58d)));
      const s = w * 0.36, cy = h - w * 0.55; for (const f of ['z', 'x']) { const q = new THREE.Group(); q.position.set(f === 'z' ? cx : 0, cy, f === 'z' ? z + w / 2 : z); if (f === 'x') q.rotation.y = Math.PI / 2; const face = (r, d, m2) => { const c = cyl(r, r, 0.1, 0, 0, d, m2, 48); c.rotation.x = Math.PI / 2; return c; }; q.add(face(s, 0.02, std({ color: 0xc9a24a, metalness: 0.7, roughness: 0.35 })), face(s * 0.9, 0.05, white)); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, m2 = box(s * 0.05, s * 0.16, 0.03, Math.sin(a) * s * 0.76, Math.cos(a) * s * 0.76, 0.11, dark, false); m2.rotation.z = -a; q.add(m2); } const hh = box(s * 0.07, s * 0.5, 0.03, s * 0.16, s * 0.16, 0.12, dark, false); hh.rotation.z = -0.8; q.add(hh, box(s * 0.05, s * 0.74, 0.03, 0, s * 0.32, 0.13, dark, false)); g.add(q); }
      for (let y = 2.2; y < cy - s * 1.6; y += Math.max(3, h * 0.14)) for (const dx of [-0.22, 0.22]) g.add(box(w * 0.13, Math.min(2, h * 0.07), 0.08, cx + dx * w, y + 0.8, z + w / 2, dark, false));
      const ph = w * (church ? 1.7 : 1.1), p = at(mesh(new THREE.ConeGeometry(w * 0.62, ph, 4), matt(church ? 0x5d666e : 0x5c6b52, { roughness: 0.7 })), cx - 0.5, h + ph / 2, z); p.rotation.y = Math.PI / 4; g.add(p);
      if (church) { const L = h * 0.7, H2 = h * 0.4; g.add(box(L, H2, w * 1.5, -w - L / 2, H2 / 2, z, wall)); const r = new THREE.Shape(); r.moveTo(-w * 0.85, 0); r.lineTo(w * 0.85, 0); r.lineTo(0, w * 0.95); const q = mesh(new THREE.ExtrudeGeometry(r, { depth: L, bevelEnabled: false }), matt(0x5d666e)); q.rotation.y = -Math.PI / 2; q.position.set(-w, H2, z); g.add(q); for (let i = 0; i < 3; i++) g.add(box(0.7, H2 * 0.5, 0.08, -w - L * (0.2 + i * 0.3), H2 * 0.5, z + w * 0.75, glass)); }
      return g;
    }
    if (kind === 'windmill') {
      const r0 = Math.max(1.8, h * 0.24), r1 = r0 * 0.62, cx = -r1; g.add(cyl(r0, r1, h, cx, h / 2, 0, matt(0xf1ece0), 8), at(mesh(new THREE.SphereGeometry(r1 * 1.06, 24, 12, 0, TAU, 0, Math.PI / 2), matt(0x4b4f52)), cx, h, 0));
      const hub = new THREE.Group(); hub.position.set(cx, h * 0.93, r1 + 0.5); hub.rotation.z = 0.5; for (let i = 0; i < 4; i++) { const s = new THREE.Group(); s.rotation.z = i * Math.PI / 2; const Q = h * 0.55; s.add(box(0.14, Q, 0.1, 0, Q / 2, 0, matt(0x6b4a2f)), box(0.8, Q * 0.76, 0.03, 0.42, Q * 0.58, 0.02, matt(0xf7f3e8))); for (let k = 0; k < 7; k++) s.add(box(0.82, 0.05, 0.06, 0.42, Q * (0.22 + k * 0.12), 0.03, matt(0x6b4a2f), false)); hub.add(s); } g.add(hub, box(0.9, 2, 0.2, cx, 1, r0 * 0.93, matt(0x6b3a28))); return g;
    }
    if (kind === 'chimney') { const r0 = Math.max(0.9, h * 0.075), r1 = r0 * 0.7, cx = -r1 - 0.1; g.add(cyl(r0, r1, h, cx, h / 2, 0, brick(r0 * 6, h, '#a4553d'), 32)); for (const u of [0.9, 0.985]) g.add(cyl(r1 * 1.12 + 0.02, r1 * 1.12, h * 0.025, cx, h * u, 0, matt(0xe9e2d4), 32)); return g; }
    if (kind === 'mast') { const w = (u) => Math.max(0.5, h * 0.07) * (1 - u * 0.75), cx = -w(1), m = std({ color: 0xc43a30, roughness: 0.5, metalness: 0.4 }), m2 = std({ color: 0xf1efe9, roughness: 0.5, metalness: 0.3 }), N = Math.max(6, Math.min(26, Math.round(h / 2.5))), t = Math.max(0.05, h * 0.004); for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N, M = Math.floor(a * 7) % 2 ? m2 : m, P = (u, sx, sz) => [cx + sx * w(u), u * h, sz * w(u)]; for (const [p, q] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) g.add(bar(P(a, ...p), P(b, ...p), t * 1.5, M), bar(P(a, ...p), P(b, ...q), t, M), bar(P(b, ...p), P(b, ...q), t, M)); } g.add(box(w(1) * 2 + 0.3, 0.06, w(1) * 2 + 0.3, cx - 0.12, h - 0.03, 0, iron)); return g; }
    return null;
  }
  return { build };
}
