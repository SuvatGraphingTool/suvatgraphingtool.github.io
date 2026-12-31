// hoist3d.js — two named things joined over a pulley, at their own size: a monkey and a bunch of bananas on a headframe,
// a piano on a deck with a safe over its edge, a sledge on a ramp with a penguin hanging.
//
// The bench rig in js/render/kits3d.js is right for two particles; it is wrong for a piano. The motion is the same run
// (js/core/pulley.js: how far each has gone towards the pulley, its speed, the forces on it — rule 4). What is chosen
// here is staging: how high the frame is, how a run longer than the place is fitted to it (then no ruler is shown).

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), RAD = Math.PI / 180;

export function hoist(f, who, { like, mover, force, N }) {
  const tMax = f.tMax, ids = ['A', 'B'], side = { A: -1, B: 1 }, T = Array.from({ length: 61 }, (_, i) => (tMax * i) / 60), over = (fn) => T.map(fn);
  const go = { A: over(f.towards.A), B: over(f.towards.B) }, D = Math.max(...go.A.map(Math.abs), ...go.B.map(Math.abs), 1e-6), k = Math.min(1, (f.A.hang && f.B.hang ? 3.4 : 2.4) / D), run = Math.max(D * k, 0.6), snow = /\b(snow\w*|ski|sledge|sled|ice|icy|penguin|husky)\b/.test(who.words);
  const q = {}, real = ids.map((n) => Math.max(...who.sizeOf(who.names[n] || '', f[n].m))), top0 = Math.max(...real);
  for (const n of ids) {
    const p = f[n], noun = who.names[n] || null, [L, h] = noun ? who.sizeOf(noun, p.m) : who.sizeOf('', p.m), big = Math.max(L, h), s = noun ? clamp(1, (clamp((run + 1.4) * 0.17, 0.12, 0.75) * (0.62 + 0.38 * Math.min(1, big / top0))) / big, (p.hang ? 1.7 : 2.6) / big) : 1;
    q[n] = { n, p, noun, s, L: L * s, h: h * s, sx: side[n], al: p.hang ? 90 : p.alpha, hang: p.hang, flat: p.flat };
  }
  // the wheel: wide enough for the two to pass where both hang; a small one at the edge of a deck or the top of a ramp
  const both = q.A.hang && q.B.hang, R = both ? clamp((q.A.L + q.B.L) / 4 + 0.1, 0.13, 0.8) : clamp(Math.max(q.A.h, q.B.h) * 0.16, 0.1, 0.2);
  if (both) for (const n of ids) { const room = 2 * R * 0.94, c = Math.min(1, room / ((q.A.L + q.B.L) / 2)); q[n].s *= c; q[n].L *= c; q[n].h *= c; }
  const lift = f.h != null ? 0.02 : 0.25;
  for (const n of ids) { const g = go[n]; q[n].lo = Math.min(...g) * k; q[n].hi = Math.max(...g) * k; }
  // the top: high enough that what hangs has its run below it
  const need = Math.max(...ids.filter((n) => q[n].hang).map((n) => lift + (q[n].hi - q[n].lo) + q[n].h + 0.35 + Math.min(0.5, q[n].L * 0.3)), 0.9), stays = ids.find((n) => !q[n].hang), S0 = stays && q[stays];
  const hy = S0 ? clamp(Math.min(...ids.filter((n) => !q[n].hang).map((n) => q[n].h * 0.42)), 0.05, 0.6) : 0;   // (the string is tied this far above the face)
  const Ht = both ? need + 0.25 : Math.max(need, S0.flat ? 0.8 : (run + S0.L + 0.9) * Math.sin(S0.al * RAD));
  const nor = (o) => ({ x: o.sx * Math.sin(o.al * RAD), y: Math.cos(o.al * RAD) }), down = (o) => ({ x: o.sx * Math.cos(o.al * RAD), y: -Math.sin(o.al * RAD) });
  // where each face meets the top, and the wheel over it, its rim in line with the string
  const nS = S0 ? nor(S0) : null, C = both ? { x: 0, y: Ht + R } : { x: nS.x * (hy - R) + (S0.sx < 0 ? 0.12 + R * 0.4 : -0.12 - R * 0.4), y: Ht + nS.y * (hy - R) + (S0.flat ? 0 : R * 0.3) };
  for (const n of ids) {
    const o = q[n], u = down(o), m = nor(o);
    if (o.hang) { o.x = C.x + o.sx * R; if (!both) { const gap = o.L / 2 + 0.12; o.x = C.x + o.sx * R; o.gap = gap; } o.y0 = lift - o.lo; o.P = (t) => ({ x: o.x, y: o.y0 + f.towards[n](clamp(t, 0, tMax)) * k }); }
    else { const s0 = Math.max(run, o.hi) + o.L / 2 + 0.35, foot = { x: 0, y: Ht }; o.s0 = s0; o.end = o.flat ? s0 - o.lo + o.L / 2 + 0.7 : Ht / Math.sin(o.al * RAD); o.P = (t) => { const s = s0 - f.towards[n](clamp(t, 0, tMax)) * k; return { x: foot.x + u.x * s, y: foot.y + u.y * s }; }; }
    o.u = u; o.m = m;
  }
  // (what hangs beside a deck hangs clear of it: the wheel is held out on an arm by half its width)
  if (!both) { const hung = q[S0.n === 'A' ? 'B' : 'A']; if (hung.hang) { const out = hung.sx * Math.max(0, hung.L / 2 + 0.1 - Math.abs(C.x + hung.sx * R)); C.x += out; hung.x += out; } }
  const V = (n, t) => { const o = q[n], v = f.speedOf[n](t); return { x: -o.u.x * v, y: -o.u.y * v }; }, mid = (o, t) => { const p = o.P(t); return { x: p.x + o.m.x * o.h * 0.5 * (o.hang ? 0 : 1), y: p.y + (o.hang ? o.h / 2 : o.m.y * o.h * 0.5) }; };
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1), bodies = ids.map((n, i) => mover(n, q[n].noun ? cap(q[n].noun) : n, tMax, (t) => q[n].P(t), (t) => V(n, t), { kg: f[n].m, second: i === 1, noPath: true, size: { lift: q[n].h / 2, r: q[n].L / 2, top: q[n].h } }));
  const top = both ? C.y + R + 0.35 : C.y + Math.max(R + 0.2, hy), pts = [{ x: C.x, y: top }, ...ids.flatMap((n) => over((t) => q[n].P(t))).flatMap((p) => [p])], wide = Math.max(q.A.L, q.B.L) / 2;
  const box = { xLo: Math.min(...pts.map((p) => p.x)) - wide - 0.4, xHi: Math.max(...pts.map((p) => p.x)) + wide + 0.4, yLo: 0, yHi: Math.max(...ids.map((n) => Math.max(...over((t) => q[n].P(t).y)) + q[n].h), top) + 0.15 };
  const small = top < 2.3, room = small && !snow, legs = both ? Math.max(2 * R, q.A.L / 2 + q.B.L / 2 + R) + 0.35 : 0; if (both) { box.xLo = Math.min(box.xLo, -legs - 0.2); box.xHi = Math.max(box.xHi, legs + 0.2); }
  return like('pulley', tMax, bodies, {
    backdrop: room ? 'room' : 'field', mood: 'day', ruler: false, ink: { text: '#1f1a14', halo: 'rgba(255,251,244,0.94)' }, box, ...(room ? { room: { x0: box.xLo - 2.2, x1: box.xHi + 2.2 } } : {}),
    cam: { fit: true, frame: 1.36, yaw: both ? 16 : S0.sx < 0 ? -20 : 20, pitch: 7, fov: 40, lookY: 0.5, lim: 70 },
    build(c) {
      const { P: K, THREE } = c, wood = K.M.darkWood, oak = K.M.oak, beam = (a, b, r, m = wood) => { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), g = K.rounded(r, d.length(), r, r * 0.12, m); g.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); c.add(g); return g; };
      const wheel = K.pulley(R); wheel.o.position.set(C.x, C.y, 0); c.add(wheel.o);
      const lead = f.up || 'A'; c.live((t) => { wheel.wheel.rotation.z = (lead === 'A' ? 1 : -1) * f.towards[lead](clamp(t, 0, tMax)) * k / R; });
      if (!room) c.add(K.country(0, Math.max(18, (box.xHi - box.xLo) * 1.6), { back: Math.max(9, top * 2), trees: 30, seed: 7 }));
      if (both) {
        // a headframe: two splayed frames, a beam between them, the wheel slung under it
        const z = clamp(legs * 0.42, 0.3, 1), th = clamp(top * 0.035, 0.06, 0.2), yb = C.y + R * 1.9 + 0.08;
        for (const s of [-1, 1]) { for (const zz of [-1, 1]) beam([s * legs, 0, zz * z], [s * legs, yb, zz * z * 0.12], th); beam([s * legs, yb * 0.42, -z * 0.62], [s * legs, yb * 0.42, z * 0.62], th * 0.7); }
        beam([-legs - 0.15, yb, 0], [legs + 0.15, yb, 0], th * 1.3); for (const s of [-1, 1]) beam([s * legs, yb - Math.min(0.9, yb * 0.25), 0], [s * (legs - Math.min(0.9, legs * 0.35)), yb, 0], th * 0.7);
        beam([0, C.y + R * 1.2, 0], [0, yb, 0], th * 0.45, K.M.iron);
      } else {
        for (const n of ids) {
          const o = q[n]; if (o.hang) continue; const zw = clamp(Math.max(o.h, o.L * 0.55) * 1.1, 0.7, 2.6);
          if (o.flat) {
            // a deck of boards on posts, braced: as high as the drop needs
            const x0 = 0, x1 = o.sx * o.end, xa = Math.min(x0, x1), xb = Math.max(x0, x1), w = xb - xa, slab = K.rounded(w, 0.09, zw, 0.015, oak), bay = Math.max(2, Math.round(w / 2.2) + 1); slab.position.set((xa + xb) / 2, Ht - 0.045, 0); c.add(slab);
            for (let i = 0; i < bay; i++) for (const zz of [-1, 1]) beam([xa + 0.12 + (i / (bay - 1)) * (w - 0.24), 0, zz * (zw / 2 - 0.1)], [xa + 0.12 + (i / (bay - 1)) * (w - 0.24), Ht - 0.09, zz * (zw / 2 - 0.1)], 0.11);
            for (const zz of [-1, 1]) { beam([xa + 0.1, Ht - 0.17, zz * (zw / 2 - 0.1)], [xb - 0.1, Ht - 0.17, zz * (zw / 2 - 0.1)], 0.13); if (Ht > 1.3) for (let i = 0; i + 1 < bay; i++) { const a = xa + 0.12 + (i / (bay - 1)) * (w - 0.24), b = xa + 0.12 + ((i + 1) / (bay - 1)) * (w - 0.24); beam([a, 0.15, zz * (zw / 2 - 0.1)], [b, Ht - 0.25, zz * (zw / 2 - 0.1)], 0.06); } }
          } else {
            const w = K.wedge(o.end, o.al, zw, -o.sx, snow ? K.matt(0xeef3f7, { roughness: 0.9 }) : room ? null : K.M.concrete); w.position.set(o.sx * Ht / Math.tan(o.al * RAD), 0, 0); c.add(w);
          }
        }
        // the wheel's bracket, back to the top of the face
        for (const z of [-1, 1]) beam([0 + S0.sx * 0.22, Ht - 0.05, z * R * 0.5], [C.x, C.y, z * R * 0.5], clamp(R * 0.3, 0.03, 0.06), K.M.iron);
      }
      const cords = {}, thick = clamp(top * 0.0045, 0.006, 0.02);
      for (const n of ids) {
        const o = q[n], fg = o.noun ? who.figure(c, o.noun, { kg: o.p.m, scale: o.s, second: n === 'B' }) : null, g = new THREE.Group(); let L = o.L, h = o.h;
        if (fg) { g.add(fg.o); L = fg.L; h = fg.h; if (!o.hang && o.sx > 0 && !fg.person) fg.o.rotation.y = Math.PI; }
        else { const b = o.hang ? K.slotted(o.p.m, 1.3) : K.block(o.L, o.h, o.L, 'wood'); if (o.hang) b.scale.setScalar(o.h / b.userData.height); g.add(b); }
        g.rotation.z = o.hang || o.flat ? 0 : (o.sx < 0 ? 1 : -1) * o.al * RAD; c.add(g); cords[n] = K.cord(thick); c.add(cords[n].o);
        // (something long is slung from a ring by two ropes; a small thing and a person are simply tied on)
        const sling = o.hang && fg && !fg.person && L > 0.45, ring = h + (sling ? Math.min(0.5, L * 0.3) : 0), sl = sling ? [-1, 1].map((s) => { const cd = K.cord(thick * 0.8); cd.set({ x: s * L * 0.32, y: h * 0.86 }, { x: 0, y: ring }); g.add(cd.o); return cd; }) : null; void sl;
        c.live((t, done, now) => {
          const p = o.P(t); g.position.set(p.x, p.y, 0);
          if (fg?.person) fg.live(o.hang ? { act: 'stand', now, pose: { sN: 3.0, sF: 3.0, eN: 0.12, eF: 0.12, aN: 0.04, aF: 0.04, hN: 0.12, hF: -0.1, kN: 0.3, kF: 0.25, lean: 0 } } : { act: 'stand', now }); else fg?.live?.({ now }); fg?.step?.(o.hang ? 0 : p.x);
          const slack = f.taut && !f.taut(t) && n === f.up ? 0.15 : 0;
          if (o.hang) cords[n].set({ x: o.x, y: C.y }, { x: p.x, y: p.y + (fg?.person ? h * 1.13 : ring) }, slack);
          else { const a = { x: p.x + o.m.x * hy - o.u.x * L * 0.46, y: p.y + o.m.y * hy - o.u.y * L * 0.46 }; cords[n].set({ x: C.x + o.m.x * R, y: C.y + o.m.y * R }, a, slack); }
        });
      }
      const rim = K.mesh(new THREE.TorusGeometry(R * 0.86, thick, 6, 32, Math.PI), K.M.cord); rim.position.set(C.x, C.y, 0); c.add(rim);
    },
    forces(t) {
      const F = f.forces?.(t); if (!F) return []; const big = Math.max(f.A.W || 0, f.B.W || 0, 1e-6), u = clamp((box.yHi - box.yLo) * 0.24, 0.3, 1.5) / big, out = [], len = (x) => Math.max(0.28 * big * u, x * u);
      for (const n of ids) {
        const o = q[n], m = mid(o, t), z = Math.min(0.5, o.h * 0.4 + 0.1);
        if (F[n].T > 1e-6) out.push(force(o.hang ? o.x : m.x - o.u.x * o.L * 0.5, o.hang ? o.P(t).y + o.h : m.y - o.u.y * o.L * 0.5, -o.u.x, -o.u.y, len(F[n].T), `Tension ${N(F[n].T)}`, z));
        out.push(force(m.x, m.y, 0, -1, len(F[n].W), `Weight ${N(F[n].W)}`, z)); if (!o.hang && F[n].R > 1e-6) out.push(force(m.x, m.y, o.m.x, o.m.y, len(F[n].R), `Reaction ${N(F[n].R)}`, z));
      }
      return out;
    },
  });
}
