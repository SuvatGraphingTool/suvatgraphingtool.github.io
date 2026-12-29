// range3d.js — Dropping vs Firing a Bullet, in three dimensions.
//
// An indoor range: polished concrete, charcoal acoustic panels down both
// walls, baffles overhead, a steel backstop far downrange. On a shooting bench
// stands ONE rig: a rifle on its rest, and under it the release rod of the 2D
// stage — the same rod, the same shelf beside the muzzle holding the second
// round, the same trigger wire and the same elastic cord with its wooden
// toggle. The student drags the cord; on the frame the rod trips, the shelf
// leaves the one round and the wire fires the other.
//
// THE RIG IS THE 2D STAGE'S RIG. Its state lives in js/render/range.js (one
// rig per flight) and moves by js/render/stringrig.js; this only draws it and
// tells range.js how a pointer on this picture maps into rig space. So the
// pull, the trip and the clock are exactly the 2D ones, and js/app.js starts
// the flight the same way.
//
// THEN THE SCREEN SPLITS. One camera rides beside the fired round down the
// range; the other watches the dropped round fall by the bench. Both cameras
// stand the same distance from their round's line, at the same height, turned
// the same way, so a height is at the same place on the screen in both halves:
// the "same height" line runs straight across the two, all the way down, and
// both rounds reach the floor on the same frame. On a narrow screen the halves
// are stacked instead.
//
// NOTHING HERE COMPUTES PHYSICS (CLAUDE.md rule 4): every position and time is
// f.pos / second.pos / f.tMax. Flash, smoke, recoil and dust are staging.
// Colour is the quantity, dashed is horizontal (rule 2); numbers are set
// through js/notation.js (rule 1); no text under 13 px (rule 3).

import * as THREE from '../../vendor/three/three.module.min.js';
import * as SR from './stringrig.js';
import * as range from './range.js';
import { rig as labRig } from './lab.js';
import { palette, cssVar, clamp, noteMover } from './util.js';
import { T, num } from '../notation.js';
import * as veil from './veil3d.js';

const RIGM = 300;            // rig px to a metre here: the 2D stage's rig (drawn at 200) made bench-sized beside a rifle
const ROD_Y = 78, REAR = -240;   // the rig's own dimensions, in its px (js/render/stringrig.js)
const ZR = 0.13;             // the plane the release rig and the dropped round stand in, on the near side (the rifle's is z = 0)
const DX = SR.DROP_DX / RIGM;
const CLIP_X = -0.6, TRIG_X = -0.66;   // the trigger wire: a clip on the rod, the rifle's trigger
const FLASHES = 10;
const RAD = Math.PI / 180;
const U = { m: T`[m]` };

let R = null, W = null, sig = '', splitAt = null, landAt = null, btn = null;
/** Where the toggle is on the screen, before the pull (for the checks in tools/ and a hint's place). */
export let toggleAt = null;

/** Can this browser draw it at all? (Asked once; where it cannot, the 2D stage is the bullet's.) */
export function can() {
  if (R) return true;
  if (R === false) return false;
  try {
    const c = document.createElement('canvas');
    const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: false, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    R = r; return true;
  } catch { R = false; return false; }
}

/* ── painted textures (nothing loaded from the network) ─────────────────── */
const texs = new Map();
function tex(name, w, h, paint, rep = [1, 1]) {
  if (!texs.has(name)) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    texs.set(name, t);
  }
  const t = texs.get(name).clone(); t.repeat.set(rep[0], rep[1]); t.needsUpdate = true; return t;
}
const rnd = (s) => () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
const concrete = (g, w, h) => {
  g.fillStyle = '#77736c'; g.fillRect(0, 0, w, h); const q = rnd(7);
  for (let i = 0; i < 9000; i++) { const v = 90 + q() * 60 | 0; g.fillStyle = `rgba(${v},${v - 3},${v - 8},${0.12 + q() * 0.2})`; g.fillRect(q() * w, q() * h, 1 + q() * 2, 1 + q() * 2); }
  for (let i = 0; i < 26; i++) { const x = q() * w, y = q() * h, r = 20 + q() * 70, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(40,36,30,0.12)'); gr.addColorStop(1, 'rgba(40,36,30,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h);    // the saw cuts between slabs
};
const felt = (g, w, h) => { g.fillStyle = '#2b2c2f'; g.fillRect(0, 0, w, h); const q = rnd(3); for (let i = 0; i < 6000; i++) { const v = 30 + q() * 30 | 0; g.fillStyle = `rgba(${v},${v},${v + 4},0.5)`; g.fillRect(q() * w, q() * h, 1, 1); } };
const wood = (g, w, h) => { g.fillStyle = '#a5754a'; g.fillRect(0, 0, w, h); const q = rnd(11); for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${70 + q() * 40 | 0},${40 + q() * 20 | 0},20,${0.18 + q() * 0.25})`; g.lineWidth = 1 + q() * 3; g.beginPath(); const y = q() * h; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + (q() - 0.5) * 14, w * 0.7, y + (q() - 0.5) * 14, w, y + (q() - 0.5) * 6); g.stroke(); } for (let y = 0; y < h; y += h / 4) { g.fillStyle = 'rgba(40,24,10,0.4)'; g.fillRect(0, y, w, 1.5); } };
const canvas3 = (g, w, h) => { g.fillStyle = '#6d6550'; g.fillRect(0, 0, w, h); const q = rnd(5); for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(0,0,0,${0.06 + q() * 0.06})`; g.fillRect(0, y, w, 1); } for (let x = 0; x < w; x += 3) { g.fillStyle = `rgba(255,255,255,${0.03 + q() * 0.04})`; g.fillRect(x, 0, 1, h); } };

const std = (o) => new THREE.MeshStandardMaterial(o);
function mesh(geo, mat, cast = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; }
const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
const box = (w, h, d, mat, cast) => mesh(new THREE.BoxGeometry(w, h, d), mat, cast);
const cyl = (r0, r1, l, mat, seg = 16) => mesh(new THREE.CylinderGeometry(r0, r1, l, seg), mat);
const alongX = (m) => { m.rotation.z = Math.PI / 2; return m; };

/** The round: a copper ogive on a brass case base, 30 mm long, along +x. */
function roundGeo() {
  const p = [[0, -0.015], [0.0045, -0.015], [0.0045, 0.002], [0.0043, 0.006], [0.0034, 0.010], [0.0018, 0.0135], [0, 0.015]].map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(p, 20); g.rotateZ(-Math.PI / 2); return g;
}

/* ── the place and the rig, built once per flight ───────────────────────── */
function build(f, second) {
  const H = f.params.h, reach = isFinite(f.range) ? f.range : f.horiz * f.tMax, L = Math.max(60, reach * 1.12 + 25);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0b0b0d);
  scene.fog = new THREE.Fog(0x0b0b0d, 18, Math.max(70, L * 0.9));
  const live = [];

  // what the metal mirrors: a dark hall with rows of strip lights
  {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x141416);
    for (let i = 0; i < 6; i++) s.add(at(new THREE.Mesh(new THREE.BoxGeometry(14, 0.4, 0.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff1dd).multiplyScalar(5) })), 0, 6, -12 + i * 5));
    s.add(at(new THREE.Mesh(new THREE.BoxGeometry(60, 0.1, 60), new THREE.MeshBasicMaterial({ color: 0x3a3835 })), 0, -3, 0));
    const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(s, 0.04).texture; pm.dispose();
  }
  scene.add(new THREE.HemisphereLight(0xb7bfcc, 0x3a342a, 0.7));
  // the bench's own lamp: warm, from above and behind the shooter, the only shadow in the room
  const key = new THREE.DirectionalLight(0xffe6c4, 2.2); key.position.set(-2.2, H + 3.2, 2.4); key.target.position.set(-0.4, H - 0.4, 0);
  key.castShadow = true; key.shadow.mapSize.set(1536, 1536); Object.assign(key.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: 0.5, far: 9 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.01;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xbcd2ff, 0.7); rim.position.set(6, H + 2, -4); scene.add(rim);
  // the lane lights, all the way down: they light the floor in pools as the camera rides past them
  const lane = new THREE.DirectionalLight(0xfff4e6, 0.9); lane.position.set(2, 6, 3); scene.add(lane);
  // the strobe: a white point light that follows the fired round, fired ten times in the flight
  const strobe = new THREE.PointLight(0xf3f6ff, 0, 9, 1.6); scene.add(strobe);
  const strobe2 = new THREE.PointLight(0xf3f6ff, 0, 7, 1.6); strobe2.position.set(DX + 0.6, H + 0.8, ZR + 1.2); scene.add(strobe2);

  // the floor: polished concrete slabs, a painted firing line, lane lines, distance marks every 10 m
  const floorMat = std({ map: tex('concrete', 512, 512, concrete, [L / 4, 2.5]), roughness: 0.38, metalness: 0.05, envMapIntensity: 0.9 });
  const floor = mesh(new THREE.PlaneGeometry(L + 12, 8), floorMat, false); floor.rotation.x = -Math.PI / 2; floor.position.set(L / 2 - 6, 0, 0); scene.add(floor);
  const paint = std({ color: 0xd9b24a, roughness: 0.55 }), white = std({ color: 0xe9e6de, roughness: 0.6 });
  const strip = (x, w, d, z, m) => { const p = mesh(new THREE.PlaneGeometry(w, d), m, false); p.rotation.x = -Math.PI / 2; p.position.set(x, 0.002, z); scene.add(p); };
  strip(DX + 0.25, 0.08, 9.6, 0, paint);                                     // the firing line
  for (const z of [-1.6, 1.6]) strip(L / 2, L, 0.05, z, white);
  const ticks = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.06, 0.9), white, Math.ceil(L / 10)), m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), one = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < ticks.count; i++) ticks.setMatrixAt(i, m4.compose(new THREE.Vector3((i + 1) * 10, 0.003, 1.15), q0, one));
  scene.add(ticks);

  // the walls: charcoal acoustic panels in a steel grid, a concrete kick-plate below
  const panel = std({ map: tex('felt', 128, 128, felt), roughness: 0.95 }), grid = std({ color: 0x55585e, roughness: 0.4, metalness: 0.7 }), kick = std({ color: 0x5a5853, roughness: 0.8 });
  const PW = 1.2, nP = Math.ceil((L + 12) / PW);
  for (const side of [-1, 1]) {
    const z = side * 3.7;
    const pan = new THREE.InstancedMesh(new THREE.BoxGeometry(PW - 0.04, 1.15, 0.08), panel, nP * 2);
    for (let i = 0; i < nP; i++) for (let j = 0; j < 2; j++) pan.setMatrixAt(i * 2 + j, m4.compose(new THREE.Vector3(-6 + (i + 0.5) * PW, 0.9 + 0.6 + j * 1.2, z), new THREE.Quaternion(), one));
    pan.receiveShadow = true; scene.add(pan);
    scene.add(at(box(L + 12, 0.9, 0.12, kick, false), L / 2 - 6, 0.45, z));
    scene.add(at(box(L + 12, 0.04, 0.14, grid, false), L / 2 - 6, 0.92, z - side * 0.01));
    scene.add(at(box(L + 12, 0.04, 0.14, grid, false), L / 2 - 6, 3.32, z - side * 0.01));
  }
  // overhead: angled baffles every 2.5 m, and between them the strip lights
  const baffle = std({ color: 0x2c2d31, roughness: 0.85 }), lampM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff1dd).multiplyScalar(2.2) });
  const nB = Math.ceil(L / 2.5), bf = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 1.1, 7.2), baffle, nB), lm = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 0.04, 0.12), lampM, nB);
  const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0.55));
  for (let i = 0; i < nB; i++) { bf.setMatrixAt(i, m4.compose(new THREE.Vector3(i * 2.5 + 1, 3.6, 0), tilt, one)); lm.setMatrixAt(i, m4.compose(new THREE.Vector3(i * 2.5 + 2.2, 3.75, 0), new THREE.Quaternion(), one)); }
  scene.add(bf, lm);
  // under each lamp, its pool of light on the floor and a wash up the walls (painted light: one quad each, no lamps to pay for)
  const poolT = tex('pool', 128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,236,205,0.55)'); r.addColorStop(0.5, 'rgba(255,236,205,0.18)'); r.addColorStop(1, 'rgba(255,236,205,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const poolM = new THREE.MeshBasicMaterial({ map: poolT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.6, 3.6), poolM, nB);
  for (let i = 0; i < nB; i++) pools.setMatrixAt(i, m4.compose(new THREE.Vector3(i * 2.5 + 2.2, 0.006, 0), q0, one));
  scene.add(pools);
  const washT = tex('wash', 64, 128, (g) => { const r = g.createLinearGradient(0, 0, 0, 128); r.addColorStop(0, 'rgba(255,232,200,0.35)'); r.addColorStop(1, 'rgba(255,232,200,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 128); });
  for (const side of [-1, 1]) {
    const wm = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.6, 2.4), new THREE.MeshBasicMaterial({ map: washT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), nB);
    const qq = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, side < 0 ? 0 : Math.PI, 0));
    for (let i = 0; i < nB; i++) wm.setMatrixAt(i, m4.compose(new THREE.Vector3(i * 2.5 + 2.2, 2.55, side * 3.63), qq, one));
    scene.add(wm);
  }
  // downrange, on the backstop: a paper target on its carrier
  { const tg = tex('target', 256, 256, (g) => { g.fillStyle = '#efe9dc'; g.fillRect(0, 0, 256, 256); for (const [r, c] of [[110, '#efe9dc'], [90, '#1b1b1b'], [70, '#efe9dc'], [50, '#1b1b1b'], [30, '#efe9dc'], [12, '#c23b22']]) { g.fillStyle = c; g.beginPath(); g.arc(128, 128, r, 0, 7); g.fill(); } });
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), new THREE.MeshStandardMaterial({ map: tg, roughness: 0.9 })); card.rotation.y = -Math.PI / 2; card.position.set(L - 1.6, H, 0); scene.add(card);
    scene.add(at(box(0.03, 0.03, 0.8, std({ color: 0x55585e, metalness: 0.7, roughness: 0.4 })), L - 1.6, H + 0.34, 0));
    scene.add(at(cyl(0.006, 0.006, 3.7 - H - 0.34, std({ color: 0x55585e, metalness: 0.7, roughness: 0.4 }), 6), L - 1.6, (3.7 + H + 0.34) / 2, 0)); }
  scene.add(at(box(L + 12, 0.1, 7.6, std({ color: 0x18181b, roughness: 1 }), false), L / 2 - 6, 4.1, 0));
  // the backstop: a steel deflector, sand banked against it
  const steel = std({ color: 0x5f6269, roughness: 0.45, metalness: 0.8 }), sand = std({ color: 0x8a7a5e, roughness: 1 });
  const bs = at(box(0.2, 5, 7.4, steel, false), L, 2.2, 0); bs.rotation.z = 0.5; scene.add(bs);
  const berm = mesh(new THREE.CylinderGeometry(0.1, 3.2, 2.2, 24, 1, false, Math.PI, Math.PI), sand, false); berm.scale.set(1, 1, 2.4); berm.position.set(L - 0.6, 1.1, 0); scene.add(berm);

  /* ── the bench: oak on a steel frame, its end just short of the muzzle so the dropped round falls clear ── */
  const ry = H - ROD_Y / RIGM, bt = ry - 0.035, BX = -0.07;
  const top = std({ map: tex('wood', 512, 256, wood, [1.4, 1]), roughness: 0.42, envMapIntensity: 0.6 }), frame = std({ color: 0x2a2d32, roughness: 0.45, metalness: 0.7 });
  const bench = new THREE.Group(); scene.add(bench);
  const BL = 1.9, bz = 0.02, BD = 0.85;
  bench.add(at(box(BL, 0.06, BD, top), BX - BL / 2, bt - 0.03, bz));
  for (const x of [BX - BL + 0.08, BX - 0.08]) for (const z of [bz - BD / 2 + 0.07, bz + BD / 2 - 0.07]) bench.add(at(box(0.055, bt - 0.06, 0.055, frame), x, (bt - 0.06) / 2, z));
  for (const z of [bz - BD / 2 + 0.07, bz + BD / 2 - 0.07]) { bench.add(at(box(BL - 0.16, 0.045, 0.04, frame), BX - BL / 2, 0.18, z)); bench.add(at(box(BL - 0.16, 0.07, 0.035, frame), BX - BL / 2, bt - 0.095, z)); }
  bench.add(at(box(0.04, 0.045, BD - 0.14, frame), BX - BL + 0.08, 0.18, bz)); bench.add(at(box(0.04, 0.045, BD - 0.14, frame), BX - 0.08, 0.18, bz));
  // on the bench: an ammunition box, a pair of ear defenders, a spotting card
  bench.add(at(box(0.16, 0.06, 0.09, std({ color: 0x3c4a2e, roughness: 0.6, metalness: 0.3 })), -1.55, bt + 0.03, -0.25));
  { const ear = std({ color: 0xc23b22, roughness: 0.5 }), band = std({ color: 0x1b1c1f, roughness: 0.5 }); const e1 = cyl(0.04, 0.04, 0.03, ear, 20), e2 = cyl(0.04, 0.04, 0.03, ear, 20); e1.position.set(-1.3, bt + 0.015, -0.31); e2.position.set(-1.18, bt + 0.015, -0.31); bench.add(e1, e2); const bd = mesh(new THREE.TorusGeometry(0.06, 0.008, 8, 20, Math.PI), band); bd.position.set(-1.24, bt + 0.03, -0.31); bd.rotation.x = -Math.PI / 2 + 0.25; bench.add(bd); }

  /* ── the rifle (muzzle at x = 0, the bore at the round's height), on a front pedestal rest and a rear bag ── */
  const gun = new THREE.Group(); scene.add(gun);
  const blued = std({ color: 0x23272c, roughness: 0.3, metalness: 0.9 }), stockM = std({ map: tex('walnut', 512, 128, (g, w, h) => { g.fillStyle = '#5b3a22'; g.fillRect(0, 0, w, h); const q = rnd(19); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${30 + q() * 30 | 0},${16 + q() * 14 | 0},8,${0.2 + q() * 0.3})`; g.lineWidth = 0.6 + q() * 2.2; g.beginPath(); const y = q() * h; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + (q() - 0.5) * 30, w * 0.6, y + (q() - 0.5) * 30, w, y + (q() - 0.5) * 12); g.stroke(); } }, [3, 3]), roughness: 0.32, envMapIntensity: 0.8 });
  const glass = std({ color: 0x1a3550, roughness: 0.04, metalness: 0.95 });
  gun.add(at(alongX(cyl(0.0105, 0.013, 0.47, blued, 24)), -0.235, H, 0));                          // the barrel, tapering to the muzzle
  gun.add(at(alongX(cyl(0.0155, 0.0155, 0.045, blued, 24)), -0.02, H, 0));                         // the muzzle brake
  for (const x of [-0.012, -0.028]) gun.add(at(box(0.006, 0.034, 0.034, std({ color: 0x0c0d0f, roughness: 0.8 })), x, H, 0));   // its ports
  gun.add(at(alongX(cyl(0.019, 0.019, 0.2, blued, 24)), -0.56, H + 0.002, 0));                      // the receiver
  { const bolt = at(alongX(cyl(0.006, 0.006, 0.055, blued, 10)), -0.62, H + 0.004, 0.035); bolt.rotation.set(Math.PI / 2, 0, 0); bolt.position.z = 0.04; gun.add(bolt); gun.add(at(mesh(new THREE.SphereGeometry(0.011, 14, 10), blued), -0.62, H + 0.004, 0.068)); }
  {
    const P = [[-0.27, -0.006], [-0.66, -0.006], [-0.74, -0.012], [-1.02, -0.004], [-1.035, -0.15], [-1.0, -0.158], [-0.77, -0.07], [-0.735, -0.075], [-0.715, -0.15], [-0.665, -0.148], [-0.655, -0.048], [-0.47, -0.046], [-0.29, -0.034]];
    const sh = new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.036, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 4, curveSegments: 4 }); g.translate(0, 0, -0.018);
    gun.add(at(mesh(g, stockM), 0, H, 0));                                                          // the stock, walnut
    gun.add(at(box(0.014, 0.15, 0.054, std({ color: 0x141414, roughness: 0.9 })), -1.035, H - 0.077, 0));   // the recoil pad
  }
  const trig = at(box(0.006, 0.026, 0.005, blued), -0.66, H - 0.06, 0); gun.add(trig);               // the trigger
  { const tg = mesh(new THREE.TorusGeometry(0.028, 0.004, 8, 20, Math.PI), blued); tg.rotation.z = Math.PI; tg.position.set(-0.66, H - 0.048, 0); gun.add(tg); }
  // the scope, on two rings
  gun.add(at(alongX(cyl(0.0135, 0.0135, 0.24, blued, 24)), -0.6, H + 0.062, 0));
  gun.add(at(alongX(cyl(0.023, 0.0135, 0.07, blued, 24)), -0.445, H + 0.062, 0));
  gun.add(at(alongX(cyl(0.019, 0.0135, 0.05, blued, 24)), -0.74, H + 0.062, 0));
  gun.add(at(alongX(cyl(0.0205, 0.0205, 0.003, glass, 24)), -0.409, H + 0.062, 0));
  gun.add(at(cyl(0.008, 0.008, 0.03, blued, 12), -0.6, H + 0.085, 0));                              // the turret
  for (const x of [-0.66, -0.52]) gun.add(at(box(0.018, 0.05, 0.026, blued), x, H + 0.03, 0));
  // the rests: a steel pedestal with a leather cradle under the fore-end, a sand bag under the butt
  const iron = std({ color: 0x40444a, roughness: 0.4, metalness: 0.8 }), leather = std({ color: 0x6b4a2e, roughness: 0.7 }), bag = std({ map: tex('canvas', 128, 128, canvas3), roughness: 0.95 });
  const fe = H - 0.05, rx = -0.4;
  bench.add(at(cyl(0.07, 0.085, 0.02, iron, 24), rx, bt + 0.01, 0));
  bench.add(at(cyl(0.012, 0.012, fe - bt - 0.04, iron, 12), rx, (fe + bt) / 2 - 0.01, 0));
  bench.add(at(box(0.07, 0.018, 0.1, iron), rx, fe - 0.03, 0));
  bench.add(at(box(0.075, 0.012, 0.06, leather), rx, fe - 0.016, 0));
  for (const z of [-0.036, 0.036]) bench.add(at(box(0.07, 0.04, 0.014, leather), rx, fe - 0.002, z));
  const rb = Math.max(0.04, H - 0.155 - bt); { const sh = new THREE.Shape(); const W2 = 0.07, r = 0.03; sh.moveTo(-W2 + r, 0); sh.lineTo(W2 - r, 0); sh.quadraticCurveTo(W2, 0, W2, r); sh.lineTo(W2, rb - r); sh.quadraticCurveTo(W2, rb, W2 - r, rb - 0.012); sh.quadraticCurveTo(0, rb - 0.03, -W2 + r, rb - 0.012); sh.quadraticCurveTo(-W2, rb, -W2, rb - r); sh.lineTo(-W2, r); sh.quadraticCurveTo(-W2, 0, -W2 + r, 0);
    const gg = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.012, bevelSegments: 4, curveSegments: 6 }); gg.translate(0, 0.012, -0.06); const m = mesh(gg, bag); m.position.set(-0.98, bt, 0); bench.add(m); }

  /* ── the release rig, beside the rifle (z = ZR): guides, the rod, the post and shelf, the trigger wire, the cord ── */
  const bright = std({ color: 0xb4bac3, roughness: 0.25, metalness: 0.9 }), black = std({ color: 0x141518, roughness: 0.6 }), goldM = std({ color: 0xe3b341, roughness: 0.35, metalness: 0.7 });
  for (const x of [-0.74, -0.16]) { bench.add(at(box(0.04, ry - bt + 0.012, 0.05, black), x, (ry + bt) / 2, ZR)); bench.add(at(alongX(cyl(0.011, 0.011, 0.04, black, 12)), x, ry, ZR)); bench.add(at(box(0.07, 0.006, 0.07, black), x, bt + 0.003, ZR)); }
  const rod = new THREE.Group(); scene.add(rod);
  const rodLen = (8 - REAR) / RIGM; rod.add(at(alongX(cyl(0.005, 0.005, rodLen, bright, 12)), (REAR + 8) / 2 / RIGM, ry, ZR));
  const eyeR = mesh(new THREE.TorusGeometry(0.014, 0.004, 8, 20), bright); eyeR.rotation.y = Math.PI / 2; eyeR.position.set(REAR / RIGM, ry, ZR); rod.add(eyeR);
  const postTop = H - 0.0065, px0 = 8 / RIGM;
  rod.add(at(box(0.01, postTop - ry, 0.01, bright), px0, (postTop + ry) / 2, ZR));
  const shelfR = (SR.DROP_DX - 9 + SR.TRAVEL) / RIGM; rod.add(at(box(shelfR - px0 + 0.01, 0.004, 0.026, bright), (px0 + shelfR) / 2, postTop - 0.002, ZR));
  const clip = at(mesh(new THREE.SphereGeometry(0.006, 10, 8), goldM), CLIP_X, ry + 0.006, ZR); rod.add(clip);
  const wireM = new THREE.MeshBasicMaterial({ color: 0xe3b341 }), wire = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 1, 6), wireM); scene.add(wire);
  const cordM = std({ color: 0xf1ece2, roughness: 0.7, emissive: 0x000000 }), cord = new THREE.Mesh(new THREE.BufferGeometry(), cordM); cord.castShadow = true; scene.add(cord);
  const toggle = new THREE.Group(); scene.add(toggle);
  { const tw = std({ color: 0xb87a3e, roughness: 0.5 }); const c = cyl(0.016, 0.016, 0.11, tw, 18); c.rotation.x = Math.PI / 2; toggle.add(c); for (const z of [-0.056, 0.056]) { const e = at(mesh(new THREE.SphereGeometry(0.016, 14, 10), tw), 0, 0, z); toggle.add(e); } const b = cyl(0.0168, 0.0168, 0.014, goldM, 18); b.rotation.x = Math.PI / 2; toggle.add(b); }

  /* ── the two rounds, their strobe ghosts, their shadows ── */
  const copper = std({ color: 0xc8823e, roughness: 0.28, metalness: 0.95 }), rg = roundGeo();
  const A = mesh(rg, copper), B = mesh(rg, copper); scene.add(A, B);
  const ghostM = std({ color: 0xffd27a, emissive: 0x8a5a10, roughness: 0.4, metalness: 0.5, transparent: true, opacity: 0.55 });
  const gA = [], gB = [];
  const puffT = tex('puff', 64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,0.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const haloM = new THREE.SpriteMaterial({ map: puffT, color: 0xffd27a, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
  for (let i = 0; i < FLASHES; i++) { const a = new THREE.Mesh(rg, ghostM), b = new THREE.Mesh(rg, ghostM); for (const m of [a, b]) { const s = new THREE.Sprite(haloM); s.scale.setScalar(0.035); m.add(s); } a.visible = b.visible = false; scene.add(a, b); gA.push(a); gB.push(b); }
  const blobT = tex('blob', 64, 64, (g, w, h) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,0.75)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  const blob = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.06), new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; scene.add(m); return m; };
  const shA = blob(), shB = blob();
  // the flash at the muzzle, the smoke after it, the dust where each lands
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, color: 0xffc070, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); flash.position.set(0.04, H, 0); scene.add(flash);
  const smokes = Array.from({ length: 7 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, color: 0xcfcac0, depthWrite: false, transparent: true, opacity: 0 })); scene.add(s); return s; });
  const dusts = [0, 1].map(() => Array.from({ length: 6 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, color: 0xb9ab8c, depthWrite: false, transparent: true, opacity: 0 })); scene.add(s); return s; }));
  // the fired round's path, drawn as it goes (its colour is the velocity's, as on the 2D stage)
  const pathM = new THREE.LineBasicMaterial({ color: new THREE.Color(palette().vel), transparent: true, opacity: 0.85 }), path = new THREE.Line(new THREE.BufferGeometry(), pathM); scene.add(path);
  const dropM = new THREE.LineBasicMaterial({ color: new THREE.Color(palette().vel), transparent: true, opacity: 0.85 }), dropLine = new THREE.Line(new THREE.BufferGeometry(), dropM); scene.add(dropLine);

  const cams = [0, 1, 2].map(() => new THREE.PerspectiveCamera(36, 1, 0.02, 2000));
  return { scene, H, L, reach, bt, trig, gun, rod, wire, cord, toggle, A, B, gA, gB, shA, shB, flash, smokes, dusts, path, dropLine, strobe, strobe2, cams, key, f, second, live, ry };
}

let warmed = false, making = null;
function making3(f, second, s, host) {
  veil.want(host);
  if (making) return;
  making = (async () => {
    await veil.yieldFrame();
    if (!can()) return;                                   // (no WebGL: the flat stage is the bullet's)
    veil.progress(host, 0.3); await veil.yieldFrame();
    const S = build(f, second); veil.progress(host, 0.6);
    await veil.yieldFrame();
    const cam = S.cams[0]; cam.position.set(1.2, S.H, 1.6); cam.lookAt(-0.4, S.H - 0.1, 0); cam.aspect = 1.6; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    try { if (R.compileAsync) await R.compileAsync(S.scene, cam); else R.compile(S.scene, cam); } catch (e) { console.error('range3d compile', e); }
    veil.progress(host, 0.85);
    for (let i = 0; i < 2; i++) { R.render(S.scene, cam); await veil.yieldFrame(); }
    if (W) drop(W); W = S; sig = s; splitAt = null; landAt = null; warmed = true;
  })().catch((e) => console.error('range3d', e)).finally(() => { making = null; window.dispatchEvent(new Event('resize')); });
  veil.hold(making, host);
}

/** Let the last place go: its geometry and materials (the painted textures are kept, by name). */
function drop(S) {
  S.scene.traverse((o) => { o.geometry?.dispose(); const m = o.material; if (m) for (const x of [].concat(m)) x.dispose(); });
  S.scene.environment?.dispose();
}

/** The cord as a tube along the stage's own curve (eye, the wobbled middle, the toggle), in the rig's plane. */
function cordGeo(rig, H) {
  const E = { x: REAR - rig.p, y: ROD_Y }, Tq = rig.T, dx = Tq.x - E.x, dy = Tq.y - E.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const M = { x: (E.x + Tq.x) / 2 + nx * (rig.w || 0), y: (E.y + Tq.y) / 2 + ny * (rig.w || 0) };
  const v = (p) => new THREE.Vector3(p.x / RIGM, H - p.y / RIGM, ZR);
  const curve = new THREE.QuadraticBezierCurve3(v(E), v(M), v(Tq));
  const r = clamp(0.0042 / Math.sqrt(rig.stretch || 1), 0.0018, 0.0042);
  return new THREE.TubeGeometry(curve, 16, r, 6, false);
}

const v3 = new THREE.Vector3();
function project(cam, p, vp) { v3.set(p.x, p.y, p.z).project(cam); return { x: vp.x + (v3.x * 0.5 + 0.5) * vp.w, y: vp.y + (-v3.y * 0.5 + 0.5) * vp.h, ok: v3.z < 1 }; }

/* ── the overlay: labels and arrows, laid over the picture in 2D ───────── */
function txt(g, s, x, y, { color = '#f4f1ea', align = 'left', size = 14, weight = 650 } = {}) {
  g.save(); g.font = `${weight} ${Math.max(13, size)}px ${cssVar('--font', 'system-ui, sans-serif')}`;
  g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = 'rgba(8,8,10,0.9)'; g.lineWidth = 4; g.strokeText(s, x, y); g.fillStyle = color; g.fillText(s, x, y); g.restore();
}
function pill(g, s, x, y, { color = '#f4f1ea', bg = 'rgba(10,10,11,0.8)', border = 'rgba(244,241,234,0.2)', size = 14, weight = 650, align = 'left' } = {}) {
  g.save(); g.font = `${weight} ${Math.max(13, size)}px ${cssVar('--font', 'system-ui, sans-serif')}`;
  const tw = g.measureText(s).width, ph = size + 13, pw = tw + 24, x0 = align === 'center' ? x - pw / 2 : align === 'right' ? x - pw : x;
  g.fillStyle = bg; g.beginPath(); g.roundRect(x0, y - ph / 2, pw, ph, ph / 2); g.fill(); g.strokeStyle = border; g.lineWidth = 1; g.stroke();
  g.fillStyle = color; g.textBaseline = 'middle'; g.fillText(s, x0 + 12, y + 0.5); g.restore(); return pw;
}
function arrow(g, x0, y0, x1, y1, color, dashed) {
  const L = Math.hypot(x1 - x0, y1 - y0); if (L < 4) return;
  const ux = (x1 - x0) / L, uy = (y1 - y0) / L;
  g.save(); g.strokeStyle = color; g.fillStyle = color; g.lineWidth = 2.6; g.lineCap = 'round'; if (dashed) g.setLineDash([7, 5]);
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1 - ux * 8, y1 - uy * 8); g.stroke(); g.setLineDash([]);
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - ux * 11 - uy * 5.5, y1 - uy * 11 + ux * 5.5); g.lineTo(x1 - ux * 11 + uy * 5.5, y1 - uy * 11 - ux * 5.5); g.closePath(); g.fill(); g.restore();
}

function twoD(canvas) {
  if (typeof document === 'undefined') return;
  if (!btn) {
    btn = document.createElement('button'); btn.type = 'button'; btn.textContent = '2D'; btn.setAttribute('aria-label', 'Side view, as on the paper');
    btn.style.cssText = 'position:absolute;left:14px;bottom:64px;z-index:5;height:34px;padding:0 13px;border-radius:17px;font:600 14px var(--font, system-ui, sans-serif);color:#f4f1ea;background:rgba(14,14,16,0.72);border:1.4px solid rgba(244,241,234,0.35);cursor:pointer';
    btn.addEventListener('click', () => { labRig.view = 'side'; btn.hidden = true; window.dispatchEvent(new Event('resize')); });
  }
  const host = canvas.parentElement; if (host && btn.parentElement !== host) host.appendChild(btn);
  btn.hidden = false;
}
export function hide2D() { if (btn) btn.hidden = true; }

/**
 * Draw the bullet's range in 3D on `canvas` (the app's 2D scene canvas). False where it cannot (no WebGL): the 2D
 * stage draws then. o: the app's draw options — traj, second, t, fired.
 */
export function paint(canvas, o) {
  const { traj: f, second, t: tRaw = 0, fired = true } = o || {};
  if (!f || R === false) return false;
  // the first time, the renderer and the range are made behind the veil (js/render/veil3d.js): built, its shaders
  // compiled, drawn twice where nobody sees it. After that its shaders are warm, and a new flight's range is simply built.
  const s = `${f.tMax}|${f.params.h}|${f.range}|${!!second}`;
  if (!warmed && (!W || sig !== s)) { making3(f, second, s, canvas.parentElement); return false; }
  const P = palette();
  const dpr = Math.min(globalThis.devicePixelRatio || 1, 1.75), r = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
  const g = canvas.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);

  if (!W || sig !== s) { if (W) drop(W); W = build(f, second); sig = s; splitAt = null; landAt = null; }
  const S = W, H = S.H;
  const t = fired ? clamp(tRaw, 0, f.tMax) : 0, t2 = second ? clamp(tRaw, 0, second.tMax) : 0;
  const landed = fired && tRaw >= f.tMax - 1e-9;
  const pF = f.pos(t), pS = second ? second.pos(t2) : { x: 0, y: H };
  const posA = { x: pF.x, y: pF.y, z: 0 }, posB = { x: pS.x + DX, y: pS.y, z: ZR };

  // the rig: range.js keeps it (one per flight), stringrig.js moves it
  const rig = range.rigFor(f);
  if (t > 0 && !rig.latched) SR.trip(rig);
  const now = performance.now();
  if (t <= 0) { splitAt = null; landAt = null; } else if (splitAt == null) splitAt = now;
  if (landed && landAt == null) landAt = now; if (!landed) landAt = null;
  const e = splitAt == null ? 0 : 1 - Math.pow(1 - clamp((now - splitAt) / 450, 0, 1), 3);
  const stack = w < 620 || h > w * 1.05;

  // ── place everything at t ──
  const kick = t > 0 ? 0.03 * Math.exp(-t / 0.03) : 0;
  S.gun.position.x = -kick;
  S.rod.position.x = -rig.p / RIGM;
  { // the trigger wire, from its clip on the rod across to the trigger, which it pulls through
    const pr = rig.p / SR.TRAVEL, E = new THREE.Vector3(CLIP_X - rig.p / RIGM, S.ry + 0.006, ZR), Tg = new THREE.Vector3(TRIG_X - 0.006 * pr - kick, H - 0.07, 0.004);
    const d = Tg.clone().sub(E), l = d.length(); S.wire.position.copy(E).addScaledVector(d, 0.5); S.wire.scale.set(1, l, 1); S.wire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    S.trig.rotation.z = -0.45 * pr;
  }
  S.cord.geometry.dispose(); S.cord.geometry = cordGeo(rig, H);
  const glow = clamp(((rig.stretch || 1) - 1.4) * 1.6, 0, 1); S.cord.material.emissive.setRGB(0.5 * Math.max(glow, rig.hover ? 0.35 : 0), 0.4 * Math.max(glow, rig.hover ? 0.35 : 0), 0.25 * Math.max(glow, rig.hover ? 0.35 : 0));
  S.toggle.position.set(rig.T.x / RIGM, H - rig.T.y / RIGM, ZR);
  const angA = Math.atan2(f.vel(t).y, f.vel(t).x);
  S.A.position.set(posA.x, posA.y, 0); S.A.rotation.set(0, 0, t > 0 ? angA : 0);
  S.B.position.set(posB.x, posB.y, ZR); S.B.rotation.set(0, 0, 0);
  S.A.visible = t > 0;    // before the pull the fired round is in the chamber
  for (const [sh, p] of [[S.shA, posA], [S.shB, posB]]) { const q = clamp(1 - p.y / Math.max(H, 1e-6), 0, 1); sh.position.set(p.x, 0.004, p.z); sh.scale.setScalar(0.6 + 0.8 * q); sh.material.opacity = 0.25 + 0.65 * q; sh.visible = t > 0 || sh === S.shB; }
  // the strobe: ten flashes across the flight, each leaving both rounds where they were
  const dtF = f.tMax / FLASHES, nDone = t > 0 ? Math.min(FLASHES, Math.floor(t / dtF + 1e-9)) : 0;
  for (let i = 0; i < FLASHES; i++) {
    const on = i < nDone, tk = (i + 1) * dtF;
    S.gA[i].visible = S.gB[i].visible = on;
    if (on) { const a = f.pos(tk), b = second ? second.pos(Math.min(tk, second.tMax)) : a; S.gA[i].position.set(a.x, a.y, 0); S.gA[i].rotation.z = Math.atan2(f.vel(tk).y, f.vel(tk).x); S.gB[i].position.set(b.x + DX, b.y, ZR); }
  }
  const since = t > 0 ? t - Math.floor(t / dtF + 1e-9) * dtF : 1, fl = t > 0 && !landed ? Math.exp(-since / (dtF * 0.12)) : 0;
  S.strobe.position.set(posA.x - 0.3, H + 0.9, 1.4); S.strobe.intensity = 14 * fl; S.strobe2.intensity = 10 * fl;
  // flash, smoke, dust
  const fe = t > 0 ? clamp(1 - t / 0.03, 0, 1) : 0; S.flash.visible = fe > 0; S.flash.scale.setScalar(0.06 + 0.3 * fe); S.flash.material.opacity = fe;
  S.smokes.forEach((sp, i) => { const tau = t > 0 ? clamp((t - i * 0.01) / 0.7, 0, 1) : 0; sp.visible = tau > 0 && tau < 1; sp.position.set(0.05 + 0.5 * tau * (0.5 + i * 0.15), H + 0.06 * tau + i * 0.01, (i % 3 - 1) * 0.04); sp.scale.setScalar(0.05 + 0.3 * Math.sqrt(tau) + i * 0.01); sp.material.opacity = 0.18 * (1 - tau); });
  const dk = landAt == null ? 0 : clamp((now - landAt) / 900, 0, 1);
  S.dusts.forEach((set, j) => { const p = j ? posB : posA; set.forEach((sp, i) => { sp.visible = dk > 0 && dk < 1; const a = (i / set.length) * Math.PI * 2; sp.position.set(p.x + Math.cos(a) * 0.06 * dk, 0.02 + 0.05 * dk * (1 + (i % 2)), p.z + Math.sin(a) * 0.06 * dk); sp.scale.setScalar(0.04 + 0.12 * dk); sp.material.opacity = 0.5 * (1 - dk); }); });
  // the paths: the fired one as it went, the dropped one straight down
  if (t > 0) { const pts = []; for (let i = 0; i <= 80; i++) { const q = f.pos((t * i) / 80); pts.push(new THREE.Vector3(q.x, q.y, 0)); } S.path.geometry.dispose(); S.path.geometry = new THREE.BufferGeometry().setFromPoints(pts); S.path.visible = true; }
  else S.path.visible = false;
  if (t > 0) { S.dropLine.geometry.dispose(); S.dropLine.geometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(DX, H, ZR), new THREE.Vector3(posB.x, posB.y, ZR)]); S.dropLine.visible = true; } else S.dropLine.visible = false;

  // ── the cameras ──
  const [cR, cA, cB] = S.cams;
  // the rig, before the pull: three-quarters on from the shooter's right, turned by the student's drag
  // far enough back that the whole rig is in the picture, the toggle to the shelf, however narrow the screen
  const u = labRig.cam || {}, yawR = (30 + (u.yaw || 0)) * RAD, pitR = clamp(13 + (u.pitch || 0), 2, 70) * RAD;
  const halfW = Math.tan((38 * RAD) / 2) * (w / h), dR = Math.max(1.5, 0.66 / halfW) / clamp(u.zoom || 1, 0.5, 3);
  const drift = Math.sin(now / 5200) * 2 * RAD;
  const tgR = new THREE.Vector3(w / h < 1 ? -0.42 : -0.36, H - 0.1, 0.06);
  cR.position.set(tgR.x + dR * Math.sin(yawR + drift) * Math.cos(pitR), tgR.y + dR * Math.sin(pitR), tgR.z + dR * Math.cos(yawR + drift) * Math.cos(pitR)); cR.lookAt(tgR); cR.fov = 38;
  // the two halves: the same distance, height and turn, each on its own round
  const yawH = 14 * RAD, fovH = 34;
  const vpA = stack ? { x: 0, y: 0, w, h: h * 0.3 } : { x: 0, y: 0, w: w / 2, h };
  // (stacked, each picture is short: more of the height in it, and the start a little below its top, where its words go)
  const V = stack ? 2 * H : 1.32 * H, asp = vpA.w / vpA.h, fitH = V / (2 * Math.tan((fovH * RAD) / 2)), dWant = Math.max(1.4, fitH, asp < 0.9 ? fitH * (0.9 / asp) * 0.75 : 0), cy = stack ? 0.42 * H : H * 0.54;
  // never back through the side wall (3.7 m off the line): past 3.1 m, a wider lens instead
  const dH = Math.min(dWant, 3.1), fovE = dWant > 3.1 ? 2 * Math.atan(Math.tan((fovH * RAD) / 2) * dWant / 3.1) / RAD : fovH;
  const half = (cam, p, z) => { cam.position.set(p.x - dH * Math.sin(yawH), cy, z + dH * Math.cos(yawH)); cam.fov = fovE; cam.lookAt(p.x, cy, z); };
  half(cA, { x: Math.max(posA.x, 0.25) }, 0); half(cB, { x: DX }, ZR);
  // easing in: the rig camera glides onto the fired round's, its picture narrows to its half, the dropped one's opens
  if (e < 1) { cA.position.lerpVectors(cR.position, cA.position.clone(), e); const look = new THREE.Vector3(); look.lerpVectors(tgR, new THREE.Vector3(Math.max(posA.x, 0.25), cy, 0), e); cA.lookAt(look); cA.fov = 38 + (fovE - 38) * e; }

  // stacked (a phone): the two pictures share what the readouts leave, the fired one on top
  let top0 = 0;
  if (stack && typeof document !== 'undefined') { const hud = document.getElementById('hud-left')?.getBoundingClientRect(); if (hud && hud.height > 0) top0 = clamp(hud.bottom - r.top + 8, 0, h * 0.4); }
  const midY = top0 + (h - top0) / 2;
  const views = splitAt == null ? [{ cam: cR, vp: { x: 0, y: 0, w, h } }]
    : stack ? [{ cam: cA, vp: { x: 0, y: top0 * e, w, h: h - top0 * e - (h - midY) * e } }, { cam: cB, vp: { x: 0, y: h - (h - midY) * e, w, h: (h - midY) * e } }]
    : [{ cam: cA, vp: { x: 0, y: 0, w: w - (w / 2) * e, h } }, { cam: cB, vp: { x: w - (w / 2) * e, y: 0, w: (w / 2) * e, h } }];

  if (R.getPixelRatio() !== dpr) R.setPixelRatio(dpr);
  if (R.domElement.width !== Math.round(w * dpr) || R.domElement.height !== Math.round(h * dpr)) R.setSize(w, h, false);
  R.setScissorTest(true);
  for (const { cam, vp } of views) {
    if (vp.w < 2 || vp.h < 2) continue;
    cam.aspect = vp.w / vp.h; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    R.setViewport(vp.x, h - vp.y - vp.h, vp.w, vp.h); R.setScissor(vp.x, h - vp.y - vp.h, vp.w, vp.h);
    R.render(S.scene, cam);
  }
  R.setScissorTest(false);
  g.drawImage(R.domElement, 0, 0, w, h);

  // ── over the picture ──
  const ink = '#f4f1ea', gold = '#e3b341', goldHi = '#ffe08a', velC = P.vel;
  const vy = (tt, fl2) => fl2.vel(tt).y, vyMax = Math.max(1e-6, Math.abs(f.vel(f.tMax).y));
  const roundMarks = (cam, vp, p, fl2, tt, name, nameC, horiz) => {
    const q = project(cam, p, vp); if (!q.ok) return q;
    g.save(); g.strokeStyle = nameC; g.lineWidth = 2; g.globalAlpha = 0.9; g.beginPath(); g.arc(q.x, q.y, 13, 0, 7); g.stroke(); g.restore();
    noteMover(g, q.x, q.y, 24, { strong: true });
    if (tt > 0 && !landed) {
      // the velocity's parts (rule 2): down, solid; across, dashed — the fired round's only
      const dn = 16 + 70 * Math.abs(vy(tt, fl2)) / vyMax; arrow(g, q.x, q.y + 15, q.x, q.y + 15 + dn, velC, false);
      if (horiz) arrow(g, q.x + 15, q.y, q.x + 15 + 78, q.y, velC, true);
    }
    if (name) txt(g, name, q.x - 18, q.y - 22, { color: nameC, align: 'right', size: 15, weight: 700 });
    return q;
  };
  if (splitAt == null) {
    // the rig: name its parts once, and ask for the pull
    const [{ cam, vp }] = views;
    const qB = project(cam, posB, vp); if (qB.ok) { noteMover(g, qB.x, qB.y, 22, { strong: true }); const right = qB.x + 90 > w; txt(g, 'dropped', qB.x + (right ? 10 : 4), qB.y + 30, { color: ink, size: 15, weight: 700, align: right ? 'right' : 'left' }); }
    const qM = project(cam, { x: 0, y: H, z: 0 }, vp); if (qM.ok) { const right = qM.x + 60 > w; txt(g, 'fired', qM.x + (right ? 10 : 4), qM.y - 30, { color: P.velVec || velC, size: 15, weight: 700, align: right ? 'right' : 'left' }); }
    const qT = project(cam, { x: rig.T.x / RIGM, y: H - rig.T.y / RIGM, z: ZR }, vp); toggleAt = qT.ok ? { x: qT.x, y: qT.y } : null;
    if (!rig.latched && !SR.isHeld(rig) && (rig.idle || 0) > 0.8 && qT.ok) { const bob = Math.sin(now / 260) * 4; if (qT.x > 170) txt(g, '← pull the string', qT.x - 22 + bob, qT.y + 2, { color: goldHi, align: 'right', size: 15, weight: 700 }); else txt(g, '← pull the string', Math.max(10, qT.x - 20) + bob, qT.y + 30, { color: goldHi, size: 15, weight: 700 }); }
  } else {
    toggleAt = null;
    if (stack && top0 > 0) { g.fillStyle = '#0d0d0f'; g.fillRect(0, 0, w, top0 * e); }
    const [va, vb] = views, show = e > 0.6;
    // the divider
    g.fillStyle = '#0a0a0b'; if (stack) g.fillRect(0, vb.vp.y - 2, w, 4); else g.fillRect(vb.vp.x - 2, 0, 4, h);
    g.fillStyle = 'rgba(227,179,65,0.65)'; if (stack) { g.fillRect(0, vb.vp.y - 2.5, w, 1); g.fillRect(0, vb.vp.y + 1.5, w, 1); } else { g.fillRect(vb.vp.x - 2.5, 0, 1, h); g.fillRect(vb.vp.x + 1.5, 0, 1, h); }
    const qa = roundMarks(va.cam, va.vp, posA, f, t, show ? '' : 'A · fired', P.velVec || velC, true);
    const qb = vb.vp.w > 2 && vb.vp.h > 2 ? roundMarks(vb.cam, vb.vp, posB, second || f, t2, '', ink, false) : null;
    // the floor's distances, under the fired round
    for (let d = 10; d <= S.reach + 9; d += (S.reach > 300 ? 50 : S.reach > 120 ? 20 : 10)) { const q = project(va.cam, { x: d, y: 0, z: 1.15 }, va.vp); if (q.ok && q.x > va.vp.x + 30 && q.x < va.vp.x + va.vp.w - 30 && q.y < va.vp.y + va.vp.h - 8) txt(g, `${num(d, 0)} ${U.m}`, q.x, q.y + 14, { color: 'rgba(244,241,234,0.8)', align: 'center', size: 13 }); }
    if (show) {
      // each half: its round's height and the time, on the one clock, along its foot (the HUD has the top)
      // (stacked, along its top: the floor, where they land, is at the foot of a short picture)
      const foot = (vp, label, y, c) => {
        const py = stack && vp === va.vp ? vp.y + 22 : vp.y + vp.h - (stack ? 20 : 30);
        if (landed) { pill(g, `${label} · on the floor · ${T`t = ${num(f.tMax, 3)} [s]`}`, vp.x + vp.w / 2, py, { color: '#0a0a0b', bg: gold, border: gold, align: 'center', size: 15, weight: 700 }); return; }
        pill(g, `${label}   ${T`h = ${num(Math.max(0, y), 2)} [m]`}   ${T`t = ${num(t, 3)} [s]`}`, vp.x + vp.w / 2, py, { color: c, align: 'center' });
      };
      foot(va.vp, 'A · fired', pF.y, P.velVec || velC); foot(vb.vp, 'B · dropped', pS.y, ink);
      if (!landed && !stack) pill(g, `A is ${num(pF.x, 1)} ${U.m} downrange`, va.vp.x + va.vp.w / 2, va.vp.y + va.vp.h - 68, { color: 'rgba(244,241,234,0.85)', align: 'center', size: 13, weight: 600 });
      // the same height, straight across both halves (side by side only: the cameras are matched, so it is one line)
      if (!stack && qa?.ok && qb?.ok && !landed) {
        g.save(); g.setLineDash([7, 5]); g.strokeStyle = gold; g.lineWidth = 1.8; g.beginPath(); g.moveTo(qa.x + 16, qa.y); g.lineTo(qb.x - 16, qb.y); g.stroke(); g.restore();
        pill(g, `same height · ${num(pS.y, 2)} ${U.m}`, va.vp.w, (qa.y + qb.y) / 2 - 26, { color: '#0a0a0b', bg: gold, border: gold, align: 'center', weight: 700 });
      }
      // stacked: the cameras are matched, so each round is at the same place in its own picture — one gold line through each says so
      if (stack && qa?.ok && qb?.ok && !landed) {
        g.save(); g.setLineDash([7, 5]); g.strokeStyle = gold; g.lineWidth = 1.8;
        for (const q of [qa, qb]) { g.beginPath(); g.moveTo(0, q.y); g.lineTo(q.x - 16, q.y); g.moveTo(q.x + 16, q.y); g.lineTo(w, q.y); g.stroke(); }
        g.restore();
        for (const q of [qa, qb]) txt(g, 'same height', w - 10, q.y + 15, { color: goldHi, align: 'right', size: 13, weight: 700 });
      }
    }
    // THE MOMENT: both on the floor on the same frame — both halves light up together, and say so
    if (landed) {
      const k = landAt == null ? 1 : clamp((now - landAt) / 600, 0, 1), pulse = 1 - k;
      for (const { vp } of views) {
        g.save(); g.strokeStyle = `rgba(227,179,65,${0.55 + 0.45 * pulse})`; g.lineWidth = 3 + 6 * pulse; g.strokeRect(vp.x + 2, vp.y + 2, vp.w - 4, vp.h - 4); g.restore();
      }
      pill(g, 'Both land together', w / 2, stack ? midY : 30, { color: '#0a0a0b', bg: goldHi, border: goldHi, align: 'center', size: 16, weight: 750 });
    }
  }

  // where the pointer is on the rig, for range.js (the string): a ray from the rig camera onto the rig's plane
  range.rigView({
    toRig(X, Y) {
      if (splitAt != null) return null;
      const cam = cR; v3.set((X / w) * 2 - 1, -(Y / h) * 2 + 1, 0.5).unproject(cam).sub(cam.position).normalize();
      if (Math.abs(v3.z) < 1e-6) return null;
      const k = (ZR - cam.position.z) / v3.z; if (k <= 0) return null;
      const x = cam.position.x + v3.x * k, y = cam.position.y + v3.y * k;
      return { x: x * RIGM, y: (H - y) * RIGM };
    },
    // a pointer's reach on the rig: some 24 screen px, in rig px at the toggle's distance
    reach: () => { const d = cR.position.distanceTo(S.toggle.position), pxPerM = h / (2 * Math.tan((cR.fov * RAD) / 2) * d); return (24 / pxPerM) * RIGM; },
  });
  twoD(canvas);
  return true;
}
