// brake3d.js — "Twice the speed" from the road: a long straight street in
// three dimensions, the two cars on it, and a camera that follows the faster
// one and then rises to show where each of them stopped.
//
// It is a second way of LOOKING at the same motion (rule 4): where each car
// is at any time comes from the engine (f.bodies[i].pos(t)), and nothing here
// decides it. What is added is only what a camera sees: wheels that turn by
// the distance gone, brake lights while the speed is falling, the marks the
// tyres leave from the line to where the car is now, a little smoke.
//
// Every frame is a function of the time alone, so the scrub bar and the
// going-over can take it to any instant, forwards or back.
//
// three.js (vendor/three, MIT) and the cars (assets/cars: Kenney's Car Kit,
// CC0) are fetched only when this experiment is opened. js/render/lab.js
// draws this picture onto the stage's own canvas and puts the chips, the
// names and the readouts over it as it does for every other experiment; if
// WebGL is not there, it carries on with the side view.

import * as THREE from '../../vendor/three/three.module.min.js';
import { GLTFLoader } from '../../vendor/three/GLTFLoader.js';

const LANE = 1.9, ROAD_W = 8.4, CAR = 1.75, Z0 = -320, Z1 = 1100, LEN = Z1 - Z0, MID = (Z0 + Z1) / 2;
const asset = (p) => new URL(p, document.baseURI).href;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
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
  day: { top: '#3f86d8', low: '#cfe4f4', fog: '#c6dcec', grass: '#5d8a47', walk: '#a7a59d', road: '#ffffff', hemi: [0xdcecff, 0x55603f, 1.5], sun: [0xfff1d8, 3.1, [-38, 64, -46]], lampOn: 0, win: 0.0, exposure: 1.0 },
  night: { top: '#0a1030', low: '#4a4f8c', fog: '#2c3360', grass: '#1d3324', walk: '#5a5f70', road: '#c4c9da', hemi: [0x8f9fe0, 0x23283a, 1.5], sun: [0xa9b8ff, 1.5, [30, 60, -40]], lampOn: 1, win: 1.0, exposure: 1.45 },
};

function world(night, models, ice) {
  // (in winter the same street: snow where the grass was, and the first car's lane sheet ice)
  const K = { ...(night ? LOOK.night : LOOK.day), ...(ice ? { grass: night ? '#5d6c8c' : '#e8eef4', walk: night ? '#7f8aa6' : '#dde4ea' } : {}) }, r = rng(night ? 77 : 41);
  const scene = new THREE.Scene();
  scene.background = tex(4, 256, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, K.top); s.addColorStop(0.62, K.low); s.addColorStop(1, K.low); g.fillStyle = s; g.fillRect(0, 0, w, h); });
  scene.fog = new THREE.Fog(K.fog, 70, 460);
  scene.add(new THREE.HemisphereLight(K.hemi[0], K.hemi[1], K.hemi[2]));
  const sun = new THREE.DirectionalLight(K.sun[0], K.sun[1]);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 1, far: 220 });
  scene.add(sun, sun.target);

  const flat = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m; };
  // the ground, the road, its paint
  flat(new THREE.PlaneGeometry(900, LEN), new THREE.MeshStandardMaterial({ color: K.grass, roughness: 1 }), 0, -0.03, MID);
  const asphalt = tex(256, 256, (g, w, h) => { g.fillStyle = '#34373d'; g.fillRect(0, 0, w, h); const q = rng(5); for (let i = 0; i < 5200; i++) { const v = 40 + q() * 60; g.fillStyle = `rgba(${v},${v},${v + 4},${0.25 + q() * 0.4})`; g.fillRect(q() * w, q() * h, 1 + q() * 1.6, 1 + q() * 1.6); } for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(20,20,22,${0.15 + q() * 0.2})`; g.lineWidth = 0.6 + q(); g.beginPath(); const x = q() * w, y = q() * h; g.moveTo(x, y); g.lineTo(x + (q() - 0.5) * 60, y + (q() - 0.5) * 60); g.stroke(); } }, [3, LEN / 3]);
  flat(new THREE.PlaneGeometry(ROAD_W, LEN), new THREE.MeshStandardMaterial({ map: asphalt, color: K.road, roughness: 0.86, metalness: 0.02 }), 0, 0, MID);
  const paint = new THREE.MeshStandardMaterial({ color: night ? 0xc9cbd2 : 0xf3f1e6, roughness: 0.7 });
  for (const s of [-1, 1]) flat(new THREE.PlaneGeometry(0.16, LEN), paint, s * (ROAD_W / 2 - 0.32), 0.012, MID);
  const dashes = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 3), paint, Math.floor(LEN / 9)); const M = new THREE.Matrix4(), Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < dashes.count; i++) dashes.setMatrixAt(i, M.compose(V.set(0, 0.012, Z0 + 4 + i * 9), Q, S));
  dashes.receiveShadow = true; scene.add(dashes);
  flat(new THREE.PlaneGeometry(ROAD_W - 0.5, 0.55), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, emissive: 0xffffff, emissiveIntensity: night ? 0.25 : 0 }), 0, 0.014, -0.3);

  if (ice) {
    const sheet = tex(256, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); const q = rng(19); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${q() < 0.5 ? '120,160,200' : '255,255,255'},${0.25 + q() * 0.4})`; g.lineWidth = 0.6 + q() * 1.4; g.beginPath(); let x = q() * w, y = q() * h; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (q() - 0.5) * 70; y += (q() - 0.5) * 70; g.lineTo(x, y); } g.stroke(); } }, [1, LEN / 6]);
    flat(new THREE.PlaneGeometry(ROAD_W / 2 - 0.5, LEN), new THREE.MeshPhysicalMaterial({ map: sheet, color: night ? 0x9fc2e6 : 0xd2eafa, roughness: 0.07, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.86 }), -ROAD_W / 4 - 0.08, 0.0135, MID);
  }

  // the pavements, and a board every ten metres saying how far from the line it is
  const walk = new THREE.MeshStandardMaterial({ color: K.walk, roughness: 0.95 });
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, LEN), walk); m.position.set(s * (ROAD_W / 2 + 1.6), 0.07, MID); m.receiveShadow = true; scene.add(m); }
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

  // the street lamps, on alternate sides
  const lampN = Math.floor(LEN / 34), poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.11, 7.4, 8), post, lampN), arms = new THREE.InstancedMesh(new THREE.BoxGeometry(2.3, 0.1, 0.12), post, lampN);
  const heads = new THREE.InstancedMesh(new THREE.BoxGeometry(0.75, 0.12, 0.3), new THREE.MeshStandardMaterial({ color: 0xfff4d0, emissive: 0xffe2a0, emissiveIntensity: K.lampOn ? 3 : 0.05 }), lampN);
  const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(15, 15), new THREE.MeshBasicMaterial({ map: glow('255,214,150'), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }), lampN);
  const I = new THREE.Quaternion();
  for (let i = 0; i < lampN; i++) {
    const s = i % 2 ? 1 : -1, z = Z0 + 10 + i * 34, x = s * (ROAD_W / 2 + 2.6);
    poles.setMatrixAt(i, M.compose(V.set(x, 3.7, z), I, S)); arms.setMatrixAt(i, M.compose(V.set(x - s * 1.1, 7.35, z), I, S));
    heads.setMatrixAt(i, M.compose(V.set(x - s * 2.1, 7.28, z), I, S)); pools.setMatrixAt(i, M.compose(V.set(x - s * 2.6, 0.02, z), Q, S));
  }
  poles.castShadow = true; scene.add(poles, arms, heads); if (K.lampOn) scene.add(pools);

  // trees along the pavement, and the buildings behind them
  const treeN = Math.floor(LEN / 13) * 2, trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.22, 2.6, 6), new THREE.MeshStandardMaterial({ color: night ? 0x2a2018 : 0x6a4a30, roughness: 1 }), treeN);
  const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: ice ? 0xffffff : night ? 0x1c3524 : 0x4f8f45, roughness: 1, flatShading: true }), treeN), tint = new THREE.Color();
  for (let i = 0; i < treeN; i++) {
    const s = i % 2 ? 1 : -1, z = Z0 + Math.floor(i / 2) * 13 + r() * 6, x = s * (ROAD_W / 2 + 6 + r() * 1.6), k = 1.15 + r() * 0.95;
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
    b.position.set(s * (ROAD_W / 2 + 9.5 + bd / 2 + r() * 5), bh / 2, z + bw / 2); b.castShadow = !night; b.receiveShadow = true; scene.add(b);
    z += bw + 1.5 + r() * 7;
  }
  // cones at the line where the brakes go on
  for (const s of [-1, 1]) for (const dz of [-0.9, 0.3]) { const c = models.cone.clone(); c.scale.setScalar(1.6); c.position.set(s * (ROAD_W / 2 - 0.05), 0, dz); scene.add(c); }

  // the two cars, and what each of them leaves on the road
  const red = glow('255,40,30'), white = glow('255,244,214'), puff = glow(night ? '150,156,172' : '236,236,236');
  const mark = new THREE.MeshBasicMaterial({ color: 0x08080a, transparent: true, opacity: 0.6, depthWrite: false }), scratch = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false });
  const cars = [['sedan-sports', -LANE], ['hatchback-sports', LANE]].map(([name, x], nth) => {
    const onIce = ice && nth === 0;
    const car = new THREE.Group(), body = models[name].clone(true), tilt = new THREE.Group(); body.scale.setScalar(CAR);
    body.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const box = new THREE.Box3().setFromObject(body), back = box.min.z, front = box.max.z, wide = (box.max.x - box.min.x) / 2;
    const wheels = []; body.traverse((o) => { if (/^wheel-/.test(o.name)) wheels.push(o); });
    tilt.add(body); car.add(tilt); car.position.x = x; scene.add(car);
    const lamp = (map, px, py, pz, size) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.set(px, py, pz); s.scale.setScalar(size); tilt.add(s); return s; };
    const brakes = [lamp(red, -wide * 0.72, 0.78, back - 0.02, 1.5), lamp(red, wide * 0.72, 0.78, back - 0.02, 1.5)];
    const heads2 = night ? [lamp(white, -wide * 0.7, 0.7, front + 0.02, 1.7), lamp(white, wide * 0.7, 0.7, front + 0.02, 1.7)] : [];
    if (night) { const beam = new THREE.SpotLight(0xfff0d0, 260, 46, 0.5, 0.7, 1.6); beam.position.set(0, 0.9, front); beam.target.position.set(0, 0, front + 22); car.add(beam, beam.target); }
    const skids = [-1, 1].map((s) => { const m = flat(new THREE.PlaneGeometry(onIce ? 0.1 : 0.24, 1), onIce ? scratch : mark, x + s * wide * 0.74, 0.016, 0); m.visible = false; return m; });
    const smoke = Array.from({ length: 12 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0 })); scene.add(s); return s; });
    return { car, tilt, wheels, brakes, heads: heads2, skids, smoke, back, x, r: 0.3 * CAR, onIce };
  });

  const camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.3, 900);
  return { scene, camera, sun, cars, K };
}

/** Where everything is at time t, and where the camera is looking from. */
function pose(W, f, t, o) {
  const [fast, slow] = f.bodies, T = f.tMax, movers = [fast, slow], run = o.fired && t > 0;
  const zf = fast.pos(t).x, vf = fast.speed(Math.min(t, fast.tEnd - 1e-6)), v0 = fast.speed(0) || 1, d2 = fast.pos(T).x;
  W.cars.forEach((c, i) => {
    const b = movers[i], z = b.pos(t).x, v = t < b.tEnd ? b.speed(t) : 0, braking = run && v > 0.05, since = t - b.tEnd;
    c.car.position.z = z;
    for (const w of c.wheels) w.rotation.x = o.f.scene.backdrop === 'ice' ? 0 : z / (c.r / CAR) / CAR;   // (on the ice road both have their wheels locked)
    // the nose goes down while it slows, and rocks back once as it stops (a look only: the engine has no suspension in it)
    c.tilt.rotation.x = braking ? 0.03 * smooth(t / 0.25) : since > 0 && since < 0.9 && run ? -0.022 * Math.exp(-since * 4) * Math.cos(since * 11) + 0.03 * Math.exp(-since * 9) : 0;
    for (const s of c.brakes) s.material.opacity = braking ? 1 : o.fired && t > 0 ? 0.55 : 0.18;
    for (const s of c.skids) { s.visible = run && z > 0.05; s.scale.y = Math.max(z, 0.01); s.position.z = z / 2 - 0.2; }
    c.smoke.forEach((s, k) => {
      const born = t - (k + 1) * 0.085, alive = run && born > 0 && born < b.tEnd;
      if (!alive || c.onIce) { s.material.opacity = 0; return; }
      const age = t - born, u = age / 1.02, side = k % 2 ? 1 : -1, strength = clamp(b.speed(born) / v0, 0, 1);
      s.position.set(c.x + side * 0.62, 0.3 + u * 0.9, b.pos(born).x + c.back * 0.6); s.scale.setScalar(0.7 + u * 2.4);
      s.material.opacity = 0.34 * strength * (1 - u) * (W.K.lampOn ? 0.6 : 1);
    });
  });

  // the camera: behind the faster car while it is moving, then up and back to take in both
  const cam = W.camera, out = o.fired ? smooth((t - 0.62 * T) / (0.38 * T)) : 0, sway = o.fired ? 0 : Math.sin(o.now / 2600) * 0.5;
  const shake = run && vf > 0.5 ? (vf / v0) * 0.035 : 0, sx = Math.sin(t * 61) * shake, sy = Math.sin(t * 47 + 1.3) * shake;
  const chase = [-LANE - 0.5 + sway + sx, 2.9 + sy, zf - 8.2], chaseAt = [-LANE * 0.55, 1.0, zf + 16];
  const high = [-10.5 - d2 * 0.03, 6.5 + d2 * 0.16, -11 - d2 * 0.16], highAt = [0.6, 0, d2 * 0.52];
  cam.position.set(lerp(chase[0], high[0], out), lerp(chase[1], high[1], out), lerp(chase[2], high[2], out));
  cam.lookAt(lerp(chaseAt[0], highAt[0], out), lerp(chaseAt[1], highAt[1], out), lerp(chaseAt[2], highAt[2], out));
  cam.fov = lerp(56 + 16 * clamp(vf / 40, 0, 1) * (run ? 1 : 0), 46, out); cam.aspect = o.w / o.h; cam.updateProjectionMatrix();
  const focus = lerp(zf, d2 * 0.5, out);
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
    /** One frame: { canvas, marks: [{ name, second, x, y, seen }] } in the stage's own pixels. */
    draw(o) {
      const ice = o.f.scene.backdrop === 'ice', W = (worlds[(o.night ? 'n' : 'd') + (ice ? 'i' : '')] ||= world(!!o.night, models, ice));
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
