// keeper.js — someone standing at a lever, who sets an experiment off: the person and the lever of the experiments beyond
// SUVAT (js/render/wonder3d), for the stages of js/render/world3d.js. The lever is pulled as the motion begins.
import { readPack, unzip } from '../wonder3d/pack.js';
import { makePerson } from '../wonder3d/person.js';

const BASE = 'assets/3d/wonders/', FILES = { person: 'person.pack', lever: 'props/lever.pack', arm: 'props/lever_arm.pack' };
let packs = null;
/** Fetch what it is made of, once. get(path) → ArrayBuffer (a test hands its own in). */
export async function load(THREE, get = (p) => fetch(p).then((r) => { if (!r.ok) throw new Error(`${p}: ${r.status}`); return r.arrayBuffer(); })) {
  if (packs) return;
  const got = {}; await Promise.all(Object.entries(FILES).map(async ([k, f]) => { got[k] = readPack(THREE, await unzip(await get(BASE + f))); })); packs = got;
}
export const ready = () => !!packs;

const smooth = (x, a, b) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); }, mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
/** { group, animate(t, now, watch) }: the lever's foot is at the group's middle, and they face −x, or +x where `face` is 1. watch: a place to look, in the group's own frame. */
export function keeper(THREE, { look = 'a', face = 1 } = {}) {
  if (!packs) return null;
  const m = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), MAT = { steel: m({ color: 0xc6ccd2, roughness: 0.28, metalness: 0.9 }), iron: m({ color: 0x2a3036, roughness: 0.5, metalness: 0.6 }), red: m({ color: 0xb92e22, roughness: 0.4 }), brass: m({ color: 0xd7a44c, roughness: 0.25, metalness: 0.9 }) };
  const group = new THREE.Group(), prop = (k) => { const g = new THREE.Group(); for (const p of packs[k].parts) { const q = new THREE.Mesh(p.geometry, MAT[p.material] || MAT.iron); q.castShadow = q.receiveShadow = true; g.add(q); } group.add(g); return g; };
  prop('lever'); const arm = prop('arm'); arm.position.y = 0.32; group.rotation.y = face > 0 ? Math.PI : 0;
  const who = makePerson(THREE, packs.person, { look }); who.group.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } }); group.add(who.group);
  const X = 0.42, Z = -0.50;
  return { group, animate(t, now = 0, watch = [-3, 1.6, 0]) {
    const pull = smooth(t, 0, 0.2), rest = smooth(t, 0.8, 1.6), th = 0.42 - 0.60 * pull, tip = [Math.sin(th) * 0.70, 0.32 + Math.cos(th) * 0.70, 0]; arm.rotation.z = -th;
    who.pose({ at: [X, 0, Z], yaw: -Math.PI / 2, now, lean: 0.10 + 0.10 * pull * (1 - rest), twist: -0.22 * (1 - rest), hips: { y: -0.015, z: 0 }, look: watch,
      hand: { L: { at: mix(tip, [X - 0.02, 1.02, Z + 0.25], rest), pole: [0.7, -0.7, -0.4] }, R: { at: [X - 0.04, 0.98, Z - 0.27], pole: [0.8, -0.6, -0.3] } }, feet: { L: [0.13, 0, 0.12, 0.25], R: [-0.13, 0, -0.10, -0.15] } });
  } };
}
