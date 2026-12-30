// scene-worker.test.mjs — POST /scene (worker/src/scene.js): what reaches the model, and what comes back.
// The models are stood in for. Run: node test/scene-worker.test.mjs
import worker from '../worker/src/index.js';
import { sceneTurn } from '../worker/src/scene.js';
import { read } from '../js/scene/reader.js';

let pass = 0, fail = 0;
const ok = (c, label) => (c ? (pass++, console.log(`  ok   ${label}`)) : (fail++, console.log(`  FAIL ${label}`)));
const DEV = 'https://suvat-redesign.suvatgraphingtool.workers.dev', LIVE = 'https://suvatgraphingtool.github.io';
const post = (body, origin = DEV) => new Request('https://w/scene', { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const out = async (res) => ({ status: res.status, ...(await res.json()) });
const scene = { course: [{ piece: 'cliff', height: 20 }, { piece: 'ground' }], things: [{ id: 'b', is: 'ball', start: { at: 'cliff.edge' }, launch: { speed: 10, angle: 0 } }], asks: [{ q: 'distance', thing: 'b', at: 'lands' }] };

console.log('\nDraw anything: the reader\'s Worker');
{
  const said = [];
  const env = { ALLOWED_ORIGINS: `${DEV},${LIVE}`, SCENE_ORIGINS: DEV, SCENE_MODELS: '@cf/openai/gpt-oss-120b', AI: { run: async (model, o) => { said.push({ model, o }); return { choices: [{ message: { content: JSON.stringify({ restate: 'A ball rolls off a 20 m cliff at 10 m/s.', scene }) } }] }; } } };
  const r = await out(await worker.fetch(post({ text: 'a ball rolls off a 20 m cliff at 10 m/s, how far out does it land?' }), env, {}));
  ok(r.status === 200 && r.ok && r.reply.scene.course[0].piece === 'cliff' && r.model === '@cf/openai/gpt-oss-120b', 'a question comes back as the model\'s scene');
  ok(said[0].o.messages[0].content.includes('NEVER') || said[0].o.messages[0].content.length > 8000, 'the model is given the reader\'s instructions and examples as its system prompt');
  ok(said[0].o.messages[1].content.startsWith('QUESTION: a ball rolls off') && said[0].o.messages[1].content.endsWith('REPLY:'), 'and the question as the turn');

  // the students' site cannot reach it until it is switched on there
  const live = await out(await worker.fetch(post({ text: 'x' }, LIVE), env, {}));
  ok(live.status === 404 && said.length === 1, 'from an origin not in SCENE_ORIGINS it is not there, and no model is asked');

  // a repair: the scene and the engine's words, cut to size
  const m = sceneTurn({ text: 'q', reply: { scene }, errors: [{ code: 'never-lands<script>', path: 'things.b', hint: 'x'.repeat(900) }, 'junk'] });
  ok(m.turn && m.turn.includes('THE ENGINE COULD NOT RUN IT') && m.turn.includes('never-landsscript') && !m.turn.includes('x'.repeat(301)), 'a repair carries the engine\'s complaints, each cut to size');
  ok(sceneTurn({ text: 'q', reply: { scene }, errors: [] }).error && sceneTurn({ text: '' }).error && sceneTurn({ text: 'q'.repeat(2001) }).status === 413 && sceneTurn({ text: 'q', reply: [1] }).error, 'an empty, overlong or malformed request reaches no model');

  // a follow-up: shown the scene drawn now, so it can answer with an edit; a bad base reaches no model
  const ed = sceneTurn({ text: 'make the road 3 m wide', base: { text: 'a ball off a truck', scene } });
  ok(ed.turn && ed.turn.includes('THE SCENE DRAWN NOW') && ed.turn.includes('make the road 3 m wide') && ed.turn.endsWith('REPLY:'), 'a follow-up is sent with the scene drawn now');
  ok(sceneTurn({ text: 'x', base: { text: 'q', scene: [1] } }).error && sceneTurn({ text: 'x', base: { scene } }).error && sceneTurn({ text: 'x', base: { text: 'q', scene: { big: 'y'.repeat(13000) } } }).error, 'a base that is not a scene, has no question, or is too big reaches no model');

  // the page's read() through the Worker: asked once, the engine runs it
  const viaWorker = async (prompt, ctx) => { const res = await out(await worker.fetch(post(ctx), env, {})); return JSON.stringify(res.reply); };
  const got = await read('a ball rolls off a 20 m cliff at 10 m/s, how far out does it land?', viaWorker);
  ok(got.ok && Math.abs(got.result.answers[0].value - 10 * Math.sqrt(40 / 9.8)) < 1e-9, 'the page\'s reader runs through it, and the engine finds the answer');

  // every model busy: a plain message
  const env2 = { ...env, AI: { run: async () => { throw new Error('4006: daily free allocation used'); } } };
  const busy = await out(await worker.fetch(post({ text: 'a ball' }), env2, {}));
  ok(busy.status === 429 && busy.error === 'busy' && !busy.reply, 'when every model has used its day it says so');
}
console.log(`\n${pass} passed, ${fail} failed\n`);
process.exit(fail ? 1 : 0);
