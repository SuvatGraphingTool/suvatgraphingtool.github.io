// decode.js — a phrase taken apart. 'A metal rod', 'a lump of coal', 'a glass of milk', 'a pile of books', 'a red bucket':
// nobody can keep a model for each of these, and nobody needs to. A phrase is a shape in a material, a vessel with
// something in it, a heap of something, or a thing the library knows in another material or colour; this builds each of
// those from its words. Sizes in metres, fronts facing +x, y up (js/scene/objects-third.js). It draws; it works nothing out.

import { up, box, ball, cyl, lathe, tube, slab, torus, all, cos, sin, ALONG, FACE, FLAT } from './objects-third.js';
import { extent } from '../render/objects3d.js';

/* what a thing can be made of: the material of js/render/objects3d.js, and its colour */
const STUFF = {
  wood: ['wood'], wooden: ['wood'], timber: ['wood'], oak: ['oak'], pine: ['oak', '#e0bd86'], mahogany: ['darkwood', '#6a2f22'], ebony: ['darkwood', '#2c2320'], balsa: ['oak', '#ead6ae'], plywood: ['oak', '#d2a970'], bamboo: ['oak', '#d8c06a'],
  metal: ['metal'], metallic: ['metal'], steel: ['steel'], iron: ['iron', '#565a60'], 'cast iron': ['iron'], aluminium: ['steel', '#d3d8dd'], tin: ['steel', '#c6cbd0'], zinc: ['steel', '#aeb6bd'], titanium: ['metal', '#a5a8ad'], tungsten: ['metal', '#6d7178'], uranium: ['metal', '#5f6b5a'], platinum: ['steel', '#dfe1e2'],
  lead: ['metal', '#6b6f78'], copper: ['copper'], brass: ['brass'], bronze: ['brass', '#a9743a'], gold: ['gold'], golden: ['gold'], silver: ['steel', '#dfe3e8'], rusty: ['rust'],
  plastic: ['plastic', '#2f7fc4'], perspex: ['glass', '#cfe8f0'], nylon: ['plastic', '#e8e6de'], rubber: ['rubber'], polythene: ['plastic', '#dfe6ea'], glass: ['glass'], crystal: ['glass', '#e6f2ff'], diamond: ['glass', '#eef8ff'], ice: ['ice'], icy: ['ice'], frozen: ['ice'],
  stone: ['stone'], rock: ['stone', '#8b867c'], granite: ['stone', '#8d8a8c'], limestone: ['stone', '#cfc8b4'], sandstone: ['stone', '#cfa771'], slate: ['stone', '#4f5862'], flint: ['stone', '#5a5852'], chalk: ['white', '#f4f3ee'], marble: ['marble'], concrete: ['concrete'], cement: ['concrete'], brick: ['brick'], coal: ['black', '#232326'], charcoal: ['black', '#2d2c2e'], graphite: ['metal', '#45474c'], lava: ['light', '#e8531e'],
  clay: ['clay'], terracotta: ['clay'], ceramic: ['china'], china: ['china'], porcelain: ['china'], plasticine: ['clay', '#3f78c9'], putty: ['clay', '#d9cdb0'], dough: ['bread', '#ecd9b0'], playdough: ['clay', '#e85a8a'], blu: ['clay', '#4a8fd0'],
  paper: ['paper'], cardboard: ['card'], card: ['card'], leather: ['leather'], cloth: ['cloth'], fabric: ['cloth'], cotton: ['wool', '#f3f1ea'], wool: ['wool', '#c9485c'], woollen: ['wool', '#c9485c'], silk: ['cloth', '#c23a6a'], felt: ['cloth', '#3f8a5a'], velvet: ['cloth', '#7a2040'], canvas: ['cloth', '#cbbf9f'], rope: ['rope'], string: ['rope', '#d8c9a4'], straw: ['rope', '#dcc06a'], hay: ['rope', '#d8bd62'], wicker: ['rope', '#c09a5c'], carpet: ['wool', '#a3423c'],
  wire: ['copper'], cable: ['rubber'], hose: ['plastic', '#3a8a4a'], tape: ['plastic', '#d9b25a'],
  foam: ['foam'], sponge: ['foam', '#ecc75a'], polystyrene: ['foam', '#fbfbf8'], cork: ['card', '#c79a63'], wax: ['jelly', '#f2e6c4'], soap: ['gloss', '#f2dfe6'], turf: ['leaf', '#5c9440'], mud: ['clay', '#5e4630'], muddy: ['clay', '#5e4630'], snow: ['white', '#fafcff'], salt: ['white', '#f7f7f5'], sand: ['sand'], chocolate: ['food', '#4a2a18'], cheese: ['food', '#f2c344'], butter: ['food', '#f6dc7a'], jelly: ['jelly'], meat: ['food', '#a8433a'], fudge: ['food', '#c08a52'], tofu: ['white', '#f2ecdc'], bread: ['bread'], cake: ['bread', '#e0b56c'],
};
/* a liquid or a powder: what a vessel holds */
const POURED = {
  water: ['water'], milk: ['white', '#fbfaf4'], tea: ['jelly', '#b5662a'], coffee: ['food', '#4a2c1a'], cocoa: ['food', '#5b3420'], 'hot chocolate': ['food', '#5b3420'], cola: ['jelly', '#3a1c12'], coke: ['jelly', '#3a1c12'], lemonade: ['water', '#e9f0c4'], squash: ['jelly', '#f0902a'], juice: ['jelly', '#f39a1e'], 'orange juice': ['jelly', '#f39a1e'], 'apple juice': ['jelly', '#d9a83a'], beer: ['jelly', '#d8952a'], cider: ['jelly', '#d9a040'], wine: ['jelly', '#6d1230'], champagne: ['jelly', '#ead9a0'], soup: ['food', '#d9612a'], custard: ['food', '#f2cc4a'], porridge: ['food', '#e6d8b8'], cereal: ['food', '#d8a850'], stew: ['food', '#7a4526'], gravy: ['food', '#5e3820'],
  honey: ['jelly', '#e3a018'], jam: ['jelly', '#a81c38'], marmalade: ['jelly', '#e07818'], ketchup: ['jelly', '#c0201c'], syrup: ['jelly', '#d08a1c'], oil: ['jelly', '#d9b52a'], petrol: ['jelly', '#d8c070'], paint: ['gloss', '#2f6fc4'], ink: ['jelly', '#1c2a6a'], glue: ['white'], acid: ['jelly', '#9fd03a'], mercury: ['steel', '#cfd4d8'], cement: ['concrete'], slime: ['jelly', '#6ac02a'], blood: ['jelly', '#9c1420'], ice: ['ice'],
  sand: ['sand'], gravel: ['stone', '#9b958a'], soil: ['food', '#4b3524'], mud: ['clay', '#5e4630'], flour: ['white', '#f8f4ea'], sugar: ['white', '#fdfdfb'], salt: ['white'], rice: ['white', '#f4efdf'], coal: ['black', '#232326'], cement2: ['concrete'], sawdust: ['sand', '#d9b782'], corn: ['food', '#efc23c'], grain: ['food', '#dcb65c'], popcorn: ['white', '#fbf1cf'], sweets: ['gloss', '#e0407a'],
};
const COLOUR = { red: '#cc2b2b', scarlet: '#d0241c', blue: '#2b62c0', navy: '#1c2f5e', green: '#2f8a45', yellow: '#efc22c', orange: '#ec7a1e', purple: '#7a3aa8', violet: '#7a4ac0', pink: '#ea7aa6', brown: '#7a4e2c', black: '#202124', white: '#f5f4f0', grey: '#8b9096', gray: '#8b9096', turquoise: '#28b0ac', cream: '#f3e8cc', maroon: '#6e1c2a', beige: '#dccbaa' };
const IGNORE = /^(?:a|an|the|some|one|small|large|big|tiny|little|huge|giant|heavy|light|lightweight|smooth|rough|uniform|solid|hollow|old|new|full|empty|half-full|closed|open|sealed|rigid|thin|thick|long|short|tall|flat|round|square|rectangular|cubic|cubical|spherical|cylindrical|loaded|stationary|moving|sliding|falling|identical|\d[\d.]*|kg|g|m|cm|mm|litre)$/;

const S = (m) => ({ m: m[0], c: m[1] });
/* the shapes a material comes in */
const BLOCK = (m, L = 0.3, H = 0.2, W = 0.2, o = {}) => up([box(L, H, W, 0, H / 2, 0, m[0], m[1], { b: Math.min(L, H, W) * 0.06 })], o);
const lumps = (m, r, n = 5) => all(n, (i) => ball(r * (0.95 + 0.3 * ((i * 7) % 3)), r * (0.8 + 0.25 * ((i * 5) % 4)), r * (1 + 0.2 * ((i * 3) % 3)), r * 0.42 * cos(i * 137), r * 0.6 + r * 0.3 * sin(i * 97), r * 0.42 * sin(i * 137), m[0], m[1]));
const LUMP = (m, r = 0.06) => up(/^(black|stone|white|ice|metal|steel|gold|iron|copper|brass|glass|rust)$/.test(m[0])
  ? [lathe([[0, 0], [r * 0.7, 0], [r * 1.05, r * 0.5], [r * 0.85, r * 1.1], [r * 0.35, r * 1.4], [0, r * 1.45]].map(([a, b]) => [a, b]), m[0], m[1], { n: 6, rot: [0, 20, 7] }), lathe([[0, 0], [r * 0.6, r * 0.05], [r * 0.8, r * 0.45], [r * 0.4, r * 0.85], [0, r * 0.9]], m[0], m[1], { n: 5, at: [r * 0.62, 0, r * 0.3], rot: [0, 50, -9] })] : lumps(m, r), { breaks: /ice|glass/.test(m[0]) ? 'shatter' : undefined });
const ROD = (m, L = 1, r = 0.0125) => up([cyl(r, L, 0, r, 0, m[0], m[1], ALONG)]);
const PIPE = (m, L = 1.2, r = 0.03) => up([lathe([[r * 0.8, -L / 2], [r, -L / 2], [r, L / 2], [r * 0.8, L / 2], [r * 0.8, -L / 2]], m[0], m[1], { at: [0, r, 0], ...ALONG })]);
const SHEET = (m, L = 0.6, W = 0.42, T = 0.006) => up([box(L, T, W, 0, T / 2, 0, m[0], m[1], { b: T * 0.2 })]);
const PLANK = (m, L = 1.6, H = 0.035, W = 0.18) => up([box(L, H, W, 0, H / 2, 0, m[0], m[1], { b: 0.004 })]);
const CYL = (m, r = 0.05, h = 0.14) => up([cyl(r, h, 0, h / 2, 0, m[0], m[1])]);
const DISC = (m, r = 0.12, h = 0.018) => CYL(m, r, h);
const BALL = (m, r = 0.05) => up([ball(2 * r, 2 * r, 2 * r, 0, r, 0, m[0], m[1])]);
const RING = (m, R = 0.08) => up([torus(R, R * 0.1, 0, R * 0.1, 0, m[0], m[1], FLAT)]);
const COIL = (m, R = 0.16, r = 0.008) => up(all(7, (i) => torus(R + 0.004 * (i % 2), r, 0, r + i * r * 1.75, 0, m[0], m[1], FLAT)));
const SPRING = (m) => up([tube(Array.from({ length: 40 }, (_, i) => [0.03 * cos(i * 60), 0.004 + i * 0.0036, 0.03 * sin(i * 60)]), 0.003, m[0], m[1])]);
const LENGTHWISE = (m, r = 0.004) => up([tube(Array.from({ length: 24 }, (_, i) => [-0.3 + i * 0.026, r + (i % 2) * 0.001, 0.05 * sin(i * 48)]), r, m[0], m[1])]);
const ROLL = (m, L = 0.6, r = 0.06) => up([cyl(r, L, 0, r, 0, m[0], m[1], FACE), cyl(r * 0.3, L * 1.01, 0, r, 0, 'card', undefined, FACE), box(r * 1.6, r * 0.05, L, r * 0.75, r * 0.03, 0, m[0], m[1])]);
const WEDGE = (m) => up([slab([[-0.2, 0], [0.2, 0], [-0.2, 0.16]], 0.18, 0, 0, 0, m[0], m[1])]);
const INGOT = (m) => up([slab([[-0.12, 0], [0.12, 0], [0.1, 0.05], [-0.1, 0.05]], 0.08, 0, 0, 0, m[0], m[1], { b: 0.005 })]);
const GIRDER = (m, L = 3) => up([box(L, 0.03, 0.2, 0, 0.015, 0, m[0], m[1]), box(L, 0.26, 0.025, 0, 0.15, 0, m[0], m[1]), box(L, 0.03, 0.2, 0, 0.285, 0, m[0], m[1])]);
/* a box: planks for wood, tape for card, a plain lidded one for the rest */
const BOX = (m) => {
  const [L, H, W] = [0.46, 0.34, 0.34], b = box(L, H, W, 0, H / 2, 0, m[0], m[1], { b: 0.008 });
  if (m[0] === 'card') return up([b, box(L * 1.004, 0.003, 0.05, 0, H, 0, 'food', '#d9b882'), box(0.003, H * 0.3, 0.05, L / 2, H * 0.85, 0, 'food', '#d9b882', { mirror: 'x' }), box(0.1, 0.06, 0.003, -0.1, H * 0.6, W / 2, 'paper'), box(0.07, 0.005, 0.004, -0.1, H * 0.62, W / 2, 'black')]);
  if (/wood|oak/.test(m[0])) return up([box(L * 0.97, H * 0.98, W * 0.97, 0, H / 2, 0, 'darkwood'), ...all(4, (i) => [box(L, H * 0.215, 0.014, 0, H * (0.12 + i * 0.253), W / 2, m[0], m[1], { mirror: 'z' }), box(0.014, H * 0.215, W, L / 2, H * (0.12 + i * 0.253), 0, m[0], m[1], { mirror: 'x' }), box(L, 0.014, W * 0.22, 0, H, W * (-0.375 + i * 0.25), m[0], m[1])]), box(0.045, H, 0.012, L / 2 - 0.024, H / 2, W / 2 + 0.011, m[0], m[1], { mirror: 'xz' })]);
  return up([b, box(L * 1.02, 0.03, W * 1.02, 0, H - 0.04, 0, m[0], m[1]), box(0.05, 0.05, 0.012, 0, H - 0.06, W / 2 + 0.006, 'steel')], { breaks: m[0] === 'glass' ? 'shatter' : undefined });
};
/* words for a shape: what is made when one of these is made of something */
const FORM = {
  block: BLOCK, brick: (m) => BLOCK(m, 0.215, 0.065, 0.1025), cube: (m) => BLOCK(m, 0.1, 0.1, 0.1), cuboid: BLOCK, slab: (m) => BLOCK(m, 0.6, 0.06, 0.45), tile: (m) => SHEET(m, 0.15, 0.15, 0.008), ingot: INGOT, bullion: INGOT,
  lump: LUMP, chunk: LUMP, nugget: (m) => LUMP(m, 0.02), blob: LUMP, piece: LUMP, fragment: LUMP, shard: LUMP, hunk: LUMP, clump: LUMP, clod: LUMP,
  rod: ROD, bar: (m) => ROD(m, 0.9, 0.016), pole: (m) => ROD(m, 2.4, 0.025), stick: (m) => ROD(m, 0.5, 0.01), pipe: PIPE, tube: PIPE, girder: GIRDER, beam: (m) => PLANK(m, 2.4, 0.15, 0.12), joist: (m) => PLANK(m, 2.4, 0.15, 0.06), plank: PLANK, board: (m) => PLANK(m, 0.8, 0.018, 0.3), rail: (m) => PLANK(m, 1.6, 0.04, 0.05), strip: (m) => SHEET(m, 0.4, 0.03, 0.004), ruler: (m) => SHEET(m, 0.3, 0.03, 0.004),
  sheet: SHEET, plate: SHEET, panel: (m) => SHEET(m, 1, 0.6, 0.02), foil: SHEET, disc: DISC, disk: DISC, cylinder: CYL, bob: BALL, ball: BALL, sphere: BALL, bead: (m) => BALL(m, 0.012), ring: RING, hoop: (m) => up([torus(0.4, 0.012, 0, 0.41, 0, m[0], m[1])]), coil: COIL, reel: COIL, spring: SPRING, wire: LENGTHWISE, cable: (m) => LENGTHWISE(m, 0.009), marble: (m) => BALL(m, 0.008), ramp: WEDGE, length: LENGTHWISE, strand: LENGTHWISE, roll: ROLL, wedge: WEDGE, prism: WEDGE, box: BOX, crate: BOX, chest: BOX, case: BOX,
  grain: (m) => BALL(m, 0.0006), drop: (m) => BALL(m, 0.003), droplet: (m) => BALL(m, 0.002), cone: (m) => up([{ s: 'cone', r: 0.07, h: 0.18, at: [0, 0.09, 0], m: m[0], c: m[1] }]), pyramid: (m) => up([{ s: 'cone', r: 0.1, h: 0.13, n: 4, at: [0, 0.065, 0], m: m[0], c: m[1] }]), weight: (m) => up([cyl(0.04, 0.09, 0, 0.045, 0, m[0], m[1]), cyl(0.015, 0.03, 0, 0.1, 0, m[0], m[1])]),
};
const SOLO = { block: ['wood'], crate: ['wood'], box: ['card'], cube: ['wood', '#c99a62'], cuboid: ['wood'], slab: ['concrete'], rod: ['metal'], pipe: ['copper'], tube: ['plastic', '#d9dde0'], girder: ['rust', '#a5452f'], cylinder: ['metal'], disc: ['metal'], disk: ['metal'], hoop: ['plastic'], coil: ['copper'], wedge: ['wood'], ramp: ['wood'], cable: ['rubber'], marble: ['glass', '#3a8fd0'], prism: ['glass'], cone: ['plastic', '#ec7a1e'], pyramid: ['stone', '#d8bd84'], sheet: ['paper'], tile: ['china'], strip: ['metal'], wire: ['copper'], ingot: ['gold'], nugget: ['gold'], panel: ['wood'], spring: ['steel'] };

const HEAP = /^(pile|heap|stack|mound|tower|bundle|bunch|cluster|pair|set|row|line|column|pallet|load|collection|handful|couple|string)$/;
const VESSEL = { glass: 'glass', cup: 'cup', mug: 'mug', beaker: 'beaker', bowl: 'bowl', bucket: 'bucket', pail: 'bucket', jar: 'jar', jug: 'jug', barrel: 'barrel', flask: 'flask', vase: 'vase', pan: 'pan', saucepan: 'saucepan', plate: 'plate', dish: 'bowl', tumbler: 'glass', tankard: 'mug', basin: 'bowl' };
const SACK = /^(bag|sack|sandbag)$/, PACK = /^(packet|pack|carton)$/, CRATE = /^(crate|box|case|chest|basket|tray|punnet|hamper)$/;

const singular = (w) => (/(ss|us|is)$/.test(w) ? w : w.replace(/ves$/, 'f').replace(/(ch|sh|x|ss)es$/, '$1').replace(/oes$/, 'o').replace(/ies$/, 'y').replace(/s$/, ''));
const one = (p) => p.replace(/\S+$/, singular);
const move = (parts, dx, dy, dz, k = 1, turn = 0) => {
  const a = (turn * Math.PI) / 180, C = Math.cos(a), N = Math.sin(a);
  // (each mirrored part written out, so that a copy can be moved and turned as a whole about the upright)
  return parts.flatMap((q) => {
    const m = q.mirror || '', xs = /x/.test(m) ? [1, -1] : [1], zs = /z/.test(m) ? [1, -1] : [1];
    if (turn && (q.ring || q.row || m)) return [];
    return xs.flatMap((sx) => zs.map((sz) => {
      const o = { ...q, k: undefined }; delete o.k; delete o.mirror;
      for (const f of ['r', 'r2', 'h', 'R', 'w', 'b']) if (typeof o[f] === 'number') o[f] *= k;
      if (o.d) o.d = o.d.map((v) => v * k); if (o.p) o.p = o.p.map((v) => v.map((u) => u * k));
      if (o.row) o.row = { ...o.row, step: o.row.step.map((v) => v * k) }; if (o.ring) o.ring = { ...o.ring, r: o.ring.r * k };
      const [x, y, z] = q.at || [0, 0, 0], X = x * k * sx, Zz = z * k * sz;
      o.at = [X * C + Zz * N + dx, y * k + dy, -X * N + Zz * C + dz];
      if ((sx < 0 || sz < 0) && o.rot) o.rot = [o.rot[0] * sz, o.rot[1] * sx * sz, o.rot[2] * sx];
      if (sx < 0 && o.p && o.s !== 'lathe') o.p = o.p.map((v) => [-v[0], ...v.slice(1)]);
      if (sz < 0 && o.p && o.s === 'tube') o.p = o.p.map((v) => [v[0], v[1], -v[2]]);
      return o;
    }));
  });
};
/* n of a thing, as few parts each as will keep the whole under sixty: its biggest are kept */
const bulk = (q) => (q.d ? q.d[0] * q.d[1] * q.d[2] : q.s === 'cyl' || q.s === 'cone' ? (q.r ?? 0.05) ** 2 * (q.h ?? 0.1) * 3 : q.s === 'torus' ? (q.R ?? 0.05) * (q.r ?? 0.01) ** 2 * 20 : (() => { const e = extent([{ ...q, mirror: undefined }]); return e ? e.hi.map((v, i) => v - e.lo[i]).reduce((a, b) => a * b, 0.6) : 0; })());
const few = (parts, n) => { if (parts.length <= n) return parts; const keep = new Set([...parts].sort((a, b) => bulk(b) - bulk(a)).slice(0, n)); return parts.filter((q) => keep.has(q)); };
const copies = (spec, spots) => { const each = Math.max(1, Math.floor(58 / spots.length)), flat = few(move(spec.parts, 0, 0, 0), each); return spots.flatMap(([x, y, z, k = 1]) => move(flat, x, y, z, k)); };

function heapOf(how, spec) {
  const [L, H, W] = spec.size;
  if (how === 'pair' || how === 'couple') return up(copies(spec, [[0, 0, -W * 0.6], [L * 0.08, 0, W * 0.6]]));
  if (/^(row|line|set|collection|string)$/.test(how)) return up(copies(spec, [-1.5, -0.5, 0.5, 1.5].map((i) => [i * L * 1.12, 0, 0])));
  // (flat things go up in a stack, long ones lie in a bundle, the rest make a heap)
  if (L > 3 * Math.max(H, W) || W > 3 * Math.max(H, L)) { const w = Math.min(L, W) || 0.01, s = [[-1, 0], [0, 0], [1, 0], [-0.5, 1], [0.5, 1], [0, 2]], a = L >= W; return up(copies(spec, s.map(([i, j]) => [a ? 0.03 * L * j : i * w * 1.02, j * H * 0.9, a ? i * w * 1.02 : 0]))); }
  if (H < 0.6 * Math.max(L, W) || /stack|tower|column/.test(how)) return up(copies(spec, Array.from({ length: 6 }, (_, i) => [L * 0.03 * cos(i * 137), i * H, W * 0.03 * sin(i * 137)])));
  return up(copies(spec, [[-1, 0, -0.5], [0, 0, -0.5], [1, 0, -0.5], [-0.5, 0, 0.45], [0.5, 0, 0.45], [-0.5, 0.82, 0], [0.5, 0.82, 0], [0, 1.6, 0]].map(([x, y, z]) => [x * L * 0.96, y * H, z * W * 1.1]))); }

/* inside a round vessel: how high it is filled and how wide it is there */
const inside = (spec) => {
  const q = spec.parts.find((p) => p.s === 'lathe' || p.s === 'cyl'); if (!q) return null;
  const at = q.at || [0, 0, 0]; if (q.s === 'cyl') return { x: at[0], z: at[2], y: at[1] + q.h / 2, r: q.r * 0.9, top: at[1] + q.h / 2 };
  const top = Math.max(...q.p.map((p) => p[1])), y = top * 0.86; let r = 0;
  for (let i = 1; i < q.p.length; i++) { const [a, b] = [q.p[i - 1], q.p[i]]; if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) r = Math.max(r, a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1])); }
  return { x: at[0], z: at[2], y: at[1] + y, r: (r || spec.size[0] / 2) * 0.93, top: at[1] + top };
};
const seeThrough = (m) => m === 'glass' || m === 'bottle';

function filled(vessel, spec, what, find) {
  const I = inside(spec); if (!I) return null;
  const p = POURED[what] || POURED[one(what)], clear = seeThrough(spec.parts[0].m);
  if (p) {
    // (what it held before goes: a glass is drawn with water in it, a mug with coffee, a jar with jam)
    const keep = spec.parts.filter((q, i) => i === 0 || !(/^(water|jelly|food)$/.test(q.m) && /lathe|cyl/.test(q.s)));
    const q0 = spec.parts[0], y0 = q0.at?.[1] || 0;
    const body = clear && q0.s === 'lathe' ? lathe([[0, y0 + I.top * 0.05], ...q0.p.filter(([r, y]) => r > 0 && y > I.top * 0.05 && y < I.y - y0).slice(0, 1).map(([r]) => [r * 0.9, y0 + I.top * 0.05]), [I.r, I.y], [0, I.y]], p[0], p[1], { at: [I.x, 0, I.z] }) : cyl(I.r, I.top * 0.02, I.x, I.y, I.z, p[0], p[1]);
    return { ...spec, parts: [...few(keep, 59), body] };
  }
  const it = find(what) || find(one(what)); if (!it) return null;
  const k = Math.min(1, (I.r * 0.95) / Math.max(it.size[0], it.size[2])), flat = vessel === 'plate' || vessel === 'pan', y = (flat ? (spec.parts[0].at?.[1] || 0) + spec.size[1] * 0.5 : I.y - it.size[1] * k * 0.55);
  return up([...few(spec.parts, 26), ...few(copies(it, [[-0.45, 0, -0.35, k], [0.45, 0, -0.3, k], [0, 0, 0.42, k], [0.02, 0.45, 0, k]].map(([x, h, z, s]) => [I.x + x * I.r, y + h * it.size[1] * k, I.z + z * I.r, s])), 34)]);
}
/* a sack tied at the neck, with a patch in the colour of what is in it; a packet with its picture on; an open crate */
const tied = (p) => up([lathe([[0, 0], [0.15, 0], [0.19, 0.05], [0.2, 0.2], [0.16, 0.34], [0.06, 0.44], [0, 0.45]], 'cloth', '#c9b183'), lathe([[0.1, 0.38], [0.045, 0.45], [0.05, 0.47], [0.1, 0.54], [0.085, 0.54], [0.03, 0.47]], 'cloth', '#c9b183'), torus(0.047, 0.009, 0, 0.455, 0, 'rope', undefined, FLAT), ball(0.17, 0.15, 0.03, 0.02, 0.2, 0.19, p[0] === 'water' || p[0] === 'glass' ? 'white' : p[0], p[1])], { breaks: 'crack' });
const packet = (c) => up([box(0.09, 0.19, 0.06, 0, 0.095, 0, 'gloss', c, { b: 0.004 }), slab([[-0.045, 0.19], [0.045, 0.19], [0.012, 0.225], [-0.012, 0.225]], 0.058, 0, 0, 0, 'gloss', c), box(0.014, 0.02, 0.058, 0, 0.232, 0, 'gloss', c), ball(0.055, 0.055, 0.004, 0, 0.11, 0.03, 'white')]);
function crateOf(kind, spec) {
  const small = Math.max(...spec.size), [L, W] = small < 0.12 ? [0.34, 0.24] : [Math.max(0.5, small * 2.4), Math.max(0.36, small * 1.7)], H = kind === 'tray' ? 0.05 : Math.min(0.24, L * 0.42), m = /basket|hamper|punnet/.test(kind) ? ['rope', '#b98c4e'] : kind === 'box' || kind === 'case' ? ['card'] : ['wood'];
  const wall = m[0] === 'wood' ? all(3, (i) => [box(L, H * 0.26, 0.012, 0, H * (0.15 + i * 0.35), W / 2, m[0], m[1], { mirror: 'z' }), box(0.012, H * 0.26, W, L / 2, H * (0.15 + i * 0.35), 0, m[0], m[1], { mirror: 'x' })]) : [box(L, H, 0.012, 0, H / 2, W / 2, m[0], m[1], { mirror: 'z' }), box(0.012, H, W, L / 2, H / 2, 0, m[0], m[1], { mirror: 'x' })];
  const k = Math.min(1, (L * 0.34) / spec.size[0], (W * 0.46) / spec.size[2]), y = Math.max(0.012, H * 0.98 - spec.size[1] * k * 0.62), nx = 3, spots = all(nx, (i) => [[-1, 0], [1, 0]].map(([z]) => [(i - 1) * L * 0.31, y, z * W * 0.23, k]));
  return up([...wall, box(L, 0.012, W, 0, 0.006, 0, m[0], m[1]), box(L * 0.96, 0.01, W * 0.96, 0, Math.max(0.014, y * 0.9), 0, 'black', '#3a2c1e'), ...few(copies(spec, spots.map((s) => s)), 48)]);
}

/* the same thing in another material, or another colour: whatever most of it is made of is changed, its details kept */
function recoat(spec, m, c) {
  const sum = new Map(), key = (q) => `${q.m}|${q.c || ''}`;
  for (const q of spec.parts) if (!/^(light|screen)$/.test(q.m)) sum.set(key(q), (sum.get(key(q)) || 0) + bulk(q));
  const most = [...sum].sort((a, b) => b[1] - a[1])[0]?.[0]; if (!most) return spec;
  return { ...spec, breaks: m === 'glass' || m === 'china' || m === 'ice' ? 'shatter' : m ? undefined : spec.breaks, parts: spec.parts.map((q) => (key(q) === most ? { ...q, m: m || (q.m === 'wool' ? 'cloth' : q.m), c } : q)) };
}

/**
 * What a phrase is built of, or null when it is not one of these.
 * find: a noun → the library's spec, or nothing; whole: does the library know the phrase exactly as it is written
 */
export function decode(noun, find, whole = () => false) {
  const said = String(noun || '').toLowerCase().replace(/[’']s\b/g, '').replace(/[^a-z\- ]/g, ' ').replace(/\s+/g, ' ').trim(), full = one(said);
  if (!said || whole(said) || whole(full)) return null;
  const known = (w) => (whole(w) ? find(w) : find(one(w)) || find(w));
  const shape = (w, m) => (w === 'weight' && m === undefined ? null : FORM[w] ? FORM[w](m) : null);
  const of = /^(.+?) of (?:the |a |an |some )?(.+)$/.exec(said);
  if (of) {
    const left = of[1].split(' '), h = singular(left.at(-1)), what = of[2].split(' ').filter((w, i, a) => a.length === 1 || !IGNORE.test(w)).join(' '), stuff = STUFF[what] || STUFF[one(what)];
    const made = left.slice(0, -1).map((w) => STUFF[w]).find(Boolean), inner = (w) => decode(one(w), find, whole) || known(w) || (STUFF[w] ? LUMP(STUFF[w], 0.05) : null) || (FORM[one(w)] && SOLO[one(w)] ? FORM[one(w)](SOLO[one(w)]) : null);
    if (HEAP.test(h)) { if (POURED[what] || /^(clay|snow|earth|dirt|rubble|stone|rock|leaf|leave)s?$/.test(what)) { const p = POURED[what] || stuff || (/lea/.test(what) ? ['leaf', '#a8672a'] : ['clay', '#5e4630']); return up([lathe([[0, 0], [0.5, 0], [0.44, 0.03], [0.24, 0.2], [0.09, 0.33], [0, 0.36]], p[0], p[1]), ...lumps(p, 0.05, 6).map((q, i) => ({ ...q, at: [0.42 * cos(i * 67), 0.03 + (i % 3) * 0.025, 0.42 * sin(i * 67)] }))]); } const it = inner(what); if (it) return heapOf(h, it); return null; }
    if (SACK.test(h)) { const p = POURED[what] || POURED[one(what)] || STUFF[what]; if (p) return tied(p); const it = find(one(what)); return it ? tied([it.parts[0].m, it.parts[0].c]) : null; }
    if (PACK.test(h)) { const p = POURED[what] || STUFF[what], it = p ? null : find(one(what)); return packet(p?.[1] || it?.parts[0].c || '#d23c34'); }
    if (h === 'tin' || h === 'can' || h === 'pot' || h === 'tub') { if (POURED[what] && what !== 'paint' && what !== 'soup') { const t = find('tin'); return t && recoat(t, 'paper', POURED[what][1] || '#2f6fc4'); } return null; }
    if (CRATE.test(h)) { const it = inner(what); return it ? crateOf(h, it) : null; }
    if (VESSEL[h] && !(h === 'plate' && stuff)) { let v = find(VESSEL[h]); if (!v) return null; if (made) v = recoat(v, made[0], made[1]); return filled(VESSEL[h], v, what, find); }
    if (FORM[h] && stuff) return shape(h, stuff);
    if (/^(slice|piece|bit|half|quarter|scrap)$/.test(h)) return stuff ? (what === 'paper' || what === 'card' || what === 'cardboard' || what === 'cloth' || what === 'metal' ? SHEET(stuff, 0.21, 0.15, 0.002) : what === 'string' || what === 'rope' || what === 'wire' ? LENGTHWISE(stuff) : LUMP(stuff)) : null;
    return null;
  }
  const words = said.replace(/^(\w+)[- ]lined /, '$1 ').split(' '), head = singular(words.at(-1)), before = words.slice(0, -1).filter((w) => !IGNORE.test(w));
  if (!before.length) return SOLO[head] && !find(said) ? shape(head, SOLO[head]) : null;
  const two = before.slice(-2).join(' '), mat = STUFF[two] || before.map((w) => STUFF[w]).filter(Boolean).at(-1), hue = before.map((w) => COLOUR[w]).find(Boolean);
  if (!mat && !hue) return null;
  const rest = before.filter((w) => !STUFF[w] && !COLOUR[w]);
  if (!rest.length && FORM[head] && (mat || SOLO[head])) return shape(head, mat ? [mat[0], hue || mat[1]] : [SOLO[head][0] === 'glass' ? 'glass' : /wood|card|stone|concrete/.test(SOLO[head][0]) ? 'paint' : SOLO[head][0], hue]);
  const it = find([...rest, head].join(' ')); if (!it) return null;
  return recoat(it, mat?.[0], hue || mat?.[1]);
}
