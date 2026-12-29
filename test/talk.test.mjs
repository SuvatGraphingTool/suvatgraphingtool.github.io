// talk.test.mjs — the whiteboard, talking: a hello is answered, never built;
// only a motion draws a box; every number said is the engine's; and the voice
// hears and speaks through the browser's own (here, stand-in) speech.
// Offline: the reader's replies are recorded ones, so this spends no calls.
// Run: node test/talk.test.mjs

// The browser's speech, stood in for BEFORE voice.js is loaded (it looks once).
const heard = [];
class FakeRec {
  constructor() { FakeRec.last = this; this.started = false; }
  start() { this.started = true; }
  stop() { this.onend?.(); }
  say(...parts) {   // results as the browser hands them over: the words so far, then the end
    this.onresult?.({ results: parts.map((p) => [{ transcript: p }]) });
  }
}
globalThis.webkitSpeechRecognition = FakeRec;
const said = [];
globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
globalThis.speechSynthesis = {
  speaking: false,
  getVoices: () => [{ name: 'Google UK English Female', lang: 'en-GB', localService: false }, { name: 'Robot', lang: 'en-US', localService: true }],
  addEventListener() {},
  speak(u) { said.push(u); setTimeout(() => u.onend?.(), 0); },
  cancel() { said.cancelled = (said.cancelled || 0) + 1; },
};

const { intent, settle, builtReply, headline, spoken, sentences, modelSays, own } = await import('../js/board/talk.js');
const { listen, speak, hush, canListen, canSpeak } = await import('../js/board/voice.js');
const { readBlueprint, solveBoard } = await import('../js/board/blueprint.js');
const { num } = await import('../js/notation.js');

let pass = 0, fail = 0;
const ok = (c, label, extra = '') => c ? (pass++, console.log(`  ok   ${label}`))
  : (fail++, console.log(`  FAIL ${label}${extra ? `\n         ${extra}` : ''}`));
const group = async (n, f) => { console.log(`\n${n}`); await f(); };
const text = (html) => String(html).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

await group('Small talk is answered here, and never drawn as a box', () => {
  for (const w of ['hey', 'Hey!', 'hi there', 'hello', 'yo', 'good morning', 'مرحبا', 'السلام عليكم']) {
    const it = intent(w);
    ok(it.kind === 'chat' && it.reply.html && it.reply.say, `"${w}" is a hello, answered without the reader`);
  }
  for (const w of ['thanks', 'thank you so much', 'cheers', 'ok', 'شكرا']) ok(intent(w).kind === 'chat', `"${w}" is a thank-you`);
  for (const w of ['how are you?', 'bye', 'what can you do?', 'who are you', 'help', 'ماذا يمكنك أن تفعل؟']) ok(intent(w).kind === 'chat', `"${w}" is talk`);
  ok(!/could not build/i.test(intent('hey').reply.html), 'and a hello is never "could not build that one"');
  ok(intent('').kind === 'none' && intent('   ').kind === 'none', 'nothing typed is nothing');
});

await group('Commands are done on the board — and only when there is a board', () => {
  ok(intent('clear the board', { hasBoard: true }).act === 'clear', '"clear the board" clears it');
  ok(intent('open it', { hasBoard: true }).act === 'open', '"open it" opens the newest box');
  ok(intent('play the last one', { hasBoard: true }).act === 'open', '"play the last one" too');
  ok(intent('fit', { hasBoard: true }).act === 'fit', '"fit" shows the whole board');
  ok(intent('open it', { hasBoard: false }).kind === 'chat', 'with nothing on the board, "open it" is answered in words');
  ok(intent('launch a ball at 20 m/s', { hasBoard: true }).kind === 'motion', 'but "launch a ball at 20 m/s" is a motion, not a command');
});

await group('A motion sketches its box at once; a question waits for the reader', () => {
  for (const w of ['A ball kicked from the ground at 20 m/s at 35 degrees', 'a car brakes from 25 m/s to rest in 40 m',
                   'a stone dropped off a cliff', 'skydiver jumps from 1200 m']) ok(intent(w).kind === 'motion', `"${w}" is a motion`);
  for (const w of ['what is gravity?', 'why is the range the same for 30 and 60', 'explain projectiles', 'لماذا يسقط الحجر'])
    ok(intent(w).kind === 'ask', `"${w}" goes to the reader with no box drawn yet`);
});

await group('The reader\'s answer, settled: only a board draws a box', () => {
  // recorded replies, in the shapes the Worker sends (worker/src/index.js)
  const BOARD = { ok: true, model: 'stub', extraction: { understood: true, confidence: 'high', scenario: 'arc', summary: 'A ball is kicked from the ground at 20 m/s at 35°.', h: 0, u: 20, angleDegrees: 35, title: 'A kicked ball', label: 'the ball', frames: ['scene', 'given', 'answers'], notes: ['Ignore air resistance.'] } };
  const CHAT = { ok: true, model: 'stub', extraction: { understood: false, note: 'Gravity pulls everything down at about 9.81 m/s^2.' } };
  const NOTHING = { ok: true, model: 'stub', extraction: { understood: false } };
  const QUOTA = { ok: false, error: 'quota_exhausted', message: 'Ask Suvat has used today’s free allowance. It resets at midnight UTC.' };
  const NET = { ok: false, error: 'network', message: 'No response from the reader. Type the numbers in instead.' };
  const b = settle(BOARD);
  ok(b.kind === 'build' && b.bp.ok && b.bp.title === 'A kicked ball', 'a motion is a board');
  const c = settle(CHAT);
  ok(c.kind === 'chat' && /Gravity pulls/.test(c.reply.html), 'a note from the model is a reply in words');
  ok(!/\^/.test(c.reply.html) && /m s⁻²/.test(c.reply.html), 'its computer maths tidied (rule 1)', c.reply.html);
  ok(/metres per second squared/.test(c.reply.say), 'and read aloud in words', c.reply.say);
  const n = settle(NOTHING);
  ok(n.kind === 'chat' && /moving/.test(n.reply.html), 'nothing moving, no note: a friendly line, not a failed box');
  ok(settle(QUOTA).kind === 'error' && /allowance/.test(settle(QUOTA).reply.html), 'out of allowance: said plainly');
  ok(settle(NET).kind === 'error', 'no network: said plainly');
  ok(settle(null).kind === 'error', 'nothing at all: still a reply');
  ok(modelSays('<b>bold</b> & <script>').html.includes('&lt;b&gt;'), 'the model\'s words are escaped before they reach the page');
  ok(text(modelSays('v = 2*a*s and 3*4').html) === 'v = 2as and 3 × 4', 'a product written as code is set as maths', modelSays('v = 2*a*s and 3*4').html);
});

await group('Every number Suvat says is the engine\'s (rule 4)', () => {
  const bp = readBlueprint({ understood: true, confidence: 'high', scenario: 'arc', summary: 'x', title: 'A kicked ball', u: 20, angleDegrees: 35, h: 0 });
  const board = solveBoard(bp);
  const f = board.objects[0].traj;
  const r = builtReply(bp, board);
  const R = num(f.range, 2, { trim: true }), T = num(f.tFlight, 2, { trim: true });
  ok(text(r.html).includes(R) && text(r.html).includes(T), `the reply carries the engine's range ${R} and time ${T}`, text(r.html));
  ok(r.say.includes(`${R} metres`) && r.say.includes(`${T} seconds`), 'and says them with their units in words', r.say);
  ok(/Click the stage/.test(r.html), 'the first board says how to open it');
  ok(!/Click the stage/.test(builtReply(bp, board, { first: false }).html), 'and only the first');
  const road = solveBoard(readBlueprint({ understood: true, scenario: 'road', summary: 'x', title: 'Braking', u: 25, v: 0, s: 40 }));
  ok(text(headline(road.objects[0]).html).includes(num(road.objects[0].traj.params.t, 2, { trim: true })), 'a road says the engine\'s time');
  const chute = solveBoard(readBlueprint({ understood: true, scenario: 'parachute', summary: 'x', title: 'Skydiver', h: 1200, tOpen: 4, aChute: 20, vTerm: 5 }));
  ok(headline(chute.objects[0]) && /lands after/.test(headline(chute.objects[0]).html), 'a parachute says when it lands');
  const short = readBlueprint({ understood: true, scenario: 'road', summary: 'x', title: 'Not enough', u: 20 });
  const sr = builtReply(short, solveBoard(short));
  ok(/missing/.test(sr.html) && !/lands|takes/.test(sr.html), 'numbers missing: it says so, and claims no answer');
});

await group('Read aloud: words, a sentence at a time', () => {
  ok(spoken('It lands 38.3 m away at 20 m/s, −3 m s⁻².') === 'It lands 38.3 metres away at 20 metres per second, minus 3 metres per second squared.', 'units and minus signs in words');
  ok(spoken('<span class="m"><i>t</i> = 2 s</span>') === 't = 2 seconds', 'no markup is read');
  ok(sentences('It lands 38.32 m away, after 2.34 s. Click the stage.').length === 2, 'a decimal point does not end a sentence');
  ok(own('Board cleared.').html === 'Board cleared.', 'Suvat\'s own lines come through as they are');
});

await group('The voice: the browser\'s own free speech, heard and spoken', async () => {
  ok(canListen && canSpeak, 'with speech in the browser, both halves are on');
  let interim = '', done = null, err = null;
  const h = listen({ heard: (s) => { interim = s; }, done: (s) => { done = s; }, error: (e) => { err = e; } });
  const rec = FakeRec.last;
  ok(h && rec.started && rec.lang === 'en-GB' && rec.continuous === false, 'it listens once, in British English, and stops when the student does');
  rec.say('a ball kicked');
  ok(interim === 'a ball kicked', 'the words appear as they are heard');
  rec.say('a ball kicked', ' at 20 m/s');
  rec.onend();
  ok(done === 'a ball kicked at 20 m/s', 'and the whole of it is handed over when they stop');
  ok(intent(done).kind === 'motion', 'where it is sorted exactly as typed words are');
  listen({ error: (e) => { err = e; } });
  FakeRec.last.onerror({ error: 'not-allowed' });
  ok(err === 'not-allowed', 'a blocked microphone is reported, not swallowed');
  listen({ error: (e) => { err = 'x'; } }); err = null;
  FakeRec.last.onerror({ error: 'aborted' });
  ok(err === null, 'but stopping it on purpose is not an error');

  said.length = 0;
  await new Promise((resolve) => speak('Hey! Tell me something that moves.', { end: resolve }));
  ok(said.length === 2 && said[0].text === 'Hey!', 'a reply is spoken a sentence at a time');
  ok(said[0].voice?.name === 'Google UK English Female', 'in the most natural British voice the device has');
  const before = said.cancelled || 0;
  hush();
  ok((said.cancelled || 0) > before, 'and hushed at once when the student speaks or types');
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
