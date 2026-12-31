// The experiments' own scenes, by the engine's name for each (f.wonder).
import { nose } from './nose.js';
import { spin } from './spin.js';
import { egg } from './egg.js';
import { walk } from './walk.js';
import { pail } from './pail.js';
import { stack } from './stack.js';
import { slinky } from './slinky.js';
import { race } from './race.js';
import { snap } from './snap.js';
import { leak } from './leak.js';
import { roads } from './roads.js';
export const SCENES = { nose, spin, egg, walk, pail, stack, slinky, race, snap, leak, roads };
/** Where each is done (place.js); the rest are in the hall. */
export const PLACE = { walk: 'quay', slinky: 'quay', egg: 'farm', pail: 'farm', race: 'stores', snap: 'farm', leak: 'stores' };
/** The modelled things each asks for (assets/3d/wonders/props), fetched when it is first opened. */
export const PROPS = { walk: ['trolley', 'wheel', 'racer', 'racewheel', 'balloonpost'], pail: ['bucket', 'mast', 'swingarm'], egg: ['fork'], slinky: ['crane', 'catch', 'catcharm', 'finger'], stack: ['ball', 'board', 'pillar', 'sleeve', 'jaw', 'jawlet'], nose: ['board'], spin: ['board'], race: ['ramp', 'runout', 'gateposts', 'gatebar'], snap: ['crane'], leak: ['crane', 'catch', 'catcharm', 'finger'], roads: ['racer', 'racewheel'] };
/** The ones that still have somebody in them: only these fetch the person. */
export const PEOPLE = ['spin'];
