// world3d.js — an experiment's stage stood up in three dimensions: real
// ground, real things, one sun, and the shadows it throws.
//
// It is a second way of LOOKING at the same motion (rule 4): where each mover
// is at any time comes from the engine (f.bodies[i].pos(t)), and nothing here
// decides it. js/render/lab.js still draws everything that is a statement
// about the motion (the paths, the velocity arrows, the scale along the
// ground, the labels) and lays it over this picture.
//
// That works because of how the camera is set. It looks square-on at the
// plane the motion is in and never turns, so that plane is drawn at ONE
// scale, exactly the stage's own (X = X0 + k·x, Y = Y0 − k·y): a ball is
// where its path says it is, to the pixel. What the third dimension adds is
// what is in front of that plane and behind it: the ground running back to
// the horizon, and on it the shadow of each mover. The sun is nearly
// overhead, so a ball's shadow goes along the ground at the ball's steady
// speed across, whatever the ball is doing up and down.
//
// three.js (vendor/three, MIT) is fetched the first time a stage wants this.
// Where there is no WebGL the flat stage is drawn, as it always was.

import * as THREE from '../../vendor/three/three.module.min.js';
import { shotAt } from './shots.js';
import { dressOf } from '../scene/people.js';
import { makeParts } from './parts3d.js';
import { makeHomes } from './homes3d.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function rng(seed) { let s = seed >>> 0; return () => { s += 0x6d2b79f5; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const made = new Map();
/** A texture painted once and kept: every world of the same kind shares it. */
function tex(name, w, h, paint, srgb = true) {
  if (!made.has(name)) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    made.set(name, t);
  }
  return made.get(name);
}
const tiled = (t, rx, ry) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(rx, ry); return c; };
const speckle = (base, lo, hi, count, seed) => (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h); const q = rng(seed);
  for (let i = 0; i < count; i++) { const v = Math.round(lo + q() * (hi - lo)); g.fillStyle = `rgba(${v},${v},${v},${0.25 + q() * 0.5})`; g.fillRect(q() * w, q() * h, 1 + q() * 2.4, 1 + q() * 3.4); }
};
const TEX = {
  // (light and dark flecks on white: the ground's own colour is the material's, so it meets the painted distance)
  grass: () => tex('grass', 512, 512, (g, w, h) => { speckle('#eeeeee', 120, 255, 30000, 3)(g, w, h); g.fillStyle = 'rgba(0,0,0,0.085)'; g.fillRect(0, 0, w / 2, h); const q = rng(8); for (let i = 0; i < 60; i++) { const x = q() * w, y = q() * h, r = 20 + q() * 60, v = q() < 0.5 ? 255 : 120; const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, `rgba(${v},${v},${v},0.16)`); rg.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = rg; g.fillRect(x - r, y - r, 2 * r, 2 * r); } }),
  // a meadow, not a pitch: no mower's stripes, the grass mottled in patches a few metres across, clover and bare spots
  meadow: () => tex('meadow', 512, 512, (g, w, h) => { speckle('#ececec', 110, 255, 34000, 33)(g, w, h); const q = rng(19); for (let i = 0; i < 140; i++) { const x = q() * w, y = q() * h, r = 14 + q() * 70, v = q() < 0.55 ? 255 : 105, a = 0.1 + q() * 0.14; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { const rg = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); rg.addColorStop(0, `rgba(${v},${v},${v},${a})`); rg.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = rg; g.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r); } } for (let i = 0; i < 900; i++) { const v = q() < 0.5 ? 70 : 235; g.fillStyle = `rgba(${v},${v},${v},${0.25 + q() * 0.3})`; g.beginPath(); g.ellipse(q() * w, q() * h, 1 + q() * 2.2, 0.8 + q() * 1.4, q() * 3, 0, 7); g.fill(); } }),
  sand: () => tex('sand', 512, 512, (g, w, h) => { speckle('#f1f1f1', 150, 255, 22000, 13)(g, w, h); const q = rng(15); for (let i = 0; i < 70; i++) { const y = q() * h, v = q() < 0.5 ? 255 : 110; g.strokeStyle = `rgba(${v},${v},${v},0.1)`; g.lineWidth = 3 + q() * 7; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + (q() - 0.5) * 30, w * 0.7, y + (q() - 0.5) * 30, w, y); g.stroke(); } }),
  tarmac: () => tex('tarmac', 256, 256, speckle('#3a3d43', 30, 110, 7000, 5)),
  waves: () => tex('waves', 256, 256, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); const q = rng(12); for (let i = 0; i < 260; i++) { const x = q() * w, y = q() * h, l = 24 + q() * 60, v = q() < 0.5 ? 70 : 190; g.strokeStyle = `rgba(${v},${v},${v},0.35)`; g.lineWidth = 2 + q() * 4; g.filter = 'blur(2px)'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 2 - q() * 3, x + l, y); g.stroke(); } }, false),
  rock: () => tex('rock', 256, 256, (g, w, h) => { speckle('#b9a88e', 70, 190, 5000, 21)(g, w, h); const q = rng(4); for (let y = 6; y < h; y += 9 + q() * 16) { g.strokeStyle = `rgba(60,44,28,${0.25 + q() * 0.3})`; g.lineWidth = 1 + q() * 2; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + (q() - 0.5) * 6); g.stroke(); } }),
  stone: () => tex('stone', 256, 256, (g, w, h) => { speckle('#a9a498', 90, 200, 4000, 31)(g, w, h); g.strokeStyle = 'rgba(40,36,30,0.55)'; g.lineWidth = 2; for (let j = 0; j < 8; j++) { const y = j * 32; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = j % 2 ? 32 : 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); } } }),
  wood: () => tex('wood', 256, 256, (g, w, h) => { g.fillStyle = '#9a6a3c'; g.fillRect(0, 0, w, h); const q = rng(2); for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(${q() < 0.5 ? '50,28,10' : '230,190,140'},${0.08 + q() * 0.16})`; g.lineWidth = 1 + q() * 2; const y = q() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + (q() - 0.5) * 8, w * 0.6, y + (q() - 0.5) * 8, w, y); g.stroke(); } for (let y = 0; y < h; y += 32) { g.fillStyle = 'rgba(30,16,6,0.45)'; g.fillRect(0, y, w, 1.5); } }),
  ball: () => tex('ball', 256, 128, (g, w, h) => { g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c1e22'; for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const x = (i + (j % 2) * 0.5) * (w / 6), y = 20 + j * 44; g.beginPath(); for (let a = 0; a < 5; a++) { const q = (a / 5) * Math.PI * 2 - Math.PI / 2; g.lineTo(x + Math.cos(q) * 12, y + Math.sin(q) * 12); } g.closePath(); g.fill(); } }),
  moon: () => tex('moon', 512, 512, (g, w, h) => { speckle('#f0f0f0', 90, 250, 16000, 17)(g, w, h); const q = rng(6); for (let i = 0; i < 46; i++) { const x = q() * w, y = q() * h, r = 4 + q() * 22; g.fillStyle = 'rgba(40,40,44,0.28)'; g.beginPath(); g.ellipse(x, y, r, r * 0.8, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y, r, r * 0.8, 0, 3.4, 5.6); g.stroke(); } }),
};

/* The hour each place is painted at (its cover's sky), so the light on the things is the light of that sky:
   a low orange sun and long shadows where the sun is setting, a hard white one in the desert. */
const MOOD = { 'any:monkey': 'evening', ship: 'sunset', cliff: 'sunset', twice: 'dusk', odd: 'evening', backfire: 'desert' };   // by the engine's own name for it (f.id)
const LIGHT = {
  day: { sun: 0xfff2dc, power: 2.9, dir: [-0.16, 2, 0.62], sky: 0xdcecff, floor: 0x6a705a, amb: 0.7, exp: 1.02, top: '#3f86dc', low: '#d9ecfa', cloud: '255,255,255', disc: [-0.5, 0.8, -0.55] },
  sunset: { sun: 0xff9448, power: 4.2, dir: [1.5, 0.62, 0.3], sky: 0xb79ae0, floor: 0x5a4658, amb: 0.95, exp: 1.08, top: '#4a3f7c', low: '#ffb07a', cloud: '255,190,170', disc: [0.78, 0.075, -0.62] },
  dusk: { sun: 0xffa27a, power: 3.4, dir: [1.4, 0.8, 0.35], sky: 0xa9a2f0, floor: 0x4a4c66, amb: 1.7, exp: 1.3, top: '#2b2a5e', low: '#d98a86', cloud: '190,150,190', stars: true, disc: [0.8, 0.02, -0.6] },
  evening: { sun: 0xffc890, power: 3.3, dir: [1.1, 1.0, 0.5], sky: 0xcdbfe8, floor: 0x6a705a, amb: 0.8, exp: 1.04, top: '#7f8fd8', low: '#f6cdb0', cloud: '250,225,225', disc: [0.74, 0.2, -0.64] },
  moon: { sun: 0xffffff, power: 3.6, dir: [0.9, 1.1, 0.5], sky: 0x8a8f9c, floor: 0x2a2b30, amb: 0.35, exp: 1.05, top: '#020308', low: '#070a12', stars: true, disc: [0.55, 0.3, -0.75] },
  mars: { sun: 0xffe2c4, power: 3.0, dir: [-0.8, 1.2, 0.6], sky: 0xe6b98a, floor: 0x7a3e22, amb: 0.8, exp: 1.05, top: '#b98a5e', low: '#e8c39a', cloud: '240,200,160', disc: [-0.5, 0.6, -0.6] },
  // indoors: the day through the windows behind, a soft fill from the room
  room: { sun: 0xfff1de, power: 2.6, dir: [-0.55, 1.5, -1.1], sky: 0xf7f0e4, floor: 0x9a7a58, amb: 1.15, exp: 1.0, top: '#cfdff0', low: '#f3ece0', fill: 0.55 },
  // the set's hours (js/scene/set.js sky.time): a morning's low cool sun from the other side; a night under the moon and
  // stars, the land dark and blue, what is lit lit by its own lamps
  morning: { sun: 0xffe2b8, power: 3.0, dir: [-1.3, 0.9, 0.5], sky: 0xd6e2f4, floor: 0x66705a, amb: 0.78, exp: 1.03, top: '#5d8fd6', low: '#f2dcc4', cloud: '255,240,230', disc: [-0.72, 0.25, -0.64] },
  night: { sun: 0xa8bcff, power: 0.85, dir: [-0.5, 1.4, 0.6], sky: 0x40507e, floor: 0x10131c, amb: 0.6, exp: 1.3, top: '#01040e', low: '#121c36', cloud: '50,60,90', stars: true, disc: [-0.45, 0.42, -0.78] },
  desert: { sun: 0xfff0d2, power: 3.6, dir: [-0.6, 1.5, 0.7], sky: 0xdcecff, floor: 0xb08a58, amb: 0.65, exp: 1.02, top: '#3f86dc', low: '#f1e2c8', cloud: '255,255,255', disc: [-0.45, 0.82, -0.5] },
};

/* What makes each place somewhere (js/render/sets3d): the wake behind the ship, the surf under the cliff, the
   poles along the desert road. A set adds to the scene and may move its own things; it never moves a mover.
   Each is fetched on its own and is optional: a place whose set is missing, or fails, is still its plain self. */
const SETS = { cart: 'cart', 'any:bullet': 'range', 'any:monkey': 'jungle', ship: 'sea', cliff: 'coast', backfire: 'desert', twoangles: 'field', bestangle: 'field', twice: 'field', odd: 'castle', moonjump: 'moon', chords: 'workshop', atwood: 'workshop' };
const LOAD = {
  sea: () => import('./sets3d/sea.js'), coast: () => import('./sets3d/coast.js'), desert: () => import('./sets3d/desert.js'), field: () => import('./sets3d/field.js'),
  castle: () => import('./sets3d/castle.js'), range: () => import('./sets3d/range.js'), cart: () => import('./sets3d/cart.js'), jungle: () => import('./sets3d/jungle.js'), moon: () => import('./sets3d/moon.js'), workshop: () => import('./sets3d/workshop.js'),
};

/* The things themselves, modelled with more care (js/render/models3d): the ship, the truck and its cannon, the people,
   the keep. Each is fetched on its own and is optional: where one is missing, or fails, the plain one below stands in. */
const MODELS = { monkey: () => import('./models3d/monkey.js'), ship: () => import('./models3d/ship.js'), truck: () => import('./models3d/truck.js'), figure: () => import('./models3d/figure.js'), dress: () => import('./models3d/dress.js'), tower: () => import('./models3d/tower.js') };
let KIT = {};
/* How hard the picture works, by what the machine can do: 'high' (sharp, big soft shadows), 'mid' (a school laptop's
   integrated graphics), 'low' (software rendering, or a machine that cannot keep up). Chosen from the GPU's name when
   the stage is made, and stepped down while it runs if frames come slower than ~30 a second. ?q3d=low|mid|high says it outright. */
const TIERS = { high: { dpr: 1.75, shadow: 2048 }, mid: { dpr: 1.25, shadow: 1536 }, low: { dpr: 1, shadow: 1024 } };
let Q = TIERS.high, tier = 'high';
function tierOf(renderer) {
  try { const said = new URLSearchParams(globalThis.location?.search || '').get('q3d'); if (TIERS[said]) return said; } catch { /* no location */ }
  try {
    const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'), name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    if (/swiftshader|llvmpipe|software|basic render/i.test(name)) return 'low';
    if (/intel|mali|adreno|powervr|apple gpu/i.test(name) && !/arc|iris xe/i.test(name)) return 'mid';
  } catch { /* unknown: the best, stepped down if it cannot keep up */ }
  return 'high';
}
let PARTS = null;
/** The kit of parts (js/render/parts3d.js), made once. */
const parts = () => (PARTS ||= makeParts(THREE, tex, TEX));
/* The ground's colour drifts over tens of metres, as a real field's does, so its texture never reads as tiles. */
function macro(mat, amt = 0.22) {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWp;
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
{ float n = vn(vWp.xz * 0.031) * 0.55 + vn(vWp.xz * 0.13) * 0.3 + vn(vWp.xz * 0.6) * 0.15; diffuseColor.rgb *= 1.0 + (n - 0.5) * ${amt.toFixed(3)}; }`);
  };
  mat.customProgramCacheKey = () => `macro${amt}`;
  return mat;
}
const fine = (fn, ok) => { try { const v = fn(); return v && ok(v) ? v : null; } catch (e) { console.error('models3d', e); return null; } };
// (who: what the question calls them — a zombie, a chef — and so what they wear, js/scene/people.js; anyone it only calls
// a person is the plain figure, the second of them in another shirt)
const person = (suit, who, second) => {
  const f = fine(() => KIT.figure?.figure(THREE, suit), (v) => v.isObject3D) || figure(suit); if (suit || !(who || second)) return f;
  const W = dressOf(who).wears || (second ? { top: 0x2f7f9a, leg: 0x4a4036, hair: 0x6b4626 } : null); return (W && fine(() => KIT.dress?.dress(THREE, f, W), (v) => v?.isObject3D)) || f;
};

const std = (o) => new THREE.MeshStandardMaterial(o);
const gloss = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.18, ...o });
function mesh(geo, mat, cast = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; }
const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
/** Lay a unit-high rod (y from −½ to ½) from one point of the motion's plane to another. */
function span(m, x0, y0, x1, y1, thick) {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1e-6;
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); m.rotation.z = Math.atan2(dy, dx) - Math.PI / 2; m.scale.set(thick, l, thick);
}

/** What the metal and the wet things mirror: a sky over a ground, and one bright patch for the sun. */
function mirror(renderer, name, K) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, map: tex(`envsky-${name}`, 8, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, K.top); q.addColorStop(0.47, K.low); q.addColorStop(0.53, '#8a8f78'); q.addColorStop(1, '#4b4f41'); g.fillStyle = q; g.fillRect(0, 0, w, h); }) })));
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(7, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(K.sun).multiplyScalar(13), toneMapped: false })); lamp.position.set(K.dir[0] * 22, K.dir[1] * 22, K.dir[2] * 22 + 6); s.add(lamp);
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(s, 0.03); pm.dispose();
  return rt.texture;
}

/* ── the things: each is made one unit big and sized where it is used ───────────── */

function figure(suit) {
  const g = new THREE.Group(), fat = suit ? 1.4 : 1;
  const skin = std({ color: 0xdca77c, roughness: 0.75 }), top = std({ color: suit ? 0xf3f3f0 : 0xd6453f, roughness: suit ? 0.55 : 0.85 }), leg = std({ color: suit ? 0xe4e4df : 0x2b3444, roughness: 0.85 }), shoe = std({ color: suit ? 0xb9bec6 : 0x191b20, roughness: 0.6 });
  const part = (geo, mat, x, y, z, rz = 0) => { const m = mesh(geo, mat); m.position.set(x, y, z); m.rotation.z = rz; g.add(m); return m; };
  for (const s of [-1, 1]) {
    part(new THREE.CapsuleGeometry(0.052 * fat, 0.33, 6, 12), leg, s * 0.012, 0.255, s * 0.065 * fat, s * 0.05);
    part(new THREE.BoxGeometry(0.15 * fat, 0.05, 0.075 * fat), shoe, 0.035, 0.026, s * 0.065 * fat);
  }
  part(new THREE.CapsuleGeometry(0.105 * fat, 0.2, 8, 18), top, 0, 0.63, 0);
  part(new THREE.CapsuleGeometry(0.04 * fat, 0.25, 6, 10), top, -0.02, 0.63, -0.15 * fat, -0.12);
  part(new THREE.CapsuleGeometry(0.04 * fat, 0.25, 6, 10), top, 0.1, 0.76, 0.15 * fat, -1.05);          // the arm that threw, still up
  if (suit) {
    part(new THREE.SphereGeometry(0.125, 28, 20), std({ color: 0xf6f6f3, roughness: 0.35 }), 0, 0.89, 0);
    part(new THREE.SphereGeometry(0.1, 24, 16, 0, Math.PI), std({ color: 0xd9a531, roughness: 0.12, metalness: 1 }), 0.035, 0.89, 0).rotation.y = Math.PI / 2;
    part(new THREE.BoxGeometry(0.11, 0.3, 0.26), std({ color: 0xdedfe2, roughness: 0.6 }), -0.17, 0.66, 0);
  } else {
    part(new THREE.SphereGeometry(0.085, 24, 18), skin, 0.005, 0.9, 0);
    part(new THREE.SphereGeometry(0.088, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), std({ color: 0x3a2a1c, roughness: 0.9 }), -0.004, 0.905, 0);
  }
  return g;
}

function lorry() {
  // one unit long, its tail at x = 0 (where the ball leaves it) and its cab at the front
  const g = new THREE.Group(), steel = std({ color: 0x2a2d33, roughness: 0.55, metalness: 0.6 }), plank = std({ map: TEX.wood(), roughness: 0.8 }), paint = gloss(0x2f6fd0);
  const add = (geo, mat, x, y, z) => { const m = at(mesh(geo, mat), x, y, z); g.add(m); return m; };
  add(new THREE.BoxGeometry(0.96, 0.035, 0.2), steel, 0.5, 0.125, 0);
  add(new THREE.BoxGeometry(0.68, 0.03, 0.3), plank, 0.34, 0.16, 0);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.68, 0.075, 0.012), plank, 0.34, 0.21, s * 0.146);
  add(new THREE.BoxGeometry(0.012, 0.13, 0.3), plank, 0.674, 0.235, 0);
  add(new THREE.BoxGeometry(0.26, 0.24, 0.29), paint, 0.83, 0.25, 0);
  add(new THREE.BoxGeometry(0.1, 0.1, 0.25), std({ color: 0x9fc4e6, roughness: 0.05, metalness: 0.9 }), 0.915, 0.3, 0);
  add(new THREE.BoxGeometry(0.02, 0.05, 0.3), steel, 0.965, 0.125, 0);
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.018, 12, 8), std({ color: 0xfff3c8, emissive: 0xffe9a8, emissiveIntensity: 0.9 }), 0.962, 0.17, s * 0.105);
  const wheels = [];
  const tyre = std({ color: 0x15161a, roughness: 0.9 }), hub = std({ color: 0xc8ccd2, roughness: 0.3, metalness: 0.9 });
  for (const x of [0.13, 0.27, 0.83]) for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(x, 0.062, s * 0.125);
    const t = mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.05, 28), tyre); t.rotation.x = Math.PI / 2; w.add(t);
    const h = mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.054, 6), hub, false); h.rotation.x = Math.PI / 2; w.add(h);
    g.add(w); wheels.push(w);
  }
  return { g, wheels, r: 0.062 };
}

function sailingShip() {
  const hull = new THREE.Group(), tall = new THREE.Group(), wood = std({ map: TEX.wood(), color: 0xb98a5c, roughness: 0.7 }), dark = std({ color: 0x4a3120, roughness: 0.8 });
  // the side of the hull as the flat stage draws it, given a beam
  const s = new THREE.Shape(); s.moveTo(-0.62, 0); s.lineTo(0.5, 0); s.quadraticCurveTo(0.45, -0.15, 0.3, -0.2); s.lineTo(-0.5, -0.2); s.quadraticCurveTo(-0.6, -0.12, -0.62, 0);
  const h = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.05, bevelSegments: 5, curveSegments: 14 }).translate(0, 0, -0.08), wood); hull.add(h);
  hull.add(at(mesh(new THREE.BoxGeometry(1.1, 0.012, 0.2), std({ color: 0xead9b4, roughness: 0.85 })), -0.06, 0.004, 0));
  for (const z of [-0.125, 0.125]) hull.add(at(mesh(new THREE.BoxGeometry(1.1, 0.03, 0.012), dark), -0.06, 0.02, z));
  hull.add(at(mesh(new THREE.BoxGeometry(0.16, 0.06, 0.13), dark), -0.42, 0.035, 0));
  hull.add(at(mesh(new THREE.BoxGeometry(1.1, 0.024, 0.268), std({ color: 0xefe6cf, roughness: 0.6 })), -0.06, -0.03, 0));
  hull.add(at(mesh(new THREE.BoxGeometry(1.02, 0.03, 0.27), std({ color: 0x7a2a22, roughness: 0.7 })), -0.08, -0.17, 0));
  const sprit = mesh(new THREE.CylinderGeometry(1, 1, 1, 8), dark); span(sprit, 0.46, 0.012, 0.68, 0.07, 0.006); hull.add(sprit);
  // the mast, its top, the sail behind it: one unit tall, stretched to the mast's own height
  tall.add(mesh(new THREE.CylinderGeometry(0.008, 0.012, 1, 12).translate(0, 0.5, 0), dark));
  const sl = new THREE.Shape(); sl.moveTo(-0.012, 0.9); sl.quadraticCurveTo(-0.44, 0.52, -0.012, 0.12); sl.lineTo(-0.012, 0.9);
  const sail = mesh(new THREE.ShapeGeometry(sl, 18), std({ color: 0xf7f1e2, roughness: 0.95, side: THREE.DoubleSide })); sail.position.z = -0.02; tall.add(sail);
  const cloth = std({ color: 0xf7f1e2, roughness: 0.95, side: THREE.DoubleSide });
  const jb = new THREE.Shape(); jb.moveTo(0.014, 0.84); jb.quadraticCurveTo(0.2, 0.4, 0.5, 0.05); jb.lineTo(0.014, 0.16); jb.lineTo(0.014, 0.84);
  const jib = mesh(new THREE.ShapeGeometry(jb, 14), cloth); jib.position.z = -0.03; tall.add(jib);
  const rope = new THREE.LineBasicMaterial({ color: 0x33261a });
  for (const [x, y] of [[0.66, 0.05], [-0.6, 0.02], [0.3, 0.0], [-0.3, 0.0]]) tall.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.96, 0), new THREE.Vector3(x, y, 0)]), rope));
  const top = new THREE.Group();
  top.add(at(mesh(new THREE.BoxGeometry(0.09, 0.016, 0.09), dark), 0, -0.035, 0));
  const fl = new THREE.Shape(); fl.moveTo(0, 0.03); fl.lineTo(-0.085, 0.0); fl.lineTo(0, -0.03);
  top.add(at(mesh(new THREE.ShapeGeometry(fl), std({ color: 0xe5484d, roughness: 0.8, side: THREE.DoubleSide })), 0, 0.0, 0));
  return { hull, tall, top };
}

/* How big each thing is, in metres. (A ball is a little larger than life, so that it can be seen across a field.) */
const SIZE = { ball: { football: 0.2, tennisBall: 0.13, shot: 0.16, cricketBall: 0.13, bullet: 0.03, banana: 0.24, basketball: 0.22, golfBall: 0.09, stone: 0.15, apple: 0.12, snowball: 0.14, parcel: 0.24 }, truck: 9, ship: 14, bead: 0.075 };
/** Where a mover's middle is above its point, how wide it is, how tall: for whoever labels it. */
function sizeOf(b) {
  if (b.size) return b.size;
  const s = b.sprite;
  if (SIZE.ball[s]) return { lift: SIZE.ball[s], r: SIZE.ball[s], top: 2 * SIZE.ball[s] };
  if (s === 'truck' || s === 'bus') return { lift: 1.3, r: 1.8, top: SIZE.truck * 0.34, dx: SIZE.truck / 2 };
  if (s === 'car') return { lift: 0.7, r: 1.6, top: 1.6 };
  if (s === 'ship') return { lift: 0, r: 1, top: 1 };
  if (s === 'bead') return { lift: 0, r: SIZE.bead, top: SIZE.bead };
  if (s === 'none') return { lift: 0, r: 0.2, top: 0.3 };
  if (s === 'monkey') return { lift: -0.6, r: 0.7, top: 0.55 };
  if (s === 'mass' || s === 'block') { const q = s === 'mass' ? 0.36 * Math.cbrt(b.kg || 1) : 0.4; return { lift: q / 2, r: q * 0.6, top: q * 1.15 }; }
  const H = s === 'astronaut' ? 1.85 : 1.75; return { lift: H * 0.5, r: H * 0.4, top: H };
}
const BALL = {
  football: () => std({ map: TEX.ball(), roughness: 0.5 }),
  tennisBall: () => std({ color: 0xd3ea45, roughness: 0.95 }),
  shot: () => std({ color: 0x4c5058, roughness: 0.32, metalness: 0.95 }),
  cricketBall: () => std({ color: 0xb3261e, roughness: 0.35 }),
  basketball: () => std({ color: 0xd8692a, roughness: 0.75, bumpMap: TEX.grass(), bumpScale: 0.4 }),
  golfBall: () => std({ color: 0xf8f8f4, roughness: 0.4, bumpMap: TEX.moon(), bumpScale: 0.6 }),
  stone: () => std({ color: 0x8a8580, roughness: 0.95, flatShading: true }),
  apple: () => new THREE.MeshPhysicalMaterial({ color: 0xc0302a, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.3 }),
  snowball: () => std({ color: 0xf4f7fb, roughness: 0.9, bumpMap: TEX.sand(), bumpScale: 0.8 }),
  parcel: () => std({ color: 0xc49a66, roughness: 0.9 }),
};
/* (a few are not balls: a stone is lumpy, a parcel is a box, an apple has a stalk) */
const SHAPE = { stone: () => { const g = new THREE.DodecahedronGeometry(1, 1), p = g.attributes.position, q = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); const n = 1 + 0.12 * Math.sin(q.x * 7 + q.y * 3) * Math.cos(q.z * 5); p.setXYZ(i, q.x * n, q.y * n * 0.8, q.z * n); } g.computeVertexNormals(); return g; }, parcel: () => new THREE.BoxGeometry(1.5, 1.1, 1.2) };

/* ANYTHING WITH A NAME (b.sprite 'named', b.noun): a cup is a cup, a dog a dog, as a described scene draws them
   (js/render/sketch3d.js figureOf: people, animals, vehicles, and every thing in js/scene/objects.js). Its file is
   fetched the first time something needs it; the thing is put on its mover as soon as it is here. */
let NAMED = null, namedOn = null;
/** resolves once the named things' own builder is in (it is asked for by the first mover that needs it) */
export const named3 = () => (namedOn ||= Promise.all([import('./sketch3d.js'), import('./objects3d.js')]).then(([S, O]) => { NAMED = { figureOf: S.figureOf, O: O.makeObjects(THREE, TEX) }; if (typeof window !== 'undefined') window.dispatchEvent?.(new Event('resize')); }).catch((e) => { namedOn = null; console.error('named3', e); }));
function namedMover(b) {
  const g = new THREE.Group(); let f = null;
  const fill = () => {
    if (f || !NAMED) return; f = fine(() => NAMED.figureOf({ THREE, P: parts(), TEX, tiled, person: (suit, who, second) => person(!!suit, who, second) }, NAMED.O, b.noun, { second: b.second }), (v) => v?.o?.isObject3D) || { o: mesh(SHAPE.parcel(), BALL.parcel()), h: 1.1, L: 1.5, flat: 1 };
    // (a small thing is drawn larger than life out of doors, as the balls are, so that it can be seen across a field)
    const long = Math.max(f.h || 0, f.L || 0, 1e-3), k = Math.max(1, (b.least || 0) / long), mid = (f.h * k) / 2, turn = new THREE.Group(), own = new THREE.Group(); own.add(f.o); own.scale.setScalar(k); own.position.y = -mid; if (f.flat) own.position.y = 0; turn.add(own); g.add(turn); Object.assign(f, { turn, mid }); g.traverse((q) => { if (q.isMesh) q.castShadow = true; });
    b.size = { lift: mid, r: Math.max(f.L * k, 0.05) / 2, top: 2 * mid };
  };
  fill(); if (!f) named3().then(fill);
  return { o: g, place(p, t = 0, now = 0) {
    fill(); g.position.set(p.x, p.y, 0); if (!f) return;
    const te = b.tEnd ?? Infinity, v = b.vel(Math.min(Math.max(t, 0), te)), air = t > 0 && t < te, loose = !f.person && !f.step && !f.roll && !f.fly;
    // (a thing turns slowly over as it goes, and is set down the way up it is; whoever jumps stays upright)
    f.turn.position.y = f.mid; f.turn.rotation.z = loose ? -Math.PI * 2 * Math.min(1, Math.max(0, t / (Number.isFinite(te) && te > 0 ? te : 1))) * (b.turns ?? 1) : f.roll && Math.abs(v.x) > 0.01 && air && Math.abs(v.y) > 0.01 ? Math.max(-0.6, Math.min(0.5, Math.atan2(v.y, Math.abs(v.x)) * 0.5)) : 0;
    f.roll?.(p.x); f.step?.(p.x); f.fly?.(now); f.live?.({ act: air ? 'jump' : 'stand', now, t });
  } };
}

/** A mover, and how to put it where the engine says it is. (The sizes are the flat stage's own, so the two views agree.) */
function mover(b) {
  const s = b.sprite;
  if (s === 'none') return { o: new THREE.Group(), place() {} };   // (a mover its place's set draws itself)
  if (s === 'named') return namedMover(b);
  if (s === 'bullet') {
    // a jacketed round, drawn larger than life (a real one is 9 mm), nose along its velocity, spinning on its axis
    const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(new THREE.Vector2(u < 0.55 ? 1 : Math.sqrt(Math.max(0, 1 - ((u - 0.55) / 0.45) ** 2)), u * 3.4 - 1.7)); }
    pts.unshift(new THREE.Vector2(0, -1.7)); pts.push(new THREE.Vector2(0, 1.7));
    const m = mesh(new THREE.LatheGeometry(pts, 24), new THREE.MeshPhysicalMaterial({ color: 0xc8733f, metalness: 1, roughness: 0.22, clearcoat: 0.6 }));
    const g = new THREE.Group(); g.add(m); m.rotation.z = -Math.PI / 2;
    return { o: g, place(p, t = 0) { const R = SIZE.ball.bullet, v = b.vel(t); g.scale.setScalar(R); g.position.set(p.x, p.y + R, 0); g.rotation.z = (v.x || v.y) ? Math.atan2(v.y, v.x) : (b.second ? -Math.PI / 2 : 0); m.rotation.y = p.x * 3 + p.y * 3; } };
  }
  if (s === 'banana') {
    const g = new THREE.Group(), arc = mesh(new THREE.TorusGeometry(1, 0.28, 12, 24, 2.1), std({ color: 0xf2d13c, roughness: 0.55 }));
    arc.rotation.z = Math.PI - 1.05 + Math.PI; g.add(arc);
    const tip = at(mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.4, 8), std({ color: 0x5a4320, roughness: 0.8 })), -0.5, 0.86, 0); tip.rotation.z = 0.5; g.add(tip);
    return { o: g, place(p, t = 0) { g.scale.setScalar(SIZE.ball.banana); g.position.set(p.x, p.y + SIZE.ball.banana, 0); g.rotation.z = -t * 9; } };
  }
  if (s === 'monkey') {
    const fig = fine(() => KIT.monkey?.monkey(THREE), (v) => v.isObject3D) || at(mesh(new THREE.CapsuleGeometry(0.14, 0.3, 6, 12), std({ color: 0x6b4426, roughness: 0.9 })), 0, -0.3, 0);
    // (larger than life, as the banana is, so that it can be seen across the clearing: the scenario says so)
    const g = new THREE.Group(); g.add(fig); fig.scale.setScalar(2.1);
    return { o: g, place(p, t = 0, now = 0) { g.position.set(p.x, p.y, 0); const cAt = 'catchAt' in b ? (b.catchAt ?? Infinity) : (b.tEnd ?? Infinity), toGo = cAt - t;
      fig.userData.animate?.({ t, now, falling: t > 0 && t < (b.tEnd ?? Infinity), caught: t >= cAt - 1e-6 && t > 0, reach: t > 0 && toGo < 0.16 ? clamp(1 - toGo / 0.16, 0, 1) : 0 }); } };
  }
  if (BALL[s]) {
    const m = mesh(SHAPE[s] ? SHAPE[s]() : new THREE.SphereGeometry(1, 40, 28), BALL[s]());
    if (s === 'apple') { const st = mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.5, 6), std({ color: 0x4a3520, roughness: 0.9 })); st.position.y = 1.05; m.add(st); }
    return { o: m, place(p, t = 0) { const R = b.sizeAt?.(t) || b.size?.r || SIZE.ball[s]; m.scale.setScalar(R); m.position.set(p.x, p.y + R, 0); m.rotation.z = -p.x * 0.6; } };
  }
  if (s === 'truck' || s === 'bus') {
    const t = fine(() => KIT.truck?.lorry(THREE, tex), (v) => v.g?.isObject3D && Array.isArray(v.wheels) && v.r > 0) || lorry();
    return { o: t.g, place(p) { const L = SIZE.truck; t.g.scale.setScalar(L); t.g.position.set(p.x, p.y, 0); for (const w of t.wheels) w.rotation.z = -p.x / (t.r * L); } };
  }
  if (s === 'car') {
    // the kit of parts' saloon (js/render/parts3d.js), its middle over its point, tilted with the road it is on
    const c = fine(() => parts().car(b.second ? 0x2f7a5a : 0xb8322c), (v) => v.o?.isObject3D);
    if (c) return { o: c.o, place(p) { c.o.position.set(p.x, p.y, 0); c.o.rotation.z = b.tilt || 0; for (const w of c.wheels) w.rotation.z = -p.x / c.r; } };
    const g = new THREE.Group(), paint = gloss(b.second ? 0x2f9a6a : 0xd23a34), dark = std({ color: 0x17181c, roughness: 0.8 }), wheels = [];
    g.add(at(mesh(new THREE.BoxGeometry(4.3, 0.62, 1.76), paint), 0, 0.62, 0), at(mesh(new THREE.BoxGeometry(2.3, 0.56, 1.56), std({ color: 0x9fc4e6, roughness: 0.08, metalness: 0.85 })), -0.2, 1.2, 0), at(mesh(new THREE.BoxGeometry(2.36, 0.06, 1.6), paint), -0.2, 1.5, 0));
    for (const x of [-1.35, 1.35]) for (const sd of [-1, 1]) { const w = mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 20), dark); w.rotation.x = Math.PI / 2; w.position.set(x, 0.34, sd * 0.82); g.add(w); wheels.push(w); }
    return { o: g, place(p) { g.position.set(p.x, p.y, 0); for (const w of wheels) w.rotation.y = -p.x / 0.34; } };
  }
  if (s === 'ship') {
    const sh = fine(() => KIT.ship?.sailingShip(THREE, tex), (v) => v.hull?.isObject3D && v.tall?.isObject3D && v.top?.isObject3D) || sailingShip(), g = new THREE.Group(); g.add(sh.hull, sh.tall, sh.top);
    // the arm at the masthead the ball hangs from, out ahead of the mast (b.arm, the engine's), with a stay and a little cup at its end
    const arm = new THREE.Group(), A = b.arm || 0;
    if (A > 0) {
      const wood = std({ color: 0x5a3a22, roughness: 0.7 }), iron = std({ color: 0x2a2a2e, roughness: 0.45, metalness: 0.6 });
      arm.add(at(mesh(new THREE.CylinderGeometry(0.06, 0.08, A + 0.25, 12).rotateZ(Math.PI / 2), wood), (A + 0.25) / 2 - 0.12, 0, 0));
      const stay = mesh(new THREE.CylinderGeometry(1, 1, 1, 6), iron); span(stay, 0, 0.9, A, 0.02, 0.014); arm.add(stay);
      arm.add(at(mesh(new THREE.TorusGeometry(0.11, 0.022, 8, 20).rotateX(Math.PI / 2), iron), A, -0.06, 0));
      g.add(arm);
    }
    return { o: g, place(p) { const L = SIZE.ship, m = Math.max(b.mast - p.y, 0.1); sh.hull.scale.setScalar(L); sh.tall.scale.set(L, m, L); sh.top.scale.setScalar(L); sh.top.position.y = m; arm.position.set(0, m + 0.08, 0); g.position.set(p.x, p.y, 0); } };
  }
  if (s === 'hammer') {
    // a geologist's hammer, held by the end of its handle, the handle out to the side (−x) and the head upright at its
    // end: its point is the bottom of the head, the grip 6 cm above it (where the astronaut's hand is: stage3 moondropLike)
    const g = new THREE.Group(), wood = std({ map: TEX.wood(), color: 0xa8743f, roughness: 0.55 }), iron = std({ color: 0x8e959e, roughness: 0.32, metalness: 0.95 });
    g.add(at(mesh(new THREE.CylinderGeometry(0.016, 0.019, 0.36, 12).rotateZ(Math.PI / 2), wood), -0.16, 0.06, 0));
    g.add(at(mesh(new THREE.BoxGeometry(0.036, 0.075, 0.04), iron), -0.33, 0.085, 0));                                  // the striking end, up
    g.add(at(mesh(new THREE.ConeGeometry(0.02, 0.07, 4).rotateZ(Math.PI).rotateY(Math.PI / 4), iron), -0.33, 0.012 + 0.035, 0));   // the pick, down
    return { o: g, place(p) { g.position.set(p.x, p.y, 0); } };
  }
  if (s === 'feather') {
    // a falcon's feather held by its quill, the vane out to the side (+x), drooping a little: its point is the vane's
    // tip, the lowest of it, the quill 6 cm above
    const ft = tex('feather', 256, 64, (c, w, h) => {
      c.clearRect(0, 0, w, h); const m = h / 2;
      for (let i = 0; i < 120; i++) { const x = 28 + (i / 120) * (w - 34), half = (h * 0.42) * Math.sin(Math.PI * Math.min(1, (x - 20) / (w - 20)) ** 0.8);
        c.strokeStyle = i % 9 < 4 ? 'rgba(92,64,40,0.95)' : 'rgba(196,170,132,0.95)'; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(x, m); c.lineTo(x + 7, m - half); c.moveTo(x, m); c.lineTo(x + 7, m + half * 0.8); c.stroke(); }
      c.strokeStyle = '#efe6d6'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, m); c.lineTo(w, m); c.stroke();
    });
    const g = new THREE.Group(), vane = mesh(new THREE.PlaneGeometry(0.26, 0.065), new THREE.MeshStandardMaterial({ map: ft, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.9 }));
    vane.position.set(0.13, 0, 0); const arm = new THREE.Group(); arm.add(vane); arm.rotation.z = -Math.atan2(0.055, 0.26); arm.position.set(0, 0.06, 0); g.add(arm);
    return { o: g, place(p) { g.position.set(p.x, p.y, 0); } };
  }
  if (s === 'arrow') {
    // an arrow, its point at the engine's point, lying along its velocity: a shaft, a steel head, three fletches
    const g = new THREE.Group(), L = 0.9, R = 0.008;
    g.add(at(mesh(new THREE.CylinderGeometry(R, R, L, 8).rotateZ(Math.PI / 2), std({ color: 0xc8a06a, roughness: 0.5 })), -L / 2 - 0.04, 0, 0));
    g.add(at(mesh(new THREE.ConeGeometry(0.016, 0.06, 4).rotateZ(-Math.PI / 2), std({ color: 0x9aa3ae, roughness: 0.25, metalness: 0.95 })), -0.03, 0, 0));
    const fl = new THREE.MeshStandardMaterial({ color: 0xd9262b, roughness: 0.7, side: THREE.DoubleSide }), fw = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.7, side: THREE.DoubleSide });
    for (let i = 0; i < 3; i++) { const v = mesh(new THREE.PlaneGeometry(0.12, 0.04).translate(0, 0.026, 0), i ? fw : fl, false); v.position.x = -L + 0.02; v.rotation.x = (i * 2 * Math.PI) / 3; g.add(v); }
    g.add(at(mesh(new THREE.CylinderGeometry(R * 1.4, R * 1.4, 0.02, 8).rotateZ(Math.PI / 2), std({ color: 0x25262b, roughness: 0.5 })), -L - 0.035, 0, 0));
    return { o: g, place(p, t = 0) { const te = Math.min(Math.max(t, 0), (b.tEnd ?? 1e9) - 1e-4), v = b.vel(te); g.position.set(p.x, p.y, 0); g.rotation.z = Math.atan2(v.y, v.x); } };
  }
  if (s === 'bead') {
    const m = mesh(new THREE.SphereGeometry(1, 28, 20), std({ color: b.second ? 0xc0407a : 0xd9a441, roughness: 0.22, metalness: 0.9 }));
    return { o: m, place(p) { m.scale.setScalar(SIZE.bead); m.position.set(p.x, p.y, 0); } };
  }
  if (s === 'mass' || s === 'block') {
    const g = new THREE.Group();
    if (s === 'mass') {
      // a slotted iron laboratory mass: a painted cylinder, a brass band, a hook on top (the lighter one a paler grey)
      g.add(mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.92, 32).translate(0, 0.46, 0), std({ color: b.second ? 0x6b7380 : 0x30353d, roughness: 0.42, metalness: 0.55 })));
      g.add(mesh(new THREE.CylinderGeometry(0.405, 0.405, 0.08, 32).translate(0, 0.74, 0), std({ color: 0xd9a441, roughness: 0.25, metalness: 0.95 })));
      g.add(mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.1, 12).translate(0, 0.97, 0), std({ color: 0xd9a441, roughness: 0.25, metalness: 0.95 })));
    } else g.add(mesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), std({ color: b.second ? 0xc2457a : 0x3f79c4, roughness: 0.28, metalness: 0.1 })));
    g.add(at(mesh(new THREE.TorusGeometry(0.09, 0.025, 8, 20), std({ color: 0x3a3d44, roughness: 0.4, metalness: 0.9 })), 0, 1.06, 0));
    return { o: g, size: () => (s === 'mass' ? 0.36 * Math.cbrt(b.kg || 1) : 0.4), place(p) { g.scale.setScalar(this.size()); g.position.set(p.x, p.y, 0); } };
  }
  const fig = person(s === 'astronaut', b.who || b.noun, b.second), H = (s === 'astronaut' ? 1.85 : 1.75) * (s === 'astronaut' ? 1 : dressOf(b.who || b.noun).tall), x0 = b.pos(0).x; let way = b.pos(b.tEnd ?? 0).x < x0 - 0.05 ? -1 : 1;
  return { o: fig, place(p, t = 0, now = 0) {
    const vx = b.vel(t).x; if (Math.abs(vx) > 0.02) way = vx < 0 ? -1 : 1;
    fig.scale.setScalar(H * (b.vscaleAt ? b.vscaleAt(t) : 1)); fig.position.set(p.x, p.y, p.z || 0); fig.rotation.set(0, way < 0 ? Math.PI : 0, 0);
    const v = b.vel(t), act = fig.userData.animate; if (!act) return;
    // what the engine says it is doing is what it does: going up and down is a jump, along is a run
    // (hanging by the hands from a rope or a trapeze: along the line of it, the legs trailing)
    if (b.swings && b.segs?.some((q) => q.kind === 'swing' && t >= q.t0 - 1e-6 && t <= q.t1 + 1e-6)) { const s = b.swings, u = Math.atan2(p.x - s.x, s.y - p.y), k = clamp(v.x * 0.05, -0.35, 0.35); fig.rotation.set(0, 0, u);
      // (sat on the seat, hands on the chains, the legs out as it goes forward and tucked as it comes back)
      if (s.seat) { const X = 0.29 * H, Y = -0.235 * H; fig.position.x += X * Math.cos(u) - Y * Math.sin(u); fig.position.y += X * Math.sin(u) + Y * Math.cos(u); act({ act: 'stand', now, pose: { hN: 1.5, hF: 1.5, kN: 1.15 - 2.2 * k, kF: 1.15 - 2.2 * k, sN: 0.75, sF: 0.75, eN: 1.75, eF: 1.75, aN: 0.12, aF: 0.12, gN: 1, gF: 1, lean: -0.12 - 0.4 * k } }); return; }
      act({ act: 'stand', now, pose: { sN: 3.05, sF: 3.05, eN: 0.08, eF: 0.08, aN: 0.12, aF: 0.12, gN: 1, gF: 1, lean: 0, hN: 0.12 - k, hF: 0.02 - k, kN: 0.28, kF: 0.2, head: 0.15 } }); return; }
    if (b.towed) { act({ act: 'stand', now, pose: { lean: 0.22, chest: 0.05, head: -0.1, hN: 0.42, hF: 0.34, kN: 0.62, kF: 0.5, sN: 1.45, sF: 1.45, eN: 0.08, eF: 0.08, aN: 0.05, aF: 0.05, gN: 1.1, gF: 1.1 } }); return; }
    if (b.sits && !b.flight) { const u = b.sits; act({ act: 'sit', now }); fig.rotation.z = -u; fig.position.x += way * H * 0.2 * Math.cos(u); fig.position.y -= H * (0.2 * Math.sin(u) + 0.012); return; }
    if (b.ay) act({ act: 'jump', u: t - (b.t0 || 0), vy: v.y, land: isFinite(b.tEnd) && t >= b.tEnd ? t - b.tEnd : undefined, now, slow: Math.sqrt(9.81 / Math.max(Math.abs(b.ay), 0.5)) ** 0.5 });
    else if (Math.abs(v.x) > 0.05) act({ act: Math.abs(v.x) / H < 1.15 ? 'walk' : 'run', dist: Math.abs(p.x - x0) / H / (b.vscaleAt ? b.vscaleAt(t) : 1), now });
    else act({ act: 'stand', now });
  } };
}

/** A tree's crown: a lumpy ball, darker underneath where the leaves shade each other. */
let CROWN = null;
function crownGeo() {
  if (CROWN) return CROWN;
  const g = new THREE.SphereGeometry(1, 28, 18), p = g.attributes.position, c = [], q = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    q.fromBufferAttribute(p, i); const n = 1 + 0.13 * Math.sin(q.x * 5.1 + q.y * 3.3) * Math.cos(q.z * 4.7 - q.y * 2.1) + 0.07 * Math.sin(q.x * 11 + q.z * 9);
    p.setXYZ(i, q.x * n, q.y * n * 0.92, q.z * n); const v = 0.55 + 0.6 * Math.max(0, Math.min(1, (q.y + 0.9) / 1.8)); c.push(v, v, v);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
  return (CROWN = g);
}

/* ── the place ─────────────────────────────────────────────────────────────────── */

/** The sky all round, a camera inside it: the colour from the zenith down to a band of haze at the horizon (the
    fog's own colour, so the ground meets it without a seam), the sun's glow and its disc, clouds or stars painted once. */
function skyDome(name, K, far) {
  const big = !!K.stars, t = tex(`clouds-${name}`, big ? 2048 : 1024, big ? 1024 : 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const q = rng(name.length * 31 + 7);
    if (K.stars) for (let i = 0; i < 1400; i++) { const y = q() * h * 0.46, a = (0.25 + q() * q() * 0.75) * (1 - y / (h * 0.5)), r = q() < 0.04 ? 1.1 : 0.6; g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(q() * w, y, r, 0, 7); g.fill(); }   // (points, not squares: painted at twice the size the clouds need)
    if (K.cloud) for (let i = 0; i < 22; i++) {
      // long, low, layered: a fair-weather sky, thinner towards the zenith
      const cx = q() * w, cy = h * (0.3 + q() * 0.17), cw = 60 + q() * 150;
      // (each puff drawn again a width to either side: the dome's texture meets itself round the back, without a seam)
      for (let j = 0; j < 11; j++) { const x0 = cx + (q() - 0.5) * cw * 2, y = cy + (q() - 0.5) * cw * 0.12, r = cw * (0.2 + q() * 0.3), a = 0.32 + q() * 0.2; for (const x of [x0 - w, x0, x0 + w]) { const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, `rgba(${K.cloud},${a})`); rg.addColorStop(1, `rgba(${K.cloud},0)`); g.fillStyle = rg; g.save(); g.translate(x, y); g.scale(1, 0.32); g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); } }
    }
  });
  const col = (c) => new THREE.Color(c), dl = K.disc ? Math.hypot(...K.disc) : 1;
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({
    uniforms: { top: { value: col(K.top) }, low: { value: col(K.low) }, haze: { value: col(far || K.low) }, sunCol: { value: col(K.sun).multiplyScalar(name === 'moon' ? 0.2 : name === 'night' ? 0.5 : 1) }, sunDir: { value: new THREE.Vector3(...(K.disc || [0, -1, 0])).divideScalar(dl) }, clouds: { value: t }, disc: { value: K.disc ? (name === 'moon' ? 0.0004 : 0.00045) : 0 } },
    vertexShader: 'varying vec3 vDir; varying vec2 vUv; void main() { vDir = position; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 top, low, haze, sunCol, sunDir; uniform sampler2D clouds; uniform float disc; varying vec3 vDir; varying vec2 vUv;
      void main() {
        vec3 d = normalize(vDir); float h = d.y;
        vec3 c = mix(low, top, pow(smoothstep(0.0, 0.62, h), 0.8));
        c = mix(haze, c, smoothstep(-0.01, 0.09, h));
        float s = max(dot(d, sunDir), 0.0);
        if (disc > 0.0) { c += sunCol * (pow(s, 5.0) * 0.16 + pow(s, 48.0) * 0.38); c = mix(c, vec3(1.0, 0.98, 0.94) * 1.6, smoothstep(1.0 - disc * 1.6, 1.0 - disc, s)); }
        vec4 cl = texture2D(clouds, vUv);
        c = mix(c, cl.rgb * (0.9 + 0.35 * pow(s, 3.0)), cl.a * smoothstep(-0.02, 0.08, h));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  }));
  m.renderOrder = -10; m.frustumCulled = false; return m;
}
const disc = (rgb) => tex(`disc-${rgb}`, 128, 128, (g, w, h) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.1, `rgba(${rgb},1)`); r.addColorStop(0.16, `rgba(${rgb},0.5)`); r.addColorStop(0.45, `rgba(${rgb},0.14)`); r.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = r; g.fillRect(0, 0, w, h); });

function build(o, envFor, sets) {
  const { f, k, w, h } = o, kind = f.scene.backdrop, box = f.scene.box, wide = w / k, camX = (box.xLo + box.xHi) / 2, px = 0.01, fp = 0.05, r = rng(9);
  const indoor = kind === 'room', open0 = kind !== 'lab' && kind !== 'earthmoon' && !indoor, mood = open0 && LIGHT[f.scene.mood] ? f.scene.mood : open0 && MOOD[f.id] ? MOOD[f.id] : 'day', K0 = LIGHT[indoor ? 'room' : mood];
  // (a scene may move the sun and the exposure for itself: on the snow a lower sun from the side, so its shadows are long and blue and the white is not burnt out)
  const K = f.scene.light?.dir || f.scene.light?.exp ? { ...K0, ...(f.scene.light.dir ? { dir: f.scene.light.dir } : {}), ...(f.scene.light.exp ? { exp: f.scene.light.exp } : {}) } : K0;
  const scene = new THREE.Scene(); scene.environment = envFor(indoor ? 'room' : mood);
  const far = new THREE.Color(o.ground || f.scene.ground || (kind === 'sea' ? '#2f6f9f' : kind === 'snow' ? '#f1f5f8' : '#6f9a55'));
  const open = kind !== 'lab' && kind !== 'earthmoon' && kind !== 'range' && !indoor, split = kind === 'earthmoon';
  const airless = mood === 'moon';   // (no air: no haze, the black sky comes down to the ground)
  const haze = airless ? new THREE.Color(K.low) : new THREE.Color(K.low).lerp(far, f.scene.hazeMix ?? 0.35);   // (a scene may say how much of its ground is in its haze: little, and the far land melts into the sky)
  // the air between here and the horizon: the haze the sky meets the ground in, so the far things soften (aerial perspective)
  if (open && !airless) scene.fog = f.scene.fog ? new THREE.Fog(haze, f.scene.fog.near, f.scene.fog.far) : new THREE.Fog(haze, wide * 1.2 + 30, wide * 8 + 230);   // (a scene that frames itself says how far its haze begins)
  // (a scene may ask for more of the sun and less of the sky's light: a stronger key and darker shadows, for a room or
  // the snow, where the even light flattens everything)
  const LS = f.scene.light || {};
  // (on snow the light from the sky is blue: the shade on it is blue, not grey — LS.skyTint)
  scene.add(new THREE.HemisphereLight(LS.skyTint ?? K.sky, LS.floorTint ?? K.floor, open || indoor ? LS.amb ?? K.amb : 0.6));
  const sun = new THREE.DirectionalLight(K.sun, LS.power ?? K.power); sun.castShadow = true; sun.shadow.mapSize.set(Q.shadow, Q.shadow); sun.shadow.bias = -0.0005; sun.shadow.normalBias = indoor ? 0.004 : 0.02;
  scene.add(sun, sun.target);
  // a soft fill from where the student stands, so a face turned away from the sun is still read (no shadow of its own)
  const fill = new THREE.DirectionalLight(LS.skyTint ?? K.sky, LS.fill ?? K.fill ?? 0.35); fill.position.set(camX + 3, 4, 10); fill.target.position.set(camX, 0, 0); scene.add(fill, fill.target);
  const lie = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m; };
  const GW = wide * 60 + 400, GD = wide * 36 + 300, gz = -GD / 2 + wide * 6 + 60;
  const ship = f.bodies.find((b) => b.sprite === 'ship'), cliff = f.scene.props.find((p) => p.kind === 'cliff');
  let water = null, level = 0;
  const domes = [];
  const sky = (name, KK, ground, side) => { const d = skyDome(name, KK, ground); d.userData.side = side; scene.add(d); domes.push(d); return d; };

  if (indoor) {
    // a school laboratory sized to what is on show (js/render/parts3d.js room)
    scene.background = new THREE.Color(0xe8e1d4);
    // (a rig on a bench has the bench top at the engine's level 0: the room's floor a bench's height below it)
    const rm = f.scene.room?.home ? makeHomes(THREE, { std, mesh, at, tex, TEX, tiled }).home(f.scene.room) : parts().room(f.scene.room || { x0: box.xLo - 2, x1: box.xHi + 2 }); rm.position.y = f.scene.room?.y0 || 0; scene.add(rm);
  } else if (kind === 'hill') {
    // the setting lays its own tilted ground (js/render/kits3d.js power): only the sky and the haze are the stage's
  } else if (kind === 'range') {
    // the range is built whole by its set (js/render/sets3d/range.js): the hall, the rifle, the clamp
    scene.background = new THREE.Color(0x14161b);
  } else if (kind === 'lab') {
    // a room to stand in: boards underfoot, plaster walls, a window, a shelf
    scene.background = new THREE.Color(0xe9dfc8);
    lie(new THREE.PlaneGeometry(44, 26), std({ map: tiled(TEX.wood(), 9, 12), color: 0xc79a66, roughness: 0.62 }), camX, 0, -3);
    const plaster = std({ color: 0xefe6d2, roughness: 0.95 }), trim = std({ map: TEX.wood(), color: 0x8a5a34, roughness: 0.7 });
    const wall = (sx, sy, sz, x, y, z, m = plaster) => { const q = at(mesh(new THREE.BoxGeometry(sx, sy, sz), m, false), x, y, z); scene.add(q); return q; };
    wall(44, 11, 0.3, camX, 5.5, -6.6); wall(0.3, 11, 26, camX - 16, 5.5, -3); wall(0.3, 11, 26, camX + 16, 5.5, -3); wall(44, 0.3, 26, camX, 11, -3);
    wall(44, 0.3, 0.1, camX, 0.15, -6.4, trim); wall(44, 0.12, 0.08, camX, 3.1, -6.42, trim);
    for (const sx of [-1, 1]) {      // a window either side, the day outside
      const wx = camX + sx * 8.5; wall(2.6, 3.2, 0.08, wx, 4.4, -6.42, new THREE.MeshBasicMaterial({ color: 0xcfe9ff }));
      wall(2.9, 0.16, 0.16, wx, 6.05, -6.36, trim); wall(2.9, 0.2, 0.3, wx, 2.75, -6.3, trim); wall(0.16, 3.4, 0.16, wx - 1.38, 4.4, -6.36, trim); wall(0.16, 3.4, 0.16, wx + 1.38, 4.4, -6.36, trim); wall(0.08, 3.2, 0.1, wx, 4.4, -6.38, trim); wall(2.6, 0.08, 0.1, wx, 4.4, -6.38, trim);
    }
    wall(3.2, 0.1, 0.34, camX + 3.4, 5.4, -6.3, trim);
    [0x8c2f2a, 0x2f5f8c, 0xc79a2e, 0x3f7a4a, 0x6a3f7a].forEach((c, i) => wall(0.2, 0.62 + (i % 3) * 0.09, 0.26, camX + 2.3 + i * 0.26, 5.78 + (i % 3) * 0.045, -6.3, std({ color: c, roughness: 0.8 })));
  } else if (split) {
    // two worlds in one place, each seen by a camera of its own: the Earth's, and the Moon's
    const E = LIGHT.day, M = { top: '#020308', low: '#05070d', stars: true, disc: [0.5, 0.42, -0.75], sun: 0xffffff };
    sky('earth', E, '#7fb564', 1); sky('moon', M, '#3d4046', 2);
    lie(new THREE.PlaneGeometry(900, 900), std({ color: 0x6fae5a, map: tiled(TEX.grass(), 110, 110), roughness: 1, envMapIntensity: 0.25 }), 0, 0, 0).userData.side = 1;
    lie(new THREE.PlaneGeometry(900, 900), std({ color: 0xa3a6ac, map: tiled(TEX.moon(), 60, 60), roughness: 1, envMapIntensity: 0.05 }), 0, 0, 0).userData.side = 2;
  } else if (kind === 'sea' || (cliff && cliff.sea !== false)) {
    // (under a cliff it is the sea too, as its cover has it)
    const lvl = ship ? -SIZE.ship * 0.125 : 0; level = lvl;
    water = std({ color: far.clone().lerp(new THREE.Color('#3f8fc4'), mood === 'day' ? 0.45 : 0.22), roughness: 0.2, metalness: 0.0, envMapIntensity: 0.8, bumpMap: tiled(TEX.waves(), GW / 26, GD / 26), bumpScale: 0.6 });
    lie(new THREE.PlaneGeometry(GW, GD), water, camX, lvl, gz);
  } else {
    const dry = mood === 'desert';
    const bare = mood === 'moon' || mood === 'mars' || kind === 'snow' || !!f.scene.ground;   // (the Moon, Mars, sand, snow: no grass, no trees)
    const turfAt = lie(new THREE.PlaneGeometry(GW, GD), macro(std({ color: mood === 'dusk' && !bare ? far.clone().lerp(new THREE.Color('#6f9f5f'), 0.8) : far, map: kind === 'snow' ? null : mood === 'moon' ? tiled(TEX.moon(), GW / 34, GD / 34) : dry || bare ? tiled(TEX.sand(), GW / 9, GD / 9) : f.scene.meadow ? tiled(TEX.meadow(), GW / 9, GD / 9) : tiled(TEX.grass(), GW / Math.max(8, Math.round(wide / 5)), GD / 7), roughness: 1, envMapIntensity: 0.25 })), camX, 0, gz); if (!bare && !dry && turfAt?.material) turfAt.material.userData.peekTint = [0.42, 0.55, 0.3];   // (tools/peek3d.mjs has no painted grass)
    if (kind === 'road') {
      lie(new THREE.PlaneGeometry(GW, 7.4), std({ map: tiled(TEX.tarmac(), GW / 4, 2), roughness: 0.88 }), camX, 0.012, 0);
      const paint = std({ color: 0xf1efe4, roughness: 0.7 });
      for (const s of [-1, 1]) lie(new THREE.PlaneGeometry(GW, 0.15), paint, camX, 0.02, s * 3.3);
    }
    const M = new THREE.Matrix4(), I = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), tint = new THREE.Color();
    if ((mood === 'moon' || mood === 'mars') && !f.scene.void) {
      // an airless (or nearly) plain: boulders lying where they fell, a rim of low hills, and the Earth up in the black
      const moon = mood === 'moon', n = 60, stones = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), std({ color: 0xffffff, roughness: 1, bumpMap: TEX.moon(), bumpScale: 2 }), n);
      for (let i = 0; i < n; i++) { const near = i < 12, s = near ? 0.1 + r() * 0.25 : 0.3 + r() * r() * 2.6; stones.setMatrixAt(i, M.compose(V.set(camX + (r() - 0.5) * wide * 3.6, s * 0.2, near ? 4 + r() * wide * 0.25 : -(5 + r() * wide * 2.8)), I.setFromEuler(new THREE.Euler(r() * 3, r() * 3, r() * 3)), S.set(s * (1 + r() * 0.6), s * (0.45 + r() * 0.3), s * (1 + r() * 0.6)))); stones.setColorAt(i, tint.copy(far).multiplyScalar(0.7 + r() * 0.4)); }
      stones.castShadow = stones.receiveShadow = true; scene.add(stones); I.identity();
      const hills = std({ color: far.clone().multiplyScalar(0.8), roughness: 1, map: tiled(TEX.moon(), 6, 2) });
      for (let i = 0; i < 9; i++) { const hm = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), hills), wd = 60 + r() * 140; hm.scale.set(wd, 6 + r() * 18, wd * 0.5); hm.position.set(camX + (i - 4) * 150 + (r() - 0.5) * 60, -0.5, -(wide * 5 + 260 + r() * 120)); hm.receiveShadow = true; scene.add(hm); }
      if (moon) {
        const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.MeshBasicMaterial({ map: tex('earth-disc', 256, 128, (g, w, h) => { g.fillStyle = '#2a5fa8'; g.fillRect(0, 0, w, h); const q = rng(4); for (let k = 0; k < 26; k++) { g.fillStyle = q() < 0.5 ? '#4f8a4a' : '#b49a64'; g.beginPath(); g.ellipse(q() * w, h * (0.2 + q() * 0.6), 6 + q() * 22, 4 + q() * 12, q() * 3, 0, 7); g.fill(); } g.fillStyle = 'rgba(255,255,255,0.7)'; for (let k = 0; k < 40; k++) { g.beginPath(); g.ellipse(q() * w, q() * h, 4 + q() * 18, 1.5 + q() * 3, q(), 0, 7); g.fill(); } }), fog: false }));
        earth.scale.setScalar(26); earth.position.set(camX - 260, 380, -1400); earth.rotation.set(0.3, 2, 0); scene.add(earth);
      }
    }
    if (dry) {
      // a desert: stones lying about, and a few cactuses
      const stones = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 1), std({ color: 0xffffff, roughness: 0.95, flatShading: true }), 70);
      for (let i = 0; i < 70; i++) { const near = i < 10, s = near ? 0.12 + r() * 0.2 : 0.18 + r() * r() * 1.5; stones.setMatrixAt(i, M.compose(V.set(camX + (r() - 0.5) * wide * 3.4, s * 0.25, near ? 5.2 + r() * wide * 0.3 : -(4.6 + r() * wide * 2.6)), I.setFromEuler(new THREE.Euler(r() * 3, r() * 3, r() * 3)), S.set(s * (1 + r()), s * 0.7, s * (1 + r())))); stones.setColorAt(i, tint.setHSL(0.06 + r() * 0.04, 0.35 + r() * 0.2, 0.42 + r() * 0.2)); }
      stones.castShadow = stones.receiveShadow = true; scene.add(stones); I.identity();
      const green = std({ color: 0x4f8a4a, roughness: 0.8 });
      for (let i = 0; i < 9; i++) {
        const c = new THREE.Group(), hh = 2 + r() * 2.2; c.position.set(camX + (r() - 0.5) * wide * 3, 0, -(6 + r() * wide * 1.8));
        c.add(at(mesh(new THREE.CapsuleGeometry(0.26, hh, 6, 14), green), 0, hh / 2 + 0.2, 0));
        for (const sd of [-1, 1]) if (r() < 0.8) { const ay = hh * (0.35 + r() * 0.3), arm = at(mesh(new THREE.CapsuleGeometry(0.17, 0.5, 6, 10), green), sd * 0.42, ay, 0); arm.rotation.z = Math.PI / 2; c.add(arm, at(mesh(new THREE.CapsuleGeometry(0.17, hh * 0.3, 6, 10), green), sd * 0.74, ay + hh * 0.17, 0)); }
        scene.add(c);
      }
    } else if (!bare && f.scene.trees !== false) {
    // trees behind the motion, on the low ground: well back, so they frame it and do not crowd it
    const n = 26, trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.24, 1, 7).translate(0, 0.5, 0), std({ color: 0x6a4a30, roughness: 1 }), n);
    const crowns = new THREE.InstancedMesh(crownGeo(), std({ color: 0xffffff, roughness: 1, envMapIntensity: 0.3, vertexColors: true }), n * 2);
    for (let i = 0; i < n; i++) {
      let x = camX + (r() - 0.5) * Math.max(wide, 20) * 4.4; const z = -(Math.max(16, wide * 1.3) + r() * Math.max(wide, 14) * 3.2), big = clamp(wide * 0.09, 2.0, Math.max(4.4, wide * 0.035)) * (0.8 + r() * 0.7);
      if (cliff && x < cliff.x + 6) x = cliff.x + 6 + r() * wide * 2.2;
      trunks.setMatrixAt(i, M.compose(V.set(x, 0, z), I, S.set(1.2, big * 1.1, 1.2)));
      for (let j = 0; j < 2; j++) {
        const s = big * (j ? 0.62 : 0.9);
        crowns.setMatrixAt(i * 2 + j, M.compose(V.set(x + (j ? (r() - 0.5) * big * 0.7 : 0), big * (j ? 1.95 : 1.5), z + (j ? (r() - 0.5) * big * 0.5 : 0)), I, S.set(s, s * (0.85 + r() * 0.3), s)));
        crowns.setColorAt(i * 2 + j, tint.setHSL(0.28 + r() * 0.06, 0.5 + r() * 0.15, 0.2 + r() * 0.08));
      }
    }
    trunks.castShadow = crowns.castShadow = true; scene.add(trunks, crowns);
    }
  }
  if (open) sky(mood, K, '#' + haze.getHexString(), 0);

  // ── what stands there
  const props = new THREE.Group(), live = []; scene.add(props);
  let fire = null;   // (the truck's red button, where there is one: fireRig)
  const put = (m, when) => { props.add(m); if (when === 'end') live.push((t, done) => { m.visible = done; }); return m; };
  const steel = std({ color: 0x9aa3ae, roughness: 0.28, metalness: 0.95 }), brass = std({ color: 0xd9a441, roughness: 0.2, metalness: 1 }), timber = std({ map: TEX.wood(), roughness: 0.75 }), black = std({ color: 0x25262b, roughness: 0.5, metalness: 0.6 });
  let roof = null;   // (a tower's, for whoever stands on it)
  for (const p of f.scene.props) {
    if (p.kind === 'cliff') {
      const H = p.h + 3, geo = new THREE.BoxGeometry(400, H, 70, 1, 14, 22), q = geo.attributes.position, jr = rng(7);
      // the face is broken up, back from the edge the ball leaves and never past it
      for (let i = 0; i < q.count; i++) if (q.getX(i) > 199 && q.getY(i) < H / 2 - 0.01) { const y = q.getY(i), z = q.getZ(i); q.setX(i, 200 - Math.min(1.1, p.h * 0.07) * (0.55 + 0.3 * Math.sin(y * 0.9 + z * 0.35) + 0.15 * Math.sin(z * 1.7) + jr() * 0.12) - (H / 2 - y) * 0.02); }
      geo.computeVertexNormals();
      put(at(mesh(geo, std({ map: tiled(TEX.rock(), 40, Math.max(1, H / 8)), color: p.rock ? 0xb3a796 : 0xffffff, roughness: 0.95 })), p.x - 200, p.h - H / 2, -24));
      put(at(mesh(new THREE.BoxGeometry(400, Math.max(4 * px, 0.18), 70.4), std({ color: 0x6f9a4a, map: tiled(TEX.grass(), 60, 10), roughness: 1 })), p.x - 200 + 0.12, p.h, -24));
    } else if (p.kind === 'keeper') {
      // whoever sets it off, at a lever (js/render/models3d/keeper.js); with `on`, carried along by that mover (a ship's deck)
      const q = fine(() => KIT.keeper?.keeper(THREE, p), (v) => v.group.isObject3D); if (!q) continue;
      const by = p.on && f.bodies.find((b) => b.key === p.on), eye = f.bodies.find((b) => b.key === p.watch) || f.bodies[0], s = p.face < 0 ? 1 : -1, y0 = p.y || 0; q.group.position.set(p.x, y0, p.z || 0); put(q.group, p.when);
      if (p.roof && roof != null) {   // (on a tower: a timber stage, up level with the battlements, so that they can see over)
        const oak = std({ color: 0x8a5a33, roughness: 0.8 }), top = 0.09, w = 1.9, d = 1.7, cx = p.x + s * 0.3, cz = s * -0.25, H = y0 - roof;
        for (let i = 0; i < 6; i++) put(at(mesh(new THREE.BoxGeometry(w, top, d / 6 - 0.025), oak), cx, y0 - top / 2, cz - d / 2 + (d / 6) * (i + 0.5)));
        for (const a of [-1, 1]) { for (const b of [-1, 1]) put(at(mesh(new THREE.BoxGeometry(0.12, H - top, 0.12), oak), cx + a * (w / 2 - 0.1), roof + (H - top) / 2, cz + b * (d / 2 - 0.1))); put(at(mesh(new THREE.BoxGeometry(w - 0.1, 0.12, 0.07), oak), cx, y0 - top - 0.12, cz + a * (d / 2 - 0.1))); }
      }
      live.push((t, done, now) => { const x = p.x + (by ? by.pos(t).x : 0), e = eye.pos(t); q.group.position.x = x; q.animate(t, now, [s * (e.x - x), Math.min(e.y - y0, 6), s * -(p.z || 0)]); });
    } else if (p.kind === 'tower') {
      const ww = Math.max(26 * px, p.w), keep = fine(() => KIT.tower?.tower(THREE, tex, ww, p.h), (v) => v.isObject3D);
      if (keep) { roof = keep.userData.roof; keep.position.set(p.x, 0, 0); put(keep); continue; }
      const stone = std({ map: tiled(TEX.stone(), Math.max(1, Math.round(ww / 2.4)), Math.max(1, Math.round(p.h / 2.4))), roughness: 0.92 });
      put(at(mesh(new THREE.BoxGeometry(ww, p.h, ww), stone), p.x - ww / 2, p.h / 2, 0));
      const cap = std({ map: tiled(TEX.stone(), 1, 1), roughness: 0.92 }), c = ww / 7;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (i === 0 || i === 3 || j === 0 || j === 3) put(at(mesh(new THREE.BoxGeometry(c * 1.25, c, c * 1.25), cap), p.x - ww + c * 0.62 + i * (ww - c * 1.25) / 3, p.h + c / 2, -ww / 2 + c * 0.62 + j * (ww - c * 1.25) / 3));
      for (const fy of [0.25, 0.55, 0.8]) put(at(mesh(new THREE.BoxGeometry(ww * 0.16, Math.min(1.6, p.h * 0.06), 0.06), std({ color: 0x15171c, roughness: 0.6 }), false), p.x - ww / 2, p.h * (1 - fy), ww / 2 + 0.01));
    } else if (p.kind === 'building') {
      // a block of concrete and glass (or, as a plain wall, brick), its edge at x and its roof at the height
      const ww = p.w, B = new THREE.Group(); B.position.set(p.x - ww / 2, 0, p.z ?? -ww * 0.35);
      const win = tex('windows', 256, 256, (g, w, hh) => { g.fillStyle = '#c9c3b8'; g.fillRect(0, 0, w, hh); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const gr = g.createLinearGradient(0, y * 64 + 12, 0, y * 64 + 52); gr.addColorStop(0, '#3b4a5c'); gr.addColorStop(1, '#22303f'); g.fillStyle = gr; g.fillRect(x * 64 + 8, y * 64 + 12, 48, 40); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x * 64 + 8, y * 64 + 12, 20, 40); } });
      const face = p.wall ? std({ map: tiled(TEX.stone(), Math.max(1, ww / 1.2), Math.max(1, p.h / 1.2)), color: 0xc08a6a, roughness: 0.92 }) : std({ map: tiled(win, Math.max(1, Math.round(ww / 4)), Math.max(1, Math.round(p.h / 3.4))), roughness: 0.6, metalness: 0.1 });
      B.add(at(mesh(new THREE.BoxGeometry(ww, p.h, ww * 0.7), face), 0, p.h / 2, 0));
      B.add(at(mesh(new THREE.BoxGeometry(ww + 0.25, Math.min(0.9, p.h * 0.08), ww * 0.7 + 0.25), std({ color: 0xd9d4ca, roughness: 0.9 })), 0, p.h + Math.min(0.45, p.h * 0.04), 0));
      put(B);
    } else if (p.kind === 'table') {
      // a table in a room, its top at the height and its near edge where it leaves
      const T = new THREE.Group(), tw = 1.6, th = 0.05; T.position.set(p.x - tw / 2, 0, 0);
      T.add(at(mesh(new THREE.BoxGeometry(tw, th, 0.9), std({ map: TEX.wood(), color: 0xd9a878, roughness: 0.5 })), 0, p.h - th / 2, 0));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) T.add(at(mesh(new THREE.BoxGeometry(0.06, p.h - th, 0.06), std({ map: TEX.wood(), color: 0x9a6a3c, roughness: 0.6 })), sx * (tw / 2 - 0.08), (p.h - th) / 2, sz * 0.36));
      put(T);
    } else if (p.kind === 'deck') {
      // a timber deck on piles, standing in the water, its end at x
      const D = new THREE.Group(), dl = Math.max(8, p.h * 0.8); D.position.set(p.x - dl / 2, 0, 0);
      D.add(at(mesh(new THREE.BoxGeometry(dl, 0.25, 3.2), std({ map: tiled(TEX.wood(), dl / 2, 1), color: 0xb08a62, roughness: 0.7 })), 0, p.h - 0.125, 0));
      for (let x = -dl / 2 + 0.4; x <= dl / 2; x += 2.4) for (const z of [-1.4, 1.4]) D.add(at(mesh(new THREE.CylinderGeometry(0.16, 0.18, p.h + 3, 10), std({ color: 0x4a3a2c, roughness: 0.9 })), x, (p.h - 3) / 2, z));
      for (const z of [-1.5, 1.5]) D.add(at(mesh(new THREE.BoxGeometry(dl, 0.06, 0.06), std({ color: 0x3a3e46, roughness: 0.4, metalness: 0.7 })), 0, p.h + 1, z));
      put(D);
    } else if (p.kind === 'wire') {
      const m = mesh(new THREE.CylinderGeometry(1, 1, 1, 10), steel); span(m, p.x0, p.y0, p.x1, p.y1, 1.7 * px); put(m);
    } else if (p.kind === 'ring') {
      put(at(mesh(new THREE.TorusGeometry(p.r, 3.4 * px, 18, 120), brass), p.cx, p.cy, 0));
      put(at(mesh(new THREE.BoxGeometry(p.r * 0.84, 10 * px, p.r * 0.5), timber), p.cx, 5 * px, 0));
      put(at(mesh(new THREE.SphereGeometry(7 * px, 20, 14), black), p.cx, p.cy + p.r, 0));
    } else if (p.kind === 'pulley' && f.bodies.find((b) => b.key === p.a)?.sprite === 'mass') {
      // a laboratory pulley as wide as the two masses are apart, so each string hangs straight: a spoked brass wheel in
      // a steel fork, hung from a timber beam across the room
      const A = f.bodies.find((b) => b.key === p.a), B = f.bodies.find((b) => b.key === p.b), R = Math.abs(B.pos(0).x - A.pos(0).x) / 2, wheel = new THREE.Group();
      wheel.position.set(p.x, p.y, 0); put(wheel);
      wheel.add(mesh(new THREE.TorusGeometry(R, 0.028, 10, 64), brass));
      wheel.add(at(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.07, 20).rotateX(Math.PI / 2), brass), 0, 0, 0));
      for (let i = 0; i < 6; i++) { const sp = mesh(new THREE.CylinderGeometry(0.011, 0.011, R, 8), brass); sp.rotation.z = (i * Math.PI) / 3; sp.position.set(-Math.sin(sp.rotation.z) * R / 2, Math.cos(sp.rotation.z) * R / 2, 0); wheel.add(sp); }
      for (const z of [-0.06, 0.06]) put(at(mesh(new THREE.BoxGeometry(0.035, 0.5, 0.012), steel), p.x, p.y + 0.22, z));
      put(at(mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 8).rotateX(Math.PI / 2), steel), p.x, p.y, 0));
      put(at(mesh(new THREE.BoxGeometry(0.1, 0.06, 0.16), steel), p.x, p.y + 0.48, 0));
      const beamY = p.y + 0.6;
      put(at(mesh(new THREE.BoxGeometry(7.5, 0.22, 0.24), std({ map: TEX.wood(), color: 0x8a5a34, roughness: 0.7 })), p.x, beamY, -0.02));
      const cord = std({ color: 0xe9e2cf, roughness: 0.85 }), over = mesh(new THREE.TorusGeometry(R + 0.012, 0.007, 6, 40, Math.PI), cord); put(at(over, p.x, p.y, 0));
      const sa = put(mesh(new THREE.CylinderGeometry(1, 1, 1, 6), cord)), sb = put(mesh(new THREE.CylinderGeometry(1, 1, 1, 6), cord));
      const tall = (b) => 0.36 * Math.cbrt(b.kg || 1) * 1.12;
      live.push((t) => { const a = A.pos(t), b = B.pos(t); span(sa, a.x, a.y + tall(A), p.x - R - 0.012, p.y, 0.007); span(sb, b.x, b.y + tall(B), p.x + R + 0.012, p.y, 0.007); wheel.rotation.z = -a.y / R; });
    } else if (p.kind === 'stand') {
      // a clamp stand: a base on the floor, a rod, an arm, and the electromagnet that holds the ball until it is let go
      const S = new THREE.Group(); S.position.set(p.x, 0, -0.32); put(S);
      S.add(at(mesh(new THREE.BoxGeometry(0.34, 0.03, 0.24), black), 0.05, 0.015, 0));
      const top = p.h + 2 * SIZE.ball.shot;   // (the top of the ball, where the magnet holds it)
      S.add(at(mesh(new THREE.CylinderGeometry(0.012, 0.012, top + 0.25, 10), steel), 0, (top + 0.25) / 2, 0));
      S.add(at(mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.34, 8).rotateX(Math.PI / 2), steel), 0, top + 0.085, 0.17));
      S.add(at(mesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), black), 0, top + 0.085, 0));
      S.add(at(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.07, 18), std({ color: 0xb33a2e, roughness: 0.45 })), 0, top + 0.035, 0.32));
      // and a metre rule stood beside it, the height to fall
      const rule = tex('metreRule', 64, 512, (c, w, hh) => { c.fillStyle = '#f2d34a'; c.fillRect(0, 0, w, hh); c.fillStyle = '#222'; for (let i = 0; i <= 100; i++) { const y = hh - (i / 100) * hh; c.fillRect(0, y - 0.5, i % 10 === 0 ? w * 0.7 : i % 5 === 0 ? w * 0.45 : w * 0.25, 1); } });
      put(at(mesh(new THREE.BoxGeometry(0.04, p.h, 0.006), std({ map: rule, roughness: 0.6 })), p.x + 0.3, p.h / 2, -0.05));
    } else if (p.kind === 'pulley') {
      const R = 0.2, wheel = new THREE.Group(); wheel.position.set(p.x, p.y, 0);
      const rim = mesh(new THREE.CylinderGeometry(R, R, R * 0.36, 48), brass); rim.rotation.x = Math.PI / 2; wheel.add(rim);
      for (let i = 0; i < 3; i++) { const q = (i * Math.PI * 2) / 3, d = mesh(new THREE.CylinderGeometry(R * 0.2, R * 0.2, R * 0.4, 16), black, false); d.rotation.x = Math.PI / 2; d.position.set(Math.cos(q) * R * 0.55, Math.sin(q) * R * 0.55, 0); wheel.add(d); }
      put(wheel);
      put(at(mesh(new THREE.BoxGeometry(4 * px, R + 26 * px, 4 * px), black), p.x, p.y + (R + 26 * px) / 2, -R * 0.3));
      put(at(mesh(new THREE.BoxGeometry(88 * px, 6 * px, 30 * px), black), p.x, p.y + R + 27 * px, -R * 0.3));
      const cord = std({ color: 0x2f3742, roughness: 0.9 }), A = f.bodies.find((b) => b.key === p.a), B = f.bodies.find((b) => b.key === p.b);
      const over = mesh(new THREE.TorusGeometry(R, 1.1 * px, 6, 28, Math.PI), cord); put(at(over, p.x, p.y, 0));
      const sa = put(mesh(new THREE.CylinderGeometry(1, 1, 1, 6), cord)), sb = put(mesh(new THREE.CylinderGeometry(1, 1, 1, 6), cord));
      const tall = (b) => 0.36 * Math.cbrt(b.kg || 1) * 1.1;
      live.push((t) => { const a = A.pos(t), b = B.pos(t); span(sa, a.x, a.y + tall(A), p.x - R, p.y, 1.1 * px); span(sb, b.x, b.y + tall(B), p.x + R, p.y, 1.1 * px); wheel.rotation.z = -a.y / R; });
    } else if (p.kind === 'flag') {
      const g = new THREE.Group(); g.position.set(p.x, 0, 0);
      g.add(at(mesh(new THREE.CylinderGeometry(1.1 * fp, 1.1 * fp, 36 * fp, 8), std({ color: 0x3a3e46, roughness: 0.4, metalness: 0.7 })), 0, 18 * fp, 0));
      const c = new THREE.Shape(); c.moveTo(0, 34 * fp); c.lineTo(16 * fp, 28 * fp); c.lineTo(0, 22 * fp);
      g.add(mesh(new THREE.ShapeGeometry(c), std({ color: p.when === 'end' ? (o.mark || '#2fbf71') : '#e5484d', roughness: 0.8, side: THREE.DoubleSide })));
      put(g, p.when);
    } else if (p.kind === 'person' && p.act === 'hold') {
      // an astronaut facing the student, an arm out to each side, the near hand's grip at (−out, reach) and the far
      // hand's at (+out, reach), both on the motion's plane (js/render/models3d/figure.js holdFor)
      const H = p.suit ? 1.85 : 1.75, g = person(!!p.suit), R = KIT.figure?.holdFor?.(p.out / H, p.reach / H, !!p.suit);
      g.scale.setScalar(H); g.rotation.y = -Math.PI / 2; g.position.set(p.x || 0, 0, -(R ? R.fwd * H : 0.35)); put(g, p.when);
      live.push((t, done, now) => g.userData.animate?.({ act: 'hold', hold: R, u: t, now }));
    } else if (p.kind === 'person' && p.act === 'draw') {
      // an archer side on to the target (which is along +x), turned to face the student; the bow in the far hand at the
      // arrow's point, the string drawn back to the arrow's nock until it is loosed. Every bit of it waits on the arrow:
      // the engine's flight (p.of, the arrow body) is where the arrow is.
      const H = 1.75, g = person(false), arrowB = f.bodies.find((b) => b.sprite === 'arrow');
      const SY = 0.82, SZ = 0.105, RE = 0.165 + 0.15 + 0.045, lift = Math.asin(clamp((p.h / H - SY) / RE, -0.9, 0.9));
      const hx = -0.05 - (SZ + RE * Math.cos(lift)) * H;   // (the figure's middle: the bow hand just behind the arrow's point)
      g.scale.setScalar(H); g.rotation.y = -Math.PI / 2; g.position.set(hx, 0, -0.23); put(g, p.when);   // (the hands, and the bow, on the arrow's plane)
      const bow = new THREE.Group(), R = 1.05, half = Math.asin(0.72 / R), wood = std({ color: 0x5b3820, roughness: 0.45 });
      bow.add(at(mesh(new THREE.TorusGeometry(R, 0.016, 8, 40, half * 2).rotateZ(-half), wood), -R, 0, 0));
      bow.add(at(mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.14, 10), std({ color: 0x1f1f22, roughness: 0.7 })), 0, 0, 0));
      const tipX = -R + R * Math.cos(half), cord = std({ color: 0xf2efe6, roughness: 0.6 }), s1 = mesh(new THREE.CylinderGeometry(1, 1, 1, 5), cord, false), s2 = s1.clone();
      const strings = new THREE.Group(); strings.add(s1, s2); bow.add(strings); put(bow);
      const wp = new THREE.Vector3(), np = new THREE.Vector3();
      live.push((t, done, now) => {
        // (the aim is read off the arrow as it leaves, so a new aim does not build the place again)
        const u = t - (arrowB?.t0 || 0), v0 = movers.find((m) => m.b.sprite === 'arrow')?.b.vel(0) || arrowB?.vel(0) || { x: 1, y: 0 }, th = Math.atan2(v0.y, v0.x);
        g.userData.animate?.({ act: 'draw', aim: th, bow: lift, u, now });
        g.updateMatrixWorld(true); g.userData.hands?.F?.getWorldPosition(wp); g.userData.hands?.N?.getWorldPosition(np);
        bow.position.set(wp.x, wp.y, wp.z); bow.rotation.z = th;
        // the string: drawn to the string hand until loosed (in the bow's own frame); then straight, humming
        const dx = np.x - wp.x, dy = np.y - wp.y, c = Math.cos(-th), sn = Math.sin(-th), nx = dx * c - dy * sn, ny = dx * sn + dy * c;
        const k = u <= 0 ? 0 : Math.exp(-u * 8), drawX = u <= 0 ? nx : tipX + Math.sin(u * 90) * 0.02 * k, drawY = u <= 0 ? ny : 0;
        span(s1, tipX, 0.72, drawX, drawY, 0.004); span(s2, drawX, drawY, tipX, -0.72, 0.004);
        s1.position.z = s2.position.z = u <= 0 ? (np.z - wp.z) / 2 : 0;
      });
    } else if (p.kind === 'barn') {
      // a red barn, its gable end facing the archer at x, its near corner at z = 0.25, and the corner post the apple hangs on
      const B = new THREE.Group(), W = 9, D = 7, E = 4.2, ridge = 6.6; B.position.set(p.x, 0, 0.25 - D / 2);
      const boards = tex('barnBoards', 256, 256, (c, w, hh) => { c.fillStyle = '#9b2b22'; c.fillRect(0, 0, w, hh); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.04)'; c.fillRect(i * 32, 0, 32, hh); c.fillStyle = 'rgba(40,10,8,0.6)'; c.fillRect(i * 32, 0, 2, hh); } for (let k = 0; k < 60; k++) { c.fillStyle = 'rgba(30,8,6,0.18)'; c.fillRect((k * 53) % w, (k * 97) % hh, 1.5, 9); } });
      const red = std({ map: tiled(boards, D / 2.2, E / 2.2), roughness: 0.85 }), white = std({ color: 0xf1ede4, roughness: 0.7 }), roof = std({ color: 0x3b3f45, roughness: 0.75, metalness: 0.3 });
      B.add(at(mesh(new THREE.BoxGeometry(W, E, D), red), W / 2, E / 2, 0));
      const gable = new THREE.Shape(); gable.moveTo(-D / 2, 0); gable.lineTo(D / 2, 0); gable.lineTo(0, ridge - E); gable.lineTo(-D / 2, 0);
      const gg = new THREE.ExtrudeGeometry(gable, { depth: W, bevelEnabled: false }); gg.rotateY(Math.PI / 2);
      B.add(at(mesh(gg, std({ map: tiled(boards, D / 2.2, 1), roughness: 0.85 })), 0, E, 0));
      const slope = Math.atan2(ridge - E, D / 2), rl = Math.hypot(ridge - E, D / 2) + 0.4;
      for (const sd of [-1, 1]) { const r = at(mesh(new THREE.BoxGeometry(W + 0.6, 0.1, rl), roof), W / 2, E + (ridge - E) / 2 + 0.05, sd * (D / 4 + 0.05)); r.rotation.x = sd * slope; B.add(r); }
      // the big doors on the end the archer faces, trimmed in white, crossed
      const door = std({ map: tiled(boards, 1.6, 1.6), color: 0xd8d0c8, roughness: 0.85 });
      B.add(at(mesh(new THREE.BoxGeometry(0.06, 3.1, 3.0), door), -0.03, 1.55, -0.9));
      for (const [y, z, w, h] of [[3.1, -0.9, 3.1, 0.12], [0.06, -0.9, 3.1, 0.12]]) B.add(at(mesh(new THREE.BoxGeometry(0.08, h, w), white), -0.05, y, z));
      for (const z of [-2.45, 0.65]) B.add(at(mesh(new THREE.BoxGeometry(0.08, 3.1, 0.12), white), -0.05, 1.55, z));
      for (const sd of [-1, 1]) { const x = at(mesh(new THREE.BoxGeometry(0.07, 4.2, 0.1), white), -0.06, 1.55, -0.9); x.rotation.x = sd * Math.atan2(3.0, 3.1); B.add(x); }
      for (const z of [-D / 2, D / 2]) B.add(at(mesh(new THREE.BoxGeometry(0.1, E, 0.14), white), -0.02, E / 2, z));
      put(B);
      // the corner post, a little proud of the wall, a nail at the apple's height
      put(at(mesh(new THREE.BoxGeometry(0.16, E + 0.2, 0.16), std({ map: TEX.wood(), color: 0x9b7a55, roughness: 0.8 })), p.x - 0.1, (E + 0.2) / 2, 0.12));
      if (p.nail) put(at(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.08, 6).rotateZ(Math.PI / 2), steel), p.x - 0.2, p.nail, 0.04));
    } else if (p.kind === 'person') {
      const g = person(f.scene.mood === 'moon' || f.scene.mood === 'mars'); g.scale.setScalar(1.75); g.position.set(p.x, p.y || 0, p.z || 0); put(g, p.when);   // (nobody stands on the Moon without a suit)
      const mine = f.bodies.filter((b) => (BALL[b.sprite] || b.sprite === 'banana') && Math.abs(b.pos(0).x - p.x) < 2.2 && Math.abs(b.pos(0).y - (p.y || 0)) < 2.5 && (p.z == null || Math.abs((b.z || 0) - p.z) < 0.6));
      if (g.userData.animate && mine.length) {
        const angs = mine.map((b) => { const v = b.vel((b.t0 || 0) + 1e-4); return Math.atan2(v.y, Math.max(Math.abs(v.x), 1e-6) * Math.sign(v.x || 1)); }).sort((a, c) => a - c);
        const aim = angs[Math.floor(angs.length / 2)], t0 = Math.min(...mine.map((b) => b.t0 || 0)), eye = (p.y || 0) + 1.62;
        live.push((t, done, now) => {
          const b = mine[mine.length - 1], q = b.pos(t);
          g.userData.animate({ act: p.act || 'throw', u: t - t0, aim, now, look: t > t0 + 0.4 ? Math.atan2(q.y - eye, Math.max(q.x - p.x, 0.6)) : undefined });
        });
      }
    }
  }

  const movers = f.bodies.map((b) => { const m = mover(b); scene.add(m.o); return { b, ...m }; });
  const truck = f.bodies.find((b) => b.sprite === 'truck'), shell = truck && f.bodies.find((b) => BALL[b.sprite]);
  if (truck && shell) {
    // the cannon on its tail, its mouth at the height the ball leaves from
    const L = SIZE.truck, R = SIZE.ball[shell.sprite] || 0.2, y0 = shell.pos(0).y + R, bed = 0.175 * L, gun = new THREE.Group();
    const piece = fine(() => KIT.truck?.cannon(THREE), (v) => v.isObject3D);
    const truckM = movers.find((m) => m.b === truck);
    if (piece) {
      piece.scale.setScalar(R); piece.position.set(R, y0, 0); gun.add(piece);
      if (y0 - 3 * R > bed) gun.add(at(mesh(new THREE.BoxGeometry(0.12 * L, y0 - 3 * R - bed, 0.14 * L), timber), R * 5.5, bed + (y0 - 3 * R - bed) / 2, 0));
      scene.add(gun);
      if (f.scene.fire) fireRig(gun, piece, truckM, R, y0, bed, L);
      else live.push((t) => { gun.position.x = truckM.b.pos(t).x; });
    } else {
    const barrel = mesh(new THREE.CylinderGeometry(R * 1.35, R * 1.7, 0.2 * L, 24), std({ color: 0x2b2e34, roughness: 0.3, metalness: 0.95 })); barrel.rotation.z = Math.PI / 2; gun.add(at(barrel, 0.115 * L, y0, 0));
    const lip = at(mesh(new THREE.TorusGeometry(R * 1.42, R * 0.22, 10, 24), brass), 0.016 * L, y0, 0); lip.rotation.y = Math.PI / 2; gun.add(lip);
    if (y0 - R * 1.6 > bed) gun.add(at(mesh(new THREE.BoxGeometry(0.07 * L, y0 - R * 1.6 - bed, 0.12 * L), timber), 0.15 * L, bed + (y0 - R * 1.6 - bed) / 2, 0));
    scene.add(gun); live.push((t) => { gun.position.x = truckM.b.pos(t).x; });
    }
  }
  /* THE BIG RED BUTTON, and what pressing it does. The truck is already driving (the engine's run-in); the button is on
     its bed beside the cannon, pressed on the stage (js/render/lab.js). At t = 0 the cannon goes off: the barrel kicks
     forward on its mount and the truck jolts, a flash at the mouth, smoke left hanging in the air where it was fired, and
     dust thrown up off the road. All of it is staging, on the wall clock from the moment it fired; the ball's path is the engine's. */
  function fireRig(gun, piece, truckM, R, y0, bed, L) {
    const puff = (inner, outer) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, inner); q.addColorStop(0.45, outer); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx; };
    // the button: a yellow-and-black box on the bed, a big red cap, lit from inside
    const btn = new THREE.Group(), cap = mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.12, 28), std({ color: 0xe0242c, roughness: 0.3, emissive: 0x7a0000, emissiveIntensity: 0.6 }));
    btn.add(at(mesh(new THREE.BoxGeometry(0.56, 0.36, 0.56), std({ color: 0xf2c230, roughness: 0.55 })), 0, 0.18, 0));
    for (const dz of [-0.2, 0, 0.2]) btn.add(at(mesh(new THREE.BoxGeometry(0.58, 0.07, 0.07), std({ color: 0x1a1a1c, roughness: 0.6 })), 0, 0.2, dz));
    btn.add(at(mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.05, 28), std({ color: 0x2a2a2e, roughness: 0.4, metalness: 0.5 })), 0, 0.385, 0));
    btn.add(at(cap, 0, 0.47, 0));
    btn.position.set(0.17 * L, bed, 0.32 * L * 0.55); gun.add(btn);
    const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff('rgba(255,250,220,1)', 'rgba(255,170,60,0.85)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    flash.visible = false; scene.add(flash);
    const smokeMat = () => new THREE.SpriteMaterial({ map: puff('rgba(235,232,226,0.95)', 'rgba(200,196,188,0.5)'), depthWrite: false, transparent: true });
    const dustMat = () => new THREE.SpriteMaterial({ map: puff('rgba(196,160,112,0.9)', 'rgba(176,140,96,0.45)'), depthWrite: false, transparent: true });
    const N = 9, smoke = [], dust = [];
    for (let i = 0; i < N; i++) { const s = new THREE.Sprite(smokeMat()); s.visible = false; scene.add(s); smoke.push(s); const d = new THREE.Sprite(dustMat()); d.visible = false; scene.add(d); dust.push(d); }
    const hsh = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
    let at0 = null, x0 = 0;
    live.push((t, done, now) => {
      const b = truckM.b, xT = b.pos(t).x;
      if (t > 0 && at0 == null) { at0 = now; x0 = b.pos(0).x; } else if (t <= 0) at0 = null;
      const age = at0 == null ? -1 : Math.max(0, (now - at0) / 1000);
      // the kick: the barrel thrown forward on its mount and run back, the truck jolted on its springs
      const kick = age >= 0 ? Math.exp(-age / 0.16) * Math.cos(age * 22) : 0;
      gun.position.x = xT; piece.position.x = R + 0.55 * R * Math.max(kick, -0.3);
      truckM.o.position.x += 0.06 * kick; truckM.o.rotation.z = -0.012 * kick;
      cap.position.y = 0.47 - (age >= 0 && age < 0.25 ? 0.05 : 0);
      cap.material.emissiveIntensity = age >= 0 ? 0.25 : 0.45 + 0.35 * Math.sin(now / 180);
      // the flash at the mouth
      const fl = age >= 0 && age < 0.12 ? 1 - age / 0.12 : 0;
      flash.visible = fl > 0; if (fl > 0) { flash.position.set(x0 - 0.2, y0, 0); flash.scale.setScalar(1.6 + 1.4 * (1 - fl)); flash.material.opacity = fl; }
      // smoke where it was fired, and dust off the road below it
      for (let i = 0; i < N; i++) {
        const s = smoke[i], d = dust[i], a = age - i * 0.03, on = a > 0 && a < 2.6;
        s.visible = d.visible = on; if (!on) continue;
        const u = a / 2.6, h1 = hsh(i), h2 = hsh(i + 9.3);
        s.position.set(x0 - 0.4 - (1.6 + 2.2 * h1) * (1 - Math.exp(-a * 3)), y0 + 0.1 + 0.9 * u + (h2 - 0.5) * 0.5, (h2 - 0.5) * 1.1);
        s.scale.setScalar(0.6 + 2.4 * Math.sqrt(u) + h1 * 0.5); s.material.opacity = 0.75 * Math.pow(1 - u, 1.4);
        d.position.set(x0 - 0.5 + (h1 - 0.5) * 3.2 * Math.sqrt(u), 0.25 + 0.7 * Math.sqrt(u) * (0.5 + h2), (h2 - 0.5) * 2.6 + 0.6);
        d.scale.setScalar(0.5 + 2.2 * Math.sqrt(u)); d.material.opacity = 0.6 * Math.pow(1 - u, 1.8);
      }
    });
    fire = { btn: () => { const v = new THREE.Vector3(); cap.getWorldPosition(v); return v; } };
  }
  // ── the dressing of this place
  let tick = null; const dresser = sets[f.scene.set || SETS[f.id]];
  if (dresser) { try { tick = dresser({ THREE, scene, f, camX, wide, D: wide * 1.25, eye: (h / k) * 0.12, px: 0.08, rnd: rng(101), far, light: { sun: K.sun, dir: K.dir }, level, tex }) || null; } catch (e) { console.error('sets3d', f.id, e); } }
  // ── a setting built from the kit of parts (js/render/kits3d.js): it adds its things and says what moves
  if (f.scene.build) {
    const P0 = parts(), P = kind === 'snow' ? { ...P0, country: (cx, span, q) => P0.country(cx, span, { ...q, winter: true }) } : P0;   // (snow lies on its trees as well)
    // (the grass the course lays is grass, by the sea as well: the sea's own blue is its water's, never its turf's)
    const turf = kind === 'sea' && !o.ground && !f.scene.ground ? new THREE.Color('#6f9a55') : far;
    try { f.scene.build({ THREE, P, add: (...m) => scene.add(...m), live: (fn) => live.push(fn), person: (suit, who, second) => person(!!suit, who, second), grass: (rx, ry) => macro(std({ color: turf, map: tiled(f.scene.meadow ? TEX.meadow() : TEX.grass(), rx, ry), roughness: 1, envMapIntensity: 0.25 })), K, tex, TEX, tiled, macro, far, mood, models: KIT }); } catch (e) { console.error('kits3d build', f.id, e); }
  }
  // Light that is added (a lamp's glow, the sun on the water) must add to the painted sky behind this picture too, and not
  // leave its square on it: so it adds its colour and leaves the picture's transparency as it was.
  scene.traverse((q) => { for (const m of [].concat(q.material || [])) if (m.blending === THREE.AdditiveBlending) { m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; m.needsUpdate = true; } });

  // two worlds: each thing belongs to the one it stands in
  if (split) {
    for (const m of movers) m.place(m.b.pos(0));
    scene.updateMatrixWorld(true);
    const bb = new THREE.Box3();
    scene.traverse((q) => {
      if (!(q.isMesh || q.isSprite || q.isLine || q.isPoints)) return;
      let side = 0; for (let a = q; a && !side; a = a.parent) side = a.userData?.side || 0;
      if (!side) { try { bb.setFromObject(q); side = bb.isEmpty() ? 0 : (bb.min.x + bb.max.x) / 2 < 0 ? 1 : 2; } catch { side = q.getWorldPosition(new THREE.Vector3()).x < 0 ? 1 : 2; } }
      if (side) q.layers.set(side);
    });
  }
  // (a scene may say which of its movers the camera goes with: the parcel, not the plane it fell from)
  const followed = f.scene.follow ? movers.filter((m) => f.scene.follow.includes(m.b.key)) : movers;
  const views = split ? [{ cam: new THREE.PerspectiveCamera(), side: 1, of: movers.filter((m) => m.b.pos(0).x < 0) }, { cam: new THREE.PerspectiveCamera(), side: 2, of: movers.filter((m) => m.b.pos(0).x >= 0) }] : [{ cam: new THREE.PerspectiveCamera(), side: 0, of: followed.length ? followed : movers }];
  for (const v of views) if (v.side) v.cam.layers.enable(v.side);
  // two things far apart at once (a round fired, a round dropped): a camera on each, side by side
  const each = f.scene.views === 'each' ? movers.map((m) => ({ cam: new THREE.PerspectiveCamera(), side: 0, each: true, of: [m] })) : null;
  return { each, scene, sun, movers, live, water, wide, camX, ship, cliff, K, tick, views, domes, kind, level, fire };
}

function tidy(W) {
  W.scene.traverse((o) => { o.geometry?.dispose?.(); for (const m of [].concat(o.material || [])) { for (const key of ['map', 'bumpMap']) if (m[key] && ![...made.values()].includes(m[key])) m[key].dispose(); m.dispose?.(); } });
}

const round = (x) => (typeof x === 'number' ? Math.round(x * 1000) / 1000 : x);
const uids = new WeakMap(); let uidN = 0;
const uid = (f) => { if (!uids.has(f)) uids.set(f, ++uidN); return uids.get(f); };
const sigOf = (o) => JSON.stringify([o.f.kit3 ? uid(o.f) : 0, o.f.id, o.f.scene.backdrop, o.f.scene.mood || '', o.w, o.h, round(o.k), o.ground, o.f.scene.props.map((p) => Object.values(p).map(round)), o.f.bodies.map((b) => [b.sprite, b.kg, b.mast, !!b.second])]);

/* Where each place is first looked at from. yaw is how far round from square-on the camera stands (towards where the
   motion starts, so it looks along it), pitch how far above; `wide` begins on the whole scene and not close on the movers. */
const CAM = {
  cart: { yaw: 26, pitch: 12, near: 1.35, fov: 44 },
  'any:bullet': { yaw: 24, pitch: 4, follow: 4.2 }, 'any:monkey': { wide: true, yaw: 20, pitch: 6, dist: 0.95, lookY: 0.44, fov: 46 },
  chords: { wide: true, yaw: 20, pitch: 4, lim: 55, dist: 0.66, lookY: 0.57, shape: 1.6 }, atwood: { wide: true, yaw: 22, pitch: 4, lim: 55, dist: 0.47, lookY: 0.52, shape: 1.6 },
  odd: { wide: true, yaw: -24, pitch: 4, dist: 1.25, lookY: 0.56 }, cliff: { yaw: -40, pitch: 5 }, ship: { yaw: 30, pitch: 7, endWide: true }, backfire: { yaw: 38, pitch: 8 }, moonjump: { yaw: 24, pitch: 6 },
  'any:moondrop': { wide: true, yaw: 14, pitch: 3, dist: 0.5, lookY: 0.42, fov: 40 }, 'any:bow': { wide: true, yaw: -24, pitch: 5, dist: 0.8 },
};
const RAD = Math.PI / 180, lerp = (a, b, u) => a + (b - a) * u;

/** Hand back something that draws a frame. Rejects where there is no WebGL.
    opts.renderer: a stand-in for the WebGL renderer (tools/peek3d.mjs: the same scene and camera, drawn in node with no browser). */
export async function make(opts = {}) {
  const probe = opts.renderer ? null : document.createElement('canvas');
  if (probe && !(probe.getContext('webgl2') || probe.getContext('webgl'))) throw new Error('no WebGL');
  const renderer = opts.renderer || new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  tier = tierOf(renderer); Q = TIERS[tier];
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = tier === 'low' ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const slow = { n: 0, sum: 0, last: 0 };   // how long frames are taking, to step the quality down if it cannot keep up
  const envs = {}, envFor = (m) => (opts.renderer && !opts.env ? null : (envs[m] ||= mirror(renderer, m, LIGHT[m])));
  const sets = {}, kit = {};
  await Promise.all(Object.entries(MODELS).map(([name, get]) => get().then((m) => { kit[name] = m; }).catch((e) => console.error('models3d', name, e))));
  KIT = kit;
  await Promise.all(Object.entries(LOAD).map(([name, get]) => get().then((m) => { if (typeof m.dress === 'function') sets[name] = m.dress; }).catch((e) => console.error('sets3d', name, e))));
  let W = null, sig = '', size = '', last = null, wideNow = false;
  let doneAt = null;   // when the motion last ended, for the swing to the side view
  const v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), ray = new THREE.Raycaster();

  /** The same stage flat: the whole of it square on through a very long lens, or from straight above where it is a map
      (the main camera looks steeply down on it). Nothing nearer than a few metres in front of the motion is in the way. */
  let CUT = null;
  let fore = null;
  const flatCam = new THREE.PerspectiveCamera(7, 1, 0.2, 6000);
  /* A long run on the level is far too long for the panel (a car on 60 m of road came out a few pixels long): there the
     flat view goes along with what moves, and the whole run is a line under it (lab.js wholeRun). How wide a view that
     is, m, or 0 where the whole of it is shown: anything that rises or falls is, always. */
  function alongside(f) {
    if (f.flatWide != null) return f.flatWide; if (f.scene.cam?.runs) return (f.flatWide = f.scene.cam.runs); const B = (f.bodies || []).filter((b) => b.pos), T = f.tMax || 0; let span = 0, x0 = Infinity, x1 = -Infinity, level = B.length > 0 && T > 0 && f.scene.cam?.whole !== true;
    for (let i = 0; level && i <= 40; i++) { let lo = Infinity, hi = -Infinity; for (const b of B) { const p = b.pos((T * i) / 40), r = Math.max(sizeOf(b).r || 0.3, 0.3); if (Math.abs(p.y - b.pos(b.t0 || 0).y) > 1e-6 || (b.zAt && Math.abs(b.zAt((T * i) / 40) - b.zAt(b.t0 || 0)) > 1e-6)) level = false; const q = p.x + (sizeOf(b).dx || 0); lo = Math.min(lo, q - r); hi = Math.max(hi, q + r); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); } span = Math.max(span, hi - lo); }
    const want = Math.max(span * 2.9, 5); return (f.flatWide = level && want < 0.8 * (f.scene.box.xHi - f.scene.box.xLo) && x1 - x0 > 0.6 * want ? want : 0);
  }
  /* (seen from so far off, the ground gives out before it reaches the foot of the flat picture: the same ground carried on
     towards us, in that view alone, in the colour of what lies in front of the motion) */
  function foreground(f, d, vis, x) {
    const V = THREE.Vector3;
    if (W.fore === undefined) {
      W.fore = null; W.scene.updateMatrixWorld(true); const b = f.scene.box, z = Math.max(2, vis * 0.3), down = (px, pz) => { ray.set(new V(px, b.yHi + vis, pz), new V(0, -1, 0)); ray.far = Infinity; return ray.intersectObjects(W.scene.children, true); };
      const big = (q) => { const o = q.object; if (!o.isMesh || o.isInstancedMesh || !o.visible || Array.isArray(o.material) || !o.material?.color || o.material.transparent || o.material.side === THREE.BackSide) return false; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); return o.geometry.boundingSphere.radius * o.getWorldScale(new V()).x > vis * 0.45 && q.face && q.face.normal.clone().transformDirection(o.matrixWorld).y > 0.9; };
      const hit = down(x, z).find(big);
      if (hit) {
        const same = (px, pz) => down(px, pz).find((q) => q.object === hit.object), e = vis * 0.05, h1 = same(x + e, z), h2 = same(x, z + e), u0 = hit.uv, geo = new THREE.BufferGeometry(), du = u0 && h1?.uv ? [(h1.uv.x - u0.x) / e, (h1.uv.y - u0.y) / e] : [0, 0], dv = u0 && h2?.uv ? [(h2.uv.x - u0.x) / e, (h2.uv.y - u0.y) / e] : [0, 0];
        for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(4 * n), n)); geo.setIndex([0, 2, 1, 1, 2, 3]); for (let i = 0; i < 4; i++) geo.attributes.normal.setXYZ(i, 0, 1, 0);
        const C = hit.object.geometry.attributes.color, c = C && hit.object.material.vertexColors ? [C.getX(hit.face.a), C.getY(hit.face.a), C.getZ(hit.face.a)] : [1, 1, 1]; for (let i = 0; i < 4; i++) geo.attributes.color.setXYZ(i, ...c);
        const m = (W.fore = new THREE.Mesh(geo, hit.object.material)); m.visible = false; m.frustumCulled = false; m.receiveShadow = hit.object.receiveShadow; m.userData.flatOnly = true;
        m.userData.lay = (vis1, d1, x1) => { const w = vis1 * 6, y = hit.point.y - vis1 * 0.002; [[x1 - w, vis1 * 0.2], [x1 + w, vis1 * 0.2], [x1 - w, d1 * 0.97], [x1 + w, d1 * 0.97]].forEach(([px, pz], i) => { geo.attributes.position.setXYZ(i, px, y, pz); geo.attributes.uv.setXY(i, (u0?.x || 0) + (px - x) * du[0] + (pz - z) * dv[0], (u0?.y || 0) + (px - x) * du[1] + (pz - z) * dv[1]); }); geo.attributes.position.needsUpdate = geo.attributes.uv.needsUpdate = true; };
        W.scene.add(m);
      }
    }
    if (W.fore) W.fore.userData.lay(vis, d, x); return W.fore;
  }
  /* (two on one road, one after the other: as wide as the gap between them is now, drawing in as it closes) */
  function along(f, t) {
    const w = alongside(f); if (!w || !f.scene.cam?.runs) return w; let lo = Infinity, hi = -Infinity;
    for (const b of f.bodies) if (b.pos) { const x = b.pos(clamp(t, 0, f.tMax)).x, r = sizeOf(b).r || 0.3; lo = Math.min(lo, x - r); hi = Math.max(hi, x + r); }
    return Math.max(w, (hi - lo) * 1.3);
  }
  function flatOn(f, vw, vh, t = 0) {
    fore = null; const b = f.scene.box, S = { ...(CAM[f.id] || {}), ...(f.scene.cam || {}) }, map = (S.pitch || 0) >= 38 || S.flat === 'above', near = map ? 0 : along(f, t), bw = near || b.xHi - b.xLo, bh = b.yHi - b.yLo, tan = Math.tan((7 * RAD) / 2), a = vw / vh;
    // (how far something leans, a banked track's slope: seen head on, from in front of whoever is coming round)
    if (S.flat === 'ahead' && f.bodies[0]?.pos) {
      const b0 = f.bodies[0], p = b0.pos(clamp(t, 0, f.tMax)), v = b0.vel(clamp(t, 0, f.tMax)), n = Math.hypot(v.x, v.z || 0) || 1, wide = S.across || 7, H = wide / a, D = H / (2 * tan), z = b0.zAt ? b0.zAt(t) : p.z || 0, y = p.y + H * 0.16;
      flatCam.aspect = a; flatCam.near = D * 0.25; flatCam.far = D + 6000; flatCam.up.set(0, 1, 0); flatCam.position.set(p.x + (v.x / n) * D, y + D * (S.above || 0.015), z + ((v.z || 0) / n) * D); flatCam.lookAt(p.x, y, z); flatCam.updateProjectionMatrix(); flatCam.updateMatrixWorld(true); return D;
    }
    // (a long run down a hill: the flat picture goes down it with whoever is on it, as the round one does)
    if (S.goesWith && !map && f.bodies[0]?.pos) {
      const p = f.bodies[0].pos(clamp(t, 0, f.tMax)), top = sizeOf(f.bodies[0]).top || 1.6, H = Math.max((S.goesWith * 0.95) / a, top * 3.2), D = H / (2 * tan), y = p.y + H * 0.14, x = p.x + H * a * 0.06;
      flatCam.aspect = a; flatCam.near = D * 0.3; flatCam.far = D + 6000; flatCam.up.set(0, 1, 0); flatCam.position.set(x, y + D * 0.03, D); flatCam.lookAt(x, y, 0); flatCam.updateProjectionMatrix(); flatCam.updateMatrixWorld(true); return D;
    }
    const d = (Math.max(map ? S.deep || bw * 0.62 : bh, bw / a) * 1.06) / (2 * tan), mids = near ? f.bodies.filter((q) => q.pos).map((q) => q.pos(t).x + (sizeOf(q).dx || 0)) : [], x = near ? clamp((Math.min(...mids) + Math.max(...mids)) / 2, b.xLo + near / 2, b.xHi - near / 2) : (b.xLo + b.xHi) / 2, vis = 2 * d * tan, y = near && f.scene.cam?.runs ? b.yLo + vis * 0.24 : b.yLo - 0.35 * (vis - bh) + vis / 2;   // (room to spare: a third of it under the ground line, the rest sky)
    // (indoors the wall behind the camera is cut away; in the open the ground runs on towards us, to the foot of the picture)
    flatCam.aspect = a; flatCam.near = Math.max(0.2, map ? d - (W.kind === 'room' || W.kind === 'lab' ? 2.2 : 12) : W.kind === 'room' || W.kind === 'lab' ? d - 3.6 : d * 0.12); flatCam.far = d + 6000;
    if (map) { flatCam.position.set(x, d, S.midZ || 0); flatCam.up.set(0, 0, -1); flatCam.lookAt(x, 0, S.midZ || 0); } else { flatCam.position.set(x, y + d * 0.05, d); flatCam.up.set(0, 1, 0); flatCam.lookAt(x, y, 0); }
    flatCam.updateProjectionMatrix();
    // (out of doors: from low down, as an elevation is drawn, the picture shifted up and not the camera, so the land behind
    // stands on the line of the road and not in bands above it)
    if (!map && W.kind !== 'room' && W.kind !== 'lab' && b.yLo > -0.6) { const eye = near && f.scene.cam?.runs ? Math.max(1.6, vis * 0.055) : Math.max(vis * 0.06, Math.min(1.2, y + d * 0.05)); flatCam.near = d * 0.05; flatCam.updateProjectionMatrix(); flatCam.position.set(x, eye, d); flatCam.lookAt(x, eye, 0); const m = flatCam.projectionMatrix; fore = foreground(f, d, vis, x); m.elements[9] = (m.elements[5] * (y - eye)) / d; flatCam.projectionMatrixInverse.copy(m).invert(); }
    flatCam.updateMatrixWorld(true); return d;
  }

  /** One view's camera for this instant: close on its movers and going with them, or back on the whole scene.
      A pure function of the time, so the bar can take it anywhere. */
  function aim(view, o, t, vw, vh, F = null) {
    const f = o.f, box = f.scene.box, S = { yaw: 30, pitch: 8, fov: 52, lim: 72, ...(CAM[f.id] || {}), ...(f.scene.cam || {}) }, u = o.cam || {};
    // the film's five shots (js/render/shots.js) hold the camera until the student takes it: a drag, a zoom or the Wide view chip
    // (a scene that holds its own framing — the hammer and the feather, held out and let go — is not filmed)
    const film = F && !f.scene.fixed && !(u.yaw || u.pitch || (u.zoom && u.zoom !== 1) || o.wide != null) ? F : null;
    // OVER THE SHOULDER (a kick down a field): the camera stands behind the player, a little above and to one side,
    // looking down the field; once the ball is away it rises and swings to keep it in the picture, and settles on
    // where it lands. Wide view is the side-on picture, as everywhere else.
    if (f.scene.shoulder && !o.wide) {
      const bs = f.bodies.filter((b) => !b.noPath), n = bs.length || 1, zc = bs.reduce((s, b) => s + (b.z || 0), 0) / n, T0 = Math.max(...bs.map((b) => (isFinite(b.tEnd) ? b.tEnd : f.tMax)));
      let bx = 0, by = 0, top = 0; for (const b of bs) { const q = b.pos(clamp(t, 0, T0)); bx += q.x / n; by += q.y / n; top = Math.max(top, b.pos(Math.min(T0 / 2, b.tEnd || T0)).y); }
      const e = t <= 0 ? 0 : (() => { const x = clamp(t / Math.min(0.8, T0 * 0.35), 0, 1); return x * x * (3 - 2 * x); })();
      const pos = [lerp(-2.9, -4.6, e), lerp(1.65, 2.1 + top * 0.1, e), zc + lerp(2.5, 2.9, e)];
      const look = [lerp(7, Math.max(bx * 0.8, 5), e), lerp(1.1, clamp(by * 0.5, 1.1, 4.5), e), zc - lerp(1.3, 0.6, e)];
      S.place = () => ({ pos, look, fov: lerp(50, 60, e) });
    }
    if (S.place) {
      // a scene that frames itself (js/scene/like3d.js): where to stand and what to look at, for this picture's shape;
      // a drag turns round what it looks at, the wheel goes closer, as everywhere else
      const c = S.place({ aspect: vw / vh, t, film, wide: o.wide });
      const cam = view.cam, L = new THREE.Vector3(...c.look), Pp = new THREE.Vector3(...c.pos), off = Pp.clone().sub(L);
      const r0 = off.length() / clamp(u.zoom || 1, 0.35, 3), yaw0 = Math.atan2(off.x, off.z), pit0 = Math.asin(clamp(off.y / (off.length() || 1), -1, 1));
      const yw = yaw0 + (u.yaw || 0) * RAD, pt = clamp(pit0 + (u.pitch || 0) * RAD, -0.2, 1.3);
      Pp.set(L.x + r0 * Math.sin(yw) * Math.cos(pt), L.y + r0 * Math.sin(pt), L.z + r0 * Math.cos(yw) * Math.cos(pt));
      if (c.floor) Pp.y = Math.max(Pp.y, c.floor(Pp.x, Pp.z));
      cam.position.copy(Pp); cam.up.set(0, 1, 0); cam.lookAt(L);
      cam.fov = c.fov; cam.aspect = vw / vh; cam.near = c.near || clamp(r0 * 0.03, 0.2, 2); cam.far = c.far || 6000; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      wideNow = f.scene.cam?.place ? !!o.wide : !f.scene.shoulder;
      return r0;
    }
    const yawD = clamp(S.yaw + (u.yaw || 0), -S.lim, S.lim), pitchD = clamp(S.pitch + (u.pitch || 0), -3, 62);
    // the film's slow arc round the motion as it goes, and the crane down onto it as it starts (js/render/shots.js)
    const yaw = (film ? lerp(yawD + (film.drift || 0) * (S.drift ?? 7), 0, film.flat) : yawD) * RAD, pitch = (film ? lerp(pitchD + (film.crane || 0) * (S.crane ?? 6), 3, film.flat) : pitchD) * RAD, zoom = clamp(u.zoom || 1, 0.35, 3) * (film ? (S.frame ? 1 + (film.zoom - 1) * 0.35 : film.zoom) : 1);   // (a rig framed whole leans in only a little at its moment)
    const bw = box.xHi - box.xLo, bh = box.yHi - Math.max(box.yLo, 0), span = Math.max(bw, bh * 1.5, 4), wideOn = o.wide == null ? !!S.wide : !!o.wide;
    let w = film ? film.wide : wideOn ? 1 : 0; wideNow = film ? w > 0.5 : wideOn;
    // (it ends on the whole of it: where it was let go from, and where it came down)
    if (S.endWide && o.wide == null && t > 0) { const e = clamp((t / f.tMax - 0.62) / 0.36, 0, 1); w = Math.max(w, e * e * (3 - 2 * e)); }
    // the middle of its movers over the last moments (so that it glides), and how far apart they are
    let mx = 0, my = 0, n = 0, spread = 0;
    const lag = view.each ? 0 : 0.12;   // (a round at hundreds of metres a second is followed exactly, not eased after)
    for (let i = 0; i < 4; i++) for (const m of view.of) { const q = m.b.pos(Math.max(t - i * lag, Math.min(t, 0))), z = sizeOf(m.b); mx += q.x + (z.dx || 0); my += q.y + z.lift; n++; }
    mx /= n || 1; my /= n || 1;
    for (const m of view.of) { const q = m.b.pos(t), z = sizeOf(m.b); spread = Math.max(spread, Math.hypot(q.x + (z.dx || 0) - mx, q.y + z.lift - my) + z.r); }
    const nearD = S.near ? S.near : view.each && S.follow ? S.follow : clamp(5.5 + spread * 2.5, 6, span * 1.4 + 8), farD = S.far ? S.far : (span * 0.78 + 5) * (S.dist || 1) * (S.shape ? clamp(S.shape / (vw / vh), 1, 1.35) : 1);   // (in a narrow frame, far enough back for the whole of it)
    // (a setting built to real size keeps every mover in frame while it follows them: never nearer than their spread allows)
    let nearFit = S.fit ? Math.max(nearD, spread * 2.4 + nearD * 0.35) : nearD, farFit = farD;
    // (a tall, narrow panel sees less to either side: a real-sized setting stands back until as much is in view)
    if (S.fit && !S.frame) { const back = clamp(1.4 / (vw / vh), 1, 1.75); nearFit *= back; farFit *= back; }
    // (a rig on a bench is framed whole, always: the follow shot is only a little closer, and leans towards what moves)
    if (S.frame) { const tanH = Math.tan((S.fov * RAD) / 2), fitD = Math.max(bh / (2 * tanH), (bw * Math.cos(yaw * 0.6)) / (2 * tanH * (vw / vh))) * S.frame + 0.25; farFit = fitD; nearFit = fitD * 0.88; }
    const cx = view.side || view.each ? mx : (box.xLo + box.xHi) / 2, cy = box.yLo + bh * (S.lookY ?? 0.5);
    const Fx = S.frame ? lerp(lerp(cx, mx, S.lean ?? 0.35), cx, w) : lerp(mx, cx, w), Fy = S.frame ? lerp(lerp(cy, my, S.lean ?? 0.35), cy, w) : S.fit ? lerp(my, cy, w) : lerp(my + 0.5, Math.max(bh * (S.lookY || 0.36), 1), w), d = lerp(nearFit, farFit, w) / zoom;
    const cam = view.cam, lvl = W.level || 0;
    let px = Fx - d * Math.sin(yaw) * Math.cos(pitch), py = Math.max(Fy + d * Math.sin(pitch), lvl + 0.5), pz = d * Math.cos(yaw) * Math.cos(pitch);
    if (W.cliff && px < W.cliff.x + 1.5) py = Math.max(py, W.cliff.h + 1.4);        // (never inside the rock)
    if (f.scene.under) py = Math.max(py, f.scene.under(px, pz) + 1.6);              // (nor inside a hillside a scene description built)
    if (W.kind === 'lab') { px = clamp(px, W.camX - 14.5, W.camX + 14.5); pz = Math.min(pz, 9); py = Math.min(py, 9.5); }
    if (W.kind === 'room') { const R = f.scene.room || { x0: box.xLo - 2, x1: box.xHi + 2 }; px = clamp(px, R.x0 - 1.6, R.x1 + 1.6); pz = Math.min(pz, 4.6); py = clamp(py, 0.35, 2.85); }
    cam.position.set(px, py, pz); cam.up.set(0, 1, 0); cam.lookAt(Fx, Fy, 0);
    cam.fov = S.fov; cam.aspect = vw / vh; cam.near = 0.2; cam.far = Math.max(6000, span * 80); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    if ((S.frame || S.fit) && !(u.zoom > 1)) keepIn(cam, f.bodies, clamp(t, 0, f.tMax), S.fov, vw / vh);
    return d;
  }
  /* Nothing that moves is outside the picture: slid across (or up) as far as brings it back in, and stood back only where
     two of them are at opposite edges. A pure function of the moment, like the rest of the aim. */
  function keepIn(cam, bodies, t, fov, aspect) {
    const tanV = Math.tan((fov * RAD) / 2), tanH = tanV * aspect, inv = new THREE.Matrix4(), p = new THREE.Vector3(), mv = new THREE.Vector3(), X = 0.9, Y = 0.92;
    for (let i = 0; i < 4; i++) {
      inv.copy(cam.matrixWorld).invert(); let l = 0, r = 0, up = 0, dn = 0, back = 0;
      for (const b of bodies) { if (!b.pos) continue; const q = b.pos(t), z = sizeOf(b), rad = Math.min(z.r || 0.3, 3); if (!isFinite(q?.x) || !isFinite(q?.y)) continue;
        p.set(q.x + (z.dx || 0), q.y + (z.lift || 0), b.zAt ? b.zAt(t) : q.z || b.z || 0).applyMatrix4(inv); const D = -p.z; if (D < 0.3) { back = Math.max(back, 0.6 - D); continue; }
        r = Math.max(r, p.x + rad - X * D * tanH); l = Math.max(l, -(p.x - rad) - X * D * tanH); up = Math.max(up, p.y + rad * 0.6 - Y * D * tanV); dn = Math.max(dn, -(p.y - rad * 0.6) - Y * D * tanV); }
      if (Math.max(l, r, up, dn, back) < 1e-3) return;
      if (l > 0 && r > 0) back = Math.max(back, (l + r) / (2 * X * tanH)); if (up > 0 && dn > 0) back = Math.max(back, (up + dn) / (2 * Y * tanV));
      mv.set(l > 0 && r > 0 ? (r - l) / 2 : r - l, up > 0 && dn > 0 ? 0 : up - dn, back).applyQuaternion(cam.quaternion); cam.position.add(mv); cam.updateMatrixWorld(true);
    }
  }

  // the places that have been made and drawn once already (their shaders are compiled, their textures are up): asked
  // for again — at another size, or back from another scene — they are made at once, with no veil (js/render/veil3d.js)
  const warm = new Set();
  const placeOf = (o) => { const a = JSON.parse(sigOf(o)); a.splice(4, 3); return JSON.stringify(a); };   // (the place, not its size)
  const api = {
    /** Has this place been made and drawn before, so that drawing it now will not stall? */
    ready: (o) => warm.has(placeOf(o)),
    /** Make the place for `o` where nobody sees it — build it, compile its shaders, draw it twice — a frame at a time,
        so that a veil over the stage stays smooth. step(p) is told how far it has got. */
    async prepare(o, step = () => {}, yieldFrame = () => new Promise((r) => requestAnimationFrame(() => r()))) {
      const key = placeOf(o);
      if (warm.has(key)) return;
      await yieldFrame(); step(0.35);
      if (!KIT.keeper && o.f.scene.props?.some((p) => p.kind === 'keeper')) { try { const m = await import('./models3d/keeper.js'); await m.load(THREE, opts.get); KIT.keeper = m; } catch (e) { console.error('keeper', e); KIT.keeper = {}; } }
      const s = sigOf(o);
      if (s !== sig) { if (W) tidy(W); W = build(o, envFor, sets); sig = s; }
      step(0.6); await yieldFrame();
      // the shaders: in parallel where the GPU can (KHR_parallel_shader_compile), so the page is not held while they compile
      try { const cam = (W.each || W.views)[0].cam; cam.position.set(0, 2, 10); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(true); if (renderer.compileAsync) await renderer.compileAsync(W.scene, cam); else renderer.compile(W.scene, cam); } catch (e) { console.error('world3d compile', e); }
      step(0.85); await yieldFrame();
      // two frames drawn and thrown away: the textures go up, the shadow map is made, the first real frame is an ordinary one
      // (the first of them with nothing left out for being off the picture: every shape and texture goes up to the GPU
      // now, under the veil, and not the first time the camera turns towards it — a terminal coming into view was a
      // frame of a hundred uploads, a visible stall)
      const culled = []; W.scene.traverse((q) => { if (q.frustumCulled) { culled.push(q); q.frustumCulled = false; } });
      try { api.draw({ ...o, now: (globalThis.performance?.now?.() ?? 0) }); } finally { for (const q of culled) q.frustumCulled = true; }
      slow.last = 0; await yieldFrame();
      for (let i = 0; i < 2; i++) { api.draw({ ...o, now: (globalThis.performance?.now?.() ?? 0) }); slow.last = 0; await yieldFrame(); }
      warm.add(key); step(1);
    },
    /** Let go of the GPU: the scene's geometry and textures, and the renderer itself (a scene of its own, closed). */
    dispose() { if (W) tidy(W); W = null; sig = ''; renderer.dispose(); renderer.forceContextLoss?.(); },
    /** The quality it is drawing at now: 'high', 'mid' or 'low'. */
    get tier() { return tier; },
    /** One frame: the picture, and how to find a point of the motion's plane in it.
        o: { f, t, done, k, w, h, now, ground, mark, cam: { yaw, pitch, zoom }, wide } with k the flat stage's own fit (it says how big the scene is). */
    draw(o) {
      const s = sigOf(o);
      if (s !== sig) { if (W) tidy(W); W = build(o, envFor, sets); sig = s; slow.skip = 40; slow.n = 0; slow.sum = 0; }
      // a machine that cannot keep up gets a lighter picture: fewer pixels first, then smaller shadows. Stepped down as soon
      // as it runs under about 40 frames a second (the frames just after a build, while shaders compile, are not counted),
      // and in place: the world is not built again, which was itself a pause of most of a second.
      const nowMs = globalThis.performance?.now?.() ?? Date.now();
      if (slow.last) { const dt = nowMs - slow.last; if (slow.skip > 0) slow.skip--; else if (dt < 250) { slow.sum += dt; slow.n++; } }
      slow.last = nowMs;
      if (slow.n >= 45) {
        if (slow.sum / slow.n > 25 && tier !== 'low') {
          tier = tier === 'high' ? 'mid' : 'low'; Q = TIERS[tier]; slow.skip = 20;
          W.scene.traverse((l) => { if (l.isLight && l.castShadow && l.shadow) { l.shadow.mapSize.set(Q.shadow, Q.shadow); l.shadow.map?.dispose(); l.shadow.map = null; } });
        }
        slow.n = 0; slow.sum = 0;
      }
      const dpr = Math.min(globalThis.devicePixelRatio || 1, Q.dpr), key = `${o.w}x${o.h}@${dpr}`;
      if (key !== size) { size = key; renderer.setPixelRatio(dpr); renderer.setSize(o.w, o.h, false); }
      const { w, h, t } = o, box = o.f.scene.box;
      // (a mover is where the engine says, across as well: a position's own z first, else the mover's zAt or z)
      // (the motion may have been solved again since the place was made — a chip, a branch, the moment it was fired: the
      //  things in it go by the motion as it is now)
      if (W.fNow !== o.f) { W.fNow = o.f; W.movers.forEach((m, i) => { const b = o.f.bodies[i]; if (b && b.sprite === m.b.sprite) m.b = b; }); }
      for (const m of W.movers) { const p = m.b.pos(t); m.place(p, t, o.now); const z = Number.isFinite(p?.z) ? p.z : m.b.zAt ? m.b.zAt(t) : m.b.z; if (z) m.o.position.z = z; }
      for (const fn of W.live) fn(t, !!o.done, o.now);
      if (W.tick) { try { W.tick(t, o.now, !!o.done, o.f); } catch (e) { console.error('sets3d', e); W.tick = null; } }
      if (W.water) W.water.bumpMap.offset.set(o.now / 9000, o.now / 14000);

      // the sun, where this place's hour has it (by day nearly overhead, so a shadow keeps under its mover)
      const cx = (box.xLo + box.xHi) / 2, inside = W.kind === 'room', sc = W.sun.shadow.camera;
      let reach = Math.max(box.xHi - box.xLo, box.yHi - box.yLo, inside ? 1.5 : 4) * 0.75 + (inside ? 1.6 : 4), sx = cx, sy = 0, sz = 0;
      // (a scene that frames itself: the shadow map is spent on what is in the picture, round what the camera looks at,
      // and not spread over the whole of a long run — or the rocks in the foreground of a ski run cast nothing)
      const S0p = CAM[o.f.id] || {}, Vp = W.each && !(o.wide == null ? !!S0p.wide : !!o.wide) ? W.each : W.views;
      if (!inside && o.f.scene.cam?.place && Vp[0]) {
        const v0 = Vp[0], d0 = aim(v0, o, t, w / Vp.length, h, null), cm = v0.cam, fw = new THREE.Vector3(); cm.getWorldDirection(fw);
        const L = cm.position.clone().addScaledVector(fw, d0), rf = d0 * Math.tan((cm.fov * RAD) / 2) * Math.max(1, cm.aspect) * 1.2 + 3;
        if (rf < reach) { reach = rf; sx = L.x; sy = L.y; sz = L.z; }
      }
      const dd = W.K.dir, dl = Math.hypot(dd[0], dd[1], dd[2]) / (reach * 2.2);
      W.sun.position.set(sx + dd[0] / dl, sy + dd[1] / dl, sz + dd[2] / dl); W.sun.target.position.set(sx, sy, sz); W.sun.target.updateMatrixWorld();
      renderer.toneMappingExposure = W.K.exp;
      if (sc.right !== reach) { Object.assign(sc, { left: -reach, right: reach, top: reach, bottom: -reach, near: reach * 0.2, far: reach * 5 }); sc.updateProjectionMatrix(); }

      // each view: its camera, the sky round it, its part of the picture
      if (!o.done) doneAt = null; else if (doneAt == null) doneAt = o.now;
      const F = o.f.film ? shotAt(o.f.film, t, o.done ? Math.max(0, (o.now - doneAt) / 1000) : null) : null;
      const S0 = CAM[o.f.id] || {}, wide0 = o.wide == null ? !!S0.wide : !!o.wide, V = W.each && !wide0 ? W.each : W.views;
      const n = V.length, vw = w / n; let dist = 0;
      // the flat view beside it (o.side: { w, h, put(canvas, x, y, w, h) }): the same instant of the same place, drawn first
      // in a corner of this canvas and copied from there, so that one renderer does for both
      let side = null;
      if (o.side && o.side.w > 20 && o.side.h > 20) {
        const q = Math.min(1, w / o.side.w, h / o.side.h), sw = Math.floor(o.side.w * q), sh = Math.floor(o.side.h * q), d = flatOn(o.f, sw, sh, t), fog = W.scene.fog; W.scene.fog = null;
        // (a room seen square on is cut open: past its ceiling and its floor is plain wall, not sky)
        const inside = W.kind === 'room' || W.kind === 'lab', back0 = W.scene.background; if (inside) W.scene.background = CUT ||= new THREE.Color(0xcbc6bd);
        for (const dm of W.domes) { dm.position.copy(flatCam.position); dm.scale.setScalar(flatCam.far * 0.5); dm.visible = !inside; }
        renderer.setScissorTest(true); renderer.setViewport(0, 0, sw, sh); renderer.setScissor(0, 0, sw, sh); if (fore) fore.visible = true; renderer.render(W.scene, flatCam); if (fore) fore.visible = false; W.scene.fog = fog; if (inside) { W.scene.background = back0; for (const dm of W.domes) dm.visible = true; }
        const r = renderer.domElement.height / h; o.side.put?.(renderer.domElement, 0, (h - sh) * r, sw * r, sh * r);
        side = { canvas: renderer.domElement, reach: d, along: o.f.flatWide || 0, w: o.side.w, h: o.side.h, split: 0, wide: true, shot: null, sizeOf, fireAt: () => null, toPlane: () => null, visible: () => true, project(x, y, z = 0) {
          const depth = -v4.set(x, y, z).applyMatrix4(flatCam.matrixWorldInverse).z; v3.set(x, y, z).project(flatCam);
          return { v: 0, x: (v3.x * 0.5 + 0.5) * o.side.w, y: (-v3.y * 0.5 + 0.5) * o.side.h, s: o.side.h / (2 * Math.tan((7 * RAD) / 2) * depth), seen: Math.abs(v3.x) < 1.15 && Math.abs(v3.y) < 1.15 };
        } };
      }
      renderer.setScissorTest(n > 1);
      V.forEach((view, i) => {
        dist = aim(view, o, t, vw, h, F);
        for (const d of W.domes) if (!view.side || d.userData.side === view.side) { d.position.copy(view.cam.position); d.scale.setScalar(view.cam.far * 0.5); }
        renderer.setViewport(i * vw, 0, vw, h); if (n > 1) renderer.setScissor(i * vw, 0, vw, h);
        renderer.render(W.scene, view.cam);
      });
      last = { n, vw, w, h, dist };
      return {
        side, canvas: renderer.domElement, reach: dist, w, h, split: n > 1 ? vw : 0, wide: wideNow, shot: F && !(o.cam?.yaw || o.cam?.pitch || (o.cam?.zoom && o.cam.zoom !== 1) || o.wide != null) ? F : null,
        /** Where a point of the motion's plane is in the picture: { x, y, s (pixels to a metre there), seen }. */
        project(x, y, z = 0) {
          let i = n > 1 && x >= 0 ? 1 : 0;
          if (V === W.each) { let best = Infinity; V.forEach((v, j) => { const q = v.of[0].b.pos(t), d = Math.abs(q.x - x) + Math.abs(q.y - y) * 0.2 + (Math.abs((v.of[0].b.z || 0) - z) < 0.05 ? 0 : 0.5); if (d < best - 1e-9) { best = d; i = j; } }); }
          const cam = V[i].cam;
          const depth = -v4.set(x, y, z).applyMatrix4(cam.matrixWorldInverse).z;
          v3.set(x, y, z).project(cam);
          return { v: i, x: i * vw + (v3.x * 0.5 + 0.5) * vw, y: (-v3.y * 0.5 + 0.5) * h, s: depth > 0 ? h / (2 * Math.tan(cam.fov * RAD / 2) * depth) : 0, seen: depth > 0.2 && Math.abs(v3.x) < 1.15 && Math.abs(v3.y) < 1.15 };
        },
        /** Where the truck's red button is in the picture (null where there is none). */
        fireAt() { if (!W.fire) return null; const p = W.fire.btn(); return this.project(p.x, p.y, p.z); },
        /** And back: the point of the motion's plane under a place in the picture (null where the plane is not under it). */
        toPlane(sx, sy) {
          const i = n > 1 && sx >= vw ? 1 : 0, cam = V[i].cam;
          v3.set(((sx - i * vw) / vw) * 2 - 1, -(sy / h) * 2 + 1, 0.5).unproject(cam).sub(cam.position);
          if (Math.abs(v3.z) < 1e-9) return null;
          const q = -cam.position.z / v3.z; if (q <= 0) return null;
          return { x: cam.position.x + v3.x * q, y: cam.position.y + v3.y * q };
        },
        sizeOf,
        /** Whether a point of radius r (m) is in clear view: nothing solid between the camera and it (glass, haze and
            anything see-through let it through). For a scene's overlay, which stands a thing in where it is hidden. */
        visible(x, y, z = 0, r = 0) {
          const cam = V[0].cam; v3.set(x, y, z); const d = v3.distanceTo(cam.position); if (d < 1e-6) return true;
          W.scene.updateMatrixWorld(); ray.set(cam.position, v3.sub(cam.position).normalize()); ray.near = cam.near; ray.far = Math.max(d - r * 1.25, cam.near * 2);
          for (const hit of ray.intersectObjects(W.scene.children, true)) {
            const o = hit.object, m = Array.isArray(o.material) ? o.material[0] : o.material;
            let shown = true; for (let q = o; q; q = q.parent) if (!q.visible) { shown = false; break; }
            if (!shown || !(o.isMesh || o.isInstancedMesh) || !m || m.visible === false) continue;
            if ((m.transparent && (m.opacity ?? 1) < 0.7) || m.side === THREE.BackSide || o.renderOrder < -5) continue;
            return false;
          }
          return true;
        },
      };
    },
  };
  return api;
}
