// A procedural person for the live 3D stage, with joints, and what they do.
//
// One unit tall: feet on y = 0, head at the top, facing +x, centred on z = 0; the stage scales it to a real
// height. suit === false: an athlete in a red top. suit === true: an Apollo astronaut.
//
// It is jointed (hips, waist, chest, neck, shoulders, elbows, wrists, hips, knees, ankles), and the group's
// userData.animate(o) sets every joint for one instant. Everything is a pure function of what it is handed,
// so the stage's clock can be scrubbed backwards and the pose follows:
//
//   o.act   'throw'  wait cocked; at u = 0 the ball goes; follow through; then stand and watch
//           'kick'   wait with the near leg drawn back over a ball on the ground; at u = 0 the foot meets it; the leg
//                    follows through as high as the ball was sent (o.aim), the body leaning back with it, arms out
//           'hold'   an arm out to each side, a thing in each hand, at o.hold (from holdFor below); let go at u = 0,
//                    the hands open and the head goes down after what fell
//           'draw'   a bow at full draw along o.aim, the string hand at the cheek; at u = 0 it is loosed and the string
//                    hand flies back past the ear
//           'jump'   wait crouched; at u = 0 the feet leave; arms up, a tuck at the top, legs down to land;
//                    from o.land (seconds since landing) the knees take it and it stands again
//           'run'    a stride, by o.dist (metres gone, in body heights) so the feet do not slide
//           'stand'  weight shifting, breathing
//   o.u     seconds since the moment the act is about (the throw, the take-off): negative before it
//   o.now   the wall clock in ms, for breathing and fidgeting while nothing happens
//   o.aim   for a throw, the angle above the horizontal the ball goes at (radians)
//   o.vy    for a jump, the vertical velocity now (m/s; its sign is what matters)
//   o.look  where the eyes go, as an angle above the horizontal (radians), or undefined
//   o.slow  1 on the Earth; larger stretches the act out (the Moon)
//   o.grip  how far the fingers are curled (0 open, about 1.2 a fist); each act has its own
//   o.pose  any joints (named as in POSE below) set outright, over what the act has them at
//
// No imports: THREE is handed in. Deterministic. Every mesh casts and receives shadow.

const HALF = Math.PI / 2;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = (x) => { const u = clamp(x, 0, 1); return u * u * (3 - 2 * u); };

// lengths, in body heights
const SHIN = 0.245, THIGH = 0.245, ANKLE = 0.045, UPPER = 0.165, FORE = 0.15;

/* ── poses: joint angles in radians, every one a rotation about z (forward is +) unless named
   lean    the waist: + leans back, − forward          chest   the chest on the waist, the same way
   head    the neck: + looks up                         twist   the chest turned about the spine (y)
   sN sF   the near and far shoulder: 0 hangs, π/2 points forward, π straight up, − behind
   aN aF   how far that arm is out to the side         eN eF   the elbows: + bends the forearm forward
   hN hF   the near and far hip: + the thigh forward    kN kF   the knees: + bends the shin back
   fN fF   the ankles: + points the toes down            gN gF   the fingers: + curls them into the palm
   turn    the head turned on the neck (y): + to the far side
   drop    how much lower than the legs alone put it the pelvis sits (in air poses, 0) */
const BASE = { lean: 0, chest: 0, head: 0, twist: 0, sN: 0.08, sF: -0.06, aN: 0.06, aF: 0.06, eN: 0.18, eF: 0.22, hN: 0.02, hF: -0.02, kN: 0.04, kF: 0.04, fN: 0, fF: 0, gN: 0.45, gF: 0.45, turn: 0 };
const P = (o) => ({ ...BASE, ...o });
const POSE = {
  stand: P({}),
  cocked: P({ lean: 0.12, chest: 0.06, twist: -0.45, head: 0.05, sN: -2.15, aN: 0.25, eN: 1.75, sF: 1.25, aF: 0.12, eF: 0.35, hN: -0.32, kN: 0.32, fN: -0.12, hF: 0.34, kF: 0.18 }),
  release: P({ lean: -0.18, chest: -0.12, twist: 0.25, head: 0.1, eN: 0.15, sF: 0.35, aF: 0.3, eF: 1.1, hN: -0.1, kN: 0.15, hF: 0.28, kF: 0.25 }),
  follow: P({ lean: -0.42, chest: -0.18, twist: 0.5, head: -0.05, sN: 0.35, aN: 0.1, eN: 0.35, sF: -0.55, aF: 0.35, eF: 0.9, hN: 0.18, kN: 0.55, fN: 0.4, hF: 0.38, kF: 0.4 }),
  watch: P({ lean: 0.04, sN: 0.2, eN: 0.5, sF: 0.05, eF: 0.4, hN: 0.06, hF: -0.08, kN: 0.08, kF: 0.06 }),
  crouch: P({ lean: -0.55, chest: -0.1, head: 0.35, sN: -0.95, sF: -0.95, aN: 0.12, aF: 0.12, eN: 0.35, eF: 0.35, hN: 0.95, hF: 0.95, kN: 1.7, kF: 1.7, fN: -0.6, fF: -0.6 }),
  leave: P({ lean: 0.05, head: 0.2, sN: 2.75, sF: 2.75, aN: 0.2, aF: 0.2, eN: 0.25, eF: 0.25, hN: 0.04, hF: -0.04, kN: 0.05, kF: 0.05, fN: 0.75, fF: 0.75 }),
  tuck: P({ lean: -0.1, head: 0.05, sN: 1.9, sF: 1.9, aN: 0.45, aF: 0.45, eN: 0.6, eF: 0.6, hN: 0.75, hF: 0.65, kN: 1.25, kF: 1.15, fN: 0.4, fF: 0.4 }),
  reach: P({ lean: -0.05, head: -0.15, sN: 1.25, sF: 1.25, aN: 0.55, aF: 0.55, eN: 0.35, eF: 0.35, hN: 0.25, hF: 0.18, kN: 0.35, kF: 0.3, fN: 0.15, fF: 0.15 }),
  land: P({ lean: -0.5, head: 0.15, sN: 0.95, sF: 0.95, aN: 0.5, aF: 0.5, eN: 0.6, eF: 0.6, hN: 0.9, hF: 0.9, kN: 1.55, kF: 1.55, fN: -0.55, fF: -0.55 }),
};
const mix = (a, b, u) => { const o = {}; for (const k in BASE) o[k] = a[k] + (b[k] - a[k]) * u; return o; };
/** Along a list of [time, pose] keys, eased between neighbours. */
function along(keys, x) {
  if (x <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (x <= keys[i][0]) return mix(keys[i - 1][1], keys[i][1], ease((x - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])));
  return keys[keys.length - 1][1];
}

// where the shoulders are, in body heights, standing straight (the skeleton below), and an arm's reach to the grip
const SH_Y = 0.82, SH_Z = 0.105, REACH = UPPER + FORE + 0.045;
/** The arm that puts a hand's grip `out` to the side of the body's middle and `y` up (body heights), as straight as it
    can be, and how far in front of the body that hand then is. For 'hold'. (A target out of reach: the arm points at it.) */
export function holdFor(out, y, suit) {
  const lat = Math.max(out - SH_Z * (suit ? 1.35 : 1), 0.001), dy = SH_Y - y, d = Math.min(Math.hypot(lat, dy), REACH * 0.995);
  const s = Math.acos(d / REACH), a = Math.atan2(lat, dy);
  return { s, a, fwd: REACH * Math.sin(s) };
}

/** What the body is doing at this instant. */
function poseOf(o, suit) {
  const now = (o.now || 0) / 1000, s = o.slow || 1, u = o.u ?? 0;
  // the small life in a body that is waiting: breath, and the weight going from foot to foot
  const breath = Math.sin(now * 1.7) * 0.02, sway = Math.sin(now * 0.55) * 0.05;
  const idle = (p) => ({ ...p, chest: p.chest + breath, lean: p.lean + breath * 0.5, hN: p.hN + sway * 0.4, hF: p.hF - sway * 0.4, head: p.head + Math.sin(now * 0.37) * 0.04 });
  let p;
  if (o.act === 'throw') {
    if (u <= 0) p = idle(POSE.cocked);
    else {
      // the arm comes over in a tenth of a second, the ball goes, and the body carries on after it
      const a = o.aim ?? 0.6, rel = { ...POSE.release, sN: HALF + a, head: POSE.release.head + a * 0.4 };
      p = along([[0, POSE.cocked], [0.1, rel], [0.42, POSE.follow], [1.1, POSE.watch]], u);
      if (u > 1.1) p = idle(p);
    }
  } else if (o.act === 'kick') {
    // the near leg is the kicking one; the steeper the ball is sent, the higher the leg follows it and the further back the body leans
    const a = clamp(o.aim ?? 0.6, 0, 1.45);
    const back = P({ lean: 0.04, chest: 0.02, twist: -0.22, head: -0.22, sN: -0.35, aN: 0.55, eN: 0.5, sF: 0.55, aF: 0.75, eF: 0.45, hN: -0.62, kN: 1.35, fN: 0.55, hF: 0.16, kF: 0.3, fF: -0.1 });
    const meet = P({ lean: 0.08 + a * 0.2, chest: 0.02, twist: 0.05, head: -0.1, sN: 0.35, aN: 0.85, eN: 0.4, sF: -0.25, aF: 0.9, eF: 0.4, hN: 0.32 + a * 0.12, kN: 0.22, fN: 0.65, hF: 0.12, kF: 0.32, fF: -0.12 });
    const through = P({ lean: 0.22 + a * 0.42, chest: 0.05 + a * 0.1, twist: 0.28, head: 0.05 + a * 0.45, sN: 0.95, aN: 0.65, eN: 0.35, sF: -0.6, aF: 0.7, eF: 0.45, hN: 0.75 + a * 0.95, kN: 0.12, fN: 0.5, hF: 0.1, kF: 0.38, fF: -0.2 });
    if (u <= 0) p = idle(back);
    else { p = along([[0, meet], [0.05, meet], [0.34, through], [0.6, through], [1.25, POSE.watch]], u); if (u > 1.25) p = idle(p); }
  } else if (o.act === 'hold') {
    const H = o.hold || holdFor(0.3, 0.75, suit), b = 0.012 * Math.sin(now * 1.7);
    const held = P({ lean: -0.02, head: -0.18 + b, sN: H.s, sF: H.s, aN: H.a, aF: H.a, eN: 0.03, eF: 0.03, gN: 1.15, gF: 1.15, hN: 0.05, hF: -0.05, kN: 0.03, kF: 0.03 });
    p = u <= 0 ? held : { ...held, gN: 0.1, gF: 0.1, sN: H.s + 0.03, sF: H.s + 0.03, head: held.head - Math.min(u * 1.2, 0.4) };
  } else if (o.act === 'draw') {
    // stood side on to the target, which is on the far side (the stage turns the body to face the student): the bow
    // arm straight out at o.bow above level, the string drawn to the chin, the head turned to the target along o.aim;
    // loosed at u = 0, the string hand opens and flies back past the ear
    const a = clamp(o.aim ?? 0, -0.6, 1.2), b = clamp(o.bow ?? a, -0.6, 1.2);
    const full = P({ lean: -0.02, head: a * 0.9, turn: HALF, sF: 0.3, aF: HALF + b, eF: 0.04, gF: 1.15,
      sN: 0.7, aN: HALF + 0.06 + b * 0.4, eN: 2.4, gN: 0.8, hN: 0.12, kN: 0.06, hF: -0.12, kF: 0.06 });
    if (u <= 0) p = idle(full);
    else {
      const k = ease(u / 0.12); p = { ...full, eN: full.eN - 1.15 * k, aN: full.aN + 0.1 * k, gN: 0.8 - 0.7 * k };
      if (u > 1.4) p = mix(p, { ...POSE.watch, head: full.head, turn: HALF, aF: 0.6, gF: 1.1 }, ease((u - 1.4) / 0.9));
    }
  } else if (o.act === 'jump') {
    if (u <= 0) p = idle(POSE.crouch);
    else if (o.land != null && o.land >= 0) {
      // the knees take the landing, and it stands up again
      const l = o.land / s;
      p = along([[0, POSE.reach], [0.1, POSE.land], [0.75, POSE.watch], [1.6, POSE.stand]], l);
      if (l > 1.6) p = idle(p);
    } else {
      const up = (o.vy ?? 1) > 0, k = u / s;
      p = up ? along([[0, POSE.crouch], [0.14, POSE.leave], [0.55, POSE.tuck]], k) : mix(POSE.tuck, POSE.reach, ease(clamp(-(o.vy ?? 0) / (suit ? 1.2 : 2.5), 0, 1)));
    }
    if (suit) p = { ...p, aN: p.aN + 0.25, aF: p.aF + 0.25 };
  } else if (o.act === 'walk') {
    // one step in 0.42 of the body's height, a foot always down
    const q = (o.dist || 0) / 0.42 * Math.PI, c = Math.sin(q), up = (v) => Math.max(0, v);
    p = P({ lean: -0.04, head: 0.03, twist: 0.08 * c, hN: 0.36 * c, hF: -0.36 * c, kN: 0.08 + 0.62 * up(Math.sin(q + 1.7)), kF: 0.08 + 0.62 * up(Math.sin(q + 1.7 + Math.PI)), fN: 0.12 * c, fF: -0.12 * c, sN: -0.38 * c, sF: 0.38 * c, eN: 0.35, eF: 0.35, aN: 0.09, aF: 0.09 });
  } else if (o.act === 'sit') {
    // sat down, the legs out in front, a hand either side
    p = P({ lean: -0.1 + breath, head: 0.05, hN: 1.38, hF: 1.42, kN: 0.12, kF: 0.2, fN: 0.1, fF: 0.1, sN: 0.75, sF: 0.75, aN: 0.42, aF: 0.42, eN: 0.35, eF: 0.35 });
  } else if (o.act === 'run') {
    const q = (o.dist || 0) / 0.62 * Math.PI, c = Math.sin(q), up = (v) => Math.max(0, v);
    p = P({ lean: -0.22, head: 0.12, chest: 0.04 * Math.cos(2 * q), twist: 0.18 * c,
      hN: 0.6 * c, hF: -0.6 * c, kN: 0.25 + 1.25 * up(Math.sin(q + 1.7)), kF: 0.25 + 1.25 * up(Math.sin(q + 1.7 + Math.PI)), fN: 0.2 * c, fF: -0.2 * c,
      sN: -0.75 * c, sF: 0.75 * c, eN: 1.45, eF: 1.45, aN: 0.12, aF: 0.12 });
  } else p = idle(POSE.watch);
  if (o.look != null && (o.act !== 'jump' || (o.land ?? -1) > 0.6)) p = { ...p, head: clamp(o.look - p.lean - p.chest, -0.5, 0.75) };
  // o.pose: joints set outright over the act's own (a lean over a well, both hands up for a catch)
  if (o.pose) p = { ...p, ...o.pose };
  return p;
}

export function figure(THREE, suit) {
  const root = new THREE.Group();
  const V2 = (x, y) => new THREE.Vector2(x, y);
  const std = (color, roughness = 0.8, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const own = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
  const joint = (parent, x = 0, y = 0, z = 0) => { const j = new THREE.Group(); j.position.set(x, y, z); parent.add(j); return j; };
  /** A soft segment hanging from a joint: from (0,0,0) down to (0,−L,0), radius r1 at the top and r2 at the bottom. */
  const seg = (j, L, r1, r2, m, sx = 1, sz = 1, y0 = 0) => {
    const pts = [];
    for (let i = 0; i <= 6; i++) { const t = -HALF + (i / 6) * HALF; pts.push(V2(Math.max(0, r2 * Math.cos(t)), -L + r2 * Math.sin(t))); }
    for (let i = 0; i <= 6; i++) { const t = (i / 6) * HALF; pts.push(V2(Math.max(0, r1 * Math.cos(t)), r1 * Math.sin(t))); }
    const mesh = own(new THREE.Mesh(new THREE.LatheGeometry(pts, 18), m)); mesh.scale.set(sx, 1, sz); mesh.position.y = y0; j.add(mesh); return mesh;
  };
  const ball = (j, r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const s = own(new THREE.Mesh(new THREE.SphereGeometry(r, 22, 16), m)); s.position.set(x, y, z); s.scale.set(sx, sy, sz); j.add(s); return s; };
  const box = (j, w, h, d, m, x, y, z) => { const b = own(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)); b.position.set(x, y, z); j.add(b); return b; };
  const ring = (j, r, h, m, y) => { const c = own(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), m)); c.position.y = y; j.add(c); return c; };

  const fat = suit ? 1.35 : 1;
  const look = suit
    ? { skin: std(0xf1f0ea, 0.9), top: std(0xf1f0ea, 0.9), leg: std(0xe9e8e1, 0.9), shoe: std(0x8d9299, 0.75), sole: std(0x3a3d44, 0.88), glove: std(0x8d9299, 0.75), stripe: std(0xc8242b, 0.7) }
    : { skin: std(0xd69a72, 0.62), top: std(0xd6262b, 0.68), leg: std(0x1b2130, 0.8), shoe: std(0xf6f6f3, 0.55), sole: std(0x3b4048, 0.9), glove: std(0xd69a72, 0.62), hair: std(0x2b1b12, 0.85), arm: std(0xd69a72, 0.62), shin: std(0xd69a72, 0.62) };   // (arm, shin: bare, until somebody's sleeves and trousers cover them)

  // ── the skeleton
  const pelvis = joint(root, 0, ANKLE + SHIN + THIGH, 0);
  const waist = joint(pelvis, 0, 0.03, 0);
  const chest = joint(waist, 0, 0.13, 0);
  const neck = joint(chest, 0.01, 0.16, 0);
  const shoulder = { N: joint(chest, 0, 0.125, 0.105 * fat), F: joint(chest, 0, 0.125, -0.105 * fat) };
  const elbow = { N: joint(shoulder.N, 0, -UPPER, 0), F: joint(shoulder.F, 0, -UPPER, 0) };
  const hip = { N: joint(pelvis, 0, 0, 0.056 * fat), F: joint(pelvis, 0, 0, -0.056 * fat) };
  const knee = { N: joint(hip.N, 0, -THIGH, 0), F: joint(hip.F, 0, -THIGH, 0) };
  const ankle = { N: joint(knee.N, 0, -SHIN, 0), F: joint(knee.F, 0, -SHIN, 0) };
  const fingers = {};

  // ── the body on it
  for (const s of ['N', 'F']) {
    seg(hip[s], THIGH, 0.052 * fat, 0.041 * fat, suit ? look.leg : look.shin);
    if (!suit) seg(hip[s], THIGH * 0.55, 0.062, 0.058, look.leg);                 // the leg of the shorts
    seg(knee[s], SHIN, 0.041 * fat, 0.028 * fat, suit ? look.leg : look.shin);
    if (suit) { const b = ring(hip[s], 0.075, 0.03, look.stripe, -THIGH * 0.55); b.rotation.x = 0; }
    ball(ankle[s], 0.05 * fat, look.shoe, 0.035, -0.006, 0, 1.55, 0.7, 0.75);        // trainer, or boot
    box(ankle[s], 0.16 * fat, 0.016 * (suit ? 2 : 1), 0.072 * fat, look.sole, 0.035, -ANKLE + 0.008 * (suit ? 2 : 1), 0);
    seg(shoulder[s], UPPER, 0.037 * fat, 0.031 * fat, suit ? look.top : look.arm);
    if (!suit) seg(shoulder[s], UPPER * 0.5, 0.044, 0.04, look.top);              // short sleeve
    else ring(shoulder[s], 0.058, 0.026, look.stripe, -UPPER * 0.62);
    seg(elbow[s], FORE, 0.031 * fat, 0.023 * fat, suit ? look.top : look.arm);
    const wrist = joint(elbow[s], 0, -FORE, 0);
    // the hand: a palm, the fingers from the knuckles (curled by the pose's g), and a thumb on the front of it
    seg(wrist, 0.042, 0.022 * fat, 0.024 * fat, look.glove, 1.2, 0.62);                 // palm
    const kn = joint(wrist, 0, -0.04, 0); fingers[s] = kn;
    seg(kn, 0.036, 0.021 * fat, 0.014 * fat, look.glove, 1.25, 0.55);                   // the four fingers together
    const th = joint(wrist, 0.016 * fat, -0.012, 0); th.rotation.z = 0.75; seg(th, 0.03, 0.011 * fat, 0.009 * fat, look.glove);   // thumb
  }
  seg(pelvis, 0.06, 0.082 * fat, 0.08 * fat, suit ? look.leg : look.leg, 1, 1.2, 0.04);  // hips, shorts
  seg(chest, 0.19, 0.088 * fat, 0.078 * fat, look.top, 1, 1.22, 0.17);                 // the chest, down to the waist
  if (!suit) {
    seg(neck, 0.06, 0.03, 0.028, look.skin, 1, 1, 0.04);
    ball(neck, 0.064, look.skin, 0.03, 0.1, 0, 1, 1.06, 0.95);                          // head
    const cap = own(new THREE.Mesh(new THREE.SphereGeometry(0.068, 20, 10, 0, Math.PI * 2, 0, 1.75), look.hair));
    cap.position.set(0.03, 0.1, 0); cap.scale.set(1.02, 1.07, 0.99); cap.rotation.z = 0.6; neck.add(cap);
    ball(neck, 0.03, look.hair, 0.06, 0.147, 0, 1.3, 0.72, 1.45);                       // fringe
    for (const zz of [-0.06, 0.06]) ball(neck, 0.017, look.skin, 0.022, 0.094, zz, 0.6, 1, 0.45);   // ears
    ball(neck, 0.013, look.skin, 0.093, 0.09, 0, 1.1, 1, 0.8);                          // nose
  } else {
    const gold = new THREE.MeshPhysicalMaterial({ color: 0xe0a93a, metalness: 1, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 });
    const metal = std(0xb9bec6, 0.35, 0.9), grey = std(0x8d9299, 0.75);
    ring(neck, 0.09, 0.035, metal, 0.0);
    ball(neck, 0.108, std(0xf6f6f3, 0.35), 0.005, 0.09, 0);
    const visor = own(new THREE.Mesh(new THREE.SphereGeometry(0.111, 24, 14, Math.PI - 1.35, 2.7, 0.5, 1.75), gold)); visor.position.set(0.005, 0.09, 0); neck.add(visor);
    box(chest, 0.12, 0.33, 0.25, std(0xe4e3dc, 0.85), -0.17, 0.0, 0);                    // the pack on the back
    box(chest, 0.1, 0.075, 0.22, grey, -0.165, 0.2, 0);
    box(chest, 0.06, 0.1, 0.15, grey, 0.14, -0.02, 0);                                   // chest control box
    box(chest, 0.05, 0.032, 0.006, look.stripe, 0.016, 0.06, 0.15 * fat + 0.005);         // flag patch
  }

  /** Set every joint for one instant (see the head of this file). */
  root.userData.animate = (o = {}) => {
    const p = poseOf(o, suit);
    waist.rotation.set(0, 0, p.lean); chest.rotation.set(0, p.twist, p.chest); neck.rotation.set(0, -p.twist * 0.6 + p.turn, p.head);
    for (const [s, side] of [['N', 1], ['F', -1]]) {
      shoulder[s].rotation.set(-side * p['a' + s], 0, p['s' + s], 'XZY');
      elbow[s].rotation.set(0, 0, p['e' + s]);
      fingers[s].rotation.set(side * (o.grip ?? p['g' + s]), 0, 0);
      hip[s].rotation.set(-side * 0.03, 0, p['h' + s]);
      knee[s].rotation.set(0, 0, -p['k' + s]);
      ankle[s].rotation.set(0, 0, p['k' + s] - p['h' + s] - p['f' + s]);
    }
    // the pelvis where the legs put it: on the ground the lower foot stands on y = 0 and under the body;
    // in the air the feet are where the stage says the body is
    const reach = (s) => ({ y: THIGH * Math.cos(p['h' + s]) + SHIN * Math.cos(p['h' + s] - p['k' + s]), x: THIGH * Math.sin(p['h' + s]) + SHIN * Math.sin(p['h' + s] - p['k' + s]) });
    const a = reach('N'), b = reach('F'), stand = a.y > b.y ? a : b;
    pelvis.position.set(-(a.x + b.x) / 2, ANKLE + stand.y, 0);
    if (o.act === 'jump' && o.u > 0 && !(o.land >= 0)) pelvis.position.x = -stand.x * 0.5;
  };
  root.userData.animate({ act: 'stand' });
  if (!suit) root.userData.parts = { look, neck, chest, waist, pelvis, shoulder, elbow, hip, knee, ankle };   // (what clothes are hung on: js/render/models3d/dress.js)
  root.userData.hands = fingers;   // (the knuckles, near and far: what a hand holds is hung here)
  return root;
}
