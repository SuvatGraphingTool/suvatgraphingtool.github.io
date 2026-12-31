// rope.js — one hand holds a piano: it hangs from the roof on a rope that comes down, goes round an oak post, and ends in a hand.
import { clamp, smooth, mix } from '../stage.js';
import { cord } from './cord.js';
import { ROPE_PLAN as G } from '../../wonder2d/rope.js';

export function rope(K) {
  const { THREE, M, mesh, at, span } = K, group = new THREE.Group(), who = K.person({ look: 'a' }); 
  const { PX, DX, DY, r, RAD, UP, BEAM, MAT, ux, uy, TX, TY, HX, HY, BX, BY, AT } = G, PITCH = 0.066, YAW = 0.62, PZ = 0.55;
  // the bollard, and whoever holds the rope that comes off it, are turned a little, so that its turns can be counted: said below as if it faced us, and put so here
  const about = new THREE.Group(), rig = new THREE.Group(); about.position.x = DX; about.rotation.y = YAW; rig.position.x = -DX; about.add(rig); group.add(about); const cw = Math.cos(YAW), sw = Math.sin(YAW), out = ([x, y, z]) => [DX + (x - DX) * cw + z * sw, y, -(x - DX) * sw + z * cw], into = ([x, y, z]) => [DX + (x - DX) * cw - z * sw, y, (x - DX) * sw + z * cw];
  const piano = K.prop('piano'), post = K.prop('post'), stand = K.prop('lever'), arm = K.prop('lever_arm'); piano.position.set(PX, 0, PZ); post.position.set(DX, DY, 0); group.add(piano); rig.add(who.group, post, stand, arm);
  const LV = [1.36, 0.46]; stand.position.set(LV[0], 0, LV[1]); arm.position.set(LV[0], 0.32, LV[1]);
  const { seg, put } = cord(K, group, r), { lay, seg: seg2, hang, coil } = cord(K, rig, r), parts = [seg(), seg(), seg2()], tail = hang(9);
  let wound = null, turns = -1; const wind = (n) => {
    if (n === turns) return; turns = n; if (wound) { rig.remove(wound); wound.geometry.dispose(); }
    if (!n) { wound = null; return; }
    // on where the rope first touches, and off at the same place, whole turns on
    const A = 2 * Math.PI * n, steps = Math.max(12, Math.round(A * 9)), P = []; for (let i = 0; i <= steps; i++) { const b = (A * i) / steps, q = AT + b; P.push(new THREE.Vector3(DX + RAD * Math.cos(q), DY + RAD * Math.sin(q), PITCH * n * 0.5 - PITCH * (b / (2 * Math.PI)))); }
    wound = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), steps * 2, r, 10), lay(1)); { const t = wound.material.map; t.repeat.set((A * RAD) / 0.075, 1); t.rotation = 0; } rig.add(wound);
  };
  // the pulley block under the roof beam
  const pa = new THREE.Group(); { pa.add(at(mesh(new THREE.BoxGeometry(0.05, 0.40, 0.10), M.dark), 0, 0.13, 0)); const w = mesh(new THREE.TorusGeometry(0.125, 0.024, 14, 44), M.brass), c = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 40), M.dark); c.rotation.x = Math.PI / 2; const sheave = new THREE.Group(); sheave.add(w, c); for (let i = 0; i < 5; i++) { const h = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.036, 16), M.steel); h.rotation.x = Math.PI / 2; h.position.set(0.075 * Math.cos(i * 1.257), 0.075 * Math.sin(i * 1.257), 0); sheave.add(h); } pa.add(sheave); pa.userData.wheel = sheave; pa.add(at(mesh(new THREE.CylinderGeometry(0.016, 0.016, BEAM - UP - 0.30, 12), M.steel), 0, 0.30 + (BEAM - UP - 0.30) / 2, 0)); } pa.position.set(PX + 0.14, UP, PZ); group.add(pa);
  // the catch: a steel stay from the roof, hooked in the ring until the lever is pulled; the crash mat; the slack at her feet
  const stay = mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 10), M.steel), hook = mesh(new THREE.TorusGeometry(0.034, 0.010, 10, 24, 4.6), M.red); group.add(stay, hook);
  const mat = mesh(roundBox(THREE, 2.05, MAT, 1.35, 0.07), new THREE.MeshStandardMaterial({ color: 0x23508f, roughness: 0.72 })); mat.position.set(PX, MAT / 2, PZ); group.add(mat); for (const z of [-0.45, 0.45]) { const b = mesh(new THREE.BoxGeometry(2.062, MAT * 0.86, 0.06), new THREE.MeshStandardMaterial({ color: 0xf0ead8, roughness: 0.8 })); b.position.set(PX, MAT / 2 + 0.004, PZ + z); b.scale.y = 1.17; group.add(b); }
  coil(1.62, -0.42);

  let grab = [HX, HY, 0];
  function update(f, t, o) {
    wind(f.turns); const go = o.armed ? 0 : t, y = MAT + f.y(go), on = smooth(go, 0.25, f.free), swing = f.holds ? 0.012 * Math.sin(go * 1.9) * on * Math.exp(-go * 0.25) : 0, sink = !f.holds && go > f.land ? 0.05 * Math.exp(-(go - f.land) * 5) * Math.cos((go - f.land) * 16) : 0;
    piano.position.set(PX + swing * 3, y + sink * 0.4, PZ); piano.rotation.z = swing; mat.scale.y = 1 - (go >= f.land ? 0.16 - sink : 0); mat.position.y = (MAT * mat.scale.y) / 2; if (go >= f.land) piano.position.y = MAT * mat.scale.y;
    const ring = [piano.position.x - Math.sin(swing) * 2.0, piano.position.y + 2.075, PZ], slip = f.slip(go), run = slip / 0.075;
    // her hands: one has the rope, the other the lever, and then her hip
    const pull = smooth(go, 0.02, 0.30), rest = smooth(go, 0.9, 1.7), fast = !f.holds && f.a > 3, lost = fast ? smooth(go, f.free + 0.10, f.free + 0.34) : f.holds ? 0 : smooth(go, f.land - 0.05, f.land + 0.35), strain = f.holds ? 0 : smooth(go, 0.3, 0.7) * (1 - lost);
    // letting it down, the hand goes with the rope a little way and the rope then runs through it
    const pay = f.holds ? smooth(go, 1.3, 1.9) * (1 - smooth(go, 3.5, 4.1)) : 0, haul = f.holds ? smooth(go, 0.2, f.free) * 0.05 * (1 - pay) - 0.10 * pay : 0, dance = strain * 0.05 * Math.sin(go * 23), G = [HX + ux * haul + dance * 0.5, HY + uy * haul + 0.02 * strain, 0]; grab = G;
    const th = mix(0.42, -0.42, pull); arm.rotation.z = -th; const tip = [LV[0] + Math.sin(th) * 0.70, 0.32 + Math.cos(th) * 0.70, LV[1]];
    const X = HX + 0.50 + 0.10 * strain, hip = [X - 0.02, 1.02, 0.27], free = f.holds ? hip : mix(hip, [X - 0.30, 1.40, 0.30], fast ? 1 : 0.2), left = rest > 0 || go > 0.9 ? mix(tip, free, rest) : tip;
    const up = [X - 0.34, 1.52, -0.24];
    who.pose({ at: [X, 0, 0.02], yaw: -Math.PI / 2, now: o.now, lean: 0.10 - 0.10 * pull - 0.20 * strain - 0.10 * lost, twist: mix(-0.30, 0, rest), hips: { y: -0.015 - 0.10 * strain, z: -0.05 * strain }, look: into(f.holds && go > 4.0 ? [0.2, 1.6, 6] : [PX, clamp(y + 0.9, 0.6, 2.4), PZ]),
      hand: { R: { at: mix([G[0], G[1] + 0.03, G[2]], up, lost), ...(lost < 0.5 ? { fist: true, dir: [-0.12, -0.05, 0.99], back: [-uy, ux, 0], pole: [-0.6, -1, -0.5] } : { pole: [-0.5, -1, -0.3] }) }, L: { at: lost > 0.05 && fast ? mix(left, [X - 0.34, 1.50, 0.26], lost) : left, ...(rest < 0.12 && lost <= 0.05 ? { fist: true, dir: [-1, 0, 0], back: [0, 0, 1] } : {}), pole: mix([0.7, -0.7, -0.4], [1, 0.1, -0.7], f.holds ? rest : 0) } }, feet: { L: [0.13, 0, 0.12, 0.25], R: [-0.13, 0, -0.10 - 0.04 * strain, -0.15] } });
    // the rope, end to end: up from the piano, over the block, straight down to the bollard, round it, and to the hand
    const loose = lost * (fast ? 1 : 0.6), hand = mix(G, [HX - 0.18, 0.05, 0.05], loose), zIn = PITCH * 0.5 * f.turns, on0 = out([TX, TY, zIn]), plan = Math.atan2(PZ - on0[2], on0[0] - PX); pa.rotation.y = plan;
    put(parts[0], ring, [PX, UP, PZ]); put(parts[1], [PX + 0.14 * Math.cos(plan) + 0.14 * uy * -1 * Math.cos(plan), UP + 0.14 * ux, PZ - (0.14 + 0.14 * -uy) * Math.sin(plan)], on0); put(parts[2], [TX, TY, -zIn], hand);
    tail(hand, [hand[0] + 0.16, 0.30, -0.16], [1.62, 0.03, -0.34]);
    for (const [q, k] of [[parts[0], 1], [parts[1], -1], [parts[2], -1]]) q.material.map.offset.y = k * run; if (wound) wound.material.map.offset.x = -run; pa.userData.wheel.rotation.z = -slip / 0.14;
    const gone = smooth(go, 0.22, 0.75); hook.position.set(ring[0] + 0.10 * gone, 0, PZ + 0.03); hook.position.y = MAT + f.drop + 2.075 + 0.10 + gone * 3; hook.rotation.z = -0.9 - gone * 1.4; span(stay, [hook.position.x, hook.position.y + 0.03, PZ + 0.03], [PX + 0.02, BEAM, PZ + 0.03]); stay.visible = hook.visible = gone < 0.98;
  }
  const camera = (f, t, o) => { const wide = { pos: [-0.55, 1.85, 8.3], at: [-0.12, 2.18, 0], fov: 41, reach: 4.4 }, u = o.wide === true || o.armed ? 0 : smooth(t, 0.9, 3.0) * (f.holds ? 1 : 0.3), near = { pos: [-0.75, 1.75, 6.9], at: [-0.22, 1.86, 0] }; return { ...wide, pos: mix(wide.pos, near.pos, u), at: mix(wide.at, near.at, u) }; };
  return { group, update, camera, who, grip: () => { const p = out(grab); return { x: p[0], y: p[1], z: p[2] }; }, hand: () => out([HX, HY, 0]) };
}
/** A box with rounded edges (a crash mat). */
function roundBox(THREE, w, h, d, r) {
  const s = new THREE.Shape(), a = w / 2 - r, b = d / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2);
  const e = 0.035; return new THREE.ExtrudeGeometry(s, { depth: h - 2 * e, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelOffset: -e, bevelSegments: 5, curveSegments: 8 }).translate(0, 0, -(h - 2 * e) / 2).rotateX(-Math.PI / 2);
}
