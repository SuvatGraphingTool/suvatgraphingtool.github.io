// launchers3d.js — whoever and whatever sets a thing off, stood where the engine's flight begins and turned the way it goes:
// js/scene/launcher.js says what it is. Nothing here moves what is fired: the bow is loosed, the bat comes round, when it goes.
//
// Fired from the ground, the engine's point is where what is fired sits before it goes (an arrow's nock on the string, a
// round in its breech), so a barrel lies along the way it sets off and what it fires comes out of the far end of it.

import { objectOf } from '../scene/objects.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

export function makeLauncher(X) {
  const { THREE, c, group, byKey, groundAt, objects, plan } = X, suit = /^(?:moon|mars)$/.test(plan?.place || '') || /\bastronaut|\bcosmonaut/.test(plan?.words || '');
  const build = (parts) => objects.build({ parts });
  const person = (live) => { const f = c.person(suit); c.live((t, done, now) => live(f, t, now)); return f; };

  return function launcher({ key, which: kind, hold, name, spec, k = 1 }) {
    const b = byKey[key]; if (!b || !c.person) return;
    if (/^(?:spring|spoon|flick)$/.test(kind)) k = Math.max(k, (b.sizeAt?.(0) || (b.size?.r || 0.02)) / (kind === 'spring' ? 0.041 : 0.03)); if (kind === 'blower') k = Math.max(k, 0.42);   // (as big as what it sends off needs)
    const p = b.pos(b.t0), v = b.vel(b.t0 + 1e-3), way = v.x < 0 ? -1 : 1, a = Math.atan2(v.y, Math.abs(v.x)), gy = groundAt(p.x - way * 0.3), up = p.y - gy, g = group(), H = 1.76;
    g.position.set(p.x, gy, p.z || 0); g.scale.set(k * way, k, k); c.add(g); const y0 = up / k;   // (in here: the ground at 0, the thing at y0, the way it goes +x)
    const swingers = (parts, L, side) => {
      // side on to it, both hands on the grip; the shoulders and what they hold come round as it goes
      const s0 = 0.62, arm = new THREE.Group(), club = build(parts), sh = 0.8 * H, reach = 0.31 * H, need = clamp((sh - y0 - reach * Math.cos(s0)) / Math.max(L, 0.1), -0.98, 0.98), tilt = Math.acos(need), back = reach * Math.sin(s0) + L * Math.sin(tilt);
      const f = person((q, t, now) => { const u = clamp((t - b.t0) / 0.4, 0, 1), e = ease(u), s = s0 + 1.5 * e, tw = 1.25 * e; q.userData.animate?.({ act: 'stand', now, pose: { sN: s, sF: s, aN: -0.12, aF: -0.12, eN: 0.05, eF: 0.05, twist: tw, lean: -0.22 * (1 - e), hN: 0.16, hF: 0.16, kN: 0.26, kF: 0.26, gN: 1.2, gF: 1.2 } }); arm.rotation.y = tw; club.position.set(0, -Math.cos(s) * reach, Math.sin(s) * reach); club.rotation.x = -(tilt + 2.2 * e); });
      f.scale.setScalar(H); f.rotation.y = -Math.PI / 2; f.position.set(-0.05, 0, -back); arm.position.set(-0.05, sh, -back); arm.add(club); g.add(f, arm);
    };
    if (hold === 'swing') {
      const o = objectOf(name === 'golf club' ? 'golf club' : name), LL = o ? Math.max(...o.size) : 0.9;
      // (hung from the hands: a bat's grip is at its top, a racket's at its foot, a lacrosse stick lies along)
      if (!o || name === 'golf club') return swingers([{ s: 'cyl', r: 0.007, h: 0.92, at: [0, -0.46, 0], m: 'steel' }, { s: 'cyl', r: 0.013, h: 0.26, at: [0, -0.06, 0], m: 'black' }, { s: 'box', d: [0.05, 0.05, 0.1], b: 0.015, at: [0, -0.93, 0.04], m: 'iron' }], 0.93, 1);
      const w = group(), m = objects.build(o); if (o.size[0] > o.size[1]) { m.rotation.z = -Math.PI / 2; m.position.y = -LL / 2 + 0.1; } else if (/racket|table/.test(name)) { m.rotation.z = Math.PI; m.position.y = 0.06; } else { m.position.y = -LL + 0.1; } m.rotation.y = /hockey/.test(name) ? Math.PI / 2 : /racket|bat/.test(name) && !/baseball/.test(name) ? Math.PI / 2 : 0; w.add(m);
      const arm = [w]; const s0 = 0.62, sh = 0.8 * H, reach = 0.31 * H, L = LL - 0.08, tilt = Math.acos(clamp((sh - y0 - reach * Math.cos(s0)) / L, -0.98, 0.98)), back = reach * Math.sin(s0) + L * Math.sin(tilt), pivot = new THREE.Group();
      const crouch = sh - reach * Math.cos(s0) - y0 > L ? clamp((sh - reach * Math.cos(s0) - y0 - L) / H, 0, 0.32) : 0;   // (a short bat for a ball on the ground: they get down to it)
      const f = person((q, t, now) => { const e = ease((t - b.t0) / 0.4), s = s0 + 1.5 * e, tw = 1.25 * e, d = crouch * 3.1; q.userData.animate?.({ act: 'stand', now, pose: { sN: s, sF: s, aN: -0.12, aF: -0.12, eN: 0.05, eF: 0.05, twist: tw, lean: -0.22 * (1 - e) - d * 0.12, hN: 0.16 + d, hF: 0.16 + d, kN: 0.26 + 1.9 * d, kF: 0.26 + 1.9 * d, fN: -0.9 * d, fF: -0.9 * d, gN: 1.2, gF: 1.2 } }); pivot.rotation.y = tw; w.position.set(0, -Math.cos(s) * reach, Math.sin(s) * reach); w.rotation.x = -(tilt + 2.2 * e); });
      f.scale.setScalar(H); f.rotation.y = -Math.PI / 2; f.position.set(-0.05, 0, -back); pivot.position.set(-0.05, sh - crouch * H, -back); pivot.add(...arm); g.add(f, pivot); return;
    }
    if (hold === 'serve') {
      // over the head, at full stretch: the racket is in the hand, and comes down and through after it is hit
      const o = objectOf(name) || objectOf('tennis racket'), m = objects.build(o), w = group(m), up = /racket|table/.test(name); m.rotation.z = up ? Math.PI : 0; m.position.y = up ? 0.05 : -Math.max(...o.size) + 0.08; w.scale.setScalar(1 / H);
      const f = person((q, t, now) => { const e = ease((t - b.t0) / 0.45); q.userData.animate?.({ act: 'stand', now, pose: { sN: 3.0 - 2.5 * e, eN: 0.06, aN: 0.02, sF: 0.5 - 0.7 * e, eF: 0.7, aF: 0.3, lean: 0.06 - 0.42 * e, twist: 0.3 * e, hN: -0.12 + 0.3 * e, hF: 0.2 - 0.3 * e, kN: 0.12, kF: 0.12 + 0.3 * e, head: 0.25 - 0.3 * e, gN: 1.2 } }); });
      f.scale.setScalar(H); f.position.set(-0.32, 0, -0.18); if (f.userData.hands?.N) f.userData.hands.N.add(w); g.add(f); return;
    }
    if (hold === 'kick') { const f = person((q, t, now) => q.userData.animate?.({ act: 'kick', u: t - b.t0, aim: a, now })); f.scale.setScalar(H); f.position.set(-0.62, 0, 0.12); g.add(f); return; }

    // what it is fired from, along the way it sets off, its string (its bands) drawn until it goes
    const gun = group(build(spec.parts)); gun.rotation.z = spec.level ? 0.06 : a; g.add(gun);
    // (an arrow is drawn about its middle: its nock is half its length back, and that is where the string is)
    const long = /bow$/.test(kind) ? ((b.long?.L || b.obj?.size[0] || 0) * 0.5) / k : 0; gun.position.set(-Math.cos(a) * long, y0 - Math.sin(a) * long, 0);
    if (spec.drawn) { const d = build(spec.drawn), l = build(spec.loose); gun.add(d, l); c.live((t) => { const gone = t > b.t0 + 1e-4; d.visible = !gone; l.visible = gone; }); }
    if (spec.up) { const s = build(spec.up); s.position.y = Math.max(y0, 0.2); g.add(s); }
    if (spec.foot && kind === 'mortar') { const x = 0.62 * Math.cos(a), y = y0 + 0.62 * Math.sin(a); g.add(build([{ s: 'tube', p: [[x, y, 0.06], [x + 0.32, 0.02, 0.32]], r: 0.018, m: 'steel', mirror: 'z' }, { s: 'cyl', r: 0.24, h: 0.05, at: [-0.05 * Math.cos(a), 0.025, 0], m: 'iron' }])); }
    else if (spec.foot) { const L = spec.size[0], x = L * 0.4 * Math.cos(a), y = y0 + L * 0.4 * Math.sin(a); if (y > 0.03) g.add(build([{ s: 'box', d: [L * 0.16, y, L * 0.22], b: L * 0.02, at: [x, y / 2 - L * 0.05, 0], m: 'wood', c: '#a87a4e' }])); }
    if (hold !== 'aim') return;
    // whoever holds it: stood behind it if it is as high as a shoulder; lying behind it, if it is a gun near the ground; or
    // down on their heels, leaning in as far as it takes for both hands to be on it
    const at = (s, n = 0) => [Math.cos(a) * s - Math.sin(a) * n + gun.position.x, gun.position.y + Math.sin(a) * s + Math.cos(a) * n], low = y0 < 0.75, flat = low && /rifle|crossbow|tube|pistol/.test(kind) && a < 0.75, fore = Math.min(spec.size[0] * 0.55, 0.42), fork = kind === 'sling' ? 0.42 : kind === 'bow' ? 0.62 : fore;
    const f = c.person(suit), wF = new THREE.Vector3(), UA = 0.165 * H, FA = 0.195 * H, holder = group(f); f.scale.setScalar(H); g.add(holder);
    const goF = at(fork, -0.05), goN = at(kind === 'bow' || kind === 'sling' ? 0 : -0.04, -0.05);
    const arm = (sx, sy, [x, y], trunk) => { const dx = x - sx, dy = y - sy, d = clamp(Math.hypot(dx, dy), 0.12, (UA + FA) * 0.999), e = Math.PI - Math.acos(clamp((UA * UA + FA * FA - d * d) / (2 * UA * FA), -1, 1)), in1 = Math.acos(clamp((UA * UA + d * d - FA * FA) / (2 * UA * d), -1, 1)); return { s: Math.atan2(dx, -dy) - in1 - trunk, e }; };
    const poseAt = (lean, sx, sy, kick = 0) => { const tr = (flat ? TILT - 0.1 : lean) + kick, F = arm(sx, sy, goF, tr), N = arm(sx, sy, goN, tr); return { ...(flat ? { hN: 0.05, hF: -0.05, kN: 0.05, kF: 0.05, head: 0.7, lean: -0.1 + kick } : low ? { lean: lean + kick, hN: 1.35, hF: 1.0, kN: 2.15, kF: 1.9, fN: -0.6, fF: -0.6, head: clamp(-lean * 0.6 + a * 0.5, 0, 0.9) } : { lean: lean + kick, hN: 0.2, kN: 0.14, hF: -0.16, kF: 0.08, head: clamp(a * 0.7, -0.4, 0.6) }), sN: N.s, eN: N.e, sF: F.s, eF: F.e, aN: 0.02, aF: -0.1, gN: 1.1, gF: 1.1 }; };
    const TILT = -Math.PI / 2 + 0.16; if (flat) f.rotation.z = TILT;
    // (where the shoulders come out is read off the figure itself — the hand, less the arm that was asked for — and the
    // figure is stood so that its far hand is on the fore grip, its arm all but straight)
    let best = null; const REACH = (UA + FA) * 0.93, tryAt = (lean) => {
      holder.position.set(0, flat ? 0.1 : 0, 0); const probe = { ...poseAt(lean, 0, 1), sN: 0, sF: 0, eN: 0, eF: 0, aN: 0, aF: 0 }; f.userData.animate?.({ act: 'stand', now: 0, pose: probe }); g.updateMatrixWorld(true);
      const hand = f.userData.hands?.F; if (!hand) return;
      const d = g.worldToLocal(hand.getWorldPosition(wF)), T = (flat ? TILT : 0) + lean, sh = [d.x - Math.sin(T) * (UA + FA), d.y + Math.cos(T) * (UA + FA)];
      const dy = goF[1] - sh[1], over = Math.max(0, Math.abs(dy) - REACH * 0.92), dx = Math.sqrt(Math.max(0.02, REACH * REACH - Math.min(dy * dy, REACH * REACH * 0.85)));
      if (!best || over < best.over - 1e-6) best = { over, lean, sx: goF[0] - dx, sy: sh[1], x: goF[0] - dx - sh[0] };
    };
    if (low && !flat) for (let l = -0.2; l > -1.6; l -= 0.1) tryAt(l); else tryAt(flat ? -0.1 : 0.02);
    if (!best) best = { lean: -0.4, sx: -0.2, sy: 0.9, x: -0.4 };
    holder.position.set(best.x, flat ? 0.1 : 0, 0.02);
    c.live((t, done, now) => { const kick = t > b.t0 ? Math.exp(-(t - b.t0) * 7) * 0.1 : 0; f.userData.animate?.({ act: 'stand', now, pose: poseAt(best.lean, best.sx, best.sy, kick) }); });
  };
}
