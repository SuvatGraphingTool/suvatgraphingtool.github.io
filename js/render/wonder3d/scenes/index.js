// The experiments' own scenes, by the engine's name for each (f.wonder).
import { nose } from './nose.js';
import { spin } from './spin.js';
import { rope } from './rope.js';
import { egg } from './egg.js';
import { walk } from './walk.js';
import { drum } from './drum.js';
import { pail } from './pail.js';
import { stack } from './stack.js';
import { slinky } from './slinky.js';
import { gyro } from './gyro.js';
import { flip } from './flip.js';
import { race } from './race.js';
import { block } from './block.js';
export const SCENES = { nose, spin, rope, egg, walk, drum, pail, stack, slinky, gyro, flip, race, block };
/** Where each is done (place.js); the rest are in the hall. */
export const PLACE = { walk: 'quay', slinky: 'quay', egg: 'farm', block: 'stores', rope: 'stores', drum: 'quay', pail: 'farm', flip: 'farm', race: 'stores' };
/** The modelled things each asks for (assets/3d/wonders/props), fetched when it is first opened. */
export const PROPS = { rope: ['piano', 'post', 'lever', 'lever_arm'], walk: ['trolley', 'wheel', 'bell'], drum: ['drum'], pail: ['bucket'], stack: ['ball', 'board'], nose: ['board'], spin: ['board'], gyro: ['bike', 'axle'], flip: ['racket'], race: ['ramp', 'runout'], block: ['airgun', 'billet', 'airtank', 'lever', 'lever_arm'] };
