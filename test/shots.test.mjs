// shots.test.mjs — the five shots of the 3D film. Run with:
//     node test/shots.test.mjs
//
// The claims: the film opens wide and goes close; it slows and closes in only
// around a moment, never below SLOWEST; when the motion is over it swings to
// the side view; and every answer is a function of the time alone.

import { filmOf, shotAt, rateAt, SLOWEST, FLATTEN_S } from '../js/render/shots.js';

let pass = 0, fail = 0;
function ok(cond, label) {
  if (cond) { pass++; console.log(`  ok   ${label}`); }
  else { fail++; console.log(`  FAIL ${label}`); }
}
function group(name, fn) { console.log(`\n${name}`); fn(); }

group('a film needs a motion', () => {
  ok(filmOf({ tMax: 0 }) === null, 'no film for a motion of no length');
  ok(filmOf({ tMax: NaN }) === null, 'no film for a length that is not a number');
  const f = filmOf({ tMax: 3, moments: [1.2, 1.2, 9, -1, NaN] });
  ok(f.moments.length === 2 && f.moments[0] === 1.2 && f.moments[1] === 3, 'moments: kept once, inside the motion, the end always one');
  ok(shotAt(null, 1).slow === 1 && shotAt(null, 1).wide === 0, 'no film: follow, unslowed');
});

group('establish, then follow', () => {
  const f = filmOf({ tMax: 4 });
  const s0 = shotAt(f, 0), s1 = shotAt(f, 1.5);
  ok(s0.shot === 'establish' && s0.wide === 1, 'it opens on the whole place');
  ok(s1.shot === 'follow' && s1.wide === 0 && s1.slow === 1, 'then close on the movers, at the played speed');
  let last = 2; let falling = true;
  for (let t = 0; t <= f.est; t += f.est / 20) { const w = shotAt(f, t).wide; if (w > last + 1e-9) falling = false; last = w; }
  ok(falling, 'the establishing shot only ever closes in');
});

group('the moment', () => {
  const f = filmOf({ tMax: 4, moments: [2] });
  const at = shotAt(f, 2), before = shotAt(f, 2 - f.lead * 1.01), after = shotAt(f, 2 + f.lead);
  ok(at.shot === 'moment' && Math.abs(at.slow - SLOWEST) < 1e-9, 'on the moment the clock runs at SLOWEST');
  ok(at.zoom > 1.25, 'and the camera is closer');
  ok(before.slow === 1 && after.slow === 1, 'away from it, nothing is slowed');
  let lowest = 1;
  for (let t = 0; t <= 4; t += 0.01) lowest = Math.min(lowest, rateAt(f, t));
  ok(lowest >= SLOWEST - 1e-9, 'never slower than SLOWEST');
  ok(Math.abs(rateAt(f, 4) - SLOWEST) < 1e-9, 'the end is a moment too');
});

group('flatten', () => {
  const f = filmOf({ tMax: 2 });
  ok(shotAt(f, 2, 0).flat === 0, 'just ended: still the place\'s own angle');
  const s = shotAt(f, 2, FLATTEN_S);
  ok(s.shot === 'flatten' && s.flat === 1 && s.wide === 1 && s.zoom === 1, 'then square-on, the whole scene');
  ok(s.slow === 1, 'and nothing is slowed once it is over');
});

group('a function of the time alone', () => {
  const f = filmOf({ tMax: 5, moments: [2.5] });
  const a = JSON.stringify(shotAt(f, 2.3)), b = (shotAt(f, 4), shotAt(f, 0), JSON.stringify(shotAt(f, 2.3)));
  ok(a === b, 'the same t gives the same shot, whatever came before');
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
