// setups-break.js — sentences where something breaks: a stone through a window, a car through a wall, a wrecking ball, a
// rocket that goes off at the top, a head-on crash. Read by rule, no model asked. What breaks, and when, is said in the scene
// (scene.panes, thing.bursts, thing.breaks, scene.crash — js/scene/breaking.js); the motion is the engine's, as in any scene.
// Strict: a number here that no rule has a place for, and the sentence is left for the other readers.

const sin = (d) => Math.sin((d * Math.PI) / 180), N = '(\\d+(?:\\.\\d+)?)';
const VEHICLE = /\b(?:car|van|lorry|truck|bus|taxi|train|tram|tractor|tank|motorbike|motorcycle|ambulance|fire engine|bulldozer|jeep)\b/;
const BREAK = /\b(?:shatter|smash|break|broke|crash|demolish|knock|burst|plough|destroy)\w*|\bthrough\b/;
const TYPICAL = { football: 15, 'cricket ball': 20, 'tennis ball': 20, 'golf ball': 30, baseball: 25, arrow: 40, bullet: 300, brick: 8, snowball: 12, ball: 12, stone: 12, rock: 10, pebble: 14, car: 15, van: 15, lorry: 12, truck: 12, bus: 12, train: 20, tractor: 6, tank: 8, motorbike: 15, motorcycle: 15 };
const TALL = { car: 1.5, taxi: 1.5, jeep: 1.8, van: 2.2, lorry: 3.3, truck: 3.3, bus: 3, train: 3.6, tram: 3.2, tractor: 2.4, tank: 2.3 };
const fill = (path, value, unit, word, text) => ({ path, value, unit, word, text });

/** the numbers of a sentence, each in its place; `left` is true if one has no place */
function numbers(t0) {
  let t = t0; const take = (re) => { const m = re.exec(t); if (!m) return null; t = t.replace(m[0], ' '); return +m[1]; }, q = {};
  q.a = take(new RegExp(`${N} ?(?:m ?/ ?s ?(?:\\^ ?2|²)|m ?s ?(?:\\^ ?-2|⁻²))`)); q.v = take(new RegExp(`${N} ?(?:m ?/ ?s|m ?s ?(?:\\^ ?-1|⁻¹)|metres per second)`));
  q.angle = take(new RegExp(`${N} ?(?:°|degrees?)`)); q.h = take(new RegExp(`(?:height of|from) ${N} ?m\\b(?! away)(?: up| high| above the ground)?`)) ?? take(new RegExp(`${N} ?m (?:up|above|high)\\b`));
  q.d = take(new RegExp(`${N} ?(?:m|metres?)\\b(?: away| from| in front| ahead| to)?`)); q.t = take(new RegExp(`${N} ?(?:s|seconds?)\\b`)); q.left = /\d/.test(t); return q;
}
const wants = (t) => { const ask = (/(?:how|what|find|calculate|work out)\b.*$/.exec(t) || [''])[0]; if (!ask) return ['time', 'speed']; const w = [/how long|\btime\b|\bwhen\b/.test(ask) && 'time', /how fast|speed|velocity/.test(ask) && 'speed', /how high|height/.test(ask) && 'height'].filter(Boolean); return w.length ? w : null; };
/** what is moving: the thing thrown, or the thing that does it */
function mover(t) {
  const thrown = /\b(?:throws?|kicks?|hits?|fires?|shoots?|hurls?|launch(?:es)?|putt?s|drives?) (?:a|an|the|his|her|their) ((?:[a-z-]+ ){0,2}?[a-z-]+) (?:at|through|into|straight)\b/.exec(t)?.[1]; if (thrown && !/^(?:window|wall|glass)/.test(thrown)) return thrown;
  return /(?:^|\b)(?:a|an|the|my) ((?:[a-z-]+ ){0,2}?[a-z-]+?)(?: (?:is|was|gets?))? (?:thrown|kicked|hit|hits|fired|launched|shot|hurled|flies|flying|goes|going|drives|driving|driven|crash\w*|smash\w*|breaks?|broke|travel\w*|moving|moves|ploughs?|knocks?|demolish\w*|shatters?|swings?|swinging)\b/.exec(t)?.[1] || null;
}

/** a window or a wall gone through */
function pane(t) {
  const w = /\b(french window|patio door|glass door|glass wall|brick wall|garden wall|stone wall|sheet of (?:glass|ice)|pane of glass|greenhouse|window ?pane|window|wall)\b/.exec(t)?.[1]; if (!w || !BREAK.test(t) || /\b(?:bounc|rebound|from a window|out of (?:a|the|his|her) window|off (?:a|the) wall|does ?n[o']t|friction|force|energy|impulse|momentum|mass|kg|passes|past)/.test(t)) return null;
  const who = mover(t); if (!who || /\b(?:window|wall|glass|vase|plate)\b/.test(who)) return null;
  const q = numbers(t), asks = wants(t); if (q.left || !asks || q.a != null || q.t != null) return null;
  const wall = /wall/.test(w) && !/glass/.test(w), is = wall ? 'brick wall' : w, one = who.split(' ').at(-1);
  if (/wrecking|demolition/.test(who)) return wrecking(q, who, wall ? 'brick wall' : is, asks);
  const wheels = VEHICLE.test(who), v = q.v ?? TYPICAL[who] ?? TYPICAL[one] ?? (wheels ? 13 : 12), D = q.d ?? (wheels ? 30 : 5), fills = [];
  if (!(v > 0) || !(D > 0) || (wall && !wheels && !/\b(?:smash|break|broke|crash|demolish|knock|through)/.test(t))) return null;
  const id = one, S = { course: [{ piece: 'ground', is: wheels ? /train|tram/.test(who) ? 'railway' : 'road' : 'grass' }], asks: asks.map((k) => ({ q: k, thing: id, at: { distance: D } })), panes: [{ is, at: D, by: id, big: wheels ? TALL[one] || 1.6 : 0.2, wheels }], took: [`the ${is} is drawn giving way, and the ${one} going on through at the speed it had: how much it is slowed is not worked out`], fills };
  if (q.d == null) fills.push(fill('panes[0].at', D, 'm', `the ${is} is`, `the ${is} is ${D} m away (not given)`));
  if (wheels) { S.things = [{ id, is: who, start: { at: 'ground.start' }, moves: { speed: v, until: +(D / v + 1.6).toFixed(3) } }]; if (q.v == null) fills.push(fill('things[0].moves.speed', v, 'm/s', 'its speed', `the ${one} goes at ${v} m/s (not given)`)); if (q.h != null || q.angle != null) return null; return { setup: 'through_wall', scene: S }; }
  // thrown: level where that reaches it, else at the angle that brings it there at the height it left
  const up = q.angle != null ? (/below/.test(t) ? -q.angle : q.angle) : null; let th = up ?? 0; const fall = (a) => { const T = D / (v * Math.cos((a * Math.PI) / 180)); return 4.9 * T * T - v * sin(a) * T; };
  let h = q.h ?? 1.6; if (up == null && !/horizontal/.test(t) && h - fall(0) < 0.7) { const s = (9.8 * D) / (v * v); if (s > 0.94) return null; th = +((Math.asin(s) * 90) / Math.PI).toFixed(1); }
  if (q.h == null && h - fall(th) < 0.7) h = +(fall(th) + 1.2).toFixed(1); if (h - fall(th) < 0.15 || h - fall(th) > 12) return null;
  S.things = [{ id, is: who, start: { at: 'ground.start', height: h }, launch: { speed: v, angle: th } }];
  if (q.v == null) fills.push(fill('things[0].launch.speed', v, 'm/s', 'its speed', `the ${one} is thrown at ${v} m/s (not given)`)); if (q.h == null) fills.push(fill('things[0].start.height', h, 'm', 'thrown from a height of', `it leaves the hand ${h} m up (not given)`)); if (up == null && !/horizontal/.test(t)) fills.push(fill('things[0].launch.angle', th, '°', 'thrown above the level at', `it is thrown ${th ? `at ${th}° above the horizontal` : 'horizontally'} (not given)`));
  return { setup: 'through_window', scene: S };
}
/** a wrecking ball, swung on its cable into a wall standing at its lowest point */
function wrecking(q, who, is, asks) {
  const L = q.d ?? 8, th = q.angle ?? 45, fills = []; if (!(L > 1 && L < 40) || !(th > 5 && th <= 80) || q.v != null || q.h != null) return null;
  if (q.d == null) fills.push(fill('links[0].length', L, 'm', 'the cable is', `the cable is ${L} m long (not given)`)); if (q.angle == null) fills.push(fill('links[0].angle', -th, '°', 'pulled back to', `it is let go with the cable at ${th}° to the vertical (not given)`));
  return { setup: 'wrecking_ball', scene: { course: [{ piece: 'ground', is: 'concrete' }], links: [{ id: 'cable', is: 'string', length: L, holds: 'ball', from: { air: L + 1.5 }, angle: -th }], things: [{ id: 'ball', is: 'wrecking ball', start: { hangs: 'cable' }, story: [{ do: 'swing', on: 'cable', until: 'bottom' }, { do: 'swing', on: 'cable', until: 'turn' }] }], asks: asks.filter((k) => k !== 'height').map((k) => ({ q: k, thing: 'ball', at: 'bottom' })), panes: [{ is, at: 0, by: 'ball', big: 1.4 }], took: [`the ${is} stands at the lowest point of the swing, and is drawn giving way: how much it slows the ball is not worked out`], fills } };
}

/** something that goes off: at the top of its flight, after a time, or as it lands */
function goesOff(t) {
  if (!/\b(?:explod|blows? up|goes off|detonat|bursts?\b|pops?\b)/.test(t) || /\b(?:mass|kg|fragments?|pieces|momentum|energy|force|tyre|pipe|dam)\b/.test(t)) return null;
  const who = /\b(firework rocket|firework|rocket|missile|shell|bomb|grenade|(?:party |toy |helium |red |blue )?balloon)\b/.exec(t)?.[1]; if (!who) return null;
  const q = numbers(t), asks = wants(t); if (q.left || !asks || q.a != null) return null; const pop = /balloon/.test(who), is = who === 'balloon' ? 'party balloon' : who, id = who.split(' ').at(-1), fills = [];
  const S = { course: [{ piece: 'ground', is: 'grass' }], fills };
  if (pop) {
    const v = q.v ?? 1, T = q.t ?? (q.h ? q.h / v : 3), h = 1.5; if (q.d != null || q.angle != null || !(T > 0.3 && T < 60)) return null;
    S.things = [{ id, is, start: { air: h }, moves: { dir: 'up', speed: v, distance: +(v * T).toFixed(6) }, bursts: T, breaks: 'pop' }]; S.asks = [{ q: 'height', thing: id, at: { time: T } }]; if (q.v == null) fills.push(fill('things[0].moves.speed', v, 'm/s', 'it rises at', `the balloon rises at a steady ${v} m/s (not given)`)); S.took = [`it is let go ${h} m up${q.t == null && q.h == null ? ` and pops after ${T} s` : ''} (not given)`];
    return { setup: 'pops', scene: S };
  }
  const lands = /\b(?:hits? the ground|lands?|on impact|when it hits|reaches the ground)\b/.test(t), top = /\b(?:highest point|top|peak|maximum height|mid-?air)\b/.test(t); if (!lands && !top && q.t == null) return null;
  if (lands && (q.v == null || /\b(?:dropped|falls|let go|released)\b/.test(t))) { const h = q.h ?? q.d ?? 50; if (q.angle != null || q.t != null || q.v != null) return null; if (q.h == null && q.d == null) fills.push(fill('things[0].start.height', h, 'm', 'it falls from', `it falls from ${h} m up (not given)`)); S.things = [{ id, is, start: { at: 'ground.start', height: h }, launch: { speed: 0, dir: 'down' }, breaks: 'burst' }]; S.asks = ['time', 'speed'].filter((k) => asks.includes(k)).map((k) => ({ q: k, thing: id, at: 'lands' })); return S.asks.length ? { setup: 'goes_off', scene: S } : null; }
  const v = q.v ?? 20, a = q.angle ?? 90; if (q.h != null || q.d != null) return null; if (q.v == null) fills.push(fill('things[0].launch.speed', v, 'm/s', 'it leaves at', `the ${id} leaves the ground at ${v} m/s (not given)`));
  const T = (v * sin(a)) / 9.8; if (q.t != null && q.t >= 2 * T) return null;
  S.things = [{ id, is, start: { at: 'ground.start' }, launch: { speed: v, angle: a }, ...(lands ? { breaks: 'burst' } : { bursts: q.t ?? 'top' }) }];
  S.asks = lands ? [{ q: 'time', thing: id, at: 'lands' }] : q.t != null ? [{ q: 'height', thing: id, at: { time: q.t } }] : [{ q: 'height', thing: id, at: 'top' }, { q: 'time', thing: id, at: 'top' }].filter((k) => asks.includes(k.q) || (!/how|what|find/.test(t) || asks.includes('speed')))
    .filter((k) => k.q !== 'time' || !/how high/.test(t) || /how long|what time|when (?:does|will|is)|time (?:does|to|taken)/.test(t)); if (!lands) S.took = ['its motor is taken to have burnt out as it leaves: after that only gravity acts'];
  return { setup: 'goes_off', scene: S };
}

/** a rocket under power, a plane cruising: said in one line, and no other rule's */
function underWay(t) {
  const q = numbers(t); if (q.left) return null; const up = /^(?:a|the) (?:space |toy |model )?(rocket|missile|firework)\b.*\b(?:accelerat|rises|takes off|climbs)/.exec(t)?.[1];
  if (up && q.a > 0 && q.t > 0 && q.v == null && q.h == null && q.d == null && q.angle == null && /\bhow (?:high|fast)\b/.test(t) && !/then|burn|runs out|cuts|fuel/.test(t.replace(/is it then/, ''))) return { setup: 'rocket_up', scene: { course: [{ piece: 'ground', is: 'grass' }], things: [{ id: up, is: up, start: { at: 'ground.start' }, moves: { dir: 'up', speed: 0, accel: q.a, time: q.t } }], asks: [/how high/.test(t) && { q: 'height', thing: up, at: { time: q.t } }, { q: 'speed', thing: up, at: { time: q.t } }].filter(Boolean) } };
  const fly = /^(?:a|the) (plane|aeroplane|airplane|jet|helicopter|drone)\b.*\b(?:flies|flying|cruis)/.exec(t)?.[1];
  if (fly && q.v > 0 && q.h > 0 && q.t > 0 && q.a == null && q.d == null && q.angle == null && /how far does it (?:go|fly|travel)/.test(t) && !/drop|climb|releas/.test(t)) return { setup: 'cruise', scene: { course: [{ piece: 'ground', is: 'grass' }], things: [{ id: fly, is: fly, start: { air: q.h }, moves: { speed: q.v, distance: q.v * q.t } }], asks: [{ q: 'distance', thing: fly, at: { time: q.t } }] } };
  return null;
}

/** @returns {{ setup, scene } | null} */
export function breakingFrom(words) {
  const t = String(words || '').toLowerCase().replace(/[’]/g, "'").replace(/−/g, '-').replace(/\s+/g, ' ').trim(); if (t.length < 12 || t.length > 320 || /\([a-c]\)/.test(t)) return null;
  return goesOff(t) || pane(t);
}
/** the same, for what nothing else reads: a rocket under power, a plane cruising */
export const lastly = (words) => underWay(String(words || '').toLowerCase().replace(/−/g, '-').replace(/\s+/g, ' ').trim());
/** two that meet, where the words have them crash: the scene says so, and the picture shows it */
export function crashes(s, words) { if (s?.scene && /\b(?:crash|collid|smash|hits? (?:it|the other))/i.test(words) && (s.scene.asks || []).some((a) => a.at === 'meet')) { s.scene.crash = true; (s.scene.took ||= []).push('they are drawn stopping where they meet: what happens after needs their masses'); } return s; }
