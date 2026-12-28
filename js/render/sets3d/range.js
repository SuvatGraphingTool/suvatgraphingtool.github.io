// The Range set: "Dropping vs Firing a Bullet". An indoor ballistics hall, real metres throughout:
// polished concrete, acoustic baffles on the far (−z) side, an open rail on the near (+z) side for the
// cameras, steel trusses and light strips overhead, distance marks every 10 m, a sand berm and a sloped
// steel trap at the far end. At the firing point: a steel bench, a scoped bolt-action rifle in a machine
// rest with its muzzle at (0, h, 0), an electromagnetic release holding the dropped round beside it, a
// chronograph and a timer. Effects are pure functions of the motion's time t (scrubbing backwards works).
// The stage moves the two rounds; nothing here stands in x ∈ (0.05, xHi), y ∈ (0, h + 0.4), |z| < 0.25,
// nor in the column under the dropped round.

const G = 9.81;
const fin = (v, d) => (Number.isFinite(v) ? v : d);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

function lcg(seed) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

const VS = `
attribute float aSize; attribute float aAlpha; attribute vec3 aCol; attribute float aSeed;
uniform float uScale;
varying float vA; varying vec3 vC; varying float vS;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vA = aAlpha; vC = aCol; vS = aSeed;
  if (aAlpha < 0.002) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(aSize * uScale / max(0.05, -mv.z), 1.0, 1024.0);
}`;

const FS_SOFT = `
varying float vA; varying vec3 vC; varying float vS;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float r = length(c);
  if (r > 1.0) discard;
  vec2 o = vec2(vS * 37.0, vS * 91.0);
  float n = 0.6 * vnoise(c * 2.2 + o) + 0.4 * vnoise(c * 4.7 - o);
  float a = smoothstep(1.0, 0.15, r + (n - 0.5) * 0.7) * vA;
  if (a < 0.003) discard;
  gl_FragColor = vec4(vC * (0.82 + 0.36 * n) * (1.0 - 0.22 * c.y), a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const FS_HOT = `
varying float vA; varying vec3 vC; varying float vS;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float r = length(c);
  if (r > 1.0) discard;
  float a = (pow(1.0 - r, 2.2) + smoothstep(0.3, 0.0, r)) * vA;
  gl_FragColor = vec4(vC * a, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function dress(ctx) {
  const noop = () => {};
  try {
    const tick = build(ctx);
    return typeof tick === 'function' ? tick : noop;
  } catch (e) {
    try { console.error('sets3d range', e); } catch (_) { /* nothing */ }
    return noop;
  }
}

function build(ctx) {
  if (!ctx || !ctx.THREE || !ctx.scene) return null;
  const { THREE, scene } = ctx;
  const f = ctx.f || {};
  const rnd = typeof ctx.rnd === 'function' ? ctx.rnd : lcg(4242);
  const mkTex = (name, w, h, paint, srgb = true) => {
    try { if (typeof ctx.tex === 'function') return ctx.tex(name, w, h, paint, srgb) || null; } catch (e) { /* no texture */ }
    return null;
  };
  const rep = (t, rx, ry, ox = 0, oy = 0) => {
    if (!t) return null;
    try { const c = t.clone(); c.repeat.set(rx, ry); c.offset.set(ox, oy); c.needsUpdate = true; return c; } catch (e) { return t; }
  };

  // ── the motion, read once
  const bodies = Array.isArray(f.bodies) ? f.bodies : [];
  const B0 = bodies[0] || null, B1 = bodies[1] || null;
  const P = (b, t, out) => {
    try {
      const p = b && typeof b.pos === 'function' ? b.pos(t) : null;
      if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) { out.x = p.x; out.y = p.y; return true; }
    } catch (e) { /* no position */ }
    return false;
  };
  const Vl = (b, t, out) => {
    try {
      const v = b && typeof b.vel === 'function' ? b.vel(t) : null;
      if (v && Number.isFinite(v.x) && Number.isFinite(v.y)) { out.x = v.x; out.y = v.y; return true; }
    } catch (e) { /* no velocity */ }
    return false;
  };
  const sc = f.scene || {};
  const props = Array.isArray(sc.props) ? sc.props : [];
  let rifleProp = null;
  for (let i = 0; i < props.length; i++) if (props[i] && props[i].kind === 'rifle') { rifleProp = props[i]; break; }
  rifleProp = rifleProp || {};
  const tmp = { x: 0, y: 0 };
  let h = fin(rifleProp.h, NaN);
  if (!(h > 0.05)) h = P(B0, 0, tmp) ? tmp.y : 1.5;
  if (!(h > 0.05) || h > 20) h = 1.5;
  const MX = fin(rifleProp.x, 0);
  let u = Vl(B0, 0, tmp) ? Math.hypot(tmp.x, tmp.y) : 360;
  if (!(u > 1)) u = 360;
  const zd = clamp(fin(B1 && B1.z, -0.45), -2, -0.3);
  const tFall = Math.sqrt(2 * h / G);
  const tEndOf = (b) => { const v = fin(b && b.tEnd, fin(f.tMax, tFall)); return v > 0 ? v : tFall; };
  const tE = [tEndOf(B0), tEndOf(B1)];
  const tMax = Math.max(0.01, fin(f.tMax, Math.max(tE[0], tE[1])));
  const land = [{ x: MX + u * tE[0], y: 0 }, { x: MX, y: 0 }];
  P(B0, tE[0], land[0]); P(B1, tE[1], land[1]);
  const impact = [u, G * tE[1]];
  if (Vl(B0, tE[0], tmp)) impact[0] = Math.hypot(tmp.x, tmp.y);
  if (Vl(B1, tE[1], tmp)) impact[1] = Math.hypot(tmp.x, tmp.y);
  const box = sc.box || {};
  const xHi = clamp(Math.max(fin(box.xHi, 0), land[0].x + 2, MX + 20), 20, 4000);
  const X0 = -25, X1 = xHi + 30, L = X1 - X0, XC = (X0 + X1) / 2;
  const Z0 = -4.42, Z1 = 24, ZW = Z1 - Z0, ZC = (Z0 + Z1) / 2;
  const HY = 6.1;                                   // the ceiling

  const g = new THREE.Group();
  g.name = 'set-range';
  scene.add(g);

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const upV = new THREE.Vector3(0, 1, 0);
  const va = new THREE.Vector3();
  const std = (o) => new THREE.MeshStandardMaterial(o);

  function instanced(geo, mat, items, cast = false, recv = true, parent = g) {
    if (!items.length) return null;
    const m = new THREE.InstancedMesh(geo, mat, items.length);
    let useC = false;
    for (let i = 0; i < items.length; i++) if (items[i].c !== undefined) { useC = true; break; }
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      dummy.position.set(it.p[0], it.p[1], it.p[2]);
      if (it.q) dummy.quaternion.copy(it.q);
      else if (it.r) dummy.rotation.set(it.r[0], it.r[1], it.r[2]);
      else dummy.rotation.set(0, 0, 0);
      dummy.scale.set(it.s[0], it.s[1], it.s[2]);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      if (useC) m.setColorAt(i, col.set(it.c !== undefined ? it.c : 0xffffff));
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.castShadow = cast;
    m.receiveShadow = recv;
    m.frustumCulled = false;
    parent.add(m);
    return m;
  }
  const strutItem = (list, a, b, r, c) => {
    va.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = va.length() || 1e-3;
    const q = new THREE.Quaternion().setFromUnitVectors(upV, va.divideScalar(len));
    list.push({ p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], s: [r, len, r], q, c });
  };
  // a geometry moved into place (for merging)
  const placed = (geo, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz); dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix(); geo.applyMatrix4(dummy.matrix); return geo;
  };
  const strutGeo = (a, b, r, seg = 8) => {
    va.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = va.length() || 1e-3;
    const geo = new THREE.CylinderGeometry(r, r, len, seg);
    const q = new THREE.Quaternion().setFromUnitVectors(upV, va.divideScalar(len));
    const m = new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, new THREE.Vector3(1, 1, 1));
    geo.applyMatrix4(m);
    return geo;
  };
  function merge(list) {
    const parts = [];
    let n = 0;
    for (let i = 0; i < list.length; i++) {
      let p = list[i];
      if (!p || !p.attributes || !p.attributes.position) continue;
      if (p.index) p = p.toNonIndexed();
      if (!p.attributes.normal) p.computeVertexNormals();
      parts.push(p); n += p.attributes.position.count;
    }
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    let o = 0;
    for (let k = 0; k < parts.length; k++) {
      const p = parts[k].attributes.position, nn = parts[k].attributes.normal, uu = parts[k].attributes.uv;
      for (let i = 0; i < p.count; i++) {
        const j = o + i;
        pos[j * 3] = p.getX(i); pos[j * 3 + 1] = p.getY(i); pos[j * 3 + 2] = p.getZ(i);
        nor[j * 3] = nn.getX(i); nor[j * 3 + 1] = nn.getY(i); nor[j * 3 + 2] = nn.getZ(i);
        if (uu) { uv[j * 2] = uu.getX(i); uv[j * 2 + 1] = uu.getY(i); }
      }
      o += p.count;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    out.computeBoundingSphere();
    return out;
  }
  const mesh = (geo, mat, cast = true, recv = true, parent = g) => {
    const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; parent.add(m); return m;
  };
  // paint across the tile edges so a repeated texture has no seam
  const around = (w, hh, x, y, r, draw) => {
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const X = x + dx * w, Y = y + dy * hh;
      if (X + r < 0 || X - r > w || Y + r < 0 || Y - r > hh) continue;
      draw(X, Y);
    }
  };

  // ── textures, painted once
  const floorMap = mkTex('range-floor-6m', 1024, 1024, (c, w, hh) => {
    const q = lcg(11);
    c.fillStyle = '#8a8c8e'; c.fillRect(0, 0, w, hh);
    for (let i = 0; i < 70; i++) {
      const x = q() * w, y = q() * hh, r = 60 + q() * 240, light = q() < 0.5;
      const a = 0.025 + q() * 0.05;
      around(w, hh, x, y, r, (X, Y) => {
        const gr = c.createRadialGradient(X, Y, 0, X, Y, r);
        gr.addColorStop(0, light ? `rgba(255,255,250,${a})` : `rgba(35,36,40,${a})`);
        gr.addColorStop(1, light ? 'rgba(255,255,250,0)' : 'rgba(35,36,40,0)');
        c.fillStyle = gr; c.fillRect(X - r, Y - r, 2 * r, 2 * r);
      });
    }
    for (let i = 0; i < 26000; i++) {                // the aggregate, ground flush
      const v = 95 + (q() * 110) | 0, s = 1 + q() * 2.2;
      c.fillStyle = `rgba(${v},${v - 2},${v - 5},${0.3 + q() * 0.5})`;
      c.fillRect(q() * w, q() * hh, s, s);
    }
    for (let i = 0; i < 900; i++) {                  // a few polished stones
      const s = 2.5 + q() * 4.5, tone = q();
      c.fillStyle = tone < 0.4 ? 'rgba(60,58,55,0.55)' : tone < 0.75 ? 'rgba(170,160,142,0.5)' : 'rgba(120,112,104,0.55)';
      c.beginPath(); c.ellipse(q() * w, q() * hh, s, s * (0.5 + q() * 0.5), q() * 3, 0, Math.PI * 2); c.fill();
    }
    c.strokeStyle = 'rgba(30,30,32,0.12)'; c.lineWidth = 2;   // faint tyre arcs
    for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(q() * w, q() * hh, 200 + q() * 500, q() * 6, q() * 6 + 0.8); c.stroke(); }
    c.fillStyle = 'rgba(18,18,20,0.9)';             // the saw-cut expansion joints, both ways
    c.fillRect(0, 0, 3, hh); c.fillRect(w - 1, 0, 1, hh);
    c.fillRect(0, 0, w, 3); c.fillRect(0, hh - 1, w, 1);
    c.fillStyle = 'rgba(255,255,255,0.08)';
    c.fillRect(3, 0, 2, hh); c.fillRect(0, 3, w, 2);
  });
  const floorRough = mkTex('range-floor-rough', 512, 512, (c, w, hh) => {
    const q = lcg(12);
    c.fillStyle = 'rgb(100,100,100)'; c.fillRect(0, 0, w, hh);   // ≈ 0.39
    for (let i = 0; i < 40; i++) {                   // wet-looking, glossier patches
      const x = q() * w, y = q() * hh, r = 30 + q() * 140, v = 50 + (q() * 40 | 0);
      around(w, hh, x, y, r, (X, Y) => {
        const gr = c.createRadialGradient(X, Y, 0, X, Y, r);
        gr.addColorStop(0, `rgba(${v},${v},${v},0.7)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`);
        c.fillStyle = gr; c.fillRect(X - r, Y - r, 2 * r, 2 * r);
      });
    }
    c.strokeStyle = 'rgba(170,170,170,0.35)'; c.lineWidth = 1;    // scratches
    for (let i = 0; i < 160; i++) { const x = q() * w, y = q() * hh, a = q() * 6.28, l = 10 + q() * 60; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
    c.fillStyle = 'rgb(250,250,250)'; c.fillRect(0, 0, 2, hh); c.fillRect(0, 0, w, 2);
  }, false);
  const concreteMap = mkTex('range-wall-formwork', 512, 512, (c, w, hh) => {
    const q = lcg(13);
    c.fillStyle = '#5d6064'; c.fillRect(0, 0, w, hh);
    for (let i = 0; i < 9000; i++) { const v = 70 + (q() * 50 | 0); c.fillStyle = `rgba(${v},${v},${v + 3},0.35)`; c.fillRect(q() * w, q() * hh, 1 + q() * 2, 1 + q() * 2); }
    c.fillStyle = 'rgba(25,25,28,0.5)'; c.fillRect(0, 0, w, 3); c.fillRect(0, 0, 3, hh);
    c.fillStyle = 'rgba(20,20,22,0.8)';
    for (const [x, y] of [[128, 128], [384, 128], [128, 384], [384, 384]]) { c.beginPath(); c.arc(x, y, 7, 0, 6.29); c.fill(); }
    for (let i = 0; i < 14; i++) {                   // rain-like streaks of damp
      const x = q() * w, gr = c.createLinearGradient(0, 0, 0, hh);
      gr.addColorStop(0, 'rgba(30,30,30,0.0)'); gr.addColorStop(0.6, 'rgba(30,30,30,0.12)'); gr.addColorStop(1, 'rgba(30,30,30,0)');
      c.fillStyle = gr; c.fillRect(x, 0, 4 + q() * 10, hh);
    }
  });
  const fabricMap = mkTex('range-baffle-fabric', 256, 256, (c, w, hh) => {
    const q = lcg(14);
    c.fillStyle = '#7d7f84'; c.fillRect(0, 0, w, hh);
    for (let x = 0; x < w; x += 2) { const v = 112 + (q() * 26 | 0); c.fillStyle = `rgba(${v},${v},${v + 4},0.5)`; c.fillRect(x, 0, 1, hh); }
    for (let i = 0; i < 2500; i++) { const v = 90 + (q() * 70 | 0); c.fillStyle = `rgba(${v},${v},${v},0.4)`; c.fillRect(q() * w, q() * hh, 1, 1); }
    c.strokeStyle = 'rgba(20,20,24,0.9)'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, hh - 8);   // the frame
    c.strokeStyle = 'rgba(220,220,225,0.25)'; c.lineWidth = 2; c.strokeRect(9, 9, w - 18, hh - 18);
  });
  const sandMap = mkTex('range-berm-sand', 512, 512, (c, w, hh) => {
    const q = lcg(15);
    c.fillStyle = '#a48a62'; c.fillRect(0, 0, w, hh);
    for (let i = 0; i < 30000; i++) { const v = q(); c.fillStyle = v < 0.5 ? `rgba(80,64,42,${0.25 + q() * 0.3})` : `rgba(215,195,160,${0.2 + q() * 0.3})`; c.fillRect(q() * w, q() * hh, 1 + q() * 2, 1 + q() * 2); }
    for (let i = 0; i < 70; i++) {                   // bullet pocks
      const x = q() * w, y = q() * hh, r = 3 + q() * 7;
      around(w, hh, x, y, r * 2, (X, Y) => {
        const gr = c.createRadialGradient(X, Y, 0, X, Y, r * 2);
        gr.addColorStop(0, 'rgba(40,30,20,0.75)'); gr.addColorStop(0.5, 'rgba(60,48,32,0.3)'); gr.addColorStop(1, 'rgba(60,48,32,0)');
        c.fillStyle = gr; c.fillRect(X - 2 * r, Y - 2 * r, 4 * r, 4 * r);
      });
    }
  });
  const steelMap = mkTex('range-trap-steel', 512, 256, (c, w, hh) => {
    const q = lcg(16);
    c.fillStyle = '#5b5f63'; c.fillRect(0, 0, w, hh);
    for (let i = 0; i < 6000; i++) { const v = 70 + (q() * 60 | 0); c.fillStyle = `rgba(${v},${v - 2},${v - 6},0.3)`; c.fillRect(q() * w, q() * hh, 1 + q() * 3, 1); }
    for (let i = 0; i < 26; i++) {                   // rust bloom and lead splash
      const x = q() * w, y = q() * hh, r = 8 + q() * 40;
      around(w, hh, x, y, r, (X, Y) => {
        const gr = c.createRadialGradient(X, Y, 0, X, Y, r);
        const rust = q() < 0.6;
        gr.addColorStop(0, rust ? 'rgba(120,62,30,0.55)' : 'rgba(170,170,175,0.6)'); gr.addColorStop(1, 'rgba(120,62,30,0)');
        c.fillStyle = gr; c.fillRect(X - r, Y - r, 2 * r, 2 * r);
      });
    }
  });
  const glyphMap = mkTex('range-floor-glyphs', 1536, 128, (c, w, hh) => {
    c.clearRect(0, 0, w, hh);
    c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 116px "Arial Black", Impact, "Helvetica Neue", Arial, sans-serif';
    const chars = '0123456789m';
    for (let i = 0; i < 11; i++) c.fillText(chars[i], i * 128 + 64, 68);
    c.fillRect(11 * 128 + 10, 10, 108, 108);
    const q = lcg(17);
    c.globalCompositeOperation = 'destination-out';    // worn paint
    for (let i = 0; i < 4200; i++) { c.fillStyle = `rgba(0,0,0,${0.3 + q() * 0.6})`; const s = 1 + q() * 3; c.fillRect(q() * w, q() * hh, s, s); }
    c.globalCompositeOperation = 'source-over';
  });
  const coilMap = mkTex('range-coil-windings', 64, 128, (c, w, hh) => {
    c.fillStyle = '#b06a36'; c.fillRect(0, 0, w, hh);
    for (let y = 0; y < hh; y += 4) { c.fillStyle = 'rgba(60,25,8,0.6)'; c.fillRect(0, y, w, 1); c.fillStyle = 'rgba(255,210,160,0.35)'; c.fillRect(0, y + 2, w, 1); }
  });
  const flashMap = mkTex('range-muzzle-flash', 256, 128, (c, w, hh) => {
    c.clearRect(0, 0, w, hh);
    const q = lcg(18);
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) {                    // petals
      const len = w * (0.45 + q() * 0.55), wid = hh * (0.08 + q() * 0.16), y = hh / 2 + (q() - 0.5) * hh * 0.25;
      const gr = c.createLinearGradient(0, 0, len, 0);
      gr.addColorStop(0, 'rgba(255,245,210,0.9)'); gr.addColorStop(0.35, 'rgba(255,170,60,0.55)'); gr.addColorStop(1, 'rgba(255,90,20,0)');
      c.fillStyle = gr; c.beginPath(); c.ellipse(len * 0.45, y, len * 0.5, wid, (q() - 0.5) * 0.3, 0, Math.PI * 2); c.fill();
    }
    const core = c.createRadialGradient(10, hh / 2, 0, 10, hh / 2, hh * 0.45);
    core.addColorStop(0, 'rgba(255,255,255,1)'); core.addColorStop(0.4, 'rgba(255,230,170,0.6)'); core.addColorStop(1, 'rgba(255,160,60,0)');
    c.fillStyle = core; c.fillRect(0, 0, w, hh);
    c.globalCompositeOperation = 'source-over';
    const fade = c.createLinearGradient(0, 0, 0, hh);            // soft top and bottom
    fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(0.3, 'rgba(0,0,0,0)'); fade.addColorStop(0.7, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,1)');
    c.globalCompositeOperation = 'destination-out'; c.fillStyle = fade; c.fillRect(0, 0, w, hh);
    c.globalCompositeOperation = 'source-over';
  });
  const starMap = mkTex('range-flash-star', 256, 256, (c, w, hh) => {
    c.clearRect(0, 0, w, hh);
    const cx = w / 2, cy = hh / 2;
    const gr = c.createRadialGradient(cx, cy, 0, cx, cy, w / 2);
    gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(0.12, 'rgba(255,220,150,0.8)'); gr.addColorStop(0.4, 'rgba(255,140,50,0.18)'); gr.addColorStop(1, 'rgba(255,120,40,0)');
    c.fillStyle = gr; c.fillRect(0, 0, w, hh);
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      c.save(); c.translate(cx, cy); c.rotate(i * Math.PI / 6 + 0.2);
      const sg = c.createLinearGradient(-w / 2, 0, w / 2, 0);
      sg.addColorStop(0, 'rgba(255,200,120,0)'); sg.addColorStop(0.5, 'rgba(255,240,210,0.7)'); sg.addColorStop(1, 'rgba(255,200,120,0)');
      c.fillStyle = sg; c.fillRect(-w / 2, -1.5, w, 3); c.restore();
    }
    c.globalCompositeOperation = 'source-over';
  });
  const streakMap = mkTex('range-tracer-streak', 256, 16, (c, w, hh) => {
    c.clearRect(0, 0, w, hh);
    const gr = c.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, 'rgba(255,180,90,0)'); gr.addColorStop(0.75, 'rgba(255,215,160,0.45)'); gr.addColorStop(1, 'rgba(255,250,235,1)');
    c.fillStyle = gr; c.fillRect(0, 0, w, hh);
    const v = c.createLinearGradient(0, 0, 0, hh);
    v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(0.5, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,1)');
    c.globalCompositeOperation = 'destination-out'; c.fillStyle = v; c.fillRect(0, 0, w, hh);
    c.globalCompositeOperation = 'source-over';
  });
  const scuffMap = mkTex('range-scuff', 128, 64, (c, w, hh) => {
    c.clearRect(0, 0, w, hh);
    const q = lcg(19);
    for (let i = 0; i < 60; i++) {
      const x = w * (0.1 + 0.8 * q()), y = hh * (0.5 + (q() - 0.5) * 0.5), r = 4 + q() * 14;
      const gr = c.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr; c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  });
  const signMap = mkTex('range-live-sign', 512, 128, (c, w, hh) => {
    c.fillStyle = '#120404'; c.fillRect(0, 0, w, hh);
    c.fillStyle = '#ff2a14'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 78px "Arial Black", Impact, Arial, sans-serif';
    c.fillText('RANGE LIVE', w / 2, hh / 2 + 4);
    c.strokeStyle = '#ff2a14'; c.lineWidth = 5; c.strokeRect(8, 8, w - 16, hh - 16);
  });
  const uShown = Math.round(u);
  const chronoMap = mkTex('range-chrono-' + uShown, 256, 128, (c, w, hh) => {
    c.fillStyle = '#040806'; c.fillRect(0, 0, w, hh);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 40px "DejaVu Sans Mono", Menlo, Consolas, monospace';
    c.fillStyle = '#1b3a22'; c.fillText('888 m/s', w / 2, hh * 0.25); c.fillText('888 m/s', w / 2, hh * 0.75);
    c.fillStyle = '#4dff7a'; c.fillText('‒‒‒', w / 2 - 40, hh * 0.25);
    c.fillText((uShown < 100 ? ' ' : '') + uShown + ' m/s', w / 2, hh * 0.75);
  });

  // ── materials
  const floorMat = std({ color: 0xffffff, map: rep(floorMap, L / 6, ZW / 6, 1 - (((3 - X0) / 6) % 1), 0), roughness: floorRough ? 1 : 0.35, roughnessMap: rep(floorRough, L / 6, ZW / 6, 1 - (((3 - X0) / 6) % 1), 0), metalness: 0, envMapIntensity: 1.15 });
  if (!floorMap) floorMat.color.set('#8a8c8e');
  const shellMat = std({ color: '#2b2d31', roughness: 0.92, metalness: 0, side: THREE.BackSide });
  const wallMat = std({ color: concreteMap ? 0xffffff : '#5d6064', map: rep(concreteMap, L / 2.4, HY / 2.4), roughness: 0.88, metalness: 0 });
  const baffleMat = std({ color: 0xffffff, map: fabricMap, roughness: 0.96, metalness: 0, envMapIntensity: 0.3 });
  const hallSteelMat = std({ color: 0xffffff, roughness: 0.52, metalness: 0.65, envMapIntensity: 0.8 });
  const appSteelMat = std({ color: 0xffffff, roughness: 0.38, metalness: 0.8, envMapIntensity: 1.0 });
  const matteMat = std({ color: 0xffffff, roughness: 0.78, metalness: 0.02 });
  const railMat = std({ color: '#d9b02c', roughness: 0.42, metalness: 0.25 });
  const lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(3.2, 3.05, 2.8) });
  const sandMat = std({ color: sandMap ? 0xffffff : '#a48a62', map: rep(sandMap, 3, 2), roughness: 0.97, metalness: 0 });
  const trapMat = std({ color: steelMap ? 0xffffff : '#5b5f63', map: steelMap, roughness: 0.55, metalness: 0.75 });
  const blueMat = std({ color: '#1d1f22', roughness: 0.3, metalness: 0.88, envMapIntensity: 1.3 });
  const stockMat = std({ color: '#3d4136', roughness: 0.62, metalness: 0.03 });
  const glassMat = std({ color: '#0b1724', roughness: 0.04, metalness: 1, envMapIntensity: 2.2, emissive: '#0a1830', emissiveIntensity: 0.35 });
  const copperMat = std({ color: coilMap ? 0xffffff : '#b06a36', map: coilMap, roughness: 0.32, metalness: 1 });
  const brassMat = std({ color: '#d9a74a', roughness: 0.22, metalness: 1, envMapIntensity: 1.4 });
  const cableMat = std({ color: '#111214', roughness: 0.55, metalness: 0 });
  const markMat = std({ color: 0xffffff, map: glyphMap, vertexColors: true, alphaTest: 0.5, roughness: 0.5, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const screenMat = std({ color: '#e8f0ff', roughness: 0.5, metalness: 0, transparent: true, opacity: 0.78, emissive: '#ffffff', emissiveIntensity: 0.25, side: THREE.DoubleSide });
  const signMat = std({ color: '#0a0303', roughness: 0.3, metalness: 0, emissive: '#ffffff', emissiveMap: signMap, emissiveIntensity: 0.15 });
  if (!signMap) signMat.emissive.set('#ff2a14');

  // ── the hall
  {
    const fg = new THREE.PlaneGeometry(L, ZW); fg.rotateX(-Math.PI / 2); fg.translate(XC, 0, ZC);
    mesh(fg, floorMat, false, true);
    const shell = mesh(new THREE.BoxGeometry(L, HY + 0.05, ZW), shellMat, false, true);
    shell.position.set(XC, HY / 2 - 0.05, ZC);
    const wg = new THREE.PlaneGeometry(L, HY); wg.translate(XC, HY / 2, -4.38);
    mesh(wg, wallMat, false, true);
  }
  const hallSteel = [], baffles = [], lamps = [], rails = [], trap = [];
  const span = (n0, n1, step, cap) => { const s = Math.max(step, (n1 - n0) / cap); const out = []; for (let x = n0; x <= n1 + 1e-6; x += s) out.push(x); return out; };
  {
    // the baffle wall on −z: two tiers of angled panels, a steel deflector at the foot
    const bx = span(X0 + 0.7, X1 - 13, 1.25, 1400);
    for (let i = 0; i < bx.length; i++) {
      const x = bx[i], j = rnd();
      const c1 = col.setRGB(0.24 + j * 0.05, 0.27 + j * 0.05, 0.33 + j * 0.06).getHex();
      baffles.push({ p: [x, 1.5, -4.12], s: [1.18, 2.2, 0.09], r: [0, 0.2, 0], c: c1 });
      const k = rnd();
      baffles.push({ p: [x, 3.8, -4.12], s: [1.18, 2.2, 0.09], r: [0, 0.2, 0], c: col.setRGB(0.22 + k * 0.04, 0.25 + k * 0.04, 0.3 + k * 0.05).getHex() });
    }
    hallSteel.push({ p: [XC, 0.2, -3.95], s: [L, 0.45, 0.02], r: [-0.45, 0, 0], c: 0x6a6e74 });
    // overhead safety baffles, angled, high above the flight
    for (const x of span(9, X1 - 16, 12, 400)) baffles.push({ p: [x, 4.15, -0.05], s: [0.06, 0.9, 8.6], r: [0, 0, 0.6], c: 0x3c4350 });
    // trusses every 6 m (−3, 3, 9 …), purlins on top, lamps between, columns on the open side
    const zs = [-4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2];
    for (const x of span(Math.ceil((X0 + 3) / 6) * 6 - 3, X1 - 1, 6, 450)) {
      hallSteel.push({ p: [x, 5.0, 0], s: [0.12, 0.12, 8.5], c: 0x737880 });
      hallSteel.push({ p: [x, 5.8, 0], s: [0.12, 0.12, 8.5], c: 0x737880 });
      for (let i = 0; i < zs.length; i++) {
        hallSteel.push({ p: [x, 5.4, zs[i]], s: [0.07, 0.8, 0.07], c: 0x6d727a });
        if (i < zs.length - 1) {
          const a = Math.atan2(0.8, 1.4) * (i % 2 ? 1 : -1);
          hallSteel.push({ p: [x, 5.4, (zs[i] + zs[i + 1]) / 2], s: [0.06, 0.06, 1.62], r: [a, 0, 0], c: 0x6d727a });
        }
      }
    }
    for (const z of [-4.1, -1.4, 1.4, 4.1]) hallSteel.push({ p: [XC, 5.86, z], s: [L, 0.1, 0.1], c: 0x666b72 });
    for (const x of span(Math.ceil(X0 / 6) * 6, X1 - 4, 6, 450)) {
      for (const z of [-2.5, 0, 2.5]) {
        hallSteel.push({ p: [x, 4.97, z], s: [3.7, 0.07, 0.2], c: 0x8a8f96 });
        lamps.push({ p: [x, 4.925, z], s: [3.6, 0.025, 0.14] });
        strutItem(hallSteel, [x - 1.5, 4.97, z], [x - 1.5, 5.0, z], 0.01, 0x333333);
      }
    }
    for (const x of span(9, X1 - 2, 12, 300)) hallSteel.push({ p: [x, HY / 2, 4.62], s: [0.24, HY, 0.24], c: 0x5f646b });
    // the near rail on +z, low and open
    for (const x of span(X0 + 1, X1 - 1, 2.4, 1600)) rails.push({ p: [x, 0.53, 4.0], s: [0.025, 1.06, 0.025] });
    rails.push({ p: [XC, 1.06, 4.0], s: [0.03, L - 2, 0.03], r: [0, 0, Math.PI / 2] });
    rails.push({ p: [XC, 0.56, 4.0], s: [0.02, L - 2, 0.02], r: [0, 0, Math.PI / 2] });
    hallSteel.push({ p: [XC, 0.06, 4.0], s: [L - 2, 0.12, 0.012], c: 0x24262a });
  }
  // the berm: a heightfield of sand, wall to rail, rising 2.7 m over 10 m
  const xb0 = xHi + 8, xb1 = xHi + 20;
  {
    const bw = xb1 - xb0, bd = 8.5;
    const geo = new THREE.PlaneGeometry(bw, bd, 60, 18);
    geo.rotateX(-Math.PI / 2); geo.translate(xb0 + bw / 2, 0, -0.1);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), s = clamp((x - xb0) / 10, 0, 1);
      let y = 2.7 * s * s * (3 - 2 * s);
      y += 0.07 * Math.sin(x * 1.7 + z * 0.9) + 0.05 * Math.sin(x * 4.1 - z * 3.3) + 0.03 * Math.sin(z * 7.7 + x * 2.2);
      if (z > 2.6) y *= clamp((4.15 - z) / 1.55, 0, 1);
      if (x < xb0 + 0.2) y = Math.min(y, 0.02);
      p.setY(i, Math.max(0, y));
    }
    geo.computeVertexNormals();
    mesh(geo, sandMat, false, true);
    // the steel trap: overlapping sloped plates, supports behind
    const ax = xHi + 17, ay = 2.3, bxe = X1 - 0.6, bye = 5.9, n = 9;
    const al = Math.atan2(bye - ay, bxe - ax), seg = Math.hypot(bxe - ax, bye - ay) / n;
    for (let i = 0; i < n; i++) {
      const s = (i + 0.5) / n;
      trap.push({ p: [ax + (bxe - ax) * s, ay + (bye - ay) * s, -0.1], s: [seg * 1.12, 0.035, 8.5], r: [0, 0, al + 0.07], c: i % 2 ? 0xd8d8d8 : 0xbfbfbf });
    }
    trap.push({ p: [X1 - 0.3, 3.1, -0.1], s: [0.04, 6.2, 8.5], c: 0x9a9a9a });
    for (const z of [-3.6, -1.2, 1.2, 3.6]) for (let k = 1; k < 4; k++) {
      const s = k / 4, x = ax + (bxe - ax) * s, y = ay + (bye - ay) * s;
      hallSteel.push({ p: [x + 0.2, y / 2, z], s: [0.15, y, 0.15], c: 0x50545a });
    }
  }
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 10);
  instanced(boxGeo, hallSteelMat, hallSteel, false, true);
  instanced(boxGeo, baffleMat, baffles, false, true);
  instanced(boxGeo, lampMat, lamps, false, false);
  instanced(cylGeo, railMat, rails, false, true);
  instanced(boxGeo, trapMat, trap, false, true);
  {
    const sg = new THREE.PlaneGeometry(1.6, 0.4); sg.translate(MX - 3.2, 3.3, -4.0);
    mesh(sg, signMat, false, false);
  }

  // ── the floor markings: one merged geometry over a glyph atlas
  {
    const pos = [], nor = [], uvs = [], cols = [], idx = [];
    const cell = (i) => [i / 12 + 0.002, (i + 1) / 12 - 0.002];
    const solid = [(11 + 0.5) / 12, 0.5];
    const quad = (x0, z0, x1, z1, u0, v0, u1, v1, c) => {
      const b = pos.length / 3, y = 0.002;
      pos.push(x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z0);
      for (let k = 0; k < 4; k++) { nor.push(0, 1, 0); cols.push(c[0], c[1], c[2]); }
      uvs.push(u0, v0, u1, v0, u1, v1, u0, v1);
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    };
    const line = (x0, z0, x1, z1, c) => quad(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), solid[0], solid[1], solid[0], solid[1], c);
    const yellow = [0.95, 0.78, 0.2], white = [0.92, 0.92, 0.9], red = [0.85, 0.12, 0.08];
    const xEndMarks = xb0 - 1;
    line(MX - 0.04, -4.0, MX + 0.04, 3.95, red);                         // the firing line
    line(MX, -1.63, xEndMarks, -1.57, white); line(MX, 1.57, xEndMarks, 1.63, white);   // lane edges
    for (let d = 5; MX + d <= xEndMarks; d += 5) {
      const x = MX + d;
      if (d % 10 === 0) {
        line(x - 0.04, -1.6, x + 0.04, 1.6, yellow);
        const s = String(d), cw = 0.62, gh = 0.95;
        const n = s.length, start = x - (n * cw + 0.4) / 2;
        for (let k = 0; k < n; k++) {
          const cc = start + cw * (k + 0.5), uv = cell(s.charCodeAt(k) - 48);
          quad(cc - gh / 2, 2.0, cc + gh / 2, 2.0 + gh, uv[0], 0, uv[1], 1, yellow);
        }
        const mu = cell(10), mc = start + n * cw + 0.2;
        quad(mc - 0.28, 2.0 + 0.95 - 0.56 - 0.1, mc + 0.28, 2.0 + 0.95 - 0.1, mu[0], 0, mu[1], 1, yellow);
      } else {
        line(x - 0.03, -1.6, x + 0.03, -1.2, white); line(x - 0.03, 1.2, x + 0.03, 1.6, white);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    geo.setIndex(idx);
    geo.computeBoundingSphere();
    const m = mesh(geo, markMat, false, true);
    m.renderOrder = 1;
    if (!glyphMap) m.visible = false;
  }

  // ── the apparatus, round the muzzle at (MX, h, 0)
  const app = new THREE.Group();
  app.name = 'range-apparatus';
  app.position.set(MX, 0, 0);
  g.add(app);
  const appSteel = [], appCyl = [], matte = [], matteCyl = [];
  const benchTop = Math.max(0.3, h - 0.3);
  {
    // the bench: a heavy steel table with a rubber mat, ending 15 cm short of the muzzle
    appSteel.push({ p: [-1.075, benchTop - 0.025, -0.1], s: [1.85, 0.05, 1.2], c: 0x4a5058 });
    matte.push({ p: [-1.1, benchTop + 0.004, -0.1], s: [1.7, 0.008, 1.08], c: 0x1a1b1d });
    for (const x of [-1.92, -0.26]) for (const z of [-0.62, 0.42]) {
      appSteel.push({ p: [x, (benchTop - 0.05) / 2, z], s: [0.1, benchTop - 0.05, 0.1], c: 0x3d434a });
      appCyl.push({ p: [x, 0.012, z], s: [0.05, 0.024, 0.05], c: 0x222222 });
    }
    const ys = Math.min(0.18, benchTop * 0.4);
    appSteel.push({ p: [-1.09, ys, -0.62], s: [1.56, 0.06, 0.05], c: 0x3d434a });
    appSteel.push({ p: [-1.09, ys, 0.42], s: [1.56, 0.06, 0.05], c: 0x3d434a });
    appSteel.push({ p: [-1.92, ys, -0.1], s: [0.05, 0.06, 0.94], c: 0x3d434a });
    appSteel.push({ p: [-1.09, ys + 0.04, -0.1], s: [1.5, 0.02, 0.9], c: 0x353a40 });      // lower shelf
    appSteel.push({ p: [-1.4, ys + 0.1, -0.2], s: [0.4, 0.1, 0.3], c: 0x2a2d31 });          // ballast plate
    // bench clutter: an ammo can, a cartridge block, ear defenders' box
    matte.push({ p: [-1.65, benchTop + 0.09, 0.28], s: [0.28, 0.17, 0.14], c: 0x3b4a2c });
    matte.push({ p: [-1.65, benchTop + 0.18, 0.28], s: [0.08, 0.015, 0.03], c: 0x222222 });
    matte.push({ p: [-1.3, benchTop + 0.025, 0.3], s: [0.12, 0.05, 0.08], c: 0x8a1c14 });

    // the machine rest: a base plate, two pillars with cradles, a clamp over the comb
    const ycr = h - 0.054, yrc = h - 0.084;
    appSteel.push({ p: [-0.78, benchTop + 0.018, 0], s: [0.78, 0.02, 0.24], c: 0x2f3338 });
    appSteel.push({ p: [-0.52, (benchTop + 0.028 + ycr - 0.01) / 2, 0], s: [0.05, ycr - 0.01 - benchTop - 0.028, 0.05], c: 0x2f3338 });
    appSteel.push({ p: [-0.52, ycr - 0.01, 0.026], s: [0.05, 0.012, 0.03], r: [0.55, 0, 0], c: 0x2f3338 });
    appSteel.push({ p: [-0.52, ycr - 0.01, -0.026], s: [0.05, 0.012, 0.03], r: [-0.55, 0, 0], c: 0x2f3338 });
    appSteel.push({ p: [-1.05, (benchTop + 0.028 + yrc - 0.012) / 2, 0], s: [0.06, yrc - 0.012 - benchTop - 0.028, 0.06], c: 0x2f3338 });
    appSteel.push({ p: [-1.05, yrc - 0.012, 0], s: [0.09, 0.016, 0.07], c: 0x2f3338 });
    appCyl.push({ p: [-1.05, benchTop + 0.09, 0.06], s: [0.035, 0.018, 0.035], r: [Math.PI / 2, 0, 0], c: 0x1b1b1b });
    appSteel.push({ p: [-0.98, h + 0.052, 0], s: [0.03, 0.01, 0.08], c: 0x2f3338 });
    appSteel.push({ p: [-0.98, h - 0.035, 0.036], s: [0.03, 0.18, 0.008], c: 0x2f3338 });
    appSteel.push({ p: [-0.98, h - 0.035, -0.036], s: [0.03, 0.18, 0.008], c: 0x2f3338 });
    appSteel.push({ p: [-0.9, benchTop + 0.05, 0.11], s: [0.28, 0.06, 0.03], c: 0x2f3338 });   // recoil-arrest rail
  }
  // the rifle: muzzle at the origin of rifleG, a pivot at the rest for the muzzle to rise about
  const PIV = -1.05;
  const riflePivot = new THREE.Group(); riflePivot.position.set(PIV, h, 0); app.add(riflePivot);
  const rifleG = new THREE.Group(); rifleG.position.set(-PIV, 0, 0); riflePivot.add(rifleG);
  {
    const RZ = -Math.PI / 2;
    const metal = [
      placed(new THREE.CylinderGeometry(0.0095, 0.0145, 0.56, 22), -0.34, 0, 0, 0, 0, RZ),            // barrel
      placed(new THREE.CylinderGeometry(0.0135, 0.0135, 0.06, 22), -0.03, 0, 0, 0, 0, RZ),             // brake
      placed(new THREE.CylinderGeometry(0.0145, 0.0145, 0.004, 22), -0.018, 0, 0, 0, 0, RZ),
      placed(new THREE.CylinderGeometry(0.0145, 0.0145, 0.004, 22), -0.042, 0, 0, 0, 0, RZ),
      placed(new THREE.CylinderGeometry(0.0175, 0.0175, 0.23, 22), -0.735, 0, 0, 0, 0, RZ),           // action
      placed(new THREE.CylinderGeometry(0.015, 0.013, 0.05, 18), -0.875, 0, 0, 0, 0, RZ),              // shroud
      placed(new THREE.BoxGeometry(0.27, 0.008, 0.022), -0.72, 0.021, 0),                              // rail
      strutGeo([-0.805, 0.004, 0.012], [-0.812, -0.012, 0.07], 0.004),                                // bolt handle
      placed(new THREE.SphereGeometry(0.011, 14, 10), -0.813, -0.014, 0.074),
      placed(new THREE.TorusGeometry(0.02, 0.0028, 6, 18, Math.PI), -0.77, -0.052, 0, Math.PI, 0, 0),  // trigger guard
      placed(new THREE.BoxGeometry(0.004, 0.022, 0.006), -0.772, -0.058, 0, 0, 0, 0.25),             // trigger
      // the scope
      placed(new THREE.CylinderGeometry(0.015, 0.015, 0.30, 22), -0.73, 0.058, 0, 0, 0, RZ),
      placed(new THREE.CylinderGeometry(0.026, 0.015, 0.06, 22), -0.55, 0.058, 0, 0, 0, RZ),
      placed(new THREE.CylinderGeometry(0.026, 0.026, 0.05, 22), -0.495, 0.058, 0, 0, 0, RZ),
      placed(new THREE.CylinderGeometry(0.015, 0.021, 0.04, 22), -0.90, 0.058, 0, 0, 0, RZ),
      placed(new THREE.CylinderGeometry(0.021, 0.021, 0.05, 22), -0.945, 0.058, 0, 0, 0, RZ),
      placed(new THREE.BoxGeometry(0.05, 0.032, 0.034), -0.73, 0.058, 0),
      placed(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 18), -0.73, 0.088, 0),
      placed(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 18), -0.73, 0.058, 0.03, Math.PI / 2, 0, 0),
      placed(new THREE.CylinderGeometry(0.009, 0.009, 0.02, 14), -0.745, 0.058, -0.026, Math.PI / 2, 0, 0),
    ];
    for (const x of [-0.66, -0.8]) {
      metal.push(placed(new THREE.CylinderGeometry(0.0185, 0.0185, 0.016, 20), x, 0.058, 0, 0, 0, RZ));
      metal.push(placed(new THREE.BoxGeometry(0.016, 0.03, 0.02), x, 0.036, 0));
    }
    // the bipod, legs down to the bench in front of the rest
    const fy = benchTop + 0.012 - h;
    metal.push(placed(new THREE.BoxGeometry(0.03, 0.014, 0.05), -0.385, -0.05, 0));
    for (const z of [-0.085, 0.085]) {
      metal.push(strutGeo([-0.39, -0.052, z * 0.25], [-0.33, fy + 0.01, z], 0.006));
      metal.push(strutGeo([-0.375, -0.08, z * 0.45], [-0.345, fy * 0.6, z * 0.75], 0.0035));
    }
    mesh(merge(metal), blueMat, true, true, rifleG);
    // the bore, black
    const bore = new THREE.Mesh(new THREE.CircleGeometry(0.0042, 16), new THREE.MeshBasicMaterial({ color: 0x000000 }));
    bore.rotation.y = Math.PI / 2; bore.position.set(0.0006, 0, 0); rifleG.add(bore);
    // the stock: a side profile, extruded and bevelled
    const s = new THREE.Shape();
    s.moveTo(-0.36, -0.018);
    s.lineTo(-0.36, -0.032); s.quadraticCurveTo(-0.362, -0.05, -0.38, -0.05);
    s.lineTo(-0.66, -0.052); s.lineTo(-0.68, -0.056); s.lineTo(-0.82, -0.056);
    s.quadraticCurveTo(-0.84, -0.06, -0.85, -0.08); s.lineTo(-0.885, -0.15); s.quadraticCurveTo(-0.9, -0.162, -0.93, -0.158);
    s.lineTo(-0.955, -0.152); s.quadraticCurveTo(-0.94, -0.1, -0.96, -0.075);
    s.quadraticCurveTo(-1.0, -0.07, -1.06, -0.088); s.lineTo(-1.2, -0.122);
    s.lineTo(-1.212, -0.118); s.lineTo(-1.212, 0.03); s.lineTo(-1.19, 0.036);
    s.lineTo(-0.97, 0.03); s.quadraticCurveTo(-0.93, 0.028, -0.905, 0.004); s.lineTo(-0.89, -0.006);
    s.lineTo(-0.62, -0.01); s.lineTo(-0.6, -0.018); s.lineTo(-0.36, -0.018);
    const stockGeo = new THREE.ExtrudeGeometry(s, { depth: 0.044, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 2, curveSegments: 6 });
    stockGeo.translate(0, 0, -0.022);
    const polymer = [stockGeo,
      placed(new THREE.BoxGeometry(0.085, 0.07, 0.03), -0.712, -0.085, 0),                            // magazine
      placed(new THREE.BoxGeometry(0.02, 0.16, 0.058), -1.225, -0.043, 0),                             // butt pad
      placed(new THREE.BoxGeometry(0.06, 0.03, 0.02), -0.785, -0.07, -0.035),                          // trigger solenoid
      placed(new THREE.SphereGeometry(0.009, 10, 8), -0.33, fy + 0.01, 0.085),
      placed(new THREE.SphereGeometry(0.009, 10, 8), -0.33, fy + 0.01, -0.085),
    ];
    mesh(merge(polymer), stockMat, true, true, rifleG);
    const port = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.012, 0.002), new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.6 }));
    port.position.set(-0.7, 0.008, 0.0172); rifleG.add(port);
    const lens1 = placed(new THREE.CircleGeometry(0.023, 24), -0.4695, 0.058, 0, 0, Math.PI / 2, 0);
    const lens2 = placed(new THREE.CircleGeometry(0.019, 24), -0.9705, 0.058, 0, 0, -Math.PI / 2, 0);
    mesh(merge([lens1, lens2]), glassMat, false, false, rifleG);
  }
  // the electromagnetic release on its own stand, the dropped round held under its head
  const zp = zd - 0.55, yArm = h + 0.13;
  let jawP = null, jawN = null, relLed = null, trigLed = null;
  {
    appCyl.push({ p: [0, 0.015, zp], s: [0.18, 0.03, 0.18], c: 0x2a2d31 });
    appCyl.push({ p: [0, (0.03 + yArm + 0.03) / 2, zp], s: [0.018, yArm, 0.018], c: 0xb8bcc2 });
    appSteel.push({ p: [0, yArm, zp], s: [0.05, 0.05, 0.05], c: 0x2a2d31 });
    appSteel.push({ p: [0, yArm, (zp + zd) / 2], s: [0.024, 0.024, Math.abs(zd - zp) + 0.03], c: 0x9aa0a8 });
    appSteel.push({ p: [0, yArm - 0.02, zd], s: [0.04, 0.03, 0.04], c: 0x2a2d31 });
    appCyl.push({ p: [0, h + 0.112, zd], s: [0.03, 0.008, 0.03], c: 0x3a3e44 });
    appCyl.push({ p: [0, h + 0.058, zd], s: [0.03, 0.008, 0.03], c: 0x3a3e44 });
    appCyl.push({ p: [-0.06, 0.055, zp], s: [0.02, 0.05, 0.02], r: [0, 0, Math.PI / 2], c: 0x8a8a8a });   // clamp knob
    const coil = mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.046, 24, 1, true), copperMat, true, false, app);
    coil.position.set(0, h + 0.085, zd);
    const jawGeo = new THREE.BoxGeometry(0.03, 0.062, 0.003); jawGeo.translate(0, -0.031, 0);
    const jawMat = std({ color: '#c9ced4', roughness: 0.28, metalness: 0.9 });
    jawP = mesh(jawGeo, jawMat, true, false, app); jawP.position.set(0, h + 0.054, zd + 0.0056);
    jawN = mesh(jawGeo, jawMat, true, false, app); jawN.position.set(0, h + 0.054, zd - 0.0056);
    relLed = mesh(new THREE.SphereGeometry(0.005, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(3, 0.2, 0.1) }), false, false, app);
    relLed.position.set(0.028, h + 0.112, zd);
    // the trigger box on the bench, its button and lamp
    matte.push({ p: [-0.75, benchTop + 0.043, -0.5], s: [0.18, 0.07, 0.12], c: 0x3a3c40 });
    matte.push({ p: [-0.75, benchTop + 0.08, -0.5], s: [0.16, 0.004, 0.1], c: 0xc9a227 });
    const btn = mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.018, 18), std({ color: '#b3160c', roughness: 0.35, emissive: '#5a0500', emissiveIntensity: 0.6 }), true, false, app);
    btn.position.set(-0.78, benchTop + 0.091, -0.5);
    trigLed = mesh(new THREE.SphereGeometry(0.006, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(0.1, 2.5, 0.3) }), false, false, app);
    trigLed.position.set(-0.7, benchTop + 0.084, -0.5);
    // the cables: box to release head, box to the rifle's trigger solenoid
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const c1 = new THREE.CatmullRomCurve3([
      V3(-0.66, benchTop + 0.04, -0.52), V3(-0.4, benchTop + 0.012, -0.6), V3(-0.18, benchTop + 0.01, -0.66),
      V3(-0.13, benchTop - 0.1, -0.7), V3(-0.1, 0.25, -0.78), V3(-0.06, 0.012, zp + 0.12), V3(0.02, 0.04, zp + 0.02),
      V3(0.022, 0.4, zp), V3(0.022, yArm - 0.1, zp), V3(0.0, yArm + 0.02, zp + 0.05),
      V3(0.0, yArm + 0.016, (zp + zd) / 2), V3(0.0, h + 0.118, zd - 0.02),
    ], false, 'centripetal');
    const c2 = new THREE.CatmullRomCurve3([
      V3(-0.72, benchTop + 0.04, -0.44), V3(-0.74, benchTop + 0.03, -0.25), V3(-0.78, h - 0.16, -0.08), V3(-0.785, h - 0.075, -0.045),
    ], false, 'centripetal');
    mesh(merge([new THREE.TubeGeometry(c1, 90, 0.0035, 6, false), new THREE.TubeGeometry(c2, 30, 0.003, 6, false)]), cableMat, true, false, app);
  }
  // the chronograph: two gates a metre downrange, sky screens above, eyes in the posts
  const gateX = [1.0, 1.5];
  let gateLeds = null, chronoMat = null;
  {
    const screens = [];
    for (const x of gateX) {
      for (const z of [-0.32, 0.32]) {
        appCyl.push({ p: [x, (h + 0.44) / 2, z], s: [0.012, h + 0.44, 0.012], c: 0x1c1e21 });
        appSteel.push({ p: [x, 0.008, z], s: [0.22, 0.016, 0.08], c: 0x1c1e21 });
        matteCyl.push({ p: [x, h, z * 0.9], s: [0.013, 0.03, 0.013], r: [Math.PI / 2, 0, 0], c: 0x101010 });
      }
      appSteel.push({ p: [x, h + 0.44, 0], s: [0.02, 0.02, 0.66], c: 0x1c1e21 });
      appCyl.push({ p: [x, h + 0.5, -0.3], s: [0.004, 0.1, 0.004], c: 0x888888 });
      appCyl.push({ p: [x, h + 0.5, 0.3], s: [0.004, 0.1, 0.004], c: 0x888888 });
      screens.push(placed(new THREE.PlaneGeometry(0.14, 0.62), x, h + 0.55, 0, -Math.PI / 2 + 0.25, 0, 0));
    }
    for (const z of [-0.32, 0.32]) appSteel.push({ p: [(gateX[0] + gateX[1]) / 2, 0.25, z], s: [gateX[1] - gateX[0], 0.02, 0.02], c: 0x1c1e21 });
    mesh(merge(screens), screenMat, false, false, app);
    const ledItems = [];
    for (const x of gateX) for (const z of [-0.285, 0.285]) ledItems.push({ p: [x, h + 0.022, z], s: [0.004, 0.004, 0.004], c: 0xff0000 });
    gateLeds = instanced(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), ledItems, false, false, app);
    // the readout on the near link bar
    matte.push({ p: [1.25, 0.32, 0.34], s: [0.22, 0.12, 0.05], c: 0x202226 });
    chronoMat = std({ color: '#020302', roughness: 0.2, metalness: 0, emissive: '#ffffff', emissiveMap: rep(chronoMap, 1, 0.5, 0, 0.5), emissiveIntensity: 1.4 });
    if (!chronoMap) chronoMat.emissive.set('#0a2a12');
    const ro = mesh(new THREE.PlaneGeometry(0.19, 0.095), chronoMat, false, false, app);
    ro.position.set(1.25, 0.32, 0.3655);
  }
  // the timer on its tripod, on the far side, facing the cameras
  const TX = 2.6, TZ = -1.7, TY = 1.95;
  let timerTex = null, timerCv = null;
  {
    appCyl.push({ p: [TX, (0.75 + TY - 0.17) / 2, TZ], s: [0.018, TY - 0.17 - 0.75, 0.018], c: 0x1c1e21 });
    for (let k = 0; k < 3; k++) {
      const a = 0.4 + k * 2.094;
      strutItem(appCyl, [TX, 0.78, TZ], [TX + 0.48 * Math.cos(a), 0.01, TZ + 0.48 * Math.sin(a)], 0.011, 0x1c1e21);
    }
    appSteel.push({ p: [TX, TY - 0.17, TZ], s: [0.08, 0.04, 0.06], c: 0x1c1e21 });
    matte.push({ p: [TX, TY, TZ], s: [1.04, 0.36, 0.1], c: 0x17181b });
    matte.push({ p: [TX, TY + 0.19, TZ], s: [0.9, 0.02, 0.12], c: 0x0e0f11 });
    try {
      if (typeof document !== 'undefined') {
        timerCv = document.createElement('canvas'); timerCv.width = 1024; timerCv.height = 320;
        timerTex = new THREE.CanvasTexture(timerCv); timerTex.colorSpace = THREE.SRGBColorSpace; timerTex.anisotropy = 4;
      }
    } catch (e) { timerCv = null; timerTex = null; }
    const tm = std({ color: '#030303', roughness: 0.18, metalness: 0, emissive: timerTex ? '#ffffff' : '#200800', emissiveMap: timerTex, emissiveIntensity: 1.5 });
    const scr = mesh(new THREE.PlaneGeometry(0.96, 0.3), tm, false, false, app);
    scr.position.set(TX, TY, TZ + 0.0505);
  }
  const SEG = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];
  function paintTimer(value) {
    if (!timerCv || !timerTex) return;
    const c = timerCv.getContext('2d');
    if (!c) return;
    const w = timerCv.width, hh = timerCv.height;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#060807'; c.fillRect(0, 0, w, hh);
    c.fillStyle = '#7a3a1e'; c.font = 'bold 30px "DejaVu Sans", Arial, sans-serif'; c.textBaseline = 'top';
    c.fillText('TIME OF FLIGHT', 40, 18);
    c.fillText('DROP · FIRE', w - 250, 18);
    const s = clamp(value, 0, 9.999).toFixed(3);
    const W = 140, H = 220, T = 24, y0 = 70;
    const segPath = (x, y, sw, sh) => {
      c.beginPath();
      if (sw >= sh) { const k = sh / 2; c.moveTo(x, y + k); c.lineTo(x + k, y); c.lineTo(x + sw - k, y); c.lineTo(x + sw, y + k); c.lineTo(x + sw - k, y + sh); c.lineTo(x + k, y + sh); }
      else { const k = sw / 2; c.moveTo(x + k, y); c.lineTo(x + sw, y + k); c.lineTo(x + sw, y + sh - k); c.lineTo(x + k, y + sh); c.lineTo(x, y + sh - k); c.lineTo(x, y + k); }
      c.closePath(); c.fill();
    };
    const digit = (x, d, lit) => {
      const bits = lit ? SEG[d] : 0x7f;
      const segs = [
        [T + 3, 0, W - 2 * T - 6, T], [W - T, T + 3, T, H / 2 - T * 1.5 - 6], [W - T, H / 2 + T / 2 + 3, T, H / 2 - T * 1.5 - 6],
        [T + 3, H - T, W - 2 * T - 6, T], [0, H / 2 + T / 2 + 3, T, H / 2 - T * 1.5 - 6], [0, T + 3, T, H / 2 - T * 1.5 - 6],
        [T + 3, H / 2 - T / 2, W - 2 * T - 6, T],
      ];
      for (let k = 0; k < 7; k++) if (bits & (1 << k)) { const q = segs[k]; segPath(x + q[0], y0 + q[1], q[2], q[3]); }
    };
    c.setTransform(1, 0, -0.08, 1, 18, 0);
    let x = 120;
    const xs = [];
    for (let i = 0; i < s.length; i++) { if (s[i] === '.') { xs.push(-1); continue; } xs.push(x); x += W + 34; if (i === 0) x += 34; }
    c.fillStyle = '#2a0e07'; c.shadowBlur = 0;
    for (let i = 0; i < s.length; i++) if (xs[i] >= 0) digit(xs[i], 8, false);
    c.fillStyle = '#ff4a1c'; c.shadowColor = '#ff2a00'; c.shadowBlur = 22;
    for (let i = 0; i < s.length; i++) if (xs[i] >= 0) digit(xs[i], s.charCodeAt(i) - 48, true);
    c.beginPath(); c.arc(120 + W + 34 + 6, y0 + H - 12, 13, 0, 6.29); c.fill();   // the decimal point
    c.shadowBlur = 10; c.font = 'bold 96px "DejaVu Sans", Arial, sans-serif'; c.textBaseline = 'alphabetic';
    c.fillText('s', x + 10, y0 + H);
    c.shadowBlur = 0; c.setTransform(1, 0, 0, 1, 0, 0);
    timerTex.needsUpdate = true;
  }
  paintTimer(0);
  instanced(boxGeo, appSteelMat, appSteel, true, true, app);
  instanced(cylGeo, appSteelMat, appCyl, true, true, app);
  instanced(boxGeo, matteMat, matte, true, true, app);
  instanced(cylGeo, matteMat, matteCyl, true, true, app);

  // ── lights of my own: the bench, the far end, mid-range, and the flash
  {
    const spot = new THREE.SpotLight(0xfff1de, 45, 0, 0.62, 0.65, 2);
    spot.position.set(MX - 0.6, 4.8, 1.1); spot.target.position.set(MX - 0.2, h, -0.3);
    g.add(spot); g.add(spot.target);
    const back = new THREE.PointLight(0xffe8cc, 70, 45, 2); back.position.set(xHi + 13, 4.6, 0.5); g.add(back);
    const mid = new THREE.PointLight(0xf4f2ff, 40, 60, 2); mid.position.set(MX + Math.max(12, (xHi - MX) / 2), 4.6, 0.8); g.add(mid);
  }
  const flashLight = new THREE.PointLight(0xffb060, 0, 30, 2);
  flashLight.position.set(MX + 0.15, h + 0.06, 0.25);
  g.add(flashLight);

  // ── effects
  const tf = 0.004 * u / 360 + 0.003;               // the muzzle-flash time
  const flashG = new THREE.Group(); flashG.position.set(MX, h, 0); flashG.visible = false; g.add(flashG);
  {
    const plane = () => { const p = new THREE.PlaneGeometry(1, 0.34); p.translate(0.5, 0, 0); return p; };
    const pair = (sx, rotY, dx) => {
      const a = plane(), b = plane(); b.rotateX(Math.PI / 2);
      for (const q of [a, b]) { q.scale(sx, sx, sx); q.rotateY(rotY); q.translate(dx, 0, 0); }
      return [a, b];
    };
    const cone = merge([...pair(1, 0, 0), ...pair(0.42, -(Math.PI / 2 + 0.35), -0.03), ...pair(0.42, Math.PI / 2 + 0.35, -0.03)]);
    const fm = new THREE.MeshBasicMaterial({ map: flashMap, color: new THREE.Color().setRGB(3, 2.3, 1.5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const cm = new THREE.Mesh(cone, fm); cm.renderOrder = 13; cm.frustumCulled = false; flashG.add(cm);
    const star = new THREE.Sprite(new THREE.SpriteMaterial({ map: starMap, color: new THREE.Color().setRGB(2.5, 2.0, 1.4), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    star.position.set(0.02, 0, 0); star.renderOrder = 14; flashG.add(star);
  }
  const flashCone = flashG.children[0], flashStar = flashG.children[1];
  // the streak behind the fired round
  let streak = null;
  {
    const a = new THREE.PlaneGeometry(1, 1), b = new THREE.PlaneGeometry(1, 1); b.rotateX(Math.PI / 2);
    const geo = merge([a, b]); geo.translate(-0.5, 0, 0);
    streak = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: streakMap, color: new THREE.Color().setRGB(1.5, 1.2, 0.9), transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    streak.visible = false; streak.frustumCulled = false; streak.renderOrder = 12; g.add(streak);
  }
  // the spent case
  let brass = null;
  {
    const V2 = (x, y) => new THREE.Vector2(x, y);
    const prof = [V2(0, 0), V2(0.006, 0), V2(0.006, 0.0012), V2(0.0053, 0.0016), V2(0.0053, 0.0024), V2(0.0059, 0.003), V2(0.0058, 0.039),
      V2(0.0045, 0.0435), V2(0.0044, 0.051), V2(0.0039, 0.051), V2(0.0039, 0.046), V2(0, 0.046)];
    const geo = new THREE.LatheGeometry(prof, 16); geo.translate(0, -0.0255, 0);
    brass = mesh(geo, brassMat, true, true, g); brass.visible = false;
  }
  const BR = { x0: MX - 0.7, y0: h + 0.015, z0: 0.025, vx: -0.7, vy: 1.7, vz: 2.4, rc: 0.006 };
  BR.t1 = (BR.vy + Math.sqrt(BR.vy * BR.vy + 2 * G * (BR.y0 - BR.rc))) / G;
  BR.vy1 = 0.3 * (G * BR.t1 - BR.vy); BR.vx1 = BR.vx * 0.45; BR.vz1 = BR.vz * 0.45;
  BR.t2 = 2 * BR.vy1 / G;
  BR.x1 = BR.x0 + BR.vx * BR.t1; BR.z1 = BR.z0 + BR.vz * BR.t1;
  BR.x2 = BR.x1 + BR.vx1 * BR.t2; BR.z2 = BR.z1 + BR.vz1 * BR.t2;
  // scuffs where the rounds land
  const scuffs = instanced(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#15120f', map: scuffMap, transparent: true, opacity: scuffMap ? 1 : 0.5, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
    [{ p: [0, -10, 0], s: [0.001, 1, 0.001] }, { p: [0, -10, 0], s: [0.001, 1, 0.001] }], false, true);
  if (scuffs) scuffs.renderOrder = 2;

  // particle layers: soft (smoke, dust) and hot (glow, spark heads), and spark streaks
  const v2 = new THREE.Vector2();
  function layer(n, hot) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3), size = new Float32Array(n), alpha = new Float32Array(n), colr = new Float32Array(n * 3), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) { seed[i] = rnd(); pos[i * 3 + 1] = -10; }
    const A = (arr, k) => new THREE.BufferAttribute(arr, k).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', A(pos, 3)); geo.setAttribute('aSize', A(size, 1)); geo.setAttribute('aAlpha', A(alpha, 1));
    geo.setAttribute('aCol', A(colr, 3)); geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    const mat = new THREE.ShaderMaterial({ uniforms: { uScale: { value: 600 } }, vertexShader: VS, fragmentShader: hot ? FS_HOT : FS_SOFT, transparent: true, depthWrite: false, blending: hot ? THREE.AdditiveBlending : THREE.NormalBlending });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false; pts.renderOrder = hot ? 15 : 11;
    pts.onBeforeRender = (renderer, _s, camera) => {
      try { renderer.getDrawingBufferSize(v2); mat.uniforms.uScale.value = camera.projectionMatrix.elements[5] * v2.y * 0.5; } catch (e) { /* keep the last */ }
    };
    g.add(pts);
    return { geo, pos, size, alpha, colr, n, live: true };
  }
  const NSM = 18, NPS = 6, NDU = 14;
  const soft = layer(NSM + NPS + NDU * 2, false);
  const NSP0 = 44, NSP1 = 10, NSP = NSP0 + NSP1;
  const hotL = layer(3 + NSP, true);
  // smoke puffs, set once
  const smoke = [];
  for (let i = 0; i < NSM; i++) {
    const side = i % 3 === 2, sgn = i % 2 ? 1 : -1, sp = 4 + 22 * rnd() * (1 - i / NSM * 0.6);
    const v = side ? [-0.35 * sp * 0.5, 0.15 * sp * 0.5, sgn * sp * 0.5] : [sp, (rnd() - 0.5) * 2.4, (rnd() - 0.5) * 2.4];
    smoke.push({ d: i * 0.0025, v, c: 0.62 + rnd() * 0.12, k: 0.8 + rnd() * 0.5 });
  }
  const portSm = [];
  for (let i = 0; i < NPS; i++) portSm.push({ d: 0.004 + i * 0.012, vz: 0.08 + rnd() * 0.15, vy: 0.12 + rnd() * 0.1, c: 0.7 + rnd() * 0.1 });
  const dust = [];
  for (let b = 0; b < 2; b++) for (let i = 0; i < NDU; i++) {
    const a = rnd() * Math.PI * 2, fwd = b === 0 ? 0.6 : 0;
    dust.push({ b, dx: Math.cos(a) * (1 - fwd) + fwd * (0.6 + rnd()), dz: Math.sin(a), r: (b === 0 ? 0.6 + rnd() * 1.4 : 0.04 + rnd() * 0.07), s1: b === 0 ? 0.35 + rnd() * 0.5 : 0.06 + rnd() * 0.07, a0: b === 0 ? 0.4 : 0.22, c: 0.5 + rnd() * 0.08 });
  }
  const sparks = [];
  for (let i = 0; i < NSP; i++) {
    const b = i < NSP0 ? 0 : 1;
    const S = clamp(0.065 * impact[b], 1.2, 45);
    let az, el, life;
    if (b === 0) { az = (rnd() - 0.5) * 1.7; el = 0.03 + rnd() * rnd() * 0.7; life = 0.12 + rnd() * 0.5; }
    else { az = rnd() * Math.PI * 2; el = 0.45 + rnd() * 0.9; life = 0.05 + rnd() * 0.12; }
    const sp = S * (0.25 + 0.75 * rnd()), ce = Math.cos(el);
    sparks.push({ b, vx: ce * Math.cos(az) * sp, vy: Math.sin(el) * sp, vz: ce * Math.sin(az) * sp, life, k: b === 0 ? 1 : 0.45 });
  }
  const lineGeo = new THREE.BufferGeometry();
  const lpos = new Float32Array(NSP * 6), lcol = new Float32Array(NSP * 6);
  for (let i = 0; i < NSP * 2; i++) lpos[i * 3 + 1] = -10;
  lineGeo.setAttribute('position', new THREE.BufferAttribute(lpos, 3).setUsage(THREE.DynamicDrawUsage));
  lineGeo.setAttribute('color', new THREE.BufferAttribute(lcol, 3).setUsage(THREE.DynamicDrawUsage));
  const sparkLines = new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  sparkLines.frustumCulled = false; sparkLines.renderOrder = 15; g.add(sparkLines);

  // ── per frame: everything a pure function of t (and now, for the idle lamp)
  const RA = 0.03 + 0.02 * clamp(u / 920, 0, 1), RT = 0.03;
  const rifleLocal = { x: 0, y: 0 }, tail = { x: 0, y: 0 }, head = { x: 0, y: 0 };
  const xPort = MX - 0.7, yPort = h + 0.02;
  let lastMs = -1, lastSign = -1, lastLed = -1, lastRel = -1, lastGate = -1, lastScuff = -1, lastChrono = -1;
  const ledCol = new THREE.Color();
  const tauD = 0.18;

  function frame(t, now, done) {
    const tt = t > 0 ? t : 0;
    // the rifle recoils into the rest and settles; the muzzle rises a touch
    const rec = tt > 0 ? RA * (tt / RT) * Math.exp(1 - tt / RT) : 0;
    riflePivot.position.x = PIV - rec;
    riflePivot.rotation.z = (rec / RA) * 0.012;
    // the release jaws snap open
    const ang = tt > 0 ? 0.62 * (1 - Math.exp(-tt / 0.0025)) + 0.06 * Math.sin(tt * 900) * Math.exp(-tt / 0.015) : 0;
    if (jawP) jawP.rotation.x = -ang;
    if (jawN) jawN.rotation.x = ang;
    // the muzzle flash
    const env = tt > 0 && tt < tf ? Math.min(1, tt / (0.12 * tf)) * Math.pow(1 - tt / tf, 1.5) : 0;
    flashG.visible = env > 0.001;
    if (flashG.visible) {
      const s = 0.36 * (0.55 + 0.45 * env) * (0.7 + 0.3 * clamp(u / 920, 0, 1));
      flashCone.scale.set(s, s * (0.8 + 0.4 * env), s);
      flashCone.rotation.x = tt * 400;
      flashCone.material.opacity = env;
      flashStar.scale.set(0.3 * env + 0.05, 0.3 * env + 0.05, 1);
      flashStar.material.opacity = env;
      flashStar.material.rotation = tt * 120;
    }
    let li = 600 * env;
    flashLight.position.set(MX + 0.15, h + 0.06, 0.25);
    const dl = tt - tE[0];
    if (dl >= 0 && dl < 0.25 && impact[0] > 50) {
      const k = Math.exp(-dl / 0.03) * clamp(impact[0] / 900, 0.3, 1);
      if (250 * k > li) { li = 250 * k; flashLight.position.set(land[0].x + 0.3, 0.25, 0.3); }
    }
    flashLight.intensity = li;

    // the streak behind the fired round
    if (streak) {
      const on = tt > 0 && tt < tE[0] && P(B0, tt, head);
      streak.visible = !!on;
      if (on) {
        const vx = Vl(B0, tt, tail) && Math.abs(tail.x) > 1 ? Math.abs(tail.x) : u;
        if (!P(B0, Math.max(0, tt - 3 / vx), tail)) { tail.x = head.x - 3; tail.y = head.y; }
        if (tail.x < MX + 0.05) {
          const k = (MX + 0.05 - tail.x) / Math.max(1e-6, head.x - tail.x);
          tail.x = MX + 0.05; tail.y = tail.y + (head.y - tail.y) * clamp(k, 0, 1);
        }
        const dx = head.x - tail.x, dy = head.y - tail.y, len = Math.hypot(dx, dy);
        if (len < 0.01) streak.visible = false;
        else {
          streak.position.set(head.x - 0.02, head.y, 0);
          streak.rotation.set(0, 0, Math.atan2(dy, dx));
          streak.scale.set(len, 0.012, 0.012);
        }
      }
    }

    // the spent case
    if (brass) {
      brass.visible = tt > 0;
      if (tt > 0) {
        if (tt < BR.t1) {
          brass.position.set(BR.x0 + BR.vx * tt, BR.y0 + BR.vy * tt - 0.5 * G * tt * tt, BR.z0 + BR.vz * tt);
          brass.rotation.set(48 * tt, 0.3, 0.5 * tt);
        } else if (tt < BR.t1 + BR.t2) {
          const s = tt - BR.t1;
          brass.position.set(BR.x1 + BR.vx1 * s, BR.rc + BR.vy1 * s - 0.5 * G * s * s, BR.z1 + BR.vz1 * s);
          brass.rotation.set(48 * BR.t1 + 20 * s, 0.3, 0.5 * BR.t1);
        } else {
          const s = tt - BR.t1 - BR.t2, e = 0.15 * (1 - Math.exp(-s / 0.15));
          brass.position.set(BR.x2 + BR.vx1 * 0.5 * e, BR.rc, BR.z2 + BR.vz1 * 0.5 * e);
          brass.rotation.set(Math.PI / 2, 0, 0.4);
        }
      }
    }

    // smoke and dust
    {
      const L1 = soft, pos = L1.pos, size = L1.size, alpha = L1.alpha, colr = L1.colr;
      let any = false, i = 0;
      for (let k = 0; k < NSM; k++, i++) {
        const p = smoke[k], tau = tt - p.d;
        if (tt <= 0 || tau <= 0 || tau > 1.6) { alpha[i] = 0; continue; }
        const e = 0.05 * (1 - Math.exp(-tau / 0.05));
        pos[i * 3] = MX + 0.02 + p.v[0] * e + 0.25 * tau;
        pos[i * 3 + 1] = h + p.v[1] * e + 0.12 * tau;
        pos[i * 3 + 2] = p.v[2] * e + 0.05 * tau;
        size[i] = (0.03 + 0.42 * (1 - Math.exp(-tau / 0.35)) + 0.08 * tau) * p.k;
        alpha[i] = 0.42 * Math.min(1, tau / 0.015) * Math.pow(Math.max(0, 1 - tau / 1.6), 1.6);
        colr[i * 3] = p.c; colr[i * 3 + 1] = p.c; colr[i * 3 + 2] = p.c * 1.03;
        any = true;
      }
      for (let k = 0; k < NPS; k++, i++) {
        const p = portSm[k], tau = tt - p.d;
        if (tt <= 0 || tau <= 0 || tau > 1.5) { alpha[i] = 0; continue; }
        pos[i * 3] = xPort - rec + 0.02 * tau; pos[i * 3 + 1] = yPort + p.vy * tau; pos[i * 3 + 2] = 0.02 + p.vz * tau;
        size[i] = 0.02 + 0.12 * (1 - Math.exp(-tau / 0.5));
        alpha[i] = 0.25 * Math.min(1, tau / 0.03) * Math.pow(Math.max(0, 1 - tau / 1.5), 1.5);
        colr[i * 3] = p.c; colr[i * 3 + 1] = p.c; colr[i * 3 + 2] = p.c;
        any = true;
      }
      for (let k = 0; k < NDU * 2; k++, i++) {
        const p = dust[k], b = p.b, tau = tt - tE[b];
        if (tt <= 0 || tau < 0 || tau > 1.2) { alpha[i] = 0; continue; }
        const R = p.r * (1 - Math.exp(-tau / 0.3));
        pos[i * 3] = land[b].x + p.dx * R; pos[i * 3 + 1] = 0.03 + 0.25 * tau * (b === 0 ? 1 : 0.3) + 0.1 * (1 - Math.exp(-tau / 0.2)) * (b === 0 ? 1 : 0.2);
        pos[i * 3 + 2] = (b === 0 ? 0 : zd) + p.dz * R;
        size[i] = (b === 0 ? 0.08 : 0.015) + p.s1 * (1 - Math.exp(-tau / 0.4));
        const fa = 1 - tau / 1.2;
        alpha[i] = p.a0 * Math.min(1, tau / 0.03) * fa * fa;
        colr[i * 3] = p.c; colr[i * 3 + 1] = p.c * 0.96; colr[i * 3 + 2] = p.c * 0.9;
        any = true;
      }
      if (any || L1.live) {
        const a = L1.geo.attributes;
        a.position.needsUpdate = true; a.aSize.needsUpdate = true; a.aAlpha.needsUpdate = true; a.aCol.needsUpdate = true;
      }
      L1.live = any;
    }
    // glow, impact flashes, sparks
    {
      const L2 = hotL, pos = L2.pos, size = L2.size, alpha = L2.alpha, colr = L2.colr;
      let any = false;
      alpha[0] = env; if (env > 0) { pos[0] = MX + 0.06; pos[1] = h; pos[2] = 0; size[0] = 0.35; colr[0] = 2.2; colr[1] = 1.4; colr[2] = 0.6; any = true; }
      for (let b = 0; b < 2; b++) {
        const d = tt - tE[b], j = 1 + b;
        if (tt > 0 && d >= 0 && d < 0.25) {
          pos[j * 3] = land[b].x; pos[j * 3 + 1] = 0.03; pos[j * 3 + 2] = b === 0 ? 0 : zd;
          size[j] = b === 0 ? 0.9 : 0.06; alpha[j] = Math.exp(-d / (b === 0 ? 0.035 : 0.015)) * (b === 0 ? 1 : 0.5);
          colr[j * 3] = 2.4; colr[j * 3 + 1] = 1.5; colr[j * 3 + 2] = 0.7; any = true;
        } else alpha[j] = 0;
      }
      let lines = false;
      for (let k = 0; k < NSP; k++) {
        const p = sparks[k], b = p.b, tau = tt - tE[b], j = 3 + k;
        if (tt <= 0 || tau < 0 || tau > p.life) {
          alpha[j] = 0;
          for (let q = 0; q < 6; q++) lcol[k * 6 + q] = 0;
          continue;
        }
        const ox = land[b].x, oz = b === 0 ? 0 : zd;
        const e = 1 - Math.exp(-tau / tauD);
        const x = ox + p.vx * tauD * e, z = oz + p.vz * tauD * e;
        let y = 0.01 + p.vy * tauD * e - G * tauD * (tau - tauD * e);
        if (y < 0.004) y = 0.004;
        const t2 = Math.max(0, tau - 0.012), e2 = 1 - Math.exp(-t2 / tauD);
        let y2 = 0.01 + p.vy * tauD * e2 - G * tauD * (t2 - tauD * e2);
        if (y2 < 0.004) y2 = 0.004;
        const heat = 1 - tau / p.life, kk = p.k * Math.sqrt(heat);
        const cr = (2.6 * heat + 0.4) * kk, cg = 1.6 * Math.pow(heat, 1.5) * kk, cb = 0.6 * heat * heat * heat * kk;
        pos[j * 3] = x; pos[j * 3 + 1] = y; pos[j * 3 + 2] = z;
        size[j] = 0.028; alpha[j] = kk; colr[j * 3] = cr; colr[j * 3 + 1] = cg; colr[j * 3 + 2] = cb;
        const o = k * 6;
        lpos[o] = x; lpos[o + 1] = y; lpos[o + 2] = z;
        lpos[o + 3] = ox + p.vx * tauD * e2; lpos[o + 4] = y2; lpos[o + 5] = oz + p.vz * tauD * e2;
        lcol[o] = cr; lcol[o + 1] = cg; lcol[o + 2] = cb;
        lcol[o + 3] = cr * 0.12; lcol[o + 4] = cg * 0.12; lcol[o + 5] = cb * 0.12;
        any = true; lines = true;
      }
      if (any || L2.live) {
        const a = L2.geo.attributes;
        a.position.needsUpdate = true; a.aSize.needsUpdate = true; a.aAlpha.needsUpdate = true; a.aCol.needsUpdate = true;
        lineGeo.attributes.position.needsUpdate = true; lineGeo.attributes.color.needsUpdate = true;
      }
      L2.live = any || lines;
    }

    // scuffs on the floor
    const sMask = (tt > 0 && tt >= tE[0] ? 1 : 0) | (tt > 0 && tt >= tE[1] ? 2 : 0);
    if (scuffs && sMask !== lastScuff) {
      lastScuff = sMask;
      for (let b = 0; b < 2; b++) {
        const on = (sMask >> b) & 1;
        if (on) {
          if (b === 0) { dummy.position.set(land[0].x + 0.3, 0.003, 0); dummy.scale.set(0.9, 1, 0.13); }
          else { dummy.position.set(land[1].x, 0.003, zd); dummy.scale.set(0.06, 1, 0.05); }
        } else { dummy.position.set(0, -10, 0); dummy.scale.set(0.001, 1, 0.001); }
        dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
        scuffs.setMatrixAt(b, dummy.matrix);
      }
      scuffs.instanceMatrix.needsUpdate = true;
    }

    // the timer: 0.000 before, t while running, the landing time after
    const ms = done ? Math.round(tMax * 1000) : tt > 0 ? Math.round(Math.min(tt, tMax) * 1000) : 0;
    if (ms !== lastMs) { lastMs = ms; paintTimer(ms / 1000); }

    // the chronograph: each gate's eyes go green as the round passes
    let gx = -1e9;
    if (tt > 0 && P(B0, Math.min(tt, tE[0]), rifleLocal)) gx = rifleLocal.x;
    const gMask = (gx >= MX + gateX[0] ? 1 : 0) | (gx >= MX + gateX[1] ? 2 : 0);
    if (gateLeds && gMask !== lastGate) {
      lastGate = gMask;
      for (let k = 0; k < 4; k++) {
        const on = (gMask >> (k >> 1)) & 1;
        if (on) ledCol.setRGB(0.2, 3, 0.4); else ledCol.setRGB(3, 0.15, 0.05);
        gateLeds.setColorAt(k, ledCol);
      }
      if (gateLeds.instanceColor) gateLeds.instanceColor.needsUpdate = true;
    }
    const cState = gMask & 2 ? 1 : 0;
    if (chronoMat && chronoMat.emissiveMap && cState !== lastChrono) { lastChrono = cState; chronoMat.emissiveMap.offset.y = cState ? 0 : 0.5; }

    // lamps
    const live = tt > 0 && tt <= tMax + 1.5 ? 1 : 0;
    if (live !== lastSign) { lastSign = live; signMat.emissiveIntensity = live ? 2.4 : 0.15; }
    const led = tt > 0 ? 2 : ((Math.floor(now / 600) & 1) ? 1 : 0);
    if (trigLed && led !== lastLed) {
      lastLed = led;
      if (led === 2) trigLed.material.color.setRGB(2.6, 1.2, 0.1);
      else if (led === 1) trigLed.material.color.setRGB(0.1, 2.5, 0.3);
      else trigLed.material.color.setRGB(0.02, 0.25, 0.04);
    }
    const rel = tt > 0 ? 1 : 0;
    if (relLed && rel !== lastRel) { lastRel = rel; if (rel) relLed.material.color.setRGB(0.1, 1.2, 0.2); else relLed.material.color.setRGB(3, 0.2, 0.1); }
  }

  return (t, now, done) => {
    try { frame(Number.isFinite(t) ? t : 0, Number.isFinite(now) ? now : 0, !!done); } catch (e) { /* never throw into the stage */ }
  };
}
