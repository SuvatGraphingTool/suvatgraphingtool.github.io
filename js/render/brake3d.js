// brake3d.js — "Twice the speed" from the road: a long straight street in
// three dimensions, the two cars already on their way down it, and one steady
// camera behind the faster one. When the brakes go on, the only thing that
// changes in the picture is the brake lights.
//
// It is a second way of LOOKING at the same motion (rule 4): where each car
// is at any time comes from the engine (f.bodies[i].pos(t)), before the line
// (t < 0) as well as after it, and nothing here decides it. What is added is
// only what a camera sees: wheels that turn by the distance gone, tail lights
// that are dim until the brakes are on and bright while the speed is falling,
// and the faint marks the tyres leave from the line to where the car is now.
//
// Every frame is a function of the time alone, so the scrub bar and the
// going-over can take it to any instant, forwards or back. Nothing shakes,
// sways or zooms: the one camera move is a slow rise, late in the stop, to
// take in where each car came to rest.
//
// three.js (vendor/three, MIT) and the cars (assets/cars: Kenney's Car Kit,
// CC0) are fetched only when this experiment is opened. js/render/lab.js
// draws this picture onto the stage's own canvas and puts the chips, the
// names and the readouts over it as it does for every other experiment; if
// WebGL is not there, it carries on with the side view.

import * as THREE from '../../vendor/three/three.module.min.js';
import { GLTFLoader } from '../../vendor/three/GLTFLoader.js';

// (the cars can be coming for eight seconds at forty metres a second, so the street starts well behind the line)
const LANE = 1.9, ROAD_W = 8.4, CAR = 1.75, Z0 = -520, Z1 = 1100, LEN = Z1 - Z0, MID = (Z0 + Z1) / 2;
// (the long strips are cut every thirty metres, and what lies on the road is drawn a hair towards the camera, so nothing on it flickers or drops out)
const SEG = Math.round(LEN / 30), DECAL = (k) => ({ polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k * 2 });
const FOV = 50, BEHIND = 8.2, UP = 2.9, AHEAD = 16, FOG = 460, SKY = FOG + 30;   // (past the fog there is nothing to draw: the sky sits just behind it)
const asset = (p) => new URL(p, document.baseURI).href;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
const ease = (u) => { const x = clamp(u, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };   // (no speed and no jolt at either end)
const lerp = (a, b, u) => a + (b - a) * u;
function rng(seed) { let s = seed >>> 0; return () => { s += 0x6d2b79f5; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function tex(w, h, paint, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
const glow = (rgb) => tex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(0.35, `rgba(${rgb},0.45)`); r.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });

const LOOK = {
  day: { top: '#2f79d4', mid: '#83b6ea', low: '#d2e5f4', fog: '#c6dcec', cloud: '255,255,255', under: '#5a5d55', grass: '#5d8a47', walk: '#b1aea5', kerb: '#cbc9c1', road: '#ffffff', hemi: [0xdcecff, 0x55603f, 1.5], sun: [0xfff1d8, 3.1, [-38, 64, -46]], lampOn: 0, win: 0.0, exposure: 1.0 },
  night: { top: '#060a22', mid: '#1b2152', low: '#3b4279', fog: '#2c3360', cloud: '118,126,190', under: '#12141c', grass: '#1d3324', walk: '#5a5f70', kerb: '#5f6579', road: '#c4c9da', hemi: [0x8f9fe0, 0x23283a, 1.5], sun: [0xa9b8ff, 1.5, [30, 60, -40]], lampOn: 1, win: 1.0, exposure: 1.45 },
};

/** What the paint, the glass and a wet road mirror: a sky over a ground, the sun or the moon, and at night a row of street lamps. */
function mirror(renderer, K, night) {
  const s = new THREE.Scene(), lit = (c, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false });
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, map: tex(8, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, K.top); q.addColorStop(0.3, K.mid); q.addColorStop(0.48, K.low); q.addColorStop(0.53, K.under); q.addColorStop(1, K.under); g.fillStyle = q; g.fillRect(0, 0, w, h); }) })));
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(night ? 3 : 7, 16, 8), lit(K.sun[0], night ? 5 : 13)); lamp.position.set(...K.sun[2]).normalize().multiplyScalar(24); s.add(lamp);
  if (night) for (const side of [-1, 1]) for (let z = -36; z <= 36; z += 12) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), lit(0xffd08a, 8)); b.position.set(side * 7, 6.5, z + side * 3); s.add(b); }
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(s, 0.03); pm.dispose();
  return rt.texture;
}

/** The sky, all the way round: deep overhead, pale and hazy at the horizon, a few long low clouds. */
function skyMap(K, night) {
  return tex(2048, 1024, (g, w, h) => {
    const u = w / 1024, s = g.createLinearGradient(0, 0, 0, h * 0.5), q = rng(night ? 9 : 3);
    s.addColorStop(0, K.top); s.addColorStop(0.68, K.mid); s.addColorStop(0.93, K.low); s.addColorStop(1, K.fog);
    g.fillStyle = K.fog; g.fillRect(0, 0, w, h); g.fillStyle = s; g.fillRect(0, 0, w, h * 0.5);
    for (let c = 0; c < (night ? 18 : 30); c++) {
      const cx = (0.04 + q() * 0.92) * w, cy = h * (0.355 + q() * 0.105), len = (30 + q() * 80) * u;
      for (let k = 0; k < 16; k++) {
        const x = cx + (q() - 0.5) * len, y = cy + (q() - 0.5) * 5 * u, rad = (8 + q() * 20) * u, b = g.createRadialGradient(0, 0, 0, 0, 0, rad);
        b.addColorStop(0, `rgba(${K.cloud},${night ? 0.1 : 0.2})`); b.addColorStop(1, `rgba(${K.cloud},0)`);
        g.save(); g.translate(x, y); g.scale(1, 0.3); g.fillStyle = b; g.beginPath(); g.arc(0, 0, rad, 0, 7); g.fill(); g.restore();
      }
    }
    const haze = g.createLinearGradient(0, h * 0.44, 0, h * 0.5); haze.addColorStop(0, K.fog + '00'); haze.addColorStop(1, K.fog + 'ff'); g.fillStyle = haze; g.fillRect(0, h * 0.44, w, h * 0.06);
  });
}

function world(night, models, ice, renderer) {
  // (in winter the same street: snow where the grass was, and the first car's lane sheet ice)
  const K = { ...(night ? LOOK.night : LOOK.day), ...(ice ? { grass: night ? '#5d6c8c' : '#e8eef4', walk: night ? '#7f8aa6' : '#dde4ea', kerb: night ? '#8d97b0' : '#eef2f5' } : {}) }, r = rng(night ? 77 : 41);
  const scene = new THREE.Scene(), env = mirror(renderer, K, night);
  scene.background = new THREE.Color(K.fog);
  scene.fog = new THREE.Fog(K.fog, 70, FOG);
  scene.add(new THREE.HemisphereLight(K.hemi[0], K.hemi[1], K.hemi[2]));
  const sun = new THREE.DirectionalLight(K.sun[0], K.sun[1]);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 1, far: 220 });
  scene.add(sun, sun.target);

  // the sky goes along with the camera, so it is always as far away as a sky is
  const sky = new THREE.Group(), dome = new THREE.Mesh(new THREE.SphereGeometry(SKY, 32, 16), new THREE.MeshBasicMaterial({ map: skyMap(K, night), side: THREE.BackSide, fog: false, depthWrite: false }));
  dome.renderOrder = -10; sky.add(dome); scene.add(sky);
  if (night) {
    const N = 700, at = new Float32Array(N * 3), col = new Float32Array(N * 3), q = rng(23);
    for (let i = 0; i < N; i++) {
      const el = Math.asin(0.07 + q() * 0.93), az = q() * Math.PI * 2, b = (0.25 + 0.75 * q() * q()) * smooth((el - 0.07) / 0.25), warm = q();
      at.set([Math.cos(el) * Math.sin(az) * SKY * 0.97, Math.sin(el) * SKY * 0.97, Math.cos(el) * Math.cos(az) * SKY * 0.97], i * 3); col.set([b * (0.85 + warm * 0.15), b * 0.9, b * (1 - warm * 0.2)], i * 3);
    }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(at, 3)); sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    sky.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: 1.8, sizeAttenuation: false, vertexColors: true, fog: false, transparent: true, depthWrite: false, toneMapped: false })));
    const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(128, 128, (g) => { const h = g.createRadialGradient(64, 64, 14, 64, 64, 64); h.addColorStop(0, 'rgba(190,205,255,0.5)'); h.addColorStop(0.4, 'rgba(150,170,255,0.12)'); h.addColorStop(1, 'rgba(150,170,255,0)'); g.fillStyle = h; g.fillRect(0, 0, 128, 128); g.fillStyle = '#f3f1e4'; g.beginPath(); g.arc(64, 64, 17, 0, 7); g.fill(); g.fillStyle = 'rgba(170,172,180,0.5)'; for (const [x, y, k] of [[58, 58, 5], [70, 66, 4], [62, 72, 3], [72, 56, 2.5]]) { g.beginPath(); g.arc(x, y, k, 0, 7); g.fill(); } }), fog: false, transparent: true, depthWrite: false, toneMapped: false }));
    moon.position.set(0.3, 0.29, 0.91).normalize().multiplyScalar(SKY * 0.95); moon.scale.setScalar(SKY * 0.19); sky.add(moon);
  }

  const flat = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m; };
  // the ground, the road, its paint
  flat(new THREE.PlaneGeometry(900, LEN, 1, SEG), new THREE.MeshStandardMaterial({ color: K.grass, roughness: 1 }), 0, -0.03, MID);
  const asphalt = tex(512, 512, (g, w, h) => {
    g.fillStyle = '#373a40'; g.fillRect(0, 0, w, h); const q = rng(5);
    for (let i = 0; i < 26000; i++) { const v = 36 + q() * 66; g.fillStyle = `rgba(${v},${v},${v + 4},${0.2 + q() * 0.35})`; g.fillRect(q() * w, q() * h, 1 + q() * 1.5, 1 + q() * 1.5); }
    // where the wheels run the surface is worn darker and smoother
    for (const lane of [-LANE, LANE]) for (const side of [-0.78, 0.78]) { const cx = (0.5 + (lane + side) / ROAD_W) * w, band = g.createLinearGradient(cx - 30, 0, cx + 30, 0); band.addColorStop(0, 'rgba(10,11,14,0)'); band.addColorStop(0.5, 'rgba(10,11,14,0.24)'); band.addColorStop(1, 'rgba(10,11,14,0)'); g.fillStyle = band; g.fillRect(cx - 30, 0, 60, h); }
    for (let i = 0; i < 10; i++) { g.strokeStyle = `rgba(16,16,19,${0.12 + q() * 0.16})`; g.lineWidth = 0.8 + q(); g.beginPath(); let x = q() * w, y = q() * h; g.moveTo(x, y); for (let k = 0; k < 3; k++) { x += (q() - 0.5) * 50; y += (q() - 0.5) * 50; g.lineTo(x, y); } g.stroke(); }
  }, [1, LEN / ROAD_W]);
  // (at night the street is wet: it is smoother, and it mirrors the sky and the lamps)
  flat(new THREE.PlaneGeometry(ROAD_W, LEN, 1, SEG), new THREE.MeshStandardMaterial({ map: asphalt, color: K.road, roughness: night ? 0.46 : 0.84, metalness: 0.02, envMap: env, envMapIntensity: night ? 0.85 : 0.25 }), 0, 0, MID);
  const paint = new THREE.MeshStandardMaterial({ color: night ? 0xc9cbd2 : 0xf3f1e6, roughness: 0.7, ...DECAL(1) });
  for (const s of [-1, 1]) flat(new THREE.PlaneGeometry(0.16, LEN, 1, SEG), paint, s * (ROAD_W / 2 - 0.32), 0.012, MID);
  const dashes = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 3), paint, Math.floor(LEN / 9)); const M = new THREE.Matrix4(), Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < dashes.count; i++) dashes.setMatrixAt(i, M.compose(V.set(0, 0.012, Z0 + 4 + i * 9), Q, S));
  dashes.receiveShadow = true; scene.add(dashes);
  flat(new THREE.PlaneGeometry(ROAD_W - 0.5, 0.55), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, emissive: 0xffffff, emissiveIntensity: night ? 0.25 : 0, ...DECAL(3) }), 0, 0.022, -0.3);

  if (ice) {
    const sheet = tex(256, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); const q = rng(19); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${q() < 0.5 ? '120,160,200' : '255,255,255'},${0.25 + q() * 0.4})`; g.lineWidth = 0.6 + q() * 1.4; g.beginPath(); let x = q() * w, y = q() * h; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (q() - 0.5) * 70; y += (q() - 0.5) * 70; g.lineTo(x, y); } g.stroke(); } }, [1, LEN / 6]);
    flat(new THREE.PlaneGeometry(ROAD_W / 2 - 0.5, LEN, 1, SEG), new THREE.MeshPhysicalMaterial({ map: sheet, color: night ? 0x9fc2e6 : 0xd2eafa, roughness: 0.07, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.86, envMap: env, envMapIntensity: night ? 1.2 : 0.7, ...DECAL(2) }), -ROAD_W / 4 - 0.08, 0.018, MID);
  }

  // the gutters, the kerbstones and the pavements, flagged; behind them a strip where cars are left
  const slabs = tex(256, 256, (g, w, h) => { const q = rng(31), n = 4, c = w / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = 196 + Math.floor(q() * 40); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i * c, j * c, c, c); } g.strokeStyle = 'rgba(70,70,74,0.55)'; g.lineWidth = 2; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * c, 0); g.lineTo(i * c, h); g.moveTo(0, i * c); g.lineTo(w, i * c); g.stroke(); } }, [1, LEN / 2.9]);
  const flags = new THREE.MeshStandardMaterial({ color: K.walk, map: slabs, roughness: 0.92 }), kerb = new THREE.MeshStandardMaterial({ color: K.kerb, roughness: 0.8 });
  const gutter = new THREE.MeshStandardMaterial({ color: night ? 0x1d1f27 : 0x2b2d31, roughness: night ? 0.3 : 0.7, envMap: env, envMapIntensity: night ? 1 : 0.2, ...DECAL(1) }), bay = new THREE.MeshStandardMaterial({ color: night ? 0x3d4150 : 0x6f7075, roughness: 0.9, ...DECAL(1) });
  for (const s of [-1, 1]) {
    flat(new THREE.PlaneGeometry(0.2, LEN, 1, SEG), gutter, s * (ROAD_W / 2 - 0.1), 0.011, MID);
    const k = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.24, LEN, 1, 1, SEG), kerb); k.position.set(s * (ROAD_W / 2 + 0.15), 0.08, MID); k.receiveShadow = true; scene.add(k);
    const m = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.2, LEN, 1, 1, SEG), flags); m.position.set(s * (ROAD_W / 2 + 1.75), 0.07, MID); m.receiveShadow = true; scene.add(m);
    flat(new THREE.PlaneGeometry(2.7, LEN, 1, SEG), bay, s * (ROAD_W / 2 + 4.55), 0.004, MID);
  }

  // a board every ten metres after the line, saying how far from the line it is
  const post = new THREE.MeshStandardMaterial({ color: 0x5d6470, roughness: 0.6, metalness: 0.5 });
  for (let d = 10; d <= 400; d += 10) {
    const big = d % 50 === 0;
    for (const s of [-1, 1]) flat(new THREE.PlaneGeometry(big ? 1.1 : 0.7, 0.14), paint, s * (ROAD_W / 2 - (big ? 0.95 : 0.75)), 0.013, d);
    const face = tex(128, 64, (g) => { g.fillStyle = big ? '#f2c230' : '#f4f5f7'; g.fillRect(0, 0, 128, 64); g.strokeStyle = '#14161a'; g.lineWidth = 5; g.strokeRect(3, 3, 122, 58); g.fillStyle = '#14161a'; g.font = '700 44px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(d), 64, 35); });
    for (const s of [-1, 1]) {
      const b = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.58), new THREE.MeshStandardMaterial({ map: face, roughness: 0.6, emissive: 0xffffff, emissiveMap: face, emissiveIntensity: night ? 0.55 : 0.05, side: THREE.DoubleSide }));
      b.position.set(s * (ROAD_W / 2 + 0.75), 1.25, d); b.rotation.y = Math.PI; b.castShadow = true; scene.add(b);
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.25, 6), post); p.position.set(s * (ROAD_W / 2 + 0.75), 0.62, d + 0.01); scene.add(p);
    }
  }

  // the street lamps, on alternate sides; a bench and a bin between them
  const lampN = Math.floor(LEN / 34), poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.11, 7.4, 8), post, lampN), arms = new THREE.InstancedMesh(new THREE.BoxGeometry(2.3, 0.1, 0.12), post, lampN);
  const heads = new THREE.InstancedMesh(new THREE.BoxGeometry(0.75, 0.12, 0.3), new THREE.MeshStandardMaterial({ color: 0xfff4d0, emissive: 0xffe2a0, emissiveIntensity: K.lampOn ? 3 : 0.05 }), lampN);
  const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(15, 15), new THREE.MeshBasicMaterial({ map: glow('255,214,150'), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }), lampN);
  const sheen = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 30), new THREE.MeshBasicMaterial({ map: glow('255,224,170'), transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending }), lampN);
  const I = new THREE.Quaternion(), halo = new Float32Array(lampN * 3);
  for (let i = 0; i < lampN; i++) {
    const s = i % 2 ? 1 : -1, z = Z0 + 10 + i * 34, x = s * (ROAD_W / 2 + 2.6);
    poles.setMatrixAt(i, M.compose(V.set(x, 3.7, z), I, S)); arms.setMatrixAt(i, M.compose(V.set(x - s * 1.1, 7.35, z), I, S));
    heads.setMatrixAt(i, M.compose(V.set(x - s * 2.1, 7.28, z), I, S)); pools.setMatrixAt(i, M.compose(V.set(x - s * 2.6, 0.03, z), Q, S));
    sheen.setMatrixAt(i, M.compose(V.set(x - s * 4.6, 0.031, z), Q, S)); halo.set([x - s * 2.1, 7.2, z], i * 3);
  }
  poles.castShadow = true; scene.add(poles, arms, heads);
  if (K.lampOn) {
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(halo, 3));
    scene.add(pools, sheen, new THREE.Points(hg, new THREE.PointsMaterial({ map: glow('255,226,170'), size: 3.4, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending })));
  }
  const benchN = Math.floor(LEN / 68), wood = new THREE.MeshStandardMaterial({ color: night ? 0x4a3a2c : 0x8a6038, roughness: 0.8 }), tin = new THREE.MeshStandardMaterial({ color: night ? 0x1f2b26 : 0x2f4a3c, roughness: 0.5, metalness: 0.4 });
  const seats = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.07, 1.8), wood, benchN), backs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.42, 1.8), wood, benchN), legs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.45, 1.5), tin, benchN), bins = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.27, 0.23, 0.85, 10), tin, benchN);
  for (let i = 0; i < benchN; i++) {
    const s = i % 2 ? -1 : 1, z = Z0 + 27 + i * 68, x = s * (ROAD_W / 2 + 2.45);
    seats.setMatrixAt(i, M.compose(V.set(x, 0.66, z), I, S)); backs.setMatrixAt(i, M.compose(V.set(x + s * 0.25, 0.9, z), I, S));
    legs.setMatrixAt(i, M.compose(V.set(x, 0.4, z), I, S)); bins.setMatrixAt(i, M.compose(V.set(x, 0.6, z + 1.9), I, S));
  }
  seats.castShadow = backs.castShadow = bins.castShadow = true; scene.add(seats, backs, legs, bins);

  // trees beyond the parked cars, and the buildings behind them
  const treeN = Math.floor(LEN / 13) * 2, trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.22, 2.6, 6), new THREE.MeshStandardMaterial({ color: night ? 0x2a2018 : 0x6a4a30, roughness: 1 }), treeN);
  const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: ice ? 0xffffff : night ? 0x1c3524 : 0x4f8f45, roughness: 1, flatShading: true }), treeN), tint = new THREE.Color();
  for (let i = 0; i < treeN; i++) {
    const s = i % 2 ? 1 : -1, z = Z0 + Math.floor(i / 2) * 13 + r() * 6, x = s * (ROAD_W / 2 + 6.8 + r() * 1.6), k = 1.15 + r() * 0.95;
    trunks.setMatrixAt(i, M.compose(V.set(x, 1.3, z), I, S)); crowns.setMatrixAt(i, M.compose(V.set(x, 2.5 + k * 0.85, z), I, new THREE.Vector3(k, k * (0.95 + r() * 0.35), k)));
    crowns.setColorAt(i, ice ? tint.setHSL(0.55, 0.12, (night ? 0.4 : 0.82) + r() * 0.1) : tint.setHSL(0.29 + r() * 0.06, 0.4 + r() * 0.15, (night ? 0.16 : 0.34) + r() * 0.08));
  }
  trunks.castShadow = crowns.castShadow = true; scene.add(trunks, crowns);
  const cells = 8, lit = Array.from({ length: cells * cells }, () => r() < 0.34);
  const wall = (emit) => (g, w, h) => { const c = w / cells; g.fillStyle = emit ? '#000' : '#d8d2c6'; g.fillRect(0, 0, w, h); for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) { const on = lit[j * cells + i]; g.fillStyle = emit ? (on ? (i + j) % 5 ? '#ffd98a' : '#bfe1ff' : '#05060a') : '#3d5670'; g.fillRect(i * c + c * 0.22, j * c + c * 0.2, c * 0.56, c * 0.56); if (!emit) { g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(i * c + c * 0.22, j * c + c * 0.2, c * 0.56, c * 0.14); } } };
  const wallMap = tex(256, 256, wall(false)), litMap = tex(256, 256, wall(true));
  const hues = night ? [0x6a7096, 0x7a7fa2, 0x5f6890, 0x837a9c] : [0xe6dccb, 0xd7c2a8, 0xc9d2d8, 0xe2b9a0, 0xbfc7b6, 0xd9d9de];
  for (const s of [-1, 1]) for (let z = Z0 + 20; z < Z0 + LEN * 0.8;) {
    const bw = 10 + r() * 14, bd = 10 + r() * 8, bh = 7 + r() * r() * 44, a = wallMap.clone(), e = litMap.clone();
    for (const m of [a, e]) { m.needsUpdate = true; m.repeat.set(Math.max(1, Math.round(bw / 3.2)) / cells, Math.max(1, Math.round(bh / 3.3)) / cells); m.offset.set(Math.floor(r() * cells) / cells, Math.floor(r() * cells) / cells); }
    const b = new THREE.Mesh(new THREE.BoxGeometry(bd, bh, bw), new THREE.MeshStandardMaterial({ map: a, color: hues[Math.floor(r() * hues.length)], roughness: 0.9, emissive: 0xffffff, emissiveMap: e, emissiveIntensity: K.win * 1.5 }));
    b.position.set(s * (ROAD_W / 2 + 10.6 + bd / 2 + r() * 5), bh / 2, z + bw / 2); b.castShadow = !night; b.receiveShadow = true; scene.add(b);
    z += bw + 1.5 + r() * 7;
  }
  // cones at the line where the brakes go on
  for (const s of [-1, 1]) for (const dz of [-0.9, 0.3]) { const c = models.cone.clone(); c.scale.setScalar(1.6); c.position.set(s * (ROAD_W / 2 - 0.05), 0, dz); scene.add(c); }

  // paint that mirrors the sky, glass with it, and tyres that do not: one material for each tint of each of the kit's own
  const coats = new Map();
  const dress = (root, hue) => root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    const tyre = /^wheel-/.test(o.name) || /^wheel-/.test(o.parent?.name || ''), key = `${o.material.uuid}${tyre ? 't' : 'p'}${hue}`;
    if (!coats.has(key)) { const m = o.material.clone(); m.envMap = env; m.envMapIntensity = tyre ? 0.2 : night ? 1.3 : 0.7; m.roughness = tyre ? 0.75 : 0.26; m.metalness = tyre ? 0 : 0.3; if (!tyre) m.color.multiply(new THREE.Color(hue)); coats.set(key, m); }
    o.material = coats.get(key);
  });
  // cars left at the side, none of them near the line
  const hues2 = [0xffffff, 0xc9d3e8, 0xf0e2c4, 0x8f97a6, 0xdcc4c4, 0xbdd6c6, 0x6f7684];
  for (const s of [-1, 1]) for (let z = Z0 + 24 + r() * 30; z < 620; z += 24 + r() * 44) {
    if (Math.abs(z) < 16) continue;
    const p = models[r() < 0.5 ? 'sedan-sports' : 'hatchback-sports'].clone(true); p.scale.setScalar(CAR); dress(p, hues2[Math.floor(r() * hues2.length)]);
    p.position.set(s * (ROAD_W / 2 + 4.5 + (r() - 0.5) * 0.3), 0.01, z); p.rotation.y = s > 0 ? Math.PI : 0; scene.add(p);
  }

  // the two cars, their lights, and what each of them leaves on the road
  const red = glow('255,20,12'), white = glow('255,244,214');
  const mark = new THREE.MeshBasicMaterial({ color: 0x08080a, transparent: true, opacity: night ? 0.24 : 0.2, depthWrite: false, ...DECAL(4) }), scratch = new THREE.MeshBasicMaterial({ color: night ? 0xdfeeff : 0x64829f, transparent: true, opacity: 0.4, depthWrite: false, ...DECAL(4) });
  const cars = [['sedan-sports', -LANE], ['hatchback-sports', LANE]].map(([name, x], nth) => {
    const onIce = ice && nth === 0;
    const car = new THREE.Group(), body = models[name].clone(true); body.scale.setScalar(CAR); dress(body, 0xffffff);
    const box = new THREE.Box3().setFromObject(body), back = box.min.z, front = box.max.z, wide = (box.max.x - box.min.x) / 2;
    const wheels = []; body.traverse((o) => { if (/^wheel-/.test(o.name)) wheels.push(o); });
    car.add(body); car.position.x = x; scene.add(car);
    const lamp = (map, px, py, pz, size) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.set(px, py, pz); s.scale.setScalar(size); car.add(s); return s; };
    // the tail lights: a lens that is always a little lit, and the glow that the brakes add to it
    const lens = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.BoxGeometry(wide * 0.44, 0.12, 0.06), new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false })); m.position.set(s * wide * 0.66, 0.78, back + 0.01); car.add(m); return m; });
    const brakes = [-1, 1].map((s) => lamp(red, s * wide * 0.66, 0.78, back - 0.05, 1));
    let spill = null;
    if (night) { spill = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 5.6), new THREE.MeshBasicMaterial({ map: red, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); spill.rotation.x = -Math.PI / 2; spill.position.set(0, 0.034, back - 1.5); car.add(spill); }
    if (night) { lamp(white, -wide * 0.7, 0.7, front + 0.02, 1.7); lamp(white, wide * 0.7, 0.7, front + 0.02, 1.7); const beam = new THREE.SpotLight(0xeef2ff, 170, 46, 0.5, 0.7, 1.6); beam.position.set(0, 0.9, front); beam.target.position.set(0, 0, front + 22); car.add(beam, beam.target); }
    const skids = [-1, 1].map((s) => { const m = flat(new THREE.PlaneGeometry(onIce ? 0.1 : 0.2, 1), onIce ? scratch : mark, x + s * wide * 0.74, 0.026, 0); m.visible = false; return m; });
    return { car, wheels, lens, brakes, spill, skids, x, r: 0.3 * CAR };
  });

  const camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.3, SKY + 40);
  return { scene, camera, sun, sky, cars, K, night, ice };
}

const DIM = new THREE.Color(0x7a120b), HOT = new THREE.Color(0xff2012);

/** Where everything is at time t, and where the camera is looking from. Nothing here but t decides anything. */
function pose(W, f, t, o) {
  const [fast, slow] = f.bodies, T = f.tMax, movers = [fast, slow], on = !!o.fired && t >= 0;
  W.cars.forEach((c, i) => {
    const b = movers[i], z = b.pos(t).x, v = t < b.tEnd ? b.speed(t) : 0;
    // the lights: 0 the running lights of a car that is just driving, 1 the brakes while it slows, a little less once it has stopped
    const lit = on ? lerp(0.5, 1, smooth(v / 1.5)) : 0;
    c.car.position.z = z;
    const roll = (W.ice ? Math.min(z, 0) : z) / c.r;                     // (on the ice road the wheels are locked from the line on)
    for (const w of c.wheels) w.rotation.x = roll;
    for (const m of c.lens) m.material.color.copy(DIM).lerp(HOT, lit);
    for (const s of c.brakes) { s.material.opacity = lerp(W.night ? 0.4 : 0.18, 0.9, lit); s.scale.setScalar(lerp(0.6, W.night ? 1.55 : 1.4, lit)); }
    if (c.spill) c.spill.material.opacity = lerp(0.05, 0.5, lit);
    // the marks: from the line to where the car is, and never before the line
    for (const s of c.skids) { s.visible = on && z > 0.05; s.scale.y = Math.max(z, 0.01); s.position.z = z / 2; }
  });

  // the camera: behind the first car, at one offset, all the way down the street and through the stop;
  // then, late and slowly, up and back far enough to take in where each of them came to rest
  const cam = W.camera, zf = fast.pos(t).x, d2 = fast.pos(T).x, d1 = slow.pos(T).x, near = Math.min(d1, d2), span = Math.abs(d2 - d1);
  const out = on ? ease((t - 0.38 * T) / (0.62 * T)) : 0;
  const chase = [-LANE + 0.15, UP, zf - BEHIND], chaseAt = [-LANE * 0.4, 1.0, zf + AHEAD];
  const high = [-0.6, Math.min(7.5 + span * 0.04, 16), near - 21], highAt = [0, 0.4, near + span * 0.55 + 5];
  cam.position.set(lerp(chase[0], high[0], out), lerp(chase[1], high[1], out), lerp(chase[2], high[2], out));
  cam.lookAt(lerp(chaseAt[0], highAt[0], out), lerp(chaseAt[1], highAt[1], out), lerp(chaseAt[2], highAt[2], out));
  if (cam.aspect !== o.w / o.h) { cam.aspect = o.w / o.h; cam.updateProjectionMatrix(); }
  W.sky.position.set(cam.position.x, 0, cam.position.z);
  const focus = lerp(zf, near + span * 0.5, out);
  W.sun.position.set(W.K.sun[2][0], W.K.sun[2][1], focus + W.K.sun[2][2]); W.sun.target.position.set(0, 0, focus + 8);
}

/** Load the cars, then hand back something that draws a frame. Rejects where there is no WebGL. */
export async function make() {
  const probe = document.createElement('canvas');
  if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) throw new Error('no WebGL');
  const loader = new GLTFLoader(), names = ['hatchback-sports', 'sedan-sports', 'cone'];
  const got = await Promise.all(names.map((n) => loader.loadAsync(asset(`assets/cars/${n}.glb`))));
  const models = Object.fromEntries(names.map((n, i) => [n, got[i].scene]));
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const worlds = {}, v = new THREE.Vector3();
  let size = '';
  return {
    /** One frame: { canvas, marks: [{ name, second, x, y, seen }] } in the stage's own pixels.
        o: { f, t, fired, night, w, h } — t below 0 is that long before the brakes go on. */
    draw(o) {
      const ice = o.f.scene.backdrop === 'ice', W = (worlds[(o.night ? 'n' : 'd') + (ice ? 'i' : '')] ||= world(!!o.night, models, ice, renderer));
      const dpr = Math.min(globalThis.devicePixelRatio || 1, 1.5), key = `${o.w}x${o.h}@${dpr}`;
      if (key !== size) { size = key; renderer.setPixelRatio(dpr); renderer.setSize(o.w, o.h, false); }
      renderer.toneMappingExposure = W.K.exposure;
      pose(W, o.f, o.t, o);
      renderer.render(W.scene, W.camera);
      const marks = W.cars.map((c, i) => {
        v.set(c.x, 1.9, c.car.position.z).project(W.camera);
        return { name: o.f.bodies[i].name, second: !!o.f.bodies[i].second, x: (v.x * 0.5 + 0.5) * o.w, y: (-v.y * 0.5 + 0.5) * o.h, seen: v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 };
      });
      return { canvas: renderer.domElement, marks };
    },
  };
}
