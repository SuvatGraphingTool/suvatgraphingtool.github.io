// memo.test.mjs — a question asked before is answered from memory, and the
// recipe's direction is held to its lists. Run with:
//     node test/memo.test.mjs

import { keyOf, recall, remember, KEEP, DAYS } from '../js/ai/memo.js';
import { DIRECTION, directionOf } from '../js/compose/registry.js';

let pass = 0, fail = 0;
function ok(cond, label) {
  if (cond) { pass++; console.log(`  ok   ${label}`); }
  else { fail++; console.log(`  FAIL ${label}`); }
}
function group(name, fn) { console.log(`\n${name}`); fn(); }
const fakeStore = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };

group('the same question', () => {
  const a = keyOf('A ball is thrown up at 12 m/s.'), b = keyOf('  a BALL is thrown   up at 12 m/s ');
  ok(a && a === b, 'case, spacing and the full stop do not make a different question');
  ok(keyOf('A ball is thrown up at 12 m/s', { mode: 'search' }) !== a, 'a web search is another question');
  ok(keyOf('A ball is thrown up at 12 m/s', { lang: 'ar' }) !== a, 'and so is the same words in Arabic mode');
  ok(keyOf('hi') === '' && keyOf(null) === '', 'too short, or not words: never kept');
});

group('recall and remember', () => {
  const s = fakeStore(), k = keyOf('A stone is dropped from a 45 m cliff');
  ok(recall(k, { store: s }) === null, 'nothing kept at first');
  remember(k, { ok: false, error: 'quota' }, { store: s });
  ok(recall(k, { store: s }) === null, 'a failure is never kept');
  remember(k, { ok: true, extraction: { u: 0 } }, { store: s, now: 1000 });
  ok(recall(k, { store: s, now: 2000 })?.extraction?.u === 0, 'an answer that worked is answered from memory');
  ok(recall(k, { store: s, now: 1000 + DAYS * 864e5 + 1 }) === null, `and forgotten after ${DAYS} days`);
  for (let i = 0; i < KEEP + 5; i++) remember(keyOf(`question number ${i} about a falling ball`), { ok: true, i }, { store: s, now: 5000 + i });
  ok(JSON.parse(s.getItem('suvat.memo.v1')).length === KEEP, `at most ${KEEP} kept`);
  ok(recall(keyOf('question number 0 about a falling ball'), { store: s, now: 6000 }) === null, 'the oldest goes first');
  const broken = { getItem() { throw new Error('refused'); }, setItem() { throw new Error('refused'); } };
  remember(k, { ok: true }, { store: broken });
  ok(recall(k, { store: broken }) === null, 'a refused store keeps nothing and breaks nothing');
});

group('a recipe\'s direction', () => {
  const d = directionOf({ time: 'Sunset', slow: 'none' }, 'A car off a cliff');
  ok(d.time === 'sunset' && d.slow === 'none', 'the lists are matched, whatever the case');
  const bad = directionOf({ time: 'midnight on Mars', slow: 'fast' }, 'A car off a cliff');
  ok(DIRECTION.time.includes(bad.time) && bad.slow === 'moment', 'anything off the lists is chosen for it');
  ok(JSON.stringify(directionOf(null, 'A ball from a tower')) === JSON.stringify(directionOf(undefined, 'A ball from a tower')), 'the same title is always shot the same way');
  const hours = new Set(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((t) => directionOf(null, `scene ${t}`).time));
  ok(hours.size > 1, 'and different titles are not all shot at the same hour');
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
