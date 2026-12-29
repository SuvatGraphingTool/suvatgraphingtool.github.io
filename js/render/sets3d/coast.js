// A sandstone sea cliff at sunset: surf at the foot of the face and round the rocks, sea stacks
// standing off behind the motion, a small lighthouse, a post-and-rail fence, a wind-bent tree and
// grass on the top, and gulls wheeling over the water. Everything here is behind the plane of the
// motion (z <= -2.5) except foam, which lies flat on the sea.

const CLIFF_Z_FRONT = 11;
const CLIFF_Z_BACK = -59;
const TAU = Math.PI * 2;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lcg = (seed) => {
  let s = seed;
  return () => ((s = (s * 48271) % 2147483647) / 2147483647);
};

function paintSurf(seed) {
  return (g, w, h) => {
    const r = lcg(seed);
    const k = w / 128;
    g.clearRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0.97)');
    gr.addColorStop(0.3, 'rgba(255,252,246,0.82)');
    gr.addColorStop(0.7, 'rgba(255,249,240,0.4)');
    gr.addColorStop(1, 'rgba(255,249,240,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = '#000';
    for (let i = 0; i < 340; i++) {
      const u = 0.12 + 0.88 * Math.sqrt(r());
      const x = u * w;
      const y = r() * h;
      const rad = (1.5 + r() * 7) * (0.5 + u) * k;
      g.globalAlpha = 0.3 + 0.7 * r() * u;
      for (let j = -1; j <= 1; j++) {
        g.beginPath();
        g.ellipse(x, y + j * h, rad * 0.8, rad * 1.5, 0, 0, TAU);
        g.fill();
      }
    }
    g.globalAlpha = 1;
    const n = 9;
    for (let i = 0; i < n; i++) {
      const y = ((i + r() * 0.6) / n) * h;
      const rad = (h / n) * (0.32 + 0.3 * r());
      for (let j = -1; j <= 1; j++) {
        g.beginPath();
        g.arc(w + rad * 0.3, y + j * h, rad, 0, TAU);
        g.fill();
      }
    }
    g.globalCompositeOperation = 'source-over';
    g.strokeStyle = 'rgba(255,255,255,0.5)';
    g.lineWidth = 1.6 * k;
    for (let i = 0; i < 5; i++) {
      const x0 = w * (0.36 + 0.115 * i);
      g.beginPath();
      for (let y = 0; y <= h; y += 8) {
        const x = x0 + Math.sin((y / h) * TAU * (2 + i) + i * 1.7) * w * 0.05;
        if (y === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
    }
  };
}

function paintRing(g, w, h) {
  const r = lcg(7717);
  const c = w / 2;
  g.clearRect(0, 0, w, h);
  const gr = g.createRadialGradient(c, c, 0, c, c, c);
  gr.addColorStop(0, 'rgba(255,255,255,0)');
  gr.addColorStop(0.34, 'rgba(255,255,255,0)');
  gr.addColorStop(0.5, 'rgba(255,255,255,0.95)');
  gr.addColorStop(0.64, 'rgba(255,251,244,0.66)');
  gr.addColorStop(0.85, 'rgba(255,249,240,0.22)');
  gr.addColorStop(1, 'rgba(255,249,240,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = '#000';
  for (let i = 0; i < 150; i++) {
    const q = 0.52 + 0.48 * Math.sqrt(r());
    const a = r() * TAU;
    g.globalAlpha = 0.35 + 0.65 * r() * q;
    g.beginPath();
    g.arc(c + Math.cos(a) * q * c, c + Math.sin(a) * q * c, (1.2 + r() * 5) * (w / 128) * (0.4 + q), 0, TAU);
    g.fill();
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
}

function paintGlow(g, w, h) {
  const c = w / 2;
  g.clearRect(0, 0, w, h);
  const gr = g.createRadialGradient(c, c, 0, c, c, c);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.12, 'rgba(255,238,200,0.85)');
  gr.addColorStop(0.35, 'rgba(255,205,140,0.32)');
  gr.addColorStop(1, 'rgba(255,190,120,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
}

export function dress(ctx) {
  const noop = () => {};
  if (!ctx || !ctx.THREE || !ctx.scene) return noop;
  const { THREE, scene, f } = ctx;
  const G = new THREE.Group();
  G.name = 'coast-dressing';

  try {
    const rnd = typeof ctx.rnd === 'function' ? ctx.rnd : lcg(90210);
    const wide = ctx.wide > 0 ? ctx.wide : 40;
    const D = ctx.D > 0 ? ctx.D : 1.25 * wide;
    const camX = Number.isFinite(ctx.camX) ? ctx.camX : 0;
    const px = ctx.px > 0 ? ctx.px : wide / 1000;
    const level = Number.isFinite(ctx.level) ? ctx.level : 0;
    const sc = (f && f.scene) || {};
    const props = Array.isArray(sc.props) ? sc.props : [];
    const cp = props.find((p) => p && p.kind === 'cliff') || null;
    const cx = cp && Number.isFinite(cp.x) ? cp.x
      : (sc.box && Number.isFinite(sc.box.xLo) ? sc.box.xLo : camX - wide * 0.3);
    const top = cp && Number.isFinite(cp.h) ? cp.h : level + 20;
    const ch = Math.max(4, top - level);
    const tex = (name, w, h, paint) => {
      try { return typeof ctx.tex === 'function' ? ctx.tex(name, w, h, paint, true) : null; } catch (e) { return null; }
    };
    // The world x that is seen at screen-plane x `xs` from depth z.
    const at = (xs, z) => camX + (xs - camX) * (D - z) / D;
    const left = camX - wide / 2;
    const avail = Math.max(0, cx - left);
    const sw = Math.max(8, camX + wide / 2 - cx);

    /* ── Rocks: sea stacks and boulders, one flat-shaded mesh ───────────────── */
    const rp = [], rc = [], ri = [];
    const ringData = [];
    const cA = new THREE.Color(0xd9a066), cB = new THREE.Color(0xa8643c);
    const cWet = new THREE.Color(0x35261f), cTop = new THREE.Color(0x7a8440), tc = new THREE.Color();
    const rock = (x0, z0, r, h, ns, nUp, green) => {
      const base = rp.length / 3;
      const y2 = Math.min(0.9, Math.max(0.2, h * 0.35));
      const ys = [level - 1.4, level + 0.05, level + y2];
      for (let k = 1; k <= nUp; k++) ys.push(level + y2 + (h - y2) * k / nUp);
      const nr = ys.length;
      const ex = 0.88 + rnd() * 0.26, ez = 0.88 + rnd() * 0.26;
      const lx = (rnd() - 0.5) * 0.5 * r, lz = (rnd() - 0.5) * 0.25 * r;
      const p1 = rnd() * TAU, p2 = rnd() * TAU, tw = rnd() * TAU;
      for (let j = 0; j < nr; j++) {
        const t = j / (nr - 1);
        let rr = r * (0.58 + 0.42 * Math.pow(1 - t, 0.8)) * (1 + 0.1 * Math.sin(t * 10 + p1));
        if (j === 0) rr *= 1.12;
        if (j === 1) rr *= 0.9;
        if (j === nr - 1) rr *= 0.62;
        const wet = j < 2 ? 1 : (j === 2 ? 0.45 : 0);
        const jit = j > 2 && j < nr - 1 ? 0.3 * (h - y2) / nUp : 0;
        for (let i = 0; i < ns; i++) {
          const a = (i / ns) * TAU + tw + j * 0.21;
          const q = rr * (1 + (rnd() - 0.5) * 0.28);
          const y = ys[j] + (rnd() - 0.5) * jit;
          rp.push(x0 + lx * t + Math.cos(a) * q * ex, y, z0 + lz * t + Math.sin(a) * q * ez);
          tc.copy(cA).lerp(cB, 0.5 + 0.5 * Math.sin(y * 1.7 + p2 + Math.cos(a) * 0.5));
          tc.multiplyScalar(0.86 + rnd() * 0.28);
          if (green && j === nr - 1) tc.lerp(cTop, 0.55);
          if (wet) tc.lerp(cWet, wet * 0.86);
          rc.push(tc.r, tc.g, tc.b);
        }
      }
      rp.push(x0 + lx, ys[nr - 1] + r * 0.16, z0 + lz);
      tc.copy(green ? cTop : cA).multiplyScalar(0.95);
      rc.push(tc.r, tc.g, tc.b);
      const apex = base + nr * ns;
      for (let j = 0; j < nr - 1; j++) {
        for (let i = 0; i < ns; i++) {
          const a = base + j * ns + i, b = base + j * ns + (i + 1) % ns;
          const d = a + ns, c = b + ns;
          ri.push(a, d, b, b, d, c);
        }
      }
      for (let i = 0; i < ns; i++) {
        ri.push(base + (nr - 1) * ns + i, apex, base + (nr - 1) * ns + (i + 1) % ns);
      }
      ringData.push(x0, z0, r * 1.9 * Math.max(ex, ez), rnd() * TAU);
    };

    const H = clamp(ch, 8, 45);
    const STACKS = [
      [0.62, -13, 0.5, 0.105], [0.3, -7, 0.26, 0.075], [0.82, -25, 0.38, 0.1],
      [0.46, -40, 0.7, 0.15], [0.95, -52, 0.46, 0.13], [0.14, -21, 0.18, 0.07],
    ];
    for (const s of STACKS) {
      const r = Math.max(0.9, s[3] * H * (0.85 + 0.3 * rnd()));
      const h = Math.max(2, s[2] * H * (0.9 + 0.2 * rnd()));
      const z = Math.min(s[1], -4 - 1.5 * r);
      const x = Math.max(at(cx + s[0] * sw, z), cx + 1.6 * r + 0.6);
      rock(x, z, r, h, 11, clamp(Math.round(h / 2), 3, 8), h > 5);
      const nb = 1 + Math.floor(rnd() * 2);
      for (let k = 0; k < nb; k++) {
        const br = r * (0.28 + 0.25 * rnd());
        const a = rnd() * TAU;
        const bz = Math.min(z + Math.sin(a) * r * 1.6, -4 - 1.5 * br);
        const bx = Math.max(x + Math.cos(a) * r * 1.7, cx + br);
        rock(bx, bz, br, Math.max(0.5, br * (0.7 + 0.6 * rnd())), 7, 2, false);
      }
    }
    const nFoot = clamp(Math.round(wide / 5), 6, 12);
    for (let k = 0; k < nFoot; k++) {
      const br = 0.5 + rnd() * 1.1;
      const z = -4 - 1.5 * br - Math.pow(rnd(), 1.4) * 30;
      rock(cx + 0.3 + rnd() * 2.6 + br * 0.5, z, br, Math.max(0.5, br * (0.6 + 0.7 * rnd())), 7, 2, false);
    }
    const rockGeo = new THREE.BufferGeometry();
    rockGeo.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
    rockGeo.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3));
    rockGeo.setIndex(ri);
    rockGeo.computeVertexNormals();
    const rocks = new THREE.Mesh(rockGeo, new THREE.MeshStandardMaterial({
      vertexColors: true, flatShading: false, roughness: 0.93, metalness: 0,   // (weathered smooth, not cut glass)
    }));
    rocks.castShadow = true;
    rocks.receiveShadow = true;
    G.add(rocks);

    /* ── Surf: the foot of the face, the foot of the front, and round each rock ── */
    const W = clamp(0.035 * wide, 1.2, 3.2);
    const texA = tex('coast-surf-a', 128, 512, paintSurf(1301));
    const texB = tex('coast-surf-b', 128, 512, paintSurf(8807));
    const texR = tex('coast-surf-ring', 128, 128, paintRing);
    const foamMat = (map, opacity) => new THREE.MeshStandardMaterial({
      map: map || null, color: 0xffffff, emissive: 0x3d3530, roughness: 1, metalness: 0,
      transparent: true, opacity: map ? opacity : opacity * 0.3, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    });
    const strip = (len, tile) => {
      const g = new THREE.BufferGeometry();
      const v = len / tile;
      g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 0, len, 0, 0, len], 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, v, 0, v], 2));
      g.setIndex([0, 2, 1, 0, 3, 2]);
      return g;
    };
    const zLimit = 0.9 * D - 0.1;
    const Wf = Math.min(W, zLimit - CLIFF_Z_FRONT);
    const hasFront = Wf > 0.4;
    const zEnd = Math.min(hasFront ? CLIFF_Z_FRONT + Wf * 0.8 : CLIFF_Z_FRONT, zLimit);
    const sideLen = Math.max(1, zEnd - CLIFF_Z_BACK);
    const matA = foamMat(texA, 0.9), matB = foamMat(texB, 0.6);
    const surfA = new THREE.Mesh(strip(sideLen, W * 4), matA);
    surfA.position.set(cx - 0.05, level + 0.02, CLIFF_Z_BACK);
    const surfB = new THREE.Mesh(strip(sideLen, W * 6.4), matB);
    surfB.position.set(cx - 0.05, level + 0.03, CLIFF_Z_BACK);
    let surfF = null;
    if (hasFront) {
      const lenF = clamp(cx - at(left, CLIFF_Z_FRONT) + 4, 4, 240);
      surfF = new THREE.Mesh(strip(lenF, Wf * 4), matA);
      surfF.position.set(cx + 0.2, level + 0.025, CLIFF_Z_FRONT - 0.05);
      surfF.rotation.y = -Math.PI / 2;
    }
    for (const m of [surfA, surfB, surfF]) {
      if (!m) continue;
      m.renderOrder = 3;
      m.receiveShadow = true;
      G.add(m);
    }
    const nRings = ringData.length / 4;
    const ringGeo = new THREE.PlaneGeometry(2, 2);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMesh = new THREE.InstancedMesh(ringGeo, foamMat(texR, 0.92), Math.max(1, nRings));
    ringMesh.count = nRings;
    ringMesh.frustumCulled = false;
    ringMesh.renderOrder = 4;
    ringMesh.receiveShadow = true;
    G.add(ringMesh);

    /* ── Clifftop: lighthouse, fence and tree baked into one mesh ───────────── */
    const parts = [];
    const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion();
    const S = new THREE.Vector3(), E = new THREE.Euler();
    const add = (geo, hex, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
      M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz));
      geo.applyMatrix4(M);
      parts.push({ geo, color: new THREE.Color(hex) });
    };

    // The lighthouse.
    const Hl = clamp(0.15 * wide, 4.5, 8);
    const u = Hl / 7;
    const rb = 0.95 * u, rTop = 0.6 * u;
    const lz = -11;
    const lx = Math.min(at(cx - clamp(avail * 0.5, 2.8, 9), lz), cx - 1 - rb * 1.6);
    const y0 = top - 0.1;
    const yb = y0 + 0.5 * u;
    const Ht = 4.4 * u;
    const yt = yb + Ht;
    const rAt = (t) => rb + (rTop - rb) * t;
    add(new THREE.CylinderGeometry(rb * 1.3, rb * 1.42, 0.5 * u, 18), 0x9c9285, lx, y0 + 0.25 * u, lz);
    const BANDS = [[0, 0.36, 0xf3efe6], [0.36, 0.62, 0xb23a2c], [0.62, 1, 0xf3efe6]];
    for (const b of BANDS) {
      add(new THREE.CylinderGeometry(rAt(b[1]), rAt(b[0]), (b[1] - b[0]) * Ht, 20, 1, true), b[2],
        lx, yb + (b[0] + b[1]) * 0.5 * Ht, lz);
    }
    add(new THREE.CylinderGeometry(rTop * 1.62, rTop * 1.5, 0.14 * u, 20), 0x2b2726, lx, yt + 0.07 * u, lz);
    add(new THREE.TorusGeometry(rTop * 1.56, 0.035 * u, 5, 20), 0x2b2726, lx, yt + 0.62 * u, lz, Math.PI / 2);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.2;
      add(new THREE.CylinderGeometry(0.025 * u, 0.025 * u, 0.5 * u, 4), 0x2b2726,
        lx + Math.cos(a) * rTop * 1.56, yt + 0.38 * u, lz + Math.sin(a) * rTop * 1.56);
    }
    const lampY = yt + 0.14 * u + 0.4 * u;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.3;
      add(new THREE.BoxGeometry(0.05 * u, 0.8 * u, 0.05 * u), 0x2b2726,
        lx + Math.cos(a) * rTop * 0.95, lampY, lz + Math.sin(a) * rTop * 0.95, 0, -a, 0);
    }
    add(new THREE.ConeGeometry(rTop * 1.28, 0.62 * u, 16), 0x8c2f25, lx, yt + 0.94 * u + 0.31 * u, lz);
    add(new THREE.SphereGeometry(0.1 * u, 8, 6), 0x2b2726, lx, yt + 1.6 * u, lz);
    add(new THREE.BoxGeometry(0.5 * u, 1.0 * u, 0.14 * u), 0x2f4a44, lx, yb + 0.5 * u, lz + rAt(0.1) * 0.97);
    add(new THREE.BoxGeometry(0.22 * u, 0.36 * u, 0.1 * u), 0x1f2630, lx, yb + 0.48 * Ht, lz + rAt(0.48) * 0.99);
    add(new THREE.BoxGeometry(0.2 * u, 0.32 * u, 0.1 * u), 0x1f2630, lx, yb + 0.8 * Ht, lz + rAt(0.8) * 0.99);

    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xfff1cf, emissive: 0xffb347, emissiveIntensity: 2, roughness: 0.3, metalness: 0,
    });
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(rTop * 0.9, rTop * 0.9, 0.8 * u, 12), lampMat);
    lamp.position.set(lx, lampY, lz);
    G.add(lamp);
    const glowMat = new THREE.SpriteMaterial({
      map: tex('coast-lamp-glow', 128, 128, paintGlow), color: 0xffc070,
      blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0.6,
    });
    const glow = new THREE.Sprite(glowMat);
    glow.position.set(lx, lampY, lz);
    glow.scale.set(Hl * 0.6, Hl * 0.6, 1);
    G.add(glow);

    // The fence: a run behind the thrower, then back along the edge.
    const zf = -3;
    const xEnd = cx - 1.35;
    const sp = 2.1;
    const postH = 1.2;
    const xStart = Math.min(at(left - 2, zf), xEnd - sp);
    const nX = clamp(Math.ceil((xEnd - xStart) / sp), 1, 40);
    const nZ = 18;
    const post = (x, z) => {
      const hex = rnd() < 0.5 ? 0x7d6247 : 0x6f573f;
      add(new THREE.BoxGeometry(0.14, postH, 0.14), hex, x, top - 0.08 + postH / 2, z,
        (rnd() - 0.5) * 0.08, rnd() * 0.4, (rnd() - 0.5) * 0.08);
    };
    for (let i = 0; i <= nX; i++) {
      const x = xEnd - i * sp;
      post(x, zf);
      if (i < nX) {
        for (const hy of [0.46, 0.94]) {
          add(new THREE.BoxGeometry(sp + 0.12, 0.1, 0.04), 0x8c7052, x - sp / 2, top + hy, zf + 0.09,
            0, 0, (rnd() - 0.5) * 0.03);
        }
      }
    }
    for (let j = 1; j <= nZ; j++) {
      const z = zf - j * sp;
      post(xEnd, z);
      for (const hy of [0.46, 0.94]) {
        add(new THREE.BoxGeometry(0.04, 0.1, sp + 0.12), 0x8c7052, xEnd + 0.09, top + hy, z + sp / 2,
          (rnd() - 0.5) * 0.03, 0, 0);
      }
    }

    // The tree, bent inland by the sea wind, on the receding edge.
    const ts = clamp(0.035 * wide, 1.2, 1.9);
    const tx = cx - 2.4, tz = -20, ty = top - 0.1;
    const tv = new THREE.Vector3();
    const limb = (pts, r0, r1, hex) => {
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(tx + p[0] * ts, ty + p[1] * ts, tz + p[2] * ts)));
      const tub = 9, rad = 6;
      const g = new THREE.TubeGeometry(curve, tub, r0 * ts, rad, false);
      const A = g.attributes.position;
      for (let i = 0; i <= tub; i++) {
        curve.getPointAt(i / tub, tv);
        const k = (r0 + (r1 - r0) * (i / tub)) / r0;
        for (let j = 0; j <= rad; j++) {
          const n = i * (rad + 1) + j;
          if (n >= A.count) break;
          A.setXYZ(n, tv.x + (A.getX(n) - tv.x) * k, tv.y + (A.getY(n) - tv.y) * k, tv.z + (A.getZ(n) - tv.z) * k);
        }
      }
      parts.push({ geo: g, color: new THREE.Color(hex) });
    };
    limb([[0, 0, 0], [-0.15, 0.9, 0.05], [-0.6, 1.7, 0], [-1.4, 2.3, -0.1], [-2.3, 2.6, 0]], 0.17, 0.05, 0x4b3a2c);
    limb([[-0.6, 1.7, 0], [-1.2, 2.5, 0.35], [-2.0, 2.95, 0.5]], 0.08, 0.03, 0x4b3a2c);
    limb([[-0.3, 1.2, 0], [-0.9, 1.6, -0.35], [-1.9, 1.95, -0.6]], 0.07, 0.03, 0x4b3a2c);
    const LEAVES = [
      [-2.3, 2.75, 0, 0.95], [-1.6, 2.8, 0.3, 0.8], [-2.9, 2.55, -0.1, 0.72], [-1.2, 2.5, -0.35, 0.6],
      [-2.0, 3.1, 0.5, 0.6], [-1.9, 2.0, -0.6, 0.55], [-3.4, 2.35, 0.1, 0.46], [-0.8, 2.25, 0.2, 0.45],
    ];
    const GREENS = [0x4a5a2a, 0x5d6b30, 0x3c4a24, 0x66702f];
    for (let i = 0; i < LEAVES.length; i++) {
      const l = LEAVES[i];
      const q = l[3] * ts;
      add(new THREE.IcosahedronGeometry(1, 1), GREENS[i % GREENS.length],
        tx + l[0] * ts, ty + l[1] * ts, tz + l[2] * ts,
        0, rnd() * TAU, 0.1 + (rnd() - 0.5) * 0.2, q * 1.25, q * 0.5, q * 0.9);
    }

    // Bake the parts into one geometry.
    let nv = 0, ni = 0;
    for (const p of parts) {
      const c = p.geo.attributes.position.count;
      nv += c;
      ni += p.geo.index ? p.geo.index.count : c;
    }
    const bp = new Float32Array(nv * 3), bn = new Float32Array(nv * 3), bc = new Float32Array(nv * 3);
    const bi = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let vo = 0, io = 0;
    for (const p of parts) {
      const g = p.geo, A = g.attributes.position, N = g.attributes.normal;
      for (let i = 0; i < A.count; i++) {
        const o = (vo + i) * 3;
        bp[o] = A.getX(i); bp[o + 1] = A.getY(i); bp[o + 2] = A.getZ(i);
        if (N) { bn[o] = N.getX(i); bn[o + 1] = N.getY(i); bn[o + 2] = N.getZ(i); } else { bn[o + 1] = 1; }
        bc[o] = p.color.r; bc[o + 1] = p.color.g; bc[o + 2] = p.color.b;
      }
      if (g.index) {
        const I = g.index;
        for (let i = 0; i < I.count; i++) bi[io++] = I.getX(i) + vo;
      } else {
        for (let i = 0; i < A.count; i++) bi[io++] = vo + i;
      }
      vo += A.count;
      g.dispose();
    }
    const bakeGeo = new THREE.BufferGeometry();
    bakeGeo.setAttribute('position', new THREE.BufferAttribute(bp, 3));
    bakeGeo.setAttribute('normal', new THREE.BufferAttribute(bn, 3));
    bakeGeo.setAttribute('color', new THREE.BufferAttribute(bc, 3));
    bakeGeo.setIndex(new THREE.BufferAttribute(bi, 1));
    const topMesh = new THREE.Mesh(bakeGeo, new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.82, metalness: 0,
    }));
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    G.add(topMesh);

    /* ── Grass tufts on the top ─────────────────────────────────────────────── */
    const gp = [], gc = [], gn = [], gi = [];
    const blades = 6;
    for (let b = 0; b < blades; b++) {
      const a = (b / blades) * TAU + rnd() * 0.6;
      const dx = Math.cos(a), dz = Math.sin(a);
      const lean = 0.2 + 0.3 * rnd(), hgt = 0.7 + 0.3 * rnd(), w = 0.07;
      const bx = dx * 0.08, bz = dz * 0.08;
      const mx = bx + dx * lean * 0.35 - 0.08, mz = bz + dz * lean * 0.35;
      const o = gp.length / 3;
      gp.push(bx + dz * w, 0, bz - dx * w, bx - dz * w, 0, bz + dx * w,
        mx + dz * w * 0.6, 0.55 * hgt, mz - dx * w * 0.6, mx - dz * w * 0.6, 0.55 * hgt, mz + dx * w * 0.6,
        bx + dx * lean - 0.26, hgt, bz + dz * lean);
      gc.push(0.42, 0.42, 0.42, 0.42, 0.42, 0.42, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1.05, 1.05, 1.05);
      for (let k = 0; k < 5; k++) gn.push(0, 1, 0);
      gi.push(o, o + 1, o + 3, o, o + 3, o + 1, o, o + 3, o + 2, o, o + 2, o + 3,
        o + 2, o + 3, o + 4, o + 2, o + 4, o + 3);
    }
    const tuftGeo = new THREE.BufferGeometry();
    tuftGeo.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
    tuftGeo.setAttribute('normal', new THREE.Float32BufferAttribute(gn, 3));
    tuftGeo.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3));
    tuftGeo.setIndex(gi);
    const nTufts = clamp(Math.round(wide * 3.2), 70, 260);
    const tufts = new THREE.InstancedMesh(tuftGeo, new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.9, metalness: 0,
    }), nTufts);
    const tuftH = clamp(Math.max(0.32, 7 * px), 0.32, 0.8);
    const dry = new THREE.Color(0xc2a550), lush = new THREE.Color(0x6f8c3b);
    for (let i = 0; i < nTufts; i++) {
      const z = -2.6 - Math.pow(rnd(), 1.6) * 26;
      let x = Math.min(at(left - 1 + rnd() * (avail + 1), z), cx - 1.05 - rnd() * 0.5);
      if (rnd() < 0.3) x = cx - 1.05 - rnd() * 2.2;
      if (Math.hypot(x - lx, z - lz) < rb * 1.6) x = lx - rb * 1.7 - rnd();
      const q = tuftH * (0.7 + 0.6 * rnd());
      M.compose(P.set(x, top - 0.02, z), Q.setFromEuler(E.set(0, rnd() * 0.5 - 0.25, 0)), S.set(q, q * (0.8 + 0.5 * rnd()), q));
      tufts.setMatrixAt(i, M);
      tufts.setColorAt(i, tc.copy(dry).lerp(lush, rnd()).multiplyScalar(0.85 + 0.3 * rnd()));
    }
    tufts.instanceMatrix.needsUpdate = true;
    if (tufts.instanceColor) tufts.instanceColor.needsUpdate = true;
    tufts.frustumCulled = false;
    tufts.receiveShadow = true;
    G.add(tufts);

    /* ── Gulls ──────────────────────────────────────────────────────────────── */
    const NG = wide > 30 ? 5 : 4;
    const wingGeo = (side) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([
        0.02 * side, 0.02, 0.09, 0.02 * side, 0.02, -0.07,
        0.27 * side, 0.05, 0.07, 0.27 * side, 0.05, -0.05,
        0.5 * side, 0.0, -0.035,
      ], 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute([
        1, 1, 1, 1, 1, 1, 0.78, 0.8, 0.82, 0.74, 0.76, 0.78, 0.05, 0.05, 0.06,
      ], 3));
      g.setIndex(side > 0 ? [0, 3, 1, 0, 2, 3, 2, 4, 3] : [0, 1, 3, 0, 3, 2, 2, 3, 4]);
      return g;
    };
    const wingMat = new THREE.MeshStandardMaterial({
      vertexColors: true, side: THREE.DoubleSide, roughness: 0.85, metalness: 0,
      emissive: 0x4a4038, emissiveIntensity: 0.6,
    });
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xf6f3ec, roughness: 0.8, metalness: 0, emissive: 0x3a322c, emissiveIntensity: 0.5,
    });
    const bodyGeo = new THREE.SphereGeometry(1, 8, 6);
    bodyGeo.scale(0.06, 0.055, 0.2);
    const wingR = new THREE.InstancedMesh(wingGeo(1), wingMat, NG);
    const wingL = new THREE.InstancedMesh(wingGeo(-1), wingMat, NG);
    const bodies = new THREE.InstancedMesh(bodyGeo, bodyMat, NG);
    for (const m of [wingR, wingL, bodies]) { m.frustumCulled = false; G.add(m); }
    const span = clamp(Math.max(1.4, 14 * px), 1.4, 2.4);
    const gd = new Float32Array(NG * 8);
    for (let i = 0; i < NG; i++) {
      const R = clamp(sw * (0.08 + 0.1 * rnd()), 2.5, 14);
      const gz = -(6 + rnd() * 16) - 0.55 * R;
      const gx = Math.max(at(cx + sw * (0.3 + 0.55 * rnd()), gz), cx + 1.5 + R);
      const o = i * 8;
      gd[o] = gx;
      gd[o + 1] = level + ch * (0.4 + 0.5 * rnd());
      gd[o + 2] = gz;
      gd[o + 3] = rnd() * TAU;
      gd[o + 4] = (rnd() < 0.5 ? -1 : 1) * (5 + 2 * rnd()) / R / 1000;
      gd[o + 5] = R;
      gd[o + 6] = rnd() * TAU;
      gd[o + 7] = span * (0.85 + 0.3 * rnd());
    }

    scene.add(G);

    /* ── Every frame: pure in `now` ─────────────────────────────────────────── */
    const mA = new THREE.Matrix4(), mB = new THREE.Matrix4(), mBody = new THREE.Matrix4();
    const mW = new THREE.Matrix4(), mT = new THREE.Matrix4(), vS = new THREE.Vector3();
    const glowBase = Hl * 0.55;

    return (t, now) => {
      const n = Number.isFinite(now) ? now : 0;

      // The wash: in and out against the face.
      const w1 = 0.5 + 0.5 * Math.sin(n * 0.00105);
      const w2 = 0.5 + 0.5 * Math.sin(n * 0.00105 - 1.9);
      surfA.scale.x = W * (0.62 + 0.38 * w1);
      surfB.scale.x = W * 1.7 * (0.6 + 0.4 * w2);
      matA.opacity = (texA ? 1 : 0.3) * (0.62 + 0.3 * w1);
      matB.opacity = (texB ? 1 : 0.3) * (0.3 + 0.35 * w2);
      if (surfF) surfF.scale.x = Wf * (0.62 + 0.38 * w1);
      if (texA && texA.offset) texA.offset.y = (n * 0.000014) % 1;
      if (texB && texB.offset) texB.offset.y = 1 - ((n * 0.000009) % 1);

      // Round the rocks.
      for (let i = 0; i < nRings; i++) {
        const o = i * 4;
        const q = ringData[o + 2] * (0.9 + 0.12 * Math.sin(n * 0.0013 + ringData[o + 3]));
        mT.makeScale(q, 1, q);
        mT.setPosition(ringData[o], level + 0.035, ringData[o + 1]);
        ringMesh.setMatrixAt(i, mT);
      }
      if (nRings) ringMesh.instanceMatrix.needsUpdate = true;

      // The lamp comes round.
      const flash = Math.pow(0.5 + 0.5 * Math.cos(n * 0.0012), 12);
      const gs = glowBase * (0.8 + 1.5 * flash);
      glow.scale.set(gs, gs, 1);
      glowMat.opacity = 0.45 + 0.55 * flash;
      lampMat.emissiveIntensity = 1.4 + 2.2 * flash;

      // The gulls.
      for (let i = 0; i < NG; i++) {
        const o = i * 8;
        const w = gd[o + 4];
        const th = gd[o + 3] + n * w;
        const R = gd[o + 5];
        const cs = Math.cos(th), sn = Math.sin(th);
        const dir = w > 0 ? 1 : -1;
        const x = gd[o] + R * cs;
        const y = gd[o + 1] + 0.8 * Math.sin(th * 2 + gd[o + 6]);
        const z = gd[o + 2] + R * 0.55 * sn;
        mA.makeRotationY(Math.atan2(-sn * dir, 0.55 * cs * dir));
        mB.makeRotationZ(-dir * 0.28);
        mBody.multiplyMatrices(mA, mB);
        const q = gd[o + 7];
        mBody.scale(vS.set(q, q, q));
        mBody.setPosition(x, y, z);
        const beat = clamp((Math.sin(n * 0.0007 + gd[o + 6] * 3) + 0.4) * 1.5, 0, 1);
        const a = 0.16 + 0.55 * beat * Math.sin(n * 0.0085 + gd[o + 6]);
        mW.makeRotationZ(a);
        mT.multiplyMatrices(mBody, mW);
        wingR.setMatrixAt(i, mT);
        mW.makeRotationZ(-a);
        mT.multiplyMatrices(mBody, mW);
        wingL.setMatrixAt(i, mT);
        bodies.setMatrixAt(i, mBody);
      }
      wingR.instanceMatrix.needsUpdate = true;
      wingL.instanceMatrix.needsUpdate = true;
      bodies.instanceMatrix.needsUpdate = true;
    };
  } catch (e) {
    if (G.parent) G.parent.remove(G);
    return noop;
  }
}
