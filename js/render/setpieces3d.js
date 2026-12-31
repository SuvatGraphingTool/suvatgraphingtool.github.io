// setpieces3d.js — what a question names besides the thing that moves: the trebuchet or the cannon it was fired from, the
// net it lands in, the row of buses it clears, the girder it rolls along, the slide, the ice track, the boat that tows.
//
// js/scene/like3d.js reads which are named (plan.pieces); js/render/course3d.js builds them here. They stand where the
// engine's own motion says: a launcher where the flight begins and along the way it sets off, a net where it comes down.
// None of it moves anything or works anything out.

import { riverBoat } from './models3d/roadsters.js';
import { objectOf } from '../scene/objects.js';
import { makeLauncher } from './launchers3d.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

export function makePieces(X) {
  const { THREE, c, std, mesh, at, rbox, matt, paint, group, byKey, plan, groundAt, objects, tex } = X;
  const wood = () => std({ map: tex('wood', 3, 1), color: 0x9a6a3c, roughness: 0.85 }), dark = () => std({ map: tex('wood', 2, 1), color: 0x5e4028, roughness: 0.9 }), iron = std({ color: 0x3a3d42, roughness: 0.5, metalness: 0.8 }), rope = matt(0xc9b48a, { roughness: 1 });
  /** a beam from a to b, w thick */
  const beam = (g, a, b, w, m, d = w) => { const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = v.length(), q = rbox(w, L, d, Math.min(w, d) * 0.15, m); q.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); g.add(q); return q; };

  /** A trebuchet or a catapult behind what it throws: its arm comes over as the thing leaves. Built 1 = its axle's height. */
  function trebuchet({ key, by }) {
    const b = byKey[key]; if (!b) return;
    const p = b.pos(b.t0), way = b.vel(b.t0 + 1e-3).x < 0 ? -1 : 1, gy = groundAt(p.x), k = Math.max(clamp(Math.max(Math.abs(b.pos(b.tEnd).x - p.x), 20) * 0.05, 1.6, 5), (p.y - gy) / 2.4), g = group(), W = wood(), D = dark(), ax = -1.25, big = by === 'trebuchet';
    for (const z of [-0.55, 0.55]) { beam(g, [ax - 1.15, 0.09, z], [ax + 0.95, 0.09, z], 0.16, D); beam(g, [ax - 0.75, 0.12, z], [ax, 1.08, z], 0.13, W); beam(g, [ax + 0.7, 0.12, z], [ax, 1.08, z], 0.13, W); beam(g, [ax - 0.4, 0.55, z], [ax + 0.37, 0.55, z], 0.09, W); }
    for (const x of [ax - 1.05, ax + 0.85, ax - 0.35]) beam(g, [x, 0.09, -0.62], [x, 0.09, 0.62], 0.13, D);
    beam(g, [ax, 1.05, -0.68], [ax, 1.05, 0.68], 0.09, iron);
    for (const x of [ax - 0.85, ax + 0.65]) for (const z of [-0.72, 0.72]) { const w = mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.09, 26).rotateX(Math.PI / 2), D); w.position.set(x, 0.24, z); g.add(w, at(mesh(new THREE.TorusGeometry(0.235, 0.022, 8, 28), iron), x, 0.24, z), at(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 12).rotateX(Math.PI / 2), iron), x, 0.24, z)); }
    const arm = group(); arm.position.set(ax, 1.05, 0); g.add(arm);
    beam(arm, [-0.55, 0, 0], [1.75, 0, 0], 0.11, W, 0.13); for (const x of [-0.2, 0.25, 0.7, 1.15]) arm.add(at(mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 14).rotateZ(Math.PI / 2), iron), x, 0, 0));
    const box = group(rbox(0.5, 0.42, 0.46, 0.03, D), at(rbox(0.53, 0.05, 0.49, 0.01, iron), 0, 0.14, 0), at(rbox(0.53, 0.05, 0.49, 0.01, iron), 0, -0.14, 0)); if (big) g.add(box);
    const cup = mesh(new THREE.SphereGeometry(0.2, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), std({ color: 0x6b4a2c, roughness: 0.95, side: THREE.DoubleSide })); if (!big) { cup.position.set(1.72, 0.2, 0); arm.add(cup); }
    const cords = [-1, 1].map((s) => { const q = mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 6), rope); g.add(q); return [q, s]; }), pouch = mesh(new THREE.SphereGeometry(0.15, 14, 8), matt(0x7a5636)); pouch.scale.set(1.2, 0.25, 1); g.add(pouch);
    if (!big) for (const [q] of cords) q.visible = false; if (!big) pouch.visible = false;
    g.scale.set(k * way, k, k); g.position.set(p.x, gy, 0); c.add(g);
    const A = new THREE.Vector3(), B = new THREE.Vector3(), V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), lift = (p.y - gy) / k;
    c.live((t) => {
      // the arm: over the top as it leaves, then on round and rocking to rest
      const u = clamp((t - b.t0) / 0.55, 0, 3), a = 0.95 - 0.75 * ease(u) + (u > 1 ? 0.14 * Math.sin((u - 1) * 5) * Math.exp(-(u - 1) * 1.6) : 0); arm.rotation.z = a;
      if (big) box.position.set(ax - 0.55 * Math.cos(a), 1.05 - 0.55 * Math.sin(a) - 0.3, 0);
      A.set(ax + 1.75 * Math.cos(a), 1.05 + 1.75 * Math.sin(a), 0); const w = ease(u * 1.6); B.set(0.02 + (A.x + 0.95) * w, Math.max(0.06, lift) + (A.y - 0.55 - Math.max(0.06, lift)) * w, 0); pouch.position.copy(B);
      for (const [q, s] of cords) { const e = V.set(B.x + s * 0.1, B.y, s * 0.08).sub(A), L = e.length(); q.position.copy(A).addScaledVector(e, 0.5); q.scale.set(1, L, 1); q.quaternion.setFromUnitVectors(UP, e.normalize()); }
    });
  }

  /** A safety net where somebody comes down: sagging to where they land, on four braced poles. */
  function net({ x, y, r }) {
    const g = group(), up = clamp(r * 0.32, 0.5, 1.4), cord = matt(0xf2efe4, { roughness: 1 }), pole = paint(0xc8302c), pts = [], n = 14, f = (u, v) => [u * r, up * (0.25 + 0.75 * Math.max(u * u, v * v)) * Math.max(Math.abs(u), Math.abs(v)) ** 0.6, v * r * 0.75];
    for (let i = 0; i <= n; i++) for (let j = 0; j < n; j++) { const a = (i / n) * 2 - 1, p = (j / n) * 2 - 1, q = ((j + 1) / n) * 2 - 1; pts.push(...f(a, p), ...f(a, q), ...f(p, a), ...f(q, a)); }
    const m4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), N = pts.length / 6, im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.016, 0.016, 1, 5), cord, N);
    for (let i = 0; i < N; i++) { A.fromArray(pts, i * 6); B.fromArray(pts, i * 6 + 3); D.copy(B).sub(A); const L = D.length() || 1e-6; im.setMatrixAt(i, m4.compose(A.add(B).multiplyScalar(0.5), Q.setFromUnitVectors(UP, D.normalize()), S.set(r / 2.5, L, r / 2.5))); }
    im.castShadow = true; g.add(im);
    const gy = groundAt(x) - y; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const X0 = sx * r, Z0 = sz * r * 0.75; beam(g, [X0, gy, Z0], [X0, up + 0.12, Z0], 0.09, pole); beam(g, [X0 + sx * up * 0.8, gy, Z0], [X0, up, Z0], 0.03, iron); g.add(at(mesh(new THREE.SphereGeometry(0.08, 12, 8), paint(0xf2c230)), X0, up + 0.16, Z0)); }
    for (const s of [-1, 1]) { beam(g, [-r, up, s * r * 0.75], [r, up, s * r * 0.75], 0.035, rope); beam(g, [s * r, up, -r * 0.75], [s * r, up, r * 0.75], 0.035, rope); }
    g.position.set(x, y, 0); c.add(g);
  }

  /** What is jumped over, parked side by side under the flight (z: behind it, where the flight would not clear them). */
  function row({ of, xs, z }) {
    const cols = [0xc8302c, 0x2563b8, 0xe0a52a, 0x2f8a56, 0x7a4fa3]; xs.forEach((x, i) => { const v = X.vehicle(of, cols[i % cols.length]); if (!v) return; v.rotation.y = Math.PI / 2; v.position.set(x, groundAt(x), z); c.add(v); });
  }

  /** A steel girder let in flush under what goes along it: its red top flange, rivets down each side, its web below. */
  function girder({ x0, x1, y }) {
    const L = x1 - x0, xm = (x0 + x1) / 2, red = paint(0xb5342a, { roughness: 0.5 }), edge = paint(0x8f261e, { roughness: 0.55 }), W = 1.5, n = Math.min(400, Math.floor(L / 0.45)), im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 8, 6), red, n * 2), m4 = new THREE.Matrix4();
    c.add(at(rbox(L, 0.05, W, 0.01, red), xm, y - 0.024, 0)); for (const z of [-W / 2, W / 2]) c.add(at(rbox(L, 0.14, 0.05, 0.01, edge), xm, y + 0.02, z));
    for (let i = 0; i < n; i++) for (const s of [0, 1]) im.setMatrixAt(i * 2 + s, m4.makeTranslation(x0 + 0.2 + i * 0.45, y + 0.004, (s ? 1 : -1) * (W / 2 - 0.12))); c.add(im);
    for (let x = x0; x < x1; x += 1.8) beam(c, [x, y + 0.004, -W / 2 + 0.2], [x + 0.9, y + 0.004, W / 2 - 0.2], 0.012, edge, 0.05), beam(c, [x + 0.9, y + 0.004, W / 2 - 0.2], [x + 1.8, y + 0.004, -W / 2 + 0.2], 0.012, edge, 0.05);
  }

  /** A playground slide from `top` to `foot`: a steel chute between painted sides, a ladder up to its platform. */
  function slide({ top, foot, wet }) {
    const g = group(), dir = foot[0] > top[0] ? 1 : -1, L = Math.hypot(foot[0] - top[0], foot[1] - top[1]), a = Math.atan2(top[1] - foot[1], Math.abs(foot[0] - top[0])), H = top[1] - foot[1], W = 0.62, steel = std({ color: 0xc9d1d8, roughness: 0.22, metalness: 0.85 }), red = paint(0xd8322c), blue = paint(0x2563b8), yel = paint(0xf0b92a);
    const xm = (top[0] + foot[0]) / 2, ym = (top[1] + foot[1]) / 2, tilt = -dir * a;
    const bed = rbox(L, 0.03, W, 0.01, steel); bed.rotation.z = tilt; bed.position.set(xm - 0.015 * Math.sin(a) * dir, ym - 0.018, 0); g.add(bed);
    for (const z of [-W / 2, W / 2]) { const s = rbox(L + 0.1, 0.17, 0.045, 0.02, red); s.rotation.z = tilt; s.position.set(xm, ym + 0.05, z); g.add(s); }
    // (a water slide: water running down it, into a pool)
    if (wet) { const w = rbox(L, 0.012, W - 0.05, 0.004, matt(0x6fc6e4, { roughness: 0.08, clearcoat: 1 })); w.rotation.z = tilt; w.position.set(xm, ym + 0.002, 0); g.add(w); const pw = Math.max(5, L * 0.45), px0 = foot[0] + dir * (pw / 2 - 0.2); g.add(at(rbox(pw, 0.04, 6, 0.01, matt(0x57b6dc, { roughness: 0.08, clearcoat: 1 })), px0, foot[1] - 0.004, -0.8)); for (const z of [-3.95, 2.35]) g.add(at(rbox(pw + 0.6, 0.12, 0.3, 0.03, matt(0xf0ece2)), px0, foot[1] + 0.04, z)); g.add(at(rbox(0.3, 0.12, 6.6, 0.03, matt(0xf0ece2)), px0 + (dir * pw) / 2, foot[1] + 0.04, -0.8)); }
    // (the run out at its foot, level, a hand's breadth of it)
    g.add(at(rbox(0.5, 0.025, W, 0.01, steel), foot[0] + dir * 0.24, foot[1] + 0.004, 0));
    const px = top[0] - dir * 0.42; g.add(at(rbox(0.86, 0.05, W + 0.1, 0.01, blue), px, top[1] - 0.028, 0));
    for (const x of [top[0] - dir * 0.04, px - dir * 0.4]) for (const z of [-W / 2 - 0.03, W / 2 + 0.03]) beam(g, [x, foot[1], z], [x, top[1] + (x === top[0] - dir * 0.04 ? 0.75 : 0.85), z], 0.05, yel);
    for (const z of [-W / 2 - 0.03, W / 2 + 0.03]) { beam(g, [top[0] - dir * 0.04, top[1] + 0.74, z], [px - dir * 0.4, top[1] + 0.84, z], 0.045, yel); beam(g, [px - dir * 0.4, top[1], z], [px - dir * (0.4 + H * 0.32), foot[1], z], 0.045, yel); }
    const n = Math.max(3, Math.round(H / 0.26)); for (let i = 1; i < n; i++) { const u = i / n, x = px - dir * (0.4 + H * 0.32 * (1 - u)); beam(g, [x, foot[1] + H * u, -W / 2 - 0.03], [x, foot[1] + H * u, W / 2 + 0.03], 0.035, steel, 0.07); }
    { const x = (top[0] + foot[0]) / 2, y = ym - 0.05; for (const z of [-W / 2, W / 2]) beam(g, [x, foot[1], z * 1.5], [x, y, z], 0.045, yel); }
    g.add(at(rbox(L * 0.75 + 3, 0.02, 3, 0.01, matt(0x9a6b46, { roughness: 1 })), xm + dir * 0.3, foot[1] - 0.006, -0.2)); c.add(g);
  }

  /** An ice track: a blue-white channel between low curved walls, a red line down each side. */
  function iceTrack({ x0, x1, y }) {
    const L = x1 - x0, xm = (x0 + x1) / 2, ice = std({ color: 0xdcecf6, roughness: 0.12, metalness: 0.05 }), wall = std({ color: 0xf4f8fb, roughness: 0.4, side: THREE.DoubleSide }), W = 1.3;
    c.add(at(mesh(new THREE.BoxGeometry(L, 0.02, W * 2), ice, false), xm, y - 0.004, 0));
    for (const s of [-1, 1]) { const h = s > 0 ? 0.28 : 0.85, sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.3, 0.02, 0.34, h); sh.lineTo(0.6, h); sh.lineTo(0.75, 0); sh.closePath(); const q = mesh(new THREE.ExtrudeGeometry(sh, { depth: L, bevelEnabled: false, curveSegments: 10 }), wall); q.rotation.y = Math.PI / 2; q.scale.x = -s; q.position.set(x0, y, s * (W - 0.1)); c.add(q); c.add(at(mesh(new THREE.BoxGeometry(L, 0.05, 0.27), paint(0xc8302c), false), xm, y + h + 0.02, s * (W + 0.37))); }
    for (let x = Math.ceil(x0 / 10) * 10; x < x1; x += 10) c.add(at(mesh(new THREE.BoxGeometry(0.12, 0.006, W * 1.7), paint(0x3a78c8), false), x, y + 0.008, 0));
  }

  /** A helicopter hovering over somebody it winches: its cable from the door down to their harness, as long as the gap is. */
  function winch({ key, y }) {
    const b = byKey[key], spec = objectOf('helicopter'); if (!b || !spec) return;
    const m = objects.build(spec), o = group(m), line = mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 8), iron), [rx, ry, r] = spec.rotor, black = matt(0x1b1d22), rot = group(...[0, 60, 120].map((d) => { const q = rbox(r * 2, 0.04, 0.34, 0.01, black); q.rotation.y = (d * Math.PI) / 180; return q; })); rot.position.set(rx, ry, 0); m.add(rot);
    const p0 = b.pos(b.t0); o.position.set(p0.x - 2.1, y, -0.35); c.add(o); c.add(line);
    c.live((t, done, now) => {
      const p = b.pos(t), low = p.y + (b.size?.top ? b.size.top * 0.8 : 0.6), top = y + 0.9, L = Math.max(0.05, top - low); rot.rotation.y = (now || 0) / 28 + t * 9; o.position.y = y + 0.05 * Math.sin((now || 0) / 700);
      line.position.set(p.x, low + L / 2, p.z); line.scale.set(1, L, 1);
    });
  }

  /** A basketball hoop on its stand, the ring so high and facing whoever throws. */
  function hoop({ x, h, way }) {
    const k = h / 3.05, o = group(objects.build(objectOf('basketball hoop'))); o.scale.setScalar(k); o.rotation.y = (-way * Math.PI) / 2; o.position.set(x + way * 0.42 * k, groundAt(x), 0); c.add(o);
  }

  /** The boat that tows whoever is on water skis, its rope to their hands. */
  function tow({ key, gap }) {
    const b = byKey[key]; if (!b) return; const B = riverBoat(THREE, { color: 0xc8302c }), o = group(B.o), line = mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 6), rope), bar = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.45, 8).rotateX(Math.PI / 2), matt(0x1b1d22)), foam = std({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.6, depthWrite: false }); c.add(o, line, bar);
    const wash = [-1, 1].map((s) => { const q = mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), foam, false); c.add(q); return [q, s]; }), spray = mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), foam, false); c.add(spray);
    const A = new THREE.Vector3(), E = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
    c.live((t, done, now) => {
      const p = b.pos(t), way = b.pos(b.tEnd).x < b.pos(b.t0).x ? -1 : 1, k = b.vscaleAt ? b.vscaleAt(t) : 1, x = p.x + way * (gap + B.L / 2); o.position.set(x, p.y + 0.03 * Math.sin((now || 0) / 380), 0); o.rotation.y = way < 0 ? Math.PI : 0; o.rotation.z = 0.03;
      A.set(p.x + way * 0.62 * k, p.y + 1.22 * k, 0); bar.position.copy(A); E.set(x - way * B.L * 0.46, p.y + 1.0, 0).sub(A); const L = E.length(); line.position.copy(A).addScaledVector(E, 0.5); line.scale.set(1, L, 1); line.quaternion.setFromUnitVectors(UP, E.normalize());
      for (const [q, s] of wash) { q.scale.set(gap * 0.55, 1, 0.35); q.position.set(x - way * (B.L * 0.5 + gap * 0.45), p.y + 0.03, s * 1.1); q.rotation.y = -way * s * 0.12; } spray.scale.set(1.5, 1, 0.45); spray.position.set(p.x - way * 1.5, p.y + 0.035, 0);
    });
  }

  /** A pair of wings on whatever flies by them, beating: L is the body's length, at its shoulders (0, 0, 0). */
  function wings(L) {
    const g = group(), white = std({ color: 0xf8f6f0, roughness: 0.9, side: THREE.DoubleSide }), sides = [];
    for (const s of [-1, 1]) { const w = group(); for (let i = 0; i < 9; i++) { const u = i / 8, len = L * (0.62 - 0.32 * u * u), q = mesh(new THREE.SphereGeometry(1, 12, 8), white); q.scale.set(L * 0.055, L * 0.012, len / 2); q.rotation.y = s * (0.05 + u * 0.5); q.position.set(-L * 0.05 * i, 0.004 * i, (s * len) / 2); w.add(q); } const bone = mesh(new THREE.SphereGeometry(1, 14, 10), white); bone.scale.set(L * 0.07, L * 0.04, L * 0.26); bone.position.set(L * 0.02, L * 0.01, s * L * 0.24); w.add(bone); g.add(w); sides.push([w, s]); }
    c.live((t, done, now) => { const a = 0.45 + 0.5 * Math.sin((now || 0) / 210 + t * 5); for (const [w, s] of sides) w.rotation.x = -s * a; });
    return g;
  }

  const make = { trebuchet, net, row, girder, slide, iceTrack, tow, hoop, winch, launcher: makeLauncher({ THREE, c, group, byKey, groundAt, objects, plan }) };
  return { wings, build(list) { for (const q of list || []) make[q.kind]?.(q); } };
}
