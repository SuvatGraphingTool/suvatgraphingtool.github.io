// meet3d.js — two named things that collide, at their own size and in their own place: a trolley into a fridge on ice, a
// car into a lorry on a road, a bowling ball into a coconut on a table.
//
// The kit's gliders and railway trucks (js/render/kits3d.js) are right for two particles and for shunting. The motion here
// is the same run (js/core/collision.js: where each is, how fast — rule 4). What is chosen is staging: the ground, which
// way each faces, and how much of a long run is shown (then every distance is shortened by one factor and no ruler shown).

import { T as T_, num } from '../notation.js';
import { WHO } from '../scene/sizes.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ROAD = /\b(car|taxi|jeep|van|ambulance|minibus|lorry|truck|bus|coach|motorbike|motorcycle|scooter|cyclist|bicycle|bike)$/;
/* how high the feet are of someone who stands on it */
const DECK = { skateboard: 0.12, longboard: 0.12, sledge: 0.37, toboggan: 0.37, trolley: 0.42, raft: 0.33, canoe: 0.3, boat: 0.9, punt: 0.4, barge: 1 };
const RAILS = /\b(railway|goods|freight|coal|mine|train|rail|locomotive|siding|track)\b/;

/** whether these two are for the railway stage: trucks and nothing else said of a road */
export const onRails = (who) => { const n = Object.values(who?.names || {}); return !n.length || (RAILS.test(who.words) && n.every((w) => /\b(truck|wagon|train|locomotive|carriage|engine)$/.test(w))); };

export function meet(f, who, { like, mover, space: space0 = false }) {
  const space = space0 || (/\bspace\b|\bastronauts?\b|spacecraft|space ?ship/.test(who.words) && !/\b(?:moon|mars|planet|training)\b/.test(who.words));
  const tMax = f.tMax, ids = ['A', 'B'], x0 = { A: f.xA, B: f.xB }, v = { A: f.velA, B: f.velB }, m = { A: f.mA, B: f.mB }, q = {}, W = who.words;
  for (const n of ids) { const noun = who.names[n] || null, [L, h] = who.sizeOf(noun || '', m[n]); q[n] = { n, noun, L, h, s: 1 }; }
  // (a ball that somebody catches: a ball, at the height of their hands)
  const other = (n) => q[n === 'A' ? 'B' : 'A'], thrown = !f.apart && !f.shot ? ids.find((n) => WHO.test(other(n).noun || '') && m[n] < m[n === 'A' ? 'B' : 'A'] / 4 && (!q[n].noun ? /\bball\b/.test(W) : /\bball$/.test(q[n].noun))) : null, kept = !!thrown && /\bcatch\w*|\bcaught\b|holds?\b/.test(W); if (thrown && !q[thrown].noun) { q[thrown].noun = 'ball'; q[thrown].L = q[thrown].h = 0.26; }
  // (someone who runs and jumps onto it stands on it from then on: a hop at the end of the run, and the deck under their feet)
  const on = f.coalesce && !kept && /\b(?:jumps?|leaps?|steps?|hops?|lands?|climbs?|dives?)\b(?: down| up)? (?:on ?to|on|into|in|aboard)\b/.test(W) ? ids.find((n) => (WHO.test(q[n].noun || '') || who.legs?.(q[n].noun) || /\b(?:penguin|seal|duck|otter|frog|cat|dog|monkey|kangaroo)$/.test(q[n].noun || '')) && DECK[other(n).noun] !== undefined && Math.abs(v[n](0)) > 1e-9) : null, afloat = !!on && /boat|raft|canoe|punt|kayak|barge/.test(other(on).noun);
  // (a boat that a few men could push is a small open one)
  if (afloat && other(on).noun === 'boat' && other(on).L > 5) { const b = other(on); if (m[b.n] < 900) { b.model = 'canoe'; b.fit = [0.72, 1.1, 1.5]; b.L = 3.4; b.h = 0.85; } }
  // (two that float, met on the water: a canoe and a log, two boats)
  const FLOATS = /\b(?:canoe|kayak|dinghy|boat|rowing boat|motor ?boat|speedboat|punt|raft|yacht|barge|ship|ferry|tanker|tug|log|buoy|driftwood|iceberg|surfboard|pedalo|swimmer|duck|swan|submarine|jet ?ski)$/, BOATS = /\b(?:canoe|kayak|dinghy|boat|motorboat|speedboat|punt|raft|yacht|barge|ship|ferry|tanker|tug|pedalo|submarine|jet ?ski)$/, wet = !on && !afloat && !space && !f.shot && ids.every((n) => FLOATS.test(q[n].noun || '')) && ids.some((n) => BOATS.test(q[n].noun || '')), sea = wet ? 0.42 : 0;
  const deck = on ? DECK[other(on).model || other(on).noun] : 0, shore = afloat ? 0.42 : 0, reachOn = on ? (q.A.L + q.B.L) / 2 : 0;
  // (which is behind: the one that catches the other up)
  const side = !f.apart && !f.shot && v.B(0) > v.A(0) + 1e-9 ? -1 : 1;
  const big = Math.max(...ids.flatMap((n) => [q[n].L, q[n].h])), ice = /\b(ice|icy|frozen|(?<!roller ?)skat(?!eboard|e ?park)\w*(?![^.]*\broller)|curling|puck|penguin|polar bear|snow\w*)\b/.test(W), road = !ice && ids.some((n) => ROAD.test(q[n].noun || '')), lane = !space && !ice && ids.some((n) => /\b(?:bowling (?:ball|pin)|skittle)\b/.test(q[n].noun || '')), small = big < 0.62 && !lane;
  // (a run is as long as the engine's own numbers make it; shown whole where that is a few of their lengths, else shortened)
  const T = Array.from({ length: 81 }, (_, i) => (tMax * i) / 80), all = ids.flatMap((n) => T.map((t) => x0[n](t))), D = Math.max(...all) - Math.min(...all), k = Math.min(1, (small ? 7 : on ? 3.4 : road ? 5.5 : 6.5) * Math.max(big, 0.12) / Math.max(f.shot ? 6 * Math.max(...T.map((t) => Math.abs(f.xA(t)))) : D, 1e-6)), top = small ? 0.92 : 0;
  // (what is fired starts inside what fires it, and is soon out of the picture)
  const hopFrom = on ? Math.max(0, f.tc - Math.min(0.55 * f.tc, ((other(on).L / 2 + 0.5) / Math.max(1e-9, Math.abs(v[on](0) - v[other(on).n](0)) * k)) * 0.9)) : 0, hop = (t) => (on ? clamp((t - hopFrom) / Math.max(1e-9, f.tc - hopFrom), 0, 1) : 0);
  const far = 2.4 * big, high = f.shot ? q.A.h * 0.62 : 0, yOf = (n, t = 0) => { if (kept && n === thrown) return 1.12; if (on && n === on) { const s = hop(t); return shore + (deck - shore) * s + 1.5 * s * (1 - s); } return wet ? sea - Math.min(0.4, q[n].h * (BOATS.test(q[n].noun) ? 0.22 : 0.45)) : n === 'B' ? high : 0; };
  const reach = (n, t) => (kept && n === thrown ? 0.24 : on === n ? -reachOn * hop(t) ** 1.2 : 0), x = { A: (t) => f.xA(clamp(t, 0, tMax)) * k - side * (q.A.L / 2 + reach('A', t)), B: (t) => f.xB(clamp(t, 0, tMax)) * k + (f.shot ? -q.B.L : side * (q.B.L / 2 + reach('B', t))) }, ends = ids.flatMap((n) => T.map((t) => x[n](t)).flatMap((p) => [p - q[n].L / 2, p + q[n].L / 2])).map((p) => (f.shot ? Math.min(p, far) : p)), lo = Math.min(...ends), hi = Math.max(...ends), pad = big * 0.35 + (small ? 0.06 : 0.4);
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1), alike = q.A.noun && q.B.noun && q.A.noun.split(' ').at(-1) === q.B.noun.split(' ').at(-1), twin = q.A.noun && q.A.noun === q.B.noun;
  const bodies = ids.map((n, i) => mover(n, q[n].noun ? cap(q[n].noun.replace(/^dynamics /, '')) + (twin ? ` ${n}` : '') : n, tMax, (t) => ({ x: f.shot ? Math.min(x[n](t), far) : x[n](t), y: top + yOf(n, t) }), (t) => ({ x: v[n](t), y: 0 }), { kg: f.unsaid ? undefined : m[n], second: i === 1, noPath: true, ...(on && n !== on ? { below: true } : {}), size: { lift: q[n].h / 2, r: q[n].L / 2, top: q[n].h } }));
  const fast = Math.max(...[0, tMax].flatMap((t) => ids.map((n) => Math.abs(v[n](t)))), 1e-9), long = Math.max((hi - lo) * 0.2, big * 0.62) + big * 0.3;
  const say = (n, w, t) => { const s = Math.sign(w), len = long * (0.25 + (0.75 * Math.abs(w)) / fast); return { x: f.shot ? Math.min(x[n](t), far * 0.55) : x[n](t), y: top + yOf(n, t) + q[n].h * (n !== on && yOf(n) ? 1.6 : 0.5), z: Math.min(0.6, q[n].h * 0.3), dx: s * len, dy: 0, label: T_`${num(Number(Math.abs(w).toPrecision(3)), 6, { trim: true })} [m s^-1]`, hue: 'vel' }; };
  const box = { xLo: lo - pad, xHi: hi + pad, yLo: top ? top - 0.1 : 0, yHi: top + Math.max(q.A.h, q.B.h) * 1.3 + (small ? 0.12 : 0.5) + (on ? deck : 0) };
  return like('collision', tMax, bodies, {
    backdrop: space ? 'hill' : small || lane ? 'room' : 'field', mood: space ? 'moon' : 'day', ruler: false, ink: space ? { text: '#ffffff', halo: 'rgba(8,12,24,0.85)' } : { text: '#1f1a14', halo: 'rgba(255,251,244,0.94)' }, box, ...((small || lane) && !space ? { room: { x0: lo - 2.2, x1: hi + 2.2 } } : {}),
    cam: { fit: true, frame: 1.16, yaw: 18, pitch: 9, fov: 40, lookY: 0.5, lim: 70 },
    build(c) {
      const { P: K, THREE } = c, mid = (lo + hi) / 2, wide = hi - lo;
      if (space) { const st = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }), 380), M0 = new THREE.Matrix4(), rn = K.rng(23); for (let i = 0; i < 380; i++) { const s = 0.03 + 0.05 * rn(); M0.makeScale(s, s, s); M0.setPosition(mid + (rn() - 0.5) * 110, (rn() - 0.4) * 64, -34 - rn() * 14); st.setMatrixAt(i, M0); } const e = K.mesh(new THREE.SphereGeometry(11, 64, 44), K.matt(0x4a90c4, { roughness: 0.9 }), false); e.position.set(mid + 20, -14, -46); c.add(st, e); }
      else if (lane) {
        // a bowling lane: maple boards the length of it, a gutter each side, the arrows, the pins still standing at the end
        const x0 = lo - 1.6, x1 = hi + 1.9, w = x1 - x0, cx = (x0 + x1) / 2, maple = K.matt(0xd9a764, { roughness: 0.25 }), dark = K.matt(0xb98548, { roughness: 0.3 }), gut = K.matt(0x3a3f46, { roughness: 0.5 }); const bed = K.mesh(new THREE.PlaneGeometry(w, 1.06).rotateX(-Math.PI / 2), maple, false); bed.position.set(cx, 0.012, 0); bed.receiveShadow = true; c.add(bed);
        for (let i = 1; i < 14; i++) { const l = K.mesh(new THREE.PlaneGeometry(w, 0.006).rotateX(-Math.PI / 2), dark, false); l.position.set(cx, 0.014, -0.53 + i * 0.0757); c.add(l); } for (const s of [-1, 1]) { const g = K.mesh(new THREE.PlaneGeometry(w, 0.22).rotateX(-Math.PI / 2), gut, false), e = K.rounded(w, 0.05, 0.05, 0.015, dark); g.position.set(cx, 0.011, s * 0.64); e.position.set(cx, 0.025, s * 0.775); c.add(g, e); }
        for (let i = -3; i <= 3; i++) { const a = K.mesh(new THREE.ConeGeometry(0.03, 0.12, 3), dark, false); a.rotation.z = -Math.PI / 2; a.scale.z = 0.05; a.rotation.order = 'ZXY'; a.position.set(x0 + 0.5 + 0.1 * (3 - Math.abs(i)), 0.016, i * 0.15); c.add(a); }
      } else if (small) {
        c.add(K.bench(lo - 0.7, hi + 0.7, top, 0.8));
        if (twin && /^dynamics /.test(q.A.noun)) { const tr = K.rounded(wide + 0.9, 0.012, 0.24, 0.004, K.M.satin); tr.position.set(mid, top - 0.004, 0); c.add(tr); for (const s of [-1, 1]) { const e = K.rounded(0.03, 0.07, 0.24, 0.006, K.matt(0x2b2f36)); e.position.set(mid + s * (wide / 2 + 0.44), top + 0.03, 0); c.add(e); } }
      }
      else {
        c.add(K.country(mid, Math.max(24, wide * 1.6), { back: ice ? 18 + big * 2 : 15, trees: 30, seed: 9 }));
        if (road) c.add(K.road(mid - 200, mid + 200, 10));
        if (afloat) {
          // the water it lies on, and the jetty they run along to it
          const wt = K.mesh(new THREE.PlaneGeometry(wide * 3 + 60, 15).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x3a86a3, roughness: 0.16, clearcoat: 1 }), false); wt.position.set(mid, 0.1, 1.2); wt.receiveShadow = true; c.add(wt);
          const b = other(on), end = x[b.n](0) - side * (b.L / 2 + 0.25) * (on === 'A' ? 1 : -1), dir = on === 'A' ? -side : side, len = Math.abs(end - x[on](0)) + 5, jt = K.rounded(len, 0.09, 1.7, 0.01, K.M.oak); jt.position.set(end + (dir * len) / 2, shore - 0.045, 0); c.add(jt);
          for (let i = 0; i <= Math.floor(len / 1.8); i++) for (const z of [-0.78, 0.78]) { const p = K.rounded(0.14, 0.62, 0.14, 0.02, K.M.darkWood); p.position.set(end + dir * (0.2 + i * 1.8), 0.3, z); c.add(p); }
        }
        if (wet) { const wt = K.mesh(new THREE.PlaneGeometry(wide * 4 + 90, 26).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x3a86a3, roughness: 0.16, clearcoat: 1 }), false); wt.position.set(mid, sea, 4); wt.receiveShadow = true; c.add(wt); }
        if (ice) {
          // a frozen pond: a snowy bank round it, the ice inside, and the scratches of skates across it
          const rx = wide * 0.75 + 5, rz = Math.max(5.5, big * 2.4), disc = (r, y, mt) => { const d = K.mesh(new THREE.CircleGeometry(1, 72).rotateX(-Math.PI / 2), mt, false); d.scale.set(rx * r, 1, rz * r); d.position.set(mid, y, 0); d.receiveShadow = true; c.add(d); };
          disc(/\b(polar|penguin|arctic|antarctic|snow\w*)\b/.test(W) ? 40 : 1.12, 0.004, K.matt(0xf3f7fa, { roughness: 1 })); disc(1, 0.008, new THREE.MeshPhysicalMaterial({ color: 0x86b9d2, roughness: 0.16, clearcoat: 0.9, clearcoatRoughness: 0.1 }));
          const ln = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false });
          for (let i = 0; i < 26; i++) { const a = Math.sin(i * 12.9898) * 43758.5453, u = a - Math.floor(a), b = Math.sin(i * 78.233) * 12543.123, w = b - Math.floor(b), l = K.mesh(new THREE.PlaneGeometry(0.8 + 2.4 * u, 0.018).rotateX(-Math.PI / 2), ln, false); l.position.set(mid + (u - 0.5) * rx * 1.3, 0.012, (w - 0.5) * rz * 1.25); l.rotation.y = (w - 0.5) * 1.1; c.add(l); }
        }
      }
      for (const [i, n] of ids.entries()) {
        const o = q[n], fg = o.noun ? who.figure(c, o.model || o.noun, { kg: m[n], second: i === 1 }) : null, g = new THREE.Group(), b = fg ? fg.o : K.block(o.L, o.h, o.L, 'wood'); g.add(b); c.add(g);
        if (o.fit) b.scale.set(b.scale.x * o.fit[0], b.scale.y * o.fit[1], b.scale.z * o.fit[2]); if (i && fg && alike && !fg.spin) who.turned(THREE, b);   // (two alike: told apart by their colours)
        // which way it faces: the way it sets off; at rest, a vehicle has its back to what is coming, anything alive looks at it
        if (fg?.step) { const bx = new THREE.Box3().setFromObject(b); b.position.x -= (bx.min.x + bx.max.x) / 2; }   // (an animal is as long as its nose)
        const u0 = v[n](0), dir = Math.abs(u0) > 1e-9 ? Math.sign(u0) : f.apart ? (f.shot || i === 0 || fg?.step ? 1 : -1) : ROAD.test(o.noun || '') || i === 0 ? 1 : -1, live = !!(fg?.person || fg?.step);
        if (!fg?.person) b.rotation.y = dir < 0 ? Math.PI : 0;
        const round = fg?.ball || /\b(ball|marble|coconut|melon|watermelon|orange|apple|pumpkin|cabbage|grapefruit|snowball|bead|conker)\b/.test(o.noun || ''); if (round) { const bx = new THREE.Box3().setFromObject(b); b.position.y -= (bx.min.y + bx.max.y) / 2; o.h = Math.max(o.h, bx.max.y - bx.min.y); g.position.y = o.h / 2; }   // (rolled about its own middle, stood on what is under it)
        c.live((t, done, now) => {
          const p = x[n](t), moved = p - x[n](0), w = v[n](t), going = t > 0 && t < tMax && Math.abs(w) > 1e-9; g.position.set(p, top + yOf(n, t) + (round ? o.h / 2 : 0), 0); if (f.shot && i) g.visible = t > f.tc;
          if (round) g.rotation.z = -moved / (o.h / 2); else if (fg?.spin) fg.spin(moved * dir); else fg?.roll?.(moved * dir);
          if (live && !fg.person) fg.step?.(ice ? 0 : n === on && t > hopFrom ? x[n](hopFrom) - x[n](0) : moved);
          if (fg?.person) { b.rotation.y = (kept ? (n === 'A' ? side : -side) : Math.abs(w) > 1e-9 && !f.apart ? Math.sign(w) : dir) < 0 ? Math.PI : 0; const skates = kept && /skat|blad/.test(W); const hold = (f.coalesce && t > f.tc) || (f.apart && Math.abs(t - f.tc) < 0.5); fg.live(n === on && t > hopFrom ? { act: 'stand', now, pose: { lean: 0.12, sN: 0.8, sF: -0.7, eN: 0.35, eF: 0.35, hN: 0.42, hF: -0.24, kN: 0.5, kF: 0.4 } } : going && !ice && !space && !f.apart && !skates ? { act: 'run', dist: (Math.abs(moved) / o.h) * 0.55, now } : { act: 'stand', now, pose: { lean: going ? 0.16 : 0, sN: kept ? 1.35 : hold && (i === 0 || f.apart) ? 1.3 : going ? 0.5 : 0.1, sF: kept ? 1.35 : hold && (i === 0 || f.apart) ? 1.3 : going ? -0.4 : -0.1, eN: 0.3, eF: 0.3, aN: 0.12, aF: 0.12, hN: going ? 0.28 : 0.08, hF: going ? -0.2 : -0.08, kN: 0.2, kF: 0.2 } }); }
          else fg?.live?.({ now });
        });
      }
    },
    // each one's own velocity over it, the same length for the same speed
    forces: (t) => {
      if (f.coalesce && t > f.tc) { const w = v.B(t), n = on ? other(on).n : w >= 0 ? 'B' : 'A'; return Math.abs(w) < 1e-9 ? [] : [say(n, w, t)]; }
      return ids.filter((n) => Math.abs(v[n](t)) > 1e-9).map((n) => say(n, v[n](t), t));
    },
  });
}
