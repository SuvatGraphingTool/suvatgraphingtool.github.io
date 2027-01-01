// clarify.test.mjs — what Suvat asks before it draws ("a car is moving": where?), and things that break: every way through
// the questions ends in a sentence the rules read and the engine works out, with what was picked said; and a break's pieces
// add up to what broke, fall to the floor and stay there, the same ones in 2D and 3D.
import { answered, finished, markPicks, next, sentence, vague } from '../js/scene/clarify.js';
import { AFTER, blowOf, crashBits, crashOf, paneBits, paneThrown, rng, thrown } from '../js/scene/breaking.js';
import { panesOf } from '../js/scene/panes.js';
import { breaksIn } from '../js/render/breaks2d.js';
import { setupFrom } from '../js/scene/setups.js';
import { solve } from '../js/scene/ir.js';
import { solveSketch } from '../js/scene/sketch.js';
import { looksLikeEdit } from '../js/ai/drawn.js';

let n = 0, bad = 0;
const ok = (c, what) => { n++; if (!c) { bad++; console.log('FAIL', what); } }, near = (a, b, what, e = 1e-3) => ok(Math.abs(a - b) <= e * Math.max(1, Math.abs(b)), `${what}: ${a}, not ${b}`);
const run = (s) => (s?.scene ? solve(s.scene) : s ? solveSketch(s.sketch) : { ok: false }), good = (r) => r.ok && r.answers.length && r.answers.every((a) => Number.isFinite(a.value));

// every way through
const SAID = ['a car is moving', 'a car is moving at 20 m/s', 'a car is moving at 70 mph', 'a bus is driving', 'a train is moving', 'a cyclist is moving', 'a motorbike is going', 'a lorry is braking', 'a ball is thrown', 'a football is kicked', 'a ball is thrown at 20 m/s', 'an arrow is fired', 'a ball rolls', 'a stone falls', 'a vase falls', 'a glass falls off a table and shatters', 'an egg is dropped', 'a window shatters', 'two cars crash', 'car crash', 'a balloon pops', 'a bomb explodes', 'a rocket explodes', 'a rocket', 'a plane is flying', 'a plane is landing', 'a man is running', 'a cheetah is running', 'a boat is moving', 'a box slides', 'draw me a car', 'Can you draw a car moving?', 'a car goes up a hill', 'a car drives round a bend at 30 mph'];
const drawn = new Set();
for (const w of SAID) {
  const s = vague(w); ok(s, `asked about: ${w}`); if (!s) continue;
  (function walk(x, path, deep) {
    const q = next(x); ok(deep < 4, `no more than three steps: ${path}`); if (deep > 3) return;
    if (!q.draw) { ok(q.ask && q.chips.length && q.chips.every((c) => c.label.length <= 30) && q.state, `a question with answers: ${path}`); ok(JSON.stringify(q.state) === JSON.stringify(JSON.parse(JSON.stringify(q.state))), `it can be kept with the chat: ${path}`); for (const c of q.chips) walk(c.state, `${path} > ${c.label}`, deep + 1); return; }
    if (drawn.has(q.draw.text)) return; drawn.add(q.draw.text);
    const st = setupFrom(q.draw.text); if (st) markPicks(st, q.draw.picks); const r = run(st); ok(good(r), `read and worked out: ${path} → ${q.draw.text}`);
    if (st?.scene) for (const p of q.draw.picks) ok((r.fills || []).some((f) => Math.abs(f.value - p.value) < 1e-9) || (r.assumed || []).some((a) => a.includes(String(p.value))), `said to be a pick: ${p.word} ${p.value} in ${q.draw.text}`);
    else if (st) ok(q.draw.picks.every((p) => st.sketch.quantities.some((z) => z.assumed && Math.abs(Math.abs(z.value) - p.value) < 1e-6)) , `said to be picks: ${q.draw.text}`);
    if (/at 20 m\/s$/.test(w)) ok(/20 m\/s/.test(q.draw.text) || /dropped/.test(q.draw.text), `the speed given is kept: ${path} → ${q.draw.text}`);
  })(s, w, 0);
}
ok(drawn.size > 90, `many different scenes: ${drawn.size}`);

// typed answers, as good as tapped ones
const talk = (w, ...r) => { let q = next(vague(w)); for (const x of r) { const a = answered(q.state, x); if (!a) return null; q = next(a); } return q.draw?.text || q.ask; };
ok(/hill inclined at 10°.*constant speed of 20 mph/.test(talk('a car is moving', 'up a hill', '20 mph')), 'up a hill, 20 mph'); ok(/cliff 30 m high at 15 m\/s/.test(talk('a car is moving', 'off a cliff', 'it is 30 m high and doing 15 m/s')), 'two numbers at once');
ok(/accelerates/.test(talk('a car is moving', 'straight', 'speeding up')), 'speeding up'); ok(/constant speed of 13/.test(talk('a car is moving', 'you pick')), 'you pick'); ok(/70 mph/.test(talk('a car is moving', 'on the motorway', 'at 70 mph')), 'the motorway');
ok(/football.*25 m\/s.*window/.test(talk('a window shatters', 'football', '25 m/s')), 'a football at 25 m/s'); ok(talk('a car is moving', 'in a tunnel full of bees') === null, 'more than it knows: read as a sentence'); ok(talk('a car is moving', 'A ball is thrown at 20 m/s at 30°. How far does it go?') === null, 'a new question is a new question');
// what is not asked about: a whole question, small talk, a change, more than these lists know
for (const w of ['A car accelerates from rest at 2 m/s² for 5 s. How far does it go?', 'hello', 'the history of cars', 'my car is broken', 'what is a car', 'make the car red', 'a car is towed by a truck', 'a cat is asleep', 'a car is moving because of friction', 'explain friction', 'the car is red and the road is icy', 'why does a ball fall']) ok(!vague(w), `not asked about: ${w}`);
ok(!looksLikeEdit('a car is moving'), 'and it is no change to the last scene');
// a statement with its numbers is asked what it can be
ok(/How long/.test(finished('a vase is dropped from 2 m and shatters', setupFrom) || ''), 'finished'); ok(finished('a car is moving', setupFrom) === null && finished('A ball falls 2 m. How long does it take?', setupFrom) === null, 'left alone');

// sentences where something breaks: read by rule, the engine's numbers
for (const [w, setup, ...v] of [['a stone is thrown at 12 m/s through a window 5 m away, shattering the glass', 'through_window', 5 / 12], ['a ball hits a window and shatters it', 'through_window'], ['a boy kicks a football through a window', 'through_window'], ['a stone is thrown at 12 ms-1 through a window 5 m away. How long does it take to reach it?', 'through_window', 5 / 12],
  ['A car travelling at 20 m/s smashes into a wall 40 m away. How long until it hits it?', 'through_wall', 2], ['a wrecking ball smashes a wall', 'wrecking_ball', null, Math.sqrt(2 * 9.8 * 8 * (1 - Math.cos(Math.PI / 4)))], ['a rocket is launched at 20 m/s and explodes at its highest point. How high is it?', 'goes_off', 400 / 19.6], ['a bomb is dropped from 80 m and explodes when it hits the ground', 'goes_off', Math.sqrt(160 / 9.8), Math.sqrt(2 * 9.8 * 80)], ['a balloon pops', 'pops']]) {
  const s = setupFrom(w), r = run(s); ok(s?.setup === setup && good(r), `read: ${w} as ${s?.setup}`); v.forEach((x, i) => x != null && near(r.answers[i].value, x, w)); const b = s?.scene && breaksIn({ ...r, words: w, scene: r.scene || s.scene }); ok(b && b.end > 0, `it breaks in the picture: ${w}`);
}
for (const w of ['A ball is thrown at a wall at 10 m/s and bounces back at 6 m/s. Its mass is 0.5 kg. Find the impulse.', 'A ball falls past a window 2 m high in 0.2 s. How far above the window did it start?', 'a ball is thrown at a wall']) ok(!/through|goes_off|pops/.test(setupFrom(w)?.setup || ''), `nothing breaks: ${w}`);
{ const s = setupFrom('Two cars are 100 m apart and drive towards each other at 15 m/s and 10 m/s and crash head-on. How long is it before they meet?'), r = run(s), c = crashOf(r.scene || s.scene, r.run); near(c.t, 4, 'they crash when they meet'); near(c.p[0], 60, 'and where'); ok(crashBits(c).every((b) => b.at(4).down), 'the bits come to rest'); }

// the pieces: all of it, thrown out, down, and still
const area = (P) => Math.abs(P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
for (const y0 of [0.1, 0.6, 1.1]) near(paneBits({ W: 1.5, H: 1.2, z0: 0.2, y0 }).reduce((s, b) => s + area(b.poly), 0), 1.8, 'a pane is the sum of its pieces', 1e-6);
near(paneBits({ W: 3.4, H: 2.25, is: 'brick', y0: 0.6, hole: 0.9 }).reduce((s, b) => s + area(b.poly), 0), 3.4 * 2.25, 'and a wall of its bricks', 0.02);
{ const r = rng(3); for (const b of paneBits({ W: 1.5, H: 1.2, y0: 0.5 })) if (!b.stays) { const f = paneThrown(b, { x: 5, y0: 0.9, z0: 0, yHit: 1.4, v: 12, g: 9.8, r }); let top = 0, low = 9; for (let t = 0; t < 4; t += 0.05) { const p = f.at(t).p; top = Math.max(top, p[1]); low = Math.min(low, p[1]); } ok(top < 3.5 && low > -1e-9 && f.at(4).down && f.at(4).p[0] >= 5, 'a piece of glass goes on through, never up into the sky or under the floor'); } }
{ const f = thrown([0, 2, 0], [0, 0, 0], { g: 9.8 }); near(f.at(0.3).p[1], 2 - 0.5 * 9.8 * 0.09, 'a piece falls at g'); ok(f.rest < AFTER, 'and is still before the film ends'); }
{ const s = setupFrom('A vase is dropped from a height of 2 m and shatters. How long does it take to reach the ground?'), r = run(s), id = Object.keys(r.run.bodies)[0], b = blowOf(r.run, id, { spec: { breaks: 'shatter' } }); near(b.t, Math.sqrt(4 / 9.8), 'it breaks as it lands'); ok(blowOf(r.run, id, { spec: { breaks: 'shatter' }, words: 'it bounces' }) === null, 'unless it is said to bounce'); ok(panesOf(r.scene || s.scene, r.run).length === 0, 'and no window in it'); }
ok(sentence({ ...vague('a car is moving at 20 m/s'), where: 'bridge' }).text.includes('radius 80 m'), 'fast over a bridge: a wider one, so it stays on the road');

console.log(`${n - bad} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
