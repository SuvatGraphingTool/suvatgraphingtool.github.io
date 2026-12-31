// animals.test.mjs — every animal in js/render/models3d/animals.js builds, stands on the ground, is its true size and has its joints.
import * as THREE from '../vendor/three/three.module.min.js';
import { ANIMALS, animal, animalFor } from '../js/render/models3d/animals.js';

let n = 0, bad = 0;
const ok = (c, what) => { n++; if (!c) { bad++; console.log('FAIL', what); } };
const within = (a, b, k) => Math.abs(a - b) <= k * b, V = new THREE.Vector3();
const TWO = new Set(['kangaroo', 'ostrich', 'chicken', 'duck', 'squirrel']);   // (a squirrel sits up, its forepaws on a nut)

const print = (o) => { let h = 0; o.traverse((m) => { if (m.isMesh) for (const k of ['position', 'color']) { const a = m.geometry.attributes[k].array; for (let i = 0; i < a.length; i += 3) h = (h * 31 + Math.round(a[i] * 1e5)) | 0; } }); return h; };
let slow = 0;
for (const k of Object.keys(ANIMALS)) animal(THREE, k);   // (warm, before anything is timed)
for (const [k, T] of Object.entries(ANIMALS)) {
  // (the best of three: the tests run side by side, and one that waits its turn is not a slow model)
  const timed = () => { const t0 = performance.now(), o = animal(THREE, k); return [o, performance.now() - t0]; }, runs = [timed(), timed(), timed()], q = runs[0][0], best = () => Math.min(...runs.map((r) => r[1]));
  // (over the limit on a busy machine: timed again, a moment apart, before it is called slow)
  for (let i = 0; i < 6 && best() >= 60; i++) { await new Promise((r) => setTimeout(r, 120)); runs.push(timed()); }
  slow = Math.max(slow, best());
  const { outer, pivot, head, tail, legs } = q; outer.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(outer, true); let tris = 0, finite = true, dark = 0, painted = true; const trunk = [];
  outer.traverse((m) => { if (!m.isMesh) return; tris += m.geometry.index.count / 3; if (!m.castShadow || !m.receiveShadow) dark++; if (!m.material.vertexColors || !m.geometry.attributes.color) painted = false; for (const a of Object.values(m.geometry.attributes)) for (const v of a.array) if (!Number.isFinite(v)) finite = false;
    if (m.name === 'trunk-coat') { const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) trunk.push(V.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld).toArray()); } });
  ok(finite, `${k}: every number a number`); ok(!dark, `${k}: every mesh casts and takes shadow`); ok(painted, `${k}: coloured by vertex`);
  ok(tris < 12500 && tris > 3000, `${k}: ${tris} triangles`);
  ok(Math.abs(b.min.y) < 0.01 && Math.abs(b.min.y) < 0.02 * T.H, `${k}: stands on y = 0 (${b.min.y.toFixed(4)})`);
  // the trunk: its length below the neck, its height over the shoulder (or the hip, on two legs), its middle at x = 0
  const low = trunk.filter((p) => p[1] < 0.8 * T.H), x0 = Math.min(...low.map((p) => p[0])), x1 = Math.max(...low.map((p) => p[0]));
  const hx = (legs.find((l) => l.front) || legs[0]).hip.getWorldPosition(new THREE.Vector3()).x, h = Math.max(...trunk.filter((p) => Math.abs(p[0] - hx) < 0.06 * T.L).map((p) => p[1]));
  ok(within(x1 - x0, T.L, 0.15), `${k}: L ${T.L}, is ${(x1 - x0).toFixed(3)}`); ok(within(h, T.H, 0.15), `${k}: H ${T.H}, is ${h.toFixed(3)}`); ok(Math.abs(x0 + x1) / 2 < 0.06 * T.L, `${k}: centred (${((x0 + x1) / 2).toFixed(3)})`);
  ok(within(b.max.y, T.top, 0.02) && within(b.max.x - b.min.x, T.long, 0.02), `${k}: as tall and as long as the table says (${b.max.y.toFixed(3)}, ${(b.max.x - b.min.x).toFixed(3)})`);
  const hb = new THREE.Box3().setFromObject(head, true), tb = new THREE.Box3().setFromObject(tail, true); ok(hb.max.x > x1 - 0.05 * T.L && hb.getCenter(V).x > 0.2 * T.L && tb.min.x < x0 + 0.05 * T.L, `${k}: faces +x, its tail behind it`);
  ok(outer.isGroup && pivot.parent === outer && head.isGroup && tail.isGroup && pivot.position.y > 0.2 * T.H && pivot.position.y < T.H, `${k}: its joints`);
  ok(legs.length === (TWO.has(k) ? 2 : 4) && legs.filter((l) => l.front).length === (TWO.has(k) ? 0 : 2), `${k}: ${legs.length} legs`);
  ok(legs.every((l) => l.hip.isGroup && l.knee.isGroup && l.knee.parent === l.hip && l.knee.getWorldPosition(new THREE.Vector3()).y < l.hip.getWorldPosition(new THREE.Vector3()).y), `${k}: a knee under each hip`);
  ok(Math.abs(b.max.z + b.min.z) < 0.03 * T.H, `${k}: the same on both sides`);
  // a stride forward carries the foot forward; a leap folds the foreleg up
  const l = legs[0], foot = () => { outer.updateMatrixWorld(true); return new THREE.Box3().setFromObject(l.knee, true).getCenter(new THREE.Vector3()); }, a = foot(); l.hip.rotation.z = 0.4; ok(foot().x > a.x, `${k}: its leg swings forward`);
}
ok(slow < 60, `quick to build (the slowest ${slow.toFixed(1)} ms)`);
ok(print(animal(THREE, 'cow').outer) === print(animal(THREE, 'cow').outer) && print(animal(THREE, 'lion').outer) === print(animal(THREE, 'lion').outer), 'the same animal every time');

for (const k of Object.keys(ANIMALS)) ok(animalFor(k) === k && animalFor(`The ${k}`) === k, `${k}: found by its own name`);
for (const [said, k] of Object.entries({ 'a baby elephant': 'baby elephant', cows: 'cow', racehorse: 'horse', bull: 'bull', bulls: 'bull', oxen: 'bull', pony: 'pony', ponies: 'pony', foal: 'pony', donkey: 'donkey', mule: 'donkey', hare: 'rabbit', bunny: 'rabbit', gazelle: 'antelope', reindeer: 'deer', stag: 'deer', puppy: 'puppy', puppies: 'puppy', pup: 'puppy', kitten: 'kitten', lamb: 'lamb', lambs: 'lamb', piglet: 'piglet', 'a young sheep': 'lamb', wolves: 'wolf', foxes: 'fox', mice: 'mouse', 'polar bears': 'polar bear', 'a brown bear': 'bear', 'lion cub': 'lion', rhinoceros: 'rhino', hippopotamus: 'hippo', hen: 'chicken', turtle: 'tortoise', alligator: 'crocodile', 'a dog on a lead': 'dog', 'herd of zebras': 'zebra', 'Red Deer': 'deer', ostriches: 'ostrich', 'a small dog': 'dog' })) ok(animalFor(said) === k, `"${said}" is a ${k} (${animalFor(said)})`);
for (const s of ['', null, undefined, 'teddy bear', 'computer mouse', 'hot dog', 'rocking horse', 'horse box', 'a rubber duck', 'monkey', 'car', 'constructor', 'toString', 'block of mass']) ok(animalFor(s) === null, `"${s}" is no animal (${animalFor(s)})`);

console.log(bad ? `${bad} of ${n} failed` : `animals: all ${n} checks passed`);
process.exit(bad ? 1 : 0);
