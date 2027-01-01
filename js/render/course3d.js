// course3d.js — a scene description's course and things, built in 3D (js/scene/like3d.js
// plans it; js/render/world3d.js calls build(c) with three.js and the kit of parts).
//
// What is built here, all at the real sizes the scene was laid out at:
//   the land    the course's line along the motion, run across as far as the eye goes:
//               a mountainside, a ravine, a cliff in the middle of a course. Exact in a
//               band either side of the motion, rolling a little further off, so it
//               reads as country and never as a slab. (A cliff, tower or building the
//               course starts on is the stage's own: world3d.js stands it up.)
//   the pieces  a ramp or a kicker, an incline, a bus or a lorry or a wall to land on,
//               a well cut through so its shaft is seen, a spring that is squeezed as the
//               engine squeezes it, a rock or a wall to set off from
//   the links   a crane's jib and cable, a gantry and its strings, drawn from the pivot
//               to the thing every frame
//   the movers  a car, a bus, a train with its wagon, a plane, a goat, a skier, a block,
//               a parcel, a bob: each put every frame where the engine has it
//               (b.pos(t), js/scene/like3d.js), turned the way like3d says (b.face(t))
//
// Nothing here moves anything that the engine moves (rule 4). The two pieces of
// decoration that move — a crane's empty hook swinging back after it lets go, the
// rings on a well's water after the splash — answer no question and claim nothing.
//
// No imports but the country round it (js/render/scenery3d.js): THREE and the parts come in on c, as for
// js/render/kits3d.js.

import { makeScenery, paintTarmac, paintDash, paintPlanks, paintStoneWall, fracture } from './scenery3d.js';
import { put, one } from './assets3d.js';
import { sedan, coach, locomotive, riverBoat, motorbike } from './models3d/roadsters.js';
import { airliner, lightPlane } from './models3d/airliner.js';
import { chunkFields, lumpFar, stillOf, mergeStill } from './chunk3d.js';
import { mergeGeometries } from '../../vendor/three/BufferGeometryUtils.js';
import { makeHomes } from './homes3d.js';
import { makeBuildings } from './buildings3d.js';
import { ANIMALS, animal, animalFor } from './models3d/animals.js';
import { fitObstacle, obstacleOf } from '../scene/obstacle.js';
import { carriesOn, faceOf, slopeParts } from '../scene/surface.js';
import { vantageOf } from '../scene/vantage.js';
import { place, vessel } from './places3d.js';
import { objectOf } from '../scene/objects.js';
import { parachute } from './models3d/parachute.js';
import { makePieces } from './setpieces3d.js';
import { breakThing, breakPane, crashBang } from './breaks3d.js';
import { INSIDE } from '../scene/breaking.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const TAU = Math.PI * 2;
const fin = (x) => typeof x === 'number' && Number.isFinite(x);
const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const lerp = (a, b, u) => a + (b - a) * u;

/** Value noise in two dimensions, 0..1: smooth, deterministic. */
function noise2(x, y) {
  const h = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  return lerp(lerp(h(i, j), h(i + 1, j), ux), lerp(h(i, j + 1), h(i + 1, j + 1), ux), uy);
}

/** The height of a line of points [[x, y], …] (increasing x; a step takes the higher) under x. */
function along(pts, x) {
  if (!pts.length) return 0;
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    if (x >= x0 && x <= x1) return x1 - x0 < 1e-9 ? Math.max(y0, y1) : y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
}

/** Snow, as the wind leaves it: soft hollows holding the sky's blue, ripples across, a crust that glints. Tiles. */
function paintSnow(g, w, h) {
  let seed = 3; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#f3f6fb'; g.fillRect(0, 0, w, h);
  const blot = (x, y, rad, col) => { for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad); q.addColorStop(0, col); q.addColorStop(1, 'rgba(160,185,225,0)'); g.fillStyle = q; g.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2); } };
  for (let i = 0; i < 26; i++) blot(r() * w, r() * h, 40 + r() * 110, `rgba(150,178,222,${0.1 + r() * 0.16})`);
  for (let i = 0; i < 14; i++) blot(r() * w, r() * h, 30 + r() * 80, `rgba(255,255,255,${0.35 + r() * 0.3})`);
  // the wind's ripples: long soft crests, each a light edge with its blue shadow behind it
  for (let i = 0; i < 70; i++) {
    const y = r() * h, x = r() * w, L = 60 + r() * 160, a = (r() - 0.5) * 0.25;
    for (const dx of [-w, 0, w]) { g.save(); g.translate(x + dx, y); g.rotate(a);
      g.strokeStyle = 'rgba(120,150,205,0.22)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-L / 2, 2); g.quadraticCurveTo(0, -3, L / 2, 2); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-L / 2, 0); g.quadraticCurveTo(0, -5, L / 2, 0); g.stroke(); g.restore(); }
  }
  for (let i = 0; i < 1400; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.9)' : 'rgba(140,165,210,0.25)'; g.fillRect(r() * w, r() * h, 1.2, 1.2); }
}

/** A cut through the ground, painted bed by bed. bands: [[u (0 at the top, 1 at the foot), colour], ...] from the top
    down; H the height it covers (m). Each bed its own: roots, crumbs, mottling, pebbles, beds and laminae, joints. */
function paintStrata(g, w, h, bands, H) {
  let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const ppm = h / H, hex = (c) => `#${c.toString(16).padStart(6, '0')}`, shade = (c, k) => { const R = (c >> 16) & 255, G = (c >> 8) & 255, B = c & 255; return `rgb(${Math.min(255, R * k) | 0},${Math.min(255, G * k) | 0},${Math.min(255, B * k) | 0})`; };
  // (each join wanders, in whole waves across the width, so the repeat meets itself)
  const join = (i, x) => (i ? 0.12 * ppm * Math.sin((x / w) * TAU * 2 + i * 1.7) + 0.05 * ppm * Math.sin((x / w) * TAU * 7 + i * 3.1) : 0);
  for (let i = 0; i < bands.length; i++) {
    const [u0, col] = bands[i], u1 = i + 1 < bands.length ? bands[i + 1][0] : 1.2, k = i;
    g.fillStyle = hex(col); g.beginPath(); g.moveTo(0, u0 * h + join(i, 0));
    for (let x = 0; x <= w; x += 8) g.lineTo(x, u0 * h + join(i, x));
    g.lineTo(w, h + 10); g.lineTo(0, h + 10); g.closePath(); g.fill();
    const y0 = u0 * h, y1 = Math.min(h, u1 * h), th = y1 - y0, area = (w * th) / 1000;
    if (k === 0) { for (let n = 0; n < 900; n++) { g.strokeStyle = `rgba(${70 + r() * 50 | 0},${110 + r() * 50 | 0},${40 + r() * 20 | 0},0.9)`; g.lineWidth = 1.5; const x = r() * w; g.beginPath(); g.moveTo(x, y0 + 0.14 * ppm); g.lineTo(x + (r() - 0.5) * 6, y0 - r() * 0.06 * ppm); g.stroke(); } g.fillStyle = '#4f7a34'; g.fillRect(0, y0, w, 0.12 * ppm); }
    // roots: fine, dark and hair-like, thickest just under the turf and thinning down, each with a rootlet or two off it
    if (k <= 1) for (let n = 0; n < area * 4; n++) {
      const d0 = r(), col = `rgba(${48 + r() * 22 | 0},${34 + r() * 14 | 0},${22 + r() * 10 | 0},${0.55 + 0.3 * (1 - d0)})`;
      let x = r() * w, y = y0 + d0 * Math.min(th, 1.1 * ppm), lw = 0.5 + 0.7 * (1 - d0);
      for (let q = 0; q < 7; q++) {
        g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(x, y); const nx = x + (r() - 0.5) * 9, ny = y + 3 + r() * 6; g.lineTo(nx, ny); g.stroke();
        if (r() < 0.35) { g.lineWidth = lw * 0.5; g.beginPath(); g.moveTo(nx, ny); g.lineTo(nx + (r() - 0.5) * 12, ny + 2 + r() * 5); g.stroke(); }
        x = nx; y = ny; lw *= 0.85;
      }
    }
    // crumbs, mottles and stones, by the bed
    const dots = k === 3 ? area * 9 : k <= 2 ? area * 6 : k === 4 ? area * 1.2 : 0;   // (none in the shale and the rock: dots there read as a biscuit's)
    for (let n = 0; n < dots; n++) {
      const x = r() * w, y = y0 + r() * th, big = k === 3 ? 3 + r() * 9 : k === 2 ? 1 + r() * 4 : 0.8 + r() * 2.2, light = r() < 0.5;
      g.fillStyle = k === 3 ? shade([0x8a8478, 0xa89c88, 0x6e6a64, 0xbcae94][n % 4], 0.85 + r() * 0.3) : light ? 'rgba(255,240,215,0.22)' : 'rgba(30,20,10,0.25)';
      g.beginPath(); g.ellipse(x, y, big, big * (0.6 + r() * 0.35), r() * 3, 0, TAU); g.fill();
      if (k === 3) { g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.ellipse(x - big * 0.3, y - big * 0.3, big * 0.35, big * 0.22, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(x + big * 0.2, y + big * 0.5, big * 0.8, big * 0.25, 0, 0, TAU); g.fill(); }
    }
    // beds and laminae: the sandstone in beds a hand to a foot thick, cross-bedded; the shale in thin leaves; the rock jointed
    if (k >= 4) {
      const step = k === 4 ? 0.22 * ppm : k === 5 ? 0.06 * ppm : 0.5 * ppm;
      for (let y = y0 + step * r(); y < y1; y += step * (0.6 + r() * 0.8)) { g.strokeStyle = k === 5 ? 'rgba(40,36,32,0.35)' : 'rgba(60,45,30,0.4)'; g.lineWidth = k === 5 ? 1 : 1.6; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin((x / w) * TAU * 3 + y) * 2); g.stroke(); }
      if (k === 4) for (let n = 0; n < area * 0.6; n++) { const x = r() * w, y = y0 + r() * th, L = 20 + r() * 40; g.strokeStyle = 'rgba(90,70,45,0.3)'; g.lineWidth = 1; for (let q = 0; q < 4; q++) { g.beginPath(); g.moveTo(x + q * 6, y); g.lineTo(x + q * 6 + L, y + L * 0.3); g.stroke(); } }
      // the rock at the bottom: in beds, fractured, stained by the water in it
      if (k >= 6) {
        // (jointed rock: angular blocks of every size, their corners shared like a cracked plate — no courses, no running
        // bond, so not a wall — each a little different in tone, lit along its upper edges and dark in the joint below)
        // (it repeats across: every row's corners are the same a whole width on, and each block is drawn at that offset
        // too, so the texture meets itself with no seam down the face)
        // (bedded: the beds a hand to half a metre thick and long, each bed its own tone — sandstone pale, a shale
        // parting dark — the bedding planes drawn firm and the joints across them faint, so it reads as strata in the
        // ground, not as paving)
        { const cols = Math.max(3, Math.round(w / (80 + r() * 30))), cw = w / cols, rows = [];
          for (let y = y0 - 10; y < y1 + 60; y += (0.14 + 0.42 * r()) * ppm) rows.push(y);
          const P2 = rows.map((y) => { const row = []; for (let i = 0; i < cols; i++) row.push([i * cw + (r() - 0.5) * cw * 0.6, y + (r() - 0.5) * 5]); row.push([row[0][0] + w, row[0][1]]); return row; });
          const blocks = [];
          for (let j = 0; j < P2.length - 1; j++) { const bed = r(), lit = bed < 0.55, a = lit ? 0.04 + bed * 0.16 : 0.06 + (bed - 0.55) * 0.4;
            for (let i = 0; i < cols; i++) {
              const long = r() < 0.5 && i < cols - 1, i2 = long ? i + 2 : i + 1;
              blocks.push({ q: [P2[j][i], P2[j][i2], P2[j + 1][i2], P2[j + 1][i]], lit, a: a * (0.8 + r() * 0.4), crack: r() < 0.2 ? [r(), (r() - 0.5) * 8] : null });
              if (long) i++;
            } }
          for (const ox of [-w, 0, w]) for (const B of blocks) {
            const q = B.q.map(([x, y]) => [x + ox, y]), top = Math.min(...q.map((p) => p[1])), bot = Math.max(...q.map((p) => p[1]));
            if (q[1][0] < -4 || q[0][0] > w + 4) continue;
            const path = () => { g.beginPath(); g.moveTo(q[0][0], q[0][1]); for (const pt of q.slice(1)) g.lineTo(pt[0], pt[1]); g.closePath(); };
            path(); g.fillStyle = `rgba(${B.lit ? '255,250,240' : '0,0,0'},${B.a})`; g.fill();
            // (its relief: lit along its top, in shadow along its foot)
            const gr = g.createLinearGradient(0, top, 0, bot); gr.addColorStop(0, 'rgba(255,250,240,0.16)'); gr.addColorStop(0.35, 'rgba(255,250,240,0)'); gr.addColorStop(0.75, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.22)');
            path(); g.fillStyle = gr; g.fill();
            const edge = (a, b, al, lw) => { g.strokeStyle = `rgba(16,14,12,${al})`; g.lineWidth = lw; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); };
            edge(q[0], q[1], 0.4, 1.2); edge(q[3], q[2], 0.4, 1.2); edge(q[1], q[2], 0.18, 0.8); edge(q[0], q[3], 0.18, 0.8);   // (the bedding firm, the joints faint)
            if (B.crack) { g.strokeStyle = 'rgba(16,14,12,0.25)'; g.lineWidth = 0.8; const fx = q[0][0] + (q[1][0] - q[0][0]) * B.crack[0]; g.beginPath(); g.moveTo(fx, q[0][1]); g.lineTo(fx + B.crack[1], q[3][1]); g.stroke(); }
          } }
        // what water does to a rock face: rust-brown iron stains spreading from the joints, dark wet patches, and streaks
        // running down it — so it is a face of rock in the ground and not a wall built of grey blocks
        for (let n = 0; n < (w * (y1 - y0)) / 9000; n++) {
          const x = r() * w, y = y0 + r() * (y1 - y0), rad = 25 + r() * 70, iron = r() < 0.55;
          const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, iron ? 'rgba(150,92,40,0.32)' : 'rgba(20,18,16,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
        }
        for (let n = 0; n < w / 9; n++) {
          const x = r() * w, ya = y0 + r() * (y1 - y0) * 0.8, L = (0.5 + r() * 3) * ppm, iron = r() < 0.4;
          g.strokeStyle = iron ? 'rgba(140,85,38,0.25)' : 'rgba(15,14,12,0.22)'; g.lineWidth = 2 + r() * 5; g.beginPath(); g.moveTo(x, ya);
          for (let q = 1; q <= 6; q++) g.lineTo(x + (r() - 0.5) * 5, ya + (L * q) / 6); g.stroke();
        }
      }
    }
  }
}

export function buildCourse(c, plan) {
  // (everything this course adds, kept, so its big fields can be cut into tiles once it is all laid: js/render/chunk3d.js)
  const added = [], lives = [], add0 = c.add, live0 = c.live;
  c = { ...c, add: (...m) => { added.push(...m); return add0(...m); }, live: (fn) => { lives.push(fn); return live0(fn); } };
  const { THREE, P } = c;
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const phys = (o) => new THREE.MeshPhysicalMaterial(o);
  const mesh = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; };
  const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
  const group = (...kids) => { const g = new THREE.Group(); if (kids.length) g.add(...kids); return g; };
  /** A box with rounded edges exactly w × h × d, its middle at the origin (the kit's rounded() grows by its bevel). */
  const rbox = (w, h, d, r = Math.min(w, h, d) * 0.08, mat = P.M.wood) => {
    const b = Math.min(r, d * 0.3, w * 0.3, h * 0.3), bs = b * 0.9, hw = w / 2 - bs, hh = h / 2 - bs, q = Math.max(Math.min(r - bs, hw, hh) * 0.9, 1e-4);
    const sh = new THREE.Shape();
    sh.moveTo(-hw + q, -hh); sh.lineTo(hw - q, -hh); sh.quadraticCurveTo(hw, -hh, hw, -hh + q); sh.lineTo(hw, hh - q); sh.quadraticCurveTo(hw, hh, hw - q, hh);
    sh.lineTo(-hw + q, hh); sh.quadraticCurveTo(-hw, hh, -hw, hh - q); sh.lineTo(-hw, -hh + q); sh.quadraticCurveTo(-hw, -hh, -hw + q, -hh);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: Math.max(d - 2 * b, 1e-4), bevelEnabled: true, bevelThickness: b, bevelSize: bs, bevelSegments: 3, curveSegments: 4 });
    geo.translate(0, 0, -(d - 2 * b) / 2);
    return mesh(geo, mat);
  };
  const T = c.TEX || {}, tiled = c.tiled || ((t) => t);
  const texOf = (name, rx = 1, ry = 1) => { try { return T[name] ? tiled(T[name](), rx, ry) : null; } catch { return null; } };
  const paint = (color, o = {}) => P.paint(color, o), matt = (color, o = {}) => P.matt(color, o);
  const glass = phys({ color: 0x1b2632, roughness: 0.06, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.3 });
  const rubber = P.M.rubber, chrome = P.M.alu, steel = P.M.steel, black = P.M.black;
  const night = plan.set?.some((q) => q.kind === 'sky' && q.time === 'night');
  const lampLens = () => std({ color: 0xf4f1e6, emissive: 0xfff3d2, emissiveIntensity: night ? 2.4 : 0.3, roughness: 0.3 });
  const lamp = (color, power = 0.8) => std({ color, emissive: color, emissiveIntensity: power, roughness: 0.3 });
  const water = () => std({ color: 0x2c5f70, roughness: 0.12, metalness: 0.05, envMapIntensity: 1.1, bumpMap: texOf('waves', 0.6, 0.6), bumpScale: 0.25 });
  const rockMat = (snow) => std({ map: texOf('rock', 1, 1), color: snow ? 0x8d8a84 : 0x9b8f80, roughness: 0.95 });
  const ground = (repeat) => { const m = c.grass ? c.grass(repeat, repeat) : matt(0x6f9a55); if (c.grass) m.userData.peekTint ??= [0.3, 0.42, 0.18]; return m; };   // (peekTint: tools/peek3d.mjs has no painted grass)
  const things = plan.things || [];
  const byKey = Object.fromEntries(things.map((b) => [b.key, b]));
  let homes = null;   // (the makers of ordinary rooms and things: js/render/homes3d.js, made when first wanted)
  const groundAt = (x) => (plan.land ? Math.max(0, along(plan.land.pts, x)) : 0);
  // a motorway's cross-section (z, m), as the set has it (js/scene/set.js highway: its lanes, their width, the hard
  // shoulder, the central barrier). Britain: traffic keeps left, so going along +x lane one — the vehicle's, on z = 0 — is
  // on the −z side of its carriageway, by its hard shoulder; carriageway A runs from A1 (lane one's edge) to A0 (its
  // offside edge), the central reservation round mid, carriageway B (the other way) from B0 to B1, towards the camera;
  // the crash barriers at far (beyond A's hard shoulder) and near (beyond B's)
  const HW = { lanes: 3, laneWidth: 3.65, centralBarrier: true, hardShoulder: true, crashBarrier: true, signs: true, lighting: true, traffic: 'light', ...(plan.road?.hw || {}) };
  // (driving −x the motorway is turned end for end about the middle of the motion, so that the vehicle's carriageway,
  // keeping left, is the near one: its hard shoulder by the camera, what goes out of its left side coming towards it)
  const mwBack = plan.road?.kind === 'motorway' && things.some((b) => b.drives && b.vel(b.t0 + 0.01).x < -1e-6);
  const MW = (() => { const n = HW.lanes, lane = HW.laneWidth, sh = HW.hardShoulder ? 3.3 : 0.6, res = HW.centralBarrier ? 1.45 : 1.0, A1 = -lane / 2, A0 = A1 + n * lane, mid = A0 + res, B0 = mid + res, B1 = B0 + n * lane; return { n, lane, sh, A1, A0, mid, B0, B1, far: A1 - sh - 0.6, near: B1 + sh + 0.6 }; })();
  // (how far back from its straight line a cliff's edge bends, along it: the coast curving back to the land each side of the motion)
  const coastBend = (z) => (z > 9 ? -(((z - 9) / 34) ** 2) * 24 : z < -30 ? -(((-30 - z) / 60) ** 2) * 18 : 0);
  // (a cliff top's road, its verge and its barrier: nothing grows there — js/render/course3d.js cliffRoad)
  const cliffEnd = (H) => clamp(H * 1.4, 70, 190);   // (its near end, out of the picture: a tall cliff is seen from further off)
  const onCliffRoad = (x, z) => !!plan.road?.cliff && x > plan.road.cliff.cx - (plan.road.W ?? 7.3) - 2 + coastBend(z);
  const cliff0 = plan.standsUp && plan.shapes[0]?.edge && (plan.edgeKind ? plan.edgeKind === 'cliff' : (plan.shapes[0].is || 'cliff') === 'cliff') ? plan.shapes[0] : null;

  /* ── the land: the course's line, run across ─────────────────────────────── */
  // rolling ground away from the motion (nothing within 5 m of it moves: there it is the engine's line exactly); in
  // front of the motion it falls away towards the camera, so the course is seen side on, as from across a valley
  const landA = plan.land?.rough || 0;
  function landDisp(x, y, z) {
    const a = landA * smooth(5, 60, Math.abs(z)) * smooth(0, 3, y);
    const fall = z > 7 && y > 0.5 ? Math.min(y + 40, (z - 7) * 1.15) : 0;
    const kn = knoll(x, z);
    if (a < 1e-6) return [0, -fall - kn];
    return [a * 0.25 * (noise2(y * 0.08, z * 0.07) - 0.5), a * (noise2(x * 0.011, z * 0.013) * 0.75 + noise2(x * 0.05, z * 0.05) * 0.25 - 0.5) - fall - kn];
  }
  // (a ski hill's brow, away from the run, is a broad rounded knoll — 16 m either side of it — not a crease drawn down
  // the hillside: how far the rounded hill is under the sharp one, eased in from 4 m off the run, where the line is exact)
  function knoll(x, z) {
    const brows = plan.land?.brows; if (!brows || Math.abs(z) < 4) return 0;
    let d = 0;
    for (const b of brows) {
      const k = 16, u = (x - (b.x - k)) / (2 * k); if (u <= 0 || u >= 1) continue;
      const yc = b.y, yb = (1 - u) ** 2 * (yc - b.s1 * k) + 2 * u * (1 - u) * yc + u * u * (yc + b.s2 * k), ys = x < b.x ? yc + b.s1 * (x - b.x) : yc + b.s2 * (x - b.x);
      d = Math.max(d, ys - yb);
    }
    return d * smooth(4, 14, Math.abs(z));
  }
  let landMesh = null;
  // where the made ground really is under (x, z), and which way it faces: the mesh itself, found by a ray from above
  const ray0 = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
  // (asked for thousands of times while a hillside is planted: the triangles are first sorted into bins on the plan, fine near
  // the middle and coarse far out, so each question looks at a handful of them and not at all of them)
  let bins = null;
  const binned = () => {
    const G = landMesh.geometry, P = G.attributes.position, I = G.index, n = (I ? I.count : P.count) / 3, N = 160, id = (k) => (I ? I.getX(k) : k), pa = P.array, st = P.isInterleavedBufferAttribute ? 0 : P.itemSize; if (!st) return null;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < P.count; i++) { const x = pa[i * st], z = pa[i * st + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const cx = (plan.frame ? (plan.frame.x0 + plan.frame.x1) / 2 : (x0 + x1) / 2), root = (q) => Math.sign(q) * Math.sqrt(Math.abs(q)), a0 = root(x0 - cx), a1 = root(x1 - cx), b0 = root(z0), b1 = root(z1), U = (x) => clamp(Math.floor(((root(x - cx) - a0) / (a1 - a0 || 1)) * N), 0, N - 1), V = (z) => clamp(Math.floor(((root(z) - b0) / (b1 - b0 || 1)) * N), 0, N - 1), cells = new Array(N * N);
    for (let f = 0; f < n; f++) { const a = id(f * 3) * st, b = id(f * 3 + 1) * st, c = id(f * 3 + 2) * st, u0 = U(Math.min(pa[a], pa[b], pa[c])), u1 = U(Math.max(pa[a], pa[b], pa[c])), v0 = V(Math.min(pa[a + 2], pa[b + 2], pa[c + 2])), v1 = V(Math.max(pa[a + 2], pa[b + 2], pa[c + 2])); for (let u = u0; u <= u1; u++) for (let v = v0; v <= v1; v++) (cells[u * N + v] ||= []).push(a, b, c); }
    return (x, z) => { if (x < x0 || x > x1 || z < z0 || z > z1) return null; const L = cells[U(x) * N + V(z)]; let top = null; if (L) for (let i = 0; i < L.length; i += 3) { const a = L[i], b = L[i + 1], c = L[i + 2], ax = pa[a], az = pa[a + 2], ux = pa[b] - ax, uz = pa[b + 2] - az, vx = pa[c] - ax, vz = pa[c + 2] - az, D = uz * vx - ux * vz; if (!(D > 1e-14)) continue;   /* (facing up) */ const px = x - ax, pz = z - az, s = (pz * vx - px * vz) / D, t = (uz * px - ux * pz) / D; if (s < -1e-9 || t < -1e-9 || s + t > 1 + 1e-9) continue; const y = pa[a + 1] + s * (pa[b + 1] - pa[a + 1]) + t * (pa[c + 1] - pa[a + 1]); if (!top || y > top.y) top = { y, a, b, c }; }
      if (!top) return null; const A = new THREE.Vector3().fromArray(pa, top.a), e = new THREE.Vector3().fromArray(pa, top.b).sub(A), f = new THREE.Vector3().fromArray(pa, top.c).sub(A); return { y: top.y, n: e.cross(f).normalize() }; };
  };
  const onLand = (x, z) => { if (!landMesh) return null; landMesh.updateMatrixWorld(true); const own = landMesh.matrixWorld.elements; if (own[12] === 0 && own[13] === 0 && own[14] === 0 && own[0] === 1 && own[5] === 1 && own[10] === 1) { bins ??= binned() || false; if (bins) return bins(x, z); } ray0.set(new THREE.Vector3(x, 4000, z), down); const h = ray0.intersectObject(landMesh, false)[0]; return h ? { y: h.point.y, n: h.face.normal.clone() } : null; };
  const landY = (x, z = -20) => { if (!plan.land) return 0; const y = along(plan.land.pts, x); return y + landDisp(x, y, z)[1]; };
  if (plan.land && plan.land.pts.length && !(cliff0 && plan.waterLow)) {
    const L = plan.land, span = Math.max(plan.span, 20), BIG = 2600;
    let core = L.pts;
    if (L.snow && !L.hill) {
      // a ski hill: the in-run comes down to the start from above and behind, and each convex brow the run goes over
      // is rounded (only where nothing touches: the land within 1.5 m of a corner the engine's line keeps exact)
      const x0 = core[0][0], y0 = core[0][1], inrun = [[x0 - 90, y0 + 34], [x0 - 40, y0 + 16], [x0 - 14, y0 + 3.2], [x0 - 5, y0 + 0.4]];
      const out = [], brows = [];
      for (let i = 0; i < core.length; i++) {
        const p = core[i], a = core[i - 1], b = core[i + 1];
        if (!a || !b) { out.push(p); continue; }
        const s1 = (p[1] - a[1]) / Math.max(p[0] - a[0], 1e-9), s2 = (b[1] - p[1]) / Math.max(b[0] - p[0], 1e-9), la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
        const k = Math.min(6, la * 0.4, lb * 0.4);
        if (s2 < s1 - 0.15) brows.push({ x: p[0], y: p[1], s1, s2 });
        if (s2 < s1 - 0.15 && k > 1.5) {
          const A = [p[0] - ((p[0] - a[0]) / la) * k, p[1] - ((p[1] - a[1]) / la) * k], B = [p[0] + ((b[0] - p[0]) / lb) * k, p[1] + ((b[1] - p[1]) / lb) * k];
          for (let j = 0; j <= 6; j++) { const u = j / 6, w0 = (1 - u) * (1 - u), w1 = 2 * u * (1 - u), w2 = u * u; out.push([w0 * A[0] + w1 * p[0] + w2 * B[0], w0 * A[1] + w1 * p[1] + w2 * B[1]]); }
        } else out.push(p);
      }
      core = [...inrun, ...out];
      // (and where the in-run meets the start: a brow of its own)
      { const a = inrun[inrun.length - 1], p = out[0], b = out[1]; if (b) { const s1 = (p[1] - a[1]) / Math.max(p[0] - a[0], 1e-9), s2 = (b[1] - p[1]) / Math.max(b[0] - p[0], 1e-9); if (s2 < s1 - 0.15) brows.push({ x: p[0], y: p[1], s1, s2 }); } }
      L.brows = brows;
      L.pts = core; L.hill = true;   // (built once, however often the course is: the trees, the net and the tracks stand on this land, not on the bare line under it)
    }
    // a river the course jumps: its banks slope down to the water, grassed, not walls of earth; the far bank at its
    // own height (the engine's step up to the near bank's level and down again at its edge is no wall at all)
    if (!L.snow && !L.banked) for (const g of (plan.shapes || []).filter((q) => q.piece === 'gap' && /river|stream|brook|canal|ditch/.test(q.is || '') && q.depth > 0.3)) {
      const x0 = g.from[0], x1 = x0 + g.length, yT = g.from[1], yB = yT - g.depth, yF = Math.min(yT, along(core, x1 + 0.6));
      const r0 = Math.min((yT - yB) * 1.15, g.length * 0.3), r1 = Math.min((yF - yB) * 1.15, g.length * 0.3);
      core = [...core.filter((q) => q[0] < x0 - 1e-6), [x0, yT], [x0 + r0, yB], [x1 - r1, yB], [x1, yF], ...core.filter((q) => q[0] > x1 + 1e-6)];
      L.pts = core; L.banked = true;
    }
    const pts = [[core[0][0] - BIG, core[0][1]], ...core, [core[core.length - 1][0] + BIG, core[core.length - 1][1]]].map(([x, y]) => [x, y < 1e-6 ? -0.08 : y]);
    // rows across: close together near the motion, further apart towards the horizon
    const zF = span * 6 + 60, zB = -(span * 30 + 300), zs = [];
    for (let z = zB; z < -40; z += Math.max(8, Math.abs(z) * 0.12)) zs.push(z);
    for (let z = -40; z < 40; z += z > -14 && z < 14 ? 1 : 3) zs.push(z);
    for (let z = 40; z < zF; z += Math.max(8, z * 0.12)) zs.push(z);
    zs.push(zF);
    // rolling ground away from the motion (nothing within 5 m of it moves: there it is the engine's line exactly)
    const A = L.rough || 0;
    const disp = landDisp;
    const geo = { top: { p: [], uv: [], i: [] }, rock: { p: [], uv: [], i: [] } };
    let s0 = 0;
    for (let k = 0; k < pts.length - 1; k++) {
      const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], len = Math.hypot(x1 - x0, y1 - y0);
      if (len < 1e-6) continue;
      const steep = Math.abs(y1 - y0) > Math.abs(x1 - x0) * 1.2, G = steep ? geo.rock : geo.top;
      const n = clamp(Math.ceil(len / Math.max(3, len / 60)), 1, 90), base = G.p.length / 3;
      for (let i = 0; i <= n; i++) {
        const u = i / n, x = lerp(x0, x1, u), y = lerp(y0, y1, u), s = s0 + len * u;
        for (const z of zs) { const [dx, dy] = disp(x, y, z); G.p.push(x + dx, y + dy, z); G.uv.push(z / 8, s / 8); }
      }
      const m = zs.length;
      for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) {
        const a = base + i * m + j, b = a + 1, cc = a + m, d = cc + 1;
        G.i.push(a, b, cc, b, d, cc);
      }
      s0 += len;
    }
    const make = (G, mat) => {
      if (!G.i.length) return null;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(G.uv, 2));
      g.setIndex(G.i); g.computeVertexNormals();
      const m = mesh(g, mat); c.add(m); return m;
    };
    // (snow: painted with the wind's ripples and the sky's blue in its hollows, not a sand texture washed white)
    const snowT = L.snow && c.tex ? (() => { try { const t = c.tex('scene3d-snow', 512, 512, paintSnow, true); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.6, 0.6); t.needsUpdate = true; return t; } catch { return null; } })() : null;
    landMesh = make(geo.top, L.snow ? std({ color: 0xf2f6fc, roughness: 0.78, map: snowT || texOf('sand', 0.25, 0.25), envMapIntensity: 0.45 }) : ground(1)); make(geo.rock, rockMat(L.snow));
  }

  /* ── the country round it: in front, behind, and on the horizon ─────────────── */
  const SC = makeScenery(c, { seed: 11, snow: plan.snow, sun: c.K?.dir || undefined }), got = plan.got || {};
  // the air the far things stand in: the sky's own low colour, a little of the ground in it (js/render/world3d.js haze)
  const HAZE = c.K?.low ? new THREE.Color(c.K.low).lerp(c.far || new THREE.Color(0x6f9a55), plan.hazeMix ?? 0.12) : new THREE.Color(0xb8c8d4);
  // painted once, by name: tarmac, a dash of paint, planks, dressed stone
  const painted = (name, w, h, fn) => { try { return c.tex ? c.tex(name, w, h, fn, true) : null; } catch { return null; } };
  const tiledP = (t, rx, ry) => (t ? tiled(t, rx, ry) : null);
  const PT = { tarmac: () => painted('scene3d-tarmac', 1024, 256, paintTarmac), dash: () => painted('scene3d-dash', 64, 16, paintDash), planks: () => painted('scene3d-planks', 256, 256, paintPlanks), stone: () => painted('scene3d-stonewall', 512, 512, paintStoneWall) };
  const tintPeek = (m, t) => { m.userData.peekTint = t; return m; };   // (tools/peek3d.mjs has no painted textures: their mean colour)
  const planks = (rx, ry, color = 0xffffff, o = {}) => tintPeek(std({ map: tiledP(PT.planks(), rx, ry), color, roughness: 0.78, ...o }), [0.34, 0.2, 0.09]);
  dress();

  /* ── a cliff the course starts on: layered rock, the surf at its foot ─────────── */
  if (cliff0) cliff(cliff0);

  /* ── a road, a railway ─────────────────────────────────────────────────────── */
  if (plan.road) {
    const R = plan.road, ra = Math.max(R.x0, plan.box.xLo - 600), rb = Math.min(R.x1, plan.box.xHi + 600);
    if (R.kind === 'runway') runway(R);
    else if (R.cliff) cliffRoad(R);
    else c.add(R.kind === 'motorway' ? motorway(ra, rb) : road(ra, rb, R.z, R));
  }
  if (plan.rails) c.add(railway(Math.max(plan.rails.x0, plan.box.xLo - 400), Math.min(plan.rails.x1, plan.box.xHi + 400)));

  /* ── indoors: the sun through the room's windows, lying on the floor in their shapes ── */
  if (plan.indoor && plan.room && !plan.room.home) windowSun(plan.room);
  if (plan.room?.home) homeLight(plan.room);
  if (plan.ledge) rockLedge(plan.ledge);
  if (plan.hole) holeIn(plan.hole);
  if (plan.dartboard) { const q = smalls().build(objectOf('dartboard')); q.rotation.y = -Math.PI / 2; q.position.set(plan.dartboard.x - 0.03, plan.dartboard.y - 0.226, 0); c.add(q); }
  if (plan.bank) bankOf(plan.bank);
  if (plan.saucer) saucer(plan.saucer);
  const pieces = () => (madePieces ??= makePieces({ THREE, c, std, mesh, at, rbox, matt, paint, group, byKey, plan, groundAt, objects: smalls(), tex: texOf, vehicle: (of, color) => (/bus|coach/.test(of) ? coach(THREE, { L: 10, H: 3, color }).o : /lorr|truck/.test(of) ? lorry(8, 3.2, {}).o : sedan(THREE, { color }).o) })); let madePieces = null;
  if (plan.pieces?.length) pieces().build(plan.pieces);
  if (plan.building) { const q = makeBuildings(THREE, { std, mesh, at, tex: c.tex, TEX: c.TEX, tiled }).build(plan.building); if (q) c.add(q); }
  if (plan.stand && plan.stand.h > 6 && /\b(castle|city|fortress|town) walls?\b|\b(battlements?|ramparts?|fort(ress)?)\b/.test(plan.stand.what || '')) castleWall(plan.stand);
  else if (plan.stand) c.add((homes ??= makeHomes(THREE, { std, mesh, at, tex: c.tex, TEX: c.TEX, tiled: c.tiled })).support(plan.stand));

  /* ── the pieces of the course ──────────────────────────────────────────────── */
  for (const s of plan.shapes || []) {
    if (s.piece === 'ramp' || ((s.piece === 'slope' || s.piece === 'hill') && Math.hypot(s.to[0] - s.from[0], s.to[1] - s.from[1]) < 25)) incline(s);
    else if (s.piece === 'box') boxPiece(s);
    else if (s.piece === 'well') well(s);
    else if (s.piece === 'gap' && s.is === 'river') { const wm = mesh(new THREE.PlaneGeometry(s.length, 400), water(), false); wm.rotation.x = -Math.PI / 2; wm.position.set(s.from[0] + s.length / 2, s.from[1] - s.depth + 0.25, -120); c.add(wm); }
    else if (s.piece === 'water' && s.from[1] > 0.05) { const wm = mesh(new THREE.PlaneGeometry(s.to[0] - s.from[0], 600), water(), false); wm.rotation.x = -Math.PI / 2; wm.position.set((s.from[0] + s.to[0]) / 2, s.from[1] + 0.02, -200); c.add(wm); }
  }
  for (const sp of plan.springs || []) spring(sp);
  for (const s of plan.supports || []) support(s);

  /* ── the links: a crane's cable, a gantry's strings ───────────────────────── */
  const vines = (plan.links || []).filter((l) => l.tree);
  for (const l of vines) vine(l);
  const strings = (plan.links || []).filter((l) => (l.kind === 'string' || l.kind === 'rod') && !l.tree);
  const small = strings.filter((l) => l.L <= 5), big = strings.filter((l) => l.L > 5);
  if (small.length) gantry(small);
  for (const l of big) crane(l);

  if (plan.edgeKind === 'ship' || plan.edgeKind === 'ice') vessel(plan.edgeKind, { c, SC, std, mesh, plan });
  if (plan.coaster) coaster(plan.coaster);
  if (plan.tree) treeStand(plan.tree);
  /* ── the movers ────────────────────────────────────────────────────────────── */
  for (let b of things) {
    const f = b.family;
    if ((b.by === 'cannon' || /cannon ?ball/.test(b.noun || '')) && b.segs?.[0]?.kind === 'fly' && Math.abs(b.vel(b.t0 + 1e-3).x) > 0.5 && !(plan.riders || []).some((r) => r.key === b.key)) cannon(b);
    // (an animal on a skateboard: the board under it, made to its size, and it that much higher)
    if (b.board && !b.rider) {
      const spec = objectOf(b.board), L0 = b.obj ? b.obj.size[0] * (b.vscale || 1) : creatureOf(b.noun)?.L || 0.5;
      if (spec) { const k = Math.max(1, (L0 * 0.95) / spec.size[0]), g = group((homes ??= makeHomes(THREE, { std, mesh, at, tex: c.tex, TEX: c.TEX, tiled: c.tiled })).objects.build(spec)), b0 = b, h = (spec.deck || spec.size[1]) * k; g.scale.setScalar(k); c.add(g); c.live((t) => { const p = b0.pos(t); g.position.set(p.x, p.y, p.z); turn(g, b0.face(t)); }); b = { ...b, pos: (t) => { const p = b0.pos(t); return { ...p, y: p.y + h }; } }; }
    }
    if (f === 'stream') streamMover(b);
    else if (f === 'car') carMover(b);
    else if (f === 'bus' || f === 'lorry') { const v = f === 'bus' ? coach(THREE, { L: 12, H: 3, color: 0xc8302c }) : lorry(10, 3.5, { flat: (plan.riders || []).some((r) => r.host === b.key && (r.spot === 'hand' || byKey[r.key]?.family === 'plank')) }); vehicle(b, v); }
    else if (f === 'train') train(b);
    else if (f === 'plane') { if (b.airliner) airlinerMover(b); else plane(b); }
    else if (f === 'creature') creature(b);
    else if (f === 'skier') skier(b);
    else if (f === 'skydiver') skydiver(b);
    else if (f === 'boat') boatMover(b);
    else if (f === 'motorbike') bikeMover(b);
    else if (f === 'lift') liftMover(b);
    else if (f === 'block') blockMover(b);
    else if (f === 'parcel') parcelMover(b);
    else if (f === 'object') objectMover(b);
    else if (f === 'swimmer') swimMover(b);
    else if (f === 'plank') plankMover(b);
    else if (f === 'bob') bobMover(b);
  }
  // (a trampoline let into the floor under whoever is on it: its bed level with their feet, the pads round it)
  { const b = /trampolin/.test(plan.words || '') && !(plan.shapes || []).some((s) => s.piece === 'box' && /trampolin/i.test(s.is || '')) && things.find((q) => q.family === 'person' || q.family === 'creature'), p = b && b.pos(b.t0); if (p) { const pad = P.paint(0x2563b8), bed = std({ color: 0x1b1d22, roughness: 0.9 }); c.add(at(rbox(2.6, 0.03, 2.6, 0.01, bed), p.x, p.y - 0.005, 0)); for (const [w, d, x, z] of [[3.5, 0.45, 0, -1.52], [3.5, 0.45, 0, 1.52], [0.45, 2.6, -1.52, 0], [0.45, 2.6, 1.52, 0]]) c.add(at(rbox(w, 0.07, d, 0.03, pad), p.x + x, p.y + 0.025, z)); } }
  for (const r of plan.riders || []) if (r.spot === 'hand') rider(r);
  if (plan.bridge) bridge(plan.bridge);
  trail(things[0]);

  /* ── shadows where things touch down, and what a landing throws up ─────────── */
  const solid = (plan.surfaces || []).filter((q) => !q.behind && Math.abs(q.x2 - q.x1) > 1e-6);
  /** The surface under x at or below y: { y, a (its slope) } or null. */
  const under = (x, y) => {
    let best = null;
    for (const q of solid) {
      if (x < Math.min(q.x1, q.x2) - 1e-6 || x > Math.max(q.x1, q.x2) + 1e-6) continue;
      const ys = q.y1 + ((q.y2 - q.y1) * (x - q.x1)) / (q.x2 - q.x1);
      if (ys <= y + 0.05 && (!best || ys > best.y)) best = { y: ys, a: Math.atan2(q.y2 - q.y1, q.x2 - q.x1) };
    }
    return best;
  };
  for (const b of things) {
    if (b.family === 'plane' || b.family === 'bob' || b.family === 'train') continue;
    const sz = b.size || { r: 0.2 }, r0 = b.family === 'ball' ? sz.r * 1.1 : b.family === 'car' ? 2.1 : b.family === 'bus' || b.family === 'lorry' ? 5 : (sz.r || 0.3) * 0.8;
    const sh = SC.contact(1); c.add(sh);
    c.live((t) => {
      const p = b.pos(t), q = under(p.x, p.y);
      if (!q) { sh.visible = false; return; }
      const hgt = p.y - q.y, fade = 1 - hgt / (4 + r0 * 3);
      sh.visible = fade > 0.02;
      if (!sh.visible) return;
      const k = r0 * (1 + hgt * 0.12) * 2;
      sh.position.set(p.x, q.y + 0.03, p.z); sh.rotation.set(0, 0, q.a); sh.scale.set(k, 1, k * 0.8); sh.material.opacity = 0.85 * fade;
    });
  }
  for (const e of plan.landings || []) burst(e);
  // (a window or a wall in the way, and gone through: js/render/breaks3d.js)
  for (const q of plan.panes || []) { const w = breakPane(THREE, P, q); c.add(w.o); c.live((t) => w.at(t - q.t)); w.at(-1); }
  if (plan.crash) { const w = crashBang(THREE, plan.crash, plan.g || 9.8); c.add(w.o); c.live((t) => w.at(t - plan.crash.t)); w.at(-1); }

  // a field of many copies — hedge lumps, tufts, trees — drawn a tile at a time, so what is out of the picture (and out
  // of the shadow's reach) costs nothing; every copy is still where it was (js/render/chunk3d.js)
  // and what never moves, never changes and shares a material, joined into one shape for each patch of ground: the
  // same triangles, one draw in place of dozens (the course's own animations are played first, to know what moves)
  try {
    for (const r of added) r.updateMatrixWorld?.(true);
    const still = stillOf(added, lives, { tMax: plan.tMax ?? 10, times: (plan.events || []).map((e) => e.t) });
    mergeStill(THREE, added, still, add0, mergeGeometries);
  } catch (e) { console.error('course3d mergeStill', e); }
  chunkFields(THREE, added);

  /** The way a small thing has just come: a fading wake of beads behind it while it flies, so its line reads at a glance
      (where it was, from the engine; decoration that claims nothing). */
  function trail(b) {
    // (a ball's or a stone's only: on a goat, a skier, a board it read as smoke, and doubled the path)
    if (!b || !['ball', 'stone'].includes(b.family) || !b.flight) return;
    const n = 16, dt = 0.035, r0 = clamp((b.size?.r || 0.15) * (b.family === 'ball' || b.family === 'stone' ? 0.8 : 0.35), 0.04, 0.5);
    const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }), n);
    beads.frustumCulled = false; beads.castShadow = false; c.add(beads);
    const M4 = new THREE.Matrix4(), [f0, f1] = b.flight, lift = b.size?.lift || 0;
    c.live((t) => {
      let k = 0;
      for (let i = 1; i <= n; i++) {
        const tq = t - i * dt; if (tq < f0 || t > f1 + 0.6) break;
        const p = b.pos(tq), s = r0 * (1 - i / (n + 2)) * (b.sizeAt ? b.sizeAt(t) / b.size.r : 1);
        beads.setMatrixAt(k++, M4.makeScale(s, s, s).setPosition(p.x, p.y + lift, p.z));
      }
      beads.count = k; beads.instanceMatrix.needsUpdate = true;
    });
  }

  /** A landing: a splash on water, a puff of dust on the ground, for a second after (decoration; it moves nothing). */
  function burst(e) {
    const wet = /water|sea|river|pond|lake|well/.test(String(e.on || '')), n = wet ? 26 : 16, b = byKey[e.body];
    if (!wet && plan.room?.home) return;   // (a swept floor: no dust to fly)
    const big = clamp((b?.size?.r || 0.3) * (b?.family === 'car' ? 1.4 : 2.5), plan.stand ? 0.06 : 0.25, 3), rr = P.rng(5);
    const geo = new THREE.SphereGeometry(1, 8, 6), mat = std({ color: wet ? 0xf2f7fa : 0xb59d7c, roughness: 1, transparent: true, opacity: 0.8, depthWrite: false });
    const parts = new THREE.InstancedMesh(geo, mat, n); parts.castShadow = false; c.add(parts);
    const dirs = Array.from({ length: n }, () => { const a = rr() * TAU, up = wet ? 2.5 + rr() * 4 : 0.4 + rr() * 1.2, out = wet ? 0.8 + rr() * 1.6 : 0.8 + rr() * 1.4; return [Math.cos(a) * out, up, Math.sin(a) * out, 0.5 + rr() * 0.7]; });
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();
    const ring = mesh(new THREE.RingGeometry(0.8, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: wet ? 0xffffff : 0xd8c6a8, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }), false);
    c.add(ring);
    c.live((t) => {
      const age = t - e.t, on = age >= 0 && age < 1.3;
      parts.visible = ring.visible = on; if (!on) return;
      const scale = Math.sqrt(big);
      dirs.forEach(([dx, up, dz, s], i) => {
        const x = e.p[0] + dx * age * scale, z = (e.p[2] || 0) + dz * age * scale, y = e.p[1] + (wet ? up * age - 4.9 * age * age : up * age * 0.6) * scale;
        const k = (wet ? 0.07 : 0.18 + age * 0.5) * s * scale;
        M4.compose(V.set(x, Math.max(e.p[1], y), z), Q, S.set(k, k, k)); parts.setMatrixAt(i, M4);
      });
      parts.instanceMatrix.needsUpdate = true; mat.opacity = 0.85 * (1 - age / 1.3);
      ring.position.set(e.p[0], e.p[1] + 0.03, e.p[2] || 0); ring.scale.setScalar(big * (0.6 + age * 2.4)); ring.material.opacity = 0.7 * (1 - age / 1.3);
    });
  }

  /* ── the country ──────────────────────────────────────────────────────────── */
  function dress() {
    const F = plan.frame || { x0: plan.box.xLo, x1: plan.box.xHi, y0: 0, y1: plan.box.yHi, z0: -1, z1: 1 }, fw = Math.max(F.x1 - F.x0, 4), cx = (F.x0 + F.x1) / 2, r = plan.cam?.r || fw;
    const k = plan.kind, R = SC.R;
    const hillC = new THREE.Color(0x5d7186);   // far hills: blue-grey, and then into the haze
    if (k === 'lab') { if (plan.indoor && !plan.room?.home) room(); return; }
    if (k === 'air') {
      // (the river, the lanes and the village where the parcel comes down, so they are in the picture with it)
      const land = (plan.landings || [])[0], lx = land ? land.p[0] : cx;
      // (over the sea: the sea to the horizon, white horses on it, a lifeboat on its way and the coast far off)
      if ((plan.shapes || []).length && plan.shapes.every((s) => s.piece === 'water')) {
        const wm = mesh(new THREE.PlaneGeometry(9000, 9000), water(), false); wm.rotation.x = -Math.PI / 2; wm.position.set(cx, 0.02, 0); c.add(wm);
        const caps = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false }), 900), M = new THREE.Matrix4(); for (let i = 0; i < 900; i++) { const q = 1.5 + 4 * SC.rnd(), d = 20 + 800 * SC.rnd() ** 1.6, a = SC.rnd() * Math.PI * 2; M.makeScale(q, 1, q); M.setPosition(lx + d * Math.cos(a), 0.06, d * Math.sin(a)); caps.setMatrixAt(i, M); } c.add(caps);
        const bt = riverBoat(THREE, { color: 0xd8572a }), bg = group(bt.o || bt); bg.position.set(lx + 26, 0, -34); bg.rotation.y = 2.6; bg.scale.setScalar(1.4); c.add(bg);
        for (let i = 0; i < 9; i++) { const h = mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), std({ color: 0x7f9a7c, roughness: 1 }), false); h.scale.set(150 + 90 * SC.rnd(), 26 + 26 * SC.rnd(), 90); h.position.set(lx - 760 + i * 190, 0, -1250 - 90 * SC.rnd()); c.add(h); }
        return;
      }
      c.add(SC.farmland({ x0: F.x0 - 2400, x1: F.x1 + 2400, z0: -3600, z1: 1400, cell: 110, river: { z: -170, amp: 70, w: 22 },
        lanes: [{ z: 40, amp: 35, ph: 0.6, w: 6 }, { pts: [[lx + 90, 900], [lx + 160, 300], [lx + 120, 0], [lx + 230, -250], [lx + 210, -700], [lx + 300, -1500]], w: 5 }],
        village: { x: lx + 175, z: 110, r: 110, n: 46 } }));
      // (no far hills: from the air, past the fog, they hung in the sky as a grey slab)
      return;
    }
    if (plan.land) {
      // a mountainside: pines on it behind and below, ridges against the sky
      const trees = [];
      const wide = Math.max(fw * 2.2, 120);
      // (nothing grows in a river the course jumps: its bed is open water from bank to bank)
      const wet = (x) => (plan.shapes || []).some((s) => s.piece === 'gap' && /river|stream|brook|canal|ditch/.test(s.is || '') && x > s.from[0] - 2.5 && x < s.from[0] + s.length + 2.5);
      for (const [x, z] of clumps(220, { x0: cx - 1.4 * wide, x1: cx + 1.4 * wide, z0: -160, z1: -21, k: 14, spread: 0.06, seed: 41 })) {
        const y = landY(x, z);
        if (Math.abs(along(plan.land.pts, x + 2) - along(plan.land.pts, x - 2)) > 4 * 1.6 || wet(x)) continue;   // (not on a face, nor in the river)
        trees.push({ x, y: y - 0.3, z, h: R(7, 16) });
      }
      // pines along the run, just behind its net, in clumps: the run reads against them
      for (const [x, z] of clumps(44, { x0: F.x0 - 30, x1: F.x1 + 30, z0: -56, z1: -21, k: 9, spread: 0.05, seed: 47 })) { const y = landY(x, z); if (Math.abs(along(plan.land.pts, x + 2) - along(plan.land.pts, x - 2)) > 6.4 || wet(x)) continue; trees.push({ x, y: y - 0.3, z, h: R(6, 11) }); }
      c.add(SC.conifers(trees));
      if (plan.snow) fence(F);   // (a net and marker poles are a ski run's; a grassy hill has neither)
      // on the near side of the run, below its line: rocks through the snow, capped with it, and dwarf scrub
      const near = [], scrub = [];
      for (let i = 0; i < 70; i++) { const x = lerp(F.x0 - 30, F.x1 + 30, SC.rnd()), z = R(5, 22), y = landY(x, z), line = along(plan.land.pts, x); if (y > line - 0.6) continue; near.push({ x, y: y - 0.15, z, s: R(0.35, 1.3), sink: 0.35 }); }
      for (let i = 0; i < 160; i++) { const x = lerp(F.x0 - 30, F.x1 + 30, SC.rnd()), z = R(4.5, 20), y = landY(x, z); if (y > along(plan.land.pts, x) - 0.5) continue; scrub.push({ x, y, z, s: R(0.3, 0.6) }); }
      // (on a piste no grass: rocks only, and fewer, off to the side of the run)
      if (plan.snow) near.length = 0;   // (a groomed piste has no boulders on it, nor their shadows)
      else c.add(SC.rocks(near, 0x8a8a8c), SC.tufts(scrub));
      // a soft shadow round each rock where it sits in the snow, laid on the slope, so the rocks sit in it and do not float
      // (laid on the made snow where a ray finds it — the mesh between its rows is not the smooth line, and a patch set
      // by the formula lay under it, unseen — tilted to its face and thrown a little away from the sun)
      const sd = c.K?.dir || [-1.35, 1.1, -0.3], sl = Math.hypot(sd[0], sd[2]) || 1;
      for (const q of near) {
        const ox = (-sd[0] / sl) * q.s * 0.45, oz = (-sd[2] / sl) * q.s * 0.45, hit = onLand(q.x + ox, q.z + oz); if (!hit) continue;
        const sh = SC.contact(q.s * 1.25); sh.position.set(q.x + ox, hit.y, q.z + oz).addScaledVector(hit.n, 0.04);
        sh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), hit.n); sh.material.opacity = 0.75; sh.material.color.set(0x34508a); c.add(sh);
      }
      // ski tracks across the foreground: pairs of grooves in the snow, wandering, each a ribbon laid on the made snow
      if (plan.snow) { const tm = new THREE.MeshBasicMaterial({ color: 0x8ea6d0, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5 }), rT = P.rng(31);
        for (let k = 0; k < 4; k++) {
          const z0 = 5.5 + k * 3.6 + rT() * 2, A = 1 + rT() * 2.5, ph = rT() * TAU, wl = 14 + rT() * 16, xa = F.x0 - 25, xb = F.x1 + 25;
          for (const off of [-0.11, 0.11]) {
            const pos = [], idx = [];
            for (let x = xa; x <= xb; x += 0.6) {
              const zc = z0 + A * Math.sin((x / wl) * TAU + ph), dz = (A * TAU / wl) * Math.cos((x / wl) * TAU + ph), nl = Math.hypot(1, dz), nx = -dz / nl, nz = 1 / nl;
              const pa = [x + nx * (off - 0.035), zc + nz * (off - 0.035)], pb = [x + nx * (off + 0.035), zc + nz * (off + 0.035)], ha = onLand(pa[0], pa[1]), hb = onLand(pb[0], pb[1]);
              if (!ha || !hb || ha.y > along(plan.land.pts, x) - 0.4) { if (pos.length % 6) pos.length -= pos.length % 6; continue; }
              const i0 = pos.length / 3; pos.push(pa[0], ha.y + 0.02, pa[1], pb[0], hb.y + 0.02, pb[1]);
              if (i0 >= 2) idx.push(i0 - 2, i0, i0 - 1, i0 - 1, i0, i0 + 1);
            }
            if (idx.length) { const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tg.setIndex(idx); const tk = new THREE.Mesh(tg, tm); tk.renderOrder = 1; c.add(tk); }
          }
        } }
      // (no young spruce on the near side: on a groomed piste they read as trees in the middle of the run)
      if (!plan.snow) { const yt = []; for (let i = 0; i < 40; i++) { const x = lerp(F.x0 - 20, F.x1 + 20, SC.rnd()), z = R(9, 26), y = landY(x, z); if (y > along(plan.land.pts, x) - 1.2 || wet(x)) continue; yt.push({ x, y: y - 0.2, z, h: R(1.2, 2.6) }); }
        if (yt.length) c.add(SC.conifers(yt)); }
      if (!plan.snow && plan.hillRoad) hillRoad();
      const ref = along(plan.land.pts, cx);
      // (the ridges stand from well below the lowest of the land, so the sky never shows under them where it falls away)
      const yLow = Math.min(0, ...plan.land.pts.map((q) => q[1])) - 400;
      c.add(SC.ridge({ x0: cx - 6000, x1: cx + 6000, z: -2600, y0: yLow, h: ref + 650 - yLow, color: new THREE.Color(0x7487a6).lerp(HAZE, 0.3), haze: HAZE, peaks: 7, snowline: ref + 380, seedR: 3 }));
      c.add(SC.ridge({ x0: cx - 5000, x1: cx + 5000, z: -1500, y0: yLow, h: ref + 260 - yLow, color: new THREE.Color(0x3e5458).lerp(HAZE, 0.16), haze: HAZE, peaks: 10, snowline: ref + 230, seedR: 7 }));
      return;
    }
    const top = plan.hasWell ? plan.shapes.find((q) => q.piece === 'well').from[1] : cliff0 ? cliff0.edge[1] : 0;
    const zFront = (F.z1 || 1) + 2.2;
    const cam = plan.cam?.pos || [cx, top + 2, r], look = plan.cam?.look || [cx, top + 1, 0], camZ = cam[2], camY = cam[1], ty = Math.tan(((plan.cam?.fov || 40) * Math.PI) / 360);
    if (plan.place) { place(plan.place, { c, SC, std, mesh, plan, cx, fw, cam }); return; }
    if (/\b(?:trapeze|circus|big top)\b/.test(plan.words || '') && (plan.links || []).some((l) => l.tree)) return;   // (under the big top: nothing grows there)
    // the place a vehicle is in: a road's kerbs, footway, mown verges and hedge; a railway's cess, fences and poles;
    // a bus in its lay-by. Bands of it are kept clear of the wild undergrowth (it is mown)
    const bare = verges(F);
    const inBare = (z) => bare.some(([a, b]) => z > a && z < b);
    // the floor under the action: grass worn in patches, earth and clover, fading out at its rim
    if (!plan.waterLow && !cliff0 && !bare.length && !plan.snow) c.add(SC.floor({ x: cx, z: plan.hasWell ? -6 : -1.5, rx: Math.max(14, fw * 0.75), rz: plan.hasWell ? 9 : Math.max(10, Math.min(r * 0.45, 26)), y: top }));
    // the grass is not one even green: patches of it lusher, drier, worn to earth and clover, here and there
    if (!plan.waterLow && !plan.hasWell && !fin(bare.farm) && !plan.snow) {
      const rp = P.rng(57), tints = [0x7f9a5c, 0xd6cc8e, 0xa7b878, 0x8a9e60, 0xc9b98a];
      for (let i = 0; i < 22; i++) {
        const x = cx + (rp() - 0.5) * (fw + 40) * 1.6, z = lerp(-Math.min(60, r * 1.4), Math.min(camZ - 8, 14), rp()), rx = 2.5 + rp() * 7, rz = rx * (0.4 + rp() * 0.5);
        if (inBare(z - rz) || inBare(z + rz) || inBare(z) || (cliff0 && x > cliff0.edge[0] - rx - 2)) continue;
        const pm = SC.floor({ x, z, rx, rz, y: top, tint: tints[i % tints.length] }); pm.rotation.y = rp() * Math.PI; c.add(pm);
      }
    }
    // (on a clifftop nothing is laid past its edge, which bends back towards the land, nor past its near end: it hung in
    // the air there, a flight of stones over the sea)
    const offCliff = (x, z) => !!cliff0 && (z > cliffEnd(cliff0.edge[1]) - 8 || x > cliff0.edge[0] + coastBend(z) - 1.4 - 6 * smooth(6, 24, Math.abs(z)));
    // in front: undergrowth from just in front of the motion's plane to past the foot of the picture, across all of
    // the picture's width wherever the camera goes along the motion — grass, ferns, flowers, a stone or two — each kept
    // under the line from the camera to the ground the motion is on, so none of it stands in front of the motion
    if (!plan.hasWell && !plan.waterLow && !plan.snow && camZ > zFront + 1) {
      const fx = look[0] - cam[0], fy = look[1] - camY, fz = look[2] - camZ, fl = Math.hypot(fx, fy, fz) || 1, hz = Math.hypot(fx, fz) / fl;
      const dip = Math.asin(clamp(-fy / fl, -0.99, 0.99)) + Math.atan(ty), cz = fz / fl / (hz || 1);
      const reachD = dip > 0.02 ? (camY - top) / Math.tan(dip) : 40;   // (how far off, along the ground, the picture's foot is)
      const z1 = clamp(camZ + cz * reachD - 1.5, zFront + 3, camZ - 0.8), tx = ty * 1.8;
      const xa = Math.min(F.x0, plan.box.xLo) - 6, xb = Math.max(F.x1, plan.box.xHi) + 6;
      const list = [], st = [], area = (xb - xa + (camZ - zFront) * tx * 2) * (z1 - zFront), n = clamp(Math.round(area * 1.7), 240, 2400);
      for (let i = 0; i < n; i++) {
        const z = lerp(zFront, z1, Math.pow(SC.rnd(), 0.8)), d = Math.max(camZ - z, 0.5);
        const x = lerp(xa - d * tx, xb + d * tx, SC.rnd());
        // (in drifts and clearings, not an even sprinkle: thick where a slow noise is high, none where it is low)
        if (inBare(z) || SC.rnd() > smooth(0.38, 0.62, noise2(x * 0.16 + 3.1, z * 0.21 + 7.7))) continue;
        if (onCliffRoad(x, z) || offCliff(x, z)) continue;
        const sight = top + (camY - top) * (1 - d / Math.max(camZ - zFront + 2, 1)), room = (sight - top) * 0.6;
        const s = Math.min(R(0.3, 0.7) * clamp(d / 7, 0.7, 1.6) * (plan.rails ? 0.6 : 1), room, 1.0);   // (by a railway the lineside is grazed short: low tufts, not a jungle in the foreground)
        if (s < 0.12) continue;
        list.push({ x, y: top, z, s });
      }
      for (let i = 0; i < (fin(bare.farm) ? 0 : Math.round(n / 40)); i++) { const z = lerp(zFront + 1, z1, SC.rnd()), d = camZ - z, x = lerp(xa - d * tx, xb + d * tx, SC.rnd()); if (onCliffRoad(x, z) || offCliff(x, z)) continue; st.push({ x, y: top, z, s: R(0.12, 0.35) * clamp(d / 6, 0.6, 2) }); }
      if (!plan.bridge && !things.some((b) => b.family === 'lift')) c.add(SC.undergrowth(list, { verge: !!(plan.road || plan.rails) }), SC.rocks(st));   // (none on a river under a bridge)
    }
    // behind: trees, close enough to read, back from the motion; bushes and undergrowth at their feet
    const trees = [], low = [], bush = [];
    const back = cliff0 ? 16 : plan.hasWell ? 26 : Math.max(14 + fw * 0.08, Math.min(r * 1.3, 60), plan.road?.kind === 'motorway' ? 40 : 0), xr = (fw * 0.9 + 30) * 1.6;
    // by a road or a railway: farmland behind the far hedge — fields in their crops, hedgerows between them, an oak in
    // the hedgerow now and then — not a park; anywhere else, trees in clumps
    const farm = fin(bare.farm) ? bare.farm : null;
    if (farm != null) farmland(farm, cx, top);
    // in clumps, as trees stand, a copse here and a pair there, a few bushes at their feet
    // (on a sea cliff none: a clifftop is turf and gorse, wind-cut, not a park — js/render/course3d.js cliff)
    if (farm == null && !(k === 'coast' && cliff0)) for (const [x, z] of clumps(56, { x0: cx - xr, x1: cx + xr, z0: -(back + 34 + fw * 0.5), z1: -back, k: 8, spread: 0.07, seed: 43 })) {
      if (cliff0 && (x > cliff0.edge[0] - 8 || offCliff(x + 6, z))) continue;
      if ((plan.cranes || []).some((q) => x > q.xm - q.counter - 6 && x < q.pivot[0] + 6 && z > -40)) continue;   // (nothing in front of or behind the crane's own shape)
      if (SC.rnd() < 0.45 && !inBare(z + 3)) bush.push({ x: x + R(-3, 3), y: top, z: z + R(1.5, 4), h: R(1.6, 3.2) });
      trees.push({ x, y: top, z, h: R(8, 15) });
    }
    const nLow = clamp(Math.round((fw + 24) * 2 * Math.min(back + 6, 36) * 0.22), 140, 900);
    for (let i = 0; i < (farm == null ? nLow : 0); i++) { const z = -R(2.5, Math.min(back + 6, 36)), x = cx + R(-1, 1) * (fw + 24); if (offCliff(x, z)) continue; if (onCliffRoad(x, z)) continue; if (plan.hasWell && Math.abs(x - cx) < 3.5 && z > -4) continue; if (inBare(z) || (bare.length && z > -2.5 - 9)) continue; low.push({ x, y: top, z, s: R(0.3, 0.7) }); }
    if (things.some((b) => b.family === 'lift')) { low.length = 0; bush.length = 0; }   // (at the foot of an office block a paved forecourt, not a meadow)
    if (plan.waterLow && !cliff0) { trees.length = 0; bush.length = 0; low.length = 0; }   // (open water: nothing grows on it)
    if (plan.bridge) { const dry = (q) => q.z < -34 || q.z > 36; trees.splice(0, trees.length, ...trees.filter(dry)); bush.splice(0, bush.length, ...bush.filter(dry)); low.length = 0; }   // (the river under a bridge is open water)
    if (plan.snow) { c.add(SC.conifers(trees)); trees.length = 0; bush.length = 0; low.length = 0; }   // (snow lies: firs, and no grass)
    c.add(SC.broadleaf(trees), SC.broadleaf(bush), SC.undergrowth(low, { verge: !!(plan.road || plan.rails) }));
    // the horizon: a treeline two rings deep, and hills beyond it lost in the haze
    // (round an airfield, beyond the whole of the runway and its terminal)
    const RW = plan.road?.kind === 'runway' ? plan.road : null;
    // (a run longer than the country is wide: the horizon goes along with whoever is running, as a horizon does)
    const far0 = Math.max(240, r * 3.4, (plan.backFar || 0) * 2.6), goer = !RW && things.length && things.reduce((a, b) => { const d = (q) => Math.abs(q.pos(q.tEnd ?? plan.tMax).x - q.pos(0).x); return d(b) > d(a) ? b : a; }), roams = goer && [0, 1].some((u) => Math.abs(goer.pos(u * plan.tMax).x - cx) > far0 * 0.5), rim = roams ? new THREE.Group() : c; if (roams) { c.add(rim); c.live((t) => { rim.position.x = goer.pos(clamp(t, 0, plan.tMax)).x - cx; }); }
    if (RW) c.add(SC.treeline({ cx: RW.th + RW.rw.length / 2, cz: 0, r: RW.rw.length * 0.6 + 700, h: 22, color: new THREE.Color(0x2c432c).lerp(HAZE, 0.3), haze: HAZE, round: true }));
    else if (!plan.waterLow) rim.add(SC.treeline({ cx, cz: 0, r: far0, h: Math.max(18, r * 0.24), color: new THREE.Color(0x2c432c).lerp(HAZE, 0.3), haze: HAZE }));
    const zr = -Math.max(plan.waterLow ? 2600 : 1600, r * 18);
    // (not round an airfield: it is flat country, its horizon the treeline all the way round — a ridge's end shows,
    // looking down a runway, as a grey slab hanging in the sky)
    if (!RW) rim.add(SC.ridge({ x0: cx - 6000, x1: cx + 6000, z: zr, y0: top * 0.5 - 4, h: -zr * (plan.waterLow ? 0.03 : 0.05), color: hillC.clone().lerp(HAZE, plan.waterLow ? 0.62 : 0.5), haze: HAZE, peaks: 8, seedR: 4 }));
  }

  /** Farmland from z0 back to the horizon: fields of a few hectares each in their crops — ploughland, stubble, a
      green crop in rows, pasture, now and then rape in flower — each its own rows turned its own way, hedgerows along
      every boundary, an oak standing out of them here and there. Flat, on the ground at y. */
  function farmland(z0, cx, y = 0) {
    const rf = P.rng(97), x0 = cx - 700, x1 = cx + 700, zEnd = z0 - 520;
    const crop = (name, base, row, gap, speck) => painted(`scene3d-field-${name}`, 128, 128, (g, w, h) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h); let sd = 5; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 700; i++) { g.fillStyle = speck[i % speck.length]; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
      if (row) for (let x = 0; x < w; x += gap) { g.fillStyle = row; g.fillRect(x, 0, gap * 0.45, h); }
    });
    const kinds = [
      { t: crop('plough', '#7b5b3e', 'rgba(52,36,24,0.55)', 8, ['rgba(150,120,90,0.35)', 'rgba(40,28,20,0.3)']), rx: 1.6, tint: [0.4, 0.3, 0.22] },
      { t: crop('stubble', '#c8b273', 'rgba(150,128,70,0.5)', 6, ['rgba(230,215,160,0.4)', 'rgba(120,100,60,0.3)']), rx: 1.2, tint: [0.72, 0.64, 0.42] },
      { t: crop('green', '#7b6a48', 'rgba(104,150,58,0.95)', 8, ['rgba(90,70,50,0.3)']), rx: 1.6, tint: [0.42, 0.52, 0.3] },
      { t: crop('pasture', '#6f9447', null, 8, ['rgba(140,170,90,0.35)', 'rgba(60,90,40,0.35)', 'rgba(200,200,150,0.2)']), rx: 3, tint: [0.42, 0.56, 0.3] },
      { t: crop('pasture2', '#86a35a', null, 8, ['rgba(160,180,100,0.35)', 'rgba(80,110,50,0.3)']), rx: 3, tint: [0.5, 0.6, 0.34] },
      { t: crop('rape', '#d9c63c', 'rgba(150,160,50,0.35)', 7, ['rgba(250,235,90,0.5)', 'rgba(120,140,40,0.3)']), rx: 1.6, tint: [0.78, 0.72, 0.3] },
    ];
    const pick = [0, 1, 2, 3, 4, 0, 1, 3, 2, 4, 5, 3];
    const lumps = [], oaks = [];
    const hedgeLine = (ax, az, bx, bz) => {
      const L = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.round(L / 1.6));
      for (let i = 0; i <= n; i++) { const u = i / n, x = lerp(ax, bx, u), z = lerp(az, bz, u); if (x < x0 || x > x1) continue; lumps.push([x + (rf() - 0.5) * 0.8, z + (rf() - 0.5) * 0.8, 1.1 + rf() * 0.7]); }
      for (let d = 15 + rf() * 40; d < L; d += 45 + rf() * 90) { const u = d / L; oaks.push({ x: lerp(ax, bx, u), y, z: lerp(az, bz, u), h: R(9, 15) }); }
    };
    const R = SC.R;
    // rows of fields, each row cut across into fields of its own widths
    let za = z0;
    const zs = [za]; while (za > zEnd) { za -= 45 + rf() * 70; zs.push(za); }
    for (let j = 0; j < zs.length - 1; j++) {
      const zn = zs[j], zf = zs[j + 1];
      let xa = x0 - rf() * 60;
      const xs = [xa]; while (xa < x1) { xa += 60 + rf() * 110; xs.push(xa); }
      for (let i = 0; i < xs.length - 1; i++) {
        const k = kinds[pick[(i * 7 + j * 5 + 3) % pick.length]], w = xs[i + 1] - xs[i], d = zn - zf;
        const t = k.t ? tiled(k.t, k.rx * w / 8, k.rx * d / 8) : null;
        if (t) { t.center.set(0.5, 0.5); t.rotation = (i + j) % 2 ? Math.PI / 2 : 0; }
        // (a field is not one flat colour seen from the road: broad patches across it — wetter, richer, grazed, thin —
        // and its headland darker and rougher along the hedges, where the machines turn)
        const st = j === 0 ? 2.5 : j === 1 ? 6 : 16, pg = new THREE.PlaneGeometry(w, d, Math.max(2, Math.round(w / st)), Math.max(2, Math.round(d / st))),   /* (fine only in the near row: further back a field is a few pixels deep) */ pp = pg.attributes.position, pc = [], fx = (xs[i] + xs[i + 1]) / 2, fz = (zn + zf) / 2;
        for (let v = 0; v < pp.count; v++) {
          const X = fx + pp.getX(v), Z = fz - pp.getY(v), edge = Math.min(X - xs[i], xs[i + 1] - X, zn - Z, Z - zf);
          const stripe = k.rx === 3 ? 1 + 0.08 * Math.sign(Math.sin(((i + j) % 2 ? X : Z) * 0.55)) : 1;   // (pasture cut for hay: the mower's stripes)
          const k2 = (0.7 + 0.55 * noise2(X * 0.03 + j * 5, Z * 0.03 + i * 3)) * (0.9 + 0.2 * noise2(X * 0.12, Z * 0.12)) * stripe * (1 - 0.22 * (1 - smooth(1, 6, edge)));
          pc.push(k2, k2, k2 * 0.97);
        }
        pg.setAttribute('color', new THREE.Float32BufferAttribute(pc, 3));
        const m = mesh(pg, tintPeek(std({ map: t, color: night ? 0x5e6a78 : 0xffffff, vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), k.tint), false);
        m.rotation.x = -Math.PI / 2; m.position.set(fx, y + 0.01, fz); m.receiveShadow = true; c.add(m);
        hedgeLine(xs[i + 1], zn, xs[i + 1], zf);
      }
      hedgeLine(x0, zf, x1, zf);
    }
    const geo = new THREE.IcosahedronGeometry(1, 1), hm = new THREE.InstancedMesh(geo, std({ map: texOf('grass', 0.5, 0.5), color: night ? 0x5e6a78 : 0xffffff, roughness: 0.95, flatShading: true }), lumps.length);   // (the fields and their hedges as dark at night as the grass round them)
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), Sx = new THREE.Vector3(), C = new THREE.Color();
    lumps.forEach(([x, z, r], i) => { E.set(rf() * 3, rf() * 3, rf() * 3); hm.setMatrixAt(i, M4.compose(V.set(x, y + r * 0.7, z), Q.setFromEuler(E), Sx.set(r * 1.2, r, r))); C.setHSL(0.27 + rf() * 0.05, 0.42 + rf() * 0.15, 0.2 + rf() * 0.08); hm.setColorAt(i, C); });
    hm.receiveShadow = true; hm.userData.lod = { geo: lumpFar(THREE), at: 90 }; c.add(hm);
    if (oaks.length) c.add(SC.broadleaf(oaks.filter((o) => o.z < z0 - 20 || o.x < cx - 60 || o.x > cx + 60)));
  }

  /** The place a vehicle is in, so it is not parked on a lawn: returns the bands of z kept clear of wild undergrowth.
      A road: kerbs, a paved footway on the near side, mown verges striped by the mower, a hedge with its trees behind
      the far verge, a pillar box and a fingerpost. A railway: the cess, mown strips, a post-and-wire fence each side,
      telegraph poles. A parked bus: a lay-by off a road behind it, its kerb, a footway and a bus-stop flag. */
  function verges(F) {
    const bare = [], bus = (plan.shapes || []).find((q) => q.piece === 'box' && obstacleOf(q.is).how === 'bus');
    if (!plan.road && !plan.rails && !bus) return bare;
    const xa = Math.min(F.x0, plan.box.xLo) - 120, xb = Math.max(F.x1, plan.box.xHi) + 120, L = xb - xa, xm = (xa + xb) / 2;
    const mownT = painted('scene3d-mown', 256, 64, (g, w, h) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#7fa458' : '#7a9f54'; g.fillRect((i * w) / 4, 0, w / 4, h); } for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${40 + Math.random() * 60},${90 + Math.random() * 60},${30 + Math.random() * 30},0.35)`; g.fillRect(Math.random() * w, Math.random() * h, 1, 2 + Math.random() * 2); } });
    const paveT = painted('scene3d-paving', 256, 256, (g, w, h) => { g.fillStyle = '#b9b5ad'; g.fillRect(0, 0, w, h); for (let k = 0; k < 600; k++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '60,55,50'},0.08)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.strokeStyle = 'rgba(70,66,60,0.55)'; g.lineWidth = 2; for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(0, (i * h) / 2); g.lineTo(w, (i * h) / 2); g.stroke(); g.beginPath(); g.moveTo((i * w) / 2, 0); g.lineTo((i * w) / 2, h); g.stroke(); } });
    const strip = (z0, z1, mat, y = 0.006, off = -1, x0 = xa, x1 = xb) => { const m = mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), mat, false); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; c.add(m); bare.push([z0, z1]); return m; };
    const mown = (z0, z1, x0 = xa, x1 = xb) => { const t = mownT ? tiled(mownT, (x1 - x0) / 4.8, 1) : null; if (t) t.rotation = 0; return strip(z0, z1, tintPeek(std({ map: t, color: 0xffffff, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), [0.47, 0.64, 0.33]), 0.006, -1, x0, x1); };
    const kerb = (z, x0 = xa, x1 = xb) => c.add(at(rbox(x1 - x0, 0.1, 0.16, 0.02, matt(0xbdb8ae, { roughness: 0.9 })), (x0 + x1) / 2, 0.05, z));
    const footway = (z0, z1, x0 = xa, x1 = xb) => strip(z0, z1, tintPeek(std({ map: paveT ? tiled(paveT, (x1 - x0) / 1.2, (z1 - z0) / 1.2) : null, color: 0xffffff, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), [0.7, 0.69, 0.66]), 0.03, -2, x0, x1);
    const hill = things.some((b) => b.family === 'creature');
    /** A drystone wall: rough stones laid in courses, the top a row of upright coping stones, a lean at its foot. */
    const drystone = (z, x0, x1, gap) => {
      const rr = P.rng(83), geo = new THREE.DodecahedronGeometry(1, 0), parts = [];
      for (let x = x0; x < x1; x += 0.34) {
        if (gap && x > gap[0] && x < gap[1]) continue;
        for (let y = 0.12; y < 1.05; y += 0.2) parts.push([x + (rr() - 0.5) * 0.12, y, z + (rr() - 0.5) * 0.08, 0.2 + rr() * 0.07, 0.11 + rr() * 0.03, 0.27, 0]);
        parts.push([x, 1.18, z, 0.07, 0.18 + rr() * 0.05, 0.25, 1]);   // (the coping, on edge)
      }
      const m = new THREE.InstancedMesh(geo, std({ map: texOf('rock', 0.3, 0.3), color: 0xffffff, roughness: 0.95, flatShading: true }), parts.length), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), Sx = new THREE.Vector3(), C = new THREE.Color();
      parts.forEach(([x, y, zz, a, b, d, cap], i) => { E.set((rr() - 0.5) * 0.3, (rr() - 0.5) * 0.4, cap ? (rr() - 0.5) * 0.5 : (rr() - 0.5) * 0.2); m.setMatrixAt(i, M4.compose(V.set(x, y, zz), Q.setFromEuler(E), Sx.set(a, b, d))); const v = 0.55 + rr() * 0.3; C.setRGB(v, v * 0.97, v * 0.9); m.setColorAt(i, C); });
      m.castShadow = true; m.receiveShadow = true; c.add(m);
      // moss and grass at its foot
      if (SC.tufts) { const tf = []; for (let x = x0; x < x1; x += 0.5) if (!(gap && x > gap[0] && x < gap[1]) && rr() < 0.7) tf.push({ x: x + rr() * 0.4, y: 0, z: z + (rr() < 0.5 ? -0.35 : 0.35), s: 0.25 + rr() * 0.25 }); c.add(SC.tufts(tf)); }
    };
    const hedge = (z, x0 = xa, x1 = xb, gap = null) => {
      if (hill) { drystone(z, x0, x1, gap); return; }
      // the hedge itself: one trimmed body along it — its top a little uneven, its faces in and out, a dark leafy green
      // that is darker low down — and over it, near enough to see, the leaves themselves (the trees' leaf clusters), so
      // it is a hedge and not a row of green polygon balls
      const rh = P.rng(71), runs = [], ts = [];
      { let r0 = x0; for (let x = x0; x <= x1; x += 1) { if (gap && x > gap[0] && x < gap[1]) { if (x - 1 > r0) runs.push([r0, x - 1]); r0 = Infinity; } else if (r0 === Infinity) r0 = x; } if (r0 < x1) runs.push([r0, x1]); }
      const topAt = (x) => 1.85 + 0.28 * (noise2(x * 0.09, z) - 0.5) * 2 + 0.06 * (noise2(x * 0.9, z + 3) - 0.5), faceAt = (x, k) => 0.72 + 0.14 * (noise2(x * 0.21 + k * 9, z) - 0.5) * 2;
      const prof = [[-1, 0], [-1, 0.55], [-0.92, 0.85], [-0.5, 1.0], [0.5, 1.0], [0.92, 0.85], [1, 0.55], [1, 0]];   // (across, up: a section like a loaf, flat on top)
      const pos = [], col = [], idx = [], Cc = new THREE.Color();
      for (const [ra, rb] of runs) {
        const n = Math.max(1, Math.ceil(rb - ra)), base = pos.length / 3;
        for (let i = 0; i <= n; i++) {
          const x = ra + ((rb - ra) * i) / n, T = topAt(x);
          for (const [u, v] of prof) {
            const w = faceAt(x, u < 0 ? 1 : 2) * (v > 0.9 ? 0.85 : 1);
            pos.push(x, v * T, z + u * w);
            Cc.setRGB(0.07, 0.13 + 0.08 * v, 0.045).multiplyScalar(0.8 + 0.4 * noise2(x * 0.7, v * 3 + u)); col.push(Cc.r, Cc.g, Cc.b);
          }
        }
        const k = prof.length;
        for (let i = 0; i < n; i++) for (let j = 0; j < k - 1; j++) { const a2 = base + i * k + j, b2 = a2 + k; idx.push(a2, b2, a2 + 1, a2 + 1, b2, b2 + 1); }
      }
      if (pos.length) {
        const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); hg.setIndex(idx); hg.computeVertexNormals();
        const uv = []; for (let i = 0; i < pos.length; i += 3) uv.push(pos[i] / 1.5, (pos[i + 1] + pos[i + 2]) / 1.5); hg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        const body = mesh(hg, std({ map: texOf('grass', 1, 1), vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })); body.castShadow = true; body.receiveShadow = true; c.add(body);
      }
      // the leaves, where the camera is near enough to see them (out past that the body alone reads as a hedge)
      if (SC.hedgeLeaves) {
        const mid = (F.x0 + F.x1) / 2, reach = Math.max(140, (F.x1 - F.x0) * 1.5), leaves = [];
        for (const [ra, rb] of runs) for (let x = Math.max(ra, mid - reach); x < Math.min(rb, mid + reach); x += 0.3) {
          const T = topAt(x);
          for (const [u, v, sh] of [[-0.95, 0.3 + rh() * 0.5, 0.35], [0.95, 0.3 + rh() * 0.5, 0.35], [-0.6, 0.97, 0.85], [0.6, 0.97, 0.85], [0, 1.0, 1]]) {
            if (rh() < 0.25) continue;
            const w = faceAt(x, u < 0 ? 1 : 2);
            leaves.push({ x: x + (rh() - 0.5) * 0.3, y: v * T + (rh() - 0.5) * 0.15, z: z + u * w + (rh() - 0.5) * 0.12, s: 0.45 + rh() * 0.3, sh: sh * (0.75 + 0.5 * rh()) * (0.6 + 0.4 * v) });
          }
        }
        if (leaves.length) c.add(SC.hedgeLeaves(leaves));
      }
      // hedgerow trees standing out of it, now and then — never in the picture's middle, where they would stand over the motion
      for (let x = x0 + SC.R(10, 30); x < x1; x += SC.R(30, 60)) if (x < F.x0 - 8 || x > F.x1 + 8) ts.push({ x, y: 0, z: z - 0.4, h: SC.R(9, 13) });
      if (ts.length) c.add(SC.broadleaf(ts));
      if (gap) {   // a five-bar field gate in the gap, hung on its posts
        const gw = std({ color: 0xd9d2c4, roughness: 0.8 }), gx = (gap[0] + gap[1]) / 2, w = gap[1] - gap[0] - 0.4;
        for (const sx of [-1, 1]) c.add(at(rbox(0.16, 1.5, 0.16, 0.02, planks(0.2, 1, 0x8a6a4a)), gx + (sx * (w + 0.2)) / 2, 0.75, z));
        for (let k = 0; k < 5; k++) c.add(at(rbox(w, 0.08, 0.04, 0.01, gw), gx, 0.25 + k * 0.24, z));
        const br = rbox(Math.hypot(w, 0.96), 0.08, 0.04, 0.01, gw); br.position.set(gx, 0.73, z + 0.03); br.rotation.z = Math.atan2(0.96, w); c.add(br);
      }
    };
    const wireFence = (z) => {
      const post = planks(0.2, 1, 0x7d6448), wireM = std({ color: 0x9a9a98, metalness: 0.6, roughness: 0.5 });
      for (let x = Math.ceil(xa / 3) * 3; x < xb; x += 3) c.add(at(rbox(0.1, 1.2, 0.1, 0.01, post), x, 0.6, z));
      for (const y of [0.35, 0.7, 1.05]) c.add(at(mesh(new THREE.CylinderGeometry(0.006, 0.006, L, 4).rotateZ(Math.PI / 2), wireM, false), xm, y, z));
    };
    if (bus) {
      // a lay-by: the road behind, the bay the bus stands in, its kerb, the footway and the stop
      // (with something standing on the verge behind the bus — a goat on its rock — the bay starts just behind it, and
      // steeply: the rock stands on the grass, not on the bay's tarmac)
      const behind = things.some((b) => b.family === 'creature' && b.pos(b.t0).x < bus.from[0]), rr = behind ? 0.8 : 3;
      const zr = -5.6, bx0 = bus.from[0] - (behind ? 0.5 : 2), bx1 = bus.from[0] + bus.length + 2.5;
      c.add(road(xa, xb, zr)); bare.push([zr - 4.2, zr + 3.6]);
      const tm = tintPeek(std({ map: tiledP(PT.tarmac(), (bx1 - bx0) / 24, 1), color: 0xffffff, roughness: 0.86, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), [0.06, 0.065, 0.07]);
      const bay = new THREE.Shape(); bay.moveTo(bx0 - rr, -2); bay.lineTo(bx1 + 3, -2); bay.lineTo(bx1, 1.7); bay.lineTo(bx0, 1.7); bay.closePath();
      // (seen from both sides: its face was turned down, the bay went unseen and the bus stood on grass)
      const bg = new THREE.ShapeGeometry(bay); bg.rotateX(Math.PI / 2);
      const bm = mesh(bg, tm, false); bm.position.y = 0.03; c.add(bm); bare.push([-2, 1.7]);
      kerb(1.78, bx0, bx1);
      footway(1.86, 3.4, bx0 - 6, bx1 + 6); kerb(3.45, bx0 - 6, bx1 + 6);
      // (the verge either side of the bay, never under it: the bus stands on the tarmac)
      mown(-1.95, 1.8, xa, bx0 - rr); mown(-1.95, 1.8, bx1 + 3, xb); mown(3.4, 5.2); mown(zr - 3.6 - 3.2, zr - 3.6);
      hedge(zr - 7.4, xa, xb, [bx0 + 4, bx0 + 8]); bare.farm = zr - 8.4;
      // the stop: a pole and its flag (a white plate, a bus drawn on it), a bin
      const pole = std({ color: 0x3d4248, metalness: 0.5, roughness: 0.5 }), sx = bx1 - 0.6;
      c.add(at(mesh(new THREE.CylinderGeometry(0.045, 0.05, 2.8, 10), pole), sx, 1.4, 2.25));
      const flagT = painted('scene3d-busflag', 128, 96, (g, w, h) => { g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8302c'; g.beginPath(); g.arc(w / 2, h * 0.42, h * 0.32, 0, TAU); g.fill(); g.fillStyle = '#f4f2ec'; g.fillRect(w * 0.31, h * 0.32, w * 0.38, h * 0.18); g.fillStyle = '#1d2a4a'; g.fillRect(0, h * 0.82, w, h * 0.18); });
      const flag = mesh(new THREE.BoxGeometry(0.03, 0.42, 0.56), tintPeek(std({ map: flagT, color: 0xffffff, roughness: 0.5 }), [0.9, 0.85, 0.82]), false); flag.position.set(sx, 2.45, 2.25 + 0.3); c.add(flag);
      c.add(at(mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.75, 14), std({ color: 0x2b3a2e, roughness: 0.6 })), sx + 1.4, 0.375, 2.9));
      return bare;
    }
    if (plan.road?.kind === 'motorway') {
      // the verges of a motorway: mown grass beyond each crash barrier, a cutting's bank rising behind the near one, a
      // post-and-rail boundary fence along the far one; nothing wild grows between the two
      const O = mwBack ? { far: -MW.near, near: -MW.far } : MW;   // (turned end for end: its far edge is where the other carriageway's was)
      mown(O.near + 0.3, O.near + 4); mown(O.far - 4, O.far - 0.3); bare.push([O.far - 12, O.near + 6]);
      const post = planks(0.2, 1, 0x7d6448), rail = planks(2, 0.2, 0x8a6e50);
      for (let x = Math.ceil(xa / 3) * 3; x < xb; x += 3) c.add(at(rbox(0.12, 1.3, 0.12, 0.01, post), x, 0.65, O.far - 6));
      for (const y of [0.55, 1.05]) c.add(at(rbox(L, 0.12, 0.04, 0.01, rail), xm, y, O.far - 6));
      bare.farm = O.far - 12;
      return bare;
    }
    // (an airfield: mown grass from the far side of its terminal to well this side of the runway, nothing grown on it; the farmland beyond)
    if (plan.road?.kind === 'runway') { const W = plan.road.rw.width; bare.push([-(W / 2 + 300), W / 2 + 160]); bare.farm = -(W / 2 + 310); return bare; }
    if (plan.road?.cliff) return bare;   // (an airfield's grass, a cliff top's: each its own — runway(), cliffRoad())
    if (plan.road) {
      // the road's verges as the set has them: a kerb (or none), a footway on the near side (or none), mown grass or
      // gravel (or nothing) beyond each edge
      const R = plan.road, z = R.z, W = R.W ?? 7.2, n0 = z + W / 2, f0 = z - W / 2, kb = R.kerb !== false;
      if (R.lane) return lane(R, n0, f0);
      const verge = (z0, z1) => { if (R.verge === 'none') return; if (R.verge === 'gravel') strip(z0, z1, std({ map: texOf('sand', L / 2, (z1 - z0) / 2), color: 0xa89a80, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 })); else mown(z0, z1); };
      let ne = n0 + (kb ? 0.16 : 0);
      if (kb) kerb(n0 + 0.08);
      if (R.pavement !== false) { footway(ne, ne + 1.74); ne += 1.74; if (kb) { kerb(ne + 0.05); ne += 0.1; } }
      verge(ne, ne + 1.9);
      bare.push([f0 - 0.3, ne + 1.9]);   // (nothing wild grows on the carriageway, the footway or the mown verge)
      if (kb) kerb(f0 - 0.08); verge(f0 - 3.2, f0 - (kb ? 0.16 : 0));
      hedge(f0 - 4.2, xa, xb, [plan.box.xHi + 14, plan.box.xHi + 18]); bare.farm = f0 - 5.2;
      // on the far verge, clear of the lamps: a pillar box and a fingerpost
      const px = plan.box.xLo + 9;
      { const pb = group(), red = paint(0xc0241c, { roughness: 0.45, clearcoat: 0.6 }); pb.add(at(mesh(new THREE.CylinderGeometry(0.27, 0.29, 1.25, 20), red), 0, 0.625, 0)); pb.add(at(mesh(new THREE.SphereGeometry(0.3, 20, 10, 0, TAU, 0, Math.PI / 2), red), 0, 1.25, 0)); pb.add(at(mesh(new THREE.BoxGeometry(0.2, 0.03, 0.05), black, false), 0, 1.05, 0.28)); pb.add(at(mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 20), black), 0, 0.04, 0)); pb.position.set(px, 0, f0 - 1.2); c.add(pb); }
      { const fp = group(), wh = matt(0xf2efe8), bk = matt(0x22252a); fp.add(at(mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.6, 10), wh), 0, 1.3, 0)); fp.add(at(mesh(new THREE.SphereGeometry(0.09, 12, 8), bk), 0, 2.65, 0));
        for (const [a, y] of [[0.5, 2.25], [-2.3, 1.95]]) { const arm = group(at(rbox(0.9, 0.16, 0.04, 0.01, wh), 0.5, 0, 0)); for (let k = 0; k < 3; k++) arm.add(at(mesh(new THREE.BoxGeometry(0.16, 0.035, 0.045), bk, false), 0.3 + k * 0.22, 0, 0)); arm.position.y = y; arm.rotation.y = a; fp.add(arm); }
        fp.position.set(px + 22, 0, f0 - 1.6); c.add(fp); }
      return bare;
    }
    /* a single-track country lane: a strip of grass and the hedge right at its far edge, a grass verge and a wire fence
       on the near (low enough to see the car over), a passing place — the tarmac let out into the far verge, its
       square white sign on a post — and a fingerpost at the junction of a farm track */
    function lane(R, n0, f0) {
      const verge = (z0, z1) => mown(z0, z1);
      verge(n0, n0 + 2.2); wireFence(n0 + 2.3); bare.push([f0 - 0.9, n0 + 2.2]);
      verge(f0 - 0.8, f0);
      const F = plan.frame || { x0: plan.box.xLo, x1: plan.box.xHi }, pp0 = F.x0 + (F.x1 - F.x0) * 0.55, pp1 = pp0 + 18;   // (in the picture, ahead of the car)
      hedge(f0 - 1.2, xa, pp0 - 3); hedge(f0 - 1.2, pp1 + 3, xb);   // (no hedge where the passing place is let into the verge)
      hedge(f0 - 4.6, pp0 - 6, pp1 + 6);   // (behind the passing place, set back)
      // the passing place: the tarmac widened into the far verge, ramped in and out
      { const sh = new THREE.Shape(); sh.moveTo(pp0 - 4, 0); sh.lineTo(pp0, 2.6); sh.lineTo(pp1, 2.6); sh.lineTo(pp1 + 4, 0); sh.closePath();
        const gg = new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2); const tm = PT.tarmac?.(); if (tm) { tm.wrapS = tm.wrapT = THREE.RepeatWrapping; }
        const uv = gg.attributes.position; const u = []; for (let i = 0; i < uv.count; i++) u.push(uv.getX(i) / 6, uv.getZ(i) / 6); gg.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
        const m = mesh(gg, tintPeek(std({ map: tm || texOf('tarmac', 1, 1), color: 0xffffff, roughness: 0.86, polygonOffset: true, polygonOffsetFactor: -1 }), [0.06, 0.065, 0.07]), false); m.position.set(0, 0.012, f0); m.receiveShadow = true; c.add(m); }
      { const signT = painted('scene3d-passing', 128, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1b1d20'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#1b1d20'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillText('Passing', w / 2, h * 0.45); g.fillText('Place', w / 2, h * 0.75); });
        const post = std({ color: 0x8d9296, metalness: 0.5, roughness: 0.5 }), sx = pp0 + 11;
        c.add(at(mesh(new THREE.CylinderGeometry(0.04, 0.045, 2.2, 8), post), sx, 1.1, f0 - 2.8));
        c.add(at(mesh(new THREE.BoxGeometry(0.62, 0.62, 0.03), std({ map: signT, color: 0xffffff, roughness: 0.6 }), false), sx, 1.95, f0 - 2.76)); }
      // a field gate in the far hedge, opening onto the field
      { const gx = F.x0 + (F.x1 - F.x0) * 0.12, wd = planks(1, 0.2, 0xb59b75); for (const y of [0.35, 0.65, 0.95, 1.2]) c.add(at(rbox(3.4, 0.09, 0.05, 0.01, wd), gx, y, f0 - 1.2)); for (const x of [gx - 1.7, gx + 1.7]) c.add(at(rbox(0.16, 1.4, 0.16, 0.02, wd), x, 0.7, f0 - 1.2)); const br = at(rbox(3.6, 0.09, 0.05, 0.01, wd), gx, 0.78, f0 - 1.17); br.rotation.z = 0.28; c.add(br); }
      bare.farm = f0 - 5.6;
      return bare;
    }
    // a railway: the cess beside the ballast, mown strips, a post-and-wire fence each side, telegraph poles on the far side
    { const cess = tintPeek(std({ map: texOf('sand', L / 2, 0.5), color: 0x9a8f7c, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 }), [0.58, 0.54, 0.47]);
      for (const sz of [-1, 1]) { const z0 = sz > 0 ? 2.35 : -3.3, z1 = sz > 0 ? 3.3 : -2.35; strip(z0, z1, cess, 0.008); }
      mown(3.3, 5.0); mown(-5.6, -3.3); wireFence(-5.7);
      // (no telegraph poles: from the side their wires read as an overhead line over a diesel, and cut through the trees)
      hedge(-9.5, xa, xb); bare.farm = -10.5;

    }
    return bare;
  }

  /** Indoors: a rubber mat under the apparatus, and the things a workshop has on its floor along the foot of the
      picture — a toolbox, timber offcuts, a stool, a bucket — low enough to be under the line to anything that moves. */
  function room() {
    const F = plan.frame || { x0: plan.box.xLo, x1: plan.box.xHi }, cam = plan.cam?.pos || [0, 2, 10], w = F.x1 - F.x0;
    // the sun through the window behind, as a warm pool of light on the apparatus with its shadows thrown forward
    // (js/render/sets3d/cart.js): the room's even light alone flattens it
    { const tx = (F.x0 + F.x1) / 2, ty = plan.bench ? 0.4 : 0.6, lp = new THREE.Vector3(tx - 1.6, (plan.room?.y0 || 0) + 3.3, (plan.room?.back ?? -2.6) + 0.5), d = lp.distanceTo(new THREE.Vector3(tx, ty, 0));
      const sunIn = new THREE.SpotLight(0xffdcae, 280 * (d / 3.5) ** 2, d * 3, Math.min(0.75, Math.atan((w * 0.6 + 0.6) / d)), 0.7, 2);
      sunIn.position.copy(lp); sunIn.target.position.set(tx, ty, 0.1); sunIn.castShadow = true; sunIn.shadow.mapSize.set(1024, 1024); sunIn.shadow.bias = -0.0004; sunIn.shadow.normalBias = 0.01; sunIn.shadow.camera.near = 0.5; sunIn.shadow.camera.far = d * 3;
      c.add(sunIn, sunIn.target); }
    if (plan.bench) {
      // the bench the rig stands on: its top at the engine's level 0, its cabinets down to the room's floor
      const bx0 = Math.min(F.x0, plan.box.xLo) - 0.5, bx1 = Math.max(F.x1, plan.box.xHi) + 0.5, b = P.bench(bx0, bx1, 0.92, 0.9);
      b.position.set(0, -0.92, -0.05); c.add(b);
      return;
    }
    if (!plan.workshop) { const mat = mesh(new THREE.PlaneGeometry(w + 1.2, 1.2).rotateX(-Math.PI / 2), matt(0x34383b, { roughness: 0.95 }), false); mat.position.set((F.x0 + F.x1) / 2, 0.004, 0.1); c.add(mat); }
    if (!plan.workshop) return;   // (a rig on the floor of a laboratory: its mat, and nothing in front of it)
    // (part way to the camera, where the floor is at the foot of the picture: under the line to anything on the floor)
    const zf = Math.min(cam[2] * 0.3, 3.2), xl = F.x0 + w * 0.04, xr = F.x1 - w * 0.02;
    // a red steel toolbox and a stack of offcuts, front left
    const tb = group(at(rbox(0.56, 0.24, 0.26, 0.02, paint(0xb8322c, { roughness: 0.45 })), 0, 0.12, 0), at(rbox(0.56, 0.08, 0.26, 0.02, paint(0x9e2a25)), 0, 0.28, 0), at(rbox(0.3, 0.03, 0.04, 0.01, black), 0, 0.36, 0));
    tb.position.set(xl + 0.2, 0, zf); tb.rotation.y = 0.35; c.add(tb);
    for (let i = 0; i < 4; i++) { const pl = rbox(0.9 - i * 0.12, 0.05, 0.14, 0.008, planks(0.5, 0.3, 0xe0c49a)); pl.position.set(xl + 1.0 + i * 0.03, 0.025 + i * 0.05, zf - 0.4 + (i % 2) * 0.05); pl.rotation.y = 0.15 * (i % 2 ? 1 : -1); c.add(pl); }
    // a stool and a bucket, front right
    const st = group(at(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 20), planks(0.3, 0.3, 0xc49a6a)), 0, 0.46, 0));
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU, lg = mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.47, 8), steel); lg.position.set(Math.cos(a) * 0.11, 0.23, Math.sin(a) * 0.11); lg.rotation.set(Math.sin(a) * 0.15, 0, -Math.cos(a) * 0.15); st.add(lg); }
    st.position.set(xr - 0.3, 0, zf + 0.2); c.add(st);
    const bk = mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.3, 20), paint(0x2f6f9c, { roughness: 0.5 })); bk.position.set(xr + 0.35, 0.15, zf - 0.3); c.add(bk);
  }

  /** Spots in clumps: n of them round a few centres, as things grow, not in rows. */
  function clumps(n, { x0, x1, z0, z1, k = 6, spread = 0.12, seed = 3 }) {
    const rr = P.rng(seed), cs = Array.from({ length: k }, () => [lerp(x0, x1, rr()), lerp(z0, z1, rr())]), out = [];
    const gauss = () => (rr() + rr() + rr() - 1.5) / 1.5;
    for (let i = 0; i < n; i++) { const [cx0, cz0] = cs[Math.floor(rr() * k)], x = cx0 + gauss() * (x1 - x0) * spread, z = cz0 + gauss() * (z1 - z0) * spread * 1.4; if (x < x0 || x > x1 || z < z0 || z > z1) continue; out.push([x, z]); }
    return out;
  }

  /** Along a run on the snow: a safety net behind the course, following its line, and marker poles in front. */
  function fence(F) {
    // (from a few metres past the kicker's lip on: along the in-run and the lip it would be seen through the take-off)
    const kick = (plan.shapes || []).find((q) => q.piece === 'ramp'), xk = kick ? Math.max(kick.from[0], kick.to[0]) + 4 : -Infinity;
    const pts = plan.land.pts, x0 = Math.max(F.x0 - (F.x1 - F.x0) * 0.6, xk), x1 = F.x1 + (F.x1 - F.x0) * 0.6, zN = -17, H = 1.1, post = [], pos = [], idx = [];
    const xs = []; for (let x = x0; x <= x1; x += 0.5) xs.push(x);
    for (const p of pts) if (p[0] > x0 && p[0] < x1) xs.push(p[0] - 1e-3, p[0] + 1e-3);
    xs.sort((a, b) => a - b);
    xs.forEach((x, i) => { const y = along(pts, x); pos.push(x, y, zN, x, y + H, zN); if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
    const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ng.setIndex(idx); ng.computeVertexNormals();
    ng.setAttribute('uv', new THREE.Float32BufferAttribute(xs.flatMap((x) => [x / 0.9, 0, x / 0.9, H / 0.9]), 2));
    // (a race net: a dark blue mesh with a rope along its top, seen through — not a band of paint, and no orange, which is velocity's)
    const netT = c.tex ? (() => { try { const t = c.tex('scene3d-net', 64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(0, h - 2); g.lineTo(w, h - 2); g.stroke(); }, true); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; } catch { return null; } })() : null;
    const netM = std({ color: 0x24448a, roughness: 0.8, side: THREE.DoubleSide, ...(netT ? { alphaMap: netT, alphaTest: 0.35, transparent: false } : { transparent: true, opacity: 0.55, depthWrite: false }) });
    c.add(mesh(ng, netM, false));
    { const top = []; xs.forEach((x) => top.push(new THREE.Vector3(x, along(pts, x) + H, zN))); if (top.length > 1) c.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(top), Math.min(400, top.length * 2), 0.018, 5), std({ color: 0x1a2c58, roughness: 0.7 }), false)); }
    for (let x = Math.ceil(x0 / 2.5) * 2.5; x <= x1; x += 2.5) post.push(x);
    const pm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.035, H + 0.15, 6).translate(0, (H + 0.15) / 2, 0), std({ color: 0x2b2d31, roughness: 0.5 }), post.length);
    const M4 = new THREE.Matrix4(); post.forEach((x, i) => pm.setMatrixAt(i, M4.makeTranslation(x, along(pts, x) - 0.05, zN))); c.add(pm);
    // marker poles in front, every few metres, alternately red and blue
    const mk = []; for (let x = Math.ceil(x0 / 6) * 6; x <= x1; x += 6) mk.push(x);
    mk.forEach((x, i) => c.add(at(mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 6), matt(i % 2 ? 0x2f5fd0 : 0xd8342c)), x, along(pts, x) + 0.8, 3.2)));
  }

  /** Layered rock: a sandstone cliff of bedded strata, recessed and jutting a little, dark and wet at its foot, a lip of
      turf over its top; boulders fallen to the foot, sea stacks standing off, the surf breaking white along it all. */
  function cliff(s) {
    const H = s.edge[1], xe = s.edge[0], zB = -260, zF = cliffEnd(H), nz = Math.round(240 * (zF + 260) / 330), ny = Math.max(28, Math.round(H * 1.4));
    const bands = [0xb59a76, 0x9c7e5c, 0xc6ad86, 0x8a7258, 0xab8f6a, 0x7d6c5a, 0xc0a37a, 0x948068].map((h) => new THREE.Color(h).lerp(new THREE.Color(0xa38a6a), 0.45));   // (beds of one rock, told apart by a shade, not stripes)
    const wet = new THREE.Color(0x3b322b), moss = new THREE.Color(0x4c5a2a), soil = new THREE.Color(0x3e3022);
    // (the strata dip gently along the coast, as real beds do — level bands all round a curve read as the layers of a cake)
    const bandOf = (y, z = 0) => Math.floor(((y + z * 0.12 + 9 * noise2(z * 0.014, 13)) / H) * 11 + noise2(y * 0.2, 3) * 0.7);
    // the coast bends back towards the land on the near side, so the face is seen as a headland
    const coast = coastBend;
    const off = (y, z) => {
      const band = bandOf(y, z), ledge = (noise2(band * 3.7, 1) - 0.5) * 1.8 * (0.35 + 0.9 * noise2(z * 0.07 + band, 4)), rough = (noise2(y * 0.6, z * 0.25) - 0.5) * 1.1 + (noise2(y * 2.2, z * 0.9) - 0.5) * 0.35;
      // buttresses and the gullies between them, which run down the face (and, higher up, overhang a little where the
      // soft beds under them have gone): what makes a cliff a cliff and not a turned drum — kept off the motion's line
      const far = smooth(8, 26, Math.abs(z)), but = (noise2(z * 0.045, 7) - 0.5) * 9 + (noise2(z * 0.16, 17) - 0.5) * 2.6;
      const gully = -3.2 * smooth(0.62, 0.8, noise2(z * 0.11, 19)), lip = smooth(H * 0.72, H * 0.95, y) * (noise2(z * 0.08, 23) - 0.45) * 2.4;
      const near = smooth(6, 2, Math.abs(z));   // (by the motion the face is never further out than the course's own)
      const cut = far * (but * (0.55 + 0.45 * y / H) + gully + lip), top = smooth(H * 0.8, H * 0.97, y);   // (never in under the road along the top)
      return coast(z) + cut * (1 - top) + Math.max(0, cut) * top + ledge + rough - near * Math.max(0, ledge + rough) - (y < 1.5 ? 1.2 * (1.5 - y) : 0);
    };
    const pos = [], col = [], idx = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nz; i++) {
      const y = (H * j) / ny, z = zB + ((zF - zB) * i) / nz, x = xe + off(y, z);
      pos.push(x, y, z);
      const b = bands[((bandOf(y, z) % bands.length) + bands.length) % bands.length].clone().multiplyScalar(0.82 + 0.3 * noise2(y * 0.9, z * 0.11));
      if (y < 2.6) b.lerp(wet, smooth(2.6, 0.4, y) * 0.8);                                   // (the sea's mark on it)
      // (the top of the face is not rock but the soil over it: a broken, darker band of earth two or three metres deep,
      // its foot ragged where it has slumped, then the turf's roots — no pale rim along the top)
      const sd = H - 2.2 - 1.2 * noise2(z * 0.09, 11);
      if (y > sd - 0.8) b.lerp(soil, smooth(sd - 0.8, sd + 0.2, y) * (0.88 + 0.1 * noise2(z * 0.7, y)));
      if (y > H - 0.6) b.lerp(moss, smooth(H - 0.6, H, y) * 0.75);
      b.multiplyScalar(1 - 0.18 * smooth(0.3, 0.8, noise2(y * 0.15 + 9, z * 0.05)));         // (streaks where the water runs down)
      // (the joints: dark vertical cracks through each bed, stepping sideways from one bed to the next, as real jointing does)
      b.multiplyScalar(1 - 0.38 * smooth(0.74, 0.9, noise2(z * 0.55, bandOf(y, z) * 1.7 + 0.3)));
      b.multiplyScalar(0.85 + 0.3 * noise2(z * 0.035 + 4, y * 0.03));   // (broad changes of tone across the face)
      col.push(b.r, b.g, b.b);
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nz; i++) { const a = j * (nz + 1) + i, b2 = a + 1, cc = a + nz + 1, d = cc + 1; idx.push(a, cc, b2, b2, cc, d); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    c.add(mesh(geo, std({ vertexColors: true, roughness: 0.95, map: texOf('rock', 6, H / 6), side: THREE.DoubleSide })));
    // the top: grass from far inland to the edge, and a lip of turf just over it, undergrowth along the edge
    const tp = [], ti = [];
    for (let i = 0; i <= nz; i++) { const z = zB + ((zF - zB) * i) / nz; tp.push(xe - 2600, H, z, xe + off(H, z) + 0.1, H, z); if (i < nz) { const a = i * 2; ti.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); tg.setIndex(ti); tg.computeVertexNormals();
    const uv = []; for (let i = 0; i < tp.length; i += 3) uv.push(tp[i + 2] / 8, tp[i] / 8); tg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    c.add(mesh(tg, ground(1), false));
    const lp = [], li = [], lc = [], lin = (hx) => { const q = new THREE.Color(hx); return [q.r, q.g, q.b]; }, lipTop = lin(0x56722f), lipMid = lin(0x45592a), lipFoot = lin(0x3a2e22);
    for (let i = 0; i <= nz; i++) {
      const z = zB + ((zF - zB) * i) / nz, x = xe + off(H, z), o = 0.25 + 0.35 * noise2(z * 0.3, 5), dip = 0.35 + 0.4 * noise2(z * 0.5, 8);
      lp.push(x - 0.8, H + 0.04, z, x + o, H + 0.02, z, x + o * 0.7, H - dip, z);
      // (vertex colours are linear: these were sRGB-looking numbers, and showed as a pale cream rim along the top — the
      // turf's green at the top, and the dark soil the lip curls down into)
      lc.push(...lipTop, ...lipMid, ...lipFoot);
      if (i < nz) { const a = i * 3; li.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5); }
    }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(lc, 3)); lg.setIndex(li); lg.computeVertexNormals();
    c.add(mesh(lg, std({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }), false));
    const edge = []; for (let i = 0; i < 160; i++) { const z = SC.R(-80, 40); if (Math.abs(z) < 5) continue; edge.push({ x: xe + off(H, z) - SC.R(0.2, 3), y: H, z, s: SC.R(0.3, 0.7) }); }
    c.add(SC.undergrowth(edge));
    // boulders fallen to the foot, sea stacks standing off behind, and the surf breaking on all of it
    const fall = [];
    const downs = things.map((b) => b.pos(plan.tMax ?? 10)).filter((q) => q.x > xe - 2);   // (where things come down: open water there, not a boulder)
    for (let i = 0; i < 60; i++) { const z = SC.R(zB * 0.4, zF * 0.8), x = xe + coast(z) + SC.R(-0.5, 7); if ((Math.abs(z) < 5 && x > xe - 0.5) || downs.some((q) => z > q.z - 10 && z < q.z + 40)) continue; fall.push({ x, y: 0, z, s: SC.R(0.6, 2.6), sink: 0.4 }); }
    c.add(SC.rocks(fall, 0x9a8468));
    // sea stacks: rock left standing as the cliff went back — eroded columns, ragged in plan and leaning, notched by the
    // sea at their foot, a cap of green; one flat-shaded mesh each, its rings jittered (as js/render/sets3d/coast.js)
    // (off to the side and well back, never behind the fall where they would stand in its way)
    // (and beyond where anything off the cliff comes down: from the camera in front, a stack behind the fall but at its
    // distance out stood straight under it in the picture — a car falling onto a column of rock that was 120 m behind it)
    let out = 0; for (const b of things) { for (let i = 0; i <= 40; i++) { const q = b.pos((plan.tMax * i) / 40); if (q.x > xe) out = Math.max(out, q.x - xe); } }
    const push = out > 0 ? out + 45 : 0;
    // (a stack is a lump of the headland the sea cut off: as broad as a third of its height or more, never a pole)
    const stacks = [[78 + push, -120, 5, H * 0.4], [110 + push, -175, 6.5, H * 0.58], [140 + push, -235, 7, H * 0.46]].map(([a, b, r, hh]) => [a, b, Math.max(r, hh * 0.3), hh]);
    const rr0 = P.rng(23), cA = new THREE.Color(0xa08a6e), cB = new THREE.Color(0x6e5c4a), cT = new THREE.Color(0x6f7a46), tc = new THREE.Color();
    stacks.forEach(([dx, z, r, hh], si) => {
      const x0 = xe + coast(z) + dx, ns = 30, nUp = Math.max(6, Math.round(hh / 2.2)), ys = [-1.5, 0.1, Math.min(2.2, hh * 0.15)];
      for (let k = 1; k <= nUp; k++) ys.push(ys[2] + ((hh - ys[2]) * k) / nUp);
      const nr = ys.length, ex = 0.75 + rr0() * 0.4, ez = 0.8 + rr0() * 0.35, lx = (rr0() - 0.5) * 0.5 * r, lz = (rr0() - 0.5) * 0.3 * r, p1 = rr0() * TAU, tw = rr0() * TAU;
      const pos = [], col = [], idx = [];
      for (let j = 0; j < nr; j++) {
        const t = j / (nr - 1);
        let rad = r * (0.72 + 0.28 * Math.pow(1 - t, 0.7)) * (1 + 0.07 * Math.sin(t * 6 + p1) + 0.05 * Math.sin(t * 17 + p1 * 2));
        if (j === 1) rad *= 0.82;                  // (the notch the sea cuts at the foot)
        if (j === nr - 1) rad *= 0.9;
        for (let i = 0; i < ns; i++) {
          // (its sides in buttresses and clefts that run up it — the same at one height as the next, as joints are — not
          // ledges jittered ring by ring, which stacked it like pancakes)
          const ang = (i / ns) * TAU + tw + j * 0.03, rib = noise2(i * 0.55 + si * 17, ys[j] * 0.035 + si) - 0.5, y = ys[j] + (j > 2 && j < nr - 1 ? (rr0() - 0.5) * 0.12 * (hh / nUp) : 0);
          const q = rad * (1 + 0.42 * rib + (rr0() - 0.5) * 0.05);
          pos.push(lx * t + Math.cos(ang) * q * ex, y, lz * t + Math.sin(ang) * q * ez);
          // (one rock in shades, like the cliff it was cut from: darker in the clefts, a joint here and there)
          tc.copy(cA).lerp(cB, clamp(0.45 - rib * 1.1 + 0.25 * (noise2(y * 0.07 + si * 3, ang) - 0.5), 0, 1)).multiplyScalar(0.92 + rr0() * 0.12);
          if (noise2(i * 1.3 + si * 7, Math.floor(y / 4 + noise2(i * 0.4, si) * 2) * 1.7) > 0.7) tc.multiplyScalar(0.72);
          if (j === nr - 1) tc.lerp(cT, 0.6); if (j < 2) tc.lerp(wet, 0.85); else if (j === 2) tc.lerp(wet, 0.4);
          col.push(tc.r, tc.g, tc.b);
        }
      }
      pos.push(lx, hh + r * 0.04, lz); tc.copy(cT); col.push(tc.r, tc.g, tc.b);
      for (let j = 0; j < nr - 1; j++) for (let i = 0; i < ns; i++) { const a2 = j * ns + i, b2 = j * ns + ((i + 1) % ns), c2 = a2 + ns, d2 = b2 + ns; idx.push(a2, c2, b2, b2, c2, d2); }
      const apex = nr * ns; for (let i = 0; i < ns; i++) idx.push((nr - 1) * ns + i, apex, (nr - 1) * ns + ((i + 1) % ns));
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); sg.setIndex(idx);
      const ng = sg.toNonIndexed(); ng.computeVertexNormals();
      c.add(at(mesh(ng, std({ vertexColors: true, roughness: 0.95, flatShading: true, map: texOf('rock', 1.5, hh / 5) })), x0, 0, z));
      const tufts = []; for (let i = 0; i < 14; i++) { const a2 = SC.R(0, TAU), q = SC.R(0, r * 0.4); tufts.push({ x: x0 + lx + Math.cos(a2) * q, y: hh - 0.1, z: z + lz + Math.sin(a2) * q, s: SC.R(0.4, 0.8) }); }
      c.add(SC.undergrowth(tufts));
      fall.push({ x: x0, y: 0, z, s: r * 1.4, stack: true });
    });
    // across the bay: a far headland, green on top, with a white lighthouse on its point; fishing boats at anchor
    { const hx = xe + 150, hz = -560, hd = new THREE.CylinderGeometry(108, 120, 34, 72, 3), hp = hd.attributes.position, rh = P.rng(13);
      // (its face in buttresses and bays that run from the sea to the turf, not slabs jittered ring by ring)
      for (let i = 0; i < hp.count; i++) { const an = Math.atan2(hp.getZ(i), hp.getX(i)), k = 1 + 0.16 * (noise2(an * 4 + 3, hp.getY(i) * 0.01) - 0.5) * 2 + (rh() - 0.5) * 0.02; hp.setX(i, hp.getX(i) * k); hp.setZ(i, hp.getZ(i) * k * 0.6); }
      hd.translate(0, 17, 0); hd.computeVertexNormals();
      c.add(at(mesh(hd, std({ map: texOf('rock', 10, 2), color: 0x8c7c68, roughness: 0.95, flatShading: true })), hx, 0, hz));
      // (its top a green down, rising gently inland, so it reads as land and not as a slab)
      { const dome = new THREE.SphereGeometry(1, 28, 8, 0, TAU, 0, Math.PI / 2).scale(110, 9, 110 * 0.6); c.add(at(mesh(dome, ground(1)), hx, 33.6, hz)); }
      c.add(SC.ridge({ x0: hx - 60, x1: hx + 2600, z: hz - 140, y0: 0, h: 70, color: new THREE.Color(0x58704a).lerp(HAZE, 0.45), haze: HAZE, peaks: 5, seedR: 9 }));
      const lh = group(), white = matt(0xf4f2ec), redM = paint(0xb8322c, { roughness: 0.5 }), darkM = matt(0x24282c);
      lh.add(at(mesh(new THREE.CylinderGeometry(2.1, 3.0, 16, 20), white), 0, 8, 0));
      for (const y of [4.5, 10.5]) lh.add(at(mesh(new THREE.CylinderGeometry(2.6 - y * 0.05, 2.7 - y * 0.05, 2.2, 20), redM), 0, y, 0));
      lh.add(at(mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.4, 20), darkM), 0, 16.2, 0));
      lh.add(at(mesh(new THREE.CylinderGeometry(1.5, 1.5, 2.2, 16), std({ color: 0xfff4d0, emissive: 0xfff0c0, emissiveIntensity: 0.5 })), 0, 17.5, 0));
      lh.add(at(mesh(new THREE.ConeGeometry(1.9, 1.6, 16), redM), 0, 19.4, 0));
      lh.add(at(rbox(6, 3, 4, 0.2, white), 5, 1.5, 1));
      lh.position.set(hx - 98, 37, hz + 10); c.add(lh);   // (on the point, at the down's rim)
      const boat = (x, z, rot, hullC) => { const b = group(); const hull = new THREE.Shape(); hull.moveTo(-3.2, 0.6); hull.lineTo(3.6, 0.6); hull.lineTo(2.6, -0.5); hull.lineTo(-3.0, -0.5); hull.closePath(); const hg = new THREE.ExtrudeGeometry(hull, { depth: 2.2, bevelEnabled: false }); hg.translate(0, 0, -1.1); b.add(mesh(hg, paint(hullC, { roughness: 0.5 })));
        b.add(at(rbox(1.8, 1.4, 1.6, 0.1, white), -0.8, 1.3, 0)); b.add(at(mesh(new THREE.CylinderGeometry(0.06, 0.06, 4, 6), darkM), 1.2, 2.6, 0)); b.position.set(x, 0.2, z); b.rotation.y = rot; c.add(b); };
      boat(xe + 70, -120, 0.6, 0x2f5f8a); boat(xe + 130, -260, -0.4, 0xb8322c); boat(xe + 40, -330, 1.8, 0x2a6a50); }
    // on the top, back from the edge and behind the motion: gorse in clumps and a few wind-bent thorns
    { const bush = [], thorn = [];
      for (const [x, z] of clumps(60, { x0: xe - 90, x1: xe - 3, z0: -70, z1: -6, k: 9, spread: 0.06, seed: 61 })) {
        if ((plan.cranes || []).some((q) => x > q.xm - q.counter - 6 && x < q.pivot[0] + 6 && z > -30)) continue;
        if (x > xe + coast(z) - 3) continue;
        bush.push({ x, y: H, z, h: SC.R(0.9, 1.7) }); if (SC.rnd() < 0.12) thorn.push({ x: x - 2, y: H, z: z - 2, h: SC.R(4, 6.5) });
      }
      if (bush.length) c.add(SC.broadleaf(bush)); if (thorn.length) c.add(SC.broadleaf(thorn)); }
    // the surf: a white line along the foot, rings round the rocks, coming and going
    const foamM = (o) => new THREE.MeshBasicMaterial({ color: 0xf4f8fa, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide });
    const fp = [], fi = [], nf = 140;
    for (let i = 0; i <= nf; i++) { const z = zB * 0.6 + ((zF - zB * 0.6) * i) / nf, x = xe + coast(z) + 0.4, w = 1.6 + 2.4 * noise2(z * 0.12, 2); fp.push(x - 0.6, 0.05, z, x + w, 0.05, z); if (i < nf) { const a = i * 2; fi.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setIndex(fi);
    const line = mesh(fg, foamM(0.55), false); c.add(line);
    const rings = fall.filter((q) => q.s > 1.4 || q.stack).slice(0, 18).map((q) => { const m = mesh(new THREE.RingGeometry(1, 1.35, 28).rotateX(-Math.PI / 2), foamM(0.4), false); m.position.set(q.x, 0.06, q.z); m.userData.r = q.s * (q.stack ? 1.1 : 0.9); c.add(m); return m; });
    c.live((t, done, now) => {
      const u = now / 1000;
      line.material.opacity = 0.42 + 0.16 * Math.sin(u * 0.9);
      rings.forEach((m, i) => { const ph = (u * 0.25 + i * 0.37) % 1; m.scale.setScalar(m.userData.r * (1 + ph * 0.6)); m.material.opacity = 0.5 * (1 - ph); });
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // the pieces

  /** A ramp (a kicker of snow, or of timber), or a short incline standing on the ground. */
  function incline(s) {
    if ((plan.pieces || []).some((q) => q.kind === 'slide' && q.id === s.id)) return;   // (built as the slide it is: js/render/setpieces3d.js)
    const rise = s.to[1] > s.from[1], foot = rise ? s.from : s.to, deg = s.angle;
    const len = Math.hypot(s.to[0] - s.from[0], s.to[1] - s.from[1]);
    const block = things.find((b) => b.family === 'block'), extra = block ? block.side + 0.12 : 0;   // (an incline reaches a little past its top, where a block's back is)
    const ramp = s.piece === 'ramp', depth = ramp ? (plan.snow ? 3.4 : 2.6) : block ? Math.max(1.1, block.side * 4) : 2;
    const mat = plan.snow ? std({ color: 0xf6f8fb, roughness: 0.8, map: texOf('sand', 1.5, 1.5), emissive: 0x7f8fa8, emissiveIntensity: 0.22 }) : ramp ? planks(depth / 1.1, len / 1.4, 0xe6d2b8) : null;
    // (made of something: a plank, a conveyor, a bannister, a gutter — js/scene/surface.js)
    { const wide = 2 * Math.max(0.05, ...things.map((b) => ({ block: (b.side || 0.3) * 0.55, object: (b.obj?.size[2] || 0.4) * 0.5 * (b.vscale || 1), ball: b.size?.r, car: 0.95, bus: 1.3, lorry: 1.3, boat: 1.2, motorbike: 0.4, creature: 0.35, person: 0.3 }[b.family] ?? b.size?.r ?? 0.2))) + 0.08, D = plan.snow || carriesOn(s, plan.shapes) ? null : slopeParts(s.is, { L: len, deg: Math.abs(deg), wide });
      if (D) { const g = smalls().build({ parts: D.parts }, {}), f = group(g); if (D.stand) { const v = vantageOf(D.stand), q = smalls().build({ parts: v.parts }, {}), top = len * Math.sin((Math.abs(deg) * Math.PI) / 180); q.rotation.y = Math.PI; q.scale.y = top / v.top; q.position.x = len * Math.cos((Math.abs(deg) * Math.PI) / 180); f.add(q); } f.scale.x = rise ? 1 : -1; f.position.set(foot[0], foot[1], 0); c.add(f); return; } }
    if (plan.indoor) { trestleRamp(s, len + extra, block); return; }
    if (!ramp && !plan.snow) { embankment(s, len + extra, depth); return; }
    if (ramp && plan.snow) {
      // a kicker of packed snow: its take-off face the engine's straight line from foot to lip, its back falling away
      // at the angle snow stands at, every edge rounded off by the bevel (pulled in, so the face stays on the line)
      const a = (deg * Math.PI) / 180, run = (len + extra) * Math.cos(a), top = (len + extra) * Math.sin(a), back = top / Math.tan((38 * Math.PI) / 180), dir = rise ? 1 : -1;
      const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(run * dir, top); sh.lineTo((run + 0.35) * dir, top - 0.05); sh.lineTo((run + 0.35 + back) * dir, 0); sh.closePath();
      const bv = Math.min(0.45, top * 0.3), gk = new THREE.ExtrudeGeometry(sh, { depth: depth, bevelEnabled: true, bevelThickness: bv * 1.6, bevelSize: bv, bevelOffset: -bv, bevelSegments: 5, curveSegments: 4 });
      gk.translate(0, 0, -depth / 2); gk.computeVertexNormals();
      const k = mesh(gk, mat); k.position.set(foot[0], foot[1] - 0.02, 0); c.add(k);
    } else { const w = P.wedge(len + extra, deg, depth, rise ? 1 : -1, mat); w.position.set(foot[0], foot[1], 0); c.add(w); }
    if (ramp && plan.snow) {
      // the kicker's lip: blue dye lines across it, as a jump is marked, the last one at the edge
      const a = (deg * Math.PI) / 180, dir = rise ? 1 : -1, run = len * Math.cos(a);
      for (const u of [0.55, 0.78, 0.995]) c.add(at(mesh(new THREE.BoxGeometry(0.12, 0.02, depth + 0.02), matt(0x2a5fd6), false), foot[0] + dir * run * u, foot[1] + len * Math.sin(a) * u + 0.012, 0).rotateZ(dir * a));
    }
    if (ramp && !plan.snow) {
      // its rails and its legs: a timber ramp on a frame
      const a = (deg * Math.PI) / 180, run = len * Math.cos(a), top = len * Math.sin(a);
      for (const z of [-depth / 2 - 0.04, depth / 2 + 0.04]) { const rl = rbox(len, 0.08, 0.08, 0.02, P.M.darkWood); rl.rotation.z = a; rl.position.set(foot[0] + run / 2, foot[1] + top / 2 + 0.06, z); c.add(rl); }
    }
  }

  /** An ordinary room (js/render/homes3d.js, built with the stage): the day coming in over the shoulder, on what moves. */
  function homeLight(R) {
    const x = (R.x0 + R.x1) / 2, w = R.x1 - R.x0, l = new THREE.SpotLight(0xffe2b8, 34 * Math.max(1, w / 4), 0, 0.85, 0.8, 1.4);
    l.position.set(x - w * 0.35 - 0.8, R.h - 0.15, 3.2); l.target.position.set(x, 0.6, -0.4); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.015; l.shadow.camera.near = 0.4; l.shadow.camera.far = 14;
    c.add(l, l.target);
  }

  /** The windows of the room (js/render/parts3d.js room: the same places) cast onto the floor along the sun's way in:
      four panes each, warm, soft at their edges. Light, added; it stands on nothing. */
  function windowSun({ x0, x1, back = -2.6, y0 = 0 }) {
    const d = new THREE.Vector3(...(c.K?.dir || [-0.55, 1.5, -1.1])).normalize(), w = x1 - x0, nW = Math.max(2, Math.round(w / 3.2)), step = (w + 2) / nW;
    if (d.y < 0.2 || d.z > -0.05) return;
    const glow = c.tex ? c.tex('scene3d-pane-light', 64, 64, (g, W, H) => { const q = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W * 0.72); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.6, 'rgba(255,255,255,0.85)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H); }) : null;
    const m = new THREE.MeshBasicMaterial({ color: 0xffd9a0, map: glow, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
    const onFloor = (x, y, z) => [x - (d.x / d.y) * y, z - (d.z / d.y) * y];
    for (let i = 0; i < nW; i++) {
      const wx = x0 - 1 + step * (i + 0.5), ww = Math.min(1.7, step * 0.62), wh = 1.55, wy = 1.95;
      for (const [cx2, cy2] of [[-0.25, 0.25], [0.25, 0.25], [-0.25, -0.25], [0.25, -0.25]]) {
        const px = wx + cx2 * ww * 0.98, py = wy + cy2 * wh * 0.98, hw = ww * 0.23, hh = wh * 0.23, pts = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([a, b]) => onFloor(px + a, py + b, back + 0.02));
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(([x, z]) => [x, y0 + 0.006, z]), 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 2, 1, 0, 3, 2]); g.computeVertexNormals();
        const q = new THREE.Mesh(g, m); q.renderOrder = 1; c.add(q);
      }
    }
  }

  /** A slope in a workshop: a planked board on A-frame trestles, lipped either side, its foot on the floor. */
  function trestleRamp(s, len, block) {
    const rise = s.to[1] > s.from[1], foot = rise ? s.from : s.to, a = (s.angle * Math.PI) / 180, dir = rise ? 1 : -1;
    const run = len * Math.cos(a), H = len * Math.sin(a), W = Math.max(0.7, (block?.side || 0.3) * 2.6), th = 0.05;
    const board = rbox(len, th, W, 0.008, planks(W / 0.6, len / 1.2, 0xe8d4b4)); board.rotation.z = dir * a;
    board.position.set(foot[0] + (dir * run) / 2 + Math.sin(a) * th / 2 * dir, foot[1] + H / 2 - Math.cos(a) * th / 2, 0); c.add(board);
    if (s.mu > 0) {
      // rough: a sheet of coarse abrasive glued along the board, dark and gritty, its edges taped, so it reads as rough
      // (coarse enough to see from the back of the room: grains a centimetre or two, light on dark, and raised by a bump map)
      const gritT = painted('scene3d-grit4', 128, 128, (g, w, h) => { g.fillStyle = '#6a6056'; g.fillRect(0, 0, w, h); let sd = 11; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 2600; i++) { const k = r(); g.fillStyle = k < 0.4 ? '#988c7d' : k < 0.7 ? '#2e2924' : '#7f7365';   /* (grey-brown emery: rough to the eye from across the room, never a black belt) */ const z = 0.8 + r() * 1.6;   /* (fine dark grains, low in contrast: far off it is a dark gritty strip, not a lace of pale dots) */ g.beginPath(); g.ellipse(r() * w, r() * h, z, z * (0.6 + r() * 0.4), r() * 3, 0, Math.PI * 2); g.fill(); } });
      const gm = gritT ? tiled(gritT, len / 0.35, (W * 0.7) / 0.35) : null;
      const grit = rbox(len * 0.97, 0.006, W * 0.7, 0.002, std({ color: 0xffffff, roughness: 1, metalness: 0, envMapIntensity: 0.1, map: gm, bumpMap: gm, bumpScale: 1.2, polygonOffset: true, polygonOffsetFactor: -2 }));
      grit.rotation.z = dir * a; grit.position.set(foot[0] + (dir * run) / 2, foot[1] + H / 2 + 0.004, 0); c.add(grit);
      for (const sz of [-1, 1]) { const tp = rbox(len * 0.97, 0.008, 0.05, 0.002, matt(0xe0b92a)); tp.rotation.z = dir * a; tp.position.set(foot[0] + (dir * run) / 2, foot[1] + H / 2 + 0.005, sz * (W * 0.35 + 0.025)); c.add(tp); }
    }
    // on a table: the table drawn, from behind the ramp's top to the edge what slides off it falls from, the ramp's
    // top propped on a stack of books, not on sawhorses standing through the table to the floor
    const tab = foot[1] > 0.3 && (plan.shapes || []).find((q) => q.piece === 'ground' && /\b(table|bench|desk|worktop|counter|shelf)\b/.test(q.is || '') && Math.abs(q.from[1] - foot[1]) < 0.02);
    if (tab) {
      const yT = foot[1], xs = [foot[0] + dir * run + dir * 0.3, tab.from[0], tab.to[0], foot[0]], x0 = Math.min(...xs), x1 = Math.max(...xs), Wt = W + 0.6, tw = 0.045;
      const wood = planks(Wt / 0.5, (x1 - x0) / 1.2, 0xc99a6a), legW = planks(0.3, 1, 0x8a5a36);
      c.add(at(rbox(x1 - x0, tw, Wt, 0.01, wood), (x0 + x1) / 2, yT - tw / 2, 0));
      c.add(at(rbox(x1 - x0 - 0.12, 0.09, Wt - 0.12, 0.005, legW), (x0 + x1) / 2, yT - tw - 0.045, 0));   // (the apron)
      for (const lx of [x0 + 0.07, x1 - 0.07]) for (const lz of [-Wt / 2 + 0.07, Wt / 2 - 0.07]) c.add(at(rbox(0.06, yT - tw, 0.06, 0.008, legW), lx, (yT - tw) / 2, lz));
      // the books under its top: as many as make the height, each its own colour, a little askew
      const xt = foot[0] + dir * run * 0.94, hb = len * Math.sin(a) * 0.94 - th / Math.cos(a), cols = [0x7a2e2e, 0x2e4a7a, 0x3e6a3a, 0x8a6a2a, 0x5a3a6a, 0x2a6a6a, 0x9a4a2a];
      let yb = yT, i = 0; while (yb < yT + hb - 0.005 && i < 40) { const h2 = Math.min(0.03 + ((i * 37) % 5) * 0.006, yT + hb - yb), bk = rbox(0.24, h2, Math.min(0.32, W * 0.9), 0.004, matt(cols[i % cols.length])); bk.position.set(xt + ((i * 13) % 5 - 2) * 0.006, yb + h2 / 2, ((i * 7) % 5 - 2) * 0.008); bk.rotation.y = ((i * 11) % 7 - 3) * 0.02; c.add(bk); yb += h2; i++; }
    }
    const lipM = P.M.darkWood || matt(0x5a3e2a);
    for (const sz of [-1, 1]) { const lp = rbox(len, 0.07, 0.04, 0.008, lipM); lp.rotation.z = dir * a; lp.position.set(foot[0] + (dir * run) / 2, foot[1] + H / 2 + 0.02, sz * (W / 2 + 0.02)); c.add(lp); }
    // the trestles: one near the top, one part way down — joiner's sawhorses: a deep beam under the board, two stout
    // legs splayed each side of it, a stretcher between each pair and a diagonal brace
    const legM = planks(0.3, 1, 0xc7a27c), beamM = planks(0.4, 1, 0xb88e62);
    const stick = (a2, b2, w, m) => { const d = new THREE.Vector3(b2[0] - a2[0], b2[1] - a2[1], b2[2] - a2[2]), L2 = d.length(), q = rbox(w, L2, w, 0.008, m); q.position.set((a2[0] + b2[0]) / 2, (a2[1] + b2[1]) / 2, (a2[2] + b2[2]) / 2); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); c.add(q); };
    for (const u of tab ? [] : [0.96, 0.55]) {
      const x = foot[0] + dir * run * u, y = foot[1] + H * u - th / Math.cos(a);
      if (y < 0.25) continue;
      // (the beam's top bevelled to the slope, so the board lies on it along its width, with no daylight between)
      const bh = 0.11, yb = y - bh / 2 / Math.cos(a), sp = Math.min(0.42, y * 0.3), zs = W / 2 - 0.02;
      const beam = rbox(0.16, bh, W + 0.36, 0.012, beamM); beam.position.set(x, yb, 0); beam.rotation.z = dir * a; c.add(beam);
      for (const sz of [-1, 1]) { const cl = rbox(0.05, 0.09, 0.05, 0.008, beamM); cl.position.set(x, y + 0.03, sz * (W / 2 + 0.07)); cl.rotation.z = dir * a; c.add(cl); }   // (cleats either side of the board)
      for (const sz of [-1, 1]) {
        const z = sz * zs, zl = sz * (zs + 0.12);
        for (const sx of [-1, 1]) stick([x + sx * 0.04, yb - bh / 2 + 0.01, z], [x + sx * sp, 0, zl], 0.075, legM);
        const ys = y * 0.32, k = 1 - ys / (yb - bh / 2), sw = sp * (1 - k) + 0.04 * k;
        stick([x - sw, ys, z + sz * 0.12 * (1 - k)], [x + sw, ys, z + sz * 0.12 * (1 - k)], 0.05, legM);
        stick([x - sw, ys, z + sz * 0.12 * (1 - k)], [x + 0.04, yb - bh / 2, z], 0.045, legM);
      }
      stick([x, y * 0.32, -zs - 0.08], [x, y * 0.32, zs + 0.08], 0.05, legM);
    }
  }

  /** A short slope on open ground: an earth bank with its face set in concrete, its back falling away on grass. */
  function embankment(s, len, depth) {
    // (seen from the side, and from not much higher than its top: its near edge is just clear of whatever is on it, or the
    // bank's own front half hides it)
    const half = Math.max(0.18, ...things.map((b) => ({ block: b.side * 0.5, object: (b.obj?.size[2] || 0.4) * 0.5 * (b.vscale || 1), car: 0.95, bus: 1.3, lorry: 1.3, motorbike: 0.4, creature: 0.35, person: 0.3, skier: 0.35 }[b.family] ?? 0.2)));
    depth = Math.max(depth, half * 2 + 0.3); const front = half + 0.14; let zs = front - depth / 2;
    const rise = s.to[1] > s.from[1], foot = rise ? s.from : s.to, a = (s.angle * Math.PI) / 180, dir = rise ? 1 : -1;
    const run = len * Math.cos(a), H = len * Math.sin(a), back = H / Math.tan(0.6), wide = depth + 1.6;
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(run, H); sh.lineTo(run + 0.6, H); sh.lineTo(run + 0.6 + back, 0); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: wide, bevelEnabled: false }); geo.translate(0, 0, front + 0.14 - wide);
    // (the slope of a roof: a timber cabin whose roof comes down to the ground on both sides, snow on it if it is icy)
    if (/roof/.test(String(s.is || ''))) {
      const icy = plan.snow || /\b(ic[ey]|snow\w*|frost\w*)\b/.test(plan.words || ''), g = group(), zf = front - 0.12, D = 7, tri = (k, d, m, z) => { const q = new THREE.Shape(); q.moveTo(-run * k, 0); q.lineTo(0, H * k); q.lineTo(run * k, 0); q.closePath(); const e = new THREE.ExtrudeGeometry(q, { depth: d, bevelEnabled: false }); e.translate(0, 0, z); return mesh(e, m); };
      const wood = matt(0x8a5a34, { roughness: 0.9 }), dark = matt(0x4e3220, { roughness: 0.95 }), trim = paint(0xf2ede0), roofM = icy ? matt(0xf4f8fc, { roughness: 0.45 }) : matt(0x7c3b2c, { roughness: 0.9 });
      g.add(tri(0.94, D - 0.7, wood, zf - D + 0.3)); for (let i = 1; i < Math.floor(H / 0.24); i++) { const y = i * 0.24, w = run * 0.94 * (1 - y / (H * 0.94)); if (w > 0.1) g.add(at(rbox(2 * w, 0.02, 0.02, 0.004, dark), 0, y, zf - 0.4)); }
      for (const q of [-1, 1]) { const r = mesh(new THREE.BoxGeometry(len + 0.1, 0.14, D), roofM); r.rotation.z = -q * a; r.position.set((q * run) / 2 - q * 0.07 * Math.sin(a), H / 2 - 0.07 * Math.cos(a), zf - D / 2); g.add(r); const f = mesh(new THREE.BoxGeometry(len + 0.1, 0.2, 0.05), dark); f.rotation.z = -q * a; f.position.set((q * run) / 2 - q * 0.12, H / 2 - 0.13, zf + 0.03); g.add(f); }
      const dh = Math.min(1.95, H * 0.6), dw = dh * 0.46; g.add(at(rbox(dw + 0.16, dh + 0.08, 0.05, 0.01, trim), 0, dh / 2 + 0.04, zf - 0.38), at(rbox(dw, dh, 0.06, 0.01, matt(0x2f5145)), 0, dh / 2, zf - 0.36), at(mesh(new THREE.SphereGeometry(0.035, 12, 8), steel), dw * 0.34, dh * 0.48, zf - 0.31));
      for (const q of [-1, 1]) { const wx = q * run * 0.42, wy = Math.min(H * 0.28, 1.1), wh = Math.min(0.62, H * 0.24); g.add(at(rbox(wh + 0.14, wh + 0.14, 0.05, 0.01, trim), wx, wy, zf - 0.38), at(rbox(wh, wh, 0.06, 0.01, glass), wx, wy, zf - 0.36), at(rbox(0.035, wh, 0.07, 0.005, trim), wx, wy, zf - 0.355), at(rbox(wh, 0.035, 0.07, 0.005, trim), wx, wy, zf - 0.355)); }
      const ch = Math.max(0.9, H * 0.3); g.add(at(rbox(0.55, ch, 0.55, 0.03, matt(0x9c5a44, { roughness: 1 })), -run * 0.4 * dir, H * 0.6 + ch / 2, zf - D * 0.6), at(rbox(0.68, 0.1, 0.68, 0.02, icy ? roofM : trim), -run * 0.4 * dir, H * 0.6 + ch, zf - D * 0.6));
      g.position.set(foot[0] + dir * run, foot[1], 0); c.add(g); return;
    }
    const bank = mesh(geo, c.grass ? c.grass(0.4, 0.4) : matt(0x6f9a55)); bank.scale.x = dir; bank.position.set(foot[0], foot[1] - 0.01, 0); c.add(bank);
    // the face: a slab of concrete along the slope, its edges kerbed
    const face = faceOf(s.is), earth = face === 'grass' || face === 'mud' || face === 'rock';   // (a grassy hill has no concrete on it; a drive has tarmac)
    if (earth && face === 'grass') return;
    const slab = mesh(new THREE.BoxGeometry(len + 0.02, 0.08, earth ? wide : depth), face === 'road' ? matt(0x4b4f55, { roughness: 0.95 }) : face === 'mud' ? matt(0x6b4e33, { roughness: 1 }) : face === 'rock' ? std({ map: texOf('rock', len / 2, depth / 2), color: 0x9a9184, roughness: 0.95 }) : P.M.concrete); if (earth) zs = front + 0.14 - wide / 2; slab.rotation.z = dir * a; slab.position.set(foot[0] + (dir * run) / 2, foot[1] + H / 2 - 0.035, zs); c.add(slab);
    if (!earth) for (const z of [zs - depth / 2 - 0.06, zs + depth / 2 + 0.06]) { const k = mesh(new THREE.BoxGeometry(len + 0.02, 0.1, 0.12), matt(0x8b8f93)); k.rotation.z = dir * a; k.position.set(foot[0] + (dir * run) / 2, foot[1] + H / 2 + 0.02, z); c.add(k); }
  }

  /** The box of the course: a bus, a lorry, a wall, a table, a building, or a container, its top exactly at the height. */
  function boxPiece(s) {
    const is = String(s.is || 'box').toLowerCase(), L = s.length, H = s.height, x0 = s.from[0], y0 = s.from[1];
    // (raised ground, a green up on its bank: earth with grass over it, its sides falling away, its near edge where it says)
    if (/\b(?:grassy bank|grassy mound|raised green)\b/.test(is)) { const D = Math.max(9, L * 0.7), e = Math.min(H * 0.9, 5), sh = new THREE.Shape(); sh.moveTo(x0, y0); sh.lineTo(x0 + Math.min(e * 0.25, L * 0.1), y0 + H); sh.lineTo(x0 + L, y0 + H); sh.lineTo(x0 + L + e * 1.6, y0); sh.closePath(); const m = mesh(new THREE.ExtrudeGeometry(sh, { depth: D, bevelEnabled: false }), matt(0x6f9f4c, { roughness: 1 })); m.position.z = -D / 2; const top = mesh(new THREE.BoxGeometry(L * 0.9, 0.04, D * 0.96), matt(0x93c76a, { roughness: 1 })); top.position.set(x0 + L * 0.55, y0 + H - 0.012, 0); c.add(m, top); return; }
    if (plan.net != null && /\bnet\b/.test(is)) return;   // (the court's: js/render/places3d.js)
    let o;
    // (a parked bus faces back along the course, its front and its door to whatever comes at it; its roof is the course's)
    const ob = obstacleOf(is), put = (g, x) => { g.position.x += x; c.add(g); }, O = () => smalls();
    // (a row of them, or as many as are said: each its own length, side by side along the course)
    const line = (one, len) => { const n = ob.row === true ? Math.max(2, Math.round(L / len)) : ob.row || 1; for (let i = 0; i < n; i++) { const q = one(L / n, i), f = group(); f.add(q); f.position.set(0, y0, 0); put(f, x0 + (L * (i + 0.5)) / n); } };
    if (ob.how === 'bus') return line((l) => { const q = coach(THREE, { L: l, H, color: 0xc8302c, pod: false, doors: -1 }).o; q.rotation.y = Math.PI; return q; }, 10);
    if (ob.how === 'lorry') return line((l) => lorry(l, H).o, 8);
    if (ob.how === 'car') return line((l, i) => { const q = P.car(/police/.test(is) ? 0xf2f4f6 : [0x2f6fb0, 0xb8322c, 0xd9d6cc, 0x3c6e4c, 0x2b2f36][i % 5]).o, f = group(q), B = new THREE.Box3().setFromObject(q), d = B.getSize(new THREE.Vector3()); f.scale.set(clamp(l / d.x, 0.7, 1.25), H / d.y, 1); return f; }, 4.6);
    if (ob.how === 'water') { const w = mesh(new THREE.BoxGeometry(L, 0.05, 60), std({ color: 0x3f8fb0, roughness: 0.12, metalness: 0.1 }), false), m = mesh(new THREE.BoxGeometry(L + 0.8, 0.03, 60), matt(0x7a6a4c), false); m.position.set(x0 + L / 2, y0 + 0.005, 0); w.position.set(x0 + L / 2, y0 + 0.01, 0); c.add(m, w); return; }
    if (ob.how === 'hollow') { const w = mesh(new THREE.BoxGeometry(L, 0.04, 14), matt(/bunker/.test(is) ? 0xe2cc94 : 0x4a3b2a), false); w.position.set(x0 + L / 2, y0 + 0.01, -2); c.add(w); return; }
    if (ob.how === 'tree') { const n = ob.row === true ? Math.max(3, Math.round(L / 4)) : ob.row || 1; c.add(SC.broadleaf(Array.from({ length: n }, (_, i) => ({ x: x0 + (L * (i + 0.5)) / n, y: y0, z: -0.2 + (i % 2) * 0.3, h: H })))); return; }
    if (ob.how === 'person') return line((l, i) => { const f = c.person(false, ob.who); f.scale.setScalar(H); f.rotation.y = Math.PI; return f; }, 0.7);
    if (ob.how === 'creature') return line((l) => { const A = creatureOf(ob.who), q = animal(THREE, A.key).outer; q.scale.setScalar(H / A.top); q.rotation.y = Math.PI; return group(q); }, 2.4);
    // (what has a side it is met on — a goal's mouth, a stand's front — faces what comes: its near edge where the course has it)
    if (ob.how === 'vantage') { const k = H / ob.v.top, q = O().build({ parts: ob.v.parts }, {}), f = group(q), w = ob.v.rigid ? clamp(k, 0.85, 1.25) : k; f.scale.set(-w, k, w); f.position.set(x0, y0, 0); c.add(f); return; }
    if (ob.how === 'object') { const one = ob.row === true ? L / Math.max(2, Math.round(L / Math.max(0.2, (ob.o.size[0] * H) / ob.o.size[1]))) : ob.row ? L / ob.row : L; return line(() => { const F = fitObstacle(ob.o.size, one, H), q = O().build(ob.o, {}), f = group(q); if (F.turn) q.rotation.y = Math.PI / 2; f.scale.set(F.k * F.stretch, F.k, F.k); return f; }, one); }
    if (ob.how === 'hedge' || ob.how === 'fence') o = fenceAcross(Math.max(L, 0.08), H, ob.how === 'hedge');
    else if (ob.how === 'wall') o = wall(L, H);
    else if (ob.how === 'table') o = table(L, H);
    // (something thrown at a real building: a house, a block of flats, its near wall where the course has it)
    else if (ob.how === 'building') { const q = L < 30 && (H > 4 || /barn|garage|shed|church|chimney|silo|windmill|lighthouse|tower/.test(is)) ? makeBuildings(THREE, { std, mesh, at, tex: c.tex, TEX: c.TEX, tiled }).build({ what: is, x: 0, h: H }) : null; if (q) { const f = group(); f.add(q); f.scale.x = -1; f.position.set(x0, y0, 0); c.add(f); return; } o = building(L, H); }
    else o = container(L, H);
    o.o.position.set(x0 + L / 2, y0, 0); c.add(o.o);
  }

  /** A single-deck bus, L long and H tall, its middle at the origin and its wheels on y = 0; the roof flat at H. */
  /** A box-van lorry, L long and H tall: its cab at the front, a deflector bringing the cab up flush to H. */
  function lorry(L, H, { flat = false } = {}) {
    const g = group(), W = 2.5, cab = Math.min(2.4, L * 0.24), boxL = L - cab - 0.15, floor = flat ? 1.2 : 1.05;
    const bodyM = paint(0xf3f1ea, { roughness: 0.5, clearcoat: 0.4 }), cabM = paint(0x2f5f9c);
    if (flat) {
      // a flatbed (someone rides on its back): a deck of planks at 1.2 m, low drop-sides, a headboard behind the cab
      g.add(at(rbox(boxL, 0.16, W, 0.02, planks(boxL / 1.6, W / 1.6, 0x3c3f43)), -L / 2 + boxL / 2, floor - 0.08, 0));   // (oiled dark grey: a pale board or a person on it stands out)
      for (const sz of [-1, 1]) g.add(at(rbox(boxL, 0.42, 0.06, 0.015, cabM), -L / 2 + boxL / 2, floor + 0.21, sz * (W / 2 - 0.03)));
      g.add(at(rbox(0.06, 0.42, W, 0.015, cabM), -L / 2 + 0.03, floor + 0.21, 0));
      g.add(at(rbox(0.1, 1.5, W, 0.02, matt(0x3c4248)), -L / 2 + boxL - 0.05, floor + 0.75, 0));
      for (let x = -L / 2 + 0.4; x < -L / 2 + boxL - 0.3; x += 1.1) for (const sz of [-1, 1]) g.add(at(mesh(new THREE.BoxGeometry(0.06, 0.44, 0.07), chrome, false), x, floor + 0.21, sz * (W / 2 - 0.02)));
    } else {
    g.add(at(rbox(boxL, H - floor, W, 0.06, bodyM), -L / 2 + boxL / 2, floor + (H - floor) / 2, 0));
    g.add(at(mesh(new THREE.BoxGeometry(boxL + 0.01, 0.34, W + 0.012), cabM, false), -L / 2 + boxL / 2, floor + 0.5, 0));
    for (let x = -L / 2 + 0.6; x < -L / 2 + boxL - 0.3; x += 1.2) g.add(at(mesh(new THREE.BoxGeometry(0.05, H - floor - 0.1, W + 0.02), matt(0xd8d6ce), false), x, floor + (H - floor) / 2, 0));
    }
    const ch = Math.min(H - 0.45, 2.8);
    // the cab: one shell from a side profile — the face upright to the dash, the windscreen raked back from it, the roof
    // rounded over into it, a high sleeper roof — not a box with a box on top
    { const top = flat ? 3.15 : H, cb = 0.5, yW = cb + (top - cb) * 0.45, xf0 = cab / 2, rk = 0.24;
      const prof = new THREE.Shape(); prof.moveTo(-cab / 2, cb); prof.lineTo(xf0, cb); prof.lineTo(xf0, yW); prof.lineTo(xf0 - rk, top - 0.32);
      prof.quadraticCurveTo(xf0 - rk - 0.06, top, xf0 - rk - 0.38, top); prof.lineTo(-cab / 2 + 0.14, top); prof.quadraticCurveTo(-cab / 2, top, -cab / 2, top - 0.14); prof.closePath();
      const cw = W - 0.1, cg = new THREE.ExtrudeGeometry(prof, { depth: cw, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 8 }); cg.translate(0, 0, -cw / 2);
      g.add(at(mesh(cg, cabM), L / 2 - cab / 2, 0, 0));
      const xF = L / 2, wsH = Math.hypot(rk, top - 0.32 - yW), ws = mesh(new THREE.BoxGeometry(0.03, wsH * 0.84, W - 0.42), glass, false);
      ws.position.set(xF - rk / 2 + 0.05, (yW + top - 0.32) / 2 + 0.02, 0); ws.rotation.z = Math.atan2(rk, top - 0.32 - yW); g.add(ws);
      for (const sz of [-1, 1]) g.add(at(mesh(new THREE.BoxGeometry(cab * 0.46, (top - 0.45 - yW) * 0.78, 0.02), glass, false), xF - rk - cab * 0.26, (yW + top - 0.4) / 2 + 0.04, sz * (W / 2 + 0.006)));
      g.add(at(rbox(0.28, 0.06, W - 0.3, 0.02, cabM), xF - rk + 0.04, top - 0.3, 0));   // the sun visor, over the screen
    }
    // the cab's face and fittings: a grille, a bumper, a sun visor, the door's shut line, its steps, mirrors on arms,
    // a fuel tank and side guards between the wheels — so it reads as a lorry and not a painted box
    const xf = L / 2, grilleM = matt(0x1c1f23, { roughness: 0.6 });
    g.add(at(rbox(0.05, ch * 0.3, W - 0.5, 0.02, grilleM), xf + 0.01, 0.5 + ch * 0.2, 0));
    for (let i = 1; i < 6; i++) g.add(at(mesh(new THREE.BoxGeometry(0.06, 0.025, W - 0.56), chrome, false), xf + 0.02, 0.5 + ch * 0.05 + (i * ch * 0.3) / 6, 0));
    g.add(at(rbox(0.22, 0.32, W + 0.04, 0.05, matt(0x26292d)), xf + 0.04, 0.5, 0));                                // the bumper

    for (const sz of [-1, 1]) {
      const z = sz * (W / 2 + 0.006);
      g.add(at(mesh(new THREE.BoxGeometry(0.02, ch * 0.62, 0.012), grilleM, false), xf - cab * 0.82, 0.5 + ch * 0.36, z));   // the door's back edge
      g.add(at(mesh(new THREE.BoxGeometry(0.16, 0.02, 0.012), chrome, false), xf - cab * 0.72, ch * 0.55, z));               // its handle
      for (const y of [0.32, 0.62]) g.add(at(rbox(0.5, 0.04, 0.22, 0.01, matt(0x9aa0a6, { metalness: 0.6, roughness: 0.4 })), xf - cab * 0.45, y, sz * (W / 2 - 0.06)));   // steps
      const arm = mesh(new THREE.BoxGeometry(0.04, 0.04, 0.42), black, false); arm.position.set(xf - 0.12, ch * 0.78, sz * (W / 2 + 0.21)); g.add(arm);
      g.add(at(rbox(0.1, 0.5, 0.24, 0.03, black), xf - 0.1, ch * 0.7, sz * (W / 2 + 0.44)));                            // the mirror
      g.add(at(mesh(new THREE.BoxGeometry(0.012, 0.42, 0.18), glass, false), xf - 0.16, ch * 0.7, sz * (W / 2 + 0.44)));
      g.add(at(rbox(boxL * 0.42, 0.34, 0.05, 0.02, matt(0x5d636a, { metalness: 0.5 })), -L / 2 + 2.95 + 0.6 + boxL * 0.21, 0.55, sz * (W / 2 - 0.08)));   // side guard
    }
    const tank = mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.1, 20), paint(0xb9bec4, { metalness: 0.8, roughness: 0.3 })); tank.rotation.z = Math.PI / 2; tank.position.set(xf - cab - 0.7, 0.62, W / 2 - 0.42); g.add(tank);
    g.add(at(mesh(new THREE.BoxGeometry(L - 0.2, 0.24, 1.1), black), 0, 0.62, 0));                                  // the chassis
    for (const sz of [-1, 1]) g.add(at(mesh(new THREE.BoxGeometry(0.04, 0.14, 0.3), lamp(0xfff4d6, 0.7), false), L / 2 + 0.02, 0.85, sz * (W / 2 - 0.32)));
    const wheels = wheelSet(g, [L / 2 - cab / 2, -L / 2 + 1.6, -L / 2 + 2.95], 0.52, W, 0.32);
    return { o: g, wheels, r: 0.52, L, H };
  }

  /** Wheels on axles at xs: tyre, hub, and a dark arch behind each. Returned to be spun. */
  function wheelSet(g, xs, R, W, tw) {
    const out = [], arch = matt(0x141518, { side: THREE.DoubleSide });
    for (const x of xs) for (const sz of [-1, 1]) {
      const w = group(); w.position.set(x, R, sz * (W / 2 - tw / 2 + 0.02));
      const t = mesh(new THREE.CylinderGeometry(R, R, tw, 30), rubber); t.rotation.x = Math.PI / 2; w.add(t);
      const h = mesh(new THREE.CylinderGeometry(R * 0.58, R * 0.58, tw + 0.01, 18), chrome); h.rotation.x = Math.PI / 2; w.add(h);
      for (let i = 0; i < 6; i++) { const nut = mesh(new THREE.CylinderGeometry(R * 0.05, R * 0.05, tw + 0.03, 6), black, false); nut.rotation.x = Math.PI / 2; nut.position.set(Math.cos(i) * R * 0.32, Math.sin(i) * R * 0.32, 0); w.add(nut); }
      g.add(w); out.push(w);
      const a = mesh(new THREE.CircleGeometry(R * 1.14, 28, 0, Math.PI), arch, false); a.position.set(x, R, sz * (W / 2 + 0.006)); if (sz < 0) a.rotation.y = Math.PI; g.add(a);
    }
    return out;
  }

  /** A wall of brick, L thick along the motion and H tall, with a coping. */
  function fenceAcross(L, H, hedge) {
    // (across the way it is met, thirty metres of it: palings on posts and rails, or a clipped hedge)
    const g = group(), Z = 30, m = hedge ? std({ color: 0x3f6a30, roughness: 1 }) : std({ map: texOf('wood', 1, 1), color: 0xe9e2d2, roughness: 0.85 }), n = Math.round(Z / 0.2);
    if (hedge) { g.add(at(rbox(Math.max(L, 0.5), H, Z, 0.12, m), 0, H / 2, -3)); return { o: g }; }
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.025, H - 0.06, 0.13), m, n), M = new THREE.Matrix4(); for (let i = 0; i < n; i++) im.setMatrixAt(i, M.makeTranslation(0, H / 2 + 0.03 - (i % 2) * 0.03, -3 - Z / 2 + (i + 0.5) * 0.2)); im.castShadow = im.receiveShadow = true; g.add(im);
    for (const y of [H * 0.25, H * 0.78]) g.add(at(mesh(new THREE.BoxGeometry(0.045, 0.09, Z), m), L / 2, y, -3)); for (let z = -Z / 2; z <= Z / 2 + 0.01; z += 2.5) g.add(at(mesh(new THREE.BoxGeometry(0.1, H, 0.1), m), L / 2, H / 2, z - 3));
    return { o: g };
  }
  function wall(L, H) {
    const g = group(), Wd = 8, brick = std({ map: texOf('stone', Math.max(1, Wd / 1.2), Math.max(1, H / 0.6)), color: 0xc07a5a, roughness: 0.92 });
    g.add(at(mesh(new THREE.BoxGeometry(L, H - 0.08, Wd), brick), 0, (H - 0.08) / 2, -Wd / 2 + 1.5));
    g.add(at(rbox(L + 0.08, 0.08, Wd + 0.04, 0.02, P.M.concrete), 0, H - 0.04, -Wd / 2 + 1.5));
    return { o: g };
  }
  /** A table, L long and H high, its top at H. */
  function table(L, H) {
    const g = group(), th = Math.min(0.06, H * 0.06);
    g.add(at(rbox(L, th, Math.max(0.8, L * 0.5), 0.01, P.M.oak), 0, H - th / 2, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(at(rbox(0.07, H - th, 0.07, 0.01, P.M.darkWood), sx * (L / 2 - 0.08), (H - th) / 2, sz * (Math.max(0.8, L * 0.5) / 2 - 0.08)));
    return { o: g };
  }
  /** A low building: concrete and glass, its flat roof at H. */
  function building(L, H) {
    const g = group(), D = Math.max(8, L * 0.8);
    const win = c.tex ? c.tex('scene3d-windows', 256, 256, (q, w, h) => { q.fillStyle = '#cfc9bd'; q.fillRect(0, 0, w, h); for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const gr = q.createLinearGradient(0, y * 128 + 30, 0, y * 128 + 100); gr.addColorStop(0, '#3b4a5c'); gr.addColorStop(1, '#22303f'); q.fillStyle = gr; q.fillRect(x * 128 + 16, y * 128 + 30, 96, 70); } }) : null;
    const m = win ? std({ map: tiled(win, Math.max(1, Math.round(D / 3.5)), Math.max(1, Math.round(H / 3.2))), roughness: 0.6 }) : P.M.concrete;
    g.add(at(mesh(new THREE.BoxGeometry(L, H, D), m), 0, H / 2, -D / 2 + 1.4));
    g.add(at(rbox(L + 0.2, 0.25, D + 0.2, 0.04, P.M.concrete), 0, H - 0.125, -D / 2 + 1.4));
    return { o: g };
  }
  /** A steel shipping container, L long and H tall: ribbed sides, painted. */
  function container(L, H) {
    const g = group(), W = 2.44, m = paint(0x2f6f9a, { clearcoat: 0.2, roughness: 0.55, metalness: 0.3 });
    g.add(at(mesh(new THREE.BoxGeometry(L, H, W), m), 0, H / 2, 0));
    const n = Math.floor(L / 0.28), rib = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, H - 0.2, W + 0.04), m, n), M4 = new THREE.Matrix4();
    for (let i = 0; i < n; i++) rib.setMatrixAt(i, M4.makeTranslation(-L / 2 + 0.25 + (i * (L - 0.5)) / Math.max(n - 1, 1), H / 2, 0));
    rib.castShadow = true; g.add(rib);
    for (const sx of [-1, 1]) g.add(at(mesh(new THREE.BoxGeometry(0.12, H, W + 0.08), matt(0x1f4a68)), sx * (L / 2 - 0.06), H / 2, 0));
    return { o: g };
  }

  /** A well, cut through along the motion: the ground at its lip behind the cut, the cut face of the earth, half the shaft, the water. */
  function well(s) {
    const R = s.width / 2, xc = s.from[0] + R, lip = s.from[1], yW = lip - s.depth, X = 2400, Z = 2400;
    const bottom = yW - Math.max(8, s.depth * 0.3), W = Math.max(70, s.depth * 1.6);
    // the ground behind the cut, with a half-round bite where the shaft is
    const sh = new THREE.Shape(); sh.moveTo(-X, 0); sh.lineTo(-R, 0); sh.absarc(0, 0, R, Math.PI, 0, true); sh.lineTo(X, 0); sh.lineTo(X, Z); sh.lineTo(-X, Z); sh.closePath();
    const top = mesh(new THREE.ShapeGeometry(sh, 32), ground(0.125), false); top.rotation.x = -Math.PI / 2; top.position.set(xc, lip, 0); c.add(top);
    // the cut face: the earth in four plain layers (turf and topsoil, clay, sandstone, grey rock), their joins wandering
    // a little, the shaft's notch open in it; one mesh, coloured at its corners
    // turf, dark topsoil, orange clay, a band of gravel, pale sandstone, grey shale, and the rock the water stands on
    const bands = [[0, 0x3e2c20], [-0.7, 0x6a4a30], [-1.8, 0xa8703f], [-s.depth * 0.18, 0x9a8a70], [-s.depth * 0.26, 0xc9b088], [-s.depth * 0.55, 0x8d8478], [-s.depth * 0.8, 0x5e5a56]].map(([y, h]) => [y, new THREE.Color(h)]);
    const bandAt = (x, y) => { let k = 0; for (let i = 1; i < bands.length; i++) if (y < bands[i][0] + (i > 1 ? 0.9 * (noise2(x * 0.08 + i * 7, i) - 0.5) + 0.35 * (noise2(x * 0.4, i * 3) - 0.5) : 0.15 * (noise2(x, 1) - 0.5))) k = i; return k; };
    const xs = [], ys = [];
    for (let x = -W; x <= W + 1e-9; x += x > -6 && x < 6 ? 0.25 : 1.5) xs.push(Math.abs(x) < 1e-9 ? 0 : x);
    for (const e of [-R, R]) if (!xs.some((v) => Math.abs(v - e) < 1e-6)) xs.push(e);
    xs.sort((a, b) => a - b);
    for (let y = 0; y >= bottom - lip - 1e-9; y -= y > -2 ? 0.1 : 0.4) ys.push(y);
    if (!ys.some((v) => Math.abs(v - (yW - lip - 0.6)) < 1e-6)) ys.push(yW - lip - 0.6);
    ys.sort((a, b) => b - a);
    // the cut face painted as what it is, bed by bed (12 m to a repeat across, the whole height down): turf and roots,
    // a crumbly topsoil, mottled clay with stones in it, a bed of rounded gravel, sandstone in thin beds with its
    // cross-bedding, laminated shale, and jointed rock at the bottom
    const HT = lip - bottom, face = c.tex ? (() => { try { return c.tex(`scene3d-strata2-${Math.round(s.depth * 10)}`, 512, 4096, (g, w, h) => paintStrata(g, w, h, bands.map(([y, col]) => [-y / HT, col.getHex()]), HT), true); } catch { return null; } })() : null;
    if (face) { face.wrapS = THREE.RepeatWrapping; face.wrapT = THREE.ClampToEdgeWrapping; face.needsUpdate = true; }
    const pos = [], col = [], uvs = [], idx = [], tint = new THREE.Color(), wet = new THREE.Color(0x3c3730);
    for (const y of ys) for (const x of xs) {
      pos.push(xc + x, lip + y, 0.0); uvs.push(x / 12, 1 + y / HT);
      const b = face ? new THREE.Color(0xffffff) : bands[bandAt(x, y)][1], v = 0.9 + 0.16 * noise2(x * 0.7, y * 0.9) + 0.06 * (noise2(x * 3.1, y * 2.7) - 0.5);
      tint.copy(b).multiplyScalar(v);
      if (!face && bandAt(x, y) === 3) tint.multiplyScalar(0.8 + 0.4 * noise2(x * 5.3, y * 5.9));                  // (the gravel: pebbles in it)
      if (y < yW - lip + 2.5) tint.lerp(wet, smooth(yW - lip + 2.5, yW - lip - 1.5, y) * 0.45);   // (darker where the water stands in the ground)
      tint.multiplyScalar(1 - 0.35 * smooth(-2, -s.depth, y) * smooth(0, 6, Math.abs(x)));          // (and darker with depth, away from the light of the shaft)
      if (y > -0.12 && !face) tint.set(0x5c8a3c);   // (the turf)
      col.push(tint.r, tint.g, tint.b);
    }
    const nx = xs.length, inNotch = (x, y) => x > -R + 1e-6 && x < R - 1e-6 && y > yW - lip - 0.6 + 1e-6;
    for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const xm = (xs[i] + xs[i + 1]) / 2, ym = (ys[j] + ys[j + 1]) / 2;
      if (inNotch(xm, ym)) continue;
      const a = j * nx + i, b2 = a + 1, cc = a + nx, d = cc + 1; idx.push(a, cc, b2, b2, cc, d);
    }
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); cg.setIndex(idx); cg.computeVertexNormals();
    const cutM = face ? std({ vertexColors: true, roughness: 0.96, map: face }) : std({ vertexColors: true, roughness: 0.97, map: texOf('rock', W / 6, (lip - bottom) / 6) });
    if (face) cutM.userData.peekTint = [0.55, 0.42, 0.3];
    c.add(mesh(cg, cutM, false));
    // the lining cut through: a band of dressed stone either side of the shaft, the disturbed ground round it darker
    const lin = std({ map: tiledP(PT.stone(), 0.25, s.depth / 2.4) || texOf('stone', 1, s.depth / 0.6), color: 0xc8beb0, roughness: 0.9 }), dug = std({ map: texOf('rock', 0.5, (s.depth + 0.6) / 1.0), color: 0x7a6248, roughness: 1 });   // (the backfill behind the lining: clay and broken stone, not a flat brown)
    for (const sx of [-1, 1]) {
      c.add(at(mesh(new THREE.BoxGeometry(0.34, s.depth + 0.6, 0.06), lin, false), xc + sx * (R + 0.17), lip - (s.depth + 0.6) / 2, 0.03));
      c.add(at(mesh(new THREE.BoxGeometry(0.5, s.depth + 0.6, 0.04), dug, false), xc + sx * (R + 0.34 + 0.25), lip - (s.depth + 0.6) / 2, 0.02));
    }
    // the shaft's back half, lined with stone, darker as it goes down
    const deep = s.depth + 0.6, shaft = new THREE.CylinderGeometry(R, R, deep, 40, 24, true, Math.PI / 2, Math.PI), sp = shaft.attributes.position, col2 = [];
    for (let i = 0; i < sp.count; i++) { const u = (sp.getY(i) + deep / 2) / deep, v = 0.24 + 0.34 * Math.pow(u, 0.8); col2.push(v, v * 0.96, v * 0.9); }   // (dark low down, never black: the water's light comes back up it)
    shaft.setAttribute('color', new THREE.Float32BufferAttribute(col2, 3));
    c.add(at(mesh(shaft, std({ map: tiledP(PT.stone(), 2, deep / 2.4) || texOf('stone', 4, deep / 1.2), color: 0xc2b8a8, roughness: 0.92, side: THREE.DoubleSide, vertexColors: true })), xc, yW - 0.6 + deep / 2, 0));
    // a scale down the shaft: a white tick every metre on the lining's cut face, a longer one every five
    { const ticks = [], M4 = new THREE.Matrix4(); for (let d = 1; d < s.depth; d += 1) ticks.push(d);
      const tk = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), std({ color: 0xf4f1e8, roughness: 0.6, emissive: 0x333333 }), ticks.length);
      ticks.forEach((d, i) => { const long = d % 5 === 0, w = long ? 0.3 : 0.14; tk.setMatrixAt(i, M4.compose(new THREE.Vector3(xc - R - 0.34 + w / 2 - 0.01, lip - d, 0.07), new THREE.Quaternion(), new THREE.Vector3(w, long ? 0.06 : 0.035, 0.01))); });
      c.add(tk); }
    // (the lining's last metres above the water, never black however little light gets down: lit by what the water
    // sends back up, a dim stone that needs no light of its own)
    { const foot = new THREE.CylinderGeometry(R * 0.992, R * 0.992, 3.2, 40, 1, true, Math.PI / 2, Math.PI);
      c.add(at(mesh(foot, new THREE.MeshBasicMaterial({ map: tiledP(PT.stone(), 2, 3.2 / 2.4) || null, color: 0x5a554c, side: THREE.DoubleSide }), false), xc, yW - 0.6 + 1.6, 0)); }
    // the water: its surface, dark, and its depth seen in the cut
    const surf = mesh(new THREE.CircleGeometry(R, 40, 0, Math.PI), std({ color: 0x2f6474, emissive: 0x153c48, emissiveIntensity: 0.9, roughness: 0.25, metalness: 0.05 }), false);   // (lit from the sky far above: a dark sheen, never a black hole) surf.rotation.x = -Math.PI / 2; surf.position.set(xc, yW + 0.002, 0); c.add(surf);
    c.add(at(mesh(new THREE.PlaneGeometry(2 * R, 0.6), std({ color: 0x15323c, roughness: 0.2 }), false), xc, yW - 0.3, 0.002));
    // the splash: rings on the water once the stone is in, and the sound's way back up the shaft, a front rising to the
    // top in the time the question gives
    const tLand = (plan.landings || []).find((e) => e.on && String(e.on).startsWith(`${s.id}.`))?.t;
    if (fin(tLand)) {
      const rings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 40, 1, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0xe8f4f8, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(xc, yW + 0.01, 0); c.add(m); return m; });
      c.live((t, done, now) => rings.forEach((m, i) => {
        const age = t >= tLand - 1e-6 ? (done ? ((now / 1000) % 1.8) : t - tLand) - i * 0.3 : -1;
        m.visible = age > 0; if (!m.visible) return;
        const rr = Math.min(R * 0.97, 0.08 + age * 0.9); m.scale.setScalar(rr); m.material.opacity = 0.55 * (1 - rr / R);
      }));
      const tH = fin(plan.heard) && plan.heard > tLand ? plan.heard : null;
      if (tH) {
        const fronts = [0, 1, 2].map((i) => {
          const m = new THREE.Mesh(new THREE.SphereGeometry(R * 0.96, 32, 6, Math.PI / 2, Math.PI, 0, Math.PI / 2.6), new THREE.MeshBasicMaterial({ color: 0x8fe3ff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
          m.scale.y = 0.45; c.add(m); return { m, lag: i * 0.07 };
        });
        c.live((t) => fronts.forEach(({ m, lag }) => {
          const u = (t - tLand - lag) / (tH - tLand);
          m.visible = u > 0 && u < 1.04; if (!m.visible) return;
          m.position.set(xc, yW + (lip - yW) * Math.min(u, 1), 0); m.material.opacity = (lag ? 0.28 : 0.55) * (1 - Math.max(0, u - 0.9) * 8);
        }));
      }
    }
    // the well head: half a ring of stone, its coping, a winch under a little roof, a bucket on the rim
    const Ro = R + 0.32, ring = (ri, ro, h) => { const q = new THREE.Shape(); q.moveTo(ro, 0); q.absarc(0, 0, ro, 0, Math.PI, false); q.lineTo(-ri, 0); q.absarc(0, 0, ri, Math.PI, 0, true); q.closePath(); const gq = new THREE.ExtrudeGeometry(q, { depth: h, bevelEnabled: false, curveSegments: 28 }); gq.rotateX(-Math.PI / 2); return gq; };
    c.add(at(mesh(ring(R, Ro, 0.72), std({ map: tiledP(PT.stone(), 0.35, 0.35) || texOf('stone', 1.4, 1.4), color: 0xe0d6c4, roughness: 0.9 })), xc, lip, 0));
    c.add(at(mesh(ring(R - 0.04, Ro + 0.07, 0.1), P.M.concrete), xc, lip + 0.72, 0));
    // (the cut through the ring's stones, its face a shade darker)
    for (const sx of [-1, 1]) c.add(at(mesh(new THREE.BoxGeometry(Ro - R, 0.72, 0.01), matt(0x8f8676), false), xc + sx * (R + Ro) / 2, lip + 0.36, 0.004));
    const wood = P.M.darkWood, pz = -0.3;
    for (const sx of [-1, 1]) c.add(at(rbox(0.14, 2.5, 0.14, 0.02, wood), xc + sx * (Ro + 0.16), lip + 1.25, pz));
    const drum = mesh(new THREE.CylinderGeometry(0.11, 0.11, 2 * Ro + 0.2, 16), wood); drum.rotation.z = Math.PI / 2; drum.position.set(xc, lip + 1.85, pz); c.add(drum);
    const crank = rbox(0.05, 0.36, 0.05, 0.01, P.M.steel); crank.position.set(xc + Ro + 0.3, lip + 1.72, pz + 0.04); c.add(crank);
    for (const sz of [-1, 1]) { const rf = rbox(2 * Ro + 0.9, 0.05, 0.95, 0.01, std({ map: texOf('wood', 3, 1), color: 0x7a4a2a, roughness: 0.8 })); rf.rotation.x = sz * 0.55; rf.position.set(xc, lip + 2.62 - 0.2, pz + sz * 0.4); c.add(rf); }
    const bx = xc + Ro + 0.55, bz = -0.4, bucket = group(mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.26, 18, 1, true), std({ map: texOf('wood', 2, 1), color: 0x9a6a3c, roughness: 0.8, side: THREE.DoubleSide })), at(mesh(new THREE.CircleGeometry(0.12, 18), wood), 0, -0.12, 0));
    bucket.children[1].rotation.x = -Math.PI / 2; const hoop = mesh(new THREE.TorusGeometry(0.15, 0.008, 6, 20, Math.PI), steel); hoop.position.y = 0.13; bucket.add(hoop);
    bucket.position.set(bx, lip + 0.13, bz); c.add(bucket);
    const rope = P.cord(0.012); rope.set({ x: bx, y: lip + 0.3, z: bz }, { x: xc + 0.1, y: lip + 1.74, z: pz }); c.add(rope.o);
    // the one who let it go, leaning over the rim to listen
    const stone = things[0], hand = stone ? stone.pos(0) : { x: xc, y: lip + 1.1 };
    const fig = c.person(); fig.scale.setScalar(1.75); fig.position.set(xc - Ro - 0.3, lip, -0.25); c.add(fig);
    // the stone held out over the shaft; let go, the arm comes back and a hand goes to the ear, the knees give a little,
    // the head bends further over the dark: listening for the splash
    const reach = { lean: -0.5, chest: -0.3, head: -0.45, sN: 1.55, aN: 0.08, eN: 0.08, sF: 0.5, aF: 0.25, eF: 1.1, hN: 0.22, hF: 0.1, kN: 0.25, kF: 0.2, fN: -0.1, fF: -0.08 };
    const listen = { lean: -0.62, chest: -0.32, head: -0.75, sN: 0.9, aN: 0.12, eN: 1.2, sF: 2.4, aF: 0.35, eF: 2.5, hN: 0.42, hF: 0.3, kN: 0.55, kF: 0.48, fN: -0.2, fF: -0.18 };
    c.live((t, done, now) => { const u = smooth(0.15, 1.1, t), pose = {}; for (const k in reach) pose[k] = lerp(reach[k], listen[k], u) + (k === 'head' ? 0.04 * Math.sin(now / 900) : 0); fig.userData.animate?.({ act: 'stand', u: t, now, pose }); });
    void hand;
  }

  /** A spring fixed to a wall: a real coil, squeezed as the engine squeezes it; a smooth floor up to it. */
  function spring(sp) {
    const x0 = sp.contact[0], y0 = sp.contact[1], L0 = sp.len0, R = sp.coilR, wire = R * 0.23, turns = Math.max(7, Math.round(L0 / (R * 0.9))), ay = sp.axisY;
    const floor = (plan.surfaces || []).find((q) => q.id === `${plan.shapes.find((s) => s.piece === 'spring')?.id || 'spring'}.floor`);
    if (floor) { const x2 = Math.min(floor.x2, x0 + L0 + 0.45); const f = mesh(new THREE.PlaneGeometry(x2 - floor.x1, plan.indoor ? 0.9 : 1.6), plan.indoor ? planks(1.5, (x2 - floor.x1) / 1.2, 0xd9c4a4, { polygonOffset: true, polygonOffsetFactor: -2 }) : std({ color: 0x9aa2a8, roughness: 0.35, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -2 }), false); f.rotation.x = -Math.PI / 2; f.position.set((floor.x1 + x2) / 2, y0 + 0.004, 0); c.add(f); }
    // the wall it is fixed to
    if (plan.indoor) {
      // indoors: a steel buffer bolted to the floor, its back braced
      const bh = Math.max(0.45, ay * 2 + 0.2), sm = matt(0x3d4650, { roughness: 0.45, metalness: 0.6 });
      c.add(at(rbox(0.16, bh, 0.8, 0.02, sm), x0 + L0 + 0.08 + 0.02, y0 + bh / 2, 0));
      c.add(at(rbox(0.5, 0.03, 0.9, 0.01, sm), x0 + L0 + 0.3, y0 + 0.015, 0));
      for (const sz of [-0.3, 0.3]) { const br = rbox(0.05, Math.hypot(0.4, bh * 0.8), 0.05, 0.01, sm); br.position.set(x0 + L0 + 0.32, y0 + bh * 0.4, sz); br.rotation.z = Math.atan2(0.4, bh * 0.8); c.add(br); }
    } else c.add(at(rbox(0.45, Math.max(1.3, ay * 2 + 0.6), 2, 0.03, P.M.concrete), x0 + L0 + 0.225 + 0.02, y0 + Math.max(1.3, ay * 2 + 0.6) / 2, 0));
    c.add(at(mesh(new THREE.BoxGeometry(0.03, R * 2.6, R * 2.6), steel), x0 + L0 + 0.005, y0 + ay, 0));
    const coilMat = std({ color: 0xc4ccd4, roughness: 0.22, metalness: 0.95 });   // (bright spring steel: it reads against the dark buffer)
    class Helix extends THREE.Curve { constructor(a, b) { super(); this.a = a; this.b = b; } getPoint(u, out = new THREE.Vector3()) { const q = u * turns * Math.PI * 2; return out.set(lerp(this.a, this.b, u), y0 + ay + R * Math.cos(q), R * Math.sin(q)); } }
    const coil = mesh(new THREE.BufferGeometry(), coilMat); c.add(coil);
    const plate = mesh(new THREE.CylinderGeometry(R * 1.2, R * 1.2, 0.035, 28), steel); plate.rotation.z = Math.PI / 2; c.add(plate);
    let last = -1;
    const set = (comp) => {
      if (Math.abs(comp - last) < 5e-4) return; last = comp;
      const a = x0 + comp + 0.02;
      coil.geometry.dispose(); coil.geometry = new THREE.TubeGeometry(new Helix(a, x0 + L0), turns * 22, wire, 8, false);
      plate.position.set(x0 + comp + 0.018, y0 + ay, 0);
    };
    set(0); c.live((t) => set(sp.compression(t)));
  }

  /** What a thing sets off from when nothing in the course is under it: a rock, or a low wall. */
  function support(s) {
    if (s.kind === 'thrower') return;   // (the stage's own person: js/render/world3d.js)
    const h = s.top - s.y, len = (s.len || 0.9) * 0.95 + 0.45;
    if (s.kind === 'mast') {
      // a tall stand on a tripod, an arm out from its top, and the open jaws of the clamp just over where the thing was held
      const xm = s.x - 0.7, H = h + s.r * 2 + 0.28, iron = paint(0x2c3a36, { roughness: 0.55 }), bar = (a, q, r, m) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...q).sub(A), l = d.length(), o = mesh(new THREE.CylinderGeometry(r, r, l, 16), m); o.position.copy(A).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); c.add(o); };
      bar([xm, s.y, -0.12], [xm, s.y + H + 0.15, -0.12], 0.026, steel); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; bar([xm, s.y + 0.75, -0.12], [xm + Math.cos(a) * 0.62, s.y + 0.02, -0.12 + Math.sin(a) * 0.62], 0.02, iron); }
      bar([xm - 0.12, s.y + H, -0.12], [s.x, s.y + H, -0.12], 0.016, steel); c.add(at(rbox(0.09, 0.09, 0.09, 0.015, iron), xm, s.y + H, -0.12)); bar([s.x, s.y + H, -0.12], [s.x, s.y + H, 0.02], 0.014, steel);
      for (const q of [-1, 1]) { bar([s.x, s.y + H, 0], [s.x + q * (s.r + 0.06), s.y + H - 0.12, 0], 0.011, iron); bar([s.x + q * (s.r + 0.06), s.y + H - 0.12, 0], [s.x + q * (s.r + 0.045), s.y + H - 0.28, 0], 0.011, iron); }
      return;
    }
    if (s.kind === 'rock') {
      const geo = new THREE.IcosahedronGeometry(1, 3), q = geo.attributes.position, v = new THREE.Vector3();
      for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i); const n = 1 + 0.26 * (noise2(v.x * 2.1 + 3, v.z * 2.3) - 0.5) + 0.12 * (noise2(v.y * 4, v.x * 4) - 0.5); q.setXYZ(i, v.x * n, v.y * n, v.z * n); }
      fracture(THREE, geo, P.rng(41), 9);   // (broken faces, flat and sharp-edged: a rock, not a loaf)
      // its top flattened where the feet go, and its foot sunk a little into the ground
      for (let i = 0; i < q.count; i++) { const y = q.getY(i); q.setY(i, Math.min(y, 0.72)); }
      geo.computeVertexNormals(); geo.computeBoundingBox();
      const bb = geo.boundingBox, sy = (h + 0.12) / (bb.max.y - bb.min.y);
      const m = mesh(geo, rockMat(false)); m.scale.set(len / (bb.max.x - bb.min.x), sy, 1.4 / (bb.max.z - bb.min.z)); m.position.set(s.x - 0.12 - ((bb.min.x + bb.max.x) / 2) * m.scale.x, s.top - bb.max.y * sy, 0);
      c.add(m);
      // an outcrop, not one stone on a lawn: lower rocks round it and behind it, scree at their feet
      const ro = P.rng(29), near = [], sc0 = [];
      for (const [dx, dz, k] of [[-0.9, -0.9, 0.75], [-1.6, 0.2, 0.55], [0.3, -1.3, 0.6], [-2.4, -1.1, 0.9], [-0.4, 0.9, 0.35], [0.9, -0.5, 0.3], [-3.2, 0.3, 0.45]]) near.push({ x: s.x + dx, y: s.y - 0.1, z: dz, s: Math.max(0.3, (h + 0.3) * k), sink: 0.3 });
      for (let i = 0; i < 26; i++) sc0.push({ x: s.x + (ro() - 0.7) * 4.5, y: s.y, z: (ro() - 0.5) * 3.4, s: 0.06 + ro() * 0.12 });
      c.add(SC.rocks(near, 0x9b8f80), SC.rocks(sc0, 0x8a8278));
    } else c.add(at(rbox(len, h, 1.2, 0.03, std({ map: texOf('stone', len / 0.9, h / 0.45), color: 0xb87656, roughness: 0.92 })), s.x - len / 2 + 0.2, s.y + h / 2, 0));
  }

  /** A tree with a branch out to where something leaves it, h up; and the squirrel, the cat or the monkey on it. */
  function treeStand({ x, h, who }) {
    const gy = groundAt(x + 0.2), bark = std({ color: 0x6a5138, roughness: 0.96, map: texOf('rock', 1, 5) }), T3 = (a, b, d) => new THREE.Vector3(a, b, d), R = clamp(h * 0.045, 0.2, 0.55), tx = x - clamp(h * 0.24, 1.2, 2.6), tz = -0.9, H = h * 1.35 + 1.4, q = T3(0, 0, 0);
    const limb = (pts, r0, r1) => { const cv = new THREE.CatmullRomCurve3(pts), n = 36, geo = new THREE.TubeGeometry(cv, n, 1, 14, false), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const u = Math.floor(i / 15) / n, r = lerp(r0, r1, u) * (1 + 0.08 * noise2(u * 14, i % 15)); cv.getPointAt(Math.min(1, u), q); p.setXYZ(i, q.x + (p.getX(i) - q.x) * r, q.y + (p.getY(i) - q.y) * r, q.z + (p.getZ(i) - q.z) * r); } geo.computeVertexNormals(); c.add(mesh(geo, bark)); };
    limb([T3(tx - 0.25, gy - 0.2, tz), T3(tx, gy + h * 0.4, tz + 0.08), T3(tx - 0.12, gy + h * 0.85, tz), T3(tx + 0.15, gy + H * 0.86, tz - 0.3)], R, R * 0.3);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3; limb([T3(tx - 0.2, gy + R * 1.8, tz), T3(tx - 0.2 + Math.cos(a) * R * 1.6, gy + 0.14, tz + Math.sin(a) * R * 1.6), T3(tx - 0.2 + Math.cos(a) * R * 3, gy - 0.12, tz + Math.sin(a) * R * 3)], R * 0.45, R * 0.12); }
    // (the branch it leaves: its top just under the point, and out of the way of what falls past it)
    const tip = R * 0.2; limb([T3(tx, h - 0.75, tz), T3(tx + (x - tx) * 0.45, h - 0.2, tz * 0.6), T3(x - 0.12, h - tip - 0.03, -0.06)], R * 0.42, tip);
    limb([T3(tx - 0.1, h * 0.72, tz), T3(tx - 1, h * 0.88, tz - 0.3), T3(tx - 2, h * 1.02, tz - 0.2)], R * 0.4, R * 0.12); limb([T3(tx, h + 0.4, tz), T3(tx + 1.1, h + 1.2, tz - 0.7), T3(tx + 1.9, h + 2.1, tz - 0.9)], R * 0.34, R * 0.1);
    c.add(SC.broadleaf([[0.1, 0.5, 1], [-1.7, -0.4, 0.8], [1.7, -1.5, 0.8], [0.2, -1.9, 0.9]].map(([a, d, s]) => ({ x: tx + a * (0.6 + h * 0.06), y: gy + h * 0.98 - 0.6, z: tz + d - 0.5, h: clamp(h * 0.62, 2.6, 6) * s })), { crowns: true }));
    if (!who) return;
    if (/monkey|chimp/.test(who)) { import('./models3d/monkey.js').then((m) => { const f = m.monkey(THREE); f.scale.setScalar(clamp(h * 0.24, 1.2, 2)); f.position.set(x - clamp(h * 0.09, 0.45, 0.9), h - tip * 1.4, 0.1); f.traverse?.((o) => { if (o.isMesh) o.castShadow = true; }); c.add(f); c.live((t, done, now) => f.userData.animate?.({ t: 0, now, falling: false, caught: false })); }).catch(() => {}); return; }
    const A = creatureOf(who) || creatureOf('cat'), a = animal(THREE, A.key), k = clamp((h * 0.075) / A.top, 1, 3.4); a.outer.scale.setScalar(k); a.outer.position.set(x - A.long * k * 0.5 - 0.15, h - tip - 0.03, -0.1); c.add(a.outer);
  }

  /** A lane over the hills, laid on the land's own line: tarmac, its edges worn, a dash down its middle. */
  function hillRoad() {
    const pts = plan.land.pts, xa = plan.frame.x0 - 260, xb = plan.frame.x1 + 260, X = [xa, ...pts.map((q) => q[0]).filter((x) => x > xa && x < xb), xb], fine = [];
    for (let i = 0; i + 1 < X.length; i++) { const n = Math.max(1, Math.ceil((X[i + 1] - X[i]) / 4)); for (let j = 0; j < n; j++) fine.push(X[i] + ((X[i + 1] - X[i]) * j) / n); } fine.push(xb);
    const strip = (z0, z1, up, mat, keep = () => true) => { const pos = [], idx = [], uv = []; fine.forEach((x, i) => { const y = Math.max(0, along(pts, x)) + up; pos.push(x, y, z0, x, y, z1); uv.push(x / 8, 0, x / 8, 1); if (i && keep(x)) { const a = i * 2 - 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const q = mesh(g, mat, false); q.receiveShadow = true; c.add(q); };
    const lay = (o, k) => std({ roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k, ...o });
    strip(-3.4, 3.2, 0.015, lay({ color: 0x8f8a78 }, 1)); strip(-3.05, 2.85, 0.03, lay({ color: 0x53565a }, 2));
    const posts = []; for (let x = Math.ceil(xa / 12) * 12; x < xb; x += 12) posts.push(x);
    const post = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.07, 1.15, 10).translate(0, 0.5, 0), matt(0x7a6248), posts.length), M4 = new THREE.Matrix4(); posts.forEach((x, i) => post.setMatrixAt(i, M4.makeTranslation(x, Math.max(0, along(pts, x)), -4.6))); post.castShadow = true; c.add(post);
    for (const h of [0.45, 0.95]) { const w = new THREE.CatmullRomCurve3(posts.map((x) => new THREE.Vector3(x, Math.max(0, along(pts, x)) + h, -4.6)), false, 'catmullrom', 0); c.add(mesh(new THREE.TubeGeometry(w, posts.length * 2, 0.012, 5), matt(0x9aa0a4), false)); }
    const dash = lay({ color: 0xf0eee4 }, 3); for (let x = Math.ceil(xa / 9) * 9; x < xb - 4; x += 9) { const g = new THREE.PlaneGeometry(3, 0.12).rotateX(-Math.PI / 2), y0 = Math.max(0, along(pts, x)), y1 = Math.max(0, along(pts, x + 3)), q = mesh(g, dash, false); q.position.set(x + 1.5, (y0 + y1) / 2 + 0.045, -0.1); q.rotation.z = Math.atan2(y1 - y0, 3); c.add(q); }
  }

  /** A flying saucer holding station at y over what it lifts, its beam down to it and on to the ground. */
  function saucer({ x, y, key }) {
    const g = smalls().build(objectOf('flying saucer')), b = byKey[key], gy = groundAt(x), L = y - gy; g.scale.setScalar(1.5); g.position.set(x, y, 0); c.add(g);
    const beam = mesh(new THREE.CylinderGeometry(1.4, 3.4, L, 40, 1, true).translate(0, -L / 2, 0), new THREE.MeshBasicMaterial({ color: 0x9dffc4, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }), false); beam.position.set(x, y + 0.2, 0); beam.renderOrder = 3; c.add(beam);
    const pool = mesh(new THREE.CircleGeometry(3.4, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xc8ffdc, transparent: true, opacity: 0.4, depthWrite: false }), false); pool.position.set(x, gy + 0.05, 0); c.add(pool);
    c.live((t, done, now) => { g.rotation.y = (now || 0) / 1600; g.position.y = y + 0.12 * Math.sin((now || 0) / 700); if (b) beam.material.opacity = 0.17 + 0.05 * Math.sin((now || 0) / 260); });
  }

  /** A grassy bank: level on top to its edge at x, its face falling away over `run` to the ground below. */
  function bankOf({ x, h, run }) {
    const W = Math.max(60, plan.frameW || 0), zB = -34, zF = Math.max(9, h * 1.2), nz = 40, prof = [[-W, 0], [-W * 0.4, 0], [-6, 0], [-1.6, 0], [0, 0], ...[0.12, 0.28, 0.46, 0.64, 0.8, 0.92, 1].map((u) => [run * u, u * u * (3 - 2 * u) * 0.35 + u * 0.65])], pos = [], idx = [], uv = [];
    prof.forEach(([dx, d], r) => { for (let j = 0; j <= nz; j++) { const z = zF + ((zB - zF) * j) / nz, off = Math.max(0, Math.abs(z) - 1.6), w = r >= 4 ? -Math.min(off * off * 0.03, 9) + (noise2(z * 0.2, 5) - 0.5) * Math.min(off, 4) * 0.5 - Math.min(off, 1) * 0.2 : 0, X = x + dx + w; pos.push(X, h * (1 - d) - (d === 1 ? 0.05 : 0.004), z); uv.push(X / 4, (z + h * d) / 4); } });
    for (let r = 0; r + 1 < prof.length; r++) for (let j = 0; j < nz; j++) { const a = r * (nz + 1) + j, b = a + nz + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setIndex(idx); G.computeVertexNormals(); const turf = c.grass ? c.grass(1, 1).clone() : matt(0x6f9a55); turf.side = THREE.DoubleSide; c.add(mesh(G, turf));
    const sh = new THREE.Shape(); sh.moveTo(x - W, 0); prof.forEach((_, r) => { const i = r * (nz + 1) * 3; sh.lineTo(pos[i], Math.max(0, pos[i + 1])); }); sh.closePath(); const end = mesh(new THREE.ShapeGeometry(sh), turf); end.position.z = zF; c.add(end);
    const T = []; for (let i = 0; i < 90; i++) { const z = lerp(zB, zF, SC.rnd()); if (Math.abs(z) < 2) continue; T.push({ x: x - SC.rnd() * 26 - Math.min(Math.max(0, Math.abs(z) - 1.6) ** 2 * 0.03, 9) - 1.5, y: h, z, s: 0.2 + 0.25 * SC.rnd() }); } c.add(SC.tufts(T));
  }

  /** A hole in a small bank of turf, its mouth to whatever runs for it: the mouth at x, r high. */
  function holeIn({ x, y, way, r }) {
    const R = r * 2.6, g = group(), geo = new THREE.SphereGeometry(1, 40, 20, 0, TAU, 0, Math.PI / 2), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.12 * (noise2(p.getX(i) * 3 + 5, p.getZ(i) * 3 + 2) - 0.5); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } geo.computeVertexNormals();
    const bank = mesh(geo, c.grass ? c.grass(0.5, 0.5) : matt(0x6f9a55)); bank.scale.set(R, R * 0.72, R * 0.9); bank.position.set(way * R * 0.98, -0.01, 0); g.add(bank);
    // (its mouth, turned a little to whoever is looking: bare earth round a dark way in)
    const m = group(), earth = matt(0x7a5636, { roughness: 1 }), dark = std({ color: 0x120c08, roughness: 1 }); const rim = mesh(new THREE.TorusGeometry(r * 0.62, r * 0.16, 12, 32), earth); rim.position.y = r * 0.5; const inn = mesh(new THREE.CircleGeometry(r * 0.62, 32), dark, false); inn.position.set(0, r * 0.5, 0.01); m.add(rim, inn);
    m.rotation.y = -way * 0.75; m.position.set(way * R * 0.22, 0, R * 0.5); g.add(m); g.position.set(x, y, 0); c.add(g);
  }

  /** A shelf of bare rock on the Moon or Mars, level on top to its edge at x, broken down its face, stones fallen to its foot. */
  function rockLedge({ x, h }) {
    const mars = plan.place === 'mars', rnd = P.rng(47), R = (a, b) => a + rnd() * (b - a), nz = 44, nd = 12, W = 26, zF = 9, zB = -17, P0 = [], C0 = [], I = [], hi = new THREE.Color(mars ? 0xc07a4c : 0xb4b7bd), lo = new THREE.Color(mars ? 0x7d4228 : 0x74777e), q = new THREE.Color();
    // across it from the back of the shelf to its lip, then down the face to the ground; jittered where nothing stands on it
    const rows = [[-W, 0], [-W * 0.5, 0], [-5, 0], [-1.5, 0], [-0.02, 0], ...Array.from({ length: nd }, (_, i) => [0, (i + 1) / nd])];
    rows.forEach(([dx, d], r) => { for (let j = 0; j <= nz; j++) {
      const z = zF + ((zB - zF) * j) / nz, mid = clamp((Math.abs(z) - 1) / 3, 0, 1), w = noise2(z * 0.35 + 3, 1.7) - 0.5, step = Math.floor(d * 3.2) / 3.2;
      const out = d ? 0.12 * h * step + 0.15 * h * d * d + (noise2(z * 0.9, d * 5) - 0.5) * 0.28 * Math.min(h, 3) * (0.35 + 0.65 * mid) : 0, back = r >= 4 ? mid * w * 2.6 - mid * 0.4 : 0;
      P0.push(x + dx + out + back, d ? h * (1 - d) - (d === 1 ? 0.1 : 0) : h - 0.01, z);
      q.copy(hi).lerp(lo, clamp(d * 0.7 + (noise2(z * 0.5, d * 9 + 4) - 0.5) * 0.7, 0, 1)); C0.push(q.r, q.g, q.b);
    } });
    for (let r = 0; r + 1 < rows.length; r++) for (let j = 0; j < nz; j++) { const a = r * (nz + 1) + j, b = a + nz + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C0, 3)); G.setIndex(I); G.computeVertexNormals(); c.add(mesh(G, std({ vertexColors: true, roughness: 1, flatShading: true, side: THREE.DoubleSide })));
    // its near end, closed
    const at3 = (r) => P0.slice(r * (nz + 1) * 3, r * (nz + 1) * 3 + 2), near = new THREE.Shape(); near.moveTo(x - W, 0); near.lineTo(x - W, h - 0.01); for (let r = 4; r < rows.length; r++) near.lineTo(at3(r)[0], Math.max(0, at3(r)[1])); near.closePath();
    const end = mesh(new THREE.ShapeGeometry(near), std({ color: mars ? 0x9c5a38 : 0x8d9097, roughness: 1, side: THREE.DoubleSide })); end.position.z = zF; c.add(end);
    const stones = []; for (let i = 0; i < 46; i++) { const z = R(zB * 0.8, zF); if (Math.abs(z) < 1.4) continue; stones.push({ x: x + 0.35 * h + R(0, 2.4), y: 0, z, s: R(0.08, 0.42) * clamp(h * 0.6, 0.6, 2), sink: 0.3 }); } c.add(SC.rocks(stones, mars ? 0xa3603c : 0x9b9ea4));
  }

  /** Water from a hose: every drop of it follows the engine's one path, so the stream is that path, as far as the first has got. */
  function streamMover(b) {
    const [f0, f1] = b.flight || [b.t0, b.tEnd], N = 520, rnd = P.rng(31), p0 = b.pos(f0), v0 = b.vel(f0 + 1e-3), a = Math.atan2(v0.y, v0.x), span = Math.max(4, Math.hypot(b.pos(f1).x - p0.x, b.pos(f1).y - p0.y)), k = clamp(span * 0.1, 1, 4.5);
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshPhysicalMaterial({ color: 0x58aee0, roughness: 0.08, transparent: true, opacity: 0.8, clearcoat: 1, depthWrite: false }), N), M = new THREE.Matrix4(), J = Array.from({ length: N }, () => [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5, 0.6 + rnd() * 0.8, rnd()]); m.frustumCulled = false; m.castShadow = true; c.add(m);
    const O = smalls(), noz = group(); noz.add(O.build({ parts: [{ s: 'lathe', p: [[0, -0.6], [0.06, -0.6], [0.065, -0.3], [0.045, -0.12], [0.03, 0], [0.02, 0], [0, -0.05]], at: [0, 0, 0], m: 'brass' }, { s: 'torus', R: 0.075, r: 0.018, at: [0, -0.5, 0], rot: [90, 0, 0], m: 'rubber' }] })); noz.scale.setScalar(k); noz.rotation.z = a - Math.PI / 2; noz.position.set(p0.x, p0.y, p0.z || 0); if (!b.pistol) c.add(noz);
    if (/\bfountain\b/.test(plan.words || '')) {
      // a stone fountain: a round basin of water, a pillar with a bowl on it, the nozzle at the bowl's middle (at the height the water leaves)
      const gy = groundAt(p0.x), R = clamp(span * 0.32, 1.1, 2.6), st = matt(0xcfc8ba, { roughness: 0.9 }), wat = new THREE.MeshPhysicalMaterial({ color: 0x4fa6d0, roughness: 0.06, clearcoat: 1 }), g = group(), top = Math.max(0.05, p0.y - gy);
      const ring = mesh(new THREE.LatheGeometry([[R * 0.9, 0], [R * 1.08, 0], [R * 1.08, 0.12], [R, 0.16], [R, 0.42], [R * 1.05, 0.46], [R * 1.05, 0.54], [R * 0.9, 0.54], [R * 0.9, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 64), st), pool = mesh(new THREE.CircleGeometry(R * 0.91, 56).rotateX(-Math.PI / 2), wat, false); pool.position.y = 0.4; g.add(ring, pool);
      noz.rotation.z = 0; const pil = mesh(new THREE.CylinderGeometry(0.1, 0.17, 0.5 + top, 24), st); pil.position.y = (0.5 + top) / 2 - 0.12; g.add(pil); g.position.set(p0.x, gy, 0); c.add(g); noz.scale.setScalar(0.6); noz.position.set(p0.x, p0.y + 0.02, 0);
    }
    const gy = groundAt(p0.x), bx = p0.x - Math.cos(a) * 0.55 * k, by = p0.y - Math.sin(a) * 0.55 * k, hose = new THREE.CatmullRomCurve3([new THREE.Vector3(bx, Math.max(by, gy + 0.05), 0), new THREE.Vector3(bx - 0.5 * k, gy + 0.06 * k, 0.1), new THREE.Vector3(bx - 1.6 * k, gy + 0.05 * k, 0.5 * k), new THREE.Vector3(bx - 2.8 * k, gy + 0.05 * k, -0.3 * k), new THREE.Vector3(bx - 4 * k, gy + 0.3 * k, -1.2 * k)]); if (!b.pistol && !/\bfountain\b/.test(plan.words || '')) c.add(mesh(new THREE.TubeGeometry(hose, 50, 0.05 * k, 10), matt(0xb8322a, { roughness: 0.8 })));
    const eng = /fire ?(engine|truck|fighter)|firem[ae]n|fire brigade/.test(plan.words || '') && (objectOf('fire engine') || null); if (eng) { const e = O.build(eng), L = eng.size[0]; e.position.set(bx - 4 * k - L / 2 + 0.5, gy, -1.6 * k); c.add(e); }
    // (a garden hose: held in both hands by someone standing there)
    else if (!b.pistol && p0.y - gy > 0.55 && p0.y - gy < 1.7 && k < 2.2) { const f = c.person(), sh = 1.42, arm = Math.atan2(0.56, gy + sh - by); f.scale.setScalar(1.76); f.position.set(bx - 0.3, gy, 0); c.add(f); c.live((t, done, now) => f.userData.animate?.({ act: 'stand', now, pose: { lean: 0.06, head: 0.1, sN: arm, sF: arm, eN: 0.25, eF: 0.25, aN: -0.18, aF: -0.18, hN: 0.22, hF: -0.18, kN: 0.12, kF: 0.12 } })); }
    c.live((t, done, now) => {
      const T = clamp(t, f0, f1) - f0, run = ((now || 0) / 1000) * 0.6, end = b.pos(f1), hit = t >= f1 - 1e-3;
      for (let i = 0; i < N; i++) {
        const j = J[i], u = ((i / N + run) % 1), age = u * T, q = b.pos(f0 + age), g = age / Math.max(f1 - f0, 1e-6), sp = (0.03 + 0.12 * g) * k, s = T < 1e-4 ? 0 : (0.075 + 0.1 * g) * k * j[3];
        if (hit && i % 6 === 0) { const w = (j[4] + run * 1.7) % 1; M.makeScale(s * 0.6 * (1 - w), s * 0.6 * (1 - w), s * 0.6 * (1 - w)); M.setPosition(end.x - w * 1.1 * k * Math.abs(j[0] + 0.3), end.y + (j[1] * 2.6 * w - 1.4 * w * w) * k, j[2] * 2.6 * w * k); } else { M.makeScale(s, s, s); M.setPosition(q.x + j[0] * sp, q.y + j[1] * sp, (q.z || 0) + j[2] * sp); }
        m.setMatrixAt(i, M);
      }
      m.instanceMatrix.needsUpdate = true;
    });
  }

  /** A trapeze under the big top: the bar on its two ropes from a rig on tall masts, the ring below, the tent all round. */
  function trapeze(l) {
    const [px, py] = l.pivot, gy = groundAt(px), W = l.L * 1.25 + 1.4, zt = -1.5, red = P.paint(0xc8322c), cream = matt(0xf6efdc), gold = P.paint(0xe6b23a), b = byKey[l.holds[0]], add = (m, x, y, z) => { m.position.set(x, y, z); c.add(m); return m; };
    for (const s of [-1, 1]) { add(mesh(new THREE.CylinderGeometry(0.09, 0.13, py - gy + 1, 20), red), px + s * W, gy + (py - gy + 1) / 2, zt); for (let i = 0; i < 5; i++) add(mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.28, 20), cream), px + s * W, gy + 0.6 + (i * (py - gy)) / 5, zt); add(mesh(new THREE.SphereGeometry(0.2, 24, 16), gold), px + s * W, py + 1.1, zt); add(P.rounded(0.1, 0.1, -zt + 0.3, 0.02, gold), px + s * 0.0 + s * 0.42, py + 0.05, zt / 2); }
    add(P.rounded(2 * W + 0.3, 0.14, 0.14, 0.03, gold), px, py + 0.12, zt);
    // the ring, its kerb, and the tent wall in stripes with a run of bulbs
    const R0 = W + 1.8, kerb = mesh(new THREE.TorusGeometry(R0, 0.16, 14, 90), red); kerb.rotation.x = Math.PI / 2; add(kerb, px, gy + 0.12, zt); add(mesh(new THREE.CylinderGeometry(R0, R0, 0.05, 80), matt(0xdcb77a)), px, gy + 0.01, zt); add(mesh(new THREE.CylinderGeometry(200, 200, 0.02, 60), matt(0x8a5a3c)), px, gy - 0.005, zt);
    const Rt = W * 2.4 + 5, n = 56, H = py - gy + 4.5; for (let i = 0; i < n; i++) { const q = mesh(new THREE.CylinderGeometry(Rt, Rt, H, 3, 1, true, (i / n) * TAU, TAU / n), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xd9473c : 0xfaf1dd, roughness: 1, side: THREE.BackSide }), false); if (Math.cos(((i + 0.5) / n) * TAU) < 0.55) add(q, px, gy + H / 2, zt); }
    const bulb = new THREE.MeshBasicMaterial({ color: 0xffe6a0 }); for (let i = 0; i < 60; i++) { const a = Math.PI * (0.62 + (i / 59) * 0.76), q = mesh(new THREE.SphereGeometry(0.09, 10, 8), bulb, false); add(q, px + (Rt - 0.3) * Math.sin(a), gy + H * 0.72 + 0.28 * Math.cos(i * 0.9), zt + (Rt - 0.3) * Math.cos(a)); }
    const cd = [-0.32, 0.32].map(() => { const q = P.cord(0.02, P.M.cord); c.add(q.o); return q; }), bar = mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.86, 14).rotateX(Math.PI / 2), P.M.steel); c.add(bar); if (!b) return;
    const reach = b.family === 'person' ? 2.13 : 0; c.live((t) => { const p = b.pos(t), n = Math.hypot(px - p.x, py - p.y) || 1, X = p.x + ((px - p.x) * reach) / n, Y = p.y + ((py - p.y) * reach) / n; [-0.32, 0.32].forEach((z, i) => cd[i].set({ x: px, y: py, z }, { x: X, y: Y, z })); bar.position.set(X, Y, 0); });
  }

  /** A swing in a park: a painted frame, a seat on two chains, a soft mat under it. */
  function playground(l) {
    const [px, py] = l.pivot, gy = groundAt(px), red = P.paint(0xc8322c), top = py + 0.05, b = byKey[l.holds[0]], up = new THREE.Vector3(0, 1, 0);
    const pole = (p, q, r = 0.045) => { const A = new THREE.Vector3(...p), D = new THREE.Vector3(...q).sub(A), m = mesh(new THREE.CylinderGeometry(r, r, D.length(), 18), red); m.position.copy(A).addScaledVector(D, 0.5); m.quaternion.setFromUnitVectors(up, D.normalize()); c.add(m); };
    const foot = Math.max(0.7, (top - gy) * 0.3); for (const z of [-0.95, 0.95]) for (const s of [-1, 1]) pole([px, top, z], [px + s * foot, gy, z * 1.12]); pole([px, top, -1.08], [px, top, 1.08], 0.05);
    const mat = P.rounded(Math.max(3.2, l.L * 1.7), 0.05, 2.2, 0.02, matt(0x8a5a44)); mat.position.set(px, gy + 0.012, 0); c.add(mat);
    const seat = P.rounded(0.26, 0.045, 0.5, 0.014, matt(0x23262b)), chain = matt(0x8d949c), cd = [-0.23, 0.23].map(() => { const q = P.cord(0.011, chain); c.add(q.o); return q; }); c.add(seat); if (!b) return;
    c.live((t) => { const p = b.pos(t); seat.position.set(p.x, p.y, 0); seat.rotation.z = Math.atan2(p.x - px, py - p.y); [-0.23, 0.23].forEach((z, i) => cd[i].set({ x: px, y: py, z }, { x: p.x, y: p.y, z })); });
  }

  /** A great tree whose branch comes forward over the swing, and the vine (or the rope) from it to whoever is on it. */
  function vine(l) {
    if (/\b(?:trapeze|circus|big top)\b/.test(plan.words || '')) return trapeze(l); if (l.seat) return playground(l);
    const [px, py] = l.pivot, gy = groundAt(px), bark = std({ color: 0x5d4630, roughness: 0.96, map: texOf('rock', 1, 5) }), zt = -3.4, b = byKey[l.holds[0]], green = !/rope|tyre/.test(plan.words || ''), T3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const limb = (pts, r0, r1, m = bark) => { const cv = new THREE.CatmullRomCurve3(pts), n = 40, geo = new THREE.TubeGeometry(cv, n, 1, 14, false), p = geo.attributes.position, q = T3(0, 0, 0); for (let i = 0; i < p.count; i++) { const u = Math.floor(i / 15) / n, r = lerp(r0, r1, u) * (1 + 0.09 * noise2(u * 14, i % 15)); cv.getPointAt(Math.min(1, u), q); p.setXYZ(i, q.x + (p.getX(i) - q.x) * r, q.y + (p.getY(i) - q.y) * r, q.z + (p.getZ(i) - q.z) * r); } geo.computeVertexNormals(); c.add(mesh(geo, m)); };
    const R0 = clamp(l.L * 0.09, 0.32, 0.85);
    limb([T3(px + 0.5, gy - 0.2, zt), T3(px + 0.2, gy + (py - gy) * 0.4, zt + 0.2), T3(px - 0.2, gy + (py - gy) * 0.8, zt), T3(px + 0.1, py + 3.2, zt - 0.4)], R0, R0 * 0.45);
    limb([T3(px, py - 0.5, zt + 0.1), T3(px - 0.1, py + 0.12, zt * 0.55), T3(px, py + R0 * 0.24, 0), T3(px + 0.25, py + 0.35, 1.5)], R0 * 0.42, R0 * 0.16);
    limb([T3(px - 0.1, py - 1.2, zt), T3(px - 1.8, py + 0.4, zt - 0.4), T3(px - 3.4, py + 1.5, zt - 0.2)], R0 * 0.4, R0 * 0.12); limb([T3(px + 0.1, py - 0.3, zt), T3(px + 1.9, py + 0.9, zt - 0.5), T3(px + 3.2, py + 2.0, zt - 0.6)], R0 * 0.36, R0 * 0.1);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; limb([T3(px + 0.4, gy + R0 * 1.6, zt), T3(px + 0.4 + Math.cos(a) * R0 * 1.7, gy + 0.18, zt + Math.sin(a) * R0 * 1.7), T3(px + 0.4 + Math.cos(a) * R0 * 3.2, gy - 0.15, zt + Math.sin(a) * R0 * 3.2)], R0 * 0.4, R0 * 0.12); }
    // its leaves, above the branch, and a forest close behind
    c.add(SC.broadleaf([[0, 0, 7], [-3.2, 0.2, 5.6], [3.1, 0.4, 5.6], [0.4, -1.4, 6]].map(([x, z, h]) => ({ x: px + x, y: py + 0.7, z: zt + z - 0.6, h: h * 0.8 }))));
    if (green) { const rj = P.rng(83), J = []; for (let i = 0; i < 26; i++) J.push({ x: px + (rj() - 0.5) * l.L * 7, y: gy, z: zt - 5 - rj() * 16, h: py + 2 + rj() * 6 }); c.add(SC.broadleaf(J)); const U = []; for (let i = 0; i < 160; i++) U.push({ x: px + (rj() - 0.5) * l.L * 6, y: gy, z: -2.4 - rj() * 9, s: 0.5 + rj() * 0.9 }); c.add(SC.undergrowth(U)); const vm = matt(0x4d6b2c); for (let i = 0; i < 9; i++) { const x = px + (rj() - 0.5) * 9, L = 2 + rj() * l.L * 0.6, z = zt + rj() * 1.4; limb([T3(x, py + 1.2, z), T3(x + 0.15, py + 1.2 - L * 0.5, z), T3(x, py + 1.2 - L, z + 0.1)], 0.035, 0.02, vm); } }
    const cd = P.cord(green ? 0.035 : 0.025, green ? matt(0x5c7a33) : P.M.cord); c.add(cd.o); if (!b) return;
    const loose = b.segs.find((s) => s.kind === 'fly')?.t0 ?? Infinity, reach = b.family === 'person' ? 2.0 : 0;
    c.live((t) => { const p = b.pos(t); const n = Math.hypot(px - p.x, py - p.y) || 1; if (t < loose) cd.set({ x: px, y: py, z: 0 }, { x: p.x + ((px - p.x) * reach) / n, y: p.y + ((py - p.y) * reach) / n, z: 0 }); else cd.set({ x: px, y: py, z: 0 }, { x: px + 0.4 * Math.sin((t - loose) * 2), y: py - l.L * 0.98, z: 0 }); });
  }

  /** Strings or rods from a bar held between two retort stands on the floor, a clamp at each pivot. */
  function gantry(ls) {
    const xs = [], top = Math.max(...ls.map((l) => l.pivot[1])), base = groundAt(ls[0].pivot[0]);
    for (const l of ls) for (const k of l.holds) { const b = byKey[k]; if (!b) continue; for (let i = 0; i <= 60; i++) xs.push(b.pos((plan.tMax * i) / 60).x); }
    for (const l of ls) xs.push(l.pivot[0] - l.L * 0.2, l.pivot[0] + l.L * 0.2);
    if (plan.bench) {
      // on a bench: one retort stand behind the swing, a boss on its rod holding an arm forward, and on the arm's end a
      // short cross-bar over the bench with a clamp at each pivot — nothing in the plane the bobs swing in but the strings
      // (the stand to one side of the swing and behind it, out of the plane the bobs swing in and clear of where B hangs;
      // from its boss an arm comes forward, and on the arm's end a short bar runs over the two pivots)
      const px = ls.map((l) => l.pivot[0]), xa = Math.min(...px) - 0.08, xr = Math.max(Math.max(...px) + 0.3, Math.max(...xs) + 0.45), zr = -0.42, yb = top + 0.045, xl = Math.min(xa, Math.min(...xs) - 0.45);   /* (the second stand beyond the swing's other end, clear of it) */   // (the stand well behind the plane the bobs swing in, its arm forward to the bar)
      const iron = paint(0x2c3a36, { roughness: 0.55, clearcoat: 0.2 }), knobM = matt(0x15161a), rodH = top + 0.2 - base;
      // (a stand at each end of the bar, the pair of them behind the swing: the bar is held at both ends, as a real
      // rig is, not cantilevered off one rod)
      for (const [x, sx] of [[xr, 1], [xl, -1]]) {
        c.add(at(rbox(0.3, 0.035, 0.2, 0.012, iron), x + sx * 0.06, base + 0.018, zr));
        c.add(at(mesh(new THREE.CylinderGeometry(0.0125, 0.0125, rodH, 14), steel), x, base + rodH / 2 + 0.035, zr));
      }
      const boss = (x, y, z, ry = 0) => { const q = group(at(rbox(0.05, 0.06, 0.07, 0.008, iron), 0, 0, 0)); const sc = mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.06, 8), steel); sc.rotation.z = Math.PI / 2; sc.position.x = 0.05; q.add(sc); const kn = mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.018, 12), knobM); kn.rotation.z = Math.PI / 2; kn.position.x = 0.085; q.add(kn); q.position.set(x, y, z); q.rotation.y = ry; c.add(q); };
      for (const x of [xr, xl]) {
        boss(x, yb, zr);
        c.add(at(mesh(new THREE.CylinderGeometry(0.009, 0.009, -zr + 0.04, 12).rotateX(Math.PI / 2), steel), x, yb, zr / 2 + 0.02));
        boss(x, yb, 0, Math.PI / 2);
      }
      const cb = mesh(new THREE.CylinderGeometry(0.009, 0.009, xr - xl, 12), steel); cb.rotation.z = Math.PI / 2; cb.position.set((xl + xr) / 2, yb, 0); c.add(cb);
      for (const l of ls) {
        c.add(at(rbox(0.035, 0.035, 0.03, 0.006, black), l.pivot[0], yb, 0));
        const hook = mesh(new THREE.TorusGeometry(0.008, 0.0025, 6, 14), P.M.brass); hook.position.set(l.pivot[0], l.pivot[1] + 0.008, l.pivot[2] || 0); c.add(hook);
        const cd = P.cord(l.kind === 'rod' ? 0.005 : 0.0032, l.kind === 'rod' ? steel : P.M.cord); c.add(cd.o);   // (a little thicker than life: a hairline is lost at the back of a room)
        const b = byKey[l.holds[0]]; if (!b) continue;
        const r = b.radius || 0.05;
        c.live((t) => { const p = b.pos(t), ux = l.pivot[0] - p.x, uy = l.pivot[1] - p.y, d = Math.hypot(ux, uy) || 1; cd.set({ x: l.pivot[0], y: l.pivot[1], z: p.z }, { x: p.x + (ux / d) * r * 1.1, y: p.y + (uy / d) * r * 1.1, z: p.z }); });
      }
      return;
    }
    const x0 = Math.min(...xs) - 0.4, x1 = Math.max(...xs) + 0.4, zf = 0, bar = 0.018;
    const barM = mesh(new THREE.CylinderGeometry(bar, bar, x1 - x0 + 0.1, 16), steel); barM.rotation.z = Math.PI / 2; barM.position.set((x0 + x1) / 2, top + 0.045, zf); c.add(barM);
    // a retort stand at each end: a heavy cast base, the rod up from its back, a boss clamping the bar, its screw
    const iron = paint(0x2c3a36, { roughness: 0.55, clearcoat: 0.2 }), knobM = matt(0x15161a);
    for (const [i, x] of [x0, x1].entries()) {
      const zb = zf - 0.06, rodH = top + 0.22 - base;
      c.add(at(rbox(0.2, 0.05, 0.4, 0.015, iron), x, base + 0.025, zb + 0.08));
      c.add(at(mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.03, 16), iron), x, base + 0.065, zb - 0.06));
      c.add(at(mesh(new THREE.CylinderGeometry(0.0125, 0.0125, rodH, 14), steel), x, base + rodH / 2 + 0.05, zb - 0.06));
      c.add(at(mesh(new THREE.SphereGeometry(0.014, 10, 8), steel), x, base + rodH + 0.05, zb - 0.06));
      // the boss: a block on the rod, the bar through it, a screw out of the side with a knurled head
      c.add(at(rbox(0.06, 0.07, 0.12, 0.008, iron), x, top + 0.045, (zb - 0.06 + zf) / 2));
      const scr = mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.07, 8), steel); scr.rotation.z = Math.PI / 2; scr.position.set(x + (i ? 0.06 : -0.06), top + 0.045, zf - 0.03); c.add(scr);
      const kn = mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.02, 12), knobM); kn.rotation.z = Math.PI / 2; kn.position.set(x + (i ? 0.1 : -0.1), top + 0.045, zf - 0.03); c.add(kn);
    }
    for (const l of ls) {
      c.add(at(rbox(0.05, 0.05, 0.045, 0.008, black), l.pivot[0], top + 0.045, zf));
      const hook = mesh(new THREE.TorusGeometry(0.008, 0.0025, 6, 14), P.M.brass); hook.position.set(l.pivot[0], l.pivot[1] + 0.008, l.pivot[2] || 0); c.add(hook);
      const cd = P.cord(l.kind === 'rod' ? 0.005 : 0.0032, l.kind === 'rod' ? steel : P.M.cord); c.add(cd.o);   // (a little thicker than life: a hairline is lost at the back of a room)
      const k = l.holds[0], b = byKey[k];
      if (!b) continue;
      const r = b.radius || 0.05;
      c.live((t) => { const p = b.pos(t), ux = l.pivot[0] - p.x, uy = l.pivot[1] - p.y, d = Math.hypot(ux, uy) || 1; cd.set({ x: l.pivot[0], y: l.pivot[1], z: p.z }, { x: p.x + (ux / d) * r * 1.1, y: p.y + (uy / d) * r * 1.1, z: p.z }); });
    }
  }

  /** A tower crane on the high ground beside the pivot: lattice mast, jib out over the pivot, trolley, cable to what it holds. */
  function crane(l) {
    const P0 = l.pivot, k = l.holds[0], b = byKey[k], st = (plan.cranes || []).find((q) => q.link === l.id) || {}, gy = plan.groundY || groundAt;
    const side = st.side ?? (gy(P0[0] - 8) >= gy(P0[0] + 8) ? -1 : 1), xm = st.xm ?? P0[0] + side * 9, zm = st.zm ?? -4.5;
    const yb = st.yb ?? gy(xm), jibY = st.jibY ?? P0[1] + 0.9, yTop = st.yTop ?? jibY + 1.5;
    const yellow = paint(0xf2b42a, { roughness: 0.5, clearcoat: 0.3 }), grey = matt(0x6a6e74, { roughness: 0.6, metalness: 0.4 });
    // a lattice of thin members between points: one instanced mesh
    const members = [];
    const member = (a, bq, th = 0.08) => members.push([a, bq, th]);
    const S = 1.6, h = yTop - yb - 0.12;
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [u * S / 2, v * S / 2]);
    for (const [u, v] of corners) member([xm + u, yb + 0.12, zm + v], [xm + u, yTop, zm + v], 0.14);
    const bays = Math.max(2, Math.round(h / S));
    for (let i = 0; i <= bays; i++) {
      const y = yb + 0.12 + (h * i) / bays, y2 = yb + 0.12 + (h * (i + 1)) / bays;
      for (let j = 0; j < 4; j++) { const [u, v] = corners[j], [u2, v2] = corners[(j + 1) % 4]; member([xm + u, y, zm + v], [xm + u2, y, zm + v2]); if (i < bays) member([xm + u, y, zm + v], [xm + u2, y2, zm + v2]); }
    }
    // the jib towards the pivot and beyond it, the counter-jib behind
    const dx = P0[0] - xm, dz = (P0[2] || 0) - zm, dl = Math.hypot(dx, dz), ex = dx / dl, ez = dz / dl, nx = -ez, nz = ex;
    const jl = dl + 4.5, cl = st.counter ?? 7.5, jw = 0.7, jh = 1.3;
    const J = (s, w, y) => [xm + ex * s + nx * w, y, zm + ez * s + nz * w];
    const jb = Math.max(2, Math.round(jl / 1.6));
    for (let i = 0; i < jb; i++) {
      const s0 = (jl * i) / jb, s1 = (jl * (i + 1)) / jb;
      member(J(s0, -jw, jibY), J(s1, -jw, jibY)); member(J(s0, jw, jibY), J(s1, jw, jibY)); member(J(s0, 0, jibY + jh * (1 - 0.5 * s0 / jl)), J(s1, 0, jibY + jh * (1 - 0.5 * s1 / jl)));
      member(J(s0, -jw, jibY), J(s0, jw, jibY), 0.06); member(J(s0, -jw, jibY), J(s1, 0, jibY + jh * (1 - 0.5 * s1 / jl)), 0.06); member(J(s0, jw, jibY), J(s1, 0, jibY + jh * (1 - 0.5 * s1 / jl)), 0.06);
    }
    for (let i = 0; i < 4; i++) { const s0 = (-cl * i) / 4, s1 = (-cl * (i + 1)) / 4; member(J(s0, -jw, jibY), J(s1, -jw, jibY)); member(J(s0, jw, jibY), J(s1, jw, jibY)); member(J(s1, -jw, jibY), J(s1, jw, jibY), 0.06); member(J(s0, -jw, jibY), J(s1, jw, jibY), 0.06); }
    // the cat head and its ties
    const apex = [xm, yTop + 5.2, zm];
    for (const [u, v] of corners) member([xm + u * 0.5, yTop + 0.5, zm + v * 0.5], apex, 0.12);
    member(apex, J(jl * 0.62, 0, jibY + jh * 0.69), 0.05); member(apex, J(-cl, 0, jibY + 0.4), 0.05);
    const geo = new THREE.BoxGeometry(1, 1, 1), lat = new THREE.InstancedMesh(geo, yellow, members.length), M4 = new THREE.Matrix4(), Qn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), Sc = new THREE.Vector3(), Pm = new THREE.Vector3();
    members.forEach(([a, q, th], i) => { d.set(q[0] - a[0], q[1] - a[1], q[2] - a[2]); const len = d.length(); Qn.setFromUnitVectors(up, d.normalize()); lat.setMatrixAt(i, M4.compose(Pm.set((a[0] + q[0]) / 2, (a[1] + q[1]) / 2, (a[2] + q[2]) / 2), Qn, Sc.set(th, len, th))); });
    lat.castShadow = true; lat.receiveShadow = true; c.add(lat);
    // its footing, the slewing ring, the driver's cab, the counterweights
    // its footing: a concrete pad sunk flush with the ground, the mast's four legs bolted to it through steel plates
    // (set into the ground, its top a hand above the turf, weathered dark, and the ground round it trodden to earth)
    c.add(at(rbox(S + 1.4, 0.7, S + 1.4, 0.04, matt(0x6f6c66, { roughness: 0.97 })), xm, yb - 0.23, zm));
    for (const [u, v] of corners) { c.add(at(rbox(0.42, 0.06, 0.42, 0.01, grey), xm + u, yb + 0.15, zm + v)); for (const [du, dv] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) c.add(at(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.08, 6), steel), xm + u + du, yb + 0.2, zm + v + dv)); }
    // a site, not a lawn: a hardstanding of concrete round the mast, a fence of mesh panels round it on its feet, a site
    // cabin and a stack of pallets — open on the side the jib reaches out over
    { const pad = 12, conc = tintPeek(std({ map: texOf('sand', 3, 3), color: 0xb4b0a8, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2 }), [0.7, 0.69, 0.66]);
      const slab = mesh(new THREE.PlaneGeometry(pad, pad), conc, false); slab.rotation.x = -Math.PI / 2; slab.position.set(xm, yb + 0.03, zm); c.add(slab);
      const wr = SC.floor({ x: xm, z: zm, rx: pad * 0.75, rz: pad * 0.75, y: yb, tint: 0x9a8a6a }); c.add(wr);
      const netT = c.tex ? (() => { try { return c.tex('scene3d-heras', 64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo((i * w) / 4, 0); g.lineTo((i * w) / 4, h); g.stroke(); g.beginPath(); g.moveTo(0, (i * h) / 4); g.lineTo(w, (i * h) / 4); g.stroke(); } }, true); } catch { return null; } })() : null;
      const meshM = std({ color: 0xc9ccd0, metalness: 0.6, roughness: 0.45, side: THREE.DoubleSide, ...(netT ? { alphaMap: netT, alphaTest: 0.4 } : { transparent: true, opacity: 0.4 }) });
      const tubeM = std({ color: 0xb8bcc0, metalness: 0.7, roughness: 0.4 }), footM = matt(0x2d3035), half = pad / 2 + 0.5, open = -side;   // (open towards the pivot)
      const run = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 3.5)); for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n, x0 = lerp(ax, bx, u0), z0 = lerp(az, bz, u0), x1 = lerp(ax, bx, u1), z1 = lerp(az, bz, u1), w = Math.hypot(x1 - x0, z1 - z0); const pnl = mesh(new THREE.PlaneGeometry(w, 1.9), meshM, false); pnl.position.set((x0 + x1) / 2, yb + 1.05, (z0 + z1) / 2); pnl.rotation.y = -Math.atan2(z1 - z0, x1 - x0); c.add(pnl); c.add(at(mesh(new THREE.CylinderGeometry(0.025, 0.025, 2, 6), tubeM), x0, yb + 1.05, z0)); c.add(at(rbox(0.6, 0.12, 0.22, 0.02, footM), x0, yb + 0.06, z0)); } };
      const xn = xm - open * half, xf = xm + open * half;
      run(xn, zm - half, xn, zm + half); run(xn, zm - half, xf, zm - half); run(xn, zm + half, xf - open * 3, zm + half);
      // the site cabin and pallets, behind the mast
      const cabin = group(at(rbox(6, 2.6, 2.5, 0.05, matt(0x2f6aa0, { roughness: 0.7 })), 0, 1.4, 0), at(mesh(new THREE.BoxGeometry(1.2, 0.9, 0.02), glass, false), -1.2, 1.7, 1.26), at(rbox(0.9, 2, 0.04, 0.01, matt(0x2a2d33)), 1.6, 1.15, 1.26));
      cabin.position.set(xm - open * 3.2, yb, zm - 4); c.add(cabin);
      for (let i = 0; i < 4; i++) c.add(at(rbox(1.2, 0.14, 1, 0.01, planks(0.4, 0.4, 0xc8a878)), xm + open * 3.4, yb + 0.07 + i * 0.15, zm + 3.4));
    }
    c.add(at(rbox(2.2, 0.7, 2.2, 0.06, grey), xm, yTop + 0.35, zm));
    const cab = group(at(rbox(1.7, 1.9, 1.5, 0.12, yellow), 0, 0, 0), at(mesh(new THREE.BoxGeometry(0.04, 1.1, 1.2), glass, false), 0.86, 0.2, 0));
    cab.position.set(...J(1.6, -jw - 0.9, jibY - 0.4)); cab.rotation.y = -Math.atan2(ez, ex); c.add(cab);
    // the counterweights sit on a deck across the counter-jib's chords, a rail round it
    const deck = rbox(cl * 0.62, 0.14, jw * 2 + 0.5, 0.03, grey); deck.position.set(...J(-cl + cl * 0.31 + 0.1, 0, jibY + 0.02)); deck.rotation.y = -Math.atan2(ez, ex); c.add(deck);
    for (let i = 0; i < 3; i++) { const w = rbox(1.35, 1.7, jw * 2 + 0.2, 0.05, matt(0x9c9a94, { roughness: 0.9 })); w.position.set(...J(-cl + 0.85 + i * 1.42, 0, jibY + 0.09 + 0.85)); w.rotation.y = -Math.atan2(ez, ex); c.add(w); }
    for (const w of [-jw - 0.2, jw + 0.2]) { const a = J(-cl * 0.95, w, jibY + 1.1), q = J(-0.6, w, jibY + 1.1), rl = mesh(new THREE.BoxGeometry(Math.hypot(q[0] - a[0], q[2] - a[2]), 0.05, 0.05), yellow); rl.position.set((a[0] + q[0]) / 2, a[1], (a[2] + q[2]) / 2); rl.rotation.y = -Math.atan2(ez, ex); c.add(rl); for (let u = 0; u <= 4; u++) { const pq = J(-cl * 0.95 + ((cl * 0.95 - 0.6) * u) / 4, w, jibY + 0.55); c.add(at(mesh(new THREE.BoxGeometry(0.05, 1.1, 0.05), yellow), ...pq)); } }
    // the trolley over the pivot, its sheaves; the cable from there to the hook
    const tro = rbox(1.4, 0.45, 1.3, 0.05, grey); tro.position.set(P0[0], jibY - 0.12, P0[2] || 0); tro.rotation.y = -Math.atan2(ez, ex); c.add(tro);
    const cable = P.cord(0.025, black); c.add(cable.o);
    // the hook block: a yellow block between two sheaves, the swivel, the hook with its latch
    const hook = group(at(rbox(0.75, 0.95, 0.42, 0.06, yellow), 0, -0.45, 0));
    for (const sz of [-1, 1]) { const sh = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 20), grey); sh.rotation.x = Math.PI / 2; sh.position.set(0, -0.3, sz * 0.24); hook.add(sh); }
    hook.add(at(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.25, 10), steel), 0, -1.05, 0));
    const hk = mesh(new THREE.TorusGeometry(0.2, 0.06, 10, 20, Math.PI * 1.45), steel); hk.position.set(0, -1.38, 0); hk.rotation.z = Math.PI * 0.78; hook.add(hk);
    c.add(hook);
    if (!b) return;
    const attach = b.hang || 2.2, rel = plan.events.find((e) => e.body === k && e.kind === 'released') || (Number.isFinite(l.lets) ? { t: l.lets } : null), Lc = l.L - attach;
    let th0 = 0;
    if (rel) { const q = b.pos(rel.t); th0 = Math.atan2(q.x - P0[0], P0[1] - q.y); }
    c.live((t) => {
      let ex2, ey2, ez2;
      if (!rel || t < rel.t) {
        // held: the cable runs to the lifting frame on what it holds
        const p = b.pos(t);
        ex2 = p.x; ey2 = p.y + attach; ez2 = p.z;   // (the ring over the level car)
        // (a ball swung on it: along the cable, to the top of the ball)
        if (b.swung) { const dx = P0[0] - p.x, dy = P0[1] - p.y, d = Math.hypot(dx, dy) || 1, r = (b.size?.r || 0.5) + 0.1; ex2 = p.x + (dx / d) * r; ey2 = p.y + (dy / d) * r; }
      } else {
        // let go: the empty hook swings back under the trolley (decoration: the question is about the car)
        const u = t - rel.t, th = th0 * Math.cos(Math.sqrt((plan.g || 9.8) / Math.max(Lc, 1)) * u) * Math.exp(-u / 2.5);
        ex2 = P0[0] + Lc * Math.sin(th); ey2 = P0[1] - Lc * Math.cos(th); ez2 = P0[2] || 0;
      }
      cable.set({ x: P0[0], y: P0[1], z: P0[2] || 0 }, { x: ex2, y: ey2 + 0.05, z: ez2 });
      const tilt = Math.atan2(ex2 - P0[0], P0[1] - ey2); hook.position.set(ex2 - Math.sin(tilt) * 1.6, ey2 + Math.cos(tilt) * 1.6, ez2); hook.rotation.z = tilt;
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // the movers: each put where the engine has it, every frame

  /** Turn g to face f = b.face(t): which way along x, and its nose up by rz. */
  function turn(g, f) { g.rotation.set(0, f.dir < 0 ? Math.PI : 0, f.rz || 0); }

  /** A train: a flat wagon (where the thrower stands), one behind it, a diesel shunter ahead (js/render/models3d/roadsters.js). Its deck at the 1.2 m the engine has. */
  function kitTrain(b) {
    const k = 1.97, g = group();
    const fl = 2.7 * k, lc = locomotive(THREE, { rail: 0.34 });
    const roll = [], seats = (plan.riders || []).some((r) => r.host === b.key && r.spot === 'window'); g.add(seats ? carriage(fl, roll) : flatWagon(fl, roll)); const w2 = seats ? carriage(fl, roll) : flatWagon(fl, roll); w2.position.x = -(fl + 0.25); g.add(w2);
    lc.o.position.x = fl / 2 + 0.25 + lc.L / 2; g.add(lc.o);
    // crates on the wagon behind
    if (!seats) for (const [x, z, sz] of [[-(fl + 0.25) - 1.2, -0.4, 0.9], [-(fl + 0.25) - 1.0, 0.55, 0.75], [-(fl + 0.25) + 0.4, -0.35, 0.7]]) { const cr = P.block(sz, sz, sz, 'parcel'); cr.position.set(x, 1.2, z); g.add(cr); }
    c.add(g);
    c.live((t) => { const p = b.pos(t), back = b.face(t).dir < 0 ? -1 : 1; g.position.set(p.x, p.y, p.z); g.rotation.y = back < 0 ? Math.PI : 0; if (b.vscaleAt) g.scale.setScalar(b.vscaleAt(t)); lc.spin(p.x * back); for (const w of roll) w.rotation.z = (-p.x * back) / 0.42; });
    return g;
  }
  /** A passenger carriage on the flat wagon's own frame and wheels: two colours, a row of windows on each side, a roof. */
  function carriage(len, spin) {
    const w = flatWagon(len, spin), W = 2.7, y0 = 1.0, lower = paint(0x1f5f4a), upper = paint(0xf1ead8), roof = matt(0xb9bec2, { roughness: 0.6 }), pane = std({ color: 0x9fc4d6, roughness: 0.08, metalness: 0.4 }), frame = paint(0x174a39);
    w.add(at(rbox(len, 1.0, W, 0.06, lower), 0, y0 + 0.5, 0), at(rbox(len, 1.35, W - 0.04, 0.06, upper), 0, y0 + 1.6, 0), at(rbox(len + 0.1, 0.24, W - 0.1, 0.1, roof), 0, y0 + 2.36, 0));
    const n = Math.max(2, Math.floor((len - 0.8) / 1.25)), step = (len - 0.5) / n; for (let i = 0; i < n; i++) for (const sz of [-1, 1]) { const x = -len / 2 + 0.25 + (i + 0.5) * step; w.add(at(rbox(step * 0.8, 0.86, 0.05, 0.02, frame), x, y0 + 1.56, sz * (W / 2 - 0.02)), at(rbox(step * 0.8 - 0.12, 0.74, 0.06, 0.02, pane), x, y0 + 1.56, sz * (W / 2 - 0.01))); }
    return w;
  }
  /** A flat wagon len long: a planked deck at the 1.2 m the engine stands its rider on, low plank sides, steel stakes,
      a black underframe on two bogies whose wheels sit on the rails' heads (js: railway) and turn. */
  function flatWagon(len, spin) {
    const w = group(), F = 1.2, Wd = 2.6, R = 0.42, rail = 0.34, deckM = planks(Wd / 0.9, len / 1.6, 0xd8c09c), sideM = planks(1, len / 2, 0xb08a62), red = paint(0x7a2e24, { clearcoat: 0.2, roughness: 0.6 });
    w.add(at(rbox(len, 0.1, Wd, 0.015, deckM), 0, F - 0.05, 0));
    for (const sz of [-1, 1]) { w.add(at(rbox(len, 0.24, 0.1, 0.01, red), 0, F - 0.16, sz * (Wd / 2 + 0.02))); w.add(at(rbox(len - 0.2, 0.32, 0.06, 0.01, sideM), 0, F + 0.16, sz * (Wd / 2 - 0.03))); }
    for (const sx of [-1, 1]) w.add(at(rbox(0.06, 0.32, Wd - 0.1, 0.01, sideM), sx * (len / 2 - 0.13), F + 0.16, 0));
    for (let x = -len / 2 + 0.5; x <= len / 2 - 0.4; x += 1.4) for (const sz of [-1, 1]) w.add(at(rbox(0.07, 0.6, 0.07, 0.01, P.M.satin), x, F + 0.3, sz * (Wd / 2 + 0.06)));
    w.add(at(mesh(new THREE.BoxGeometry(len - 0.3, 0.3, 1.8), black), 0, F - 0.37, 0));
    for (const bx of [-len / 2 + 1.1, len / 2 - 1.1]) {
      w.add(at(rbox(1.9, 0.26, 2.0, 0.02, black), bx, rail + R + 0.02, 0));
      for (const ax of [-0.6, 0.6]) for (const sz of [-1, 1]) {
        const wh = group(), t = mesh(new THREE.CylinderGeometry(R, R, 0.1, 24), P.M.satin); t.rotation.x = Math.PI / 2; wh.add(t);
        for (let i = 0; i < 3; i++) { const sp = mesh(new THREE.BoxGeometry(0.05, R * 1.7, 0.11), black, false); sp.rotation.z = (i * Math.PI) / 3; wh.add(sp); }
        wh.position.set(bx + ax, rail + R, sz * 0.7175); w.add(wh); spin.push(wh);
      }
    }
    for (const sx of [-1, 1]) for (const sz of [-0.6, 0.6]) w.add(at(mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.3, 14), P.M.satin), sx * (len / 2 + 0.12), F - 0.32, sz).rotateZ(Math.PI / 2));
    return w;
  }
  /** An airport runway along x, as the set has it (js/scene/set.js runway): its width and its length from the threshold,
      its paint (full: the threshold's piano keys, the designation, the centre line dashed 30 m in 50, the aiming point,
      the touchdown zone's bars and the edge lines; threshold: the keys, the number and the edges; none), its lights
      (white edge lights every 60 m, amber over the last 600, green across the threshold and red across the end, the
      approach lights reaching 900 m out before it with their crossbar, the PAPI beside the aiming point), a parallel
      taxiway with its links, a terminal on its apron with airliners at the gates and a control tower, and a windsock.
      The threshold is where like3d.js puts it: the aiming point 300 m in, where a landing plane touches down. */
  function runway(R) {
    const S = R.rw, W = S.width, Lr = S.length, th = R.th, x1 = th + Lr, xm = th + Lr / 2, z0 = R.z ?? 0, mk = S.markings, g = group();
    const flat = (xa, xb, za, zb, mat, y = 0.05) => { const m = mesh(new THREE.PlaneGeometry(xb - xa, zb - za), mat, false); m.rotation.x = -Math.PI / 2; m.position.set((xa + xb) / 2, y, (za + zb) / 2); m.receiveShadow = true; g.add(m); return m; };
    const asphalt = (rx, ry, tint = [0.05, 0.055, 0.06], col = 0xb8b8b8) => tintPeek(std({ map: tiledP(PT.tarmac(), rx, ry) || texOf('tarmac', rx * 6, ry * 6), color: col, roughness: 0.9 }), tint);
    // the runway itself, its paved shoulders either side, the blast pad before its threshold and beyond its end
    flat(th, x1, z0 - W / 2, z0 + W / 2, asphalt(Lr / 30, W / 30), 0.06);
    for (const sz of [-1, 1]) flat(th - 60, x1 + 60, z0 + (sz < 0 ? -W / 2 - 7.5 : W / 2), z0 + (sz < 0 ? -W / 2 : W / 2 + 7.5), asphalt(Lr / 30, 0.3, [0.07, 0.07, 0.07], 0xcfcfcf), 0.045);
    for (const [xa, xb] of [[th - 60, th], [x1, x1 + 60]]) flat(xa, xb, z0 - W / 2, z0 + W / 2, asphalt(2, W / 30, [0.07, 0.07, 0.07], 0xcfcfcf), 0.055);
    const white = std({ color: 0xf3f2ee, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const yellow = std({ color: 0xf2c21b, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const bars = (list, mat) => { if (!list.length) return; const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat, list.length), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(); list.forEach(([x, zz, lx, lz], i) => im.setMatrixAt(i, M4.compose(V.set(x, 0.085, zz), Q, Sc.set(lx, 1, lz)))); im.receiveShadow = true; g.add(im); };
    // (the blast pads: yellow chevrons pointing at the runway)
    for (const [xa, dir] of [[th - 60, 1], [x1 + 60, -1]]) for (let k = 0; k < 3; k++) for (const sz of [-1, 1]) { const cm = mesh(new THREE.PlaneGeometry(Math.hypot(15, W / 2), 0.9).rotateX(-Math.PI / 2), yellow, false); const xc = xa + dir * (10 + k * 18); cm.position.set(xc, 0.075, z0 + sz * W / 4); cm.rotation.y = sz * dir * Math.atan2(15, W / 2) * -1; g.add(cm); }
    if (mk !== 'none') {
      const W2 = W / 2, list = [];
      // the edge lines along both sides, the whole length
      for (const sz of [-1, 1]) list.push([xm, z0 + sz * (W2 - 0.45), Lr, 0.9]);
      // the threshold bar and its piano keys, 30 m long, by the runway's width; the same at the far end
      const keys = W < 23 ? 4 : W < 30 ? 6 : W < 45 ? 8 : W < 60 ? 12 : 16, kw = 1.8, gap = (W - 6 - keys * kw) / (keys + 1);
      for (const [xs, dir] of [[th, 1], [x1, -1]]) {
        list.push([xs + dir * 1.5, z0, 1.8, W - 1.2]);
        for (let i = 0; i < keys; i++) { const zz = -W2 + 3 + gap * (i + 1) + kw * (i + 0.5) + (i >= keys / 2 ? gap * 0.6 : -gap * 0.6) * 0.5; list.push([xs + dir * (6 + 15), z0 + zz, 30, kw]); }
      }
      if (mk === 'full') {
        // the centre line: 30 m dashes, 20 m gaps, between the two designations
        for (let x = th + 90; x < x1 - 90 - 30; x += 50) list.push([x + 15, z0, 30, 0.9]);
        // the aiming point, 400 m in from each end: two broad blocks either side of the centre line
        const aw = W >= 45 ? 10 : W >= 30 ? 6 : 4, inner = W >= 45 ? 9 : W * 0.2;
        if (Lr >= 800) for (const [xs, dir] of [[th, 1], [x1, -1]]) for (const sz of [-1, 1]) list.push([xs + dir * (400 + 22.5), z0 + sz * (inner + aw / 2), 45, aw]);
        // the touchdown zone: bars in pairs, three, three, two, two, one, every 150 m (not on the aiming point)
        if (Lr >= 900) for (const [xs, dir] of [[th, 1], [x1, -1]]) for (const [d, k] of [[150, 3], [300, 3], [600, 2], [750, 2], [900, 1]]) {
          if (d > Lr / 2 - 60) continue;
          for (const sz of [-1, 1]) for (let i = 0; i < k; i++) list.push([xs + dir * (d + 11.25), z0 + sz * (inner + 1.5 + i * 3.3), 22.5, 1.8]);
        }
      }
      bars(list, white);
      // the designation: the runway's heading in tens of degrees, 9 m tall, read from the approach
      const num = (txt, x, dir) => { const t = painted(`scene3d-rwy-${txt}`, 256, 384, (q, w, h) => { q.clearRect(0, 0, w, h); q.fillStyle = '#fff'; q.font = 'bold 300px sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(txt, w / 2, h / 2 + 10); });
        if (!t) return; const m = mesh(new THREE.PlaneGeometry(Math.min(12, W * 0.32), 18).rotateX(-Math.PI / 2), std({ map: t, color: 0xf3f2ee, transparent: true, alphaTest: 0.4, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), false);
        m.rotation.y = dir > 0 ? -Math.PI / 2 : Math.PI / 2; m.position.set(x, 0.085, z0); g.add(m); };
      num('09', th + 54, 1); num('27', x1 - 54, -1);
    }
    // the lights: the fittings by day, and at night each one a glow
    const glowT = painted('scene3d-glow', 64, 64, (q, w, h) => { const gr = q.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.22, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.fillRect(0, 0, w, h); });
    const glows = (pts, color, size) => {
      if (!pts.length) return;
      const fit = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.16, 0.36, 8), std({ color: 0x9aa0a6, metalness: 0.5, roughness: 0.4 }), pts.length), lens = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 10, 6), std({ color, emissive: color, emissiveIntensity: night ? 4 : 0.7 }), pts.length), M4 = new THREE.Matrix4();
      pts.forEach(([x, y, zz], i) => { fit.setMatrixAt(i, M4.makeTranslation(x, y + 0.18, zz)); lens.setMatrixAt(i, M4.makeTranslation(x, y + 0.4, zz)); }); g.add(fit, lens);
      if (night && glowT) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(([x, y, zz]) => [x, y + 0.45, zz]), 3)); const pp = new THREE.Points(geo, new THREE.PointsMaterial({ map: glowT, color, size, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); pp.raycast = () => {}; g.add(pp); }
    };
    if (S.lights) {
      const edgeW = [], edgeA = [];
      for (let x = th; x <= x1 + 1e-6; x += 60) for (const sz of [-1, 1]) (x > x1 - 600 ? edgeA : edgeW).push([x, 0, z0 + sz * (W / 2 + 1.5)]);
      glows(edgeW, 0xfff4dc, night ? 7 : 4); glows(edgeA, 0xffb02a, night ? 7 : 4);   // (at night the edges are the runway: seen from the approach as two lines of light)
      const across = (x) => { const q = []; for (let zz = -W / 2; zz <= W / 2 + 1e-6; zz += 3) q.push([x, 0, z0 + zz]); return q; };
      glows(across(th - 1), 0x3cff6a, 4.5); glows(across(x1 + 1), 0xff3a2a, 4.5);
      // the approach lights: a bar of five every 30 m out to 900 m before the threshold, on stands rising as the ground falls away, a crossbar at 300 m
      const app = [];
      for (let d = 30; d <= 900; d += 30) for (let k = -2; k <= 2; k++) app.push([th - d, 0.3 + d * 0.004, z0 + k * 1.05]);
      for (let k = -7; k <= 7; k++) if (Math.abs(k) > 2) app.push([th - 300, 1.5, z0 + k * 1.5]);
      glows(app, 0xfff6e6, 5);
      const stands = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.08, 1, 6), std({ color: 0xe8642a, roughness: 0.7 }), 30), M4 = new THREE.Matrix4(), Sc = new THREE.Vector3(1, 1, 1), Q = new THREE.Quaternion(), V = new THREE.Vector3();
      for (let i = 0; i < 30; i++) { const d = 30 + i * 30, h = 0.3 + d * 0.004; stands.setMatrixAt(i, M4.compose(V.set(th - d, h / 2, z0), Q, Sc.set(2, h, 2))); } g.add(stands);
      // (by day they are their frames: a grey bar across each mast that the five lamps sit on, and the long crossbar at
      // 300 m — a line of them reaching out of the grass towards the plane, which reads as the way in to a runway)
      { const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.2, 5.4), std({ color: 0x6a6e72, metalness: 0.4, roughness: 0.5 }), 31);
        for (let i = 0; i < 30; i++) { const d = 30 + i * 30, h = 0.3 + d * 0.004; bars.setMatrixAt(i, M4.compose(V.set(th - d, h + 0.02, z0), Q, Sc.set(1, 1, 1))); }
        bars.setMatrixAt(30, M4.compose(V.set(th - 300, 1.52, z0), Q, Sc.set(1, 1, 22.6 / 5.4))); g.add(bars);
        for (const sz of [-1, 1]) for (const k of [4.5, 10.5]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.5, 6), std({ color: 0xe8642a, roughness: 0.7 })); m.position.set(th - 300, 0.75, z0 + sz * k); g.add(m); } }
      // (the centre line's flush lights, every 15 m: seen only at night)
      if (night) { const cl = []; for (let x = th + 15; x < x1; x += 15) cl.push([x, -0.3, z0]); glows(cl, 0xfffaf0, 2.2); }
      // the PAPI: four boxes on the left of the approach beside the aiming point, two showing white and two red to a plane on the glide path
      for (let k = 0; k < 4; k++) { const x = th + 300, zz = z0 - (W / 2 + 15 + k * 9), box_ = rbox(1.2, 0.7, 0.9, 0.05, matt(0x5a5e62)); box_.position.set(x, 0.55, zz); g.add(box_); glows([[x + 0.62, 0.15, zz]], k < 2 ? 0xffffff : 0xff3020, 5); }
    }
    // the taxiway: parallel, on the far side, joined to the runway at its ends and twice between; its yellow centre line and edges, its blue lights
    const tz = z0 - (W / 2 + 110), tw = 23;
    if (S.taxiway) {
      const tarm = asphalt(Lr / 30, 1, [0.06, 0.065, 0.07], 0xc4c4c4);
      flat(th - 30, x1 + 30, tz - tw / 2, tz + tw / 2, tarm, 0.04);
      const ylist = [[xm, tz, Lr + 60, 0.15]];
      for (const sz of [-1, 1]) for (const dd of [0.15, 0.45]) ylist.push([xm, tz + sz * (tw / 2 - dd), Lr + 60, 0.15]);
      for (const x of [th, th + Lr * 0.38, th + Lr * 0.68, x1]) {
        const za = tz + tw / 2, zb = z0 - W / 2 - 7.5;
        flat(x - 11.5, x + 11.5, za, zb, tarm, 0.042);
        ylist.push([x, (za + zb) / 2, 0.15, zb - za]);
        // (the holding position: two solid lines and two dashed, across the link, short of the runway)
        for (let k = 0; k < 4; k++) { const zz = zb - 30 - k * 0.45; if (k < 2) ylist.push([x, zz, 21, 0.15]); else for (let d = -10; d < 10; d += 2) ylist.push([x + d + 0.5, zz, 1, 0.15]); }
      }
      bars(ylist, yellow);
      if (S.lights) { const blue = []; for (let x = th - 30; x <= x1 + 30; x += 60) for (const sz of [-1, 1]) blue.push([x, 0, tz + sz * (tw / 2 + 1)]); glows(blue, 0x2e6bff, 3); }
    }
    // the terminal on its apron beyond the taxiway: a long glass hall, jet bridges, airliners at the gates, the control tower
    if (S.terminal) {
      const ax0 = th + Lr * 0.42, ax1 = ax0 + 420, za = tz - tw / 2 - 4, zb = za - 120;
      flat(ax0 - 20, ax1 + 20, zb - 10, za, std({ map: texOf('sand', 60, 20), color: night ? 0x4a4a4c : 0xd2d0ca, roughness: 0.92 }), 0.035);   // (at night the concrete is dark but for its floodlights' pools)
      const ylist = []; for (let k = 0; k < 6; k++) { const x = ax0 + 40 + k * 64; ylist.push([x, za - 40, 0.15, 60]); ylist.push([x, za - 70, 22, 0.15]); } bars(ylist, yellow);
      const hallT = painted('scene3d-terminal', 512, 128, (q, w, h) => { const gr = q.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9fb7c8'); gr.addColorStop(1, '#5f7686'); q.fillStyle = gr; q.fillRect(0, 0, w, h); q.fillStyle = 'rgba(30,40,48,0.55)'; for (let x = 0; x < w; x += 16) q.fillRect(x, 0, 2, h); q.fillRect(0, h * 0.48, w, 3); if (night) { q.fillStyle = 'rgba(255,226,160,0.55)'; for (let x = 4; x < w; x += 16) for (const y of [8, 70]) if ((x * 7 + y) % 5) q.fillRect(x, y, 10, 40); } });
      const hd = 46, hh = 17, hz = zb - hd / 2 + 4;
      const glassM = std({ color: 0xffffff, map: hallT ? tiled(hallT, 6, 1) : null, roughness: 0.15, metalness: 0.4, emissive: night ? 0xffcf8a : 0x000000, emissiveMap: night && hallT ? tiled(hallT, 6, 1) : null, emissiveIntensity: night ? 0.75 : 0.6 }), roofM = std({ color: 0xbfc3c7, metalness: 0.5, roughness: 0.45 });
      g.add(at(mesh(new THREE.BoxGeometry(ax1 - ax0, hh, hd), [roofM, roofM, roofM, roofM, glassM, glassM]), (ax0 + ax1) / 2, hh / 2, hz));
      { const roof = mesh(new THREE.CylinderGeometry(hd * 0.75, hd * 0.75, ax1 - ax0 + 6, 32, 1, false, -0.55, 1.1).rotateZ(Math.PI / 2), roofM); roof.position.set((ax0 + ax1) / 2, hh - hd * 0.75 * Math.cos(0.55) + 1.5, hz); g.add(roof); }
      const livs = [0xb8322c, 0x1d7a5a, 0x3a3a8a, 0x1d4f91];
      for (let k = 0; k < 4; k++) {
        const x = ax0 + 60 + k * 96, bz = hz + hd / 2;
        // the jet bridge: a corridor on a leg out to the plane's front door
        const br = rbox(3, 3, 22, 0.2, std({ color: 0xc9ccd0, metalness: 0.4, roughness: 0.5 })); br.position.set(x + 10, 5, bz + 11); g.add(br);
        g.add(at(rbox(0.5, 3.5, 0.5, 0.05, matt(0x55595e)), x + 10, 1.75, bz + 19));
        const P2 = airliner(THREE, { paint: painted, livery: livs[k], night }), pg = group(P2.o); pg.rotation.y = Math.PI / 2; pg.position.set(x - 2.5, 0, bz + 31); g.add(pg);
        if (night) c.live((t, done, now) => P2.lights(now + k * 377, false));
      }
      // at night the apron under its floodlights: tall masts, each head a glow, and under each a warm pool of sodium light
      // on the concrete (a lit decal, not a light: the hall, the planes at the gates and the apron read as lit from them)
      if (night) {
        const poolT = painted('scene3d-pool', 128, 128, (q, w, h) => { const gr = q.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,150,40,0.95)'); gr.addColorStop(0.45, 'rgba(240,120,30,0.45)'); gr.addColorStop(1, 'rgba(220,100,20,0)'); q.fillStyle = gr; q.fillRect(0, 0, w, h); });
        const masts = []; for (let k = 0; k < 6; k++) masts.push([ax0 + 20 + k * 76, za - 18]);
        const mastM = std({ color: 0x6d7378, metalness: 0.5, roughness: 0.5 });
        for (const [x, z] of masts) {
          g.add(at(mesh(new THREE.CylinderGeometry(0.25, 0.4, 30, 8), mastM), x, 15, z));
          if (poolT) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(70, 70).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: poolT, color: 0xffa040, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); pl.position.set(x, 0.08, z - 20); pl.raycast = () => {}; g.add(pl); }
        }
        glows(masts.map(([x, z]) => [x, 30.5, z]), 0xffc27a, 9);
      }
      // the control tower: a tapering shaft, a glass cab, its roof and masts
      { const tx = ax1 + 70, tzz = zb + 20, Ht = 48, tw_ = std({ color: 0xe4e1da, roughness: 0.8 });
        g.add(at(mesh(new THREE.CylinderGeometry(3.2, 4.4, Ht, 20), tw_), tx, Ht / 2, tzz));
        g.add(at(mesh(new THREE.CylinderGeometry(7.5, 5.8, 2.2, 10), tw_), tx, Ht + 1.1, tzz));
        g.add(at(mesh(new THREE.CylinderGeometry(7.2, 6.6, 4.4, 10, 1, true), std({ color: 0x5c7a90, roughness: 0.08, metalness: 0.6, emissive: night ? 0xbfe8cf : 0x000000, emissiveIntensity: night ? 0.9 : 0.8, side: THREE.DoubleSide })), tx, Ht + 4.4, tzz));
        g.add(at(mesh(new THREE.CylinderGeometry(8.2, 7.4, 1, 10), roofM), tx, Ht + 7.1, tzz));
        g.add(at(mesh(new THREE.CylinderGeometry(0.12, 0.12, 9, 6), roofM), tx + 2, Ht + 11.5, tzz));
        glows([[tx + 2, Ht + 15.6, tzz]], 0xff2a1a, 6); }
      // a hangar beyond, its arched roof
      { const hx = ax0 - 120, hzz = zb + 10; g.add(at(mesh(new THREE.BoxGeometry(90, 14, 60), std({ color: 0xa9b0a8, roughness: 0.7, metalness: 0.2 })), hx, 7, hzz)); const ar = mesh(new THREE.CylinderGeometry(46, 46, 60, 28, 1, false, -0.7, 1.4).rotateX(Math.PI / 2).rotateY(Math.PI / 2), std({ color: 0x9aa39c, metalness: 0.3, roughness: 0.6 })); ar.position.set(hx, 14 - 46 * Math.cos(0.7), hzz); ar.rotation.y = Math.PI / 2; g.add(ar); }
    }
    // the windsock: a pole, its ring and an orange-and-white cone streaming with the wind, near the threshold on the near side
    if (S.windsock) {
      const wx = th + 260, wz = z0 + W / 2 + 70, pole = std({ color: 0xd8d8d2, metalness: 0.4, roughness: 0.5 }), Hs = 6.5;
      g.add(at(mesh(new THREE.CylinderGeometry(0.08, 0.1, Hs, 10), pole), wx, Hs / 2, wz));
      const sockT = painted('scene3d-sock', 256, 32, (q, w, h) => { for (let i = 0; i < 5; i++) { q.fillStyle = i % 2 ? '#f6f4ee' : '#f06a1e'; q.fillRect((i * w) / 5, 0, w / 5 + 1, h); } });
      const sock = mesh(new THREE.CylinderGeometry(0.45, 0.22, 3.6, 18, 1, true).rotateZ(Math.PI / 2), std({ map: sockT, color: 0xffffff, roughness: 0.8, side: THREE.DoubleSide }));
      const sg = group(sock); sock.position.x = -1.8; sg.position.set(wx, Hs - 0.3, wz); sg.rotation.z = -0.18; sg.rotation.y = 0.4; g.add(sg);
      c.live((t, done, now) => { sg.rotation.y = 0.4 + 0.08 * Math.sin(now / 900); sock.scale.y = 1 + 0.04 * Math.sin(now / 300); });
      glows([[wx, Hs + 0.1, wz]], 0xff2a1a, 3);
    }
    c.add(g);
  }

  /** An airliner landing or taking off (js/render/models3d/airliner.js): at its own size, its main wheels on the
      engine's point; pitched along its path and a little more, as a plane on the approach is (nose up 4°, a flare to 6°
      over the last three seconds, the nose lowered onto the runway over two and a half after touchdown); its gear down,
      folded away once it has climbed; its lights blinking, and its landing lights on below 300 m. */
  function airlinerMover(b) {
    // (a light one — a propeller plane, a light aircraft, a Cessna — is a high-winged single-engined plane of its own size)
    const light = /propell?er|light|cessna|prop\b|small|glider|trainer/.test(String(b.noun || '').toLowerCase());
    const A = (light ? lightPlane : airliner)(THREE, { paint: painted, night }), g = group(A.o); c.add(g);
    const td = (plan.events || []).find((e) => e.body === b.key && e.kind === 'lands' && fin(e.t));
    const lift = (b.segs || []).find((s, i) => i > 0 && b.pos(s.t0).y < 0.05 && b.pos(s.t1 ?? s.t0).y > 0.05);
    const D = Math.PI / 180;
    c.live((t, done, now) => {
      const p = b.pos(t), v = b.vel(t), sp = Math.hypot(v.x, v.y), dir = (b.face ? b.face(t).dir : 1) < 0 ? -1 : 1;
      const glide = sp > 1 ? Math.atan2(v.y, Math.abs(v.x)) : 0, up = p.y > 0.05;
      let pitch = up ? glide + 4 * D : 0;
      if (td) pitch = t < td.t ? glide + (4 + 2 * smooth(td.t - 3, td.t, t)) * D : 6 * D * (1 - smooth(td.t, td.t + 2.5, t));
      g.position.set(p.x, p.y, p.z); g.rotation.set(0, dir < 0 ? Math.PI : 0, pitch);
      const tUp = lift ? lift.t0 : Infinity;
      A.gear(td ? 1 : 1 - smooth(tUp + 4, tUp + 7, t));
      A.lights(now, p.y < 300); if (A.spin) A.spin(now);
    });
  }
  /** A road along the top of a cliff, as the set has it (its width, its lanes, its surface, its lines, its lamps): it runs
      along the edge and bends back with the coast, a verge and a crash barrier between it and the drop. A car stood
      still on it is parked in the lane by the sea, side on to it (like3d.js: the window it is thrown from faces the sea). */
  function cliffRoad(R) {
    const C = R.cliff, W = R.W ?? 7.3, n = R.lanes ?? 2, w = W / n, y = C.y, mk = R.markings || 'centre';
    // (the road's middle: the parked car's lane the seaward one, but never nearer the edge than its verge and barrier allow)
    const xs = Math.min(C.cx + w / 2 - W / 2, C.edge - 2.2 - W / 2);
    const zA = -250, zB = 66, N = 220, Z = (i) => zA + ((zB - zA) * i) / N;
    const pt = (z) => { const e = 0.5, x = xs + coastBend(z), dx = (coastBend(z + e) - coastBend(z - e)) / (2 * e), k = Math.hypot(dx, 1); return { x, z, nx: 1 / k, nz: -dx / k, a: Math.atan2(dx, 1) }; };
    const ribbon = (o0, o1, mat, dy = 0.012, uvL = 8) => {
      const p = [], uv = [], ix = [];
      for (let i = 0; i <= N; i++) { const q = pt(Z(i)); p.push(q.x + q.nx * o0, y + dy, q.z + q.nz * o0, q.x + q.nx * o1, y + dy, q.z + q.nz * o1); uv.push(0, Z(i) / uvL, (o1 - o0) / uvL, Z(i) / uvL); if (i < N) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gg.setIndex(ix); gg.computeVertexNormals();
      const m = mesh(gg, mat, false); m.receiveShadow = true; c.add(m); return m;
    };
    const SURF = { concrete: [0xc9c6bf, 'sand'], gravel: [0xb3a68c, 'sand'], dirt: [0x8a7258, 'sand'], cobbles: [0x8d8a86, 'rock'], snow: [0xf3f6fa, 'sand'] }, sf = SURF[R.surface];
    const tmT = sf ? null : PT.tarmac(); if (tmT) { tmT.wrapS = tmT.wrapT = THREE.RepeatWrapping; }
    ribbon(-W / 2, W / 2, sf ? std({ map: texOf(sf[1], 1, 1), color: sf[0], roughness: 0.95, side: THREE.DoubleSide }) : tintPeek(std({ map: tmT || texOf('tarmac', 1, 1), color: 0xffffff, roughness: 0.86, side: THREE.DoubleSide }), [0.06, 0.065, 0.07]), 0.02, 24);
    if (R.verge !== 'none') for (const sz of [-1, 1]) ribbon(sz * (W / 2), sz * (W / 2 + 0.6), std({ map: texOf('sand', 1, 1), color: 0x8c826e, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 }), 0.016, 3);
    // the lines: a dashed centre line between the two directions, solid edges on a road wide enough
    const paintM = std({ color: 0xf2f0ea, roughness: 0.6, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
    if (mk !== 'none' && n > 1 && !['gravel', 'dirt', 'snow'].includes(R.surface)) {
      const split = -W / 2 + Math.ceil(n / 2) * w, M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), Yax = new THREE.Vector3(0, 1, 0), list = [];
      for (let z = zA; z < zB - 3; z += 9) { const q = pt(z + 1.5); list.push([q.x + q.nx * split, q.z + q.nz * split, q.a]); }
      const d = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.12, 3).rotateX(-Math.PI / 2), paintM, list.length);
      list.forEach(([x, z, a], i) => d.setMatrixAt(i, M4.compose(V.set(x, y + 0.03, z), Q.setFromAxisAngle(Yax, a), S1))); c.add(d);
      if (W >= 5.5) for (const sz of [-1, 1]) ribbon(sz * (W / 2 - 0.3), sz * (W / 2 - 0.2), paintM, 0.028);
    }
    if (mk === 'double yellow') for (const sz of [-1, 1]) for (const dd of [0.25, 0.45]) ribbon(sz * (W / 2 - dd - 0.04), sz * (W / 2 - dd + 0.04), std({ color: 0xf2c21b, roughness: 0.6, side: THREE.DoubleSide }), 0.028);
    // between the road and the drop: mown turf, and a galvanised crash barrier on posts — open where a car is parked against it
    const ob = C.edge - 0.9 - xs, car = (plan.things || []).find((b) => b.key === C.car), gap = car && C.still && C.cx + 1.2 > xs + ob - 0.3 ? [C.cz - 4, C.cz + 4] : null;
    const galv = std({ color: 0xaab0b4, metalness: 0.75, roughness: 0.38, side: THREE.DoubleSide });
    { const runs = gap ? [[zA, gap[0]], [gap[1], zB]] : [[zA, zB]];
      for (const [z0, z1] of runs) {
        const p = [], ix = [], k = Math.max(2, Math.round((z1 - z0) / 1.5));
        for (let i = 0; i <= k; i++) { const q = pt(z0 + ((z1 - z0) * i) / k); for (const yy of [0.45, 0.78]) p.push(q.x + q.nx * ob, y + yy, q.z + q.nz * ob); if (i < k) { const a = i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
        const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); gg.setIndex(ix); gg.computeVertexNormals(); c.add(mesh(gg, galv));
        const posts = []; for (let z = z0 + 1; z < z1 - 0.5; z += 2) posts.push(pt(z));
        const pm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.8, 0.14), galv, posts.length), M4 = new THREE.Matrix4();
        posts.forEach((q, i) => pm.setMatrixAt(i, M4.makeTranslation(q.x + q.nx * (ob + 0.12), y + 0.4, q.z + q.nz * (ob + 0.12)))); pm.castShadow = true; c.add(pm);
      } }
    // lamps on the landward verge (if the set has them), every 40 m
    if (R.lamps !== false) { const galvL = std({ color: 0x9aa0a4, metalness: 0.7, roughness: 0.45 }), lens = lampLens(), Hc = 7.5;
      for (let z = Math.ceil(zA / 40) * 40; z < Math.min(zB - 6, C.cz - 12); z += 40) {   // (none between the car and the camera)
        const q = pt(z), o = -W / 2 - 1.1, Lp = group(); Lp.position.set(q.x + q.nx * o, y, q.z + q.nz * o); Lp.rotation.y = -q.a;
        Lp.add(at(mesh(new THREE.CylinderGeometry(0.075, 0.12, Hc, 14), galvL), 0, Hc / 2, 0));
        const arm = mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 8), galvL); arm.rotation.z = Math.PI / 2; arm.position.set(0.7, Hc, 0); Lp.add(arm);
        Lp.add(at(rbox(0.7, 0.14, 0.32, 0.04, galvL), 1.4, Hc - 0.05, 0)); Lp.add(at(mesh(new THREE.BoxGeometry(0.5, 0.03, 0.24), lens, false), 1.4, Hc - 0.13, 0));
        c.add(Lp);
      } }
  }
  /** A road along x, its middle on z, as the set has it (js/scene/set.js road): its width, its lanes (Britain: the
      vehicle's direction on the −z side, kept left), its surface, its markings — a centre line dashed 3 m in 9 between
      the two directions, lane lines between lanes, solid edge lines on a road wide enough to have them, double yellow
      lines along the edges — and street lamps on the far verge (or none). A single-track lane has no lines at all. */
  function road(x0, x1, z, R = {}) {
    const g = group(), W = R.W ?? 7.2, n = R.lanes ?? 2, w = W / n, L = x1 - x0, xm = (x0 + x1) / 2, mk = R.markings || 'centre', f0 = z - W / 2;
    const SURF = { tarmac: null, concrete: [0xc9c6bf, 'sand', 0.9], gravel: [0xb3a68c, 'sand', 1], dirt: [0x8a7258, 'sand', 1], cobbles: [0x8d8a86, 'rock', 0.95], snow: [0xf3f6fa, 'sand', 0.8] };
    const sf = SURF[R.surface || 'tarmac'];
    const tm = sf ? std({ map: texOf(sf[1], L / (sf[1] === 'rock' ? 1.2 : 3), W / (sf[1] === 'rock' ? 1.2 : 3)), color: sf[0], roughness: sf[2] })
      : tintPeek(std({ map: tiledP(PT.tarmac(), L / 24, Math.max(0.4, W / 7.2)) || texOf('tarmac', L / 4, 2), color: 0xffffff, roughness: 0.86 }), [0.06, 0.065, 0.07]);
    tm.polygonOffset = true; tm.polygonOffsetFactor = -1; tm.polygonOffsetUnits = -1;   // (over the ground it lies on, at any distance: the grass came through)
    const rd = mesh(new THREE.PlaneGeometry(L, W), tm, false); rd.rotation.x = -Math.PI / 2; rd.position.set(xm, 0.012, z); g.add(rd);
    // (concrete in slabs: a joint across it every 5 m)
    if (R.surface === 'concrete') { const k = Math.ceil(L / 5), j = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.03, W).rotateX(-Math.PI / 2), matt(0x8f8b84), k), M4 = new THREE.Matrix4(); for (let i = 0; i < k; i++) j.setMatrixAt(i, M4.makeTranslation(x0 + i * 5, 0.016, z)); g.add(j); }
    const lined = mk !== 'none' && !['gravel', 'dirt', 'snow'].includes(R.surface) && n > 1;
    const paintM = std({ map: PT.dash(), color: 0xffffff, transparent: true, alphaTest: 0.3, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
    const yellowM = std({ color: 0xf2c21b, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
    const dashed = (zz, len = 3, every = 9, width = 0.12) => { const k = Math.ceil(L / every), d = new THREE.InstancedMesh(new THREE.PlaneGeometry(len, width).rotateX(-Math.PI / 2), paintM, k), M4 = new THREE.Matrix4(); for (let i = 0; i < k; i++) d.setMatrixAt(i, M4.makeTranslation(x0 + i * every + len / 2, 0.02, zz)); d.receiveShadow = true; g.add(d); };
    const solid = (zz, width = 0.1, m = paintM) => { const e = mesh(new THREE.PlaneGeometry(L, width), m, false); e.rotation.x = -Math.PI / 2; e.position.set(xm, 0.02, zz); g.add(e); };
    if (lined) {
      // the two directions: the vehicle's lanes from the −z edge, the rest the other way
      const mine = Math.ceil(n / 2), split = f0 + mine * w;
      dashed(split, mk === 'lanes' ? 6 : 3, 9, 0.12);
      if (mk === 'lanes') for (let j = 1; j < n; j++) if (j !== mine) dashed(f0 + j * w, 1, 6, 0.1);
      if (W >= 5.5) for (const sz of [-1, 1]) solid(z + sz * (W / 2 - 0.25));
    }
    if (mk === 'double yellow') for (const sz of [-1, 1]) for (const dd of [0.25, 0.45]) solid(z + sz * (W / 2 - dd), 0.08, yellowM);
    // the edges: a strip of grit where the surface gives way to the verge
    if (R.verge !== 'none') for (const sz of [-1, 1]) { const v = mesh(new THREE.PlaneGeometry(L, 0.6), std({ map: texOf('sand', L / 3, 0.3), color: 0x8c826e, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 }), false); v.rotation.x = -Math.PI / 2; v.position.set(xm, 0.008, z + sz * (W / 2 + 0.25)); g.add(v); }
    // street lamps along the far verge, every 40 m: a galvanised column tapering up, a door at its foot, a swept
    // arm over the road and a lantern on its end with its lens underneath
    if (R.lamps !== false) { const galv = std({ color: 0x9aa0a4, metalness: 0.7, roughness: 0.45 }), lens = lampLens(), reach = Math.min(1.3, W * 0.2);
      for (let x = Math.ceil((x0 + 6) / 40) * 40; x < x1 - 6; x += 40) {
        const Lp = group(), Hc = W < 5 ? 6 : 7.5; Lp.position.set(x, 0, f0 - 0.9);
        Lp.add(at(mesh(new THREE.CylinderGeometry(0.075, 0.12, Hc, 14), galv), 0, Hc / 2, 0));
        Lp.add(at(mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.9, 14), galv), 0, 0.45, 0));
        Lp.add(at(mesh(new THREE.BoxGeometry(0.08, 0.45, 0.02), black, false), 0, 0.5, 0.17));
        const arm = new THREE.CatmullRomCurve3([new THREE.Vector3(0, Hc - 0.2, 0), new THREE.Vector3(0, Hc + 0.25, reach * 0.3), new THREE.Vector3(0, Hc + 0.35, reach)]);
        Lp.add(mesh(new THREE.TubeGeometry(arm, 12, 0.05, 8), galv));
        const head = rbox(0.32, 0.14, 0.7, 0.05, galv); head.position.set(0, Hc + 0.3, reach + 0.3); head.rotation.x = -0.08; Lp.add(head);
        Lp.add(at(mesh(new THREE.BoxGeometry(0.24, 0.03, 0.55), lens, false), 0, Hc + 0.22, reach + 0.3));
        g.add(Lp);
      } }
    return g;
  }
  /** A motorway along x, as the set has it: its lanes each way at their width, white lines dashed 2 m in every 9 m between
      them and solid at the edges, a hard shoulder by lane one (or none), the central reservation with its concrete step
      barrier (or none), galvanised crash barriers along both outer edges (or none), lamp columns (or none), marker posts,
      a blue gantry over our carriageway and a sign on its verge (or none), and traffic (none, light or busy: scenery, at
      its own pace, claiming nothing). Britain: our carriageway, going +x, keeps left — lane one on z = 0, by the −z edge. */
  function motorway(x0, x1) {
    const g = group(), L = x1 - x0, xm = (x0 + x1) / 2, { n, lane, A0, A1, B0, B1 } = MW;
    const tm = tintPeek(std({ map: tiledP(PT.tarmac(), L / 24, 3) || texOf('tarmac', L / 4, 6), color: 0xd8d8d8, roughness: 0.86 }), [0.06, 0.065, 0.07]);
    const flat = (z0, z1, mat, y = 0.012) => { const m = mesh(new THREE.PlaneGeometry(L, z1 - z0), mat, false); m.rotation.x = -Math.PI / 2; m.position.set(xm, y, (z0 + z1) / 2); m.receiveShadow = true; g.add(m); return m; };
    // the two carriageways, each with its hard shoulder, out to the crash barriers; the reservation between them
    flat(MW.far + 0.4, A0 + 0.7, tm); flat(B0 - 0.7, MW.near - 0.4, tm);
    if (B0 - A0 > 1.6) flat(A0 + 0.7, B0 - 0.7, tintPeek(std({ map: texOf('grass', L / 3, 0.5), color: 0x7f9a5c, roughness: 1 }), [0.5, 0.6, 0.36]), 0.01);
    const paintM = std({ map: PT.dash(), color: 0xffffff, transparent: true, alphaTest: 0.3, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
    const solid = (z, w = 0.15) => { const e = mesh(new THREE.PlaneGeometry(L, w), paintM, false); e.rotation.x = -Math.PI / 2; e.position.set(xm, 0.02, z); g.add(e); };
    const dashes = (z) => { const k = Math.ceil(L / 9), d = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 0.12).rotateX(-Math.PI / 2), paintM, k), M4 = new THREE.Matrix4(); for (let i = 0; i < k; i++) d.setMatrixAt(i, M4.makeTranslation(x0 + i * 9 + 1, 0.02, z)); d.receiveShadow = true; g.add(d); };
    // the edge by the hard shoulder a wide solid line, the offside edge a solid one, the lanes dashed between
    solid(A1, 0.2); solid(A0); for (let j = 1; j < n; j++) dashes(A1 + j * lane);
    solid(B1, 0.2); solid(B0); for (let j = 1; j < n; j++) dashes(B0 + j * lane);
    // (a hard shoulder's own rumble: a darker strip of chippings along it)
    if (HW.hardShoulder) for (const [z0, z1] of [[MW.far + 0.6, A1 - 0.15], [B1 + 0.15, MW.near - 0.6]]) flat(z0, z1, tintPeek(std({ map: tiledP(PT.tarmac(), L / 12, 1), color: 0xb4b0a8, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -1 }), [0.05, 0.05, 0.05]), 0.014);
    const galv = std({ color: 0xaab0b4, metalness: 0.75, roughness: 0.38 });
    // the concrete step barrier down the middle, or a kerbed strip where there is none
    if (HW.centralBarrier) {
      const pr = new THREE.Shape(); pr.moveTo(-0.3, 0); pr.lineTo(-0.24, 0.08); pr.lineTo(-0.12, 0.33); pr.lineTo(-0.1, 0.9); pr.lineTo(0.1, 0.9); pr.lineTo(0.12, 0.33); pr.lineTo(0.24, 0.08); pr.lineTo(0.3, 0); pr.closePath();
      const bg = new THREE.ExtrudeGeometry(pr, { depth: L, bevelEnabled: false }); bg.rotateY(Math.PI / 2); bg.translate(x0, 0, MW.mid);
      { const wall = mesh(bg, tintPeek(std({ map: texOf('sand', L / 6, 0.4), color: 0xb2aea6, roughness: 0.92 }), [0.66, 0.64, 0.6])); wall.castShadow = wall.receiveShadow = true; g.add(wall); }
      // (it reads as a wall, not a pale strip: a dark joint between its precast lengths every 4 m, a reflector along its top every 8 m)
      { const n = Math.ceil(L / 4), jm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.84, 0.66), matt(0x4a4844), n), M4 = new THREE.Matrix4();
        for (let i = 0; i < n; i++) jm.setMatrixAt(i, M4.makeTranslation(x0 + i * 4, 0.43, MW.mid)); g.add(jm);
        const m2 = Math.ceil(L / 8), rf = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.05, 0.22), std({ color: 0xffd23a, emissive: 0x6a4a00, emissiveIntensity: 0.6, roughness: 0.3 }), m2);
        for (let i = 0; i < m2; i++) rf.setMatrixAt(i, M4.makeTranslation(x0 + 2 + i * 8, 0.925, MW.mid)); g.add(rf); }
    } else for (const z of [A0 + 0.75, B0 - 0.75]) g.add(at(rbox(L, 0.12, 0.15, 0.02, matt(0xbdb8ae, { roughness: 0.9 })), xm, 0.06, z));
    // galvanised W-beam crash barriers on posts along both outer edges
    if (HW.crashBarrier) for (const z of [MW.near, MW.far]) {
      const beam = new THREE.Shape(); beam.moveTo(0, -0.16); beam.quadraticCurveTo(0.07, -0.08, 0, 0); beam.quadraticCurveTo(0.07, 0.08, 0, 0.16); beam.lineTo(0.02, 0.16); beam.quadraticCurveTo(0.09, 0.08, 0.02, 0); beam.quadraticCurveTo(0.09, -0.08, 0.02, -0.16); beam.closePath();
      const wg = new THREE.ExtrudeGeometry(beam, { depth: L, bevelEnabled: false }); wg.rotateY(Math.PI / 2); if (z < 0) wg.rotateY(Math.PI); wg.translate(z < 0 ? x1 : x0, 0.6, z + (z > 0 ? -0.06 : 0.06));   // (its face to the road)
      g.add(mesh(wg, galv));
      const k = Math.ceil(L / 2), posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.75, 0.15), galv, k), M4 = new THREE.Matrix4();
      for (let i = 0; i < k; i++) posts.setMatrixAt(i, M4.makeTranslation(x0 + i * 2, 0.375, z + (z > 0 ? 0.08 : -0.08)));
      posts.castShadow = true; g.add(posts);
    }
    // lamp columns in the central reservation, every 50 m, an arm over each carriageway
    // (none where the camera looks across the reservation at what moves: a column there stands in front of it)
    const busy = things.flatMap((b) => [0, 0.25, 0.5, 0.75, 1].map((k) => b.pos((plan.tMax ?? 10) * k).x)), bx0 = Math.min(...busy, 0) - 22, bx1 = Math.max(...busy, 0) + 22;
    if (HW.lighting) for (let x = Math.ceil((x0 + 10) / 50) * 50; x < x1 - 10; x += 50) {
      if (x > bx0 && x < bx1) continue;
      const H = 12; g.add(at(mesh(new THREE.CylinderGeometry(0.09, 0.15, H, 12), galv), x, H / 2, MW.mid));
      for (const sz of [-1, 1]) {
        const arm = mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8), galv); arm.rotation.x = Math.PI / 2; arm.position.set(x, H - 0.1, MW.mid + sz * 1.1); g.add(arm);
        g.add(at(rbox(0.7, 0.14, 0.32, 0.04, matt(0x3a3f44)), x, H - 0.2, MW.mid + sz * 2.2));
        g.add(at(mesh(new THREE.BoxGeometry(0.5, 0.02, 0.24), lampLens(), false), x, H - 0.28, MW.mid + sz * 2.2));
      }
    }
    // marker posts every 100 m on both verges: white, a red reflector facing the traffic
    for (let x = Math.ceil(x0 / 100) * 100; x < x1; x += 100) for (const z of [MW.near + 1.2, MW.far - 1.2]) { g.add(at(rbox(0.12, 1, 0.12, 0.02, matt(0xf2f0ea)), x, 0.5, z)); g.add(at(mesh(new THREE.BoxGeometry(0.07, 0.12, 0.13), lamp(0xd02020, 0.4), false), x, 0.82, z)); }
    if (HW.signs) {
      // a gantry over our carriageway, well ahead of the motion: two lattice legs, a truss across, a blue sign over each lane
      const gx = plan.box.xHi + 32, zl = MW.far - 0.9, zr = MW.mid + (HW.centralBarrier ? 0 : 0.4), Hg = 6.6, span = zr - zl;
      for (const z of [zl, zr]) { g.add(at(rbox(0.5, Hg + 1.1, 0.5, 0.04, galv), gx, (Hg + 1.1) / 2, z)); g.add(at(rbox(0.8, 0.3, 0.8, 0.04, matt(0xb8b4ac)), gx, 0.15, z)); }
      for (const y of [Hg, Hg + 1.0]) g.add(at(rbox(0.16, 0.16, span, 0.03, galv), gx, y, (zl + zr) / 2));
      for (let z = zl; z < zr - 0.5; z += 1) { const d = mesh(new THREE.CylinderGeometry(0.03, 0.03, Math.hypot(1, 1), 6), galv); d.position.set(gx, Hg + 0.5, z + 0.5); d.rotation.x = Math.PI / 4 * ((Math.round(z) % 2) ? 1 : -1); g.add(d); }
      const lanesT = (j) => painted(`scene3d-gantry-${j}`, 512, 360, (q, w, h) => { q.fillStyle = '#1f4aa8'; q.fillRect(0, 0, w, h); q.strokeStyle = '#fff'; q.lineWidth = 10; q.strokeRect(12, 12, w - 24, h - 24);
        q.fillStyle = '#fff'; q.textAlign = 'center'; q.font = 'bold 70px sans-serif';
        const say = [['M6', 'The NORTH'], ['M6', 'Preston'], ['A58', 'Wigan']][j % 3];
        q.fillText(say[1], w / 2, 150); q.fillStyle = '#fff'; q.fillRect(w / 2 - 80, 190, 160, 74); q.fillStyle = '#1f4aa8'; q.font = 'bold 60px sans-serif'; q.fillText(say[0], w / 2, 248);
        q.fillStyle = '#fff'; q.fillRect(w / 2 - 7, 280, 14, 56); q.beginPath(); q.moveTo(w / 2 - 28, 296); q.lineTo(w / 2, 270); q.lineTo(w / 2 + 28, 296); q.fill(); });
      for (let j = 0; j < Math.min(n, 3); j++) {
        const z = A1 + (n - 1 - j + 0.5) * lane, sg = mesh(new THREE.BoxGeometry(0.08, 2.4, lane * 0.92), [galv, galv, galv, galv, tintPeek(std({ map: lanesT(j), color: 0xffffff, roughness: 0.5 }), [0.2, 0.3, 0.65]), galv]);
        sg.rotation.y = -Math.PI / 2; sg.position.set(gx - 0.2, Hg + 0.5, z); g.add(sg);
      }
      // and a sign on our verge before it: the junction a mile off
      const sx = plan.box.xHi + 30, signT = painted('scene3d-mwsign', 512, 300, (q, w, h) => { q.fillStyle = '#1f4aa8'; q.fillRect(0, 0, w, h); q.strokeStyle = '#fff'; q.lineWidth = 10; q.strokeRect(14, 14, w - 28, h - 28); q.fillStyle = '#fff'; q.font = 'bold 64px sans-serif'; q.textAlign = 'center'; q.fillText('Junction 12', w / 2, 112); q.font = 'bold 54px sans-serif'; q.fillText('1 mile', w / 2, 196); q.fillRect(w / 2 - 6, 222, 12, 46); q.beginPath(); q.moveTo(w / 2 - 26, 232); q.lineTo(w / 2, 206); q.lineTo(w / 2 + 26, 232); q.fill(); });
      for (const dz of [-1.6, 1.6]) g.add(at(mesh(new THREE.CylinderGeometry(0.09, 0.09, 4.2, 10), galv), sx, 2.1, MW.far - 3 + dz));
      const sg = mesh(new THREE.BoxGeometry(0.06, 2.4, 4), [galv, galv, galv, galv, tintPeek(std({ map: signT, color: 0xffffff, roughness: 0.5 }), [0.2, 0.3, 0.65]), galv]); sg.rotation.y = -Math.PI / 2; sg.position.set(sx, 3.4, MW.far - 3); g.add(sg);
    }
    // traffic: ours going +x in the lanes beside lane one, the other carriageway's coming the other way
    const laneA = (j) => A1 + (j - 0.5) * lane, laneB = (j) => B1 - (j - 0.5) * lane, hi = (j) => Math.min(j, n);
    // (placed so that some of it is in the picture all through the motion: the other way's coming through the frame, and one
    // of ours overtaking in lane two, a little faster than the vehicle the question is about)
    const xm0 = (plan.box.xLo + plan.box.xHi) / 2;
    const few = [[0x3a6ea5, laneB(hi(2)), -1, xm0 + 25, 29], [0xe8e4dc, laneB(1), -1, xm0 + 120, 25], [0x2b2d30, laneB(hi(2)), -1, xm0 + 230, 31], [0x8a1f1f, laneA(hi(2)), 1, plan.box.xLo - 18, 31], [0xc9c4b8, laneA(hi(3)), 1, plan.box.xLo - 70, 36]];
    const more = [[0x6b7078, laneB(hi(3)), -1, 260, 33], [0xd8d2c0, laneA(hi(3)), 1, plan.box.xLo - 120, 34], [0x24508a, laneB(1), -1, 330, 24], [0xb0452c, laneA(hi(2)), 1, plan.box.xLo - 60, 30],
      [0xf0eee8, laneB(hi(2)), -1, 420, 30], [0x3d5a3a, laneA(hi(3)), 1, plan.box.xHi + 150, 33], [0x9a9da2, laneB(1), -1, 520, 26], [0x5a3b6b, laneB(hi(3)), -1, 600, 34]];
    const traffic = HW.traffic === 'none' ? [] : HW.traffic === 'busy' ? [...few, ...more] : few;
    for (const [col, z, dir, xs, v] of traffic) {
      const car = sedan(THREE, { color: col }), o = group(car.o); o.rotation.y = dir < 0 ? Math.PI : 0; g.add(o);
      c.live((t) => { const x = xs + dir * v * t; o.position.set(x, 0, z); if (car.spin) car.spin(dir * x); });
    }
    if (mwBack) { g.position.set(plan.box.xLo + plan.box.xHi, 0, 0); g.rotation.y = Math.PI; }   // (end for end about the motion's middle: x → its mirror, z → −z)
    return g;
  }
  /** A railway along x: ballast, timber sleepers every 0.65 m, two steel rails at standard gauge on chairs. */
  function railway(x0, x1) {
    const g = group(), L = x1 - x0, xm = (x0 + x1) / 2, gauge = 1.435, top = 0.32;
    const bed = new THREE.Shape(); bed.moveTo(-2.4, 0); bed.lineTo(-1.5, 0.2); bed.lineTo(1.5, 0.2); bed.lineTo(2.4, 0); bed.closePath();
    const bg = new THREE.ExtrudeGeometry(bed, { depth: L, bevelEnabled: false }); bg.rotateY(Math.PI / 2); bg.translate(x0, 0, 0);
    { const uv = bg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3); }
    g.add(mesh(bg, std({ map: texOf('rock', 1, 1), color: 0x8e877c, roughness: 1 }), false));
    const n = Math.ceil(L / 0.65), sl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, 0.14, 2.6), planks(1, 1, 0x7a6450, { roughness: 0.9 }), n), M4 = new THREE.Matrix4(), C = new THREE.Color();
    for (let i = 0; i < n; i++) { sl.setMatrixAt(i, M4.makeTranslation(x0 + i * 0.65, 0.25, 0)); const v = 0.8 + 0.35 * noise2(i * 0.7, 2); sl.setColorAt(i, C.setRGB(v, v * 0.97, v * 0.93)); }
    sl.receiveShadow = true; g.add(sl);
    const railM = std({ color: 0x8b8680, roughness: 0.35, metalness: 0.85 }), headM = std({ color: 0xc9c6c0, roughness: 0.2, metalness: 0.95 });
    for (const sz of [-1, 1]) {
      g.add(at(mesh(new THREE.BoxGeometry(L, 0.11, 0.07), railM, false), xm, top - 0.055 + 0.02, sz * gauge / 2));
      g.add(at(mesh(new THREE.BoxGeometry(L, 0.025, 0.075), headM, false), xm, top + 0.02, sz * gauge / 2));
      g.add(at(mesh(new THREE.BoxGeometry(L, 0.02, 0.15), railM, false), xm, top - 0.11 + 0.02, sz * gauge / 2));
    }
    return g;
  }

  function carMover(b) {
    // (a racing car is one: low, open, its wings and its wide tyres)
    if (/dragster|formula|racing car|\bf1\b/i.test(b.noun || '') && !b.segs.some((s) => s.kind === 'swing')) { const g = group((homes ??= makeHomes(THREE, { std, mesh, at, tex: c.tex, TEX: c.TEX, tiled: c.tiled })).objects.build(objectOf('formula one car'))); c.add(g); c.live((t) => { const p = b.pos(t); g.position.set(p.x, p.y, p.z); turn(g, b.face(t)); }); return; }
    const out0 = (plan.riders || []).find((r) => r.host === b.key && r.spot === 'window');
    const cc = sedan(THREE, { color: b.second ? 0x2f6fb0 : 0xb8322c, open: out0 ? Math.sign(out0.off[2]) || 1 : 0 }), g = group(cc.o), half = cc.half ?? 0.885;
    const hung = b.segs.some((s) => s.kind === 'swing');
    if (hung) {
      // a four-sling spreader: an H of steel over the roof, a sling from each corner down to a wheel, four up to the ring
      const fy = 3.0, ry = fy + 1.5, yel = paint(0xf2b42a), sling = matt(0x23324e);
      const H = [[-1.4, -1.0], [-1.4, 1.0], [1.4, -1.0], [1.4, 1.0]];
      cc.o.add(at(rbox(2.9, 0.12, 0.12, 0.02, yel), 0, fy, 0));
      for (const x of [-1.4, 1.4]) cc.o.add(at(rbox(0.12, 0.12, 2.1, 0.02, yel), x, fy, 0));
      const strap = (a, q, th = 0.035) => { const d = new THREE.Vector3(q[0] - a[0], q[1] - a[1], q[2] - a[2]), L = d.length(), m = mesh(new THREE.CylinderGeometry(th, th, L, 6), sling); m.position.set((a[0] + q[0]) / 2, (a[1] + q[1]) / 2, (a[2] + q[2]) / 2); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); cc.o.add(m); };
      for (const [x, z] of H) { strap([x, fy, z], cc.own ? [x * 0.98, 0.34, z * (half + 0.06)] : [x * 0.98, 0.33, z * 1.02]); strap([x, fy, z], [0, ry, 0], 0.025); }
      cc.o.add(at(mesh(new THREE.TorusGeometry(0.14, 0.035, 8, 18), steel), 0, ry + 0.1, 0));
      b.hang = ry + 0.2;
    }
    // a throw out of a side window: the window wound down, an arm out of it with the ball until it goes
    const out = (plan.riders || []).find((r) => r.host === b.key && r.spot === 'window');
    let arm = null;
    if (out) {
      const [ox, oy, oz] = out.off, side = Math.sign(oz) || 1;
      const skin = matt(0xd29a72), sleeve = matt(0x2f4f7f), limb = (r0, mat) => mesh(new THREE.CylinderGeometry(r0, r0 * 0.9, 1, 10).translate(0, 0.5, 0), mat);
      const up = limb(0.055, sleeve), fore = limb(0.045, skin), palm = mesh(new THREE.SphereGeometry(0.055, 10, 8), skin);
      arm = { up, fore, palm, sh: [ox - 0.35, oy - 0.2, side * 0.45], hand: [ox, oy - 0.06, Math.max(Math.abs(oz) - 0.09, half + 0.12) * side], side };
      g.add(up, fore, palm);
    }
    c.add(g);
    const yA = new THREE.Vector3(0, 1, 0), dv = new THREE.Vector3();
    const reach = (m, a, q) => { dv.set(q[0] - a[0], q[1] - a[1], q[2] - a[2]); const L = dv.length(); m.position.set(...a); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(yA, dv.normalize()); };
    c.live((t) => {
      const p = b.pos(t), f = b.face(t);
      if (b.vscaleAt && !hung) g.scale.setScalar(b.vscaleAt(t));
      g.position.set(p.x, p.y, p.z); turn(g, hung ? { dir: f.dir, rz: 0 } : f);   // (hung from four slings it stays level, and falls so)
      // (parked side on, its window to where the throw goes: turned about the window, which stays where the engine has it)
      if (b.parked) { g.position.set(b.parked.x, p.y, b.parked.z); g.rotation.set(0, b.parked.turn, 0); }
      if (cc.spin) cc.spin(f.dir < 0 ? -p.x : p.x); else for (const w of cc.wheels) w.rotation.z = -(f.dir < 0 ? -p.x : p.x) / cc.r;
      if (arm) {
        const k = 1 - smooth(out.tRelease + 0.12, out.tRelease + 0.7, t), vis = k > 0.02;
        arm.up.visible = arm.fore.visible = arm.palm.visible = vis;
        if (vis) {
          const hd = [lerp(arm.sh[0] + 0.15, arm.hand[0], k), lerp(arm.sh[1] + 0.12, arm.hand[1], k), lerp(arm.sh[2] + arm.side * 0.2, arm.hand[2], k)];
          const el = [(arm.sh[0] + hd[0]) / 2 - 0.05, (arm.sh[1] + hd[1]) / 2 - 0.1, (arm.sh[2] + hd[2]) / 2];
          reach(arm.up, arm.sh, el); reach(arm.fore, el, hd); arm.palm.position.set(...hd);
        }
      }
    });
  }
  function vehicle(b, v) {
    c.add(v.o);
    // (what comes off its back comes off its tail: the lorry is drawn with its tail where that lets go)
    const tail = (plan.riders || []).some((r) => r.host === b.key && r.spot === 'back') ? new THREE.Box3().setFromObject(v.o).getSize(new THREE.Vector3()).x / 2 + 0.35 : 0;
    // (stopping short of something stood on the road: it is the front of the vehicle that has so far to go, so its front is drawn at the point the engine moves)
    const end = b.pos(1e6).x, from = b.pos(0).x, short = !tail && things.some((q) => { if (q === b) return false; const a = q.pos(0), z = q.pos(1e6); return Math.abs(a.x - z.x) < 1e-6 && Math.abs(a.y - b.pos(0).y) < 0.5 && (a.x - end) * Math.sign(end - from) > 0.05; }) ? -new THREE.Box3().setFromObject(v.o).getSize(new THREE.Vector3()).x / 2 : 0;
    c.live((t) => { const p = b.pos(t), f = b.face(t); if (b.vscaleAt) v.o.scale.setScalar(b.vscaleAt(t)); v.o.position.set(p.x + (tail + short) * (b.vscaleAt ? b.vscaleAt(t) : 1) * (f.dir < 0 ? -1 : 1), p.y, p.z); turn(v.o, f); for (const w of v.wheels) w.rotation.z = -p.x / v.r; });
  }

  /** A train: an open wagon (its floor 1.2 m up, where the one who rides it stands), a locomotive ahead, a wagon behind. */
  function train(b) { return /tram/.test(b.noun || '') ? tram(b) : kitTrain(b); }

  /** The small things' own builder (js/render/objects3d.js), one for the stage. */
  function smalls() { return (homes ??= makeHomes(THREE, { std, mesh, at, tex: c.tex, TEX: c.TEX, tiled: c.tiled })).objects; }

  /** A tram: two low cars joined by a bellows, glass all along them, a pantograph up to the wire over the line. */
  function tram(b) {
    const g = group(), L = 9.2, y0 = 0.34, W = 2.45, green = '#1f6f5c', cream = '#f1ead8', half = (s) => { const pt = (x, y) => [x * s, y], skin = [[0.3, 0.3], [L - 0.7, 0.3], [L - 0.05, 0.62], [L - 0.05, 1.25], [L - 0.95, 3.05], [0.3, 3.05]].map(([x, y]) => pt(x, y)), glass = [[0.55, 1.3], [L - 0.09, 1.3], [L - 0.85, 2.72], [0.55, 2.72]].map(([x, y]) => pt(x, y)), wh = [];
      for (const x of [2.1, 3.9, L - 2.6, L - 1.2]) wh.push({ s: 'cyl', r: 0.31, h: 0.12, at: [x * s, 0.31, 0.72], rot: [90, 0, 0], m: 'iron', mirror: 'z' });
      return [{ s: 'slab', p: s < 0 ? [...skin].reverse() : skin, w: W, b: 0.09, at: [0, 0, 0], m: 'gloss', c: cream }, { s: 'slab', p: s < 0 ? [...glass].reverse() : glass, w: W + 0.03, b: 0.03, at: [0, 0, 0], m: 'gloss', c: '#1c2a33' }, { s: 'box', d: [L - 1.2, 0.62, W + 0.05], b: 0.04, at: [(L / 2 - 0.15) * s, 0.85, 0], m: 'gloss', c: green }, { s: 'box', d: [L - 1.6, 0.26, W - 0.3], b: 0.08, at: [(L / 2 - 0.3) * s, 3.15, 0], m: 'gloss', c: '#c9cdca' },
        ...[1.15, 4.9].flatMap((x) => [-1, 1].map((q) => ({ s: 'box', d: [0.62, 2.2, 0.03], b: 0.02, at: [(x + q * 0.33) * s, 1.6, W / 2 + 0.05], m: 'gloss', c: green, mirror: 'z' }))), ...[1.15, 4.9].flatMap((x) => [-1, 1].map((q) => ({ s: 'box', d: [0.44, 1.35, 0.03], b: 0.02, at: [(x + q * 0.33) * s, 1.85, W / 2 + 0.062], m: 'gloss', c: '#26363f', mirror: 'z' }))), ...[2.6, 3.7, 6.2, 7.2].map((x) => ({ s: 'box', d: [0.06, 1.42, 0.03], at: [x * s, 2.01, W / 2 + 0.03], m: 'gloss', c: cream, mirror: 'z' })), { s: 'ball', d: [0.08, 0.17, 0.3], at: [(L - 0.02) * s, 0.86, 0.8], m: 'white', mirror: 'z' }, ...wh]; };
    const O = smalls(); g.add(O.build({ parts: [...half(1), ...half(-1), ...[-0.2, -0.07, 0.07, 0.2].map((x) => ({ s: 'box', d: [0.09, 2.6, W - 0.12], b: 0.04, at: [x, 1.65, 0], m: 'rubber', c: '#24272b' })), { s: 'tube', p: [[-2.6, 3.3, 0], [-1.5, 4.25, 0], [-2.5, 5.2, 0]], r: 0.035, m: 'iron' }, { s: 'box', d: [0.12, 0.05, 1.5], at: [-2.5, 5.22, 0], m: 'iron' }, { s: 'box', d: [0.9, 0.1, 0.9], at: [-2.6, 3.33, 0], m: 'iron' }] }));
    c.add(g);
    // the wire over it, and the poles that hold the wire
    const xs = [b.pos(0).x, b.pos(plan.tMax).x], xa = Math.min(...xs) - 90, xb = Math.max(...xs) + 90, y = groundAt(xs[0]) + y0 + 5.26, zp = -3.6, iron = matt(0x39424a, { roughness: 0.6 }), wire = mesh(new THREE.CylinderGeometry(0.014, 0.014, xb - xa, 6).rotateZ(Math.PI / 2), iron, false); wire.position.set((xa + xb) / 2, y, 0); c.add(wire);
    const at0 = []; for (let x = Math.ceil(xa / 28) * 28; x < xb; x += 28) at0.push(x); const M = new THREE.Matrix4(), post = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.075, 0.1, y + 0.9, 12).translate(0, (y + 0.9) / 2, 0), iron, at0.length), arm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.03, -zp + 0.15, 8).rotateX(Math.PI / 2), iron, at0.length); at0.forEach((x, i) => { post.setMatrixAt(i, M.makeTranslation(x, 0, zp)); arm.setMatrixAt(i, M.makeTranslation(x, y + 0.12, zp / 2)); }); post.castShadow = arm.castShadow = true; c.add(post, arm);
    c.live((t) => { const p = b.pos(t), k = b.vscaleAt ? b.vscaleAt(t) : 1; g.scale.setScalar(k); g.position.set(p.x, p.y + y0 * k, p.z); });
  }

  /** A scrapyard's magnet: an iron disc on three chains, on two cables from a trolley that runs along a crane's jib. */
  function liftMagnet(b) {
    const load = things.find((q) => q !== b), up = load?.family === 'car' ? 1.5 : load?.size?.top || 0.5, y0 = b.pos(0).y, xa = b.pos(0).x, xb = b.pos(plan.tMax).x, xm = Math.min(xa, xb) - 8, yj = y0 + up + 6, gy = groundAt(xm), zc = -0.0, yel = matt(0xe9a92a, { roughness: 0.55 }), dk = matt(0x2b2e33, { roughness: 0.6 }), x1 = Math.max(xa, xb) + 5;
    const sticks = [], st = (a, q, r = 0.07) => sticks.push([a, q, r]), box3 = (x, s, y, z) => [[x - s, y, z - s], [x + s, y, z - s], [x + s, y, z + s], [x - s, y, z + s]], s = 0.85;
    const zt = -2.6; for (let y = gy, k = 0; y < yj - 0.1; y += 1.9, k++) { const Y = Math.min(yj, y + 1.9), A = box3(xm, s, y, zt), B = box3(xm, s, Y, zt); for (let i = 0; i < 4; i++) { st(A[i], B[i], 0.09); st(B[i], B[(i + 1) % 4], 0.05); st(A[(i + k) % 4], B[(i + k + 1) % 4], 0.05); } }
    // (its jib runs forward over the line of the load, and along it)
    for (const [Y, z] of [[yj, zc - 0.6], [yj, zc + 0.6], [yj + 1.3, zc]]) st([xm - 6, Y, z], [x1, Y, z], 0.08);
    for (let x = xm - 6, k = 0; x < x1 - 0.1; x += 1.7, k++) { const X = Math.min(x1, x + 1.7); for (const z of [zc - 0.6, zc + 0.6]) { st([x, yj, z], [(x + X) / 2, yj + 1.3, zc], 0.045); st([(x + X) / 2, yj + 1.3, zc], [X, yj, z], 0.045); } st([x, yj, zc - 0.6], [x, yj, zc + 0.6], 0.045); }
    for (const [dx, dz] of [[-s, -s], [s, -s], [s, s], [-s, s]]) st([xm + dx, yj, zt + dz], [xm + dx * 0.6, yj + 0.1, zc + dz * 0.5], 0.09);
    const geo = new THREE.CylinderGeometry(1, 1, 1, 8), im = new THREE.InstancedMesh(geo, yel, sticks.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0); sticks.forEach(([a, q, r], i) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...q).sub(A), l = d.length(); im.setMatrixAt(i, M.compose(A.addScaledVector(d, 0.5), Q.setFromUnitVectors(U, d.normalize()), new THREE.Vector3(r, l, r))); }); im.castShadow = true; c.add(im);
    c.add(at(rbox(2.4, 1.6, 1.6, 0.05, matt(0x8d8f92)), xm - 5, yj - 0.9, zc), at(rbox(1.7, 1.9, 1.6, 0.1, yel), xm + 1.2, yj - 1.1, zt + 1.6), at(rbox(1.75, 0.9, 1.4, 0.05, std({ color: 0x9fc4d6, roughness: 0.1, metalness: 0.5 })), xm + 1.22, yj - 0.85, zt + 1.6));
    const g = group(), hook = !/magnet/.test(b.noun || ''), disc = mesh(new THREE.CylinderGeometry(1.05, 1.15, 0.32, 40), dk); disc.position.y = 0.16; if (!hook) g.add(disc, at(mesh(new THREE.CylinderGeometry(0.45, 0.6, 0.18, 28), yel), 0, 0.41, 0), at(mesh(new THREE.TorusGeometry(1.1, 0.04, 8, 40).rotateX(Math.PI / 2), yel), 0, 0.2, 0));
    const lines = []; if (hook) { g.add(at(rbox(0.5, 0.62, 0.34, 0.08, yel), 0, 1.45, 0), at(mesh(new THREE.TorusGeometry(0.24, 0.07, 12, 28, Math.PI * 1.5).rotateZ(-Math.PI), dk), 0, 0.82, 0), at(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 12), dk), 0, 1.12, 0)); for (const [x, z] of [[-0.9, 0.5], [0.9, 0.5], [-0.9, -0.5], [0.9, -0.5]]) lines.push([[0, 0.62, 0], [x * 0.35, -0.55, z * 0.5], 0.022]); } else for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.4; lines.push([[Math.cos(a) * 0.85, 0.32, Math.sin(a) * 0.85], [0, 1.9, 0], 0.028]); } const H = yj - y0 - up; for (const z of [-0.16, 0.16]) lines.push([[0, 1.95, z], [0, H, z], 0.018]);
    for (const [a, q, r] of lines) { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...q).sub(A), l = d.length(), o = mesh(new THREE.CylinderGeometry(r, r, l, 8), dk); o.position.copy(A.addScaledVector(d, 0.5)); o.quaternion.setFromUnitVectors(U, d.normalize()); g.add(o); }
    g.add(at(rbox(0.3, 0.45, 0.45, 0.05, yel), 0, 2.0, 0), at(rbox(1.3, 0.3, 1.3, 0.05, dk), 0, H - 0.05, 0)); c.add(g);
    c.live((t) => { const p = b.pos(t); g.position.set(p.x, p.y + up, p.z); });
  }

  /** The gun a cannonball leaves: its muzzle where the flight begins, its barrel along the way it sets off. */
  /** A castle fired from: the gun tower whose walk is the edge, square at the front corner with a low breastwork on the
   * side towards the camera (so the gun on it is seen) and merlons on its face with an embrasure the shot leaves through;
   * behind it the curtain wall along the line of the shot, its battlements facing the camera, a round tower half way, and
   * the keep at the back with its turrets and its flag — a castle's front, not a slab seen end on. */
  function castleWall({ x, h }) {
    const g = group(), dir = 1, stoneT = T.stone ? T.stone() : null;
    const stone = (tone = 0xcfc5b2) => std({ ...(stoneT ? { map: stoneT } : {}), color: tone, roughness: 0.94 });
    // (a box between two corners, its UVs in metres so the coursed stone is the same size on every face)
    const sb = (x0, x1, y0, y1, z0, z1, m) => { const w = x1 - x0, hh = y1 - y0, d = z1 - z0, geo = new THREE.BoxGeometry(w, hh, d), uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) { const f = (i / 4) | 0, side = f !== 2 && f !== 3; uv.setXY(i, (uv.getX(i) * (f < 2 ? d : w)) / 2.6, (uv.getY(i) * (side ? hh : d)) / 2.6); }
      const m_ = mesh(geo, m); m_.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); g.add(m_); return m_; };
    const wallM = stone(0xe8dfcf), towerM = stone(0xe0d6c4), keepM = stone(0xd8cdb9), dark = matt(0x1c1a18);
    const merlons = (x0, x1, z0, z1, y, along = 'x', tall = 1.5, skip = () => false) => { const L = along === 'x' ? x1 - x0 : z1 - z0, n = Math.max(2, Math.round(L / 1.9)), w = L / (2 * n - 1);
      for (let i = 0; i < n; i++) { const a = (along === 'x' ? x0 : z0) + 2 * i * w; if (skip(a + w / 2)) continue; along === 'x' ? sb(a, a + w, y, y + tall, z0, z1, wallM) : sb(x0, x1, y, y + tall, a, a + w, wallM); } };
    const slits = (x0, x1, y0, y1, z, n) => { for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const sx = x0 + ((i + 0.5) * (x1 - x0)) / n, sy = y0 + (j + 0.5) * (y1 - y0) / 2; sb(sx - 0.12, sx + 0.12, sy - 0.8, sy + 0.8, z, z + 0.05, dark); } };
    // the gun tower: its face at x, its walk at h, 9 m deep along the shot's line, from z −6 to +3
    const gx0 = x - 9, gz0 = -6, gz1 = 3;
    sb(gx0, x, 0, h, gz0, gz1, towerM);
    sb(gx0 - 0.3, x + 0.3, h - 0.9, h - 0.5, gz0 - 0.3, gz1 + 0.3, towerM);   // (the string course under the parapet)
    merlons(x - 0.6, x, gz0, gz1, h + 0.1, 'z', 1.6, (zc) => Math.abs(zc) < 1.4);   // (the face: an embrasure where the gun fires through)
    sb(x - 0.6, x, h, h + 0.1, gz0, gz1, wallM);
    sb(gx0, x, h, h + 0.8, gz1 - 0.5, gz1, wallM);   // (the breastwork towards the camera: low, so the gun shows over it)
    sb(gx0, x, h, h + 1.6, gz0, gz0 + 0.6, wallM);
    slits(gx0 + 1, x - 1, h * 0.25, h * 0.75, gz1, 2);
    // the curtain wall along the line of the shot, back from the gun tower, its battlements towards the camera
    const ch = h * 0.78, cx1 = gx0, cx0 = x - 62, cz0 = -9, cz1 = -4.5;
    sb(cx0, cx1, 0, ch, cz0, cz1, wallM);
    sb(cx0, cx1, ch, ch + 0.1, cz0, cz1, wallM);
    merlons(cx0, cx1, cz1 - 0.6, cz1, ch + 0.1, 'x', 1.5);
    sb(cx0, cx1, ch, ch + 1.0, cz0, cz0 + 0.5, wallM);
    slits(cx0 + 4, cx1 - 2, ch * 0.3, ch * 0.7, cz1, 6);
    // a round tower half way along, a crenellated drum
    { const tx = x - 34, tz = -6.5, R = 4.6, th = h * 1.12, drum = mesh(new THREE.CylinderGeometry(R, R * 1.06, th, 28), towerM); if (stoneT) drum.material = std({ map: tiled(T.stone(), (2 * Math.PI * R) / 2.6, th / 2.6), color: 0xe0d6c4, roughness: 0.94 }); drum.position.set(tx, th / 2, tz); g.add(drum);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, m = mesh(new THREE.BoxGeometry(1.3, 1.5, 0.7), wallM); m.position.set(tx + Math.cos(a) * (R - 0.3), th + 0.75, tz + Math.sin(a) * (R - 0.3)); m.rotation.y = -a + Math.PI / 2; g.add(m); }
      slits(tx - 1.2, tx + 1.2, th * 0.3, th * 0.8, tz + R - 0.02, 1); }
    // the keep at the back: tall, square, a turret at each corner, a flag
    { const kx0 = x - 76, kx1 = x - 58, kz0 = -24, kz1 = -8, kh = h * 1.45;
      sb(kx0, kx1, 0, kh, kz0, kz1, keepM);
      merlons(kx0, kx1, kz1 - 0.6, kz1, kh, 'x', 1.6); merlons(kx1 - 0.6, kx1, kz0, kz1, kh, 'z', 1.6);
      for (const [qx, qz] of [[kx0, kz0], [kx1, kz0], [kx0, kz1], [kx1, kz1]]) { const tu = mesh(new THREE.CylinderGeometry(2, 2, kh + 4, 16), keepM); tu.position.set(qx, (kh + 4) / 2, qz); g.add(tu);
        for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, m = mesh(new THREE.BoxGeometry(0.9, 1.2, 0.5), keepM); m.position.set(qx + Math.cos(a) * 1.75, kh + 4.6, qz + Math.sin(a) * 1.75); m.rotation.y = -a + Math.PI / 2; g.add(m); } }
      slits(kx0 + 3, kx1 - 3, kh * 0.35, kh * 0.8, kz1, 3);
      const pole = mesh(new THREE.CylinderGeometry(0.1, 0.12, 7, 8), matt(0x3a3530)); pole.position.set(kx1 - 2, kh + 4 + 3.5, kz1 - 2); g.add(pole);
      const flagT = painted('scene3d-castleflag', 128, 80, (q, w, hh) => { q.fillStyle = '#b3242a'; q.fillRect(0, 0, w, hh); q.fillStyle = '#e9b83a'; q.fillRect(0, hh * 0.4, w, hh * 0.2); q.fillRect(w * 0.3, 0, w * 0.12, hh); });
      const flag = mesh(new THREE.PlaneGeometry(3.6, 2.2), std({ ...(flagT ? { map: flagT } : { color: 0xb3242a }), roughness: 0.8, side: THREE.DoubleSide }), false); flag.position.set(kx1 - 2 + 1.85, kh + 4 + 5.8, kz1 - 2); g.add(flag);
      c.live((t) => { flag.rotation.y = 0.15 * Math.sin(t * 2.1); }); }
    // (the ground at the foot: a band of rough grass and a few stones fallen from the wall)
    void dir; c.add(g);
  }
  function cannon(b) {
    const p = b.pos(b.t0), v = b.vel(b.t0 + 1e-3), a = Math.atan2(v.y, Math.abs(v.x)), way = v.x < 0 ? -1 : 1, k = clamp(Math.hypot(b.pos(plan.tMax).x - p.x, b.pos(plan.tMax).y - p.y) * 0.03, /cannon ?ball/.test(b.noun || '') ? 1 : clamp((b.size?.top || 1.5) * 1.3, 1, 3.4), 6), O = smalls(), g = group(), L = 1.52, tilt = (a * 180) / Math.PI - 90;
    // (fired from the ground, the engine's point is where its charge sits, at the breech: the barrel lies along the way it
    // sets off and what it fires comes out of the far end; fired from higher up, the point is the muzzle)
    const low = p.y - groundAt(p.x) < 0.3, mx = low ? Math.cos(a) * L : 0, my = low ? Math.sin(a) * L + 0.12 : 0;
    // (the axle, back from the muzzle along the barrel; the wheels are as tall as that puts it above the ground, near enough)
    const ax = mx - Math.cos(a) * 0.95, ay = my - Math.sin(a) * 0.95, bx = mx - Math.cos(a) * L, by = my - Math.sin(a) * L, R = low ? clamp(ay, 0.16, 0.5) : 0.42, foot = low ? 0.05 : ay - R + 0.05;
    const parts = [{ s: 'lathe', p: [[0, 0], [0.17, 0], [0.18, 0.1], [0.15, 0.7], [0.12, 1.4], [0.145, 1.45], [0.145, 1.52], [0.085, 1.52], [0.085, 1.2], [0, 1.2]], at: [bx, by, 0], rot: [0, 0, tilt], m: 'iron' }, { s: 'ball', d: [0.13, 0.13, 0.13], at: [bx - Math.cos(a) * 0.05, by - Math.sin(a) * 0.05, 0], m: 'iron' }, { s: 'cyl', r: 0.045, h: 0.98, at: [ax, ay, 0], rot: [90, 0, 0], m: 'iron' }, { s: 'torus', R, r: 0.045, at: [ax, ay, 0.42], m: 'darkwood', mirror: 'z' }, ...[0, 30, 60, 90, 120, 150].map((d) => ({ s: 'box', d: [R * 2, 0.05, 0.045], at: [ax, ay, 0.42], rot: [0, 0, d], m: 'darkwood', mirror: 'z' })), { s: 'cyl', r: 0.09, h: 0.12, at: [ax, ay, 0.42], rot: [90, 0, 0], m: 'iron', mirror: 'z' }, { s: 'tube', p: [[ax, ay - 0.06, 0.2], [ax - 0.7, Math.max(foot + 0.06, ay - 0.24), 0.17], [ax - 1.35, foot, 0.12]], r: 0.06, m: 'darkwood', mirror: 'z' }];
    // (fired from a wall or a cliff top: the gun on its wheels on the walk behind the edge, its muzzle at the edge — not
    // sunk into the stone with only its muzzle showing — and no more than two and a half times its size, so that it reads as a gun)
    const kk = low ? k : clamp(Math.hypot(b.pos(plan.tMax).x - p.x, b.pos(plan.tMax).y - p.y) * 0.018, 1, 3.4), lift = low ? 0 : Math.max(0, -foot * kk);   // (the walk it stands on is the level it fires from)
    g.add(O.build({ parts })); g.scale.set(kk * way, kk, kk); g.position.set(p.x, p.y + lift, p.z || 0); c.add(g);
    // the shot: a flash at the muzzle and a cloud of white smoke rolling out of it along the barrel, rising, thinning
    const mz = new THREE.Vector3(p.x + way * mx * kk, p.y + lift + my * kk, p.z || 0), dir = new THREE.Vector3(way * Math.cos(a), Math.sin(a), 0);
    const flash = mesh(new THREE.SphereGeometry(0.35 * kk, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0, depthWrite: false }), false); c.add(flash);
    const puffs = [...Array(9)].map((_, i) => { const m = mesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color: 0xeeeae2, roughness: 1, transparent: true, opacity: 0, depthWrite: false }), false); c.add(m); return { m, d: 0.6 + i * 0.55, up: 0.1 + (i % 3) * 0.12, z: ((i * 37) % 7 - 3) * 0.12, s: 0.55 + (i % 4) * 0.18 }; });
    // (gone before what was fired is half-way: a clown inside a cloud is nobody to be seen)
    const span = clamp(0.32 * ((b.tEnd ?? plan.tMax) - b.t0), 0.5, 3.2), sm = Math.min(1, 0.45 + span * 0.3);
    c.live((t) => {
      const u = t - b.t0;
      flash.visible = u >= 0 && u < 0.12; if (flash.visible) { flash.position.copy(mz).addScaledVector(dir, 0.3 * kk); flash.material.opacity = 0.9 * (1 - u / 0.12); flash.scale.setScalar(1 + u * 8); }
      for (const q of puffs) {
        const on = u >= 0 && u < span; q.m.visible = on; if (!on) continue;
        const e = 1 - Math.exp(-u * 2.2), grow = (0.3 + e * 1.1) * q.s * kk * sm;
        q.m.position.copy(mz).addScaledVector(dir, q.d * e * kk * sm).add(new THREE.Vector3(0, (q.up * e + u * 0.25) * kk, q.z * kk));
        q.m.scale.setScalar(grow); q.m.material.opacity = 0.6 * Math.max(0, 1 - u / span);
      }
    });
  }

  /** A plane: a high-winged twin-engined carrier, its hatch where what it drops leaves it. */
  function plane(b) {
    // (a helicopter, a biplane, a hang glider, an airship: its own model, its belly just over what it carries, its rotor turning)
    const alt = /helicopter|chopper|biplane|triplane|spitfire|microlight|paraglider|hang[- ]?glider|concorde|airship|zeppelin|blimp/.exec(b.noun || '')?.[0].replace(/^hang.?glider$/, 'hang glider'), spec = alt && objectOf(alt);
    if (spec) {
      const mine = (plan.riders || []).filter((r) => r.host === b.key), base = (mine.length ? Math.min(...mine.map((r) => r.off[1])) + 0.12 : 0) - (spec.rotor ? 0.75 : 0), g = group(), m = smalls().build(spec), pitch = group(m); g.add(pitch); m.position.y = Math.max(base, -0.75); { const k = clamp(18 / spec.size[0], 1, 1.9); m.scale.setScalar(k); m.position.y *= k; } c.add(g);
      const rot = !!spec.rotor; if (rot) rotorOn(m);
      c.live((t, done, now) => { const p = b.pos(t), v = b.vel(t), dir = b.face(t).dir; g.position.set(p.x, p.y, p.z); g.rotation.y = dir < 0 ? Math.PI : 0; pitch.rotation.z = rot ? -clamp(Math.abs(v.x) * 0.004, 0, 0.12) : clamp(Math.atan2(v.y, Math.max(Math.abs(v.x), 1)), -0.4, 0.4); });
      return;
    }
    // (the engine's point for a plane is the line what it carries leaves along: the fuselage is drawn round that line,
    // its belly just under what it carries, so the parcel is inside it and drops out through the open hatch)
    const mine = (plan.riders || []).filter((r) => r.host === b.key), dz = mine.length ? mine[0].off[2] : 0;
    const g = group(), Rf = 1.25, below = mine.length ? Math.min(...mine.map((r) => r.off[1])) - 0.03 : 0.35;
    const axis = below + Rf, white = paint(0x6f7a82, { roughness: 0.45 }), blue = paint(0x22364f, { roughness: 0.4 });
    const prof = [[0, -8.2], [0.32, -8], [0.7, -6], [1.1, -3.5], [Rf, -2], [Rf, 4.6], [1.18, 5.8], [0.95, 6.9], [0.55, 7.6], [0, 7.9]].map(([r, y]) => new THREE.Vector2(r, y));
    const lathe = (pts, mat, ps = 0, pl = Math.PI * 2) => { const q = mesh(new THREE.LatheGeometry(pts, Math.max(12, Math.round(96 * pl / (Math.PI * 2))), ps, pl), mat);   /* (fine enough round that the cockpit glass's edge is a curve on the nose, not teeth) */ q.rotation.z = -Math.PI / 2; q.position.y = axis; return q; };
    g.add(lathe(prof, white));
    for (const ps of [-0.16, Math.PI - 0.16]) g.add(lathe([new THREE.Vector2(Rf + 0.01, -6), new THREE.Vector2(Rf + 0.01, 5.6)], blue, ps, 0.32));
    // the cockpit's glass, the cabin's windows
    g.add(lathe([new THREE.Vector2(1.135, 6.2), new THREE.Vector2(0.96, 6.95)], glass, Math.PI * 1.12, Math.PI * 0.76));
    for (const sz of [-1, 1]) for (let x = -4; x < 4.5; x += 1.1) g.add(at(mesh(new THREE.BoxGeometry(0.42, 0.36, 0.04), glass, false), x, axis + 0.35, sz * (Math.sqrt(Rf * Rf - 0.35 * 0.35) + 0.005)));
    // the wing above, two engines under it, their propellers turning
    const foil = new THREE.Shape(); foil.moveTo(-1.3, 0); foil.bezierCurveTo(-1.2, 0.22, 0.4, 0.34, 1.3, 0.06); foil.lineTo(1.3, 0); foil.bezierCurveTo(0.2, -0.08, -1, -0.08, -1.3, 0);
    const wing = mesh(new THREE.ExtrudeGeometry(foil, { depth: 22, bevelEnabled: false, curveSegments: 10 }), white); wing.position.set(0.8, axis + Rf * 0.92, -11); g.add(wing);
    const props = [];
    for (const sz of [-1, 1]) {
      const nac = mesh(new THREE.CylinderGeometry(0.42, 0.34, 3.6, 18), white); nac.rotation.z = -Math.PI / 2; nac.position.set(1.4, axis + Rf * 0.75, sz * 3.6); g.add(nac);
      const spin = mesh(new THREE.ConeGeometry(0.3, 0.6, 18), blue); spin.rotation.z = -Math.PI / 2; spin.position.set(3.5, axis + Rf * 0.75, sz * 3.6); g.add(spin);
      const pr = group(); pr.position.set(3.3, axis + Rf * 0.75, sz * 3.6);
      for (let i = 0; i < 4; i++) { const bl = mesh(new THREE.BoxGeometry(0.06, 1.5, 0.2), black); bl.position.y = 0.75; const arm = group(bl); arm.rotation.x = (i * Math.PI) / 2; pr.add(arm); }
      pr.add(mesh(new THREE.CircleGeometry(1.5, 32).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x222222, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }), false));
      g.add(pr); props.push(pr);
    }
    // the tail: fin and tailplane
    const fin_ = new THREE.Shape(); fin_.moveTo(-8, 0); fin_.lineTo(-5.4, 0); fin_.lineTo(-7.2, 3.3); fin_.lineTo(-8.4, 3.3); fin_.closePath();
    const fn = mesh(new THREE.ExtrudeGeometry(fin_, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 }), blue); fn.position.set(0, axis + 0.4, -0.08); g.add(fn);
    const tp = new THREE.Shape(); tp.moveTo(-8.3, -3.6); tp.lineTo(-6.8, -3.6); tp.lineTo(-5.6, 0); tp.lineTo(-6.8, 3.6); tp.lineTo(-8.3, 3.6); tp.closePath();
    const tpl = mesh(new THREE.ExtrudeGeometry(tp, { depth: 0.12, bevelEnabled: false }), white); tpl.rotation.x = Math.PI / 2; tpl.position.y = axis + 0.6; g.add(tpl);
    // the hatch in its belly, open
    g.add(at(mesh(new THREE.BoxGeometry(1.4, 0.03, 0.9), matt(0x1a1c20), false), 0, below + 0.01, 0));
    // (its two doors swung down on their hinges either side of it, the inside of each a pale grey, the outside the
    // fuselage's: the hole reads as a hatch thrown open, what drops from it between them)
    for (const sz of [-1, 1]) {
      const hinge = group(); hinge.position.set(0, below + 0.02, sz * 0.46); hinge.rotation.x = sz * 1.15;
      hinge.add(at(mesh(new THREE.BoxGeometry(1.42, 0.03, 0.46), white), 0, 0, -sz * 0.23));
      hinge.add(at(mesh(new THREE.BoxGeometry(1.36, 0.012, 0.42), matt(0xb8bcc0), false), 0, 0.02 * sz, -sz * 0.23));
      for (const ex of [-0.55, 0.55]) hinge.add(at(mesh(new THREE.BoxGeometry(0.04, 0.05, 0.12), black, false), ex, 0, 0));
      g.add(hinge);
    }
    // (a transport's size: grown about its belly, so what it carries stays in the hatch)
    const big = group(g); g.position.y = -below; big.scale.setScalar(b.drawScale || 2.2);
    c.add(big);
    c.live((t, done, now) => { const p = b.pos(t); big.position.set(p.x, p.y + below, p.z + dz); for (const pr of props) pr.rotation.x = (now / 1000) * 38; });
  }

  /** A four-legged creature: a body, a neck and head, four jointed legs; it gathers and stretches in a leap. */
  /** Somebody sat astride `on` at x along it: its back is found by looking down on it, their hips are put there. */
  function astride(who, on, x, w, k = 1) {
    const f = c.person(false, who), H = 1.7 / k; f.scale.setScalar(H);
    on.updateWorldMatrix(true, true); const top = new THREE.Vector3(x, 50, 0).applyMatrix4(on.matrixWorld), hit = new THREE.Raycaster(top, new THREE.Vector3(0, -1, 0)).intersectObject(on, true)[0], back = hit ? on.worldToLocal(hit.point.clone()).y : 1; on.add(f);
    c.live((t, done, now) => {
      f.userData.animate?.({ act: 'sit', now, pose: { hN: 0.75, hF: 0.75, kN: 1.0, kF: 1.0, lean: -0.05, sN: 0.7, sF: 0.7, eN: 0.55, eF: 0.55, aN: 0.12, aF: 0.12, gN: 1, gF: 1 } });
      const q = f.userData.parts; if (!q) return; for (const [s, d] of [['N', 1], ['F', -1]]) { q.hip[s].rotation.x = -d * w; q.ankle[s].rotation.z = 0; }
      f.position.set(x - q.pelvis.position.x * H, back + (0.045 - q.pelvis.position.y) * H, 0);
    });
  }
  function creature(b) {
    const C = creatureOf(b.noun) || creatureOf('goat'), { outer, pivot, head, tail, legs } = animal(THREE, C.key), two = !legs.some((l) => l.front), hops = /kangaroo|rabbit/.test(C.key);
    // (ridden: whoever is in the saddle goes with its body, over its back)
    if (b.riderWho) {
      // (somebody astride it: sat on its back, a leg down each side, holding on)
      astride(b.riderWho, pivot, -0.08, clamp(C.H * 0.42, 0.45, 1.05));
    }
    if (b.winged) { const w = pieces().wings(Math.max(C.L || 1, C.long || 1) * 0.9); w.position.set(C.H * 0.16, C.H * 0.86 - pivot.position.y, 0); pivot.add(w); }
    // (a horse and its cart: the cart behind it, its shafts either side)
    if (b.cart) { const o = objectOf('cart'), r = smalls().build(o), k = clamp(C.H / 1.6, 0.3, 1.3); r.scale.setScalar(k); r.position.set(-o.size[0] * 0.5 * k - (C.L || 1.6) * 0.1, -pivot.position.y, 0); pivot.add(r); }
    if (b.mounted) { const r = smalls().build(objectOf(b.mounted)); r.position.set(-0.08, C.H * 1.02 - pivot.position.y, 0); pivot.add(r); }
    // (on skates: a boot and a chassis under each foot, wheels or a blade; it stands that much taller)
    if (b.skates) {
      const lift = 0.13 * clamp(C.H, 0.4, 2), s = lift / 0.13; outer.updateMatrixWorld(true); const box = new THREE.Box3(), feet = legs.map((l) => { box.setFromObject(l.knee); return [(box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2]; });
      pivot.position.y += lift; for (const [x, z] of feet) { const k = smalls().build({ parts: [{ s: 'box', d: [0.26, 0.09, 0.15], b: 0.03, at: [0, 0.14, 0], m: 'gloss', c: '#d83a6a' }, { s: 'box', d: [0.3, 0.03, 0.12], b: 0.01, at: [0, 0.095, 0], m: 'steel' }, ...(b.skates === 'blade' ? [{ s: 'box', d: [0.36, 0.08, 0.02], b: 0.005, at: [0, 0.04, 0], m: 'steel' }] : [-0.1, 0.1].map((q) => ({ s: 'cyl', r: 0.05, h: 0.05, at: [q, 0.05, 0.06], rot: [90, 0, 0], m: 'gloss', c: '#f2c230', mirror: 'z' })))] }); k.scale.setScalar(s); k.position.set(x, 0, z); outer.add(k); }
    }
    c.add(outer);
    const [f0, f1] = b.flight || [Infinity, Infinity];
    c.live((t, done, now) => {
      const p = b.pos(t), v = b.vel(t), dir = b.face(t).dir;
      outer.position.set(p.x, p.y, p.z); outer.rotation.y = dir < 0 ? Math.PI : 0; if (b.vscaleAt) outer.scale.setScalar(b.vscaleAt(t));
      const u = t <= f0 ? 0 : t >= f1 ? 1 : (t - f0) / Math.max(f1 - f0, 1e-6), air = t > f0 && t < f1;
      // pitched along its path in the air, level as it leaves and as it lands
      pivot.rotation.z = air ? Math.atan2(v.y, Math.abs(v.x)) * 0.28 * smooth(0, 0.08, u) * (1 - smooth(0.82, 1, u)) : 0;   // (a leap, not a rear: the body nearer level than its path)
      const leap = air ? smooth(0, 0.12, u) * (1 - smooth(0.78, 0.97, u)) : 0, reach = air ? smooth(0.7, 0.92, u) : 0;
      for (const l of legs) {
        if (l.front) { l.hip.rotation.z = 0.5 * leap + 0.35 * reach * (1 - leap); l.knee.rotation.z = -2.3 * leap; }   // (forelegs folded up under the chest)
        else { l.hip.rotation.z = -0.85 * leap + 0.1 * Math.sin(now / 700) * 0; l.knee.rotation.z = 0.35 * leap; }
      }
      head.rotation.z = -0.25 * leap + 0.03 * Math.sin((now || 0) / 900); tail.rotation.z = 0.4 * leap + 0.06 * Math.sin((now || 0) / 700);
      // on its feet and going along: a walk, then a trot, then a gallop as it is quicker for its size; a hopper hops
      const going = !air && !done && Math.abs(v.x) > 0.05 && Math.abs(v.y) < 0.8 * Math.abs(v.x) && !/slid|slip|skat|sledg/.test(plan.words || '') ? 1 : 0;
      if (going) {
        const pace = Math.abs(v.x) / Math.sqrt(9.8 * C.H), run = smooth(1.2, 2.4, pace), k = (Math.abs(p.x - b.pos(b.t0).x) / (C.L * (1.1 + 1.1 * run))) * TAU, big = 0.3 + 0.35 * run;
        if (hops) { const h = Math.abs(Math.sin(k / 2)); outer.position.y += 0.3 * C.H * h; for (const l of legs) { l.hip.rotation.z = (l.front ? 0.35 : -0.6) * h; l.knee.rotation.z = (l.front ? -0.7 : 0.5) * h; } }
        else legs.forEach((l, i) => { const w = Math.sin(k + (two ? 0 : run > 0.5 ? (l.front ? 0 : Math.PI * 0.8) : (l.front ? 0 : Math.PI / 2)) + (i % 2 ? (two ? Math.PI : Math.PI * (1 - 0.75 * run)) : 0)); l.hip.rotation.z = big * w; l.knee.rotation.z = -0.55 * big * Math.max(0, Math.cos(k + (i % 2 ? Math.PI : 0))) * (l.front ? 1.6 : -0.6); });
        if (!two && !hops) { pivot.rotation.z = 0.05 * run * Math.sin(k); outer.position.y += 0.05 * C.H * run * Math.abs(Math.sin(k / 2)); }
      }
    });
  }

  /** Someone under a parachute: flat out in the free fall, then the canopy breaks out over them and they hang from it. */
  function skydiver(b) {
    const g = group(), fig = c.person(), k = b.vscale || 1, ch = parachute(THREE), body = group(); fig.scale.setScalar(1.76); body.add(fig); { const pk = rbox(0.2, 0.42, 0.34, 0.06, matt(0x2c4a7c)), ch0 = fig.userData.parts?.chest; if (ch0) { pk.scale.setScalar(1 / 1.76); ch0.add(at(pk, -0.105, 0.1, 0)); } else body.add(at(pk, -0.17, 1.2, 0)); } ch.o.position.y = 1.42; g.add(body, ch.o); g.scale.setScalar(k); c.add(g);
    const open = b.bare ? Infinity : b.segs.find((q) => q.kind === 'drive')?.t0 ?? Infinity, down = b.tEnd;
    c.live((t, done, now) => {
      const p = b.pos(t), u = smooth(0, 0.7, t - open + (open < 1e-6 ? 1 : 0)), landed = t >= down - 1e-6 && p.y < 1; g.position.set(p.x, p.y, p.z);
      ch.o.visible = u > 0.02; ch.o.scale.set(0.12 + 0.88 * u, 0.55 + 0.45 * u, 0.12 + 0.88 * u); ch.o.rotation.z = 0.05 * Math.sin((now || 0) / 900);
      const flat = open === Infinity || t < open ? smooth(0, 1.1, t - b.t0) : 1 - u; body.rotation.z = -1.25 * flat * (landed ? 0 : 1); body.position.y = 0.5 * flat; body.position.x = b.bare ? -0.85 * flat : 0;   // (falling free: face down, arms and legs out)
      fig.userData.animate?.({ act: 'stand', now, pose: { lean: 0.02, head: 0.1 + 0.5 * flat, sN: lerp(2.75, 1.9, flat), sF: lerp(2.75, 2.2, flat), eN: 0.35, eF: 0.35, aN: 0.12, aF: 0.12, hN: lerp(0.22, -0.35, flat), hF: lerp(0.05, -0.2, flat), kN: lerp(0.35, 0.7, flat), kF: lerp(0.3, 0.7, flat) } });
    });
  }

  /** A skier: the stage's own person, on skis, leaning into the air; the skis come round to the slope she lands on. */
  const SKI_AIR = { lean: -0.42, chest: 0.05, head: 0.35, hN: 0.95, hF: 0.95, kN: 1.15, kF: 1.15, fN: -0.25, fF: -0.25, sN: 0.55, sF: 0.55, aN: 0.18, aF: 0.18, eN: 0.55, eF: 0.55 };
  /** A lift: a glass-fronted car of brushed steel, a passenger in it, hung on its ropes from the machine room at the
      top of a glazed steel shaft on the face of an office block, a landing with its doors at every floor. */
  function liftMover(b) {
    let top = 0; for (let i = 0; i <= 40; i++) top = Math.max(top, b.pos((plan.tMax * i) / 40).y);
    // (something let fall down the shaft on to it: the shaft is as high as that was, and the lift is met at its roof)
    const above = things.filter((q) => q !== b && !q.rides && Math.abs(q.pos(0).x - b.pos(0).x) < 0.5 && q.pos(0).y > top + 3), onRoof = above.length > 0;
    const x = b.pos(0).x, z = b.pos(0).z || 0, fl = 3.5, nF = onRoof ? Math.ceil((Math.max(...above.map((q) => q.pos(0).y)) + 1) / fl) : Math.max(4, Math.ceil((top + 2.4) / fl) + 2), Hs = nF * fl;
    const steelM = std({ color: 0x9aa1a8, metalness: 0.85, roughness: 0.3 }), dark = std({ color: 0x2c3036, roughness: 0.5, metalness: 0.4 }), glassS = new THREE.MeshPhysicalMaterial({ color: 0xbfd6e2, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
    const W = 2.4, Dp = 2.2;
    // the office block behind: its face in bands of glass and spandrel, a floor slab at every level
    const face = painted('scene3d-office', 256, 256, (q, w, h) => { q.fillStyle = '#5f7889'; q.fillRect(0, 0, w, h); const g2 = q.createLinearGradient(0, 0, w, h); g2.addColorStop(0, 'rgba(255,255,255,0.25)'); g2.addColorStop(1, 'rgba(0,0,0,0.15)'); q.fillStyle = g2; q.fillRect(0, 0, w, h);
      q.fillStyle = '#d9d6cf'; q.fillRect(0, h * 0.78, w, h * 0.22); q.fillStyle = '#c9c5bd'; for (let i = 0; i < 4; i++) q.fillRect(i * w / 4, 0, 6, h * 0.78); });
    c.add(at(mesh(new THREE.BoxGeometry(40, Hs, 14), std({ map: tiled(face, 10, nF), color: 0xffffff, roughness: 0.35, metalness: 0.2 })), x, Hs / 2, z - Dp / 2 - 7.2));
    // the shaft: four steel columns at its corners, a beam round it at each floor, glass on its three open sides
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) c.add(at(mesh(new THREE.BoxGeometry(0.18, Hs + 1.5, 0.18), steelM), x + dx * W / 2, (Hs + 1.5) / 2, z + dz * Dp / 2));
    for (let i = 0; i <= nF; i++) { const y = i * fl; for (const dz of [-1, 1]) c.add(at(mesh(new THREE.BoxGeometry(W, 0.14, 0.14), steelM, false), x, y + 0.02, z + dz * Dp / 2)); for (const dx of [-1, 1]) c.add(at(mesh(new THREE.BoxGeometry(0.14, 0.14, Dp), steelM, false), x + dx * W / 2, y + 0.02, z)); }
    for (const [w, d, px, pz] of [[W, 0.02, 0, Dp / 2], [0.02, Dp, -W / 2, 0], [0.02, Dp, W / 2, 0]]) c.add(at(mesh(new THREE.BoxGeometry(w, Hs, d), glassS, false), x + px, Hs / 2, z + pz));
    // the landings: a slab out from the building to the shaft at each floor, its doors in the back
    for (let i = 1; i < nF; i++) { const y = i * fl; c.add(at(mesh(new THREE.BoxGeometry(W + 1.6, 0.25, 1.4), std({ color: 0xcfcac2, roughness: 0.8 }), false), x, y - 0.12, z - Dp / 2 - 0.7));
      for (const s of [-1, 1]) c.add(at(mesh(new THREE.BoxGeometry(0.5, 2.1, 0.05), steelM, false), x + s * 0.27, y + 1.05, z - Dp / 2 - 0.02)); }
    // the forecourt: stone flags from the building out past the camera, a kerb at its edge
    c.add(at(mesh(new THREE.BoxGeometry(60, 0.08, 40), std({ map: texOf('stone', 20, 14), color: 0xd4cfc6, roughness: 0.85 }), false), x, 0.04, z - Dp / 2 - 0.2 + 20 - 7.2 + 7.2));
    // the machine room on top, the pulley, the ropes and the counterweight's rails
    c.add(at(mesh(new THREE.BoxGeometry(W + 0.6, 1.6, Dp + 0.6), dark), x, Hs + 0.8, z));
    const pul = mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.18, 24).rotateX(Math.PI / 2), steelM); pul.position.set(x, Hs - 0.3, z); c.add(pul);
    // the car: brushed steel, its front glazed, a handrail, a light in its ceiling, someone in it
    const car = group(); c.add(car);
    const cw = W - 0.3, cd = Dp - 0.3, ch = 2.4;
    car.add(at(mesh(new THREE.BoxGeometry(cw, 0.12, cd), dark), 0, 0.06, 0), at(mesh(new THREE.BoxGeometry(cw, 0.1, cd), steelM), 0, ch, 0));
    car.add(at(mesh(new THREE.BoxGeometry(cw, ch, 0.05), steelM), 0, ch / 2, -cd / 2));
    for (const s of [-1, 1]) car.add(at(mesh(new THREE.BoxGeometry(0.05, ch, cd), glassS, false), s * cw / 2, ch / 2, 0));
    car.add(at(mesh(new THREE.BoxGeometry(cw, ch, 0.03), glassS, false), 0, ch / 2, cd / 2));
    for (const s of [-1, 1]) car.add(at(mesh(new THREE.BoxGeometry(0.07, ch, 0.07), steelM, false), s * cw / 2, ch / 2, cd / 2));
    car.add(at(mesh(new THREE.BoxGeometry(cw - 0.2, 0.04, 0.04), steelM, false), 0, 0.95, -cd / 2 + 0.08));
    car.add(at(mesh(new THREE.BoxGeometry(0.8, 0.03, 0.5), std({ color: 0xfff6e0, emissive: 0xfff1d0, emissiveIntensity: 0.8 }), false), 0, ch - 0.06, 0));
    { const person = c.person ? c.person() : null; if (person) { const pg = group(person.o || person); pg.position.set(0.3, 0.12, -0.1); car.add(pg); } }
    const ropes = []; for (const dx of [-0.12, 0, 0.12]) { const r = mesh(new THREE.CylinderGeometry(0.015, 0.015, 1, 6), dark, false); c.add(r); ropes.push([r, dx]); }
    c.live((t) => { const p = b.pos(t), py = p.y - (onRoof ? ch + 0.05 : 0); car.position.set(x, py, z); const y0 = py + ch + 0.05, y1 = Hs - 0.3; for (const [r, dx] of ropes) { r.position.set(x + dx, (y0 + y1) / 2, z); r.scale.y = Math.max(0.01, y1 - y0); } });
  }
  /** A motorcycle and its rider: pitched along the way it is going, its wheels turning at its speed. */
  function bikeMover(b) {
    const M = motorbike(THREE, { color: 0xc8302c }), o = group(M.o), pitch = group(o); c.add(pitch);
    o.position.y = 0;
    c.live((t) => { const p = b.pos(t), v = b.vel ? b.vel(t) : { x: 1, y: 0 }, sp = Math.hypot(v.x, v.y), a = sp > 0.3 ? Math.atan2(v.y, Math.abs(v.x)) : 0;
      pitch.position.set(p.x, p.y, p.z); if (b.vscaleAt) pitch.scale.setScalar(b.vscaleAt(t)); pitch.rotation.set(0, v.x < 0 ? Math.PI : 0, clamp(a, -0.6, 0.6) * 0.8);
      for (const w of M.wheels) w.rotation.z = -(p.x / 0.32); });
  }
  /** A boat on the water: a river launch, its bow the way it goes, a wake spreading behind it. */
  function boatMover(b) {
    const B = riverBoat(THREE, { color: (boatMover.out = (boatMover.out || 0) + 1) > 1 ? 0xc8302c : 0x1f4f7a }), o = group(B.o); c.add(o);
    const wakeT = painted('scene3d-wake', 256, 128, (q, w, h) => { const gr = q.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,0.75)'); q.fillStyle = gr;
      q.beginPath(); q.moveTo(w, h / 2 - 10); q.lineTo(0, 0); q.lineTo(0, h); q.lineTo(w, h / 2 + 10); q.closePath(); q.fill(); });
    const wake = mesh(new THREE.PlaneGeometry(14, 7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: wakeT, transparent: true, depthWrite: false, opacity: 0.8 }), false); wake.renderOrder = 2; c.add(wake);
    c.live((t, done, now) => { const p = b.pos(t), q = b.pos(t + 0.05), back = q.x < p.x, k = b.vscaleAt ? b.vscaleAt(t) : 1; o.scale.setScalar(k); wake.scale.setScalar(k); o.position.set(p.x, p.y + 0.02 * Math.sin(now / 420), p.z); o.rotation.y = back ? Math.PI : 0; o.rotation.z = 0.012 * Math.sin(now / 610);
      wake.position.set(p.x + (back ? 1 : -1) * (B.L / 2 + 6.5) * k, p.y + 0.03, p.z); wake.rotation.y = back ? Math.PI : 0; });
  }
  /** A bridge across the river, its deck at h with the parapet rail at x (where what is dropped from it leaves): a
      concrete beam on tapered stone piers standing in the water, the river's banks either side — the far one a wooded
      valley side rising to the deck, the near one a low meadow. */
  function bridge({ x, h }) {
    const stone = std({ map: texOf('stone', 2, 8), color: 0xb8ab98, roughness: 0.9 }), conc = std({ map: texOf('sand', 30, 1), color: 0xc9c4ba, roughness: 0.85 }), steelR = std({ color: 0x4d5258, metalness: 0.6, roughness: 0.4 });
    const dw = 6, x0 = x - dw, zA = -150, zB = 60;
    // the deck: a beam 2.2 m deep, its fascia, the road on it, a rail along each side
    c.add(at(mesh(new THREE.BoxGeometry(dw, 2.2, zB - zA), conc), x0 + dw / 2, h - 1.1, (zA + zB) / 2));
    c.add(at(mesh(new THREE.BoxGeometry(0.3, 0.5, zB - zA), conc), x - 0.15, h - 2.3, (zA + zB) / 2));
    for (const xr of [x - 0.1, x0 + 0.1]) {
      c.add(at(mesh(new THREE.BoxGeometry(0.08, 0.08, zB - zA), steelR, false), xr, h + 1.05, (zA + zB) / 2));
      c.add(at(mesh(new THREE.BoxGeometry(0.06, 0.06, zB - zA), steelR, false), xr, h + 0.55, (zA + zB) / 2));
      const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 1.05, 0.07), steelR, Math.ceil((zB - zA) / 2)), M4 = new THREE.Matrix4();
      for (let i = 0; i < posts.count; i++) posts.setMatrixAt(i, M4.makeTranslation(xr, h + 0.52, zA + i * 2));
      c.add(posts);
    }
    // the piers: tapered, in dressed stone, a cutwater upstream, standing in the water clear of the boat's line
    for (const zp of [-24, -64, -104]) {   // (none on the near side: it would stand between the camera and the river)
      const top = h - 2.2, pg = new THREE.CylinderGeometry(1.6, 2.4, top + 3, 4, 1); pg.rotateY(Math.PI / 4); pg.scale(1.2, 1, 2.2);
      c.add(at(mesh(pg, stone), x0 + dw / 2, (top - 3) / 2, zp));
      c.add(at(mesh(new THREE.BoxGeometry(dw + 0.6, 0.8, 7), stone), x0 + dw / 2, top - 0.4, zp));
    }
    // the far bank: a valley side rising from the water to the deck, wooded; the near: a low meadow by the water
    const far = new THREE.PlaneGeometry(900, 150, 90, 30).rotateX(-Math.PI / 2), fp = far.attributes.position;
    for (let i = 0; i < fp.count; i++) { const X = fp.getX(i) + x, Z = fp.getZ(i) - 105, d = -Z - 30; fp.setY(i, d <= 0 ? -1 : Math.min(h + 6, d * 0.85 + 2) + 5 * (noise2(X * 0.02, Z * 0.03) - 0.5) * Math.min(1, d / 10)); fp.setX(i, X); fp.setZ(i, Z); }
    far.computeVertexNormals(); c.add(mesh(far, std({ map: texOf('grass', 40, 8), color: 0x86a062, roughness: 1 }), false));
    const near = new THREE.PlaneGeometry(900, 120).rotateX(-Math.PI / 2); near.translate(x, 0.5, 34 + 60); c.add(mesh(near, std({ map: texOf('grass', 60, 8), color: 0x8aa766, roughness: 1 }), false));
    const trees = []; for (let i = 0; i < 160; i++) { const X = x + (SC.rnd() - 0.5) * 500, Z = -40 - SC.rnd() * 90, d = -Z - 30, y = Math.min(h + 6, d * 0.85 + 2); trees.push({ x: X, y: y - 0.3, z: Z, h: 9 + SC.rnd() * 8 }); }
    c.add(SC.broadleaf(trees));
  }
  function skier(b) {
    const g = group(), fig = c.person(); fig.scale.setScalar(1.72); g.add(fig);
    const skis = group(), skiM = paint(0xd6342c, { roughness: 0.35 });
    for (const sz of [-1, 1]) {
      const s = rbox(1.75, 0.025, 0.085, 0.008, skiM); s.position.set(0.05, -0.0125, sz * 0.12); skis.add(s);
      const tip = rbox(0.18, 0.025, 0.085, 0.008, skiM); tip.position.set(0.98, 0.03, sz * 0.12); tip.rotation.z = 0.5; skis.add(tip);
    }
    g.add(skis);
    const poleM = std({ color: 0x2a2d33, roughness: 0.4, metalness: 0.7 });
    for (const sz of [-1, 1]) {
      const pole = mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.15, 8), poleM); pole.position.set(-0.3, 0.6, sz * 0.32); pole.rotation.z = 1.05; g.add(pole);
      const bask = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 12), poleM, false); bask.position.set(-0.75, 0.36, sz * 0.32); bask.rotation.z = 1.05; g.add(bask);
    }
    c.add(g);
    const land = (plan.landings || []).find((e) => e.body === b.key), sf = land && (plan.surfaces || []).find((s) => s.id === land.on);
    const aLand = sf ? Math.atan2(sf.y2 - sf.y1, sf.x2 - sf.x1) : 0, v0 = b.vel(b.flight ? b.flight[0] + 1e-6 : 0), aOff = Math.atan2(v0.y, Math.abs(v0.x) || 1);
    const [f0, f1] = b.flight || [0, 0];
    c.live((t, done, now) => {
      const p = b.pos(t), v = b.vel(t), u = f1 > f0 ? clamp((t - f0) / (f1 - f0), 0, 1) : 1, dir = b.face(t).dir;
      g.position.set(p.x, p.y, p.z); g.rotation.y = dir < 0 ? Math.PI : 0; if (b.vscaleAt) g.scale.setScalar(b.vscaleAt(t));
      skis.rotation.z = lerp(aOff, aLand, smooth(0.15, 0.95, u));
      fig.rotation.z = -0.3 + skis.rotation.z * 0.35;
      // (in the air a skier holds a jumper's crouch — knees and hips bent, body forward over the skis, legs together,
      // hands low in front — not a long-jumper's arms-up stretch; the knees take the landing as the jump's own)
      const inAir = t > f0 + 0.08 && t < f1 - 0.12;
      fig.userData.animate?.({ act: 'jump', u: t - f0, vy: v.y, land: t >= f1 - 1e-6 ? t - f1 : undefined, now, pose: inAir ? SKI_AIR : undefined });
    });
  }

  /** A block: oiled wood, its front face at the point (it meets the spring, the wall, the foot of the slope, with that face). */
  function blockMover(b) {
    const s = b.side, g = group(), inner = group(at(rbox(s, s, s, s * 0.08, P.M.oak), -s / 2, s / 2, 0));
    g.add(inner); c.add(g);
    c.live((t) => { const p = b.pos(t); g.position.set(p.x, p.y, p.z); turn(g, b.face(t)); });
  }

  /** A parcel: taped card, its bottom at the point; it turns a little as it falls and lands square. */
  function parcelMover(b) {
    const s = b.side, w = s * 0.9, h = s * 0.65, d = s * 0.75, g = group(), spin = group(), box = P.block(w, h, d, 'parcel');
    box.position.y = -h / 2; spin.position.y = h / 2; spin.add(box); g.add(spin); c.add(g);
    const [f0, f1] = b.flight || [0, 0];
    c.live((t) => {
      const p = b.pos(t), u = f1 > f0 ? clamp((t - f0) / (f1 - f0), 0, 1) : 0;
      g.position.set(p.x, p.y, p.z);
      if (b.vscale) g.scale.setScalar(1 + (b.vscale - 1) * smooth(f0 + 0.15, f0 + 1.2, t));   // (drawn larger than life once clear of the plane, to be seen from far off)
      spin.rotation.z = 0.35 * Math.sin((t - f0) * 1.7) * (1 - u * u) * (u > 0 ? 1 : 0); spin.rotation.x = 0.2 * Math.sin((t - f0) * 1.1) * (1 - u * u) * (u > 0 ? 1 : 0);
    });
  }

  /** An ordinary thing, built from its parts (js/render/objects3d.js), its bottom at the point. In the air it tumbles
      about its own middle, slowly, and comes down upright; a rocket points the way it goes. China and glass break
      where they land, fruit bursts, a balloon pops: the thing is gone and its pieces fly out and settle. */
  /** Whoever rides it, on it: a cyclist in the saddle, their feet on the pedals; someone standing on a board. The joints
      are found from where the hands and feet have to be (figure.js: lengths in body heights). */
  function mount(b, g) {
    const H = 1.76, f = c.person(), L = 0.245 * H, Lu = 0.165 * H, Lf = 0.15 * H; f.scale.setScalar(H); g.add(f);
    const two = (dx, dy, a, q) => { const d = Math.min(Math.hypot(dx, dy), (a + q) * 0.995), h = Math.acos(clamp((a * a + d * d - q * q) / (2 * a * d), -1, 1)), k = Math.PI - Math.acos(clamp((a * a + q * q - d * d) / (2 * a * q), -1, 1)); return [Math.atan2(dx, -dy), h, k]; };
    if (!/bicycle|bike/.test(b.board)) { f.position.y = b.obj.size[1]; c.live((t, done, now) => f.userData.animate?.({ act: 'stand', now, pose: { twist: -0.5, hN: 0.35, kN: 0.5, hF: -0.1, kF: 0.45, sN: 0.7, sF: -0.6, aN: 0.5, aF: 0.6, lean: -0.15 } })); return; }
    const seat = [-0.2, 0.95], crank = [-0.05, 0.3], bar = [0.34, 1.02], lean = -0.62;
    c.live((t, done, now) => {
      const s = b.pos(t).x - b.pos(0).x, ph = -Math.abs(s) / 0.34 / 2.4, leg = (q) => { const x = crank[0] + 0.16 * Math.cos(q), y = crank[1] + 0.16 * Math.sin(q) + 0.09, [w, h, k] = two(x - seat[0], y - seat[1], L, L); return [w + h, k]; };
      const [hN, kN] = leg(ph), [hF, kF] = leg(ph + Math.PI), sh = [seat[0] - 0.285 * H * Math.sin(lean), seat[1] + 0.285 * H * Math.cos(lean)], [w, h, e] = two(bar[0] - sh[0], bar[1] - sh[1], Lu, Lf), sN = w - h - lean;
      f.userData.animate?.({ act: 'stand', now, pose: { lean, chest: 0, head: 0.45, twist: 0, hN, kN, hF, kF, fN: 0, fF: 0, sN, sF: sN, eN: e, eF: e, aN: 0.12, aF: 0.12, gN: 1.1, gF: 1.1 } });
      // (the figure stands itself on its lower foot: put it back so that its hips are on the saddle)
      const R = (p, k) => [L * (Math.sin(p) + Math.sin(p - k)), L * (Math.cos(p) + Math.cos(p - k))], A = R(hN, kN), B = R(hF, kF); f.position.set(seat[0] + (A[0] + B[0]) / 2, seat[1] - 0.045 * H - Math.max(A[1], B[1]), 0);
    });
  }

  /** A roller coaster: two rails and their spine on the course's own line, ties between, and steel legs down to the ground. */
  function coaster(pts) {
    const red = paint(0xe9e6dd), leg = paint(0x3a5f8f), T3 = (x, y, z) => new THREE.Vector3(x, y, z), rails = pts.filter((p, i) => i === 0 || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 1e-3), lo = plan.box.xLo - 30, hi = plan.box.xHi + 30;
    const P2 = rails.map(([x, y]) => [clamp(x, lo, hi), y + 0.02]);
    const bar = (a, q, r, m) => { const d = q.clone().sub(a), l = d.length(); if (l < 1e-3) return; const o = mesh(new THREE.CylinderGeometry(r, r, l, 12), m); o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(T3(0, 1, 0), d.normalize()); c.add(o); };
    for (let i = 1; i < P2.length; i++) {
      const [x0, y0] = P2[i - 1], [x1, y1] = P2[i], l = Math.hypot(x1 - x0, y1 - y0); if (l < 0.01) continue;
      for (const z of [-0.56, 0.56]) bar(T3(x0, y0 - 0.06, z), T3(x1, y1 - 0.06, z), 0.06, red);
      bar(T3(x0, y0 - 0.55, 0), T3(x1, y1 - 0.55, 0), 0.16, red);
      const n = Math.round(l / 1.2); for (let j = 0; j <= n; j++) { const u = j / Math.max(n, 1), x = lerp(x0, x1, u), y = lerp(y0, y1, u); bar(T3(x, y - 0.06, -0.56), T3(x, y - 0.5, 0), 0.035, red); bar(T3(x, y - 0.06, 0.56), T3(x, y - 0.5, 0), 0.035, red); }
      const k = Math.max(1, Math.round(Math.abs(x1 - x0) / 7)); for (let j = 0; j <= k; j++) { const u = j / k, x = lerp(x0, x1, u), y = lerp(y0, y1, u) - 0.6; if (y < 0.4) continue; for (const s of [-1, 1]) bar(T3(x, y, 0), T3(x, 0, s * (0.8 + y * 0.12)), 0.11, leg); for (let h = 3; h < y - 1; h += 4) { const w = 0.8 + y * 0.12, q = w * (1 - h / y); bar(T3(x, h, -q), T3(x, h, q), 0.06, leg); } }
    }
  }

  /** Someone swimming: front crawl, half out of the water, by how far they have gone. */
  function swimMover(b) {
    const H = 1.76, g = group(), f = c.person(); f.scale.setScalar(H); f.rotation.z = -Math.PI / 2 + 0.06; f.position.set(-0.85, 0.02, 0); g.add(f); c.add(g);
    const wake = std({ color: 0xffffff, roughness: 0.9, transparent: true, opacity: 0.55, depthWrite: false }); for (const s of [-1, 1]) { const m = mesh(new THREE.CircleGeometry(0.5, 24).rotateX(-Math.PI / 2), wake, false); m.scale.set(1.9, 1, 0.22); m.position.set(-0.9, 0.03, s * 0.32); m.rotation.y = s * 0.16; g.add(m); }
    c.live((t, done, now) => {
      const p = b.pos(t), k = b.vscaleAt ? b.vscaleAt(t) : 1; g.position.set(p.x, p.y, p.z); g.scale.setScalar(k); turn(g, { dir: b.face(t).dir, rz: 0 });
      const q = (Math.abs(p.x - b.pos(0).x) / 0.55) * 1.2, w = Math.sin(q * 3) * 0.22;
      f.userData.animate?.({ act: 'stand', now, pose: { sN: Math.PI - q, sF: -q, eN: 0.25, eF: 0.25, aN: 0.12, aF: 0.12, head: 0.5, hN: w, hF: -w, kN: 0.12, kF: 0.12, fN: 0.9, fF: 0.9, lean: 0 } });
      f.position.y = 0.02;
    });
  }

  /** a helicopter's rotor, turning on its mast */
  function rotorOn(body) {
    const [x, y, r] = objectOf('helicopter').rotor, rot = group(...[0, 60, 120].map((d) => { const q = rbox(r * 2, 0.04, 0.34, 0.01, black); q.rotation.y = (d * Math.PI) / 180; return q; }), mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.18, 14), black)); rot.position.set(x, y, 0); body.add(rot);
    c.live((t, done, now) => { rot.rotation.y = (now || 0) / 28 + t * 9; });
  }

  function objectMover(b) {
    if (/magnet|^crane$/.test(b.noun || '') && things.length > 1 && b.pos(0).y - groundAt(b.pos(0).x) > 3) return liftMagnet(b);
    const O = (homes ??= makeHomes(THREE, { std, mesh, at, tex: c.tex, TEX: c.TEX, tiled: c.tiled })).objects;
    const H = b.obj.size[1], g = group(), spin = group(), body = O.build(b.obj);
    if (/helicopter|chopper/.test(b.noun || '')) rotorOn(body);
    body.position.y = -H / 2; spin.position.y = H / 2; spin.add(body); g.add(spin); c.add(g);
    // (what rolls: a barrel on its side, a wheel on its rim, turned by how far it has gone)
    const wheel = /\b(tyre|wheel|hoop|hula)s?\b/.test(b.noun || ''), drum = /\b(barrel|drum|keg|tin|tin can|can|cask|cylinder)s?$/.test(b.noun || '');
    if ((wheel || drum) && b.segs.length && b.segs.every((q) => q.kind !== 'fly' && q.kind !== 'swing') && Math.abs(b.pos(b.tEnd).x - b.pos(b.t0).x) > 0.3 && !(drum && /\b(slid(?:es|ing)|pushed|dragged|pulled|towed)\b/.test(plan.words || ''))) {
      const R = drum ? b.obj.size[0] / 2 : H / 2, k0 = b.vscale || 1, x0 = b.pos(b.t0); if (drum) body.rotation.x = Math.PI / 2, body.position.set(0, 0, -H / 2); spin.position.y = R; g.scale.setScalar(k0);
      c.live((t) => { const p = b.pos(t), f = b.face(t), k = b.vscaleAt ? b.vscaleAt(t) : k0; g.scale.setScalar(k); g.position.set(p.x, p.y, p.z); turn(g, { dir: 1, rz: f.dir * (f.rz || 0) }); spin.rotation.z = -Math.sign(p.x - x0.x || 1) * Math.hypot(p.x - x0.x, p.y - x0.y) / (R * k); }); return;
    }
    if (b.rider) mount(b, g);
    if (b.riderWho) astride(b.riderWho, body, 0, clamp(b.obj.size[2] * 0.6, 0.3, 1), b.vscale || 1);
    const k = b.vscale || 1; g.scale.setScalar(k);
    if (/pancake|omelette|crepe/.test(b.noun || '') && /\bpan\b/.test(plan.words || '')) {
      // the pan it is tossed from, held out in front, flicked up as it leaves
      const pan = O.build(objectOf('pan')), p = b.pos(b.t0), hold = group(); pan.rotation.y = Math.PI; hold.add(pan); hold.scale.setScalar(b.vscale || 1); hold.position.set(p.x, p.y - 0.012 * (b.vscale || 1), p.z); c.add(hold); c.live((t) => { hold.rotation.z = 0.22 * Math.sin(Math.PI * clamp((t - b.t0) / 0.3, 0, 1)); });
    }
    const [f0, f1] = b.flight || [0, 0], v0 = b.flight ? b.vel(f0 + 1e-3) : { x: 0 }, way = v0.x < 0 ? -1 : 1, fast = Math.min(1, Math.hypot(v0.x, v0.y || 0) / 3 + 0.25), T = f1 - f0;
    const hit = (plan.landings || []).find((e) => e.body === b.key), blow = b.blow, broken = blow ? {} : null;
    const driven = /\b(truck|lorry|car|van|campervan|limousine|limo|hearse|tractor|bus|ambulance|fire engine|tank|bulldozer|kart|buggy|dodgem|chariot|cart|sleigh|jet ?ski|snowplough|steamroller|tuk-tuk|milk float|hovercraft|caravan)$/.test(b.noun || '');
    const ahead = driven || /paper|rocket (?:sledge|sled|car)|jet car|torpedo|spaceship|space ?craft|shuttle|sword|dagger|dart|comet|jet ?ski|submarine/.test(b.noun || ''), nose = ahead || /rocket|missile|firework/.test(b.noun || ''), turns = b.breaks || Math.min(...b.obj.size) / Math.max(...b.obj.size) < 0.6 ? Math.max(0, Math.round(T * 0.9 * fast)) : 0;
    const thin = b.obj.size[1] < 0.22 * Math.max(b.obj.size[0], b.obj.size[2]) ? 0.65 : 0;   // (a flat thing banks as it flies: edge on, it is a line)
    // (how far it has turned as it strikes: the pieces start from there)
    const struck = broken ? -way * (0.5 + turns * TAU * 0.45) * fast * 1.4 : 0;
    if (broken) { Object.assign(broken, breakThing(THREE, O.build(b.obj), b.obj.size, k, { ...blow, inside: INSIDE(b.noun), g: plan.g || 9.8, turn: struck })); broken.o.visible = false; c.add(broken.o); }
    c.live((t, done, now) => {
      const p = b.pos(t), u = T > 0 ? clamp((t - f0) / T, 0, 1) : 0;
      if (broken) {
        const over = t > blow.t + 1e-6;
        g.visible = !over; broken.o.visible = over; if (over) { broken.at(t - blow.t); return; }
      }
      if (b.inside) g.visible = t > b.t0 + 0.02;   // (in the barrel until it goes)
      g.position.set(p.x, p.y - (b.swims ? H * 0.45 * (b.vscaleAt ? b.vscaleAt(t) : k) : 0), p.z);   // (what swims is half in the water)
      if (b.vscaleAt) g.scale.setScalar(b.vscaleAt(t));
      if (!b.flight && b.face) turn(g, b.face(t));   // (on a slope it lies along it, and goes the way it faces)
      if (/helicopter|chopper/.test(b.noun || '')) { spin.rotation.z = -clamp(Math.abs(b.vel(t).x) * 0.004, 0, 0.12); return; }   // (level, its nose a little down as it goes)
      if (/^diving /.test(b.noun || '')) return;   // (a bird in its dive: nose down all the way)
      if (/paper/.test(b.noun || '')) spin.rotation.x = 0.7;   // (banked towards the camera: flat on, it is a line)
      if (nose) { const v = b.vel(t); if (Math.hypot(v.x, v.y) > 0.3) spin.rotation.z = driven ? (b.flight ? Math.atan2(v.y, Math.abs(v.x) + 1) * 0.6 : 0) : ahead ? Math.atan2(v.y, v.x) : Math.atan2(v.y, v.x) - Math.PI / 2; return; }
      // (breaking, it is still turning as it strikes; otherwise it is upright again by the time it is down)
      const a = u > 0 && u < 1 ? (broken ? -way * (0.5 + turns * TAU * 0.45) * u * u * fast * 1.4 : -way * turns * TAU * smooth(0, 1, u)) : 0;
      spin.rotation.z = a; spin.rotation.x = u > 0 && u < 1 ? (0.18 + thin) * Math.sin(u * Math.PI) : 0;
    });
  }

  /** A board, a plank, a rod, a javelin, an arrow: its own shape, its middle at the point. A board turns slowly end over
      end as it flies and lands flat; a thing with a point flies nose first, along its path (staging: the engine moves
      its middle only). */
  function plankMover(b) {
    const q = b.long || { L: 1.2, W: 0.3, T: 0.025 }, g = group(), spin = group();
    if (q.round) {
      const wood = q.L > 1.8 || q.point ? std({ color: q.L > 2 && q.point ? 0xd0342c : q.L > 2 ? 0xb8bcc2 : 0xc9a46a, roughness: q.L > 2 ? 0.35 : 0.7, metalness: q.L > 2 && !q.point ? 0.6 : 0 }) : P.M.oak;
      const shaft = mesh(new THREE.CylinderGeometry(q.W / 2, q.W / 2, q.L * (q.point ? 0.9 : 1), 12).rotateZ(Math.PI / 2), q.W > 0.1 ? std({ color: 0x6b4a2e, roughness: 0.95 }) : wood);
      if (q.point) shaft.position.x = -q.L * 0.05; if (q.L > 1.8 && b.vscaleAt) spin.scale.set(1, 2.4, 2.4);   // (a javelin drawn larger on a long flight is drawn stouter too, or it is a hair)
      spin.add(shaft);
      if (q.point) {
        const tip = mesh(new THREE.ConeGeometry(q.W * 0.75, q.L * 0.1, 12).rotateZ(-Math.PI / 2), std({ color: 0x3a3d42, roughness: 0.3, metalness: 0.9 }));
        tip.position.x = q.L * 0.45; spin.add(tip);
        if (q.L < 1) for (let i = 0; i < 3; i++) {   // (an arrow's or a dart's flights)
          const fl = mesh(new THREE.BoxGeometry(q.L * 0.14, q.W * 3.2, 0.002), std({ color: i ? 0xf2efe8 : 0xd6342c, roughness: 0.8, side: THREE.DoubleSide }));
          fl.position.set(-q.L * 0.42, 0, 0); fl.rotation.x = (i * TAU) / 3; fl.translateY(q.W * 1.6); spin.add(fl);
        }
        if (q.L > 2) { const grip = mesh(new THREE.CylinderGeometry(q.W * 0.62, q.W * 0.62, q.L * 0.1, 12).rotateZ(Math.PI / 2), std({ color: 0x2a2d33, roughness: 0.8 })); grip.position.x = -q.L * 0.02; spin.add(grip); }
      }
    } else {
      // (a board: sawn timber, its grain along it, its arrises softened; a ladder its two stiles and rungs)
      if (q.L >= 2.9 && q.W > 0.35) {
        for (const z of [-1, 1]) spin.add(at(rbox(q.L, q.T, q.T * 0.8, q.T * 0.12, P.M.oak), 0, 0, (z * q.W) / 2));
        for (let i = 0; i < 10; i++) { const r = mesh(new THREE.CylinderGeometry(0.016, 0.016, q.W, 8).rotateX(Math.PI / 2), P.M.oak); r.position.x = -q.L / 2 + 0.15 + (i * (q.L - 0.3)) / 9; spin.add(r); }
      } else {
        spin.add(rbox(q.L, q.T, q.W, Math.min(q.T, q.W) * 0.18, planks(0.5, q.L / 1.4, 0xfff0c8)));   // (pale sawn pine: it stands out from a painted deck)
        // (its edges drawn dark, so that a pale board on a dark deck or road is a board and not a smear)
        const eg = new THREE.EdgesGeometry(new THREE.BoxGeometry(q.L, q.T, q.W)), el = new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color: 0x4a3420 }));
        el.raycast = () => {}; spin.add(el);
      }
    }
    g.add(spin); c.add(g);
    const [f0, f1] = b.flight || [0, 0];
    c.live((t) => {
      const p = b.pos(t), v = b.vel(t), u = f1 > f0 ? clamp((t - f0) / (f1 - f0), 0, 1) : 0, f = b.face(t);
      g.position.set(p.x, p.y + q.T / 2, p.z);
      if (b.vscaleAt) g.scale.setScalar(b.vscaleAt(t)); else if (b.vscale) g.scale.setScalar(1 + (b.vscale - 1) * smooth(f0, f0 + 0.6, t));
      if (q.point) { const sp = Math.hypot(v.x, v.y); g.rotation.set(0, 0, sp > 0.3 ? Math.atan2(v.y, v.x) : f.dir < 0 ? Math.PI : 0); spin.rotation.x = (t - f0) * 6 * (u > 0 && u < 1 ? 1 : 0); return; }
      turn(g, f);
      // (end over end, slowly, a whole number of half turns so it comes down flat)
      const turns = Math.max(1, Math.round((f1 - f0) * 0.8)) * Math.PI;
      spin.rotation.z = u > 0 && u < 1 ? turns * smooth(0, 1, u) : 0;
    });
  }

  /** A pendulum's bob: brass, its middle at the point, its eye towards the pivot. */
  function bobMover(b) {
    const r = b.radius || 0.05, o = P.bob(r); c.add(o);
    c.live((t) => { const p = b.pos(t), f = b.face(t); o.position.set(p.x, p.y, p.z); o.rotation.z = f.hung ? f.rz : 0; });
  }

  /** Someone riding a vehicle, who throws what they hold: standing where their hand is the engine's starting point. */
  function rider(r) {
    const host = byKey[r.host], ball = byKey[r.key];
    if (!host || !ball) return;
    const fig = c.person(); fig.scale.setScalar(1.8); c.add(fig);
    const hand = 1.65, aim = Math.atan2(r.throw[1], Math.hypot(r.throw[0], r.throw[2]) || 1e-9), eye = hand + 0.05;
    const tEnd = ball.flight ? ball.flight[1] : plan.tMax, back = Math.abs(ball.pos(tEnd).x - (host.pos(tEnd).x + r.off[0])) < 1.2;   // (it comes back down to the hand)
    const catchPose = { lean: 0.05, head: 0.55, sN: 2.75, sF: 2.65, aN: 0.15, aF: 0.2, eN: 0.35, eF: 0.4, hN: 0.04, hF: -0.04, kN: 0.12, kF: 0.1 };
    c.live((t, done, now) => {
      const h = host.pos(t), x = h.x + r.off[0] - 0.32, y = h.y + r.off[1] - hand, z = h.z + r.off[2];
      fig.position.set(x, y, z);
      const q = ball.pos(t), late = back && t > tEnd - 0.45;
      fig.userData.animate?.({ act: 'throw', u: t - r.tRelease, aim, now, look: t > r.tRelease ? Math.atan2(q.y - (y + eye), Math.max(Math.abs(q.x - x), 0.6)) : undefined, pose: late ? catchPose : undefined });
    });
  }
}

/** an animal by its noun: { key, L, H at the shoulder, top, long } in metres (js/render/models3d/animals.js), or null */
export const creatureOf = (noun) => { const key = animalFor(noun); return key ? { key, ...ANIMALS[key] } : null; };
