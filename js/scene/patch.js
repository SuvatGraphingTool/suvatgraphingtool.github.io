// scene/patch.js — a change to the scene drawn now, as a list of small edits.
//
// "Make the road 3 m wide" is not a new question: it is one value changed. The reader
// answers a follow-up with {"edit": [ops]}, each op one of
//   {"op": "set",    "path": "set[0].width", "value": 3}        change (or add) one value
//   {"op": "add",    "path": "set",          "value": {...}}    one more in a list
//   {"op": "remove", "path": "set[1]"}                          one out of a list, or one key off
// and this applies them to a copy. Paths are the scene's own: course, things, links, asks,
// given, set, g — never anything else.

const ROOTS = new Set(['course', 'things', 'links', 'asks', 'given', 'set', 'g']);
const MAX_OPS = 30;

/** "set[0].width" → ['set', 0, 'width'] (or null) */
export function pathOf(path) {
  if (typeof path !== 'string' || !path || path.length > 120) return null;
  const out = [];
  for (const m of path.matchAll(/([A-Za-z_][\w]*)|\[(\d+)\]|\.([A-Za-z_][\w]*)/g)) out.push(m[1] ?? (m[2] != null ? +m[2] : m[3]));
  if (!out.length || !ROOTS.has(out[0]) || out.join('') !== path.replace(/[[\].]/g, '')) return null;
  if (out.some((k) => k === '__proto__' || k === 'constructor' || k === 'prototype')) return null;
  return out;
}

/**
 * The scene with the edits made, on a copy.
 * @returns {{ ok: true, scene } | { ok: false, errors: {code, path, hint}[] }}
 */
export function applyEdit(scene, ops) {
  const errors = [], err = (path, hint) => errors.push({ code: 'bad-edit', path: String(path ?? ''), hint });
  if (!Array.isArray(ops) || !ops.length) return { ok: false, errors: [{ code: 'bad-edit', path: 'edit', hint: '"edit" is a list of changes: [{"op":"set","path":"set[0].width","value":3}].' }] };
  if (ops.length > MAX_OPS) return { ok: false, errors: [{ code: 'bad-edit', path: 'edit', hint: `At most ${MAX_OPS} changes at once: for more, send the whole scene.` }] };
  const S = structuredClone(scene || {});
  for (const op of ops) {
    const keys = pathOf(op?.path);
    if (!keys) { err(op?.path, 'A path is the scene\'s own, like "set[0].width", "things[1].moves.speed" or "course[0].height".'); continue; }
    if (!['set', 'add', 'remove'].includes(op.op)) { err(op.path, '"op" is "set", "add" or "remove".'); continue; }
    // walk to the parent, making what is missing on the way (for "set" and "add")
    let o = S;
    let bad = false;
    for (let i = 0; i < keys.length - 1; i++) {
      const k = keys[i], next = keys[i + 1];
      if (o[k] == null) { if (op.op === 'remove') { bad = true; break; } o[k] = typeof next === 'number' ? [] : {}; }
      if (typeof o[k] !== 'object') { bad = true; break; }
      o = o[k];
    }
    if (bad) { err(op.path, 'There is nothing there to change.'); continue; }
    const last = keys.at(-1);
    if (op.op === 'set') {
      if (op.value === undefined) { err(op.path, '"set" needs a "value".'); continue; }
      if (Array.isArray(o) && typeof last === 'number' && last > o.length) { err(op.path, `There is no ${last}th: the list has ${o.length}.`); continue; }
      o[last] = structuredClone(op.value);
    } else if (op.op === 'add') {
      if (op.value === undefined) { err(op.path, '"add" needs a "value".'); continue; }
      if (o[last] == null) o[last] = [];
      if (!Array.isArray(o[last])) { err(op.path, '"add" puts one more into a list: the path is the list.'); continue; }
      o[last].push(structuredClone(op.value));
    } else {
      if (Array.isArray(o) && typeof last === 'number') { if (last >= o.length) { err(op.path, 'There is no such one to take out.'); continue; } o.splice(last, 1); }
      else if (o && last in o) delete o[last];
      else { err(op.path, 'There is no such one to take out.'); continue; }
    }
  }
  return errors.length ? { ok: false, errors } : { ok: true, scene: S };
}
