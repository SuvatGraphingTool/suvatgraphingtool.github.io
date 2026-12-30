// looks.js — before a described scene is staged: anything in it with no model and no entry in js/scene/objects.js is
// looked up on the reader's Worker (worker/src/build3d.js), which knows what every student before has asked for and has
// a new thing described the first time. What comes back is a spec of parts (js/render/objects3d.js), put on the thing
// as its `look`. If nothing comes in time the thing is drawn as before: the scene never waits longer than it says here.

import { familyOf } from './like3d.js';
import { cleanSpec } from '../render/objects3d.js';
import { READER } from '../ai/capture.js';

export const BUILD_URL = READER.replace(/\/extract$/, '/build');
const known = new Map();   // name → spec | null, for this visit
/** words that mean a plain box or no thing in particular: drawn as they are */
const PLAIN = /\b(box|parcel|package|crate|carton|block|brick|cube|particle|body|object|mass|item|load|cargo|supplies|aid|point|thing|p|q|a|b)s?$/i;

/** the names in a scene that nothing here can draw */
export function unknownIn(scene) {
  const names = new Set();
  for (const t of scene?.things || []) {
    const n = String(t?.is || t?.id || '').trim().toLowerCase();
    if (!n || t.look || PLAIN.test(n) || /[^a-z' -]/.test(n) || n.length < 3 || n.length > 30) continue;
    if (familyOf(n).family === 'parcel') names.add(n);
  }
  return [...names].slice(0, 3);
}

async function lookUp(name, signal, fetcher) {
  if (known.has(name)) return known.get(name);
  const res = await fetcher(BUILD_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }), signal });
  if (!res.ok) return null;
  const got = await res.json(), spec = got.status === 'ok' ? cleanSpec(got.look) : null;
  if (['ok', 'refused', 'failed'].includes(got.status)) known.set(name, spec);
  return spec;
}

/** Give each unknown thing in the scene its look, or null if there is nothing to ask. Never throws. */
export function learnLooks(scene, { wait = 12_000, fetcher = globalThis.fetch } = {}) {
  const names = unknownIn(scene);
  if (!names.length || typeof fetcher !== 'function') return null;
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), wait);
  return Promise.all(names.map((n) => lookUp(n, stop.signal, fetcher).catch(() => null).then((look) => {
    if (look) for (const t of scene.things) if (String(t?.is || t?.id || '').trim().toLowerCase() === n) t.look = look;
  }))).finally(() => clearTimeout(timer)).then(() => scene);
}
