// dev/studio2d.js — the studio beside a drawn scene (the scene in 2D, and the graphs), for scenes solved here
// with no reader call. /dev/studio2d.html?t=0.4&graphs=off&only=plane,cliff  (t: the fraction of the motion shown)

import { solve } from '../js/scene/ir.js';
import * as M from '../js/scene/motion.js';
import { createStudio } from '../js/render/studio.js';
import { defaultSet } from '../js/scene/set.js';

export const SCENES = {
  plane: [{ course: [{ piece: 'ground', is: 'runway' }], things: [{ id: 'plane', is: 'propeller plane', moves: { speed: 0 }, story: [{ do: 'take off', thrust: 3000 }] }], asks: [{ q: 'distance', thing: 'plane', at: 'lifts off' }] }, 'a propeller plane takes off from a runway'],
  cliff: [{ course: [{ piece: 'cliff', height: 40 }, { piece: 'water' }], things: [{ id: 'ball', is: 'football', start: { at: 'cliff.edge' }, launch: { speed: 15, angle: 30 } }], asks: [{ q: 'time', thing: 'ball' }] }, 'a football is kicked off a cliff into the sea'],
  car: [{ course: [{ piece: 'ground', is: 'road' }], things: [{ id: 'car', is: 'car', moves: { speed: 20 } }, { id: 'ball', is: 'ball', start: { in: 'car', spot: 'window' }, launch: { speed: 5, angle: 40 } }], asks: [{ q: 'time', thing: 'ball' }] }, 'a ball thrown out of the window of a moving car on a road'],
  wall: [{ course: [{ piece: 'ground', is: 'road' }, { piece: 'box', is: 'wall', length: 0.5, height: 2 }], things: [{ id: 'car', is: 'car', moves: { speed: 15 }, story: [{ do: 'hit', thing: 'wall', e: 0.2 }] }], asks: [{ q: 'speed', thing: 'car', at: 'collision' }] }, 'a car drives into a wall'],
  rocket: [{ course: [{ piece: 'ground' }], things: [{ id: 'r', is: 'rocket', mass: 1000, moves: { speed: 0, dir: 'up', thrust: 20000, until: 10 } }], asks: [{ q: 'max height', thing: 'r' }] }, 'a rocket'],
  hill: [{ course: [{ piece: 'ground' }, { piece: 'hill', height: 5 }], things: [{ id: 'cart', is: 'cart', moves: { speed: 9, until: 'stops' } }], asks: [{ q: 'max height', thing: 'cart' }] }, 'a cart rolls up a hill'],
  skier: [{ course: [{ piece: 'slope', angle: 25, height: 30 }, { piece: 'ramp', angle: 30, length: 4 }, { piece: 'ground' }], things: [{ id: 's', is: 'skier', start: { at: 'slope.top' } }], asks: [{ q: 'distance', thing: 's' }] }, 'a skier goes down a slope and off a ramp'],
  person: [{ course: [{ piece: 'cliff', height: 20, is: 'tower' }, { piece: 'ground' }], things: [{ id: 'p', is: 'man', start: { at: 'cliff.edge' }, launch: { speed: 4, angle: 0 } }], asks: [{ q: 'time', thing: 'p' }] }, 'a man jumps off a tower'],
  lorry: [{ course: [{ piece: 'ground', is: 'road' }], things: [{ id: 'l', is: 'lorry', moves: { speed: 25, accel: -3, until: 'stops' } }], asks: [{ q: 'distance', thing: 'l', at: 'stops' }] }, 'a lorry brakes on a motorway'],
};

const q = new URLSearchParams(location.search), frac = +(q.get('t') ?? 0.4), only = q.get('only')?.split(',');
document.documentElement.style.setProperty('--cols', q.get('cols') || 3);
for (const [k, [sc, words]] of Object.entries(SCENES)) {
  if (only && !only.includes(k)) continue;
  const wrap = document.createElement('div'); wrap.innerHTML = `<h2>${k}</h2>`;
  const res = solve(sc);
  if (!res.ok) { wrap.append(JSON.stringify(res.errors)); document.getElementById('grid').append(wrap); continue; }
  res.scene = { ...res.scene, set: defaultSet(sc, words) };
  const list = M.movers(res), main = list[0], m = M.motionOf(res, main.id);
  const others = list.slice(1).map((o) => M.motionOf(res, o.id)).filter(Boolean);
  const side = document.createElement('div'); side.className = 'dr-side'; side.dataset.two = 'on'; side.dataset.graphs = q.get('graphs') || 'off';
  wrap.append(side); document.getElementById('grid').append(wrap);
  const st = createStudio(side, m, { name: main.is, others, res });
  setTimeout(() => st.setTime(m.tMax * frac), 200);
}
