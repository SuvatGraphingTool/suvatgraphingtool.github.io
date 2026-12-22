// The sports field, dressed. A touchline and a far one with cross lines and a
// centre circle, a run of advertising hoardings, a pavilion with a pitched roof
// and a clock, two floodlight masts, corner flags that flutter, a bench with kit
// bags, a row of training cones, daisies and tufts low in the foreground, and a
// few birds. Under 25 m of view it is a park corner instead: a picket fence, a
// gravel path, a bench, a lamppost with a warm lamp and a flower bed.
//
// Everything stands behind z = −1.6 or lies flat; what is in front of the motion
// is kept under the sight line. Nothing here calculates any physics.

export function dress(ctx) {
  const c = ctx || {};
  const THREE = c.THREE;
  const scene = c.scene;
  const idle = () => {};
  if (!THREE || !scene) return idle;

  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const f = c.f || {};
  const wide = Math.max(4, num(c.wide, 40));
  const camX = num(c.camX, 0);
  const D = Math.max(1, num(c.D, 1.25 * wide));
  const eye = num(c.eye, 1.6);
  const px = Math.max(1e-4, num(c.px, wide / 1200));
  const level = num(c.level, 0);
  let seed = 20261;
  const rnd = typeof c.rnd === 'function'
    ? c.rnd
    : () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const texFn = typeof c.tex === 'function' ? c.tex : null;
  const tex = (name, w, h, paint, srgb) => {
    if (!texFn) return null;
    try { return texFn(name, w, h, paint, srgb !== false) || null; } catch (e) { return null; }
  };
  const dusk = f.id === 'twice';
  const park = wide < 25;

  const group = new THREE.Group();
  group.name = 'set-field';
  scene.add(group);

  // ---------- scratch, reused everywhere ----------
  const M = new THREE.Matrix4();
  const P = new THREE.Vector3();
  const S = new THREE.Vector3(1, 1, 1);
  const Q = new THREE.Quaternion();
  const Q0 = new THREE.Quaternion();
  const E = new THREE.Euler();
  const C = new THREE.Color();
  const anim = [];

  // ---------- a batch: one InstancedMesh, each instance placed and coloured ----------
  function batch(geo, mat, cast, receive) {
    const items = [];
    return {
      add(x, y, z, sx, sy, sz, col, rx, ry, rz) {
        items.push(x, y, z, sx, sy, sz, col === undefined ? 0xffffff : col, rx || 0, ry || 0, rz || 0);
      },
      build() {
        const n = items.length / 10;
        if (!n) return null;
        const mesh = new THREE.InstancedMesh(geo, mat, n);
        for (let i = 0; i < n; i++) {
          const o = i * 10;
          P.set(items[o], items[o + 1], items[o + 2]);
          S.set(items[o + 3], items[o + 4], items[o + 5]);
          E.set(items[o + 7], items[o + 8], items[o + 9]);
          Q.setFromEuler(E);
          M.compose(P, Q, S);
          mesh.setMatrixAt(i, M);
          C.set(items[o + 6]);
          mesh.setColorAt(i, C);
        }
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        mesh.castShadow = !!cast;
        mesh.receiveShadow = receive !== false;
        mesh.frustumCulled = false;
        group.add(mesh);
        return mesh;
      },
    };
  }

  // ---------- geometry and materials shared by both places ----------
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const cylGeo = new THREE.CylinderGeometry(0.32, 0.5, 1, 10);
  const flatGeo = new THREE.PlaneGeometry(1, 1);
  flatGeo.rotateX(-Math.PI / 2);

  const paintMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, metalness: 0 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0.4 });
  const lampMat = new THREE.MeshStandardMaterial({
    color: park ? 0xffe2ad : 0xfff6dc,
    emissive: park ? 0xffa53d : 0xfff0c4,
    emissiveIntensity: dusk ? 3.2 : (park ? 0.7 : 0.55),
    roughness: 0.3,
  });

  const boxes = batch(boxGeo, paintMat, true);
  const cyl = batch(cylGeo, metalMat, true);
  const lamps = batch(boxGeo, lampMat, false, false);

  const glowTex = tex('field-glow', 128, 128, (g, w, h) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgb(255,255,255)');
    gr.addColorStop(0.18, 'rgb(190,190,190)');
    gr.addColorStop(0.5, 'rgb(60,60,60)');
    gr.addColorStop(1, 'rgb(0,0,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  });

  function glow(x, y, z, size, colour, opacity) {
    if (!glowTex || opacity <= 0) return null;
    const mat = new THREE.SpriteMaterial({
      map: glowTex, color: colour, blending: THREE.AdditiveBlending,
      depthWrite: false, transparent: true, fog: false, opacity,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(x, y, z);
    sp.scale.set(size, size, 1);
    group.add(sp);
    const ph = rnd() * 6.283;
    anim.push((n) => { mat.opacity = opacity * (0.93 + 0.07 * Math.sin(n * 0.0029 + ph)); });
    return sp;
  }

  // a ground strip this wide at depth d shows as about two pixels from the camera
  const eyeUp = Math.max(0.4, eye - level);
  const lineW = (d) => clamp(
    2.2 * px * (D + d) * (D + d) / (eyeUp * D),
    0.12,
    Math.max(0.3, 0.012 * wide) + 0.04 * d,
  );

  // a slatted bench facing the camera, k times life size
  function bench(bx, bz, len, k, wood, iron) {
    const sh = 0.45 * k;
    const dp = 0.42 * k;
    for (let i = 0; i < 3; i++) {
      boxes.add(bx, level + sh, bz + (i - 1) * dp * 0.36, len, 0.04 * k, dp * 0.3, wood);
    }
    for (let i = 0; i < 2; i++) {
      boxes.add(bx, level + sh + (0.22 + i * 0.2) * k, bz - dp * 0.56 - i * 0.03 * k, len, 0.13 * k, 0.035 * k, wood, -0.14);
    }
    const nl = Math.max(2, Math.round(len / (1.5 * k)) + 1);
    for (let i = 0; i < nl; i++) {
      const lx = bx - len / 2 + 0.12 * k + i * (len - 0.24 * k) / (nl - 1);
      boxes.add(lx, level + sh / 2, bz + dp * 0.36, 0.06 * k, sh, 0.06 * k, iron);
      boxes.add(lx, level + (sh + 0.5 * k) / 2, bz - dp * 0.52, 0.06 * k, sh + 0.5 * k, 0.06 * k, iron);
      boxes.add(lx, level + sh - 0.03 * k, bz - dp * 0.08, 0.06 * k, 0.05 * k, dp, iron);
    }
  }

  // a gable roof, ridge along x, tiled every `tile` metres
  function prism(w, h, d, tile) {
    const hw = w / 2;
    const hd = d / 2;
    const sl = Math.hypot(h, hd);
    const A = [-hw, 0, hd], B = [hw, 0, hd], Cc = [hw, 0, -hd], Dd = [-hw, 0, -hd];
    const Ee = [-hw, h, 0], Ff = [hw, h, 0];
    const pos = [];
    const uv = [];
    const tri = (a, b, cc, ua, ub, uc) => {
      pos.push(a[0], a[1], a[2], b[0], b[1], b[2], cc[0], cc[1], cc[2]);
      uv.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
    };
    const U = w / tile, V = sl / tile, G = d / tile, H = h / tile;
    tri(A, B, Ff, [0, 0], [U, 0], [U, V]);
    tri(A, Ff, Ee, [0, 0], [U, V], [0, V]);
    tri(Cc, Dd, Ee, [0, 0], [U, 0], [U, V]);
    tri(Cc, Ee, Ff, [0, 0], [U, V], [0, V]);
    tri(Dd, A, Ee, [0, 0], [G, 0], [G / 2, H]);
    tri(B, Cc, Ff, [0, 0], [G, 0], [G / 2, H]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  }

  // =====================================================================
  // THE FIELD
  // =====================================================================
  function buildField() {
    const k = clamp(wide / 45, 1, 2);
    const zF = Math.max(6, 0.3 * wide);
    const xA = camX - 0.46 * wide;
    const xB = camX + 0.46 * wide;
    const xM = (xA + xB) / 2;
    const span = xB - xA;
    const wNear = lineW(2.2);
    const wFar = lineW(zF);
    const lwx = Math.max(0.12, 1.8 * px);
    const zNearBack = 2.1 + wNear;
    const zFarBack = zF - 1.0;
    const zFarMid = zFarBack - wFar / 2;
    const Lz = Math.max(1, zFarBack - 2.1);
    const zMid = 2.1 + Lz / 2;

    // ---- the lines: flat, white, and a hair above the grass ----
    const lineMat = new THREE.MeshStandardMaterial({
      color: 0xf8f8f2, roughness: 0.92, metalness: 0,
      polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    });
    const lines = batch(flatGeo, lineMat, false);
    const ly = level + 0.018;
    lines.add(xM, ly, -(2.1 + wNear / 2), span + lwx, 1, wNear);
    lines.add(xM, ly, -zFarMid, span + lwx, 1, wFar);
    const cross = [0, 0.25, 0.5, 0.75, 1];
    for (let i = 0; i < cross.length; i++) {
      lines.add(xA + cross[i] * span, ly, -zMid, i === 2 ? lwx * 1.2 : lwx, 1, Lz);
    }
    lines.build();

    const rc = Math.min(9.15, 0.36 * Lz);
    const rw = clamp(0.35 * lineW(zMid), lwx / 2, rc * 0.18);
    const ringGeo = new THREE.RingGeometry(rc - rw, rc + rw, 64);
    ringGeo.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(ringGeo, lineMat);
    ring.position.set(xM, ly, -zMid);
    ring.receiveShadow = true;
    group.add(ring);

    // ---- the hoardings ----
    const hoardL = 1.7 * wide;
    const pw = clamp(wide / 12, 3, 6);
    const np = Math.ceil(hoardL / pw);
    const hh = clamp(0.02 * wide, 0.9, 1.8);
    const hx0 = camX - np * pw / 2;
    const palette = [0xd8342b, 0x1f5fbf, 0xf2b61b, 0xf4f1e8, 0x16824a, 0x1c2742];
    let last = -1;
    for (let i = 0; i < np; i++) {
      let ci = Math.floor(rnd() * palette.length) % palette.length;
      if (ci === last) ci = (ci + 1) % palette.length;
      last = ci;
      const cx = hx0 + (i + 0.5) * pw;
      const cy = level + 0.06 + hh / 2;
      boxes.add(cx, cy, -zF, pw - 0.08, hh, 0.08, palette[ci]);
      const light = ci === 3 || ci === 2;
      const ink = light ? 0x1c2742 : 0xffffff;
      const bw = pw * (0.34 + 0.3 * rnd());
      const off = (rnd() - 0.5) * pw * 0.12;
      boxes.add(cx + off + pw * 0.08, cy, -zF + 0.05, bw, hh * 0.26, 0.02, ink);
      boxes.add(cx + off - bw / 2 - pw * 0.04, cy, -zF + 0.05, hh * 0.42, hh * 0.42, 0.02, ink);
      boxes.add(hx0 + i * pw, level + (hh + 0.22) / 2, -zF - 0.08, 0.1, hh + 0.22, 0.1, 0xeef0f0);
    }
    boxes.add(hx0 + np * pw, level + (hh + 0.22) / 2, -zF - 0.08, 0.1, hh + 0.22, 0.1, 0xeef0f0);
    boxes.add(camX, level + hh + 0.1, -zF - 0.02, np * pw, 0.07, 0.12, 0xf4f5f5);

    // ---- the pavilion ----
    const pvW = clamp(0.2 * wide, 10, 24);
    const pvH = clamp(0.05 * wide, 3.2, 6);
    const pvD = clamp(0.08 * wide, 5, 9);
    const roofH = 0.52 * pvH;
    const pvX = camX + 0.14 * wide;
    const pvZ = -(zF + 3 + pvD / 2);
    const base = level + 0.45;
    const zFront = pvZ + pvD / 2;
    const bayW = pvW * 0.24;
    const bayOut = 0.5;
    const cream = 0xf3ead6;
    const white = 0xfbfaf6;
    const roofRed = 0x9a3f2c;

    boxes.add(pvX, level + 0.225, pvZ + 0.6, pvW + 1.4, 0.45, pvD + 2.6, 0xb9b3a6);
    boxes.add(pvX, base + pvH / 2, pvZ, pvW, pvH, pvD, cream);
    boxes.add(pvX, base + pvH / 2, zFront + bayOut / 2, bayW - 0.3, pvH, bayOut, cream);
    boxes.add(pvX, base + pvH - 0.1, pvZ, pvW + 0.36, 0.2, pvD + 0.36, white);
    boxes.add(pvX, base + pvH * 0.16, zFront + 0.03, pvW + 0.04, pvH * 0.3, 0.05, 0x1f4d3a);

    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x3b5870, roughness: 0.08, metalness: 0.35,
      emissive: 0x16242f, emissiveIntensity: 0.5,
    });
    const glass = batch(boxGeo, glassMat, false);
    const nw = Math.max(4, Math.round(pvW / 2.6));
    const ww = Math.min(1.5, pvW / nw * 0.56);
    const wh = pvH * 0.34;
    const wy = base + pvH * 0.5;
    for (let i = 0; i < nw; i++) {
      const wx = pvX - pvW / 2 + (i + 0.5) * pvW / nw;
      if (Math.abs(wx - pvX) < bayW / 2 + ww * 0.4) continue;
      boxes.add(wx, wy, zFront + 0.03, ww + 0.2, wh + 0.2, 0.07, white);
      glass.add(wx, wy, zFront + 0.06, ww, wh, 0.05, 0xffffff);
      boxes.add(wx, wy, zFront + 0.09, 0.06, wh, 0.03, white);
      boxes.add(wx, wy + wh * 0.12, zFront + 0.09, ww, 0.05, 0.03, white);
    }
    // the door in the bay, with a fanlight over it
    const dw = bayW * 0.34;
    const dh = pvH * 0.6;
    boxes.add(pvX, base + dh / 2, zFront + bayOut + 0.03, dw + 0.2, dh + 0.1, 0.06, white);
    boxes.add(pvX, base + dh / 2 - 0.04, zFront + bayOut + 0.06, dw, dh - 0.08, 0.05, 0x1f4d3a);
    glass.add(pvX, base + dh + 0.32, zFront + bayOut + 0.04, dw, 0.36, 0.05, 0xffffff);
    boxes.add(pvX, level + 0.3, zFront + bayOut + 0.7, bayW + 0.6, 0.16, 1.0, 0xc9c3b6);
    glass.build();

    // the veranda either side of the bay
    const vd = 1.9;
    const vy = base + pvH * 0.74;
    const sideW = (pvW - bayW) / 2 + 0.3;
    for (let s = -1; s <= 1; s += 2) {
      const vx = pvX + s * (bayW / 2 + sideW / 2 - 0.15);
      boxes.add(vx, vy - 0.19, zFront + vd / 2, sideW, 0.09, vd + 0.1, roofRed, 0.2);
      boxes.add(vx, vy - 0.4, zFront + vd - 0.05, sideW, 0.12, 0.08, white);
      const nps = Math.max(2, Math.round(sideW / 2.4) + 1);
      for (let i = 0; i < nps; i++) {
        const pxx = vx - sideW / 2 + 0.1 + i * (sideW - 0.2) / (nps - 1);
        boxes.add(pxx, base + (vy - 0.4 - base) / 2, zFront + vd - 0.08, 0.11, vy - 0.4 - base, 0.11, white);
      }
      boxes.add(vx, base + 0.5, zFront + vd - 0.08, sideW, 0.06, 0.05, white);
    }

    // the roof: tiled, with a gable over the bay and a clock in it
    const roofTex = tex('field-roof-tiles', 128, 128, (g, w, h) => {
      g.fillStyle = '#b5553d';
      g.fillRect(0, 0, w, h);
      let s = 7;
      const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      const rows = 8, cols = 8;
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const v = Math.floor(r() * 34) - 17;
          g.fillStyle = 'rgb(' + (176 + v) + ',' + (82 + (v >> 1)) + ',' + (60 + (v >> 1)) + ')';
          g.fillRect((i + (j % 2) * 0.5) * w / cols - w / cols, j * h / rows, w / cols - 1, h / rows);
          g.fillRect((i + (j % 2) * 0.5) * w / cols + w - w / cols, j * h / rows, w / cols - 1, h / rows);
        }
        g.fillStyle = 'rgba(60,20,12,0.5)';
        g.fillRect(0, j * h / rows, w, 2);
      }
    });
    const roofMat = new THREE.MeshStandardMaterial({
      color: roofTex ? 0xffffff : 0xa8472f, map: roofTex, roughness: 0.78, metalness: 0, side: THREE.DoubleSide,
    });
    const roof = new THREE.Mesh(prism(pvW + 1.3, roofH, pvD + 1.7, 2.2), roofMat);
    roof.position.set(pvX, base + pvH, pvZ);
    roof.castShadow = true;
    roof.receiveShadow = true;
    group.add(roof);

    const gh = roofH * 0.8;
    const gl = pvD / 2 + bayOut + 0.9;
    const gable = new THREE.Mesh(prism(gl, gh, bayW + 0.5, 2.2), roofMat);
    gable.rotation.y = -Math.PI / 2;
    const zg = zFront + bayOut + 0.4;
    gable.position.set(pvX, base + pvH, zg - gl / 2);
    gable.castShadow = true;
    group.add(gable);

    const faceGeo = new THREE.BufferGeometry();
    const fw2 = bayW / 2 + 0.25 - 0.22;
    faceGeo.setAttribute('position', new THREE.Float32BufferAttribute([
      -fw2, 0.04, 0, fw2, 0.04, 0, 0, gh - 0.26, 0,
    ], 3));
    faceGeo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    const faceMat = new THREE.MeshStandardMaterial({ color: cream, roughness: 0.7 });
    const face = new THREE.Mesh(faceGeo, faceMat);
    face.position.set(pvX, base + pvH, zg + 0.03);
    group.add(face);

    const cr = gh * 0.2;
    const cy0 = base + pvH + gh * 0.34;
    const clock = new THREE.Mesh(
      new THREE.CircleGeometry(cr, 28),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, emissive: 0xfff6e0, emissiveIntensity: 0.25 }),
    );
    clock.position.set(pvX, cy0, zg + 0.06);
    group.add(clock);
    const hand = (ang, len, th) => {
      boxes.add(pvX - Math.sin(ang) * len / 2, cy0 + Math.cos(ang) * len / 2, zg + 0.08, th, len, 0.02, 0x1c2230, 0, 0, ang);
    };
    hand(0.55, cr * 0.8, cr * 0.1);
    hand(-1.25, cr * 0.55, cr * 0.13);

    // ---- the floodlights ----
    const mastH = clamp(0.22 * wide, 9, 24);
    const mastZ = -(zF + 2.5);
    const tilt = 0.32;
    const cs = Math.cos(tilt);
    const sn = Math.sin(tilt);
    for (let s = -1; s <= 1; s += 2) {
      const mx = camX + s * 0.4 * wide;
      const md = 0.034 * mastH;
      cyl.add(mx, level + mastH / 2, mastZ, md, mastH, md, 0xb9c0c6);
      boxes.add(mx, level + 0.25, mastZ, md * 1.9, 0.5, md * 1.9, 0x9a9c9c);
      const hw = 0.17 * mastH;
      const hh2 = 0.1 * mastH;
      const hy = level + mastH + hh2 * 0.3;
      const hz = mastZ + 0.3;
      boxes.add(mx, hy, hz, hw, hh2, 0.25, 0x363c44, tilt);
      boxes.add(mx, hy - hh2 * 0.62, hz - 0.2, hw * 0.5, 0.08, 0.5, 0x363c44);
      for (let r = 0; r < 3; r++) {
        for (let q = 0; q < 4; q++) {
          const lx = (q - 1.5) * hw / 4;
          const lyy = (r - 1) * hh2 / 3;
          const lz = 0.14;
          lamps.add(mx + lx, hy + lyy * cs - lz * sn, hz + lyy * sn + lz * cs, hw / 4 * 0.72, hh2 / 3 * 0.7, 0.06, 0xffffff, tilt);
        }
      }
      glow(mx, hy, hz + 0.5, dusk ? 0.55 * mastH : 0.26 * mastH, 0xfff2d0, dusk ? 0.85 : 0.3);
    }

    // ---- corner flags ----
    const fpH = Math.max(1.5, 0.032 * wide);
    const fpD = Math.max(0.05, 1.3 * px);
    const corners = [
      [xA, -2.2], [xB, -2.2], [xA, -zFarMid], [xB, -zFarMid],
    ];
    const flagGeo = new THREE.PlaneGeometry(1, 1, 8, 3);
    flagGeo.translate(0.5, -0.5, 0);
    const flagMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, side: THREE.DoubleSide });
    const flags = batch(flagGeo, flagMat, true);
    for (let i = 0; i < corners.length; i++) {
      const fx = corners[i][0];
      const fz = corners[i][1];
      cyl.add(fx, level + fpH / 2, fz, fpD, fpH, fpD, 0xf6f6f2);
      flags.add(fx + fpD * 0.3, level + fpH, fz, 0.4 * fpH, 0.27 * fpH, 0.4 * fpH, i % 2 ? 0xf7c41f : 0xe5322b);
    }
    flags.build();
    const fp = flagGeo.attributes.position;
    const fa = fp.array;
    const fb = new Float32Array(fa);
    anim.push((n) => {
      for (let i = 0; i < fb.length; i += 3) {
        const u = fb[i];
        const ph = u * 5.2 - n * 0.0062;
        fa[i + 2] = Math.sin(ph) * 0.17 * u;
        fa[i + 1] = fb[i + 1] + Math.sin(ph * 0.7 + 1.3) * 0.06 * u - 0.07 * u * u;
      }
      fp.needsUpdate = true;
    });

    // ---- the bench, the kit bags, the cones ----
    const benchZ = -(zNearBack + 2.3 * k);
    const benchX = camX - 0.3 * wide;
    const benchL = 3.2 * k;
    bench(benchX, benchZ, benchL, k, 0x2d6fb5, 0xe9ecec);

    const bagGeo = new THREE.CapsuleGeometry(0.5, 1, 4, 10);
    const bagMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
    const bags = batch(bagGeo, bagMat, true);
    const bagCols = [0xd8342b, 0x1c2742, 0xf2b61b, 0x16824a];
    for (let i = 0; i < 4; i++) {
      const bd = (0.3 + 0.08 * rnd()) * k;
      const bl = (0.3 + 0.1 * rnd()) * k;
      const bx = benchX + benchL / 2 + (0.5 + i * 0.95) * k;
      bags.add(bx, level + bd / 2, benchZ + (0.2 + 0.5 * rnd()) * k, bd, bl, bd, bagCols[i], 0, (rnd() - 0.5) * 0.9, Math.PI / 2);
      boxes.add(bx, level + bd + 0.01 * k, benchZ + 0.45 * k, bl * 1.1, 0.03 * k, 0.05 * k, 0xf4f1e8);
    }
    bags.build();

    const coneH = clamp(5 * px, 0.32, 0.75);
    const coneGeo = new THREE.ConeGeometry(0.5, 1, 14);
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
    const cones = batch(coneGeo, coneMat, true);
    const nc = clamp(Math.round(wide / 8), 5, 12);
    const coneZ = -(zNearBack + 0.9);
    for (let i = 0; i < nc; i++) {
      const cx = camX - 0.15 * wide + i * 0.05 * wide;
      cones.add(cx, level + coneH / 2, coneZ, coneH * 0.6, coneH, coneH * 0.6, i % 2 ? 0xd9f03a : 0xff6a1a);
      boxes.add(cx, level + 0.012, coneZ, coneH * 0.78, 0.024, coneH * 0.78, i % 2 ? 0xd9f03a : 0xff6a1a);
    }
    cones.build();
  }

  // =====================================================================
  // THE PARK CORNER
  // =====================================================================
  function buildPark() {
    const zF = Math.max(6, 0.3 * wide);
    const fenceL = 1.7 * wide * (D + zF) / D;
    const picket = 0xf2ede2;
    const iron = 0x232b28;

    // ---- a gravel path, flat ----
    const pathTex = tex('field-park-path', 128, 128, (g, w, h) => {
      g.fillStyle = '#cdb98f';
      g.fillRect(0, 0, w, h);
      let s = 11;
      const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      for (let i = 0; i < 900; i++) {
        const v = Math.floor(r() * 60) - 30;
        g.fillStyle = 'rgb(' + (200 + v) + ',' + (182 + v) + ',' + (142 + v) + ')';
        g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
      }
    });
    const pathGeo = new THREE.PlaneGeometry(fenceL, 1.4);
    pathGeo.rotateX(-Math.PI / 2);
    const puv = pathGeo.attributes.uv;
    for (let i = 0; i < puv.count; i++) puv.setXY(i, puv.getX(i) * fenceL / 1.6, puv.getY(i) * 0.9);
    const path = new THREE.Mesh(pathGeo, new THREE.MeshStandardMaterial({
      color: pathTex ? 0xffffff : 0xcdb98f, map: pathTex, roughness: 0.95,
      polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    }));
    path.position.set(camX, level + 0.014, -3.05);
    path.receiveShadow = true;
    group.add(path);

    // ---- the picket fence ----
    const x0f = camX - fenceL / 2;
    const npk = Math.min(420, Math.max(8, Math.floor(fenceL / 0.17)));
    for (let i = 0; i < npk; i++) {
      boxes.add(x0f + (i + 0.5) * fenceL / npk, level + 0.5, -zF, 0.1, 0.9, 0.025, picket);
    }
    boxes.add(camX, level + 0.3, -zF - 0.03, fenceL, 0.08, 0.035, 0xe4ded0);
    boxes.add(camX, level + 0.76, -zF - 0.03, fenceL, 0.08, 0.035, 0xe4ded0);
    const nposts = Math.max(2, Math.round(fenceL / 2.2));
    for (let i = 0; i <= nposts; i++) {
      const pxx = x0f + i * fenceL / nposts;
      boxes.add(pxx, level + 0.56, -zF - 0.07, 0.12, 1.12, 0.12, picket);
      boxes.add(pxx, level + 1.145, -zF - 0.07, 0.17, 0.05, 0.17, 0xe4ded0);
    }

    // ---- the bench ----
    bench(camX - 0.1 * wide, -4.25, 1.8, 1, 0x9a5b2c, iron);

    // ---- the lamppost ----
    const lx = camX - 0.33 * wide;
    const lz = -4.3;
    cyl.add(lx, level + 0.3, lz, 0.28, 0.6, 0.28, iron);
    cyl.add(lx, level + 0.66, lz, 0.2, 0.12, 0.2, iron);
    cyl.add(lx, level + 0.6 + 1.35, lz, 0.11, 2.7, 0.11, iron);
    boxes.add(lx, level + 2.92, lz, 0.5, 0.04, 0.04, iron);
    boxes.add(lx, level + 3.33, lz, 0.34, 0.05, 0.34, iron);
    lamps.add(lx, level + 3.56, lz, 0.25, 0.4, 0.25, 0xffffff);
    for (let i = 0; i < 4; i++) {
      boxes.add(lx + (i % 2 ? 0.14 : -0.14), level + 3.56, lz + (i < 2 ? 0.14 : -0.14), 0.03, 0.42, 0.03, iron);
    }
    boxes.add(lx, level + 3.8, lz, 0.46, 0.06, 0.46, iron);
    boxes.add(lx, level + 3.89, lz, 0.22, 0.12, 0.22, iron);
    boxes.add(lx, level + 4.0, lz, 0.06, 0.14, 0.06, iron);
    glow(lx, level + 3.56, lz + 0.22, dusk ? 3.4 : 1.3, 0xffb45a, dusk ? 0.85 : 0.22);
    if (dusk && glowTex) {
      const pool = new THREE.Mesh(flatGeo, new THREE.MeshBasicMaterial({
        map: glowTex, color: 0xffa94d, blending: THREE.AdditiveBlending,
        transparent: true, depthWrite: false, opacity: 0.36, fog: false,
      }));
      pool.position.set(lx, level + 0.03, lz + 0.5);
      pool.scale.set(7.5, 1, 5);
      group.add(pool);
    }

    // ---- the flower bed ----
    const bx = camX + 0.27 * wide;
    const bz = -4.9;
    const brx = clamp(0.13 * wide, 1.2, 2.4);
    const brz = 0.85;
    const soil = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 1.06, 0.16, 32),
      new THREE.MeshStandardMaterial({ color: 0x3d2b1f, roughness: 1 }),
    );
    soil.position.set(bx, level + 0.08, bz);
    soil.scale.set(brx, 1, brz);
    soil.receiveShadow = true;
    group.add(soil);
    const stoneCols = [0xb8b2a6, 0xa39d92, 0xc7c1b4];
    const nst = 28;
    for (let i = 0; i < nst; i++) {
      const a = i / nst * Math.PI * 2;
      boxes.add(
        bx + Math.cos(a) * (brx + 0.07), level + 0.09, bz + Math.sin(a) * (brz + 0.07),
        0.26, 0.16 + 0.05 * rnd(), 0.14, stoneCols[i % 3], 0, -a + Math.PI / 2, 0,
      );
    }
    const blobGeo = new THREE.IcosahedronGeometry(0.5, 1);
    const blobMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, flatShading: false });
    const blobs = batch(blobGeo, blobMat, true);
    const greens = [0x3f8f3a, 0x4fa446, 0x2f7a35, 0x66b04c];
    for (let i = 0; i < 16; i++) {
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd()) * 0.82;
      const sx = 0.5 + 0.35 * rnd();
      blobs.add(bx + Math.cos(a) * r * brx, level + 0.2 + sx * 0.14, bz + Math.sin(a) * r * brz, sx, sx * 0.55, sx * 0.8, greens[i % 4]);
    }
    const petals = [0xff5a7a, 0xffc531, 0xf6f1ff, 0xb267e6, 0xff7a2f, 0xff3d55];
    for (let i = 0; i < 56; i++) {
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd()) * 0.86;
      const fx = bx + Math.cos(a) * r * brx;
      const fz = bz + Math.sin(a) * r * brz;
      const hy = 0.34 + 0.3 * rnd();
      const d = 0.13 + 0.08 * rnd();
      boxes.add(fx, level + 0.14 + (hy - 0.14) / 2, fz, 0.022, hy - 0.14, 0.022, 0x3f8f3a);
      blobs.add(fx, level + hy, fz, d, d * 0.8, d, petals[Math.floor(rnd() * petals.length) % petals.length]);
    }
    blobs.build();
  }

  // =====================================================================
  // BOTH: the foreground, kept under the sight line, and the birds
  // =====================================================================
  function buildForeground() {
    if (!(eye > 0.05)) return;
    const zLo = 2.2;
    const zHi = 0.85 * D;
    if (zHi <= zLo) return;
    const lim = (z) => 0.7 * eye * z / D;

    // tufts: six blades, lit like the ground they stand on
    const tp = [];
    const tn = [];
    for (let b = 0; b < 6; b++) {
      const a = b / 6 * Math.PI * 2 + 0.3;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const bxx = ca * 0.14;
      const bzz = sa * 0.14;
      const lean = 0.34 + (b % 3) * 0.1;
      const hgt = 0.72 + (b % 2) * 0.28;
      tp.push(bxx - sa * 0.07, 0, bzz + ca * 0.07, bxx + sa * 0.07, 0, bzz - ca * 0.07, ca * lean, hgt, sa * lean);
      tn.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
    }
    const tuftGeo = new THREE.BufferGeometry();
    tuftGeo.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3));
    tuftGeo.setAttribute('normal', new THREE.Float32BufferAttribute(tn, 3));
    const tuftMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide });
    const tufts = batch(tuftGeo, tuftMat, false);
    const tuftCols = [0x5fae3a, 0x74bd45, 0x4f9c36, 0x86c64a];
    for (let i = 0; i < 260; i++) {
      const z = zLo + (zHi - zLo) * Math.pow(rnd(), 0.8);
      const halfW = 0.56 * wide * (D - z) / D;
      const x = camX + (rnd() * 2 - 1) * halfW;
      const near = (D - z) / D;
      const want = Math.min(0.34, Math.max(0.1 + 0.08 * rnd(), 4.5 * px * near));
      const h = Math.min(want, 0.8 * lim(z));
      if (h < 0.015) continue;
      tufts.add(x, level, z, h * 1.15, h, h * 1.15, tuftCols[i % 4], 0, rnd() * Math.PI, 0);
    }
    tufts.build();

    // daisies, and the odd buttercup, in drifts
    const daisyTex = tex('field-daisy', 64, 64, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2;
      const R = w * 0.46;
      for (let i = 0; i < 14; i++) {
        g.save();
        g.translate(cx, cy);
        g.rotate(i / 14 * Math.PI * 2);
        g.fillStyle = i % 2 ? '#ffffff' : '#f1efe6';
        g.beginPath();
        g.ellipse(R * 0.56, 0, R * 0.44, R * 0.16, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      g.fillStyle = '#f2b90f';
      g.beginPath();
      g.arc(cx, cy, R * 0.28, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#d98a06';
      g.beginPath();
      g.arc(cx + R * 0.05, cy + R * 0.05, R * 0.13, 0, Math.PI * 2);
      g.fill();
    });
    if (!daisyTex) return;
    const daisyGeo = new THREE.PlaneGeometry(1, 1);
    daisyGeo.rotateX(-0.96);
    const daisyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, map: daisyTex, alphaTest: 0.3, roughness: 0.8, side: THREE.DoubleSide,
    });
    const daisies = batch(daisyGeo, daisyMat, false, false);
    const drifts = 26;
    for (let d = 0; d < drifts; d++) {
      const z0 = zLo + (zHi - zLo) * Math.pow(rnd(), 0.8);
      const near0 = (D - z0) / D;
      const x0 = camX + (rnd() * 2 - 1) * 0.52 * wide * near0;
      const spread = Math.max(0.3, 0.035 * wide * near0);
      const butter = rnd() < 0.25;
      const n = 5 + Math.floor(rnd() * 6);
      for (let i = 0; i < n; i++) {
        const z = clamp(z0 + (rnd() - 0.5) * spread * 1.4, zLo, zHi);
        const x = x0 + (rnd() - 0.5) * spread * 2.4;
        const near = (D - z) / D;
        const want = clamp(1.7 * px * near, 0.026, 0.09) * (0.8 + 0.4 * rnd());
        const r = Math.min(want, (0.85 * lim(z) - 0.004) / 1.15);
        if (r < 0.008) continue;
        const size = 2 * r;
        daisies.add(x, level + 0.287 * size + 0.004, z, size, size, size, butter ? 0xffe45c : 0xffffff, 0, (rnd() - 0.5) * 0.8, 0);
      }
    }
    daisies.build();
  }

  function buildBirds() {
    const nb = park ? 3 : 5;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([
      0, 0.1, 0, 0, -0.07, 0, -1, 0.46, 0,
      0, 0.1, 0, 1, 0.46, 0, 0, -0.07, 0,
      -0.16, 0.02, 0, 0.16, 0.02, 0, 0, -0.16, 0,
    ], 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute([
      0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1,
    ], 3));
    const mat = new THREE.MeshStandardMaterial({ color: dusk ? 0x242a36 : 0x39404a, roughness: 1, side: THREE.DoubleSide });
    const birds = new THREE.InstancedMesh(g, mat, nb);
    birds.frustumCulled = false;
    group.add(birds);

    const zb = -(0.55 * wide);
    const deep = (D - zb) / D;
    const bLeft = camX - 0.8 * wide * deep;
    const bSpan = 1.6 * wide * deep;
    const bSpd = 0.03 * wide;
    const bBob = 0.006 * wide;
    const size = Math.max(0.22, 5 * px * deep);
    const lead = rnd() * bSpan;
    const yBase = eye + 0.13 * wide * deep;
    const off = new Float32Array(nb);
    const by = new Float32Array(nb);
    const bzz = new Float32Array(nb);
    const ph = new Float32Array(nb);
    const sz = new Float32Array(nb);
    for (let i = 0; i < nb; i++) {
      const rank = Math.ceil(i / 2);
      const side = i % 2 ? 1 : -1;
      off[i] = lead - rank * size * 3.4 + (rnd() - 0.5) * size;
      by[i] = yBase + side * rank * size * 1.5 + (rnd() - 0.5) * size;
      bzz[i] = zb - rank * size * 2;
      ph[i] = rnd() * 6.283;
      sz[i] = size * (0.85 + 0.3 * rnd());
    }
    anim.push((n) => {
      const s = n * 0.001;
      for (let i = 0; i < nb; i++) {
        let x = (off[i] + bSpd * s) % bSpan;
        if (x < 0) x += bSpan;
        let fl = Math.sin(s * 7.2 + ph[i] * 3);
        if (fl > -0.1 && fl < 0.1) fl = fl < 0 ? -0.1 : 0.1;
        P.set(bLeft + x, by[i] + Math.sin(s * 0.5 + ph[i]) * bBob, bzz[i]);
        S.set(sz[i], sz[i] * fl, sz[i]);
        M.compose(P, Q0, S);
        birds.setMatrixAt(i, M);
      }
      birds.instanceMatrix.needsUpdate = true;
    });
  }

  // ---------- build, and never let one part take the stage down ----------
  const safely = (fn) => { try { fn(); } catch (e) { /* the rest still stands */ } };
  safely(park ? buildPark : buildField);
  safely(buildForeground);
  safely(buildBirds);
  safely(() => { boxes.build(); });
  safely(() => { cyl.build(); });
  safely(() => { lamps.build(); });

  return (t, now, done) => {
    const n = typeof now === 'number' && isFinite(now) ? now : 0;
    for (let i = 0; i < anim.length; i++) anim[i](n);
  };
}
