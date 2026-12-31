// walk.js — walk to the bell: someone walks along a trolley that rolls freely, and it rolls away under them.
import { clamp, smooth, mix } from '../stage.js';

export function walk(K) {
  const { THREE, M, mesh, at } = K, group = new THREE.Group(), who = K.person({ look: 'c' }); group.add(who.group);
  const car = new THREE.Group(), deck = K.prop('trolley'), DECK = 0.235, wheels = []; car.add(deck); for (const x of [-1.6, 1.6]) for (const z of [-0.46, 0.46]) { const w = K.prop('wheel'); w.position.set(x, 0.095, z); car.add(w); wheels.push(w); } group.add(car);
  const bell = K.prop('bell'); group.add(bell);
  // where the two balance: a brass plumb line's point on the floor, on its own low stand, which never moves
  const mark = new THREE.Group(); mark.add(at(mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.016, 40), M.dark), 0, 0.008, 0), at(mesh(new THREE.ConeGeometry(0.045, 0.15, 32), M.brass), 0, 0.09, 0)); mark.position.z = 0.98; group.add(mark);
  const stick = new THREE.Group(); for (let i = 0; i < 9; i++) stick.add(at(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.25, 18), i % 2 ? M.white : M.red), 0, 0.125 + i * 0.25, 0)); stick.add(at(mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.04, 36), M.dark), 0, 0.02, 0)); stick.position.z = -0.80; group.add(stick);
  // chalk ticks on the floor each half metre from where they started
  const chalk = new THREE.MeshStandardMaterial({ color: 0xf6f2e6, roughness: 1, transparent: true, opacity: 0.85, polygonOffset: true, polygonOffsetFactor: -2 }), ticks = new THREE.Group(); group.add(ticks); let laid = null;
  // tape on the floor round where the trolley began, and where they stood
  const tape = new THREE.MeshStandardMaterial({ color: 0x3ecbb6, roughness: 0.8, transparent: true, opacity: 0.5, polygonOffset: true, polygonOffsetFactor: -3 }), began = new THREE.Group(); group.add(began); { const strip = (w, d, x, z) => { const q = mesh(new THREE.PlaneGeometry(w, d), tape, false); q.rotation.x = -Math.PI / 2; q.position.set(x, 0.0025, z); began.add(q); }; for (const s of [-1, 1]) { strip(0.05, 1.16, s * 2.18, 0); for (const z of [-0.60, 0.60]) for (let i = 0; i < 5; i++) strip(0.52, 0.05, -1.76 + i * 0.88, z); } }
  // a pennant on the deck, where they mean to walk to: it is what the student moves
  const flag = new THREE.Group(); { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(-0.24, -0.075); sh.lineTo(0, -0.15); sh.closePath(); flag.add(at(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.52, 12), M.brass), 0, 0.26, 0), at(mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.014, 28), M.dark), 0, 0.007, 0), at(mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.006, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0xe2331f, roughness: 0.6, side: THREE.DoubleSide })), 0, 0.515, -0.003)); } flag.position.y = DECK; flag.position.z = 0.42; group.add(flag);
  const STEP = 0.62;
  /** Where a foot is along the deck when they have walked s: planted for half of each stride, carried over in the other. */
  const foot = (s, off, D) => { const q = s / (2 * STEP) + off, n = Math.floor(q), u = q - n, plant = (k) => clamp((k - off) * 2 * STEP + STEP * 0.5, off ? -0.16 : 0.10, D + (off ? 0.12 : 0.16)); const m = smooth(u, 0.5, 1); return { x: mix(plant(n), plant(n + 1), m), up: Math.sin(Math.PI * clamp((u - 0.5) / 0.5, 0, 1)) * 0.085 * (plant(n + 1) - plant(n) > 0.05 ? 1 : 0.2), tilt: u > 0.5 ? 0.5 * Math.sin(Math.PI * 2 * (u - 0.5)) : 0 }; };
  function update(f, t, o) {
    if (laid !== f.x0) { laid = f.x0; for (let i = 0; i <= 6; i++) { const k = mesh(new THREE.PlaneGeometry(0.012, i % 2 ? 0.09 : 0.17), chalk, false); k.rotation.x = -Math.PI / 2; k.position.set(f.x0 + i * 0.5, 0.002, 0.74); ticks.add(k); } }
    const go = o.armed ? 0 : t, s = f.s(go), v = f.ds(go), cx = f.xc0 + f.car(go), px = f.x0 + f.you(go), D = f.d, moving = clamp(v / 0.6, 0, 1);
    car.position.x = cx; for (const w of wheels) w.rotation.z = -f.car(go) / 0.095; mark.position.x = stick.position.x = f.com; bell.position.x = f.bellAt; began.position.x = f.xc0; flag.position.x = f.x0 + f.d + f.car(go); ticks.visible = !!o.armed;
    const L = foot(s, 0, D), R = foot(s, 0.5, D), base = f.xc0 - 1.6 + f.car(go), fx = (k) => base + k.x - px;       // (the deck's own places, seen from them)
    const near = smooth(go, f.walked - 0.35, f.walked + 0.45), swing = Math.sin((s / STEP) * Math.PI) * 0.26 * moving, bob = -0.022 - 0.018 * Math.abs(Math.cos((s / STEP) * Math.PI)) * moving, ring = f.rings && go > f.walked + 0.35, hitT = go - f.walked - 0.35;
    const up = f.rings ? [f.bellAt - 0.035, 1.425 + 0.02 * Math.sin(hitT * 9) * (ring ? Math.exp(-hitT) : 0), 0.0] : [px + 0.62, 1.50, 0.02]; bell.rotation.z = ring ? 0.10 * Math.exp(-hitT * 1.2) * Math.sin(hitT * 11) : 0;
    const hr = [px + 0.05 + swing, 1.02 + Math.abs(swing) * 0.25, 0.27], hl = [px + 0.05 - swing, 1.02 + Math.abs(swing) * 0.25, -0.27];
    who.pose({ at: [px, DECK, 0], yaw: Math.PI / 2, now: o.now, lean: 0.045 * moving + 0.16 * near * (f.rings ? 0.35 : 1), twist: -swing * 0.35, hips: { y: bob - 0.02 * near, z: 0.02 * moving }, look: [f.bellAt, 1.55, 0],
      hand: { R: { at: mix(hr, up, near), pole: mix([-0.4, -0.7, -0.6], [-0.5, -1, 0], near) }, L: { at: hl, pole: [0.4, -0.7, -0.6] } },
      feet: { L: [0.085, L.up, fx(L), 0.06, L.tilt], R: [-0.085, R.up, fx(R), -0.06, R.tilt] } });
  }
  const camera = (f, t, o) => { const a = { pos: [0.95, 1.85, 6.6], at: [-0.30, 1.10, 0], fov: 38, reach: 4 }, b = { pos: [0.35, 1.75, 6.1], at: [-0.55, 1.08, 0], fov: 38, reach: 4 }, u = o.wide === true || o.armed ? 0 : smooth(t, 0.4, f.walked); return { ...a, pos: mix(a.pos, b.pos, u), at: mix(a.at, b.at, u) }; };
  return { group, update, camera, who, plane: () => ({ p: [0, DECK, 0.42], n: [0, 0, 1] }) };
}
