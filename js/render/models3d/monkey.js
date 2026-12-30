// The monkey: a cartoon capuchin, about 0.55 m standing, jointed and animated.
// Its origin is the hand it hangs by. At rest it hangs from its raised left arm with that
// hand at (0, 0, 0), body below, facing +z and turned a little towards -x (the hunter).
// group.userData.animate({ t, now, falling, caught }):
//   hanging (t <= 0) — a gentle swing about the hand, tail curling, legs dangling, the free arm waving or scratching;
//   falling — the hand lets go, arms and legs fling out, tail streams up, eyes wide, a slow tumble;
//   caught — it curls round the banana and hugs it (the banana is drawn at the group's origin).
// Every pose is a pure function of t and now; nothing is allocated per frame.

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const fin = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);

function furTexture(THREE) {
  if (typeof document === 'undefined') return null;
  try {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const c = cv.getContext('2d');
    let s = 4242; const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
    c.fillStyle = '#808080'; c.fillRect(0, 0, 128, 128);
    for (let k = 0; k < 1400; k++) {
      const x = r() * 128, y = r() * 128, l = 3 + r() * 6, a = Math.PI / 2 + (r() - 0.5) * 0.6, g = (90 + r() * 120) | 0;
      c.strokeStyle = `rgb(${g},${g},${g})`; c.lineWidth = 0.6 + r() * 0.8;
      for (let dx = -128; dx <= 128; dx += 128) for (let dy = -128; dy <= 128; dy += 128) {
        c.beginPath(); c.moveTo(x + dx, y + dy); c.lineTo(x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); c.stroke();
      }
    }
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3);
    return t;
  } catch (e) { return null; }
}

export function monkey(THREE) {
  const root = new THREE.Group();
  root.name = 'monkey';
  const rig = new THREE.Group();     // the whole body; turned, swung and shifted so its anchor sits at the origin
  root.add(rig);
  const body = new THREE.Group();    // pelvis-centred body space: y up, facing +z
  rig.add(body);

  /* ---------- materials ---------- */
  const bump = furTexture(THREE);
  const furOpts = (col, sheen) => ({ color: col, roughness: 0.86, metalness: 0, sheen: 1, sheenColor: new THREE.Color(sheen), sheenRoughness: 0.5, bumpMap: bump, bumpScale: 0.6 });
  const fur = new THREE.MeshPhysicalMaterial(furOpts(0x6e4428, 0xd8a678));
  const furDark = new THREE.MeshPhysicalMaterial(furOpts(0x3a2414, 0x9a7050));
  const cream = new THREE.MeshPhysicalMaterial(furOpts(0xecd5ae, 0xfff2da));
  const skin = new THREE.MeshPhysicalMaterial({ color: 0xe2b897, roughness: 0.55, sheen: 0.4, sheenColor: new THREE.Color(0xffe0cc), clearcoat: 0.15, clearcoatRoughness: 0.6 });
  const palmM = new THREE.MeshStandardMaterial({ color: 0x3b2a22, roughness: 0.6 });
  const whiteM = new THREE.MeshPhysicalMaterial({ color: 0xfbf7ef, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 });
  const irisM = new THREE.MeshPhysicalMaterial({ color: 0x6a3a16, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 });
  const pupilM = new THREE.MeshStandardMaterial({ color: 0x080504, roughness: 0.15 });
  const shineM = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const noseM = new THREE.MeshPhysicalMaterial({ color: 0x2a1810, roughness: 0.3, clearcoat: 0.8 });
  const mouthM = new THREE.MeshStandardMaterial({ color: 0x3a1214, roughness: 0.5 });

  const part = (geo, mat, parent, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.scale.set(sx, sy, sz);
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const joint = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const sphere = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
  // a limb bone: a capsule hanging down from its joint at the origin, length L
  const bone = (r, L, rad = 10) => { const g = new THREE.CapsuleGeometry(r, L, 4, rad); g.translate(0, -L / 2, 0); return g; };

  /* ---------- torso ---------- */
  {
    const prof = [[0.001, -0.05], [0.045, -0.042], [0.068, -0.01], [0.075, 0.04], [0.073, 0.09], [0.066, 0.14], [0.05, 0.185], [0.032, 0.21], [0.001, 0.225]]
      .map(([r, y]) => new THREE.Vector2(r, y));
    const g = new THREE.LatheGeometry(prof, 20);
    part(g, fur, body, 0, 0, 0, 1, 1, 0.82);
    part(sphere(0.06, 16, 12), cream, body, 0, 0.075, 0.034, 0.95, 1.65, 0.62);   // chest and belly
    part(sphere(0.042, 12, 8), fur, body, 0, -0.02, -0.02, 1.35, 0.9, 1.1);       // rump
  }

  /* ---------- head ---------- */
  const neck = joint(body, 0, 0.215, 0.005);
  const head = joint(neck, 0, 0.0, 0);
  const eyes = [], lids = [], brows = [], looks = [];
  let mouthSmile, mouthO;
  {
    part(sphere(0.072, 22, 16), fur, head, 0, 0.065, 0, 1, 0.95, 0.95);
    const cap = part(new THREE.SphereGeometry(0.0745, 18, 8, 0, TAU, 0, 1.05), furDark, head, 0, 0.068, -0.004, 1, 0.95, 0.97);
    cap.rotation.x = -0.25;
    part(sphere(0.06, 18, 12), skin, head, 0, 0.06, 0.04, 0.95, 0.9, 0.58);        // face
    part(sphere(0.036, 14, 10), cream, head, 0, 0.034, 0.068, 1.12, 0.82, 0.9);     // muzzle
    for (const s of [-1, 1]) {
      part(sphere(0.03, 10, 8), cream, head, s * 0.05, 0.042, 0.036, 0.7, 1, 0.62); // cheek fur
      part(sphere(0.0055, 6, 5), noseM, head, s * 0.0085, 0.046, 0.1, 1.2, 0.8, 0.8); // nostrils
      const ear = joint(head, s * 0.071, 0.067, -0.004);
      ear.rotation.y = s * 0.35;
      part(sphere(0.024, 12, 8), fur, ear, 0, 0, 0, 0.45, 1, 0.92);
      part(sphere(0.017, 10, 8), skin, ear, s * 0.006, 0, 0.004, 0.3, 0.78, 0.7);
      // eyes
      const eye = joint(head, s * 0.026, 0.076, 0.067);
      eyes.push(eye);
      part(sphere(0.0195, 14, 10), whiteM, eye, 0, 0, 0, 1, 1.1, 0.8);
      const look = joint(eye, 0, 0, 0);
      looks.push(look);
      part(sphere(0.0115, 12, 8), irisM, look, 0, 0, 0.0115, 1, 1, 0.5);
      part(sphere(0.0063, 10, 6), pupilM, look, 0, 0, 0.0163, 1, 1, 0.45);
      const hl = part(sphere(0.0028, 6, 4), shineM, look, 0.0045, 0.005, 0.0185); hl.castShadow = false;
      const hl2 = part(sphere(0.0014, 5, 3), shineM, look, -0.004, -0.004, 0.018); hl2.castShadow = false;
      const lid = joint(eye, 0, 0, 0);
      part(new THREE.SphereGeometry(0.021, 14, 6, 0, TAU, 0, Math.PI / 2), skin, lid, 0, 0, 0, 1, 1.12, 0.86);
      lids.push(lid);
      const brow = joint(head, s * 0.027, 0.101, 0.07);
      const bm = part(new THREE.CapsuleGeometry(0.0045, 0.018, 3, 6), furDark, brow, 0, 0, 0);
      bm.rotation.z = Math.PI / 2;
      brow.userData.side = s;
      brows.push(brow);
    }
    // the tuft on top
    for (let k = 0; k < 5; k++) {
      const a = (k - 2) * 0.32;
      const tf = part(new THREE.ConeGeometry(0.011, 0.034, 6), furDark, head, Math.sin(a) * 0.03, 0.135, -0.01 - Math.abs(a) * 0.01);
      tf.rotation.z = -a * 0.9; tf.rotation.x = -0.4;
    }
    mouthSmile = part(new THREE.TorusGeometry(0.017, 0.0028, 6, 16, Math.PI * 0.8), mouthM, head, 0, 0.027, 0.099);
    mouthSmile.rotation.z = Math.PI * 1.1;
    mouthO = part(sphere(0.012, 12, 8), mouthM, head, 0, 0.02, 0.097, 1, 1.25, 0.5);
  }

  /* ---------- arms ---------- */
  const arm = (s) => {
    const sh = joint(body, s * 0.07, 0.17, 0);
    part(sphere(0.029, 10, 8), fur, sh, 0, 0, 0);
    part(bone(0.024, 0.13), fur, sh);
    const el = joint(sh, 0, -0.13, 0);
    part(bone(0.02, 0.13), fur, el);
    const wr = joint(el, 0, -0.13, 0);
    part(sphere(0.022, 10, 8), palmM, wr, 0, -0.024, 0, 0.82, 1.15, 0.62);
    const fingers = joint(wr, 0, -0.044, 0);
    for (let k = -1; k <= 1; k++) {
      const fj = joint(fingers, s * 0.002, 0, k * 0.011);
      fj.rotation.x = k * 0.12;
      part(bone(0.0075, 0.026, 6), palmM, fj);
      fj.userData.k = k;
    }
    const th = joint(wr, -s * 0.014, -0.018, 0.012);
    th.rotation.z = -s * 0.6;
    part(bone(0.007, 0.02, 6), palmM, th);
    // the grip: fingers closed round the branch (shown while hanging)
    const grip = part(new THREE.TorusGeometry(0.066, 0.011, 6, 18, Math.PI * 1.35), palmM, wr, 0, -0.085, 0);
    grip.rotation.z = Math.PI / 2 - Math.PI * 1.675; // the gap faces the wrist, where the palm is
    const mark = joint(wr, 0, -0.085, 0); // the centre of the grip
    return { sh, el, wr, fingers, th, grip, mark };
  };
  const L = arm(1);   // left, the +x side: the one it hangs by
  const Rt = arm(-1); // right, the -x side: the free one

  /* ---------- legs ---------- */
  const leg = (s) => {
    const hp = joint(body, s * 0.04, -0.012, 0.004);
    part(bone(0.03, 0.1), fur, hp);
    const kn = joint(hp, 0, -0.1, 0);
    part(bone(0.023, 0.1), fur, kn);
    const an = joint(kn, 0, -0.1, 0);
    part(sphere(0.022, 10, 8), palmM, an, 0, -0.012, 0.022, 0.85, 0.55, 1.7);
    for (let k = -1; k <= 1; k++) part(new THREE.CapsuleGeometry(0.006, 0.014, 3, 5), palmM, an, k * 0.011, -0.014, 0.056, 1, 1, 1).rotation.x = Math.PI / 2;
    return { hp, kn, an };
  };
  const LL = leg(1), RL = leg(-1);

  /* ---------- the tail: a tube rebuilt in place each frame ---------- */
  const TN = 36, TRd = 8, TLEN = 0.62;
  const tailGeo = new THREE.BufferGeometry();
  const tPos = new Float32Array((TN + 1) * (TRd + 1) * 3), tNor = new Float32Array(tPos.length), tUv = new Float32Array((TN + 1) * (TRd + 1) * 2);
  const tIdx = [];
  for (let i = 0; i <= TN; i++) for (let j = 0; j <= TRd; j++) { const o = (i * (TRd + 1) + j) * 2; tUv[o] = j / TRd; tUv[o + 1] = i / TN * 4; }
  for (let i = 0; i < TN; i++) for (let j = 0; j < TRd; j++) {
    const a = i * (TRd + 1) + j, b = a + TRd + 1;
    tIdx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  tailGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3));
  tailGeo.setAttribute('normal', new THREE.BufferAttribute(tNor, 3));
  tailGeo.setAttribute('uv', new THREE.BufferAttribute(tUv, 2));
  tailGeo.setIndex(tIdx);
  const tail = part(tailGeo, fur, body, 0, 0.0, -0.06);
  tail.frustumCulled = false;
  const tailTip = part(sphere(0.0072, 8, 6), furDark, body, 0, 0, 0);
  const cx = new Float32Array(TN + 1), cy = new Float32Array(TN + 1), cz = new Float32Array(TN + 1);
  const tailR = (u) => 0.017 * (1 - 0.6 * u) + 0.003;
  function setTail(dir0, kBase, kTip, wig, wph, zBack) {
    let th = dir0, x = 0, y = 0;
    const ds = TLEN / TN;
    for (let i = 0; i <= TN; i++) {
      const u = i / TN;
      cx[i] = x; cy[i] = y; cz[i] = -zBack * u * u;
      th += (kBase + kTip * Math.pow(u, 2.4) + wig * Math.sin(u * 7 + wph)) * ds;
      x += Math.cos(th) * ds; y += Math.sin(th) * ds;
    }
    for (let i = 0; i <= TN; i++) {
      const i0 = Math.max(0, i - 1), i1 = Math.min(TN, i + 1);
      let tx = cx[i1] - cx[i0], ty = cy[i1] - cy[i0], tz = cz[i1] - cz[i0];
      const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      // N = (0,0,1) x T, then B = T x N
      let nx = -ty, ny = tx, nz = 0;
      const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
      const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx;
      const r = tailR(i / TN);
      for (let j = 0; j <= TRd; j++) {
        const a = (j / TRd) * TAU, ca = Math.cos(a), sa = Math.sin(a);
        const qx = ca * nx + sa * bx, qy = ca * ny + sa * by, qz = ca * nz + sa * bz;
        const o = (i * (TRd + 1) + j) * 3;
        tPos[o] = cx[i] + qx * r; tPos[o + 1] = cy[i] + qy * r; tPos[o + 2] = cz[i] + qz * r;
        tNor[o] = qx; tNor[o + 1] = qy; tNor[o + 2] = qz;
      }
    }
    tailGeo.attributes.position.needsUpdate = true;
    tailGeo.attributes.normal.needsUpdate = true;
    tailTip.position.set(cx[TN], cy[TN] + 0.0, cz[TN] - 0.06);
  }

  // anchors in body space
  const chest = joint(body, 0, 0.085, 0.075);

  /* ---------- poses ---------- */
  const KEYS = ['lsx', 'lsy', 'lsz', 'lex', 'rsx', 'rsy', 'rsz', 'rex', 'lhx', 'lhz', 'lk', 'rhx', 'rhz', 'rk', 'nx', 'ny', 'nz', 'lid', 'brow', 'mo', 'lfc', 'rfc', 'look', 'ankle',
    'tDir', 'tKb', 'tKt', 'tWig', 'tPh', 'tZ'];
  const mk = () => { const o = {}; for (let i = 0; i < KEYS.length; i++) o[KEYS[i]] = 0; return o; };
  const A = mk(), B = mk(), O = mk();
  const blinkAt = (s) => { const u = s % 3.9; return Math.max(0, 1 - Math.abs(u - 0.12) / 0.07); };

  function hangPose(p, s) {
    const m = smooth(-0.35, 0.35, Math.sin(s * 0.5 + 0.6)); // 0 waving, 1 scratching
    p.lsx = 0; p.lsy = 0; p.lsz = Math.PI + 0.25; p.lex = -0.06;
    const wave = Math.sin(s * 7.5);
    p.rsx = -0.25 * (1 - m) - 0.55 * m + 0.06 * m * Math.sin(s * 17);
    p.rsy = 0.2 * (1 - m);
    p.rsz = (-2.35 + 0.22 * wave) * (1 - m) + -2.75 * m;
    p.rex = -0.7 * (1 - m) - 2.05 * m;
    p.lhx = -0.45 + 0.12 * Math.sin(s * 2.1 - 0.9); p.lhz = 0.16; p.lk = 0.65 + 0.1 * Math.sin(s * 2.1 - 1.4);
    p.rhx = -0.3 + 0.12 * Math.sin(s * 2.1 - 1.3); p.rhz = -0.18; p.rk = 0.45 + 0.1 * Math.sin(s * 2.1 - 1.8);
    p.nx = 0.18 + 0.04 * Math.sin(s * 0.9); p.ny = -0.3 * (1 - m) + 0.05 * m; p.nz = 0.22 * m;
    p.lid = -0.5 + 1.7 * blinkAt(s); p.brow = 0.15 * m; p.mo = 0; p.lfc = 1; p.rfc = 0.3 + 0.5 * m; p.look = -0.3;
    p.ankle = 0.3;
    p.tDir = -Math.PI / 2 + 0.35 + 0.18 * Math.sin(s * 1.6); p.tKb = 0.6; p.tKt = 15 + 3 * Math.sin(s * 1.1); p.tWig = 0.8; p.tPh = s * 1.3; p.tZ = 0.08;
  }
  function fallPose(p, t, s) {
    const fl = Math.sin(s * 13), fl2 = Math.sin(s * 11 + 1);
    p.lsx = -0.25; p.lsy = 0; p.lsz = 2.45 + 0.15 * fl; p.lex = -0.35;
    p.rsx = -0.25; p.rsy = 0; p.rsz = -2.45 - 0.15 * fl2; p.rex = -0.35;
    p.lhx = -0.55 + 0.15 * fl2; p.lhz = 0.7; p.lk = 0.6 + 0.2 * fl;
    p.rhx = -0.35 - 0.15 * fl; p.rhz = -0.7; p.rk = 0.6 + 0.2 * fl2;
    p.nx = -0.15; p.ny = -0.45; p.nz = 0;
    p.lid = -1.05; p.brow = 1; p.mo = 1; p.lfc = -0.25; p.rfc = -0.25; p.look = -0.5;
    p.ankle = -0.2;
    p.tDir = Math.PI / 2 - 0.25; p.tKb = 1.2; p.tKt = 4; p.tWig = 3 * Math.sin(s * 9); p.tPh = s * 14; p.tZ = 0.05;
  }
  function caughtPose(p, s) {
    const br = Math.sin(s * 2.4);
    p.lsx = -1.25; p.lsy = 0; p.lsz = -0.55; p.lex = -1.35;
    p.rsx = -1.25; p.rsy = 0; p.rsz = 0.55; p.rex = -1.35;
    p.lhx = -1.6; p.lhz = 0.28; p.lk = 1.9;
    p.rhx = -1.55; p.rhz = -0.28; p.rk = 1.85;
    p.nx = 0.38 + 0.03 * br; p.ny = -0.05; p.nz = 0.08 * br;
    p.lid = -0.12 + 1.5 * blinkAt(s + 1.3); p.brow = 0.35; p.mo = 0; p.lfc = 1.1; p.rfc = 1.1; p.look = 0;
    p.ankle = 0.5;
    p.tDir = -Math.PI / 2 + 1.1; p.tKb = 5.5; p.tKt = 7; p.tWig = 0.3; p.tPh = s; p.tZ = 0.12;
  }
  function blend(a, b, k, out) { for (let i = 0; i < KEYS.length; i++) { const n = KEYS[i]; out[n] = a[n] + (b[n] - a[n]) * k; } }

  const V = new THREE.Vector3(), W = new THREE.Vector3();
  const localPos = (node, out) => {
    out.set(0, 0, 0);
    for (let n = node; n && n !== root; n = n.parent) { n.updateMatrix(); out.applyMatrix4(n.matrix); }
    return out;
  };

  function curl(hand, side, c) {
    const ch = hand.fingers.children;
    for (let k = 0; k < ch.length; k++) ch[k].rotation.z = side * 1.3 * c;
    hand.th.rotation.x = 0.4 * c;
  }
  function apply(p) {
    L.sh.rotation.set(p.lsx, p.lsy, p.lsz); L.el.rotation.set(p.lex, 0, 0);
    Rt.sh.rotation.set(p.rsx, p.rsy, p.rsz); Rt.el.rotation.set(p.rex, 0, 0);
    LL.hp.rotation.set(p.lhx, 0, p.lhz); LL.kn.rotation.set(p.lk, 0, 0); LL.an.rotation.set(p.ankle, 0, 0);
    RL.hp.rotation.set(p.rhx, 0, p.rhz); RL.kn.rotation.set(p.rk, 0, 0); RL.an.rotation.set(p.ankle, 0, 0);
    neck.rotation.set(p.nx, p.ny, p.nz);
    for (let i = 0; i < 2; i++) {
      lids[i].rotation.x = p.lid;
      const b = brows[i];
      b.position.y = 0.101 + 0.009 * p.brow;
      b.rotation.z = b.userData.side * (-0.22 + 0.35 * p.brow) ;
      looks[i].rotation.set(0.12 * p.mo, p.look, 0);
      const w = 1 + 0.12 * p.mo; eyes[i].scale.set(w, w, w);
    }
    mouthO.scale.set(1 * p.mo + 0.001, 1.25 * p.mo + 0.001, 0.5);
    mouthO.visible = p.mo > 0.05;
    mouthSmile.visible = p.mo < 0.5;
    curl(L, -1, p.lfc); curl(Rt, 1, p.rfc);
    setTail(p.tDir, p.tKb, p.tKt, p.tWig, p.tPh, p.tZ);
  }

  const TURN = -0.35;
  function animate(o) {
    try {
      const t = fin(o && o.t, 0), now = fin(o && o.now, 0), s = now / 1000;
      const caught = !!(o && o.caught);
      const falling = !caught && (o ? (o.falling === undefined ? t > 0 : !!o.falling) : false) && t > 0;
      let kA = 0; // 0: the anchor is the grip; 1: the chest
      if (caught) {
        caughtPose(O, s);
        rig.rotation.set(0.1 + 0.04 * Math.sin(s * 1.3), TURN, -0.2 + 0.05 * Math.sin(s * 1.7));
        kA = 1;
      } else if (falling || t > 0) {
        const k = smooth(0, 0.16, t);
        hangPose(A, s - t); fallPose(B, t, s);
        blend(A, B, k, O);
        const r = clamp(fin(o && o.reach, 0), 0, 1);
        if (r > 0) { caughtPose(A, s); blend(O, A, r * r * (3 - 2 * r) * 0.85, O); }
        const sw0 = 0.1 * Math.sin((s - t) * 2.1);
        rig.rotation.set(0.06 * Math.sin((s - t) * 1.7 + 1) * (1 - k) + 0.3 * t, TURN + 0.35 * t, sw0 * (1 - k) - 0.75 * t);
        kA = smooth(0, 0.3, t);
      } else {
        hangPose(O, s);
        rig.rotation.set(0.06 * Math.sin(s * 1.7 + 1), TURN, 0.1 * Math.sin(s * 2.1));
      }
      const gripping = !caught && t <= 0;
      L.grip.visible = gripping; L.fingers.visible = !gripping;
      Rt.grip.visible = false;
      apply(O);
      rig.position.set(0, 0, 0);
      localPos(L.mark, V);
      if (kA > 0) { localPos(chest, W); V.lerp(W, kA); }
      rig.position.set(-V.x, -V.y, -V.z);
    } catch (e) { /* a frame never throws */ }
  }

  root.userData.animate = animate;
  animate({ t: 0, now: 0, falling: false, caught: false });
  return root;
}
