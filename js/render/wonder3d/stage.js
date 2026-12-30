// stage.js — the 3D picture of an experiment beyond SUVAT: a place, a person, the apparatus, a camera.
//
// The place is a room lit in Blender (hall.js); the person is one model posed by reach (person.js); what an experiment
// adds is in scenes/<name>.js: build(K) → { group, update(f, t, o), camera(f, t, o) }. Every frame is a function of
// the moment. Where things are comes from the engine (rule 4): a scene only puts them there.
import * as THREE from '../../../vendor/three/three.module.min.js';
import { unzip, readPack } from './pack.js';
import { makeHall, PICTURES } from './hall.js';
import { makePerson } from './person.js';
import { SCENES, PROPS } from './scenes/index.js';

const DIR = 'assets/3d/wonders/', RAD = Math.PI / 180;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const smooth = (x, a = 0, b = 1) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
export const mix = (a, b, u) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * u) : a + (b - a) * u);

/** How the files come in the page. (tools/wonder-shot.mjs gives its own, to look at a stage with no browser.) */
const pageIO = {
  bytes: async (p) => { const r = await fetch(new URL(p, document.baseURI)); if (!r.ok) throw new Error(`${p}: ${r.status}`); return r.arrayBuffer(); },
  // (texture places come from Blender's glTF, which counts them from the top)
  picture: async (p) => { const t = await new THREE.TextureLoader().loadAsync(new URL(p, document.baseURI).href); t.flipY = false; t.needsUpdate = true; return t; },
};

export async function make({ renderer: given = null, io = pageIO, half = true, pixelRatio = null } = {}) {
  if (!given) { const c = document.createElement('canvas'); if (!c.getContext('webgl2')) throw new Error('no WebGL'); }
  const R = given || new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.06; R.info.autoReset = true;
  const open = async (p) => readPack(THREE, await unzip(await io.bytes(DIR + p)));
  const [hallPack, personPack, meta, envZ, lm, ...pics] = await Promise.all([open('hall/hall.pack'), open('person.pack'), io.bytes(`${DIR}hall/light.json`), io.bytes(`${DIR}hall/env.pack`), io.picture(`${DIR}hall/lm.webp`), ...PICTURES.map((n) => io.picture(`${DIR}hall/${n}.jpg`))]);
  const light = JSON.parse(new TextDecoder().decode(new Uint8Array(meta))), P = Object.fromEntries(PICTURES.map((n, i) => [n, pics[i]]));
  const aniso = Math.min(8, R.capabilities.getMaxAnisotropy?.() || 1);
  for (const [n, t] of Object.entries(P)) { t.colorSpace = n.endsWith('_n') ? THREE.NoColorSpace : THREE.SRGBColorSpace; if (!/board$|outside/.test(n)) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } t.anisotropy = aniso; }
  lm.colorSpace = THREE.NoColorSpace;

  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x2a1a10);
  // what shines: the room itself, seen from the middle of it
  const eb = await unzip(envZ), ew = light.env[0], eh = light.env[1], ed = new Float32Array(ew * eh * 4);
  for (let i = 0; i < ew * eh; i++) { const e = 2 ** (eb[i * 4 + 3] - 136); ed[i * 4] = eb[i * 4] * e; ed[i * 4 + 1] = eb[i * 4 + 1] * e; ed[i * 4 + 2] = eb[i * 4 + 2] * e; ed[i * 4 + 3] = 1; }
  const eq = new THREE.DataTexture(ed, ew, eh, THREE.RGBAFormat, THREE.FloatType); eq.mapping = THREE.EquirectangularReflectionMapping; eq.minFilter = eq.magFilter = THREE.LinearFilter; eq.needsUpdate = true;
  const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromEquirectangular(eq).texture; pm.dispose(); eq.dispose();
  // the light on what moves: the skylight overhead (it throws the shadow), the windows behind, a little back from the floor
  const key = new THREE.DirectionalLight(0xfff4e6, 1.9); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.012; key.shadow.radius = 5; scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xffd9a8, 1.7); rim.position.set(3.4, 5.2, -9); scene.add(rim, rim.target); const fill = new THREE.HemisphereLight(0xdfe9ff, 0x9a6a44, 0.35); scene.add(fill);

  const rt = new THREE.WebGLRenderTarget(64, 64, { type: half ? THREE.HalfFloatType : THREE.UnsignedByteType, samples: 0 }), mirror = { tex: { value: rt.texture }, px: { value: new THREE.Vector2(1, 1) } };
  const hall = makeHall(THREE, hallPack, P, lm, light.range, mirror); scene.add(hall.group);
  const cam = new THREE.PerspectiveCamera(38, 1.6, 0.05, 80), low = new THREE.PerspectiveCamera();
  const std = (o) => new THREE.MeshStandardMaterial(o), mesh = (g, m, cast = true) => { const q = new THREE.Mesh(g, m); q.castShadow = cast; q.receiveShadow = true; return q; };
  const M = {
    steel: std({ color: 0xc6ccd2, roughness: 0.24, metalness: 1 }), dark: std({ color: 0x23272c, roughness: 0.42, metalness: 0.7 }), brass: std({ color: 0xd7a44c, roughness: 0.22, metalness: 1 }), rubber: std({ color: 0x1b1c1f, roughness: 0.85 }),
    oak: std({ color: 0xffffff, map: P.oak, roughness: 0.45 }), leather: std({ color: 0x7a2f26, roughness: 0.55 }), white: std({ color: 0xf2efe8, roughness: 0.55 }), red: std({ color: 0xc23a2c, roughness: 0.4 }),
  };
  const K = { THREE, M, std, mesh, scene, person: (o) => makePerson(THREE, personPack, o), pics: P,
    /** A rod between two points (its mesh one unit long, up y). */
    span(m, a, b, r = null) { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length(); m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.scale.set(r ?? 1, l, r ?? 1); },
    rod: (r, m, n = 14) => mesh(new THREE.CylinderGeometry(r, r, 1, n), m), at: (m, x, y, z) => { m.position.set(x, y, z); return m; } };
  // the modelled things: one material for each name, the shading they were given in Blender in their corners
  const vc = (o) => new (o.clearcoat ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ vertexColors: true, ...o });
  const PM = { black: vc({ color: 0x0a0a0c, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.03 }), ivory: vc({ color: 0xf4efe2, roughness: 0.28 }), ebony: vc({ color: 0x0c0b0b, roughness: 0.3 }), brass: vc({ color: 0xd7a44c, roughness: 0.22, metalness: 1 }), steel: vc({ color: 0xc6ccd2, roughness: 0.26, metalness: 1 }),
    red: vc({ color: 0xb92e22, roughness: 0.45 }), web: vc({ color: 0xe8a92c, roughness: 0.85 }), oak: vc({ color: 0xa8713e, roughness: 0.48 }), iron: vc({ color: 0x2a3036, roughness: 0.5, metalness: 0.5 }), rubber: vc({ color: 0x1b1c1f, roughness: 0.85 }), white: vc({ color: 0xf2efe8, roughness: 0.5 }), blue: vc({ color: 0x24508c, roughness: 0.6 }), green: vc({ color: 0x2f6b4a, roughness: 0.6 }), cream: vc({ color: 0xe9ddc2, roughness: 0.7 }), slate: vc({ color: 0x3c444c, roughness: 0.6 }) };
  const packs = {}, opening = {};
  K.prop = (name) => { const o = new THREE.Group(); for (const p of packs[name].parts) o.add(mesh(p.geometry, PM[p.material] || PM.white)); return o; }; K.PM = PM;
  const has = (id) => (PROPS[id] || []).every((n) => packs[n]);
  const ready = (id) => (opening[id] ||= Promise.all((PROPS[id] || []).filter((n) => !packs[n]).map(async (n) => { packs[n] = await open(`props/${n}.pack`); })));
  const made = {}; let size = '', last = null;
  const get = (id) => { if (!made[id]) { const s = SCENES[id](K); scene.add(s.group); made[id] = s; } for (const [k, s] of Object.entries(made)) s.group.visible = k === id; return made[id]; };

  return {
    R, scene, has, ready,
    /** One frame. o: { f, t, now, w, h, armed, held, done, since, cam: { yaw, pitch, zoom }, wide }. */
    draw(o) {
      const s = get(o.f.wonder), { w, h } = o, dpr = pixelRatio || Math.min(globalThis.devicePixelRatio || 1, 1.6), k = `${w}x${h}@${dpr}`;
      if (k !== size) { size = k; R.setPixelRatio(dpr); R.setSize(w, h, false); rt.setSize(Math.max(8, Math.round(w * dpr * 0.5)), Math.max(8, Math.round(h * dpr * 0.5))); mirror.px.value.set(Math.floor(w * dpr), Math.floor(h * dpr)); }
      s.update(o.f, o.t, o);
      const C = s.camera(o.f, o.t, { ...o, aspect: w / h }), at = new THREE.Vector3(...C.at), off = new THREE.Vector3(...C.pos).sub(at), sp = new THREE.Spherical().setFromVector3(off), u = o.cam || {};
      sp.theta -= clamp(u.yaw || 0, -75, 75) * RAD; sp.phi = clamp(sp.phi - (u.pitch || 0) * RAD, 0.35, 1.62); sp.radius /= clamp(u.zoom || 1, 0.5, 2.5);
      cam.position.setFromSpherical(sp).add(at); const lim = { x: 8, z: 7.6 }; cam.position.x = clamp(cam.position.x, -lim.x, lim.x); cam.position.z = clamp(cam.position.z, -4.6, lim.z); cam.position.y = Math.max(cam.position.y, 0.35);
      // a narrow window sees the same width as a wide one, not a slice of it
      const a = w / h, fv = C.fov || 38; cam.fov = a < 1.5 ? 2 * Math.atan(Math.tan(fv * RAD / 2) * Math.min(1.5 / a, 2.1)) / RAD : fv; cam.aspect = a; cam.lookAt(at); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      const f0 = C.focus || C.at; key.target.position.set(f0[0], 0, f0[2]); key.position.set(f0[0] - 1.6, 8.5, f0[2] + 2.6); rim.target.position.set(f0[0], 1, f0[2]); const q = C.reach || 4, sc = key.shadow.camera; if (sc.right !== q) { Object.assign(sc, { left: -q, right: q, top: q, bottom: -q, near: 1, far: 14 }); sc.updateProjectionMatrix(); }
      // the floor's polish: the room from under it, once more, small
      low.fov = cam.fov; low.aspect = cam.aspect; low.near = cam.near; low.far = cam.far; low.position.set(cam.position.x, -cam.position.y, cam.position.z); low.up.set(0, -1, 0); low.lookAt(at.x, -at.y, at.z); low.updateProjectionMatrix(); low.updateMatrixWorld(true);
      hall.floor.visible = false; R.setRenderTarget(rt); R.clear(); R.render(scene, low); R.setRenderTarget(null); hall.floor.visible = true;
      R.render(scene, cam); last = { cam, w, h };
      return { canvas: R.domElement, project, toPlane, grip: s.grip, plane: s.plane?.(o.f, o.t, o) };
    },
  };
  function project(x, y, z = 0) {
    const { cam: c, w, h } = last, v = new THREE.Vector3(x, y, z), d = -v.clone().applyMatrix4(c.matrixWorldInverse).z; v.project(c);
    return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, s: d > 0 ? h / (2 * Math.tan(c.fov * RAD / 2) * d) : 0, seen: d > 0.05 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 };
  }
  /** The point under a place in the picture, on the plane through `p` with normal `n` (the motion's own plane by default). */
  function toPlane(sx, sy, p = [0, 0, 0], n = [0, 0, 1]) {
    const { cam: c, w, h } = last, d = new THREE.Vector3((sx / w) * 2 - 1, -(sy / h) * 2 + 1, 0.5).unproject(c).sub(c.position), N = new THREE.Vector3(...n), den = d.dot(N); if (Math.abs(den) < 1e-9) return null;
    const k = new THREE.Vector3(...p).sub(c.position).dot(N) / den; return k > 0 ? c.position.clone().addScaledVector(d, k) : null;
  }
}
