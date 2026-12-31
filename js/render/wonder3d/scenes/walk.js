// walk.js — pop the balloon: a car drives along a plank that rolls freely, and it rolls away under it.
import { smooth, mix } from '../stage.js';
import { POST, pinUp } from '../../wonder2d/walk.js';

export function walk(K) {
  const { THREE, M, mesh, at } = K, group = new THREE.Group();
  const car = new THREE.Group(), deck = K.prop('trolley'), DECK = 0.235, wheels = []; car.add(deck); for (const x of [-1.6, 1.6]) for (const z of [-0.46, 0.46]) { const w = K.prop('wheel'); w.position.set(x, 0.095, z); car.add(w); wheels.push(w); } group.add(car);
  const kart = new THREE.Group(), tyres = []; kart.add(K.prop('racer')); for (const x of [-0.25, 0.22]) for (const z of [-0.16, 0.16]) { const w = K.prop('racewheel'); w.position.set(x, 0.095, z); kart.add(w); tyres.push(w); } kart.position.y = DECK; group.add(kart);
  // what holds it back: a post at the end of the plank with two rings, a brass block, and the red-headed pin the string lifts out
  const hold = new THREE.Group(), cyl = (r, h, m) => mesh(new THREE.CylinderGeometry(r, r, h, 18), m), zp = -0.10; hold.position.y = DECK; group.add(hold);
  hold.add(at(cyl(0.017, POST.up + 0.06, M.dark), POST.pin, (POST.up + 0.06) / 2, zp), at(cyl(0.055, 0.018, M.dark), POST.pin, 0.009, zp), at(mesh(new THREE.SphereGeometry(0.026, 24, 16), M.brass), POST.pin, POST.up + 0.075, zp));
  { const a = K.rod(0.011, M.dark), b = K.rod(0.011, M.dark); K.span(a, [POST.pin, POST.up + 0.035, zp], [POST.pin, POST.up + 0.035, 0.012]); K.span(b, [POST.pin, POST.up + 0.035, 0], [POST.end - 0.01, POST.up + 0.035, 0]); hold.add(a, b); } for (const x of [POST.pin, POST.end]) hold.add(at(mesh(new THREE.TorusGeometry(0.017, 0.005, 12, 28), M.brass), x, POST.up + 0.008, 0));
  hold.add(at(mesh(new THREE.BoxGeometry(0.09, 0.062, 0.09), M.brass), POST.pin, 0.031, 0)); const pin = new THREE.Group(); pin.add(at(cyl(0.010, 0.13, M.steel), 0, 0.10, 0), at(cyl(0.021, 0.026, M.red), 0, 0.158, 0)); pin.position.x = POST.pin; hold.add(pin);
  const tow = K.rod(0.0075, M.steel); K.span(tow, [POST.pin + 0.012, 0.095, 0], [-0.36, 0.115, 0]); const towG = new THREE.Group(); towG.add(tow, at(mesh(new THREE.TorusGeometry(0.018, 0.006, 12, 26).rotateX(Math.PI / 2), M.steel), POST.pin, 0.095, 0)); kart.add(towG);
  // the balloon, held by its neck from behind; and, once it has been popped, what is left of it
  const post = K.prop('balloonpost'), PIN = DECK + 0.167, BR = 0.155, skin = new THREE.MeshPhysicalMaterial({ color: 0xffc21a, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, emissive: 0x7a4a00, emissiveIntensity: 0.35, envMapIntensity: 1.5 }), balloon = mesh(new THREE.LatheGeometry(Array.from({ length: 33 }, (_, i) => { const a = (Math.PI * i) / 32, y = -Math.cos(a); return new THREE.Vector2(Math.max(0.0001, BR * Math.sin(a) * (1 + 0.10 * y - 0.05 * (1 - y * y))), y * BR * (y < 0 ? 1.28 : 1)); }), 56).rotateX(Math.PI / 2), skin); group.add(post, balloon);
  const rag = new THREE.MeshStandardMaterial({ color: 0xffc21a, roughness: 0.4, side: THREE.DoubleSide }), rags = Array.from({ length: 22 }, (_, i) => { const a = i * 2.399, u = 1 - (2 * (i + 0.5)) / 22, r = Math.sqrt(1 - u * u), q = mesh(new THREE.SphereGeometry(BR, 8, 6, a, 0.55 + 0.25 * (i % 3), 0.9, 0.5), rag); q.geometry.center(); q.userData = { d: [r * Math.cos(a), u, r * Math.sin(a)], w: [i * 1.7 % 9 - 4, i * 2.9 % 9 - 4, i * 4.1 % 9 - 4], v: 1.6 + 0.5 * (i % 4) }; group.add(q); return q; });
  // where the two balance: a brass plumb line's point on the floor, on its own low stand, which never moves
  const mark = new THREE.Group(); mark.add(at(mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.016, 40), M.dark), 0, 0.008, 0), at(mesh(new THREE.ConeGeometry(0.045, 0.15, 32), M.brass), 0, 0.09, 0)); mark.position.z = 0.98; group.add(mark);
  const stick = new THREE.Group(); for (let i = 0; i < 9; i++) stick.add(at(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.25, 18), i % 2 ? M.white : M.red), 0, 0.125 + i * 0.25, 0)); stick.add(at(mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.04, 36), M.dark), 0, 0.02, 0)); stick.position.z = -0.80; group.add(stick);
  // chalk ticks on the floor each half metre from where they started
  const chalk = new THREE.MeshStandardMaterial({ color: 0xf6f2e6, roughness: 1, transparent: true, opacity: 0.85, polygonOffset: true, polygonOffsetFactor: -2 }), ticks = new THREE.Group(); group.add(ticks); let laid = null;
  // tape on the floor round where the trolley began, and where they stood
  const tape = new THREE.MeshStandardMaterial({ color: 0x3ecbb6, roughness: 0.8, transparent: true, opacity: 0.5, polygonOffset: true, polygonOffsetFactor: -3 }), began = new THREE.Group(); group.add(began); { const strip = (w, d, x, z) => { const q = mesh(new THREE.PlaneGeometry(w, d), tape, false); q.rotation.x = -Math.PI / 2; q.position.set(x, 0.0025, z); began.add(q); }; for (const s of [-1, 1]) { strip(0.05, 1.16, s * 2.18, 0); for (const z of [-0.60, 0.60]) for (let i = 0; i < 5; i++) strip(0.52, 0.05, -1.76 + i * 0.88, z); } }
  function update(f, t, o) {
    if (laid !== f.x0) { laid = f.x0; for (let i = 0; i <= 6; i++) { const k = mesh(new THREE.PlaneGeometry(0.012, i % 2 ? 0.09 : 0.17), chalk, false); k.rotation.x = -Math.PI / 2; k.position.set(f.x0 + i * 0.5, 0.002, 0.74); ticks.add(k); } }
    const go = o.armed ? 0 : t, cx = f.xc0 + f.car(go), px = f.x0 + f.you(go), B = f.bellAt + BR;
    car.position.x = cx; for (const w of wheels) w.rotation.z = -f.car(go) / 0.095; mark.position.x = stick.position.x = f.com; began.position.x = f.xc0; ticks.visible = !!o.armed;
    // it sits back as it pulls away, and dips as it brakes
    hold.position.x = f.x0 + f.car(go); pin.position.y = pinUp(o.armed ? o.tug || 0 : 1, go, o.armed);
    kart.position.x = px; for (const w of tyres) w.rotation.z = -f.s(go) / 0.095; kart.rotation.z = f.accel(go).x * 0.012;
    const gone = go - f.popAt; post.position.x = B; balloon.position.set(B, PIN, 0); balloon.visible = !(gone > 0); balloon.rotation.y = 0.05 * Math.sin((o.now || 0) / 900); balloon.scale.setScalar(1 - 0.05 * smooth(-gone, 0.05, 0));
    for (const q of rags) { q.visible = gone > 0; if (!q.visible) continue; const { d, w, v } = q.userData, k = (1 - Math.exp(-3.2 * gone)) / 3.2, fall = Math.min(gone, 1.4), y = PIN + d[1] * (0.10 + v * k) + 0.5 * k - 1.6 * fall * fall * 0.55; q.position.set(B + d[0] * (0.10 + v * k), Math.max(y, 0.012), d[2] * (0.10 + v * k)); const c = y > 0.012 ? gone : 0.9; q.rotation.set(w[0] * c, w[1] * c, w[2] * c); }
  }
  const camera = (f, t, o) => { const a = { pos: [0.55, 1.35, 5.3], at: [-0.16, 0.64, 0], fov: 38, reach: 4 }, b = { pos: [0.10, 1.35, 5.6], at: [-0.42, 0.62, 0], fov: 38, reach: 4 }, u = o.wide === true || o.armed ? 0 : smooth(t, 0.4, f.walked); return { ...a, pos: mix(a.pos, b.pos, u), at: mix(a.at, b.at, u) }; };
  return { group, update, camera };
}
