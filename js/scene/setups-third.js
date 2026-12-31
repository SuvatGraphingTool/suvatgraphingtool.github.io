// setups-third.js — still more standard arrangements read straight from the words (js/scene/setups.js says what they are
// for, js/scene/setups-more.js the shape of each): two that collide and part.
//
// Each is whole: its equations, the words it must and must not have, how its numbers are read, and what is drawn. Every
// number must find its place, or the question is somebody else's.

const fin = (x) => typeof x === 'number' && Number.isFinite(x);
const E = (says, vars, f, what, roots) => ({ says, vars, f, what, ...(roots ? { roots } : {}) });
const F = (of, sym, dir, kind = 'force') => ({ of, sym, kind, dir });
const at = (t, re) => [...t.matchAll(re)].map((m) => m.index);

/** where in the words each speed belongs: before or after the collision, and to which of the two */
const AFTER = /\b(?:after|afterwards|rebounds?|bounces? back|then moves?|moves? (?:off|back)|moves? on|continues?|leaves?|goes on|recoils?)\b/;
const STILL = /\bat rest\b|\bstationary\b|\bstanding still\b|\bnot moving\b|\binitially still\b/;
const TOWARDS = /\bopposite\b|\btowards (?:each other|it|him|her|the first)\b|\bhead-?on\b|\bother way\b|\bcoming the other\b|\btowards one another\b/;
const SAME = /\bsame (?:direction|way|line|straight line)\b|\bcatches up\b|\bovertakes?\b|\bahead of\b|\bin front\b|\bfrom behind\b/;

export const THIRD = {
  collide: { what: 'm1 at u1 and m2 at u2 (right positive) collide and part at v1 and v2; e the coefficient of restitution', letters: { m1: ['kg'], m2: ['kg'], u1: ['m s^-1', 'speed before'], u2: ['m s^-1', 'speed before'], v1: ['m s^-1', 'speed after'], v2: ['m s^-1', 'speed after'], e: ['', 'coefficient of restitution'], I: ['N s', 'impulse'] }, eqs: [
    E('m_1 u_1 + m_2 u_2 = m_1 v_1 + m_2 v_2', ['m1', 'u1', 'm2', 'u2', 'v1', 'v2'], (q) => q.m1 * q.u1 + q.m2 * q.u2 - q.m1 * q.v1 - q.m2 * q.v2, 'momentum is conserved'),
    E('v_2 - v_1 = e(u_1 - u_2)', ['v2', 'v1', 'e', 'u1', 'u2'], (q) => q.v2 - q.v1 - q.e * (q.u1 - q.u2), 'Newton’s law of restitution'),
    E('I = m_2(v_2 - u_2)', ['I', 'm2', 'v2', 'u2'], (q) => q.I - q.m2 * (q.v2 - q.u2), 'the momentum the second gains')],
  has: /\b(?:collid\w*|collision|hits?|strikes?|knocks? into|bumps? into|runs? into|crashes? into|slides? into|impact)\b/, not: /\b(?:sticks?|stuck|coalesce\w*|couples?|coupled|join\w*|together|embed\w*|wall|ground|floor|vertical\w*|height|heights|friction|slope|third|string|rope|circle|average force|contact for|\bthen strikes\b|perpendicular|angle|vectors?|bat|racket|racquet|club)\b|\bi\b.*\bj\b/,
    read: ({ q, t, raw }) => {
      if (q.count('mass') !== 2) return null; const M = at(t, /\d[\d.,]*\s*(?:kg|kilograms?|g|grams?|tonnes?)\b/g), V = at(t, /\d[\d.]*\s*(?:m\s*\/\s*s|m\s*s\s*(?:\^?-1|⁻¹)|km\s*\/\s*h|mph)/g), m1 = q.take('mass'), m2 = q.take('mass'), e = q.take(null, /restitution/), hit = t.search(/\b(?:collid\w*|collision|hits?|strikes?|knocks? into|bumps? into|runs? into|crashes? into|slides? into|impact)\b/);
      // (called by a letter: "particle A of mass 2 kg", "P and Q have masses …")
      const by = (i) => raw.slice(Math.max(0, i - 40), i).match(/\b(?:[B-Z]|A(?= (?:of|has|with|and|is)\b|,))(?![\w’'])/g)?.at(-1), pair = /\b([A-Z]) and ([A-Z])\b(?:[^.]|[.](?=[0-9]))*\bmass(?:es)?\b/.exec(raw), l0 = pair ? pair[1] : by(M[0]), l1 = pair ? pair[2] : by(M[1]);
      const speeds = V.map((i) => ({ i, v: q.take('speed') })), rest = STILL.test(t);
      // a speed after the word that says "after" is one after the collision; the rest are before it
      const cut = (() => { const w = /[.;,]\s*(?:immediately |just )?after (?:the|their|this) (?:collision|impact)/.exec(t); if (w) return w.index; const m = /[.;,]\s*(?:immediately |just )?(?:after|as a result|following)|\b(?:rebounds?|bounces? back|then moves?|moves? off|recoils?|carries on|continues?|goes on|keeps (?:going|moving|rolling)|slows (?:down )?to)\b/.exec(t.slice(Math.max(0, hit))); return m ? Math.max(0, hit) + m.index : Infinity; })();
      const pre = speeds.filter((s) => s.i < cut), post = speeds.filter((s) => s.i >= cut); if (!pre.length || pre.length > 2 || post.length > 1) return null;
      let u1 = pre[0].v, u2, one = m1, two = m2;
      if (pre.length === 1) { if (!rest) return null; const r = t.search(STILL), near = (l0 && l1 && l0 !== l1 ? { [l0]: 0, [l1]: 1 }[raw.slice(Math.max(0, r - 26), r).match(/\b[A-Z]\b/g)?.at(-1)] : undefined) ?? (Math.abs(M[0] - r) < Math.abs(M[1] - r) && r < pre[0].i ? 0 : 1); if (near === 0) { one = m2; two = m1; } u2 = 0; }
      else { if (!TOWARDS.test(t) && !SAME.test(t)) return null; u2 = (TOWARDS.test(t) ? -1 : 1) * pre[1].v; }
      const given = { m1: one, m2: two, u1, u2, e };
      if (post.length) {
        // whose is it: the thing named just before it — a name said with one of the masses, or first, second, A, B
        const dot = t.lastIndexOf('. ', cut), said = t.slice(dot > hit ? dot : cut, post[0].i), nameOf = (i) => (t.slice(Math.max(0, i - 60), i).replace(/\b(?:of|with|has|a|the|and|its)\b|\bmass(?:es)?\b/g, ' ').match(/[a-z]+/g) || []).slice(-2), n0 = nameOf(M[0]), n1 = nameOf(M[1]), last = (ns) => Math.max(-1, ...ns.filter((w) => w.length > 2 || /^[abpq]$/.test(w)).map((w) => said.search(new RegExp(`\\b${w}\\b`))));
        let who = null; const same = n0.at(-1) === n1.at(-1);
        const tells = (l) => (l ? raw.slice(cut, post[0].i).search(new RegExp(`\\b${l}(?= (?:moves?|has|is|continues?|goes|travels?|rebounds?|leaves?|now)\\b)`)) : -1);
        if (l0 && l1 && l0 !== l1 && (tells(l0) >= 0) !== (tells(l1) >= 0)) who = tells(l0) >= 0 ? 0 : 1; else if (/\bsecond\b/.test(said)) who = 1; else if (/\bfirst\b/.test(said)) who = 0; else { const a = last(same ? n0.slice(0, -1) : n0), b = last(same ? n1.slice(0, -1) : n1); if (a >= 0 && b < 0) who = 0; else if (b >= 0 && a < 0) who = 1; else if (/\b(?:rebounds?|bounces? back|recoils?)\b/.test(said)) who = 0; }
        if (who == null) return null; if (one === m2 && two === m1 && m1 !== m2) who = 1 - who;
        const back = /\b(?:rebounds?|bounces? back|(?:moves?|travels?|goes|is moving|is travelling) (?:straight )?back(?:wards)?|recoils?|opposite direction|reversed?)\b/.test(t.slice(cut)); given[who ? 'v2' : 'v1'] = (back && !who ? -1 : 1) * post[0].v;
      } else if (!fin(e)) {
        // (it stops where it hit, and the other goes on)
        if (!/\b(?:and|then|which|it|[ap]|first(?: [a-z]+)?) (?:immediately |then )?(?:stops|comes to rest|is brought to rest|is stationary|is at rest|stops dead)\b/.test(t.slice(hit)) || u2 !== 0) return null; given.v1 = 0;
      }
      const asks = [!fin(given.v1) && (fin(e) || !post.length || !fin(given.v1)) && 'v1', !fin(given.v2) && 'v2', !fin(e) && /restitution/.test(t) && 'e', /impulse/.test(t) && 'I'].filter(Boolean);
      return { given, asks, of: { m1: 'A', m2: 'B' }, things: [['A', 'particle', 'floor'], ['B', 'particle', 'floor']], arrows: [F('A', 'u1', 'right', 'velocity'), ...(u2 ? [F('B', 'u2', u2 > 0 ? 'right' : 'left', 'velocity')] : [])] };
    } },
};
