// The experiments' own scenes, by the engine's name for each (f.wonder).
import { nose } from './nose.js';
import { spin } from './spin.js';
import { rope } from './rope.js';
import { egg } from './egg.js';
import { walk } from './walk.js';
import { drum } from './drum.js';
import { pail } from './pail.js';
import { stack } from './stack.js';
export const SCENES = { nose, spin, rope, egg, walk, drum, pail, stack };
/** The modelled things each asks for (assets/3d/wonders/props), fetched when it is first opened. */
export const PROPS = { rope: ['piano', 'post', 'lever', 'lever_arm'], walk: ['trolley', 'wheel', 'bell'], drum: ['drum'], pail: ['bucket'], stack: ['ball'] };
