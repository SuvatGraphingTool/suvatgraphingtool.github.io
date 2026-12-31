// homes3d.js — the inside of ordinary places: a kitchen, a living room, a bedroom, a classroom, a sports hall, a
// warehouse. A question about a cup on a kitchen shelf happens in a kitchen, not on a hillside.
//
// The motion runs across the picture at z = 0; the back wall stands behind it, the furniture against that wall and
// out of the motion's way, and what the thing leaves (the shelf, the table, the worktop) stands with its edge exactly
// where the engine has it. Everything here is set dressing: nothing moves, and nothing is measured from it.

import { vantageOf } from '../scene/vantage.js';
import { makeObjects } from './objects3d.js';
import { OBJECTS, objectOf } from '../scene/objects.js';
import { lengthOf } from '../scene/sizes.js';

/** which room a question's words put it in */
export function roomKind(words) {
  const w = String(words || '').toLowerCase();
  if (/bowling (?:alley|lane)|ten-?pin/.test(w)) return 'alley';
  if (/snooker|billiard|pool (?:table|ball|cue)/.test(w)) return 'games';
  if (/\baisle\b|supermarket|grocer|\bshop\b/.test(w) && !/workshop/.test(w)) return 'shop';
  if (/corridor|hallway|passage/.test(w)) return 'corridor';
  if (/treadmill/.test(w)) return 'hall';
  if (/\bplank\b|gutter|drain ?pipe|\bpipe\b|scaffold/.test(w) && !/living|sofa|carpet|bedroom|kitchen|classroom|school/.test(w)) return 'warehouse';
  if (/bath|shower|toilet|\bloo\b/.test(w)) return 'bathroom';
  if (/kitchen|worktop|countertop|counter\b|cooker|oven|fridge|freezer|sink|saucepan|frying|kettle|toaster|microwave|chef|cook/.test(w)) return 'kitchen';
  if (/classroom|school|teacher|student|pupil|desk|library|office|lecture|exam|whiteboard|\blab\b|laborator/.test(w)) return 'classroom';
  if (/bedroom|\bbed\b|bunk|wardrobe|pillow|mattress|duvet|\bcot\b/.test(w)) return 'bedroom';
  if (/gym|sports hall|trampoline|basketball|badminton|volleyball|vault|beam\b|dodgeball|climbing wall|ice rink|bowling/.test(w)) return 'hall';
  if (/warehouse|factory|conveyor|forklift|crate|garage|workshop|workbench|depot|\bshed\b|pallet|store ?room/.test(w)) return 'warehouse';
  if (/cup|mug|plate|bowl|\bglass\b|bottle|jug|teapot|spoon|fork|knife|\bpan\b|\begg\b|cake|jelly|bread|toast|sandwich|tin\b|\bjar\b/.test(w)) return 'kitchen';
  return 'living';
}

export function makeHomes(THREE, { std, mesh, at, tex, TEX, tiled }) {
  const O = makeObjects(THREE, TEX);
  const matt = (color, o = {}) => std({ color, roughness: 0.85, ...o });
  const box = (L, H, W, x, y, z, m, cast = true) => at(mesh(new THREE.BoxGeometry(L, H, W), m, cast), x, y, z);
  const soft = (L, H, W, x, y, z, mName, colour, b = 0.012) => at(O.build({ parts: [{ s: 'box', d: [L, H, W], at: [0, 0, 0], m: mName, c: colour, b }] }), x, y, z);
  const thing = (name, x, y, z, turn = 0, scale = 1) => { const g = O.build(OBJECTS[name] || objectOf(name), { scale }); g.position.set(x, y, z); g.rotation.y = turn; return g; };
  const paper = (name, w, h, paint) => (tex ? tex(name, w, h, paint) : null);

  /** tiles: a square of colour with a lighter line of grout, laid to size */
  const tiles = (key, a, b, grout, sx, sy, o = {}) => {
    const t = paper(`home-${key}`, 256, 256, (g, w, h) => { g.fillStyle = grout; g.fillRect(0, 0, w, h); for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * w / 2 + 3, y * h / 2 + 3, w / 2 - 6, h / 2 - 6); } });
    return std({ ...(t ? { map: tiled(t, sx, sy), color: 0xffffff } : { color: new THREE.Color(b) }), roughness: 0.35, ...o });
  };
  const bricks = (key, a, sx, sy) => {
    const t = paper(`home-${key}`, 256, 128, (g, w, h) => { g.fillStyle = '#f7f5f0'; g.fillRect(0, 0, w, h); for (let r = 0; r < 2; r++) for (let x = -1; x < 3; x++) { g.fillStyle = a; g.fillRect(x * w / 2 + (r % 2 ? w / 4 : 0) + 2, r * h / 2 + 2, w / 2 - 4, h / 2 - 4); } });
    return std({ ...(t ? { map: tiled(t, sx, sy), color: 0xffffff } : { color: new THREE.Color(a) }), roughness: 0.22 });
  };
  const boards = (sx, sy, tint) => std({ ...(TEX?.wood ? { map: tiled(TEX.wood(), sx, sy) } : {}), color: tint, roughness: 0.5 });

  const STYLE = {
    kitchen: { wall: 0xdfe6dc, floor: (w, d) => tiles('kitchen-floor', '#d9d3c7', '#cbc3b4', '#b6ae9f', w / 0.8, d / 0.8) },
    bathroom: { wall: 0xe7eef0, floor: (w, d) => tiles('bath-floor', '#f3f5f5', '#9fb6bd', '#cfd6d8', w / 0.7, d / 0.7) },
    living: { wall: 0xe9e0cf, floor: (w, d) => boards(w / 1.6, d / 1.6, 0xd8ab7c) },
    bedroom: { wall: 0xcfdbe6, floor: (w, d) => matt(0xb9ad9c, { roughness: 1 }) },
    classroom: { wall: 0xf0ece0, floor: (w, d) => tiles('class-floor', '#b9bfc0', '#aeb5b7', '#a4abad', w, d) },
    hall: { wall: 0xe6e1d4, floor: (w, d) => boards(w / 2, d / 1.2, 0xe6b87c) },
    shop: { wall: 0xeef0ec, floor: (w, d) => tiles('shop-floor', '#e8e8e2', '#dfe1dc', '#c9cbc6', w / 0.9, d / 0.9) },
    corridor: { wall: 0xe6eae2, floor: (w, d) => tiles('hall-floor', '#aab7b4', '#a0aeab', '#94a19e', w, d) },
    alley: { wall: 0x3a3550, floor: () => matt(0x4a4458, { roughness: 0.95 }) },
    games: { wall: 0x5b4236, floor: () => matt(0x6b2f2c, { roughness: 1 }) },
    warehouse: { wall: 0xb9bfc4, floor: () => matt(0x9a9c9b, { roughness: 0.7 }) },
  };

  /** a window in the back wall: the day outside, a frame, a sill */
  function window_(g, x, y, w, h, back, curtain) {
    const sky = paper('home-sky', 64, 128, (c, W, H) => { const q = c.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#a9d0f2'); q.addColorStop(0.62, '#e4f1fa'); q.addColorStop(0.64, '#9dbb84'); q.addColorStop(1, '#7fa263'); c.fillStyle = q; c.fillRect(0, 0, W, H); });
    g.add(at(mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial(sky ? { map: sky } : { color: 0xdcecf8 }), false), x, y, back + 0.012));
    const f = matt(0xf8f7f3, { roughness: 0.45 });
    for (const [L, H, dx, dy] of [[w + 0.12, 0.07, 0, h / 2], [w + 0.12, 0.07, 0, -h / 2], [0.07, h, -w / 2, 0], [0.07, h, w / 2, 0], [0.04, h, 0, 0]]) g.add(box(L, H, 0.07, x + dx, y + dy, back + 0.03, f));
    g.add(box(w + 0.26, 0.04, 0.2, x, y - h / 2 - 0.05, back + 0.1, f));
    if (curtain) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.add(at(mesh(new THREE.CylinderGeometry(0.055, 0.065, h + 0.5, 12), matt(curtain, { roughness: 1 })), x + s * (w / 2 + 0.06 + i * 0.085), y - 0.08, back + 0.1));
  }
  function picture(g, x, y, w, h, back, colours) {
    g.add(box(w + 0.08, h + 0.08, 0.03, x, y, back + 0.02, matt(0x3a2d24)));
    const t = paper(`home-pic-${colours.join('')}`, 128, 96, (c, W, H) => { const q = c.createLinearGradient(0, 0, 0, H); q.addColorStop(0, colours[0]); q.addColorStop(1, colours[1]); c.fillStyle = q; c.fillRect(0, 0, W, H); c.fillStyle = colours[2]; c.beginPath(); c.moveTo(0, H); c.lineTo(0, H * 0.7); c.lineTo(W * 0.3, H * 0.42); c.lineTo(W * 0.52, H * 0.68); c.lineTo(W * 0.74, H * 0.36); c.lineTo(W, H * 0.66); c.lineTo(W, H); c.fill(); c.fillStyle = '#fff4d6'; c.beginPath(); c.arc(W * 0.78, H * 0.22, 8, 0, 7); c.fill(); });
    g.add(at(mesh(new THREE.PlaneGeometry(w, h), std(t ? { map: t, roughness: 0.7 } : { color: 0x7aa0b8 }), false), x, y, back + 0.037));
  }

  /** a run of kitchen units along the back wall, from x0 to x1, its worktop at 0.9 m */
  function units(g, x0, x1, back) {
    const w = x1 - x0, cx = (x0 + x1) / 2, D = 0.6, z = back + D / 2;
    g.add(soft(w, 0.04, D + 0.03, cx, 0.9 - 0.02, z, 'marble', '#efece6', 0.01), box(w, 0.1, D - 0.1, cx, 0.05, z - 0.04, matt(0x2c2f33)));
    const n = Math.max(2, Math.round(w / 0.6)), fw = w / n, oven = Math.floor(n * 0.7);
    g.add(box(w - 0.01, 0.76, D - 0.04, cx, 0.48, z - 0.02, matt(0x476257, { roughness: 0.6 })));
    for (let i = 0; i < n; i++) {
      const x = x0 + fw * (i + 0.5);
      if (i === oven) { g.add(soft(fw - 0.02, 0.74, 0.03, x, 0.48, back + D, 'metal', '#c3c7cb'), soft(fw - 0.1, 0.4, 0.02, x, 0.42, back + D + 0.012, 'screen', '#17191d'), box(fw - 0.12, 0.02, 0.03, x, 0.68, back + D + 0.035, std({ color: 0xc8ccd0, metalness: 0.9, roughness: 0.3 })));
        for (const [dx, dz] of [[-0.13, -0.11], [0.13, -0.11], [-0.13, 0.13], [0.13, 0.13]]) g.add(at(mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.012, 24), matt(0x1a1b1e, { roughness: 0.4 })), x + dx, 0.908, z + dz));
        for (let k = 0; k < 4; k++) g.add(at(mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 12).rotateX(Math.PI / 2), matt(0x26282c)), x - 0.15 + k * 0.1, 0.79, back + D + 0.025)); continue; }
      g.add(soft(fw - 0.018, 0.16, 0.022, x, 0.775, back + D + 0.002, 'paint', '#577668', 0.005), soft(fw - 0.018, 0.56, 0.022, x, 0.4, back + D + 0.002, 'paint', '#577668', 0.005));
      for (const y of [0.8, 0.62]) g.add(box(0.12, 0.012, 0.022, x, y, back + D + 0.024, std({ color: 0xcaa25a, metalness: 0.9, roughness: 0.3 })));
    }
    return x0 + fw * (oven + 0.5);
  }

  /** the room itself, as deep and wide as what happens in it */
  function shell(g, S, x0, x1, back, front, h, leftWall) {
    const L = leftWall ?? x0 - 1.6, R = x1 + 1.8, w = R - L, cx = (L + R) / 2, d = front - back + 2;
    const wall = matt(S.wall, { roughness: 0.94 });
    g.add(at(mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), S.floor(w, d), false), cx, 0, (front + back) / 2 + 1));
    g.add(box(w + 0.3, h, 0.2, cx, h / 2, back - 0.1, wall, false), box(0.2, h, d, L - 0.1, h / 2, (front + back) / 2 + 1, wall, false), box(0.2, h, d, R + 0.1, h / 2, (front + back) / 2 + 1, wall, false));
    const sk = matt(0xf6f4ee, { roughness: 0.5 });
    g.add(box(w, 0.11, 0.025, cx, 0.055, back + 0.012, sk), box(0.025, 0.11, d, L + 0.012, 0.055, (front + back) / 2 + 1, sk), box(w, 0.08, 0.06, cx, h - 0.04, back + 0.03, sk));
    return { L, R, w, cx };
  }

  /**
   * A whole room. room: { home: kind, x0, x1, back, front, h, stand: { what, x, h, L } | null, clear: [a, b] }
   * — clear: the stretch the motion crosses, kept free of anything in front of the back wall's furniture.
   */
  function home({ home: kind = 'living', x0, x1, back = -2.2, front = 4, h = 2.7, stand = null, things = [], tMax = 3, tilted = false }) {
    const g = new THREE.Group(), S = STYLE[kind] || STYLE.living;
    const wallShelf = stand && /shelf|shelves|ledge|mantel|sill|cupboard/.test(stand.what);
    const has = (re) => !!stand && re.test(stand.what);
    const { L, R, w } = shell(g, S, x0, x1, back, front, h, wallShelf ? stand.x - stand.L : undefined);
    const mid = (L + R) / 2;
    if (kind === 'kitchen') {
      const a = L + 0.02, b = R - 0.72, hob = units(g, a, b, back);
      g.add(at(mesh(new THREE.PlaneGeometry(b - a + 0.7, 0.55), bricks('splash', '#eef1ee', (b - a) / 0.3, 0.55 / 0.15), false), (a + b + 0.7) / 2, 1.18, back + 0.006));
      g.add(thing('fridge', R - 0.36, 0, back + 0.36));
      const sinkX = a + (b - a) * 0.36;
      window_(g, sinkX, 1.72, 1.15, 0.95, back);
      g.add(soft(0.5, 0.02, 0.38, sinkX, 0.9, back + 0.32, 'steel', '#c9ced3'), box(0.42, 0.012, 0.3, sinkX, 0.906, back + 0.32, std({ color: 0x7e858c, metalness: 0.8, roughness: 0.4 })));
      g.add(O.build({ parts: [{ s: 'tube', p: [[0, 0.9, 0], [0, 1.12, 0], [0, 1.18, 0.05], [0, 1.16, 0.12], [0, 1.1, 0.13]], r: 0.012, m: 'steel' }] }).translateX(sinkX).translateZ(back + 0.12));
      // wall cupboards either side of the window, and what stands on the worktop
      const cup = (p, q) => { const n = Math.max(1, Math.round((q - p) / 0.5)), fw = (q - p) / n; if (q - p < 0.35) return; g.add(box(q - p, 0.66, 0.32, (p + q) / 2, 1.86, back + 0.16, matt(0x476257))); for (let i = 0; i < n; i++) g.add(soft(fw - 0.014, 0.64, 0.02, p + fw * (i + 0.5), 1.86, back + 0.33, 'paint', '#577668', 0.005), box(0.012, 0.1, 0.02, p + fw * (i + 0.5) + (i % 2 ? -1 : 1) * (fw / 2 - 0.05), 1.62, back + 0.35, std({ color: 0xcaa25a, metalness: 0.9, roughness: 0.3 }))); };
      cup(wallShelf ? a + 0.4 : a, sinkX - 0.72); cup(sinkX + 0.72, b);
      g.add(thing('saucepan', hob - 0.13, 0.915, back + 0.2, 2.4), thing('kettle', hob + 0.13, 0.915, back + 0.42, 0.5, 0.85));
      g.add(thing('toaster', a + 0.5, 0.9, back + 0.26, 0.15), thing('jar', sinkX + 0.5, 0.9, back + 0.14), thing('jar', sinkX + 0.61, 0.9, back + 0.15, 1), thing('plant pot', sinkX - 0.36, 1.2, back + 0.12, 0, 0.42), thing('bowl', b - 0.35, 0.9, back + 0.3, 0, 1.5));
      for (let i = 0; i < 4; i++) g.add(thing(i % 2 ? 'orange' : 'apple', b - 0.39 + (i % 2) * 0.075, 0.97, back + 0.27 + (i >> 1) * 0.07));
    } else if (kind === 'living') {
      window_(g, mid + w * 0.16, 1.5, 1.4, 1.25, back, 0x7d5a4a);
      g.add(...(has(/bookcase|bookshelf/) ? [] : [thing('bookcase', L + 0.75, 0, back + 0.17)]), thing(has(/sofa|couch/) ? 'armchair' : 'sofa', mid + w * 0.12, 0, back + 0.55), thing('plant pot', R - 0.4, 0, back + 0.42, 0, 2.1));
      picture(g, mid - w * 0.17, 1.65, 0.75, 0.55, back, ['#f0c9a0', '#dd9f7a', '#4f6a78']);
      const rug = at(mesh(new THREE.CircleGeometry(1.25, 48).rotateX(-Math.PI / 2), matt(0x9d4a3a, { roughness: 1 }), false), mid, 0.006, 0.1); rug.scale.x = 1.35; g.add(rug); const rug2 = at(mesh(new THREE.RingGeometry(0.92, 1.02, 48).rotateX(-Math.PI / 2), matt(0xe8d9bd, { roughness: 1 }), false), mid, 0.009, 0.1); rug2.scale.x = 1.35; g.add(rug2);
    } else if (kind === 'bedroom') {
      window_(g, mid - w * 0.05, 1.55, 1.2, 1.1, back, 0x5f7fa5);
      g.add(thing('bed', R - 1.25, 0, back + 0.6, Math.PI)); if (!has(/wardrobe/)) g.add(thing('wardrobe', L + 0.75, 0, back + 0.32));
      g.add(thing('stool', R - 0.0 - 2.55, 0, back + 0.3, 0, 0.85), thing('lamp', R - 2.55, 0.51, back + 0.3, 0, 0.8), thing('teddy', R - 0.75, 0.52, back + 0.5, -0.3, 0.9));
      picture(g, R - 1.2, 1.7, 0.6, 0.45, back, ['#bcd6ea', '#8fb0c9', '#4a6a55']);
    } else if (kind === 'classroom') {
      g.add(box(Math.min(3, w * 0.5), 1.15, 0.03, mid, 1.65, back + 0.03, std({ color: 0xfbfbf8, roughness: 0.2 })), box(Math.min(3, w * 0.5) + 0.08, 0.05, 0.08, mid, 1.05, back + 0.05, std({ color: 0xb4b9be, metalness: 0.8, roughness: 0.4 })));
      const nW = w > 7 ? 2 : 1; for (let i = 0; i < nW; i++) window_(g, i ? L + 0.95 : R - 1, 1.65, 1.1, 1.25, back);
      g.add(thing('clock', mid + Math.min(3, w * 0.5) / 2 + 0.3, 2.25, back + 0.03), thing('bookcase', L + (nW > 1 ? 2.05 : 0.6), 0, back + 0.17));
      const dx = mid + 0.2; g.add(thing('desk', dx, 0, back + 0.62), thing('laptop', dx - 0.2, 0.75, back + 0.6, 0.2), thing('book', dx + 0.3, 0.75, back + 0.62, 0.4), thing('book', dx + 0.31, 0.785, back + 0.62, 0.15), thing('chair', dx - 0.1, 0, back + 1.15, -Math.PI / 2));
    } else if (kind === 'hall') {
      // wall bars, a line of high windows, the court's lines
      const bar = boards(1, 1, 0xd8a468); for (let x = L + 0.8; x < R - 0.8; x += 1.05) { for (const s of [-0.46, 0.46]) g.add(box(0.05, 2.4, 0.12, x + s, 1.2, back + 0.1, bar)); for (let y = 0.2; y < 2.4; y += 0.2) g.add(at(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.92, 8).rotateZ(Math.PI / 2), bar), x, y, back + 0.13)); }
      for (let x = L + 1.4; x < R - 0.8; x += 2.4) if (h > 3.6) window_(g, x, h - 0.75, 1.7, 0.75, back);
      const line = matt(0xf4f4f0); g.add(box(w, 0.004, 0.05, mid, 0.004, 1.1, line, false), box(w, 0.004, 0.05, mid, 0.004, -1.3, matt(0x2f6fb0), false), at(mesh(new THREE.RingGeometry(1.75, 1.8, 64).rotateX(-Math.PI / 2), matt(0xc8302c), false), mid, 0.005, 1.1));
      // (basketball: the ring stands where the engine has the ball come down through its height, or past where it lands)
      const bb = things.find((q) => /basketball|netball/.test(q.noun || ''));
      if (bb) { const n = 160, ps = Array.from({ length: n + 1 }, (_, i) => bb.pos((tMax * i) / n)), j = ps.findIndex((q, i) => i && ps[i - 1].y > 3.05 && q.y <= 3.05), hoop = thing('basketball hoop', 0, 0, 0, -Math.PI / 2, 1); hoop.position.set((j > 0 ? ps[j].x : ps[n].x + 1.2) + 0.42, 0, 0); g.add(hoop); }
      g.add(soft(1.9, 0.12, 0.9, R - 1.3, 0.06, back + 0.85, 'cloth', '#2a5f9e', 0.04), soft(1.9, 0.12, 0.9, R - 1.3, 0.18, back + 0.85, 'cloth', '#2a5f9e', 0.04));
    } else if (kind === 'bathroom') {
      // white tiles to shoulder height with a coloured line along them, a basin under a mirror, a towel on its rail, a frosted window
      const chrome = std({ color: 0xd4dade, metalness: 0.9, roughness: 0.2 }), china = std({ color: 0xfbfbf9, roughness: 0.18 }), sx = R - 1.5, tx = mid + 0.2;
      g.add(box(w, 1.35, 0.02, mid, 0.675, back + 0.012, bricks('bath-wall', '#fbfcfb', w / 0.4, 1.35 / 0.2)), box(w, 0.07, 0.026, mid, 1.38, back + 0.014, matt(0x3f8f9a, { roughness: 0.3 })));
      g.add(box(0.62, 0.14, 0.44, sx, 0.84, back + 0.24, china), box(0.44, 0.012, 0.28, sx, 0.913, back + 0.26, matt(0xc9dbe0, { roughness: 0.2 })), box(0.16, 0.78, 0.16, sx, 0.39, back + 0.16, china), box(0.03, 0.14, 0.03, sx, 0.98, back + 0.09, chrome), box(0.03, 0.025, 0.14, sx, 1.05, back + 0.14, chrome));
      g.add(box(0.66, 0.86, 0.02, sx, 1.78, back + 0.02, matt(0xf6f4ee)), box(0.56, 0.76, 0.024, sx, 1.78, back + 0.024, std({ color: 0xc6dbe4, metalness: 0.35, roughness: 0.08 })));
      g.add(box(0.8, 0.02, 0.02, tx, 1.24, back + 0.09, chrome), box(0.62, 0.62, 0.05, tx, 0.95, back + 0.09, matt(0xe58a6b, { roughness: 1 })), box(0.62, 0.05, 0.054, tx, 0.74, back + 0.09, matt(0xfbeee4, { roughness: 1 })));
    } else if (kind === 'shop') {
      // an aisle: a long run of shelves behind, tins and boxes and bottles on every one, the signs that hang over it
      const z = back + 0.32, steel = matt(0xf2f3f0), a = L + 0.3, b = R - 0.3, cols = [0xc8372d, 0xe0a42a, 0x2f6fb0, 0x3f8a52, 0xd8703a, 0x7a4a92, 0xf0ede2, 0x2b9aa0], n = Math.min(900, Math.floor((b - a) / 0.13) * 5), tins = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 14).translate(0, 0.5, 0), matt(0xffffff, { roughness: 0.45 }), n), packs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), matt(0xffffff, { roughness: 0.7 }), n), M = new THREE.Matrix4(), cc = new THREE.Color(); let i1 = 0, i2 = 0;
      g.add(box(b - a, 1.98, 0.05, (a + b) / 2, 0.99, back + 0.05, matt(0xdfe2de)));
      for (let r = 0; r < 5; r++) { const y = 0.16 + r * 0.38; g.add(box(b - a, 0.035, 0.5, (a + b) / 2, y - 0.018, z, steel), box(b - a, 0.05, 0.012, (a + b) / 2, y - 0.02, z + 0.256, matt(r % 2 ? 0xe0a42a : 0xc8372d)));
        for (let x = a + 0.1, k = 0; x < b - 0.1; x += 0.13, k++) { const run = Math.floor(k / 6) + r * 3, tin = run % 3 === 1, h = 0.13 + ((run * 7) % 5) * 0.03; cc.set(cols[(run * 5 + r) % cols.length]); if (tin && i1 < n) { M.makeScale(0.1, h, 0.1).setPosition(x, y, z + 0.14); tins.setMatrixAt(i1, M); tins.setColorAt(i1++, cc); } else if (i2 < n) { M.makeScale(0.115, h * 1.35, 0.14).setPosition(x, y, z + 0.14); packs.setMatrixAt(i2, M); packs.setColorAt(i2++, cc); } } }
      tins.count = i1; packs.count = i2; for (const q of [tins, packs]) { q.castShadow = q.receiveShadow = true; q.frustumCulled = false; g.add(q); }
      for (let x = a + 0.6; x < b; x += 2.4) g.add(box(0.05, 1.98, 0.54, x, 0.99, z, steel)); for (let x = L + 2; x < R - 1; x += 5) if (h > 2.6) g.add(box(1.3, 0.34, 0.04, x, 2.35, back + 0.7, matt(0x2f6f52)), box(0.9, 0.05, 0.045, x, 2.38, back + 0.7, matt(0xf6f4ee)));
    } else if (kind === 'corridor') {
      // doors down one side, each with its light and its number plate, a notice board, a rail, strip lights
      g.add(box(w, 0.95, 0.02, mid, 0.475, back + 0.012, matt(0x7fa39a)), box(w, 0.06, 0.05, mid, 0.98, back + 0.03, matt(0xb98a55)));
      for (let x = L + 1.2, i = 0; x < R - 0.8; x += 2.9, i++) { g.add(box(1.02, 2.12, 0.05, x, 1.06, back + 0.03, matt(0xf4f2ea)), box(0.88, 2.03, 0.05, x, 1.015, back + 0.05, matt([0xb5713a, 0xa8642f][i % 2])), box(0.2, 0.7, 0.056, x + 0.2, 1.45, back + 0.05, std({ color: 0xcfe2ea, roughness: 0.1 })), box(0.13, 0.03, 0.05, x - 0.33, 1.02, back + 0.1, std({ color: 0xc9ced3, metalness: 0.9, roughness: 0.3 })), box(0.16, 0.1, 0.01, x - 0.72, 1.62, back + 0.02, matt(0x2f4a6a)));
        if (x + 1.45 < R - 0.7) { if (i % 2) g.add(box(1.1, 0.75, 0.03, x + 1.45, 1.6, back + 0.02, matt(0xb98a55)), ...[[-0.35, 0.1, 0xf6f4ee], [0, -0.08, 0xf2d27a], [0.32, 0.12, 0xa9cfe6]].map(([dx, dy, cc]) => box(0.24, 0.32, 0.034, x + 1.45 + dx, 1.6 + dy, back + 0.022, matt(cc)))); else g.add(thing('fire extinguisher', x + 1.45, 0, back + 0.2)); } }
    } else if (kind === 'alley') {
      // the lane: maple boards, a gutter each side, the pins in their triangle past where the ball gets to, the lanes beside it
      const xe = Math.max(...things.map((q) => q.pos(tMax).x), x0 + 2), xp = Math.min(R - 1.3, Math.max(xe + 0.6, x1 - 1.4)), maple = boards(w / 1.4, 1, 0xe6bf84), gut = matt(0x26282e, { roughness: 0.5 }), pin = O.build(OBJECTS['bowling pin'] || objectOf('bowling pin'));
      for (const z of tilted ? [-1.7] : [0, -1.7]) { g.add(box(w, 0.02, 1.06, mid, -0.004, z, maple, false)); for (const s of [-1, 1]) g.add(box(w, 0.008, 0.24, mid, 0.004, z + s * 0.655, gut, false), box(w, 0.05, 0.06, mid, 0.025, z + s * 0.81, matt(0xc9a24a)));
        for (let r = 0; r < 4; r++) for (let j = 0; j <= r; j++) { const p = pin.clone(); p.position.set(xp + r * 0.264, 0.008, z + (j - r / 2) * 0.305); g.add(p); }
        for (let i = -3; i <= 3; i++) { const q = mesh(new THREE.CircleGeometry(0.035, 3).rotateX(-Math.PI / 2), matt(0x7a4526), false); q.scale.x = 2.4; q.position.set(x0 + 4 - Math.abs(i) * 0.12, 0.009, z + i * 0.14); g.add(q); } }
      g.add(box(0.1, 1.5, 4, xp + 1.1, 1.5, -0.8, matt(0x1d1b28)), box(w, 0.3, 0.03, mid, 1.9, back + 0.02, std({ color: 0xff7a4a, emissive: 0xd8502a, emissiveIntensity: 0.5 })), box(w, 0.08, 0.03, mid, 1.6, back + 0.02, std({ color: 0x5ad0e0, emissive: 0x2aa0b8, emissiveIntensity: 0.5 })));
    } else if (kind === 'games') {
      // the snooker table itself, its bed at the height the ball runs at (plan.room.y0 has the floor that much lower)
      const T = 0.86, W = 1.78, a = Math.min(x0 + 0.1, mid - 1.78), b = Math.max(x1 - 0.1, a + 3.57), m = (a + b) / 2, len = b - a, cloth = matt(0x1f7a4c, { roughness: 1 }), wood = std({ color: 0x5a2c1a, roughness: 0.35 }), n = Math.max(2, Math.round(len / 1.8));
      g.add(box(len, 0.06, W, m, T - 0.03, 0, cloth), box(len + 0.3, 0.2, W + 0.3, m, T - 0.17, 0, wood)); for (const z of [-W / 2 - 0.08, W / 2 + 0.08]) g.add(soft(len + 0.34, 0.05, 0.12, m, T + 0.02, z, 'gloss', '#5a2c1a'), box(len, 0.035, 0.05, m, T + 0.017, z - Math.sign(z) * 0.075, cloth)); for (const x of [a - 0.08, b + 0.08]) g.add(soft(0.12, 0.05, W + 0.3, x, T + 0.02, 0, 'gloss', '#5a2c1a'), box(0.05, 0.035, W, x + (x < m ? 0.075 : -0.075), T + 0.017, 0, cloth));
      for (const x of [a, m, b]) for (const z of [-W / 2, W / 2]) g.add(at(mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.07, 20), matt(0x0c0c0e), false), x, T - 0.012, z)); for (let i = 0; i <= n; i++) for (const z of [-W / 2 + 0.1, W / 2 - 0.1]) g.add(at(mesh(new THREE.CylinderGeometry(0.075, 0.05, T - 0.2, 14), wood), a + 0.1 + ((len - 0.2) * i) / n, (T - 0.2) / 2, z));
      const line = matt(0xe9efe6); g.add(box(0.006, 0.002, W, a + len * 0.2, T + 0.001, 0, line, false)); [[0.5, 0x2f5fb0], [0.75, 0xe58fa8], [0.91, 0x15151a]].forEach(([u, cc]) => g.add(at(mesh(new THREE.SphereGeometry(0.026, 20, 14), std({ color: cc, roughness: 0.15 })), a + len * u, T + 0.026, -0.42)));
      picture(g, m - 0.9, T + 0.85, 0.7, 0.5, back, ['#e8d3a8', '#b98a5a', '#4f6a4a']); g.add(box(1.6, 0.14, 0.5, m, T + 1.75, -0.3, matt(0x2f5a44)));
    } else {
      // racking with crates and barrels, a strip of hazard paint
      const up = std({ color: 0x2f5fa8, roughness: 0.5, metalness: 0.4 }), bm = std({ color: 0xe07a24, roughness: 0.5, metalness: 0.4 }), z = back + 0.5;
      for (let x = L + 0.4; x < R - 1.2; x += 2.2) { const r = Math.min(x + 2.2, R - 0.3);
        for (const X of [x, r]) for (const dz of [-0.4, 0.4]) g.add(box(0.07, Math.min(h, 3), 0.07, X, Math.min(h, 3) / 2, z + dz, up));
        for (const y of [0.95, 1.95]) { for (const dz of [-0.4, 0.4]) g.add(box(r - x, 0.09, 0.05, (x + r) / 2, y, z + dz, bm)); g.add(box(r - x, 0.02, 0.8, (x + r) / 2, y + 0.05, z, boards(2, 1, 0xc9a070))); }
        for (const [y, k] of [[0, 0], [1.01, 1], [2.01, 2]]) for (let i = 0; i < 3; i++) { const s = 0.42 + ((i * 7 + k * 5) % 4) * 0.06; if ((i + k * 2) % 4 === 3) { if (y === 0) g.add(thing('barrel', x + 0.45 + i * 0.66, 0, z, 0, 0.85)); continue; } g.add(soft(s * 1.15, s, s, x + 0.45 + i * 0.66, y + s / 2, z, (i + k) % 2 ? 'card' : 'wood', (i + k) % 2 ? '#c49a66' : '#b98552', 0.012)); } }
      g.add(box(w, 0.004, 0.09, mid, 0.004, back + 1.25, matt(0xe8b820), false));
    }
    if (stand) g.add(support(stand, { indoors: true }));
    return g;
  }

  /** what a thing leaves: a shelf on its brackets, a table, a wall, a tree — its top at stand.h, its edge at stand.x */
  function support(stand) {
    const { what, x, h, L } = stand, g = new THREE.Group();
    if (/\bramp\b|half[- ]?pipe|quarter[- ]?pipe|kicker/.test(what)) {
      // a skate ramp: a level deck to the edge, a curved run up to it from behind, ply on a timber frame, a steel lip
      const W = 2.4, run = Math.max(2.2, h * 1.8), n = 24, pts = Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [x - L - run * (1 - u), h * u * u * (3 - 2 * u)]; });
      const sh = new THREE.Shape(); sh.moveTo(pts[0][0], 0); for (const p of pts) sh.lineTo(p[0], p[1] - 0.03); sh.lineTo(x - 0.02, h - 0.03); sh.lineTo(x - 0.02, 0); sh.closePath();
      const side = new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false }); for (const z of [-W / 2, W / 2 - 0.04]) { const q = new THREE.Mesh(side, matt(0xb98a55)); q.position.z = z; q.castShadow = q.receiveShadow = true; g.add(q); }
      const top = [...pts, [x, h]], pos = [], idx = []; top.forEach((p, i) => { pos.push(p[0], p[1], W / 2 + 0.03, p[0], p[1], -W / 2 - 0.03); if (i) { const a = i * 2 - 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setIndex(idx); sg.computeVertexNormals(); const skin = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: 0xd9b27c, roughness: 0.6, side: THREE.DoubleSide })); skin.castShadow = skin.receiveShadow = true; g.add(skin);
      g.add(box(0.05, 0.05, W + 0.08, x - 0.02, h - 0.02, 0, matt(0x8d949c)), box(0.03, h - 0.06, W - 0.1, x - 0.03, h / 2 - 0.03, 0, matt(0x9a7146)));
      for (const z of [-0.6, 0, 0.6]) g.add(box(0.04, h - 0.08, 0.08, x - 0.005, h / 2 - 0.04, z, matt(0x7c5a36)));
      return g;
    }
    if (/diving|spring ?board|high board/.test(what)) {
      // a diving tower at a pool: a concrete column behind, a platform cantilevered out to the edge, a ladder, rails
      const W = 1.8, D = 2.6 + Math.min(2, h * 0.12), con = matt(0xe4e7ea, { roughness: 0.8 }), st = std({ color: 0xc4ccd2, roughness: 0.25, metalness: 0.85 }), blue = matt(0x1f6fb8, { roughness: 0.6 }), cx = x - D + 0.45;
      g.add(soft(0.8, h - 0.16, 1.1, cx, (h - 0.16) / 2, 0, 'paint', '#e4e7ea', 0.05), soft(D, 0.16, W, x - D / 2, h - 0.1, 0, 'paint', '#e4e7ea', 0.03), box(D - 0.02, 0.024, W - 0.1, x - D / 2, h - 0.012, 0, blue), box(1.3, h * 0.03 + 0.2, 0.9, cx + 0.7, h - 0.26, 0, con));
      for (let y = 3; y < h - 1.5; y += 3) g.add(soft(D * 0.6, 0.12, W * 0.85, cx + D * 0.3 - 0.2, y, 0, 'paint', '#e4e7ea', 0.02), box(D * 0.6, 0.02, W * 0.8, cx + D * 0.3 - 0.2, y + 0.068, 0, blue));
      for (const z of [-W / 2 + 0.06, W / 2 - 0.06]) { for (const q of [x - 0.9, x - 0.9 - (D - 0.95) / 2, x - D + 0.05]) g.add(box(0.045, 0.95, 0.045, q, h + 0.47, z, st)); for (const y of [0.5, 0.95]) g.add(box(D - 0.9, 0.04, 0.04, x - D / 2 - 0.45, h + y, z, st)); }
      for (const z of [-0.24, 0.24]) g.add(box(0.05, h + 0.9, 0.05, x - D - 0.12, (h + 0.9) / 2, z, st)); for (let y = 0.3; y < h; y += 0.3) g.add(box(0.035, 0.035, 0.5, x - D - 0.12, y, 0, st));
      // (the pool's edge it stands on: tiles, a dark line round it)
      g.add(box(9, 0.5, 26, x - 1.1 - 4.5, 0.05, -4, matt(0xdfe5e6)), box(0.3, 0.52, 26, x - 1.2, 0.06, -4, matt(0x2a7fb5)));
      return g;
    }
    if (/shelf|shelves|ledge|mantel|sill/.test(what)) {
      const W = 1.7; g.add(soft(L, 0.028, W, x - L / 2, h - 0.014, -0.1, 'oak', '#d2a36c', 0.006));
      for (const z of [-0.75, 0.55]) g.add(at(O.build({ parts: [{ s: 'box', d: [0.02, 0.2, 0.03], at: [0.01, 0.1, 0], m: 'iron' }, { s: 'box', d: [L * 0.85, 0.02, 0.03], at: [L * 0.42, 0.19, 0], m: 'iron' }, { s: 'tube', p: [[0.02, 0.02, 0], [L * 0.3, 0.07, 0], [L * 0.75, 0.18, 0]], r: 0.007, m: 'iron' }] }), x - L, h - 0.228, z));
      for (const [n, dz, sc] of [['mug', -0.34, 1], ['jar', -0.56, 1.1], ['plate', -0.8, 0], ['teapot', 0.42, 0.95], ['cup', 0.62, 1]]) if (sc) g.add(thing(n, x - L * 0.52, h, dz, dz * 2, sc));
      for (let i = 0; i < 4; i++) { const p = thing('plate', x - L + 0.04 + i * 0.018, h + 0.125, -0.8); p.rotation.set(0, 0, -Math.PI / 2 + 0.14); g.add(p); }
      return g;
    }
    if (/counter|worktop|worksurface|work surface|sink|cooker|sideboard/.test(what)) {
      const W = 1.8; g.add(soft(L, 0.04, W, x - L / 2, h - 0.02, -0.25, 'marble', '#efece6', 0.01), box(L - 0.06, h - 0.14, W - 0.06, x - L / 2 - 0.02, (h - 0.04) / 2 + 0.05, -0.25, matt(0x476257)), box(L - 0.14, 0.1, W - 0.14, x - L / 2 - 0.02, 0.05, -0.25, matt(0x2c2f33)));
      const n = Math.max(1, Math.round(L / 0.55)), fw = (L - 0.06) / n; for (let i = 0; i < n; i++) g.add(soft(fw - 0.02, h - 0.2, 0.02, x - L + 0.01 + fw * (i + 0.5), h / 2 + 0.03, -0.25 + W / 2 - 0.022, 'paint', '#577668', 0.005), box(0.012, 0.12, 0.02, x - L + 0.01 + fw * (i + 0.5) + fw * 0.36, h * 0.68, -0.25 + W / 2, std({ color: 0xcaa25a, metalness: 0.9, roughness: 0.3 })));
      return g;
    }
    if (/machine|launcher|server/.test(what)) {
      // a ball machine: a wheeled case, a hopper of balls on it, and the barrel they come out of, its mouth at the edge
      const w = 0.5, c0 = matt(0x23508c, { roughness: 0.5 }), dk = matt(0x24262a), yl = std({ color: 0xd7e84a, roughness: 0.8 }), q = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.34, 24, 1, true).rotateZ(Math.PI / 2), std({ color: 0x1b1d22, roughness: 0.5, side: THREE.DoubleSide })); q.position.set(x - 0.17, h + 0.03, 0); q.castShadow = true;
      g.add(soft(w, h - 0.02, 0.5, x - 0.17 - w / 2 + 0.05, (h - 0.02) / 2 + 0.1, 0, 'gloss', '#23508c', 0.05), soft(w + 0.1, 0.05, 0.6, x - 0.17 - w / 2 + 0.05, h + 0.14, 0, 'paint', '#24262a', 0.02), q);
      for (const s of [-1, 1]) for (const d of [0.05, 0.4]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 24).rotateX(Math.PI / 2), dk); t.position.set(x - 0.13 - d, 0.08, s * 0.24); t.castShadow = true; g.add(t); }
      for (let i = 0; i < 26; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.034, 16, 12), yl); const a = i * 2.4, r = 0.2 * Math.sqrt((i % 13) / 13); b.position.set(x - 0.37 + Math.cos(a) * r, h + 0.2 + (i > 12 ? 0.045 : 0), Math.sin(a) * r); b.castShadow = true; g.add(b); }
      return g;
    }
    if (/conveyor|belt/.test(what)) {
      const W = 0.8, fr = std({ color: 0x3b6ea5, roughness: 0.45, metalness: 0.5 }), rl = std({ color: 0xb9bfc5, roughness: 0.3, metalness: 0.8 }), bl = matt(0x24262a, { roughness: 0.7 }), r = 0.07;
      g.add(box(L - r, 0.012, W, x - L / 2 - r / 2, h - 0.006, 0, bl), box(L - r, 0.012, W, x - L / 2 - r / 2, h - 2 * r + 0.006, 0, bl)); for (const s of [-1, 1]) g.add(box(L - 0.04, 0.12, 0.04, x - L / 2 - 0.04, h - r, s * (W / 2 + 0.03), fr));
      for (let q = x - r; q > x - L; q -= 0.19) { const c = at(mesh(new THREE.CylinderGeometry(r - 0.012, r - 0.012, W, 18), q === x - r ? bl : rl), q, h - r, 0); c.rotation.x = Math.PI / 2; g.add(c); }
      for (const q of [x - 0.3, x - L + 0.25]) for (const s of [-1, 1]) g.add(box(0.06, h - 0.14, 0.06, q, (h - 0.14) / 2, s * (W / 2 + 0.03), fr), box(0.16, 0.02, 0.16, q, 0.01, s * (W / 2 + 0.03), fr));
      return g;
    }
    if (/stair|step|landing|bannister|banister/.test(what)) {
      // the head of the stairs: a landing with its rail, the flight going down behind it
      const D = 1.1; g.add(box(D, h, 1.5, x - D / 2, h / 2, -0.3, matt(0xf3efe6)), box(D + 0.02, 0.03, 1.52, x - D / 2, h - 0.015, -0.3, boards(1, 1, 0xc99a68)));
      for (let i = 0; i < 7; i++) g.add(box(0.03, 0.85, 0.03, x - 0.08 - i * 0.15, h + 0.42, -1, matt(0xf6f4ee))); g.add(box(D, 0.05, 0.07, x - D / 2, h + 0.87, -1, boards(1, 0.2, 0x8a5c38)));
      return g;
    }
    // a thing of its own to be thrown from (js/scene/vantage.js): its edge at x, its top at h. A vehicle is only made taller or lower
    const v = vantageOf(what, h);
    if (v?.afloat) { const s = objectOf(what) || OBJECTS['hot air balloon'], o = O.build(s, {}); o.position.set(x, h + 0.12, 0); g.add(o); return g; }
    if (v) { const k = h / v.top, w = v.rigid ? Math.max(0.85, Math.min(1.25, k)) : k, o = O.build({ parts: v.parts }, {}); o.scale.set(w, k, w); o.position.set(x, 0, 0); g.add(o); return g; }
    if (/wall|fence|hedge|gate|rampart|battlement/.test(what)) {
      const T = Math.max(0.25, Math.min(L, h * 0.35)), W = Math.max(5, h * 5), hedge = /hedge/.test(what), fence = /fence|gate/.test(what);
      const m = hedge ? matt(0x3f6a30, { roughness: 1 }) : fence ? boards(W / 1.2, 1, 0xb88a5a) : std({ ...(TEX?.stone ? { map: tiled(TEX.stone(), W / 1.2, h / 1.2) } : {}), color: /castle|city|rampart|battlement/.test(what) ? 0xb5aa98 : 0xb87a5e, roughness: 0.94 });
      const wz = 0.45 - W / 2; g.add(box(T, h - 0.06, W, x - T / 2, (h - 0.06) / 2, wz, m), box(T + 0.08, 0.06, W + 0.06, x - T / 2, h - 0.03, wz, matt(hedge ? 0x4a7a38 : 0xd8d2c4)));
      return g;
    }
    // anything the library has, at the height it is given: a fridge, a piano, a wardrobe, a chair
    const spec = objectOf(what) || OBJECTS.table, k = h / (/chair|stool/.test(what) ? (/chair/.test(what) ? 0.468 : 0.6) : /^bed|sofa|couch/.test(what) ? 0.52 : spec.size[1]);
    const most = h > 3.5 ? 1e3 : 2.2;   // (a tall thing grows as a whole; a table is only made taller)
    const o = O.build(spec, { scale: Math.max(0.5, Math.min(most, k)) }), long = spec.size[0] * Math.max(0.5, Math.min(most, k));
    if (Math.abs(k - Math.max(0.5, Math.min(most, k))) > 1e-6) o.scale.y *= k / Math.max(0.5, Math.min(most, k));
    o.position.set(x - long / 2, 0, -0.05); g.add(o); return g;
  }
  return { home, support, objects: O, lengthOf };
}
