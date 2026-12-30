// scene.js — POST /scene: a question read into a scene description (js/scene/reader.js).
//
// The draw-anything reader. The page sends the question's words; this sends back
// the model's scene, as JSON, and nothing else. The engine that runs the scene,
// checks it and finds what it was not told is the page's own (js/scene/ir.js):
// it costs CPU a Worker does not have, and it is the same code either way.
//
// When the engine cannot run a scene the page sends it back — the question, the
// scene and the engine's own complaints — and this asks the model to mend it.
// Both calls are counted by the same limiter as /extract (index.js), and only
// these three things ever reach the model, each with a size cap: the page cannot
// make this into a general-purpose model.

import { readerSystem, readerTurn, repairTurn, editTurn } from '../../js/scene/reader.js';
import { readJson } from './guard.js';

export const MAX_SCENE_BYTES = 24_000;
const MAX_TEXT = 2_000, MAX_REPLY = 12_000, MAX_ERRORS = 12, MAX_HINT = 300;
const HEDGE_MS = 9_000, DEADLINE_MS = 28_000;     // a scene is longer to write than a reading

/** the request's words, and a reply to mend if there is one, cut to size; or why not */
export function sceneTurn(body) {
  const text = typeof body?.text === 'string' ? body.text.trim() : '';
  if (!text) return { error: 'Send the question as text.' };
  if (text.length > MAX_TEXT) return { error: 'That is longer than a question. Keep it to the question itself.', status: 413 };
  // a follow-up to the scene drawn now ("make the road 3 m wide"): shown that scene, the model may answer with an edit
  if (body.base != null && body.reply == null) {
    const b = body.base, scene = b && typeof b === 'object' && b.scene && typeof b.scene === 'object' && !Array.isArray(b.scene) ? b.scene : null;
    const was = typeof b?.text === 'string' ? b.text.trim().slice(0, MAX_TEXT) : '';
    if (!scene || !was || JSON.stringify(scene).length > MAX_REPLY) return { error: 'That scene is not one to change.' };
    return { text, turn: editTurn(text, { text: was, scene }) };
  }
  if (body.reply == null) return { text, turn: readerTurn(text) };
  const reply = body.reply && typeof body.reply === 'object' && !Array.isArray(body.reply) ? body.reply : null;
  const sent = reply ? JSON.stringify(reply) : '';
  if (!reply || sent.length > MAX_REPLY) return { error: 'That scene is not one to mend.' };
  const errors = (Array.isArray(body.errors) ? body.errors : []).slice(0, MAX_ERRORS)
    .filter((e) => e && typeof e === 'object')
    .map((e) => ({ code: String(e.code ?? '').replace(/[^\w-]/g, '').slice(0, 40), path: String(e.path ?? '').slice(0, 160), hint: String(e.hint ?? '').slice(0, MAX_HINT) }))
    .filter((e) => e.code);
  if (!errors.length) return { error: 'Say what the engine found wrong.' };
  return { text, turn: repairTurn(text, reply, errors) };
}

/**
 * @param {Request} request
 * @param {object} env
 * @param {object} cors
 * @param {{ race: Function, models: {name:string, level:string}[], json: Function }} deps   the relay and the reply, from index.js
 */
export async function scene(request, env, cors, { race, models, json }) {
  const got = await readJson(request, MAX_SCENE_BYTES);
  if (got.tooBig) return json({ error: 'too_big', message: 'That is too long.' }, 413, cors);
  if (got.bad) return json({ error: 'Body must be JSON.' }, 400, cors);
  const t = sceneTurn(got.body);
  if (t.error) return json({ error: 'bad_request', message: t.error }, t.status || 400, cors);

  const payload = {
    system_instruction: { parts: [{ text: readerSystem({ text: t.text }) }] },   // (with the examples most like this question)
    contents: [{ role: 'user', parts: [{ text: t.turn }] }],
    generationConfig: { temperature: 0.2, maxOutputTokens: 6000, responseMimeType: 'application/json' },
  };
  // a scene is reasoned about, not read off a page: a little thinking where the model has it
  const thinking = models.map((m) => ({ ...m, level: m.level === 'minimal' ? 'low' : m.level }));
  const outcome = await race(env, thinking, payload, { hedgeMs: HEDGE_MS, deadlineMs: DEADLINE_MS });
  if (outcome.ok && outcome.extraction && typeof outcome.extraction === 'object') return json({ ok: true, reply: outcome.extraction, model: outcome.model }, 200, cors);
  const capped = outcome.lastCap && thinking.every((m) => outcome.capped?.has(m.name) || outcome.gone?.has(m.name));
  return json(capped
    ? { error: 'busy', message: 'Suvat has drawn all it can for now. Try again later.' }
    : { error: 'upstream_unreachable', message: 'Suvat is very busy right now. Try again in a minute.' }, capped ? 429 : 502, cors);
}
