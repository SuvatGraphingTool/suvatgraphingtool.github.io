// build3d.js — POST /build: a thing nobody has listed, described once as 3D parts and kept for everyone.
//
// The 3D stage has a hundred ordinary things of its own (js/scene/objects.js). A question may name any other: then
// this asks a model what it is made of (js/scene/look.js: the prompt, and the check of what comes back) and keeps the
// answer, so every student after that has it at once and for nothing. The rules are /draw's (draw.js), whose tables
// it shares — its rows are named "3d:<name>", which no /draw name can be, and its log lines are spent = 2:
//   - only a name goes in: lower-case letters, spaces and hyphens, 30 characters; nothing else reaches the model;
//   - at most 80 new things a day across the site, 12 an hour from one address;
//   - a blocked name never reaches a model; a refusal and a failure are kept too, a failure for a week;
//   - what comes back is numbers and material names, checked here and again in the browser. It is never run.

import { normaliseName, thingName, isBlocked } from '../../js/compose/things.js';
import { LOOK_PROMPT, lookFrom } from '../../js/scene/look.js';
import { readJson } from './guard.js';
import { who } from './draw.js';

export const BUILDS_PER_DAY = 80, BUILDS_PER_HOUR_PER_IP = 12;
const DAY_MS = 86_400_000, HOUR_MS = 3_600_000;
export const BUILD_MODELS_DEFAULT = 'gemini-3.8-flash:low,gemini-3.5-flash-lite:low,gemini-3.1-flash-lite:low';
const HEDGE_MS = 7_000, DEADLINE_MS = 16_000;

const json = (obj, status, headers) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', ...headers } });
const save = (db, key, status, look, now) => db.prepare('INSERT OR REPLACE INTO drawings (name, svg, material, status, created) VALUES (?, ?, ?, ?, ?)').bind(key, look ? JSON.stringify(look) : null, null, status, now).run();

async function make(env, name, key, race, models, now) {
  const payload = {
    system_instruction: { parts: [{ text: LOOK_PROMPT }] },
    contents: [{ role: 'user', parts: [{ text: `Build: ${name}` }] }],
    generationConfig: { temperature: 0, maxOutputTokens: 8000, responseMimeType: 'application/json', thinkingConfig: { thinkingLevel: 'low' } },
  };
  const got = await race(env, models, payload, { hedgeMs: HEDGE_MS, deadlineMs: DEADLINE_MS });
  if (!got?.ok) return { status: 'busy' };   // (says nothing about the thing: it may be asked for again)
  const look = lookFrom(got.extraction), status = look ? 'ok' : got.extraction?.refuse === true ? 'refused' : 'failed';
  if (status === 'failed') console.error('build rejected', name);
  await save(env.DB, key, status, look, now);
  return { status, look };
}

/** The route. CORS and the origin check are the caller's (worker/src/index.js); deps as draw()'s. */
export async function build(request, env, cors, { race, ctx = null, now = Date.now() } = {}) {
  const got = await readJson(request, 4_096);
  if (got.tooBig) return json({ error: 'Too big.' }, 413, cors);
  if (got.bad) return json({ error: 'Body must be JSON.' }, 400, cors);
  const name = typeof got.body?.name === 'string' ? thingName(normaliseName(got.body.name)) : '';
  if (!name) return json({ error: 'Send a name.' }, 400, cors);
  if (!env.DB) return json({ status: 'unavailable' }, 503, cors);
  const key = `3d:${name}`;
  const seen = await env.DB.prepare('SELECT svg, status, created FROM drawings WHERE name = ?').bind(key).first();
  if (seen && !(seen.status === 'failed' && now - seen.created > 7 * DAY_MS)) {
    let look = null; try { look = seen.svg ? JSON.parse(seen.svg) : null; } catch { /* kept badly: as if it failed */ }
    return json({ status: seen.status, ...(look ? { look } : {}), cached: true }, 200, cors);
  }
  if (isBlocked(name)) return json({ status: 'refused' }, 200, cors);
  const ip = await who(request.headers.get('CF-Connecting-IP') || 'unknown', now);
  const mine = await env.DB.prepare('SELECT COUNT(*) AS n FROM draw_log WHERE spent = 2 AND ip = ? AND at > ?').bind(ip, now - HOUR_MS).first();
  if ((mine?.n ?? 0) >= BUILDS_PER_HOUR_PER_IP) return json({ status: 'limited', retry: 'hour' }, 200, cors);
  const today = await env.DB.prepare('SELECT COUNT(*) AS n FROM draw_log WHERE spent = 2 AND at >= ?').bind(now - (now % DAY_MS)).first();
  if ((today?.n ?? 0) >= BUILDS_PER_DAY) return json({ status: 'limited', retry: 'day' }, 200, cors);
  if (!env.GEMINI_API_KEY && !env.AI) return json({ status: 'unavailable' }, 503, cors);
  await env.DB.prepare('INSERT INTO draw_log (ip, at, spent) VALUES (?, ?, 2)').bind(ip, now).run();
  const models = (env.BUILD_MODELS || BUILD_MODELS_DEFAULT).split(',').map((m) => m.trim()).filter(Boolean).map((m) => { const [n, level] = m.split(':'); return { name: n, level: level || 'low' }; });
  const work = make(env, name, key, race, models, now);
  ctx?.waitUntil?.(work.catch(() => {}));
  const row = await work;
  return json({ status: row.status, ...(row.look ? { look: row.look } : {}) }, 200, cors);
}
