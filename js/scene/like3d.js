// scene/like3d.js — a solved scene description (js/scene/ir.js), as the 3D stage plays it.
//
// The draw-anything plan (design/research/draw-anything-plan.md, phase 2). solve()
// has laid the course out at real sizes and run it on the step-by-step engine
// (js/scene/engine.js); this turns that into a `like` for the 3D stage
// (js/render/world3d.js, played by js/render/scene3d.js openScene):
//
//   movers   one per body. Where each is at any time is the engine's own
//            run.bodies[id].at(t), read as it is, across (z) as well (rule 4).
//            What each LOOKS like comes from its noun: a ball as itself
//            (js/render/recipe3d.js figureOf3), a car, a bus, a train, a plane,
//            a goat, a skier, a block, a pendulum's bob; a noun with no model
//            of its own is a parcel.
//   the place what the course is: its backdrop and hour, the land it makes (the
//            cliff, the mountainside), and the pieces stood on it (the ramp, the
//            bus, the well, the spring), at the sizes compile() laid them out.
//            The pieces are built by js/render/course3d.js from this plan.
//   framing  the camera's box from every path and every piece near them; the
//            moments the film slows for (a release, a landing, an impact, the
//            greatest compression), from the engine's events.
//
// Nothing here calculates the motion. What is chosen here is staging only: how a
// thing is turned (along its velocity in flight, along its string on a swing),
// how wide the bus is, where the crane's mast stands.

import { figureOf3 } from '../render/recipe3d.js';
import { buildCourse, creatureOf } from '../render/course3d.js';
import { T, num } from '../notation.js';
import { normaliseSet } from './set.js';
import { holdArrows } from '../render/util.js';
import { objectOf, phraseOf } from './objects.js';
import { heightOf, lengthOf, INDOORS, OUTDOORS, WHO } from './sizes.js';
import { isPerson, dressOf } from './people.js';
import { cleanSpec } from '../render/objects3d.js';
import { roomKind } from '../render/homes3d.js';
import { slopeOf } from './surface.js';
import { launcherOf } from './launcher.js';
import { besideOf } from './beside.js';
import { buildingOf } from '../render/buildings3d.js';
import { PLACE, placeOf } from '../render/places3d.js';
import { outside, vantageOf } from './vantage.js';
import { libraryStand } from './obstacle.js';
import { massGuessed, pulledIn, pullsOn } from './pulls.js';
import { AFTER, breaksOf, blowOf, crashOf } from './breaking.js';
import { panesOf } from './panes.js';

/** a speed to one place, or a snail's to two figures: never 0.0 for something that moves */
const slowly = (x) => (x > 1e-6 && x < 0.095 ? num(+x.toPrecision(2), 5, { trim: true }) : num(x, 1));

const fin = (x) => typeof x === 'number' && Number.isFinite(x);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const RAD = Math.PI / 180;
const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };

/* What the thing leaves is drawn as, by what it is called and how high it is. */
function standOf(is, h) {
  if (vantageOf(is)) return 'stand';   // (a thing with a model of its own to be thrown from: js/scene/vantage.js)
  if (/\b(cliff|crag|bluff|precipice|mountain|volcano|hill|ravine|gorge|canyon|quarry|waterfall|dune|mound|outcrop|headland)\b/.test(is)) return 'cliff';
  if (/\b(tree|branch|bough|treetop)\b/.test(is)) return 'stand';
  if (/\b(bridge|viaduct|footbridge|aqueduct|flyover)\b/.test(is)) return 'bridge';
  if (/\b(tower|steeple|spire|lighthouse|windmill|chimney|silo|castle|church|minaret|turret|mast|pylon|big ben|crane)\b/.test(is) && !/wall/.test(is)) return 'tower';
  if (/\b(building|house|flats?|block|skyscraper|office|school|hotel|hospital|roof|rooftop|balcony|fire escape|window|storey|story|floor|barn|garage|shed|bungalow|stadium|apartment)\b/.test(is) && !(h < 2.2)) return 'building';
  if (libraryStand(is)) return 'stand';   // (anything the library has can be stood on, at any height)
  if (h < 14 && (heightOf(is) !== undefined || INDOORS.test(is) || h < 3.5)) return 'stand';
  return h < 3.5 ? 'stand' : 'cliff';
}

/* ── what a noun is drawn as ─────────────────────────────────────────────────── */

const VEHICLE = {
  car: 'car', taxi: 'car', van: 'car', jeep: 'car', police: 'car', racingCar: 'car', 'racing car': 'car', dragster: 'car', 'formula one car': 'car', motorcar: 'car',
  bus: 'bus', coach: 'bus', minibus: 'bus',
  lorry: 'lorry', truck: 'lorry',
  train: 'train', tram: 'train', locomotive: 'train', wagon: 'train', carriage: 'train',
  plane: 'plane', aeroplane: 'plane', airplane: 'plane', aircraft: 'plane', jet: 'plane', glider: 'plane', helicopter: 'plane', bomber: 'plane',
};
const PEOPLE = /^(man|woman|boy|girl|person|child|student|runner|jumper|athlete|player|gymnast|diver|cyclist|astronaut|parachutist|skydiver|footballer|stuntman|stuntwoman|climber|thrower|skateboarder|snowboarder|skier)$/;
const BOB = /^(bob|pendulum|sphere|weight|mass|particle|ball|stone)$/;

/* things that are long: a board's or a pole's shape (m) — L long, W wide, T thick; round: a pole; point: nose along its path */
const BOARD = (L, W, T) => ({ L, W, T, round: false }), POLE = (L, d, point = false) => ({ L, W: d, T: d, round: true, point });
const LONG = {
  board: BOARD(1.2, 0.3, 0.025), plank: BOARD(3.9, 0.225, 0.063),   /* (a scaffold board, as one lies on a truck's bed) */ beam: BOARD(2.4, 0.15, 0.15), shelf: BOARD(0.9, 0.25, 0.022), door: BOARD(2, 0.8, 0.045),
  sheet: BOARD(1.2, 0.8, 0.012), panel: BOARD(1.2, 0.6, 0.02), tray: BOARD(0.5, 0.35, 0.02), skateboard: BOARD(0.8, 0.21, 0.03), surfboard: BOARD(2, 0.5, 0.07),
  sign: BOARD(0.8, 0.5, 0.02), ruler: BOARD(0.3, 0.03, 0.004), lath: BOARD(1.5, 0.05, 0.02), ladder: BOARD(3, 0.42, 0.06),
  rod: POLE(1, 0.025), pole: POLE(2.5, 0.05), stick: POLE(0.8, 0.03), pipe: POLE(1.5, 0.06), bar: POLE(1.2, 0.03), broom: POLE(1.4, 0.03), 'snooker cue': POLE(1.45, 0.022), 'pool cue': POLE(1.45, 0.022), log: POLE(1.6, 0.24), caber: POLE(5.6, 0.2),
  javelin: POLE(2.6, 0.03, true), arrow: POLE(0.75, 0.012, true), dart: POLE(0.15, 0.008, true), spear: POLE(2, 0.03, true), pencil: POLE(0.18, 0.008, true), pen: POLE(0.14, 0.01, true),
};
const STONE = /^(rock|pebble|boulder|cobble|cobblestone|rubble|gravel|flint|chunk of rock|lump of rock)$/;
/* a thing the question names without saying what it is like: drawn as a plain ball */
const PLAIN = /^(projectile|object|body|thing|item|particle|point mass|mass|missile|pellet|cannonball|cannon ball|shell|shot|sphere|bead|ball bearing|bearing)$/;

const STREAM = /\b(?:water|foam|oil|steam|hose|squirt|spray)[ -]?(?:jet|stream|spray|cannon)\b|\b(?:jet|stream|spray|squirt|spurt|fountain) of \w+|^(?:the )?(?:water|hose ?water|fountain|foam|fountain(?:[’']s)? (?:water|drops?|droplets?)|(?:water|fountain) (?:drops?|droplets?))$/;
/* (what a ball is made of does not make it a parcel: a lead shot, an iron ball) */
const MADE = /^(?:lead|iron|steel|metal|brass|heavy|small|smooth|solid|wooden|glass|copper|large|tiny|light)\s+/;
/** aircraft that are not aeroplanes, each with a model of its own (js/scene/objects-third.js) */
export const OTHER_CRAFT = /helicopter|chopper|biplane|triplane|spitfire|microlight|paraglider|hang[- ]?glider|concorde|airship|zeppelin|blimp/;
const OWN = /\b(apple|banana|egg|coconut|orange|lemon|coin|brick|hammer|barrel|tyre|bowling ball|rugby ball|melon|watermelon|pumpkin|balloon|rocket|rocket (?:sledge|sled|car)|jet car|missile|firework|bucket|ladder|ice cream van|ice-cream van|(?:delivery |transit |post |white |removal )?van|jet[- ]?ski|cable[- ]car|ambulance|(?<!toy )tractor|fire (?:engine|truck)|roller[- ]?coaster(?: car| carriage)?|coaster car|jelly bab(?:y|ie)|van de graaff(?: generator)?|(?:plane|concave|convex) mirror|(?:electric|ceiling|desk) fan|record player|roast(?:ed)? chicken|gravy boat|bus stop|aircraft carrier|(?:cruise|container|battle|war|pirate|viking|sailing|cargo) ?ship|galleon|ghost train|train set|monster truck|formula (?:one|1) car|f1 car|racing car|limousine|limo|hearse|camper ?van|disco ball|steel ball[- ]bearing|ball[- ]bearing|milk float|vacuum cleaner|garden gnome|trainer|(?:bar of )?soap|chocolate bar|gold bar|bar of chocolate|bar of gold|pencil|branch|twig|roof tile|chess piece|hovercraft|air ?ship|zeppelin|space ?ship|unicorn|gorilla|bat|walking stick|skateboard)s?$/;
/** What a body is drawn as: { family, sprite } (sprite: the 3D stage's own mover, or 'none' when the course builds it). */
export function familyOf(noun, { swings = false, look = null } = {}) {
  const n = String(noun || '').trim(), lo = n.toLowerCase();
  if (swings && BOB.test(lo)) return { family: 'bob', sprite: 'none' };
  // (a jet of water is water, not an aeroplane; a glider on an air track is a block)
  // (one drop of it is a drop, not a jet of it; a horse with its cart is the two of them)
  if (/^(?:(?:small|tiny|single|large) )?(?:water|rain|oil|ink) ?(?:drop|droplet)$|^(?:rain)?drop(?:let)?$/.test(lo) && objectOf('raindrop')) return { family: 'object', sprite: 'none', obj: objectOf('raindrop') };
  if (/\bair[- ]?track\b/i.test(String(noun))) return { family: 'block', sprite: 'none' };
  if (STREAM.test(lo)) return { family: 'stream', sprite: 'none' };
  // (a toy or a model of a vehicle is a small thing, not the vehicle; an apple, a banana, an egg… has a truer shape here than a painted ball)
  if (/\b(?:hot[- ]air|weather) balloon$/.test(lo)) { const o = cleanSpec(objectOf(lo, look)); if (o) return { family: 'object', sprite: 'none', obj: o }; }
  { const own = OWN.test(lo) || /\b(toy|model|paper|remote[- ]control\w*|rc)\b/.test(lo) ? cleanSpec(objectOf(lo, look) || objectOf(lo.replace(/\b(toy|model)\b/g, '').trim(), look)) : null; if (own) return { family: 'object', sprite: 'none', obj: own }; }
  // (before the cars: a police motorcycle is a motorcycle; whoever rides one is on it)
  if (/\b(motorbike|motorcycle|motor bike|scooter|moped|dirt bike|stunt bike|quad bike)s?$/.test(lo) || /^(?:\w+ )?(?:motor-?cyclist|motorbiker|(?<!mountain |trail |bmx )biker|stunt rider|motorcycle (?:rider|racer))s?$/.test(lo)) return { family: 'motorbike', sprite: 'none' };
  if (/\b(?:police|traffic|security|prison) (?:officer|constable|guard|warden)s?$|\b(?:bus|lorry|taxi|train|van|racing|car) driver$|\bjack (?:and|&) jill$/.test(lo)) return { family: 'person', sprite: 'jumper' };
  // (a wagon a shunting question has: on rails, no engine; a bumper car has no windows; a pellet of paper is a ball of it)
  if (/^(?:\w+ )?(?:(?:ski|chair) ?lift|(?:railway|goods|freight|coal|mine) (?:truck|wagon)|(?:bumper|dodgem) ?cars?|dodgem|paper pellet|ball of paper|clay (?:pigeon|disc|target))$/.test(lo)) { const o = cleanSpec(objectOf(lo.replace(/^bumper ?cars?$|^dodgem ?cars?$/, 'dodgem').replace(/^(?:ski|chair) ?lift$/, 'cable car'), look)); if (o) return { family: 'object', sprite: 'none', obj: o }; }
  if (/\bshot ?putt?$|^shot$/.test(lo)) return { family: 'ball', sprite: 'shot' };
  if (VEHICLE[n] || VEHICLE[lo]) return { family: VEHICLE[n] || VEHICLE[lo], sprite: 'none' };
  // (a vehicle named in more words — a propeller plane, a light aircraft, a red sports car, a fire engine: by its last
  // word, then by any word in it, the longest name first, as js/scene/set.js massOf reads it)
  { const words = lo.replace(/[^a-z ]/g, ' ').split(/\s+/).filter(Boolean);
    if (words.length > 1) {
      const last = words[words.length - 1].replace(/s$/, '');
      if (VEHICLE[last] || VEHICLE[words[words.length - 1]]) return { family: VEHICLE[last] || VEHICLE[words[words.length - 1]], sprite: 'none' };
      if (/\b(fire engine|ambulance|tractor)\b/.test(lo)) return { family: /tractor/.test(lo) ? 'car' : 'lorry', sprite: 'none' };
      const key = Object.keys(VEHICLE).filter((k) => !/[A-Z]/.test(k)).sort((a, b) => b.length - a.length).find((k) => new RegExp(`\\b${k}s?\\b`).test(lo));
      if (key) return { family: VEHICLE[key], sprite: 'none' };
    } }
  if (/^(lift|elevator|lift cage|cage|hoist|lift car)s?$/.test(lo)) return { family: 'lift', sprite: 'none' };
  if (/\b(?:sail(?:ing)? ?(?:boat|dinghy)|yacht|sloop|catamaran)s?$/.test(lo)) return { family: 'object', sprite: 'none', obj: cleanSpec(objectOf('sailing boat')) };
  if (/\b(boat|launch|ferry|yacht|barge|narrowboat|motorboat|speedboat|riverboat|steamer|tug|lifeboat|dinghy)s?$/.test(lo)) return { family: 'boat', sprite: 'none' };
  if (isPerson(lo) && !/^(skier|ski[ -]?jumper|snowboarder)$/.test(lo) && !/\b(skier|ski[ -]?jumper)$/.test(lo.replace(/water-? ?skier/, ''))) return { family: 'person', sprite: 'jumper' };
  if (creatureOf(lo)) return { family: 'creature', sprite: 'none' };
  if (/^(skier|snowboarder|ski[ -]?jumper|downhill skier|slalom skier)s?$/.test(lo)) return { family: 'skier', sprite: 'none' };
  if (PEOPLE.test(lo) || new RegExp(`${WHO.source.slice(0, -2)}$`, 'i').test(lo)) return { family: 'person', sprite: 'jumper' };
  if (/^(block|crate|box|brick|trolley|load|package)$/.test(lo)) return { family: 'block', sprite: 'none' };
  if (lo === 'parcel' || lo === 'package' || lo === 'supplies' || lo === 'aid') return { family: 'parcel', sprite: 'none' };
  // what has a shape of its own but no model: a board or a plank is a thin board, a rod or a javelin a pole, a rock a stone,
  // any ball a ball (a cricket ball as one), and a thing the question does not describe ('a projectile') a ball
  const one = lo.replace(/^(a|an|the)\s+/, '').replace(/\s+of\s+\w+$/, '');
  if (MADE.test(one) && (PLAIN.test(one.replace(MADE, '')) || /^balls?$/.test(one.replace(MADE, '')))) return { family: 'ball', sprite: 'shot' };
  // (a phrase: a shape in a material, a vessel with something in it, a heap of things — but a ball, whatever its colour, is a ball)
  if (/\s/.test(lo) && (/ of /.test(lo) || !/\b(balls?|spheres?|beads?|marbles?)$/.test(lo))) { const q = cleanSpec(phraseOf(lo)); if (q) return { family: 'object', sprite: 'none', obj: q }; }
  { const long = LONG[one] || (/^\S+ \S+$/.test(one) && !objectOf(n, look) ? LONG[one.split(' ')[1]] : null); if (long) return { family: 'plank', sprite: 'none', long }; }   // (a wooden door, a long board)
  if (STONE.test(one)) return { family: 'ball', sprite: 'stone' };
  const camel = one.replace(/\s+(\w)/g, (_, c) => c.toUpperCase());
  const s0 = figureOf3(camel);
  if (s0 !== 'parcel' && camel !== n) return familyOf(camel, { swings, look });
  if (figureOf3(n) === 'parcel' && (/ball$/.test(one) || PLAIN.test(one))) return { family: 'ball', sprite: /^(golf)/.test(one) ? 'golfBall' : /^(tennis|squash)/.test(one) ? 'tennisBall' : /^(cricket|base|hockey|rounders)/.test(one) ? 'cricketBall' : /^(basket|net)/.test(one) ? 'basketball' : PLAIN.test(one) || /^(?:wrecking|demolition|iron|steel|lead|metal|cannon)/.test(one) ? 'shot' : 'football' };
  const s = figureOf3(n);
  if (s === 'parcel') {
    // an ordinary thing: built from its parts (js/scene/objects.js), or as the reader described it
    const obj = cleanSpec(objectOf(n, look) || phraseOf(n));
    return obj ? { family: 'object', sprite: 'none', obj } : { family: 'parcel', sprite: 'none' };   // (a noun with no model and no description: a parcel of its own size)
  }
  if (s === 'car' || s === 'truck') return { family: s === 'car' ? 'car' : 'lorry', sprite: 'none' };
  if (s === 'jumper') return { family: 'person', sprite: 'jumper' };
  return { family: 'ball', sprite: s };
}

/* What the question's own words make of a noun that could be several things: a trolley in a supermarket is a wire basket on
   wheels and one in a laboratory a wooden deck, a car on a roller coaster has no engine, a cyclist has a bicycle. */
const WHICH = [
  [/^(?:crossbow )?bolt$/, /crossbow/, 'arrow'],
  [/^(knight|jockey|cowboy|cowgirl|rider|horse ?rider|horsem[ae]n|horsewom[ae]n|highwaym[ae]n|cavalry\w*|polo player|showjumper)s?$/, /\bhorse(?:back|s)?\b|\bpon(?:y|ies)\b|gallop|joust|canter/, 'horse'],
  [/^(genie|aladdin|jasmine|djinn|magician|wizard|prince|princess|person|man|woman|boy|girl)$/, /\b(magic|flying) carpet\b/, 'genie on a carpet'],
  [/^(witch|wizard|warlock|sorcerer|sorceress|magician)$/, /broom/, 'witch'],
  [/^cart$/, /\b(?:horses?|pony|ponies|donkey|ox|oxen|mule|farm\w*|hay|market|village|cobble[sd]?)\b/, 'cart'],
  [/^(trolley|cart)$/, /shop|supermarket|grocer|car ?park|aisle|checkout|push(?:es|ed|ing)? (?:a|the|his|her) (?:loaded |full |heavy )?(?:trolley|cart)\b(?![^]*\b(?:runway|laboratory|track|collid|plunger))/, 'shopping trolley'], [/^(trolley|cart)$/, /./, 'dynamics trolley'],
  [/^(car|cart|carriage|train|truck|roller ?coaster)$/, /roller ?coaster|big dipper|theme park|fairground/, 'roller coaster car'],
];
const RIDES = { cyclist: 'bicycle', 'bike rider': 'bicycle', skateboarder: 'skateboard' };
const ridden = (said) => { const n = said.toLowerCase(), k = Object.keys(RIDES).find((q) => new RegExp(`\\b${q}\\b`).test(n)); return k ? RIDES[k] : null; };
const nounIn = (noun, words) => { const n = String(noun || '').toLowerCase().replace(/^(a|an|the)\s+/, '').trim(); return WHICH.find(([a, b]) => a.test(n) && b.test(words))?.[2] || noun; };

/* How big each is, for the camera and whoever labels it: where its middle is above its point, how far it reaches, how tall. */
function sizeFor(family, o) {
  switch (family) {
    // (a vehicle's arrows ride just over its roof, never across its bodywork; its name over them)
    case 'car': return { lift: 1.85, r: 2.3, top: 2.1 };
    case 'bus': return { lift: 3.45, r: 6, top: 3.7 };
    case 'lorry': return { lift: 3.85, r: 5, top: 4.1 };
    case 'train': return { lift: 4.2, r: 7, top: 4.5, dx: 7 };   // (on the locomotive, clear of whoever rides the wagon)
    case 'plane': return { lift: 2, r: 9.5, top: 4.6 };
    case 'stream': return { lift: 0, r: 0.2, top: 0.25 };
    case 'creature': { const C = creatureOf(o.noun) || creatureOf('goat'); return { lift: C.H * 0.75, r: C.long / 2, top: C.top }; }
    case 'skier': return { lift: 0.9, r: 1, top: 1.75 };
    case 'lift': return { lift: 2.75, r: 1.6, top: 2.9 };   // (a lift car 2.4 m tall: js/render/course3d.js liftMover)
    case 'motorbike': return { lift: 1.75, r: 1.3, top: 1.8 };
    case 'boat': return { lift: 2.4, r: 4.2, top: 2.6 };   // (a river launch, 8 m: js/render/models3d/roadsters.js riverBoat)
    case 'block': return { lift: o.s / 2, r: o.s * 0.8, top: o.s * 1.15 };
    case 'parcel': return { lift: o.s * 0.36, r: o.s * 0.8, top: o.s * 0.85 };
    case 'object': { const [L, H, W] = o.obj.size; return { lift: H / 2, r: Math.max(L, H, W) * 0.6, top: H * 1.1 }; }
    case 'plank': { const q = o.long; return { lift: q.T / 2, r: q.L / 2, top: Math.max(q.T, q.W) * 1.5 }; }
    case 'bob': return { lift: 0, r: o.r * 1.6, top: o.r * 1.2 };
    default: return null;
  }
}

// a vehicle's nose, from its middle, and the height of its body and of its roof there (js/render/course3d.js models)
const NOSE = { car: { dx: 2.25, lift: 0.75, top: 1.5 }, bus: { dx: 6.05, lift: 1.5, top: 3.15 }, lorry: { dx: 5.05, lift: 1.6, top: 3.6 }, train: { dx: 10.6, lift: 1.8, top: 3.3 } };   // (train: the bonnet's top at its nose)

/** A block's side, from its mass (wood, drawn a little larger than life so that it reads across the scene). */
const blockSide = (m) => clamp(0.16 * Math.cbrt(fin(m) ? m : 2) * 1.6, 0.2, 0.7);

/* ── the place ───────────────────────────────────────────────────────────────── */

const SHORT = 25;   // a slope or hill shorter than this (m) is a made thing standing on the ground (an incline, a board), not a hillside
/* balls' own radii (m) */
const REAL = { football: 0.11, tennisBall: 0.034, cricketBall: 0.036, golfBall: 0.021, basketball: 0.12, shot: 0.06, stone: 0.05, apple: 0.04, snowball: 0.05 };

/**
 * The land the course makes, as a line along the motion (x → y), run across (z) as far as the eye goes.
 * The things stood on it (a ramp, a short incline, a bus, a spring, a well) are left out of it: the land runs on
 * under them at the level they stand on. Its first stretch is left out too when the stage stands it up itself
 * (a cliff, a tower, a building, a table at the start: js/render/world3d.js has them).
 */
function landOf(shapes, { fromFoot = null } = {}) {
  const pts = [];
  const push = (x, y) => { const q = pts[pts.length - 1]; if (q && Math.abs(q[0] - x) < 1e-9 && Math.abs(q[1] - y) < 1e-9) return; pts.push([x, y]); };
  let kicker = null;   // the level a ramp stands on, when the land after it falls away from the ramp's lip
  for (const s of shapes) {
    const after = kicker; kicker = null;
    if (after != null && (s.piece === 'slope' || s.piece === 'hill' || s.piece === 'drop' || s.piece === 'cliff') && (s.to || s.foot)[1] < s.from[1] - 1e-6 && Math.hypot((s.to || s.foot)[0] - s.from[0], (s.to || s.foot)[1] - s.from[1]) >= SHORT && s.from[1] > after + 1e-6) {
      // a kicker on the brow of a hill: the land goes on at the level it stands on to where the hillside meets that
      // level, not up to its lip (nothing of the course is under there that anything touches: the lip is in the air)
      const e = s.to || s.foot, u = (s.from[1] - after) / (s.from[1] - e[1]);
      if (u < 1) { push(s.from[0] + (e[0] - s.from[0]) * u, after); push(...e); continue; }
    }
    if (s.piece === 'ground' || s.piece === 'water') { push(...s.from); push(...s.to); }
    else if (s.piece === 'cliff') { push(...s.from); push(...s.edge); push(...s.foot); }
    else if (s.piece === 'drop') { push(...s.edge); push(...s.foot); }
    else if (s.piece === 'ramp' || ((s.piece === 'slope' || s.piece === 'hill') && Math.hypot(s.to[0] - s.from[0], s.to[1] - s.from[1]) < SHORT)) {
      // (the land stops a hair inside its high end, so its step is hidden in it)
      const base = Math.min(s.from[1], s.to[1]), hiEnd = s.to[1] > s.from[1] ? s.to[0] - 0.03 : s.to[0]; push(s.from[0] + (s.to[1] < s.from[1] ? 0.03 : 0), base); push(hiEnd, base);
      if (s.to[1] > s.from[1]) kicker = base;
    } else if (s.piece === 'slope' || s.piece === 'hill') { push(...s.from); push(...s.to); }
    else if (s.piece === 'box') { push(s.from[0], s.from[1]); push(s.from[0] + s.length, s.from[1]); }
    else if (s.piece === 'well') { push(s.from[0], s.from[1]); push(s.from[0] + s.width, s.from[1]); }
    else if (s.piece === 'gap') { push(...s.from); push(s.from[0], s.from[1] - s.depth); push(s.from[0] + s.length, s.from[1] - s.depth); push(s.from[0] + s.length, s.from[1]); }
    else if (s.piece === 'spring') { push(s.from[0], s.from[1]); push(s.from[0] + 3, s.from[1]); }
  }
  // a step where one piece ends and the next begins at another level (a ramp's lip above the land it stands on)
  const out = [];
  for (const p of pts) { const q = out[out.length - 1]; if (q && p[0] < q[0] - 1e-9) continue; out.push(p); }
  let land = out;
  if (fromFoot != null) land = out.filter((p) => p[0] >= fromFoot - 1e-9 && !(Math.abs(p[0] - fromFoot) < 1e-9 && p[1] > 1e-9));
  return land;
}

/** The height of the land under x (the highest where it steps). */
function heightAt(land, x) {
  if (!land.length) return 0;
  if (x <= land[0][0]) return land[0][1];
  for (let i = 0; i < land.length - 1; i++) {
    const [x0, y0] = land[i], [x1, y1] = land[i + 1];
    if (x >= x0 && x <= x1) return x1 - x0 < 1e-9 ? Math.max(y0, y1) : y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return land[land.length - 1][1];
}

/* ── how each is turned: along its velocity in flight, along its string on a swing, along the surface it slides on ── */

/** For a body: face(t) → { dir: ±1 (which way along x it faces), rz (radians, nose up as it faces) }. Staging only. */
function facer(segs, family) {
  const steer = family !== 'ball' && family !== 'bob';
  const k = family === 'creature' ? 0.75 : family === 'skier' ? 0.5 : family === 'plane' ? 0 : 0.6;
  /** the facing in segment s at time t, given how it faced as s began */
  const inSeg = (s, m, t) => {
    const q = s.at(clamp(t, s.t0, fin(s.t1) ? s.t1 : Math.max(t, s.t0)));
    if (s.kind === 'swing') { const P = s.pivot, ux = P[0] - q.p[0], uy = P[1] - q.p[1]; return { dir: 1, rz: Math.atan2(-ux, uy), hung: true }; }   // hung: its top towards the pivot
    if (s.kind === 'slide' && s.d) return { dir: Math.abs(s.d[0]) > 1e-6 ? Math.sign(s.d[0]) : m.dir, rz: Math.atan2(s.d[1], Math.abs(s.d[0])) };
    if (s.kind === 'drive') { const v = q.v; return { dir: Math.abs(v[0]) > 0.05 ? Math.sign(v[0]) : m.dir, rz: /^(?:object|parcel)$/.test(family) && Math.abs(v[0]) > 0.2 * Math.hypot(v[0], v[1]) && Math.hypot(v[0], v[1]) > 1e-6 ? Math.atan2(v[1], Math.abs(v[0])) : /^(?:object|parcel)$/.test(family) && !(Math.hypot(v[0], v[1]) > 1e-6) ? m.rz : 0 }; }   // (drawn up a slope, or held on one: lying along it)
    if (s.kind === 'fly' && steer) {
      // (let go at rest, it keeps the way it hung; launched, its nose follows its path, a little)
      const v0 = s.at(s.t0).v, dir = Math.abs(v0[0]) > 0.05 ? Math.sign(v0[0]) : m.dir;
      if (Math.hypot(v0[0], v0[1]) < 0.5 || Math.abs(v0[0]) < 0.3) return { dir, rz: m.rz };
      return { dir, rz: clamp(m.rz + (Math.atan2(q.v[1], Math.abs(q.v[0])) - Math.atan2(v0[1], Math.abs(v0[0]))) * k, -1.1, 1.1) };
    }
    if (s.kind === 'fly' || s.kind === 'spring') { const v0 = s.at(s.t0).v; return { dir: Math.abs(v0[0]) > 0.05 ? Math.sign(v0[0]) : m.dir, rz: m.rz }; }
    return m;
  };
  const marks = [];   // how it faces as each segment begins: as the last one ended
  let m = { dir: 1, rz: 0 };
  for (const s of segs) {
    if (s.kind === 'fly' || s.kind === 'drive' || s.kind === 'slide') {
      // a launch from rest on the ground faces the way it goes; a vehicle sits level
      const v0 = s.at(s.t0).v;
      if (s.kind === 'slide' && s.d) m = { dir: Math.abs(s.d[0]) > 1e-6 ? Math.sign(s.d[0]) : m.dir, rz: Math.atan2(s.d[1], Math.abs(s.d[0])) };
      else if (Math.abs(v0[0]) > 0.05) m = { ...m, dir: Math.sign(v0[0]) };
    }
    marks.push(m);
    if (fin(s.t1)) m = inSeg(s, m, s.t1);
  }
  return (t) => {
    let i = segs.findIndex((s) => t <= s.t1 + 1e-9);
    if (i < 0) i = segs.length - 1;
    return segs[i] ? inSeg(segs[i], marks[i], t) : { dir: 1, rz: 0 };
  };
}

/* ── the like ────────────────────────────────────────────────────────────────── */

const MOMENT_KINDS = new Set(['released', 'lands', 'collides', 'compressed', 'slack', 'height']);

/**
 * The 3D stage's like for a solved scene description.
 * @param result  solve(scene) from js/scene/ir.js, ok
 * @param opts    { title }
 * @returns a like (js/render/world3d.js) or null where there is nothing to draw
 */
export function sceneLike(result, { title = '' } = {}) {
  if (!result?.ok || !result.run?.ok || !result.compiled) return null;
  const { run, compiled } = result, W = compiled.world, S = result.scene || {}, shapes = compiled.shapes || [];
  const things = Object.fromEntries((S.things || []).map((t) => [t.id, t]));
  const ids = Object.keys(run.bodies);
  if (!ids.length) return null;
  const g = run.g || W.g || 9.8;
  // (a splash heard: the film runs on until it is, as the question gives it — the sound's own rise up the well)
  const heardAt = (S.given || []).map((q) => q.heard).find(fin);
  // (everything in it goes on for ever, a run to a hole 12 m off: the film is as long as the answers need)
  const need = Math.max(0, ...(result.answers || []).map((q) => (q?.ok && fin(q.t) ? q.t : 0)));
  let tMax = Math.max(run.end > 1e-6 ? run.end : need > 0.05 ? need : 2, fin(heardAt) && heardAt > run.end ? heardAt : 0);

  // the one the question is about first: the camera goes with it, and the ending is its
  const asked = (S.asks || []).map((a) => a.thing).find((id) => run.bodies[id]);
  const carriers = new Set(Object.values(W.bodies).flatMap((b) => (b.steps || []).filter((s) => s.kind === 'ride').map((s) => s.on)));
  const subject = asked || ids.find((id) => !carriers.has(id)) || ids[0];
  const order = [subject, ...ids.filter((id) => id !== subject)];

  // ── the movers
  const bodies = order.map((id, i) => {
    const B = W.bodies[id] || {}, T = things[id] || {}, segs = run.bodies[id].segs, at = run.bodies[id].at;
    const told = String(B.is || T.is || id), said = /^(?:a |the )?(person|man|woman|boy|girl|child|student|rider)$/i.test(told) ? ridden(id) ? id : ids.length === 1 && ridden(title) ? Object.keys(RIDES).find((k) => new RegExp(`\\b${k}\\b`, 'i').test(title)) || told : told : told, noun = nounIn(said.replace(/\s+(?:sitting |standing |riding )?on (?:a|an|his|her|its|their) .*$/i, ''), `${title} ${said}`.toLowerCase());
    // (whoever rides a bicycle or a board: the thing they ride, and them on it — js/render/course3d.js)
    const rides = ridden(said) || /\bon (?:a|an|his|her|its|their) (skateboard|scooter|bicycle|bike|unicycle|tricycle|tray|sledge|toboggan|sled|carpet|rug|wardrobe)\b/i.exec(noun === 'genie on a carpet' ? '' : ids.length < 3 && new RegExp(`\\b${noun} on (?:a|an|his|her|its) \\w+`, 'i').exec(title)?.[0] || said)?.[1]?.toLowerCase() || null;
    const swings = segs.some((s) => s.kind === 'swing'); let b = null;   // (b.aside: how far to one side of the engine's point it is drawn — see `side by side` below)
    const fam = rides && !swings && ridden(said) ? { family: 'object', sprite: 'none', obj: cleanSpec(objectOf(rides)) } : familyOf(noun, { swings, look: T.look });
    // (a helicopter, a biplane, a hang glider on its own is its own model: only what carries something, or flies along well up, is seen from the air)
    const up0 = at(segs[0]?.t0 ?? 0)?.p, up1 = at(segs.at(-1)?.t1 ?? 0)?.p, cruises = up0 && up1 && up0[1] > 15 && up1[1] > 15 && Math.abs(up1[0] - up0[0]) > Math.abs(up1[1] - up0[1]);
    if (cruises && OTHER_CRAFT.test(noun)) Object.assign(fam, { family: 'plane', sprite: 'none' });
    else if (fam.family === 'plane' && !carriers.has(id) && OTHER_CRAFT.test(noun)) { const o = cleanSpec(objectOf(OTHER_CRAFT.exec(noun)[0].replace(/^hang.?glider$/, 'hang glider'))); if (o) Object.assign(fam, { family: 'object', sprite: 'none', obj: o }); }
    if (/broom/i.test(title) && /^(?:witch|wizard|warlock|sorcerer|sorceress)$/i.test(String(noun)) && objectOf('witch')) Object.assign(fam, { family: 'object', sprite: 'none', obj: cleanSpec(objectOf('witch')) });
    // (a bird up in the air has its wings out; a witch up there is on her broom)
    if (up0 && (up0[1] > 2.5 || up1?.[1] > 2.5) && segs[0]?.kind !== 'swing') {
      const w = String(noun).toLowerCase(), kind = /^diving /.test(w) ? null : /\b(?:eagle|hawk|falcon|buzzard|vulture|kestrel|osprey|condor|kite bird|owl|pterodactyl|pterosaur|griffin)$/.test(w) ? 'flying eagle' : /\b(?:sea ?gull|gull|gannet|tern|albatross|goose|swan|stork|heron|pelican|dove)$/.test(w) ? 'flying gull' : /\b(?:crow|raven|magpie|rook|blackbird|jackdaw)$/.test(w) ? 'flying crow' : /\b(?:bird|pigeon|robin|sparrow|swallow|swift|kingfisher|puffin|parrot|starling)$/.test(w) && !/clay/.test(w) ? 'flying bird' : /\bwitch$/.test(w) ? 'witch' : carriers.has(id) && /^(?:super\w+)$/.test(w) ? 'flying hero' : carriers.has(id) && /^(?:santa|father christmas|santa claus)$/.test(w) ? 'sleigh' : null;
      const o = kind && (carriers.has(id) || segs.some((q) => q.kind === 'drive') || kind !== 'witch') && cleanSpec(objectOf(kind)); if (o) Object.assign(fam, { family: 'object', sprite: 'none', obj: o, bird: kind });
    }
    const read = (t) => at(clamp(t, 0, run.end > 1e-6 ? run.end : tMax)) || at(segs[0]?.t0 ?? 0);
    const pos = (t) => { const s = read(t); return { x: s.p[0] + (b?.aside || 0), y: s.p[1], z: s.p[2] }; };
    const vel = (t) => { if (t < 0 || t > tMax + 1e-9) return { x: 0, y: 0, z: 0 }; const s = read(t); return { x: s.v[0], y: s.v[1], z: s.v[2] }; };
    const rel = run.events.find((e) => e.body === id && e.kind === 'released');
    const ends = run.events.filter((e) => e.body === id && fin(e.t)).map((e) => e.t);
    const fly = segs.find((s) => s.kind === 'fly');
    const o = { long: fam.long, obj: fam.obj, noun: String(noun).toLowerCase(), s: fam.family === 'block' ? blockSide(T.mass ?? B.m) : fam.family === 'parcel' ? 0.5 : 0, r: fin(T.radius) ? T.radius : 0.03 };
    const name = String(T.name || (id.length <= 2 ? id : id[0].toUpperCase() + id.slice(1).replace(/([a-z])([A-Z0-9])/g, '$1 $2').replace(/_/g, ' '))).replace(/^(?:ufo|suv|atv|rc)\b/i, (m) => m.toUpperCase());
    b = {
      key: id, name, noun, family: fam.family, sprite: fam.sprite, second: i > 0, carrier: carriers.has(id),   // (a vehicle that carries the subject: its path in the second colour, its name in ink — js/render/lab.js)
      t0: rel ? rel.t : 0, tEnd: ends.length ? Math.min(tMax, Math.max(...ends)) : tMax,
      pos, vel, zAt: (t) => pos(t).z, speed(t) { const v = vel(t); return Math.hypot(v.x, v.y, v.z); },
      face: facer(segs, fam.family),
      flight: fly ? [fly.t0, Math.min(fly.t1, tMax)] : null,
      drives: (segs[0]?.kind === 'drive' || segs[0]?.kind === 'wait' && !T.start?.in && !T.start?.hangs && !fin(T.start?.air) && segs.some((s) => s.kind === 'drive')) && segs.every((s) => s.kind === 'drive' || s.kind === 'wait'),   // (one that waits, then sets off, drives too)
      segs,
    };
    const sz = sizeFor(fam.family, o); if (sz) b.size = sz;
    { let pk = 0; for (let j = 0; j <= 120; j++) pk = Math.max(pk, b.speed(b.t0 + ((b.tEnd - b.t0) * j) / 120)); b.vPeak = pk; }   // (for the arrows' scale)
    if (fam.family === 'block' || fam.family === 'parcel') b.side = o.s;
    // (in the water, not on it: a swimmer, a fish, a shark, a duck)
    if (shapes.some((s) => s.piece === 'water') && !fly && /\b(swimmer|shark|fish|dolphin|whale|turtle|seal|otter|duck|swan|penguin|crocodile|salmon|trout|piranha|diver)\b/i.test(said) || /\b(swims?|swimming)\b/i.test(title) && !fly && /person|man|woman|boy|girl|swimmer|student/i.test(said)) { b.swims = true; if (fam.family === 'person') { b.family = 'swimmer'; b.sprite = 'none'; b.size = { lift: 0.35, r: 0.95, top: 0.6 }; } }
    // (on horseback: the horse, and whoever rides it)
    if (fam.family === 'creature' && /\b(?:and|with|pulling|drawing|towing) (?:a |an |its |the )?(?:\w+ )?(?:cart|carriage|wagon|trap|plough|sleigh)\b/i.test(`${told} ${noun}`)) b.cart = true;
    if (fam.family === 'creature' && !b.cart && noun === 'horse' && !/^horse$/i.test(told)) { b.mounted = /knight|joust|cavalry/i.test(`${told} ${title}`) ? 'knight rider' : 'horse rider'; b.size = { ...b.size, lift: 1.6, top: 2.75 }; }
    if (fam.family === 'creature' && /\b(roller|ice|in[- ]?line) ?-?(skate|blade)s?\b|\brollerblades?\b/i.test(`${told} ${title}`)) b.skates = /\bice[- ]?skate/i.test(title) ? 'blade' : 'wheels';
    // (a parachutist, coming down through the air: a harness and a canopy — js/render/course3d.js skydiver)
    if (fam.family === 'person' && !b.swims && !rides && /parachut|sky ?div/i.test(`${told} ${ids.length < 3 ? title : ''}`) && pos(0).y > 15) { b.family = 'skydiver'; b.sprite = 'none'; b.size = { lift: 1, r: 0.6, top: 2 }; }
    if (fam.family === 'person' && b.sprite === 'jumper' && (/astronaut|cosmonaut|space ?(?:man|woman)/i.test(told) || /^(moon|mars)$/.test(placeOf(title, { g }) || ''))) b.sprite = 'astronaut';   // (nobody is on the Moon without a suit)
    if (rides) { b.board = rides === 'scooter' ? 'push scooter' : rides; b.rider = !!ridden(said); }
    // (somebody on the back of something: the creature, and them on it; one that flies and has no wings of its own is given a pair)
    if (fam.family === 'creature') { const up = /^(?:a |an |the )?(.+?) (?:riding|sitting on|sat on|astride|on the back of|on)(?: on)? (?:a|an|the|his|her|their|its) /i.exec(told)?.[1], mate = up || (/\b(?:riding|astride|on the back of) (?:a|an|the|his|her|their) (?:\w+ )?(\w+)/i.exec(title)?.[1] || '').toLowerCase() === String(noun).toLowerCase().split(' ').pop() && /(\w+) (?:is )?(?:riding|astride|on the back of)/i.exec(title)?.[1]; if (!b.mounted && mate && isPerson(mate)) { b.riderWho = mate; b.size = { ...b.size, top: b.size.top + 1 }; } b.winged = /\b(?:flying|winged)\b/i.test(told) && !/bird|gull|eagle|owl|duck|goose|swan|pigeon|parrot|hawk|falcon|bat|bee|dragon|pterodactyl|penguin|chicken|butterfly/i.test(noun); }
    if (fam.family === 'object' && !rides) { const up = /^(?:a |an |the )?(.+?) (?:riding|astride|on the back of) (?:a|an|the|his|her|their|its) /i.exec(told)?.[1]; if (up && isPerson(up)) { b.riderWho = up; b.size = { ...b.size, top: b.size.top + 1 }; } }
    if (fam.family === 'person') {
      b.who = /^(person|man|woman|boy|girl)$/i.test(noun) ? noun : told; const k = dressOf(b.who).tall; if (k !== 1) b.size = { lift: 0.9 * k, r: 0.4 * k, top: 1.8 * k };
      if (/water-? ?ski/i.test(`${told} ${title}`) && shapes.some((s) => s.piece === 'water') && !fly) { b.towed = true; b.swims = false; b.family = 'person'; b.sprite = 'jumper'; b.size = { lift: 1, r: 4.6, top: 1.9 }; }
    }
    // (what it was fired from: a cannon, a trebuchet)
    { const by = String(T.launch?.by || '').toLowerCase(), seen = /cannon|trebuchet|catapult|mangonel/.exec(by)?.[0] || (ids.length === 1 && /\b(?:fires?|fired|shoots?|shot|launch(?:es|ed)|flings?|flung|hurls?|hurled|throws?|thrown|catapulted|blasted)\b[^.?]*?\b(?:out of|from|by|with|using) (?:a|an|the) (?:\w+ ){0,2}?(cannon|trebuchet|catapult|mangonel)\b/i.exec(title)?.[1]?.toLowerCase()) || (ids.length === 1 && /\b(trebuchet|catapult|mangonel) (?:(?:which|that) )?(?:fires|launches|shoots|flings|hurls|throws|sends|projects|slings)\b/i.exec(title)?.[1]?.toLowerCase()); if (seen && fly && fly.t0 <= b.t0 + 1e-6 && Math.abs(vel(b.t0 + 1e-3).x) > 0.5) b.by = seen === 'mangonel' ? 'catapult' : seen; }
    if (fam.family === 'object') { b.obj = fam.obj; if (fam.bird) b.bird = fam.bird; b.breaks = breaksOf(fam.obj, title) || (fam.obj.breaks === 'crack' ? 'crack' : null); }
    if (fam.family === 'bob') b.radius = o.r;
    if (fam.family === 'plank') b.long = fam.long;
    if (b.rider) b.size = { ...b.size, lift: 1.1, top: 1.85 };
    if (b.drives && !segs.every((q) => { const v = q.at(q.t0 + 0.5).v; return Math.abs(v[0]) < 1e-6; })) b.line = true;   // (along the ground its path is dashed; straight up or down it is solid: rule 2)
    // (the engine's own acceleration along each driven stage of its story — a take-off run at F/m — for its arrow)
    { const st = Array.isArray(T.story) ? T.story : [];
      if (st.length === segs.length && st.some((q) => fin(q?.accel) && Math.abs(q.accel) > 1e-6)) b.accelAt = (tq) => { const i = segs.findIndex((q) => tq >= q.t0 - 1e-9 && tq < q.t1); return i >= 0 && fin(st[i]?.accel) ? st[i].accel : null; }; }
    // a vehicle driving along: its arrow comes out of its nose at the height of its body, pointing the way it goes, and
    // its name stands over its cab there — not over the middle of a flatbed 2.5 m above the deck, where both hung in the
    // air over the field behind it (a car on a crane's hook, falling, keeps its middle)
    if (b.drives && NOSE[fam.family]) {
      const N = NOSE[fam.family], k = b.vel(b.t0 + (b.tEnd - b.t0) / 2).x < 0 ? -1 : 1;
      b.size = { ...b.size, dx: k * N.dx, lift: N.lift, top: N.top };
    }
    if (fam.family === 'person' && fly) b.ay = -g;
    if (fin(T.mass) && !massGuessed(result, T.id)) b.kg = T.mass;   // (a mass the scene had to say itself stands beside the picture, not on it)
    // a ball at its own size where the scene is small enough to see it (the stage draws balls larger than life across a field)
    if (fam.family === 'ball' && REAL[fam.sprite]) b.ballR = /^(?:wrecking|demolition) ball$/i.test(String(noun)) ? 0.5 : REAL[fam.sprite];
    return b;
  });
  const byKey = Object.fromEntries(bodies.map((b) => [b.key, b]));
  // (two coming towards each other: it is their fronts that are so far apart, and their fronts that meet)
  if (bodies.length === 2 && bodies.every((b) => b.drives && fin(b.size?.dx) && !b.aside)) { const [l, r] = [...bodies].sort((p, q) => p.pos(0).x - q.pos(0).x); if (l.size.dx > 0 && r.size.dx < 0 && r.pos(0).x - l.pos(0).x > 1) for (const b of bodies) b.aside = -b.size.dx; }
  // (two animals running at each other, with or without riders: nose to nose, and not one inside the other)
  if (bodies.length === 2 && bodies.every((b) => b.family === 'creature' && !b.aside && Math.abs(b.pos(0).y) < 0.01)) { const [l, r] = [...bodies].sort((p, q) => p.pos(0).x - q.pos(0).x), way = (b) => Math.sign(b.pos(0.2).x - b.pos(0).x), h = (b) => (creatureOf(b.noun)?.long || 1) * 0.5; if (way(l) > 0 && way(r) < 0 && r.pos(0).x - l.pos(0).x > 3 * (h(l) + h(r))) { l.aside = -h(l); r.aside = h(r); } }

  // ── the place
  const surf = (W.surfaces || []).filter((s) => !s.behind);
  const nouns = bodies.map((b) => b.noun);
  const first = shapes[0];
  // what it leaves, by what it is called: a cliff (any natural edge), a tower, a building, a bridge — or something to stand
  // in a room or a garden (a shelf, a table, a wall), built by js/render/homes3d.js
  const edgeIs = String(first?.is || 'cliff').toLowerCase(), STAND = first?.piece === 'cliff' || (first?.piece === 'drop' && first.is && first.is !== 'drop') ? edgeOf(edgeIs, first.height) : null;
  const standsUp = !!STAND;
  // (a plank over the sea is a ship's; an icy ledge, or anything a penguin leaves over water, is ice)
  function edgeOf(is, h) { if (/^(moon|mars)$/.test(placeOf(`${title} ${is}`, { g }) || '')) return 'ledge'; if (h < 6 && /^(?:rock |grassy )?(?:ledge|drop|step|bank)$/.test(is) && /\b(?:biker|cyclist|bike|motorcycl\w*|motorbike|car|jeep|skier|snowboarder|horse|rider|goat|buggy)\b/i.test(title)) return 'bank'; if (h < 16 && /\b(tee|bank|embankment|mound|hillock|knoll|terrace|grassy (?:ledge|slope|hill))\b/.test(is) && !shapes.some((s) => s.piece === 'water')) return 'bank'; const wet = shapes.some((s) => s.piece === 'water'), all = `${title} ${is}`.toLowerCase(); return wet && /\b(ship|galleon|deck|yacht|ferry|liner)\b|\bplank\b/.test(all) && !/cliff/.test(is) ? 'ship' : wet && /\b(ic[ey]|iceberg|floe|glacier|penguin|polar|arctic|antarctic\w*)\b/.test(all) ? 'ice' : standOf(is, h); }
  const land = landOf(shapes, { fromFoot: standsUp ? first.edge[0] : null });
  const raised = land.some((p) => p[1] > 1e-6);
  const hasWell = shapes.some((s) => s.piece === 'well');
  const pool = /\b(?:swimming )?pool\b/i.test(`${title} ${shapes.map((s) => s.is || '').join(' ')}`) && !/pool (?:ball|table|cue)/i.test(title) && bodies.every((b) => b.swims) && shapes.every((s) => s.piece === 'water' || s.piece === 'ground');   // (a swimming pool is not the open sea)
  const waterLow = !pool && shapes.some((s) => s.piece === 'water' && Math.abs(s.from[1]) < 1e-6) && !shapes.some((s) => s.piece === 'ground' && s.is !== 'rocks' && Math.abs(s.from[1]) < 1e-6 && s.to[0] - s.from[0] > 0.5);
  const iced = shapes.some((s) => /\b(?:ice|icy|bobsleigh|bobsled|luge|skeleton)\b.*\b(?:track|run|course|chute)\b/.test(String(s.is || '').toLowerCase())) || nouns.some((n) => /^(?:\w+ )?(bobsleigh|bobsled|luge)$/i.test(n));   // (a track of ice between walls: not a road, not a rink)
  const sandy = shapes.some((s) => /\b(?:sand|sandy|dunes?|beach|desert|grass\w*)\b/.test(String(s.is || '').toLowerCase()));   // (a sledge down a sand dune is not on snow)
  const snow = iced || (!sandy && nouns.some((n) => /^(skier|snowboarder|ski[ -]?jumper|sledge|sled|toboggan|bobsleigh)$/.test(n))) || shapes.some((s) => /\bsnow|\b(?:ice|icy|ski|piste)\b(?![ -]?(?:cream|hockey|rink))/.test(String(s.is || ''))) || (/\b(snowball|snowman|avalanche|snowy|ski slope|in the snow)\b/i.test(title) && !/\b(summer|grass|roof|window|wall|playground)\b/i.test(title));
  // what kind of road, where the question says: a motorway (a highway, a dual carriageway) is a carriageway of lanes with
  // a central barrier, a hard shoulder and crash barriers; a street is a town's; a road with nothing said, a country road
  const roadIs = String(shapes.find((s) => s.piece === 'ground' && s.is)?.is || '').toLowerCase();
  const roadKind = /motorway|highway|freeway|expressway|dual|carriageway|interstate|autobahn|autoroute/.test(roadIs) ? 'motorway' : /street|town|city|avenue|high street/.test(roadIs) ? 'street' : /runway|airstrip|airfield/.test(roadIs) ? 'runway' : 'country';
  // the set (js/scene/set.js): what the place is, as parameters — how wide the road is, its lanes, the runway's markings,
  // the hour. Every parameter it has is honoured as it is given; the defaults are real ones. It never changes a number.
  const set = normaliseSet(S, title), ownSet = Array.isArray(S.set) ? S.set.filter((q) => q && q.kind) : [];
  const piece = (k) => set.find((q) => q.kind === k);
  const WAYS = { highway: 'motorway', runway: 'runway', street: 'street', road: 'country' };
  const way = ['highway', 'runway', 'street', 'road'].map(piece).find(Boolean);
  // a car, a bus or a lorry on the top of a cliff: a road along the top of it, never the bare grass
  const topY = STAND === 'cliff' ? first.edge[1] : null;
  const onTop = (b) => topY != null && Math.abs(b.pos(0).y - topY) < 0.5 && b.pos(0).x <= first.edge[0] + 0.1;
  // (a vehicle on the road: one that drives, or one that stands there — the engine has it wait where it stands)
  const onRoad = (b) => b.segs.length > 0 && b.segs.every((sg) => sg.kind === 'drive' || sg.kind === 'wait');
  const cliffCar = bodies.find((b) => onRoad(b) && ['car', 'bus', 'lorry'].includes(b.family) && onTop(b)) || null;
  const road = shapes.some((s) => s.piece === 'ground' && /road|street|motorway|highway|freeway|expressway|carriageway|avenue|runway|airstrip|(?<!ice |running |athletics |bobsleigh |bobsled |luge |ski )track/.test(String(s.is || '').toLowerCase())) || bodies.some((b) => onRoad(b) && ['car', 'bus', 'lorry'].includes(b.family) && b.pos(0).y < 0.5)
    || ownSet.some((q) => WAYS[q.kind]) || !!cliffCar;
  const wayKind = way && (ownSet.some((q) => q.kind === way.kind) || WAYS[way.kind] !== 'country' || roadKind === 'country') ? WAYS[way.kind] : roadKind;
  const rails = bodies.some((b) => /\b(?:railway|goods|freight|coal|mine) (?:truck|wagon)/i.test(b.noun || '')) || shapes.some((s) => s.piece === 'ground' && /rail/.test(String(s.is || ''))) || bodies.some((b) => b.family === 'train');
  // a plane on the ground for some of it (landing, taking off, taxiing): it is followed along the runway, at its own size;
  // one that stays high (a drop from it) is seen from below, its whole drop in the picture
  const grounded = bodies.find((b) => b.family === 'plane' && b.segs.length && Math.min(...[0, 0.25, 0.5, 0.75, 1].map((u) => b.pos(b.t0 + (b.tEnd - b.t0) * u).y)) < 1.5) || null;
  // (one that goes up hundreds of metres, a rocket or a shell, is seen over the same wide country a plane is)
  const soars = !grounded && g > 5 && bodies.length === 1 && shapes.every((q) => ['ground', 'water'].includes(q.piece)) && Math.max(...[0.25, 0.5, 0.75, 1].map((u) => bodies[0].pos(run.end * u).y)) > 90, air = !grounded && bodies.some((b) => b.family === 'plane') || soars;

  // ── what breaks: the film runs on past the blow until the pieces are down (js/scene/breaking.js)
  const panes = panesOf(S, run, g);
  const crash = crashOf(S, run);
  if (crash) { tMax = Math.max(tMax, crash.t + AFTER); for (const b of bodies) { const p = b.pos, v = b.vel; b.pos = (t) => p(Math.min(t, crash.t)); b.vel = (t) => (t > crash.t + 1e-6 ? { x: 0, y: 0, z: 0 } : v(t)); } }
  for (const b of bodies) if (b.family === 'object' && b.obj) b.blow = blowOf(run, b.key, { spec: b.obj, thing: things[b.key], words: title });
  for (const q of panes) { const b = bodies.find((x) => x.key === q.by); if (b?.drives && fin(b.size?.dx) && !b.aside) b.aside = -b.size.dx; }   // (its front is what meets the wall)
  const broke = bodies.filter((b) => b.blow).map((b) => ({ b, t: b.blow.t, p: b.blow.p, air: b.blow.air }));
  for (const { b, t } of broke) { const v = b.vel; b.vel = (q) => (q > t + 1e-6 ? { x: 0, y: 0, z: 0 } : v(q)); }   // (in pieces, it is going nowhere)
  // (where the camera closes in, and from when: round what broke, and the run its pieces have)
  const closer = [...(crash ? [{ t: crash.t, x0: crash.p[0] - 6, x1: crash.p[0] + 6, y0: crash.p[1] - 0.2, y1: crash.p[1] + 2.6 }] : []), ...panes.map((q) => (q.swung ? { t: q.t, x0: q.x - 6, x1: q.x + 7, y0: q.floor - 0.2, y1: q.H + 2.5 } : { t: q.t, x0: q.v > 0 ? q.x - 1.7 : q.x - 3.6, x1: q.v > 0 ? q.x + 3.6 : q.x + 1.7, y0: q.floor - 0.1, y1: q.y0 + q.H + 0.5 })), ...broke.filter((q) => !q.air).map(({ b, t, p }) => ({ t, get box() { const R = Math.max(0.42, Math.max(...(b.obj?.size || [0.3])) * (b.vscale || 1) * (b.blow.how === 'burst' ? 5 : 2.6)); return { x0: p[0] - R * 1.5, x1: p[0] + R * 1.5, y0: p[1] - R * 0.15, y1: p[1] + R * 1.5 }; } }))].sort((p, q) => p.t - q.t);
  for (const q of [...panes, ...broke]) tMax = Math.max(tMax, q.t + (q.air ? 2.2 : AFTER));

  // ── the camera's box: every path, and every piece near them
  const pts = [];
  for (const q of panes) pts.push([q.x, q.y0], [q.x, q.y0 + q.H + (q.free ? 0.1 : 0.9)], [q.x + Math.sign(q.v) * Math.min(3, 1 + Math.abs(q.v) * 0.1), q.floor]);
  for (const b of bodies) for (let j = 0; j <= 240; j++) { const q = b.pos((tMax * j) / 240); pts.push([q.x, q.y]); if (b.size) { pts.push([q.x, q.y + b.size.top]); } }
  for (const { b, p, air } of broke) if (air) { const R = Math.max(...b.obj.size) * (b.vscale || 1) * 5; pts.push([p[0] - R, p[1]], [p[0] + R, p[1] + R]); }   // (room over it for what it throws up)
  let xLo = Math.min(...pts.map((p) => p[0])), xHi = Math.max(...pts.map((p) => p[0]));
  const reach = Math.max(xHi - xLo, 4) * 0.5 + 6, near = (a, c) => c >= xLo - reach && a <= xHi + reach;
  const add = (x, y) => { if (fin(x) && fin(y)) pts.push([x, y]); };
  for (const s of shapes) {
    if (s.piece === 'box' && near(s.from[0], s.from[0] + s.length)) { add(s.from[0], s.from[1]); add(s.from[0] + s.length, s.from[1] + s.height); }
    else if (s.piece === 'spring' && near(s.from[0], s.from[0] + 1)) { add(s.from[0], s.from[1]); add(s.from[0] + 1.2, s.from[1] + 0.6); }
    else if (s.piece === 'well') { add(s.from[0] - 1, s.from[1]); add(s.from[0] + s.width + 1, s.from[1] + 2.4); add(s.from[0], s.from[1] - s.depth); }
    else if ((s.piece === 'ramp' || s.piece === 'slope' || s.piece === 'hill') && near(Math.min(s.from[0], s.to[0]), Math.max(s.from[0], s.to[0]))) {
      const short = Math.hypot(s.to[0] - s.from[0], s.to[1] - s.from[1]) < SHORT || s.piece === 'ramp';
      if (short) { add(...s.from); add(...s.to); }
      else for (const p of [s.from, s.to]) if (near(p[0], p[0])) add(...p);
    } else if ((s.piece === 'cliff' || s.piece === 'drop') && near(s.edge[0], s.edge[0])) { add(...s.edge); add(...s.foot); }
    else if (s.piece === 'gap' && near(s.from[0], s.from[0] + s.length)) { add(...s.from); add(s.from[0] + s.length, s.from[1] - s.depth); }
  }
  for (const l of Object.values(W.links || {})) if (l.pivot) add(l.pivot[0], l.pivot[1] + (l.L > 5 ? 2 : 0.15));
  xLo = Math.min(...pts.map((p) => p[0])); xHi = Math.max(...pts.map((p) => p[0]));
  let yLo = Math.min(...pts.map((p) => p[1])), yHi = Math.max(...pts.map((p) => p[1]));
  const mite = bodies.every((b) => /\bfleas?\b|\bants?\b|ladybird|grasshopper|cricket/.test(b.noun)), w0 = Math.max(xHi - xLo, mite ? 0.12 : 0.5), h0 = Math.max(yHi - yLo, mite ? 0.12 : 0.5), px = Math.max(mite ? 0.07 : 0.35, w0 * 0.08), py = Math.max(mite ? 0.05 : 0.35, h0 * 0.08);
  const box = { xLo: xLo - px, xHi: xHi + px, yLo: Math.max(0, yLo - py), yHi: yHi + py };
  const bw = box.xHi - box.xLo, bh = box.yHi - box.yLo;
  // (a rig on the floor of a room shows from the floor up: its stand is in the picture)
  if (!raised && !hasWell && bw < 4.5 && bh < 2.8 && bodies.every((b) => b.family === 'bob')) box.yLo = 0;

  const strings0 = Object.values(W.links || {}).some((l) => l.kind !== 'spring');
  // ── the setting: outdoors at the golden hour (low warm sun, long shadows), or a laboratory for a rig that fits on a bench
  // (something dropped or thrown from a hand's height is let go by someone standing on the floor: nobody stands on a bench)
  const byHand = !strings0 && bodies.length === 1 && bodies[0].pos(0).y >= 1 && bodies[0].segs.some((q) => q.kind === 'fly');
  const heavy = bodies.some((b) => b.family === 'object' && Math.max(...b.obj.size) > 0.9) || /\b(carpet|rug|skirting board|lounge|living room|hallway|classroom floor|kitchen floor)\b/i.test(title);   // (a sofa stands on the floor of its room, not on a laboratory's bench)
  const played = /\b(?:snooker|billiards?|pool (?:table|ball)|bowling (?:alley|lane))\b/i.test(`${title} ${shapes.map((q) => q.is || '').join(' ')}`);   // (on its own table, on its own lane)
  const winged = bodies.some((b) => /\b(?:drone|quadcopter|bird|kite|balloon)\b/.test(b.noun || '')) && !INDOORS.test(String(title)), bench = !winged && !shapes.some((q) => q.is === 'grass') && !byHand && !heavy && !played && !raised && !hasWell && bw < 4.5 && bh < 2.8 && bodies.every((b) => ['bob', 'ball', 'block', 'parcel', 'object', 'plank'].includes(b.family)) && surf.every((s) => Math.abs(s.y1) < 1e-6 && Math.abs(s.y2) < 1e-6);
  // a block sent down a short made slope (into a spring, along a floor): a timber ramp on trestles in a workshop
  const sloped = shapes.filter((s) => ['slope', 'hill', 'ramp'].includes(s.piece));
  const workshop = !bench && !hasWell && !standsUp && bw < 14 && box.yHi < 3.6 && bodies.every((b) => b.family === 'block')
    && sloped.length > 0 && sloped.every((s) => Math.hypot(s.to[0] - s.from[0], s.to[1] - s.from[1]) < 9);
  // inside a house, a school, a sports hall: said by the set, or by what it stands on, and small enough to be in a room
  const setIs = (Array.isArray(S.set) ? S.set : []).map((q) => q?.kind), words = [title, edgeIs, ...nouns, ...shapes.map((q) => q.is || ''), ...(Array.isArray(S.set) ? S.set.map((q) => q?.name || '') : [])].join(' ');
  const inside = !setIs.includes('lab') && ((byHand && /\b(floor|tiles?|lino|carpet)\b/.test(words.toLowerCase()) && !OUTDOORS.test(title)) || setIs.includes('room') || setIs.includes('gym') || (STAND === 'stand' && (INDOORS.test(edgeIs) || /^(?:pub )?bar(?: top| counter)?$/.test(edgeIs)) && !OUTDOORS.test(words)) || (INDOORS.test(words) && !OUTDOORS.test((edgeIs === 'cliff' && !/cliff/i.test(title) ? words.replace(/\bcliff\b/g, '') : words).replace(/\b(?:toy|model|remote[- ]control(?:led)?)\s+[\w-]+/gi, '')) && !setIs.some((k) => k && k !== 'field')));
  // (down something that is found in a room: a conveyor, a bannister, a tipped table, a sheet of glass, a short plank)
  const madeSlope = sloped.length > 0 && sloped.every((s) => { const k = slopeOf(s.is), L = Math.hypot(s.to[0] - s.from[0], s.to[1] - s.from[1]); return ['conveyor', 'bannister', 'table', 'glass', 'lane'].includes(k) || (['plank', 'gutter'].includes(k) && L < 4.5); });
  const homely = (inside || (madeSlope && !OUTDOORS.test(words))) && !(STAND === 'stand' && outside(edgeIs)) && !bench && !workshop && !hasWell && !waterLow && bw < (played ? 40 : 26) && box.yHi < 7 && !strings0 && !bodies.some((b) => ['car', 'bus', 'lorry', 'train', 'plane', 'boat', 'motorbike', 'lift', 'skier'].includes(b.family)) && (!standsUp || STAND === 'stand') && !shapes.some((q) => (['slope', 'hill', 'ramp'].includes(q.piece) && !madeSlope) || ['spring', 'gap', 'water'].includes(q.piece));
  // an open place that is not a field — the Moon, an ice rink, a pond, a garden path (js/render/places3d.js): on level ground
  // with nothing built on it; a small thing said to be there is there, and not on a lab bench
  const pads = /lily|\bpond\b/.test(words) && shapes.every((q) => q.piece === 'gap' || (q.piece === 'ground' && Math.abs(q.from[1] - q.to[1]) < 1e-6 && Math.abs(q.from[1] - shapes.find((w) => w.piece === 'ground').from[1]) < 1e-6));
  // (a ball machine stands on its court)
  const machine = STAND === 'stand' && /machine|launcher|racket|racquet|court/.test(edgeIs) && !waterLow;
  const net = shapes.some((q) => q.piece === 'box') && shapes.every((q) => q.piece !== 'box' || /\bnet\b/.test(String(q.is || '').toLowerCase())) && /tennis|badminton|court/.test(words.toLowerCase());   // (a tennis net is the court's own)
  const ledge = STAND === 'ledge' || STAND === 'bank' || net;   // (a shelf of rock on the Moon, on Mars)
  const flatGround = (pads || !raised || machine || ledge) && !hasWell && (!standsUp || machine || ledge) && !waterLow && !strings0 && !shapes.some((q) => ['slope', 'hill', 'ramp', ...(net ? [] : ['box']), ...(machine || ledge ? [] : ['drop', 'cliff'])].includes(q.piece) || (q.piece === 'gap' && !pads));
  const tiny = bw < 4.5 && bodies.every((b) => /snail|slug|\bant\b|worm|\bfleas?\b|beetle|ladybird|caterpillar|tortoise|hedgehog|frog|toad|grasshopper|\bbug\b|\bmouse\b|\brat\b|hamster|gerbil|\bvole\b|shrew|spider|centipede|lizard|gecko/.test(b.noun)) && !/lab|bench|table|desk/.test(words);
  // (down a dune: the desert it is in, or the beach)
  const dune = sloped.length > 0 && sloped.every((q) => slopeOf(q.is) === 'dune') && !waterLow && !standsUp ? (/\b(?:beach|sea|coast)\b/i.test(words) ? 'beach' : 'desert') : null;
  const spot = dune || flatGround && !bodies.some((b) => ['train', 'plane', 'bus', 'lorry', 'lift', 'boat'].includes(b.family)) ? (pool ? 'pool' : iced ? null : placeOf(words, { g, small: tiny, on: shapes.filter((q) => q.piece === 'ground').map((q) => q.is || '').join(' ') })) : null;
  const indoor = !spot && (bench || workshop || homely);
  let backdrop = 'field', ground = null;
  if (indoor) backdrop = 'room';
  else if (hasWell) backdrop = 'hill';
  else if (waterLow) backdrop = 'sea';
  else if (spot) ground = PLACE[spot].ground || null;
  else if (snow) ground = '#f3f6fa';
  const props = []; let bridgeAt = null;
  let buildingAt = null, ledgeAt = null, bankAt = null;
  if (standsUp) {
    // (a cliff is the course's own, layered rock with the surf at its foot: js/render/course3d.js; the rest the stage stands up)
    const what = STAND, x = first.edge[0], h = first.edge[1];
    // (a castle's keep is the stage's; every other tower and building is js/render/buildings3d.js's, plan.building)
    if ((what === 'tower' || what === 'building') && buildingOf(edgeIs, h).kind !== 'castle') buildingAt = { what: edgeIs, x, h };
    else if (what === 'tower') props.push({ kind: 'tower', x, h, w: Math.max(2.4, Math.min(12, h * 0.2)) });
    else if (what === 'stand') { /* js/render/homes3d.js builds it (plan.stand) */ }
    else if (what === 'bridge') bridgeAt = { x, h };   // (a bridge across the river, its parapet at the edge: js/render/course3d.js bridge)
    else if (what === 'bank') bankAt = { x, h };
    else if (what === 'ledge') ledgeAt = { x, h };   // (js/render/course3d.js rockLedge)
    else if (what !== 'cliff' && what !== 'ship' && what !== 'ice') props.push({ kind: 'building', x, h, w: Math.max(6, Math.min(24, h * 0.5)) });
  }
  const span = Math.max(bw, 20);

  // ── what the course builder needs (js/render/course3d.js): all of it the compiled scene's, placed
  const riders = [];
  for (const [id, B] of Object.entries(W.bodies)) {
    const ride = (B.steps || []).find((s) => s.kind === 'ride'), T = byKey[id];
    if (!ride || !byKey[ride.on]) continue;
    const host = byKey[ride.on], start = run.bodies[id].at(ride.until?.t ?? 0) || run.bodies[id].at(0), hp = host.pos(ride.until?.t ?? 0);
    const rel = run.events.find((e) => e.body === id && e.kind === 'released'), relStep = (B.steps || []).find((s) => s.kind === 'release');
    const spot = S.things?.find((t) => t.id === id)?.start?.spot || 'window';
    riders.push({ key: id, host: ride.on, spot, off: [start.p[0] - hp.x, start.p[1] - hp.y, start.p[2] - hp.z], tRelease: rel?.t ?? 0, throw: relStep?.throw || [0, 0, 0], body: T });
  }
  for (const r of riders) if (byKey[r.key]) byKey[r.key].rides = r.host;   // (carried inside another until it is let go)
  // something that sets off from above the land with nothing under it: what it stood on (a rock for a goat, a wall)
  const supports = [];
  for (const b of bodies) {
    const th = S.things?.find((t) => t.id === b.key) || {};
    if (th.start?.in || th.start?.hangs || fin(th.start?.air) || b.drives || b.family === 'stream') continue;
    const p0 = b.pos(0), under = heightAt(land, p0.x);
    const onPiece = shapes.some((s) => (s.piece === 'ramp' || s.piece === 'box' || s.piece === 'slope' || s.piece === 'hill') && p0.x >= Math.min(s.from[0], s.to?.[0] ?? s.from[0] + (s.length || 0)) - 0.05 && p0.x <= Math.max(s.from[0], s.to?.[0] ?? s.from[0] + (s.length || 0)) + 0.05);
    const h = p0.y - under;
    if (standsUp && (STAND === 'stand' || STAND === 'cliff' || STAND === 'bank' || STAND === 'ledge' || STAND === 'ship' || STAND === 'ice' || buildingAt) && p0.x <= first.edge[0] + 0.02 && Math.abs(p0.y - first.edge[1]) < 0.05) continue;   // (on the shelf it is about to leave)
    if (h < 0.05 || onPiece || hasWell || (bridgeAt && Math.abs(p0.x - bridgeAt.x) < 1.5)) continue;   // (dropped from the bridge: it stands on the bridge)
    if (bodies.length === 1 && h < 3.3) { const L = launcherOf(title, b.noun, th.launch?.by); if (L && L.hold !== 'floor' && (h < 1.9 || L.hold === 'swing')) continue; }   // (whoever shoots it, or hits it, is there: js/render/launchers3d.js)
    const thrown = th.launch?.by === 'person' || th.launch?.thrown;
    if (b.family === 'ball' || b.family === 'parcel' || b.family === 'object' || b.family === 'plank' || b.family === 'block') {
      if (thrown || (h >= 1 && h <= 2.2)) supports.push({ kind: 'thrower', x: p0.x, y: under, hand: h, key: b.key });
      else if (h > 2.2 && bodies.some((o) => o !== b && /giraffe|elephant|dinosaur/.test(o.noun || ''))) continue;   // (the animal beside it had it)
      else if (h > 2.2 && h <= 9) supports.push({ kind: 'mast', x: p0.x, y: under, top: p0.y, r: b.size?.r || 0.15 });   // (let go from a clamp on a tall stand)
      else if (h > 2.2) props.push({ kind: 'tower', x: p0.x + 0.15, h: p0.y, w: Math.max(2.4, Math.min(12, h * 0.2)) });
      else supports.push({ kind: 'wall', x: p0.x, y: under, top: p0.y });
    } else supports.push({ kind: b.family === 'creature' ? 'rock' : 'wall', x: p0.x, y: under, top: p0.y, key: b.key, len: b.family === 'creature' ? (creatureOf(b.noun) || creatureOf('goat')).L : 0.9 });
  }
  for (const s of supports) if (s.kind === 'thrower') props.push({ kind: 'person', x: s.x - 0.5, y: s.y });

  const links = Object.entries(W.links || {}).map(([id, l]) => ({ id, ...l, holds: Object.entries(W.bodies).filter(([, B]) => (B.steps || []).some((s) => s.link === id)).map(([k]) => k) }));
  // (dropped by a crane: it hangs from the hook until it is let go)
  if (/\bcrane\b/i.test(title) && !links.length) for (const b of bodies) { const th = S.things?.find((t) => t.id === b.key), s0 = b.segs[0], p = b.pos(0); if (fin(th?.start?.air) && s0?.kind === 'fly' && p.y > 6 && Math.hypot(b.vel(0).x, b.vel(0).y) < 1e-3 && !th.launch) { links.push({ id: 'hook', kind: 'string', L: 6.5, pivot: [p.x, p.y + 6.5, p.z], holds: [b.key], lets: s0.t0 }); break; } }
  const springs = links.filter((l) => l.kind === 'spring').map((l) => {
    const sh = shapes.find((s) => s.piece === 'spring');
    const users = l.holds.map((k) => ({ b: byKey[k], seg: run.bodies[k].segs.find((s) => s.kind === 'spring' && s.link === l.id) })).filter((u) => u.seg);
    const most = Math.max(0, ...run.events.filter((e) => e.kind === 'compressed').map((e) => e.compression || 0));
    const comp = (t) => { for (const u of users) { if (t < u.seg.t0) continue; return Math.max(0, u.seg.at(Math.min(t, u.seg.t1)).compression || 0); } return 0; };
    const axisY = (sh?.from[1] ?? 0) + Math.max(0.12, (users[0]?.b?.side || 0.3) / 2);
    return { id: l.id, contact: sh ? sh.from.slice() : [0, 0], axisY, len0: clamp(most * 3.2, 0.9, 3), coilR: Math.min(axisY - (sh?.from[1] ?? 0) - 0.01, clamp((users[0]?.b?.side || 0.3) * 0.48, 0.09, 0.3)), compression: comp, most, k: l.k };
  });
  const groundY = (x) => Math.max(heightAt(land, x), standsUp && x < first.edge[0] ? first.edge[1] : 0);

  // ── staging the makers: where a crane's mast stands (on the high ground beside its pivot, back from the motion)
  // (someone on a vine or a rope swing hangs from a tree, not from a crane)
  for (const l of links) if ((l.kind === 'string' || l.kind === 'rod') && l.pivot && (/\b(vine|liana|creeper|tarzan|jungle|tree|branch|rope swing|tyre swing)\b/.test(words.toLowerCase()) || (l.L > 2 && l.holds.some((k) => byKey[k]?.family === 'person')))) l.tree = true;
  // (a child on a swing is on a swing: a seat on two chains from a frame, in a park)
  const seat = /\b(?:on|in|off) (?:an?|the|his|her|their) (?:[a-z]+ )?swing\b/.test(words.toLowerCase()) && !/\b(?:vine|liana|rope swing|tyre swing|tree|branch|jungle|tarzan|trapeze|circus)\b/.test(words.toLowerCase());
  for (const l of links) if (l.tree || (seat && l.pivot)) for (const k of l.holds) if (byKey[k]?.family === 'person') { byKey[k].swings = { x: l.pivot[0], y: l.pivot[1], seat }; if (seat) l.tree = l.seat = true; }
  const cranes = links.filter((l) => (l.kind === 'string' || l.kind === 'rod') && l.L > 5 && !l.tree).map((l) => {
    const P0 = l.pivot, side = groundY(P0[0] - 8) >= groundY(P0[0] + 8) ? -1 : 1;
    // (the mast stands clear of everything the load swings through, on the high side)
    let reach = 0; for (const k of l.holds) { const b = bodies.find((q) => q.key === k); if (b) for (const sg of b.segs.filter((q) => q.kind === 'swing')) for (let j = 0; j <= 20; j++) reach = Math.max(reach, Math.abs(b.pos(sg.t0 + ((sg.t1 - sg.t0) * j) / 20).x - P0[0])); }
    const xm = P0[0] + side * Math.max(10, reach + 10), zm = -7, yb = groundY(xm);   // (well clear of the load, seen apart from it)
    return { link: l.id, pivot: P0, xm, zm, yb, jibY: P0[1] + 0.9, yTop: P0[1] + 2.4, counter: 8, side };
  });

  // ── the things that make the motion and the things it lands on: they are in the picture from the start
  const parts = [];   // boxes { x0, x1, y0, y1, z0, z1 }
  const level = (y) => (Math.abs(y) < 1e-6 ? 0 : y);   // (a landing at −4e−15 m is on the ground: taken as below it, the camera backed off to look underneath)
  const part = (x0, x1, y0, y1, z0 = -1, z1 = 1) => parts.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0: level(Math.min(y0, y1)), y1: Math.max(y0, y1), z0, z1 });
  for (const b of bodies) for (const t of [0, b.t0, b.tEnd]) {
    const q = b.pos(t), s = b.size || { r: 0.2, top: 0.4 }, r = b.family === 'plane' ? 17 : b.family === 'train' ? 8 : s.r;
    part(q.x - r, q.x + r, q.y - (b.family === 'plane' ? 1 : 0), q.y + (b.family === 'plane' ? 12 : s.top), q.z - (tiny ? 0.05 : 1), q.z + (tiny ? 0.05 : 1));
  }
  // (and the top of a flight: what goes up is in the picture all the way up)
  for (const b of bodies) if (b.family !== 'plane') { let hi = null; for (let j = 0; j <= 80; j++) { const q = b.pos(b.t0 + ((b.tEnd - b.t0) * j) / 80); if (!hi || q.y > hi.y) hi = q; } const r = b.size?.r || 0.2; part(hi.x - r, hi.x + r, hi.y, hi.y + Math.max(b.size?.top || 0.4, PEOPLE.test(b.noun) || b.family === 'person' ? 1.95 : 0), hi.z - r, hi.z + r); }
  // (and how far along it ever gets: there and back again ends where it began)
  for (const b of bodies) if (b.drives || b.swims) { let lo = null, hi = null; for (let j = 0; j <= 80; j++) { const q = b.pos(b.t0 + ((b.tEnd - b.t0) * j) / 80); if (!lo || q.x < lo.x) lo = q; if (!hi || q.x > hi.x) hi = q; } const r = b.size?.r || 0.3; for (const q of [lo, hi]) part(q.x - r, q.x + r, q.y, q.y + (b.size?.top || 0.4)); }
  const landing = run.events.filter((e) => e.kind === 'lands' && fin(e.t));
  // (what is landed on is framed where the motion meets it, not all of it: the end of a bus the goat lands on, not its whole length)
  let px0 = Infinity, px1 = -Infinity;
  for (const b of bodies) for (let j = 0; j <= 60; j++) { const q = b.pos(b.t0 + ((b.tEnd - b.t0) * j) / 60), r = b.size?.r || 0.3; px0 = Math.min(px0, q.x - r); px1 = Math.max(px1, q.x + r); }
  for (const s of shapes) {
    // (what is landed on is framed whole when it is a thing — a bus, a lorry, a wall — so it reads; a long platform only where the motion meets it)
    // (but a leap onto it from in front frames the near part of it, to a few metres past where it is landed on: the one
    // who leaps is then large, and the rest of it runs on out of the picture)
    if (s.piece === 'box') { const leapt = bodies[0].pos(bodies[0].t0).x < s.from[0] - 0.5 && px1 < s.from[0] + s.length - 4, whole = s.length <= 20, a = whole ? s.from[0] : Math.max(s.from[0], px0 - 3), z = whole && !leapt ? s.from[0] + s.length : Math.min(s.from[0] + s.length, px1 + (leapt ? 3.5 : 3)); if (z > a) part(a, z, s.from[1], s.from[1] + s.height, -1.3, 1.3); }
    else if (s.piece === 'ramp' || ((s.piece === 'slope' || s.piece === 'hill') && Math.hypot(s.to[0] - s.from[0], s.to[1] - s.from[1]) < SHORT)) part(s.from[0], s.to[0], s.from[1], s.to[1], -1.5, 1.5);
    else if (s.piece === 'well') part(s.from[0] - 2.8, s.from[0] + s.width + 2.8, s.from[1] - s.depth - 1.2, s.from[1] + 3.3, -1, 1);
    else if (s.piece === 'spring') part(s.from[0], s.from[0] + 1.4, s.from[1], s.from[1] + 1.2);
  }
  const nearby = mite ? 0.12 : homely || (STAND === 'stand' && first.edge[1] < 3) ? 0.45 : 2;   // (a room, a garden wall: framed close)
  for (const e of landing) part(e.p[0] - nearby, e.p[0] + nearby, e.p[1], e.p[1] + nearby / 2);
  { const v = STAND === 'stand' ? vantageOf(edgeIs) : null; if (v?.afloat) { const a = objectOf(edgeIs)?.size || [3, 3]; part(first.edge[0] - a[0] / 2, first.edge[0] + a[0] / 2, first.edge[1], first.edge[1] + a[1] + 0.3, -0.5, 0.5); } else if (v) part(first.edge[0] - (first.edge[1] < 2.5 ? 2.2 : Math.min(v.rigid ? 5 : 0.7 * first.edge[1], 14)), first.edge[0] + 0.2, 0, first.edge[1] * (v.tall ?? 1.06), -0.5, 0.5); }   // (what it is, taken in, not only its edge)
  if (STAND === 'stand') part(first.edge[0] - Math.min(lengthOf(edgeIs) ?? 1, 1), first.edge[0] + 0.2, first.edge[1] - 0.2, first.edge[1] + 0.35, -0.3, 0.3);
  // (lifted by a flying saucer: it hangs over whatever goes up, its beam down on it)
  const ufo = /\b(ufo|flying saucer|alien (?:space)?(?:ship|craft))\b/i.test(title) && !bodies.some((b) => b.obj && /saucer|ufo|alien/.test(b.noun.toLowerCase())) ? bodies.find((b) => Math.max(b.pos(b.tEnd).y, b.pos((b.t0 + b.tEnd) / 2).y) > b.pos(b.t0).y + 1) : null;
  const saucer = ufo ? { x: ufo.pos(ufo.tEnd).x, y: Math.max(...[0, 0.25, 0.5, 0.75, 1].map((u) => ufo.pos(ufo.t0 + (ufo.tEnd - ufo.t0) * u).y)) + (ufo.size?.top || 1.7) + 7, key: ufo.key } : null;
  if (saucer) part(saucer.x - 7, saucer.x + 7, saucer.y, saucer.y + 5, -4, 4);
  // (what else the question names, built where the motion says: js/render/setpieces3d.js)
  const pieces = [];
  { const said = title.toLowerCase(), far = (b) => Math.abs(b.pos(b.tEnd).x - b.pos(b.t0).x), flier = bodies.find((b) => b.flight && far(b) > 2);
    for (const b of bodies) if (b.by && b.by !== 'cannon') { const k = clamp(Math.max(far(b), 20) * 0.05, 1.6, 5), p = b.pos(b.t0); pieces.push({ kind: 'trebuchet', key: b.key, by: b.by }); part(p.x - 2.4 * k, p.x + 0.3 * k, groundY(p.x), groundY(p.x) + 2.7 * k); } else if (b.by) { const p = b.pos(b.t0); part(p.x - 5, p.x, groundY(p.x), p.y + 1.5); }
    if (flier && !shapes.some((s) => s.piece === 'box' && /\bnet\b/i.test(s.is || '')) && /\b(?:in|into|onto|on|by|with) (?:a|an|the) (?:\w+ ){0,2}?net\b/.test(said) && !/tennis|badminton|volleyball|goal|football|basketball|netball|hockey|fish|butterfly/.test(said)) { const p = flier.pos(flier.tEnd); pieces.push({ kind: 'net', x: p.x, y: p.y, r: clamp(far(flier) * 0.09, 1.6, 3.6) }); }
    // (a basketball hoop, its ring where the ball comes down through that height)
    if (flier && /\b(?:hoop|basket)\b/.test(said) && /ball/.test(said)) { const h = (S.asks || []).map((a) => a?.at?.height).find((x) => x > 1); if (h) { const [f0, f1] = flier.flight; let x = null; for (let j = 1; j <= 600; j++) { const a = flier.pos(f0 + ((f1 - f0) * (j - 1)) / 600), b = flier.pos(f0 + ((f1 - f0) * j) / 600); if (a.y >= h && b.y < h) x = a.x + ((b.x - a.x) * (a.y - h)) / Math.max(1e-9, a.y - b.y); } if (x !== null) { pieces.push({ kind: 'hoop', x, h, way: Math.sign(x - flier.pos(f0).x) || 1 }); part(x - 1, x + 1.6, groundY(x), h + 1); } } }
    const over = flier && /\b(?:over|across|clears?|clearing)\b[^.?]{0,24}?\b(?:(\d+|two|three|four|five|six|seven|eight|nine|ten|twelve) )?(?:parked |double-decker |stationary )*(bus(?:es)?|coach(?:es)?|cars|lorries|trucks)\b/.exec(said);
    if (over && !shapes.some((s) => s.piece === 'box') && !bodies.some((b) => b !== flier && ['car', 'bus', 'lorry'].includes(b.family))) {
      const of = over[2], [w, h, L] = /bus|coach/.test(of) ? [2.95, 3.15, 10] : /lorr|truck/.test(of) ? [2.9, 3.4, 8] : [2.15, 1.5, 4.6], N = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12 };
      const p0 = flier.pos(flier.t0), way = Math.sign(flier.pos(flier.tEnd).x - p0.x) || 1, room = far(flier) - 2.2, n = Math.max(1, Math.min(N[over[1]] || +over[1] || (/s$/.test(of) && of !== 'bus' ? 5 : 1), Math.floor(room / w))), mid = p0.x + way * (1 + room / 2), xs = Array.from({ length: n }, (_, i) => mid + (i - (n - 1) / 2) * w);
      const [f0, f1] = flier.flight, clear = xs.every((x) => { for (let j = 0; j <= 120; j++) { const q = flier.pos(f0 + ((f1 - f0) * j) / 120); if (Math.abs(q.x - x) < w / 2 && q.y - groundY(x) < h + 0.05) return false; } return true; });
      pieces.push({ kind: 'row', of, xs, z: clear ? 0 : -(L / 2 + 1.6) });
    }
    // (a bow, a rifle, a bat, a boot — js/scene/launcher.js — where the one thing that flies leaves, if it flies from the start)
    { const b = bodies.length === 1 && bodies[0], T = b && (things[b.key] || S.things?.[0]), f = b && b.segs[0]?.kind === 'fly' && b.vel(b.t0 + 1e-3), p = f && b.pos(b.t0), v0 = f ? Math.hypot(f.x, f.y) : 0;
      if (f && !b.by && v0 > 1 && Math.abs(f.x) > 0.02 * v0 && !hasWell && !strings0) { const L = launcherOf(title, b.noun, T?.launch?.by); if (L && (b.family !== 'stream' || L.kind === 'water pistol') && !(L.hold === 'swing' && p.y - groundY(p.x) > 3.3) && !(L.hold === 'kick' && p.y - groundY(p.x) > 0.6)) { const R = Math.max(far(b), 1), pistol = L.kind === 'water pistol' && b.family === 'stream', k = R < 6 && (L.hold === 'floor' || (L.hold === 'aim' && (bench || tiny || mite) && !pistol)) ? clamp((R * 0.17) / L.spec.size[0], 0.3, 4) : L.hold === 'swing' ? 1 : p.y - groundY(p.x) > 0.75 ? clamp((p.y - groundY(p.x)) / (p.y - groundY(p.x) > 1.75 ? 2.42 : 1.42), 0.75, 1.25) : 1, way = Math.sign(f.x) || 1; if (L.hold === 'swing' && p.y - groundY(p.x) > 1.75) L.hold = 'serve'; if (R < 6 && L.hold === 'aim' && k !== 1 && p.y - groundY(p.x) < 0.75) L.hold = 'floor'; if (pistol) b.pistol = true; if (/tube|mortar/.test(L.kind)) b.inside = true; pieces.push({ ...L, kind: 'launcher', which: L.kind, key: b.key, k }); part(Math.min(p.x, p.x - way * 1.5 * k), Math.max(p.x, p.x - way * 1.5 * k), groundY(p.x), groundY(p.x) + (L.hold === 'floor' ? 0.6 : 1.85) * k); } } }
    const beam = shapes.find((s) => s.piece === 'ground' && /girder|i-?beam|steel beam/.test(String(s.is || '').toLowerCase())); if (beam) pieces.push({ kind: 'girder', x0: Math.max(beam.from[0], xLo - 12), x1: Math.max(beam.to[0], xHi) + 8, y: beam.from[1] });
    const chute = shapes.find((s) => (s.piece === 'slope' || s.piece === 'ramp') && (/\bslide\b|chute/.test(String(s.is || '').toLowerCase()) || /playground slide/.test(said)) && Math.hypot(s.to[0] - s.from[0], s.to[1] - s.from[1]) < (/water|flume/.test(`${s.is || ''}`.toLowerCase()) ? 60 : 12.5));
    if (chute && !homely) { chute.id ??= 'slide'; const down = chute.to[1] < chute.from[1]; pieces.push({ kind: 'slide', id: chute.id, wet: /water|flume/.test(String(chute.is || '').toLowerCase()), top: down ? chute.from : chute.to, foot: down ? chute.to : chute.from }); }
    const sat = shapes.find((s) => s.piece === 'slope' || s.piece === 'hill' || s.piece === 'ramp'); if (sat && (chute || /\b(?:slides?|sliding|slid|sledges?|sledging|toboggan\w*|sleds?)\b/.test(said)) && !/\bski|snowboard|stand/.test(said)) for (const b of bodies) if (b.family === 'person' && !b.flight) b.sits = (Math.abs(sat.angle) * Math.PI) / 180;
    if (iced && !raised) pieces.push({ kind: 'iceTrack', x0: xLo - 60, x1: xHi + 60, y: 0 });
    // (winched up to a helicopter that is not one of the things that move: it hovers over them, its cable down to them)
    const lifted = /\bhelicopter|chopper\b/.test(said) && !bodies.some((b) => /helicopter|chopper/.test(b.noun)) && /\b(?:winch|lift|haul|hoist|lower|rescue|rais|pull)/.test(said) && bodies.find((b) => !b.flight && b.pos(b.t0).x === b.pos(b.tEnd).x && Math.abs(b.pos(b.tEnd).y - b.pos(b.t0).y) > 1);
    if (lifted) { const p = lifted.pos(lifted.t0), hi = Math.max(p.y, lifted.pos(lifted.tEnd).y) + 5; pieces.push({ kind: 'winch', key: lifted.key, y: hi }); part(p.x - 7.5, p.x + 4.5, p.y, hi + 4.2, -1, 1); }
    for (const b of bodies) if (b.towed) { pieces.push({ kind: 'tow', key: b.key, gap: 7 }); }
  }
  for (const s of supports) part(s.x - 1, s.x + 0.6, s.y, Math.max(s.top ?? s.y, s.y + (s.kind === 'thrower' ? 1.9 : 0)));
  for (const c of cranes) part(c.xm - c.counter - 1, c.pivot[0] + 1.5, c.yb, c.yTop + 5.5, c.zm - 2, 1);
  // (a pendulum is framed by the swing it makes — where its bob goes, as the engine has it — and its pivot, not by
  // everywhere a bob on that string could reach: so a 5 cm bob on a metre of string is a ball in the picture, not a dot)
  for (const l of links) if (l.pivot && (l.L <= 5 || l.tree)) {
    const held = bodies.filter((b) => (l.holds || []).includes(b.key));
    if (held.length) { let a = l.pivot[0], z = l.pivot[0], lo = l.pivot[1]; for (const b of held) for (let j = 0; j <= 120; j++) { const q = b.pos((tMax * j) / 120); a = Math.min(a, q.x); z = Math.max(z, q.x); lo = Math.min(lo, q.y); } const m = Math.max(0.05, l.L * 0.05); part(a - m, z + m, Math.max(groundY(l.pivot[0]), lo - m), l.pivot[1] + 0.12, -0.3, 0.3); }
    else part(l.pivot[0] - l.L * 0.9, l.pivot[0] + l.L * 0.9, groundY(l.pivot[0]), l.pivot[1] + 0.12, -0.3, 0.3);
  }
  const F = { x0: Math.min(...parts.map((q) => q.x0)), x1: Math.max(...parts.map((q) => q.x1)), y0: Math.min(...parts.map((q) => q.y0)), y1: Math.max(...parts.map((q) => q.y1)), z0: Math.min(...parts.map((q) => q.z0)), z1: Math.max(...parts.map((q) => q.z1)) };
  // (padded 15% every way)
  const fw = F.x1 - F.x0, fh = F.y1 - F.y0;
  F.x0 -= fw * 0.075; F.x1 += fw * 0.075; F.y0 = Math.max(F.y0 - fh * 0.075, hasWell ? -Infinity : Math.min(F.y0, groundY((F.x0 + F.x1) / 2))); F.y1 += fh * 0.075;
  // the stage's own box (the sun's reach, its shadows, the scale along the ground) holds all of it too
  box.xLo = Math.min(box.xLo, F.x0); box.xHi = Math.max(box.xHi, F.x1); box.yHi = Math.max(box.yHi, F.y1); if (!indoor) box.yLo = Math.max(0, Math.min(box.yLo, F.y0));

  // ── how it is looked at
  const carrier = riders.map((r) => bodies.find((b) => b.key === r.host)).find((b) => b && ['car', 'bus', 'lorry', 'train'].includes(b.family));
  const sub0 = bodies[0];
  const across = Math.max(...bodies.map((b) => { let lo = Infinity, hi = -Infinity; for (let j = 0; j <= 60; j++) { const z = b.pos((tMax * j) / 60).z; lo = Math.min(lo, z); hi = Math.max(hi, z); } return hi - lo; }));
  const inclines = shapes.filter((s) => s.piece === 'ramp' || s.piece === 'slope' || s.piece === 'hill');
  const kind = hasWell ? 'well' : air ? 'air' : grounded ? 'runway' : indoor ? 'lab' : cranes.length || (cliffCar && cliffCar.vPeak < 1e-3) ? 'coast' : carrier ? 'track' : (raised && !spot) || inclines.length ? 'side' : across > 0.1 * Math.max(fw, 1) ? 'three-quarter' : 'field';
  const sideways = carrier && across > 1;   // (thrown out of a side window: seen from a little ahead and above)
  const look0 = { well: [0, 1, 50, 0.8, 0.84], air: [14, 9, 40, 0.8, 0.8], runway: [24, 5, 40, 0.86, 0.8], lab: [14, 6, 35, 0.84, 0.84], coast: [14, 3, 46, 0.75, 0.82], track: sideways ? [24, 34, 38, 0.8, 0.8] : carrier?.family === 'lorry' ? [30, 7, 38, 0.8, 0.8] : [0, 5, 38, 0.8, 0.8], side: [0, 4, 40, 0.78, 0.8], 'three-quarter': [30, 20, 40, 0.75, 0.78], field: [12, 7, 40, 0.75, 0.8] }[kind];
  // (a workshop slope is looked down on, so the floor it stands on fills the picture and the bare wall above goes out of it)
  // (a leap onto a thing — a goat onto a bus — is seen from behind the one who leaps, three-quarter on: it is near and
  // large, and the thing it lands on runs away from it, whole, in perspective)
  const treed = links.some((l) => l.tree);
  const onto = kind === 'field' && STAND !== 'stand' && shapes.some((s) => s.piece === 'box' && s.length <= 20 && s.from[0] > sub0.pos(0).x + 0.5);
  const [yaw, pitch, fov, fillW, fillH] = bridgeAt ? [36, 9, 44, 0.72, 0.8] /* (a bridge across a river: seen from along the bank, its deck crosses the water on its piers rather than standing end-on as a column) */ : kind === 'coast' && cliffCar ? [16, 13, 46, 0.75, 0.82] : kind === 'coast' && cranes.length ? [8, 6, 46, 0.78, 0.82] :   /* (a crane's load seen square on: where it is let go, beyond the cliff's edge or not, is read true, not foreshortened against the clifftop behind it) */ kind === 'lab' && workshop ? [10, 24, 35, 0.96, 0.92] : kind === 'lab' && bench && bodies.every((b) => b.family === 'bob') ? [10, 13, 35, 0.98, 0.94] : onto ? [-34, 7, 40, 0.86, 0.84] : treed ? [8, 5, 38, 0.95, 0.96] : look0;
  // on level ground the picture is composed in thirds: the horizon on the upper third line, the ground the motion
  // stands on near the lower one, the camera a little above it (on a bank) — the trees fill the band between the two,
  // the undergrowth the strip in front (js/render/course3d.js dress), so no part of it is empty lawn or empty sky
  // (a throw out sideways is looked down on more: it lands on the road or its verge, and a crash barrier would hide it from low)
  const thirds = { field: [0.34, 0.7], track: sideways ? [0.1, 0.74] : [0.34, 0.68], 'three-quarter': [0.33, 0.72] }[kind];
  if (kind === 'lab') { F.z0 = Math.max(F.z0, -0.3); F.z1 = Math.min(F.z1, 0.3); }   // (a rig on a bench is thin: framed by its own depth)
  const floor = (x) => (indoor ? 0.3 : raised && !hasWell && !(cranes.length && waterLow) ? groundY(x) + Math.min(14, span * 0.05) * 0.5 + 1.6 : hasWell ? -Infinity : (tiny ? 0.04 : waterLow ? 3 : 1.2));
  const zMid = (F.z0 + F.z1) / 2;
  const trackW = carrier ? (carrier.family === 'train' ? 16 : carrier.family === 'car' ? 15 : 20) : 0;
  // a skier is small on a long run: the camera goes with them, side on, a frame of 26 m round them
  const skiing = kind === 'side' && sub0.family === 'skier' ? sub0 : null;
  // a frame that grows with the motion: it starts on what sets it going (a crane and what it holds, the head of a well
  // and the one leaning over it) and draws back as the thing goes, until all of it is in
  const grow = kind === 'coast' || kind === 'air';
  // a well: a frame of about 10 m that opens on its head, the one leaning over it and the stone, and follows the stone
  // down the shaft to the water — never the whole shaft at once, which would make all of it a thin line
  const wellS = shapes.find((s) => s.piece === 'well');
  const startBox = (() => {
    if (!grow) return null;
    const q = [];
    const add = (x0, x1, y0, y1, z0 = -1, z1 = 1) => q.push({ x0, x1, y0, y1, z0, z1 });
    for (const c of cranes) add(c.xm - c.counter - 1, c.pivot[0] + 1.5, c.yb, c.yTop + 5.5, c.zm - 2, 1);
    // (a plane opens at a third of the picture's width, the sky round it — not so close the camera is in its wing)
    for (const b of bodies) { const p0 = b.pos(0), r = b.family === 'plane' ? 70 : b.size?.r || 0.3; add(p0.x - r, p0.x + r, p0.y - (b.family === 'plane' ? 30 : r), p0.y + (b.family === 'plane' ? 22 : b.size?.top || 0.6)); }
    return q;
  })();
  const lead = 0.35;
  const least = Math.max(...bodies.map((b) => clamp((b.size?.r || 0.6) * 5, homely ? 5 : 7, 26)));   // (the least of the ground that is ever in the picture: m)
  const longRoom = homely && !sloped.length && fw > 8 && STAND !== 'stand';   // (along a corridor, an aisle, a lane)
  const goes = (b) => { let m = 0; for (let i = 1; i <= 24; i++) m = Math.max(m, Math.abs(b.pos(b.t0 + ((b.tEnd - b.t0) * i) / 24).x - b.pos(b.t0).x)); return m; };   // (the farthest it gets from where it set out: there and back is a long run too)
  const running = (kind === 'field' || longRoom) && !tiny && !saucer && (!spot || pool) && bodies.some((b) => goes(b) > 1) && bodies.every((b) => b.drives || goes(b) < 1e-6) && fw > least * 1.7 ? least : 0;
  // (a long way down a hill, or up one, on wheels or on foot: the camera goes along with whoever it is)
  const wheeled = (b) => ['car', 'bus', 'lorry', 'motorbike'].includes(b.family) || /\b(van|car|lorry|truck|bus|taxi|tractor|cart|trolley|bicycle|cyclist|scooter|skateboard)\b/i.test(b.noun || '');
  const shallow = inclines.length > 0 && inclines.every((q) => Math.abs(q.to[1] - q.from[1]) < 0.22 * Math.abs(q.to[0] - q.from[0]));   // (a long gentle slope is a sliver, all of it at once)
  const downhill = (kind === 'side' || homely) && !skiing && !standsUp && !links.length && bodies.length === 1 && fw > (shallow ? 13 : 32) && inclines.length && inclines.every((s) => s.piece !== 'ramp') && bodies[0].segs.every((q) => q.kind !== 'fly' || q.t1 - q.t0 < 1) && /^(ground|slope|hill)$/.test([...new Set(shapes.map((q) => q.piece))].find((q) => !/^(ground|slope|hill)$/.test(q)) || 'ground') ? clamp((bodies[0].size?.r ?? 0.6) * 6.5, shallow ? 6.5 : 11, 34) : 0;
  // (level flight and nothing else: the camera flies alongside)
  const cruise = air && bodies.length === 1 && shapes.every((q) => ['ground', 'water'].includes(q.piece)) && bodies[0].segs.every((q) => q.kind === 'drive') && [0.25, 0.5, 1].every((u) => Math.abs(bodies[0].pos(tMax * u).y - bodies[0].pos(0).y) < 0.5) && goes(bodies[0]) > 60 ? bodies[0] : null;
  const frameAt = (t) => {
    if (!grow) return F;
    if (cruise) { const p = cruise.pos(clamp(t, 0, tMax)), W = 110; return { ...F, x0: p.x - W * 0.46, x1: p.x + W * 0.54, y0: p.y - W * 0.3, y1: p.y + W * 0.3 }; }
    const q = [...startBox];
    for (const b of bodies) { const n = 24, t1 = Math.min(t + lead, b.tEnd), r = b.family === 'plane' ? 22 : 1; for (let j = 0; j <= n; j++) { const p = b.pos(b.t0 + ((t1 - b.t0) * j) / n); q.push({ x0: p.x - r, x1: p.x + r, y0: p.y - 1.5, y1: p.y + r, z0: -1, z1: 1 }); } }
    for (const e of landing) if (e.t <= t + lead) q.push({ x0: e.p[0] - 3, x1: e.p[0] + 3, y0: e.p[1] - (hasWell ? 1.5 : 1), y1: e.p[1] + 1, z0: -1, z1: 1 });
    const B = { x0: Math.min(...q.map((r) => r.x0)), x1: Math.max(...q.map((r) => r.x1)), y0: Math.min(...q.map((r) => r.y0)), y1: Math.max(...q.map((r) => r.y1)), z0: Math.min(...q.map((r) => r.z0)), z1: Math.max(...q.map((r) => r.z1)) };
    if ((!soars || bodies[0].family === 'skydiver') && !tiny) { const T0 = bodies.length === 1 ? (bodies[0].family === 'skydiver' ? 2 * (bodies[0].vscale || 1) : bodies[0].size?.top || 0) * (bodies[0].vscaleAt && !bodies[0].vscale ? bodies[0].vscaleAt(t) : 1) : 0, dw = Math.max(9, T0 * 2.6) - (B.x1 - B.x0), dh = Math.max(5.5, T0 * 2) - (B.y1 - B.y0); if (dw > 0) { B.x0 -= dw / 2; B.x1 += dw / 2; } if (dh > 0) { B.y0 -= dh * 0.4; B.y1 += dh * 0.6; } }   // (never so close on it that it is only a pair of boots)
    const w = B.x1 - B.x0, h = B.y1 - B.y0; if (soars) B.y1 += Math.max(h, w * 0.6) * 0.17;   // (room for what it is, drawn over the point it has got to)
    return { ...B, x0: B.x0 - w * 0.075, x1: B.x1 + w * 0.075, y0: B.y0 - h * 0.075, y1: B.y1 + h * 0.075 };
  };
  // (set off by somebody, or by something, a long way: the picture opens close on them — the bow drawn, the bat coming
  // round — and draws back with what they sent off until all of it is in)
  const shot = pieces.find((q) => q.kind === 'launcher' || q.kind === 'struck'), sent = shot && bodies.find((b) => b.key === shot.key);
  const opening = kind === 'field' && !tiny && sent && bodies.length === 1 && !(raised && !spot) && Math.max(fw, 1.6 * fh) > 7 * (shot.k || 1) ? (() => {
    const p0 = sent.pos(sent.t0), way = Math.sign(sent.vel(sent.t0 + 1e-3).x) || 1, H = 1.9 * (shot.k || 1), base = groundY(p0.x), N = 48;
    return (t) => {
      const t1 = Math.max(t, sent.t0) + Math.min(0.22, 0.03 + Math.max(0, t - sent.t0) * 0.5); let lo = Infinity, hi = -Infinity, top = p0.y;
      for (let j = 0; j <= N; j++) { const p = sent.pos(sent.t0 + ((t1 - sent.t0) * j) / N); lo = Math.min(lo, p.x); hi = Math.max(hi, p.x); top = Math.max(top, p.y); }
      const w = hi - lo, x0 = way > 0 ? lo - 1.5 * (shot.k || 1) - w * 0.05 : lo - 0.8 - w * 0.09, x1 = way > 0 ? hi + 0.8 + w * 0.09 : hi + 1.5 * (shot.k || 1) + w * 0.05;
      return { ...F, x0: Math.max(F.x0, x0), x1: Math.min(F.x1, x1), y0: Math.min(base, Math.max(F.y0, base - 0.1)), y1: Math.min(F.y1, Math.max(base + H, top + 0.5 + (top - base) * 0.08)) };
    };
  })() : null;
  // (two on one road are both in the picture up to so far apart, drawn as large as that picture needs; farther than that, the first alone until the other comes into sight)
  const RUN_FAR = 1600, apart = (t) => { const xs = bodies.map((q) => q.pos(clamp(t, 0, tMax)).x), d = Math.max(...xs) - Math.min(...xs), near = 1 - smooth(RUN_FAR, RUN_FAR * 1.8, d); return Math.max((d * near + running * 1.24 * (1 - near)) * 1.12, running); };
  const place = ({ aspect = 1.6, t = 0, whole = false } = {}) => {
    let B = frameAt(clamp(t, 0, tMax));
    if (kind === 'well' && wellS) {
      const lip = wellS.from[1], yW = lip - wellS.depth, xc = wellS.from[0] + wellS.width / 2, land = landing.find((e) => e.body === sub0.key);
      // (7 m of picture: at the start the head, the one at it and the stone in his hand, large; then down with the stone)
      const tl = land ? land.t : tMax, p = sub0.pos(Math.min(t, tl)), q = sub0.pos(Math.min(t + 0.25, tl)), Hf = 6.5;
      // (two frames, cut between: on the head with the eye above the ground, then in the shaft with the ground's lip
      // just out of the top — between them the eye would be under the ground and looking up at the underside of it)
      // (in the shaft the frame is closer — 4.4 m of it — so the stone is a stone and not a speck)
      const inShaft = p.y <= lip - 2.3, Hs = inShaft ? 4.4 : Hf, half = inShaft ? 2.2 : 3.2;
      let y1 = !inShaft ? lip + 4.1 : Math.min(lip - 1.5, Math.max(p.y + 1.2, q.y + 2.2)), y0 = y1 - Hs;
      if (y0 < yW - 1.2) { y0 = yW - 1.2; y1 = y0 + Hs; }
      B = { x0: xc - half, x1: xc + half, y0, y1, z0: -1, z1: 1 };
    }
    // (a load on a crane is framed by its swing and the jib over it — the car large, the mast running out of the
    // picture — and once it is let go the frame goes down with it, the cliff face beside it, to the water)
    if (kind === 'coast' && cranes.length) {
      const cr = cranes[0], hold = bodies.find((b) => b.segs.some((g) => g.kind === 'swing')) || sub0, fs = hold.segs.find((g) => g.kind === 'fly'), tr = fs ? fs.t0 : tMax;
      const sw = []; for (let j = 0; j <= 24; j++) sw.push(hold.pos(hold.t0 + ((tr - hold.t0) * j) / 24));
      const xs = sw.map((p) => p.x), ys = sw.map((p) => p.y), S = { x0: Math.min(cr.xm - 2, Math.min(...xs) - 8), x1: Math.max(...xs) + 8, y0: Math.min(cr.yb - 14, Math.min(...ys) - 6), y1: Math.max(cr.pivot[1], ...ys) + 3, z0: -2, z1: 2 };
      if (t <= tr) B = S;
      else {
        const te = hold.tEnd, p = hold.pos(Math.min(t, te)), q2 = hold.pos(Math.min(t + 0.4, te)), k0 = clamp((t - tr) / 0.9, 0, 1), k = k0 * k0 * (3 - 2 * k0);
        const D = { x0: Math.min(p.x, q2.x) - 9, x1: Math.max(p.x, q2.x) + 9, y0: Math.min(p.y, q2.y) - 6, y1: Math.max(p.y, q2.y) + 5, z0: -1, z1: 1 };
        B = Object.fromEntries(Object.keys(S).map((n) => [n, S[n] + (D[n] - S[n]) * k]));
      }
    }
    // (a train is framed whole from the near end of the wagon its rider is on to the locomotive's nose — js/render/course3d.js
    // kitTrain: the wagon 5.3 m, the shunter 7.6 m ahead of it — with the wagon behind running out of the picture)
    if (kind === 'track') { const px = carrier.pos(Math.min(t, run.end)).x, cx = px + (carrier.family === 'train' ? 0.5 : 2); B = carrier.family === 'train' ? { ...F, x0: px - 3.6, x1: px + 11.2 } : { ...F, x0: cx - trackW / 2, x1: cx + trackW / 2 };
      // (and drawn back to where what is thrown was let go, once it is, so its whole path over the ground is in the picture — up to 26 m more)
      const rel = bodies.filter((b) => b !== carrier).flatMap((b) => b.segs.filter((s) => s.kind === 'fly' && s.t0 <= t + lead).map((s) => b.pos(s.t0).x));
      if (rel.length) B.x0 = Math.min(B.x0, Math.max(Math.min(...rel) - 1.5, B.x0 - 26)); }
    if (kind === 'runway') {
      // (a plane landing or taking off is followed along the runway, a little ahead of where it is, side on and a little
      // behind: about twice its length of picture, so it is large, with the ground under it — and on the approach the
      // ground it is coming down to, so its height reads)
      // (a light aircraft is a fifth of an airliner's length: its frame is that much closer)
      const kk = grounded.light ? 0.3 : 1, tl = Math.min(t, run.end), q = grounded.pos(tl), q2 = grounded.pos(Math.min(t + (grounded.light ? 0.2 : 0.8), run.end)), cx = (q.x + q2.x) / 2 + 8 * kk;   // (a light aircraft's frame is small: led less, or it runs off the side of it)
      // (the ground under it in the picture only while it is low: once it has climbed past that, the frame goes up with it)
      const hy0 = Math.max(q.y, q2.y), cap = 50 * kk + 10, hy = Math.min(hy0, cap), lo = Math.max(0, hy0 - cap);
      B = { x0: cx - 46 * kk - hy * 0.6, x1: cx + 40 * kk + hy * 0.3, y0: lo, y1: lo + hy + 15 * kk, z0: -20 * kk, z1: 20 * kk };
      // (high on the approach the camera comes round behind it, so the runway it is coming down to lies ahead of it in
      // the picture; as it comes down it swings out to the side, and it rolls out side on)
      const u = clamp(hy / cap, 0, 1);
      // (and what is ahead of it, down to the runway — on the way down; one climbing away is kept close, ahead of it a little)
      const vy0 = grounded.vel(tl).y; B.x1 += hy * (vy0 < -0.05 ? 3 : 0.4);
      if (vy0 >= -0.05 && grounded.light && hy0 > 6) { B.x0 += hy * 0.4; B.y0 = hy0 - 10; B.y1 = hy0 + 8; }   // (climbing: the plane in the middle, the ground going away under it)
      const side = fit(B, { yaw: yaw - 62 * u, pitch: pitch + 4 * u, fov, aspect, fillW, fillH, z: 0 });
      // (high on a landing approach: from behind and above it, over its shoulder, looking on down the approach — the plane
      // large in front, the runway and its lights ahead of it; it eases into the side-on view as it comes down)
      const v = grounded.vel(tl), landing = v.y < -0.05 && !grounded.light, w = landing ? clamp((u - 0.04) / 0.4, 0, 1) : 0;
      if (w > 0) {
        // (blended about the plane, not across the airfield: the offsets from it are eased, so it stays in the picture throughout)
        const Q = [q.x, q.y, q.z], pos = [-75, 18, 13], look = [240, Math.max(0, q.y - 40) - q.y, 0], k = w * w * (3 - 2 * w);
        const P2 = side.pos.map((a, i) => Q[i] + (a - Q[i]) + (pos[i] - (a - Q[i])) * k), L2 = side.look.map((a, i) => Q[i] + (a - Q[i]) + (look[i] - (a - Q[i])) * k);
        // (and never looking so far ahead that the plane leaves the picture: the look is drawn towards it until it is
        // within 16° of the middle)
        const at = [q.x, q.y + 2, q.z], off = (L) => { const d = L.map((a, i) => a - P2[i]), e = at.map((a, i) => a - P2[i]); return Math.acos(clamp(d.reduce((m, a, i) => m + a * e[i], 0) / Math.hypot(...d) / Math.hypot(...e), -1, 1)) / RAD; };
        let L3 = L2;
        if (off(L2) > 16) { let lo = 0, hi = 1; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (off(L2.map((a, j) => a + (at[j] - a) * m)) > 16) lo = m; else hi = m; } L3 = L2.map((a, j) => a + (at[j] - a) * hi); }
        return { ...side, pos: P2, look: L3, r: Math.hypot(P2[0] - L3[0], P2[1] - L3[1], P2[2] - L3[2]), floor: () => 1.2, far: 5000 };
      }
      return { ...side, floor: () => 1.2, far: 5000 };
    }
    // (straight up, or nearly: the picture starts close on where it is let go and draws back as it climbs, so who throws it
    // is seen before the height is)
    if (kind === 'field' && !tiny && !saucer && !pieces.some((q) => q.kind === 'winch') && fh > 6 && fh > 1.2 * fw) {
      let hi = 0; for (let j = 0; j <= 40; j++) for (const b of bodies) hi = Math.max(hi, b.pos(Math.min(b.tEnd, b.t0 + (Math.min(t + 0.35, tMax) * j) / 40)).y);
      B = { ...B, y1: clamp(hi + 1 + (F.y1 - F.y0) * 0.06, Math.min(F.y1, F.y0 + 3.4), F.y1) };
    }
    if (opening) B = opening(t);
    // (a long run along the level — a chase, a car getting up to speed: the camera goes along with whoever is moving, close
    // enough to see them, drawing in as one catches the other; the scale along the ground goes past under them)
    if (running) {
      const at1 = clamp(t, 0, tMax), xs = bodies.flatMap((b) => { const r = b.size?.r || 0.6; return [at1, Math.min(at1 + 0.3, tMax)].flatMap((q) => { const xn = b.pos(at1).x, x = xn + clamp(b.pos(q).x - xn, -0.16 * running, 0.16 * running); return [x - r, x + r]; }); }), lo1 = Math.min(...xs), hi1 = Math.max(...xs), x0 = bodies[0].pos(at1).x, r0 = running * 0.62, near = 1 - smooth(RUN_FAR, RUN_FAR * 1.8, hi1 - lo1), lo = near >= 1 ? lo1 : (x0 - r0) * (1 - near) + lo1 * near, hi = near >= 1 ? hi1 : (x0 + r0) * (1 - near) + hi1 * near,   // (two trains kilometres apart: with the first, until the other comes into sight)
        w = Math.max((hi - lo) * 1.12, running), m = (lo + hi) / 2 + w * 0.06, h = Math.max(...bodies.map((b) => (b.size?.top || 1.8) * (b.vscaleAt?.(at1) ?? 1)));
      B = { ...B, x0: m - w / 2, x1: m + w / 2, y0: F.y0, y1: F.y0 + h * 1.15 };
    }
    if (downhill) { const q = bodies[0].pos(clamp(t, 0, tMax)), q2 = bodies[0].pos(clamp(t + 0.4, 0, tMax)), m = (q.x + q2.x) / 2 + downhill * 0.08, a = m - downhill / 2, z = m + downhill / 2, gs = [a, m, z].map((x) => groundY(x)); B = { ...B, x0: a, x1: z, y0: Math.min(...gs), y1: Math.max(q.y + (bodies[0].size?.top || 1.8) * 1.3, ...gs) }; }
    if (skiing) {
      // (smoothly: where it will be a little later counts as much as where it is, so the camera leads)
      const q = skiing.pos(Math.min(t, run.end)), q2 = skiing.pos(Math.min(t + 0.4, run.end)), cx = (q.x + q2.x) / 2, cy = (q.y + q2.y) / 2;
      const near = !skiing.segs.some((sg) => sg.kind === 'fly') && box.xHi - box.xLo < 26 ? 0.62 : 1;   // (on a short slope, with no jump to come: closer in, so her forces can be read)
      B = { ...F, x0: cx - 8.5 * near, x1: cx + 8.5 * near, y0: cy - 3.4 * near, y1: cy + 5.6 * near };   // (the run low in the picture: the forest and the peaks over it, not an empty slope under it)
      // (and drawn back as she flies, so the lip she left stays in the picture with her, and the landing joins them)
      const fs = skiing.segs.find((sg) => sg.kind === 'fly'), lip = skiing.pos(fs ? fs.t0 : skiing.t0);
      if (!fs || t >= fs.t0) { B.x0 = Math.min(B.x0, lip.x - 3); B.x1 = Math.max(B.x1, q2.x + 4); B.y0 = Math.min(B.y0, q2.y - 3); B.y1 = Math.max(B.y1, lip.y + 4); }
      // (but on a long jump not so far back that she is a speck: at most 30 m of it, the lip let go out of the picture,
      // the frame going on down the hill with her)
      if (B.x1 - B.x0 > 30) { B.x0 = B.x1 - 30; B.y1 = Math.min(B.y1, Math.max(q.y, q2.y) + 12); }
      // (and as she comes down to land, out again to the whole jump: the lip and its angles, the arc, where she lands —
      // the picture the film ends and holds on — when the whole of it is a jump, not a flight)
      if (fs) {
        const tl = isFinite(fs.t1) ? fs.t1 : run.end, u = smooth(fs.t0 + (tl - fs.t0) * 0.6, tl, t);
        if (u > 0) {
          const L = skiing.pos(tl), W = { x0: lip.x - 5, x1: L.x + 6, y0: Math.min(L.y, lip.y) - 3, y1: Math.max(lip.y, ...[0.25, 0.5].map((k) => skiing.pos(fs.t0 + (tl - fs.t0) * k).y)) + 6 };
          if (W.x1 - W.x0 <= 50) for (const k of ['x0', 'x1', 'y0', 'y1']) B[k] += (W[k] - B[k]) * u;   // (a ski jumper's 100 m flight stays followed: the whole of it would make her a speck)
        }
      }
    }
    if (!whole) for (const q of closer) { const u = smooth(q.t - 0.3, q.t + 0.3, t) * 0.9; if (u > 0) { B = { ...B }; for (const k of ['x0', 'x1', 'y0', 'y1']) B[k] += ((q.box || q)[k] - B[k]) * u; } }
    if (longRoom) return { ...fitThirds(B, { yaw: 10, fov, aspect, fillW, fillH, z: zMid, horizon: 0.36, foot: 0.72, y0: 0 }), floor, far: 6000 };
    const c = thirds && !treed && (!raised || spot) ? fitThirds(B, { yaw, fov, aspect, fillW, fillH, z: zMid, horizon: thirds[0], foot: thirds[1], y0: STAND === 'stand' ? Math.min(groundY((B.x0 + B.x1) / 2), groundY(B.x1)) : groundY((B.x0 + B.x1) / 2) })   // (never the top of what it is thrown from)
      : fit(B, { yaw, pitch, fov, aspect, fillW, fillH, z: zMid });
    return { ...c, floor: (x) => floor(x), far: Math.max(6000, c.r * 40) };
  };
  const ref = place({ aspect: 1.6, t: tMax, whole: true }), farthest = running ? Math.max(...[0, 0.1, 0.25, 0.5, 0.75, 1].map((u) => place({ aspect: 1.6, t: tMax * u }).r)) : cruise ? ref.r * 4.5 : ref.r;   // (the haze begins behind them where the camera stands farthest back, not where the run ends)
  const frameH = 2 * ref.r * Math.tan((fov * RAD) / 2);

  // the subject never smaller than about 4% of the picture's height: a ball, a stone, a parcel drawn larger than
  // life up to a point, and a ring round it beyond that (scene.over)
  // (what goes down a made slope is what the question is about: drawn about a tenth of the picture high, as a plain block or not)
  const onSlope = (b) => shapes.some((s) => (s.piece === 'ramp' || s.piece === 'slope') && s.to && Math.hypot(s.to[0] - s.from[0], s.to[1] - s.from[1]) < SHORT && [0, 0.15, 0.4, 0.7].some((u) => { const p = b.pos(b.t0 + (tMax - b.t0) * u), w = (p.x - s.from[0]) / ((s.to[0] - s.from[0]) || 1); return w >= -0.02 && w <= 1.02 && Math.abs(p.y - (s.from[1] + w * (s.to[1] - s.from[1]))) < 0.05; }));
  const wellW = shapes.find((s) => s.piece === 'well')?.width;
  for (const b of bodies) if (b.ballR) {
    const want = frameH * (wellW ? 0.03 : onSlope(b) ? 0.036 : bodies.length === 1 && !b.flight && bw > 2 && kind !== 'track' ? 0.045 : 0.02);   // (a stone down a well a little larger: it is seen against the shaft)
    let r = b.family === 'bob' ? b.ballR : clamp(want, b.ballR, b.ballR * (b === bodies[0] ? (bodies.length === 1 && !b.flight && b.ballR < 0.02 ? 14 : 8) : 4));
    if (wellW) r = Math.min(r, wellW * 0.3, 0.09);   // (a stone in the hand is fist-sized: no bigger than his head)
    if (kind === 'track' && !onSlope(b)) r = Math.min(r, 0.16);
    if (cliffCar) r = Math.min(r, b.ballR * 1.25);   // (the frame opens close on the car: a ball by it its own size, near enough — not a football as big as the driver)
    if (panes.some((q) => q.swung && q.by === b.key)) { r = 0.8; b.swung = true; }  // (a wrecking ball against its wall: near its own size)
    b.size = { lift: r, r, top: 2 * r }; delete b.ballR;
  }
  // (a plane seen from far enough off to take in its drop is drawn larger than life too, up to a point: a twentieth of the width)
  for (const b of bodies) if (b.family === 'plane' && b !== grounded) { b.drawScale = clamp((frameH * 1.6 * 0.08) / 17, 2.2, 9); b.size = { ...b.size, top: 4.4 * b.drawScale }; }   // (its name over it as it is drawn, not on its side)
  // (one on the runway is an airliner at its own size, 37.6 m long, its name over its fin)
  if (grounded) { const light = /propell?er|light|cessna|prop\b|small|glider|trainer/.test(grounded.noun.toLowerCase()); grounded.size = light ? { lift: 3.2, r: 5, top: 3 } : { lift: 7, r: 19, top: 12.5 }; grounded.airliner = true; grounded.light = light; }
  // (in a long run what is far off is drawn larger than life, to three times, and comes down to its own size as the frame draws in)
  if (running) for (const b of bodies) if (['object', 'creature', 'person'].includes(b.family) && !b.rider) { const long = b.family === 'creature' ? (creatureOf(b.noun) || creatureOf('goat')).long : b.family === 'object' && b.obj?.size[0] < 0.7 ? b.obj.size[0] : 9, wee = long < 0.7,   /* (a puck, a curling stone, a toy car: small enough to be lost on a long run) */ len = wee ? long : Math.max(0.4, b.family === 'person' ? 1.2 : (b.obj ? b.obj.size[0] : (b.size?.r || 0.6) * 1.4)); b.vscale = 1; b.vscaleAt = (t) => { const w = apart(t); return clamp((w * (b.family === 'object' ? 0.075 : long < 0.2 ? 0.06 : 0.075)) / len, 1, wee ? (b.family === 'object' ? 45 : bodies.length > 1 ? 34 : 14) : bodies.length > 1 ? 34 : 3); }; }
  // (cars a long way apart on one road: larger than life while the frame is wide, their own size once they are close)
  if (running) for (const b of bodies) if (['car', 'lorry', 'bus', 'motorbike', 'train', 'boat'].includes(b.family) && bodies.length > 1 && !bodies.some((q) => q.rides)) { const long = 2 * (b.size?.r || 2.3); b.vscaleAt = (t) => { const w = apart(t); return clamp((w * 0.13) / long, 1, 60); }; }
  const sub = bodies[0];
  // (a motorbike over a canyon, seen whole: it grows to be seen as it goes out over the gap)
  for (const b of bodies) if (b.family === 'motorbike' && b.flight && !b.vscaleAt && bodies.length === 1) { const f0 = b.segs?.find((sg) => sg.kind === 'fly')?.t0 ?? b.t0 ?? 0, k = clamp((frameH * 0.12) / 2.1, 1, 3.2); if (k > 1.05) b.vscaleAt = (t) => { const q = clamp((t - f0) / 0.5, 0, 1); return 1 + (k - 1) * q * q * (3 - 2 * q); }; }
  // (a skier, as the frame draws back to take in the lip and the landing, drawn larger than life with it — to twice — so she is still seen)
  if (skiing) { const fs = skiing.segs.find((sg) => sg.kind === 'fly'), lip = skiing.pos(fs ? fs.t0 : skiing.t0); skiing.vscaleAt = (t) => { const q = skiing.pos(Math.min(t + 0.4, run.end)); return clamp((q.x + 4 - (lip.x - 3)) / 20, 1, 2); }; }
  // (an ordinary thing out in the open, seen from far off, is drawn larger than life as far as it must be to be seen; in a room it is its own size, near enough)
  // (one going up out of sight grows with the picture it is in, and is its own size on the ground)
  if (soars && bodies[0].family === 'object') { const b = bodies[0], big = Math.max(...b.obj.size); b.vscaleAt = (t) => { const B = frameAt(clamp(t, 0, tMax)); return clamp((0.15 * Math.max(B.y1 - B.y0, (B.x1 - B.x0) * 0.6)) / big, 1, 160); }; }
  // (something let go at the masthead: the boat is as tall as the question's mast)
  for (const t of S.things || []) if (t.start?.spot === 'mast' && t.start.height > 0) { const b = bodies.find((q) => q.id === t.start.in || q.key === t.start.in); if (b?.obj) { const k = t.start.height / (b.obj.size[1] - 0.45); b.vscaleAt = () => k; b.size = { lift: b.size.lift * k, r: b.size.r * k, top: b.size.top * k }; } }
  for (const b of bodies) if (b.family === 'object' && !b.vscaleAt) { const big = Math.max(...b.obj.size), k = clamp((frameH * (/paper (?:aero|air)?plane|paper dart/.test(b.noun) ? 0.13 : homely ? (bodies.length === 1 && !b.flight && big < 0.3 && bw > 4 ? 0.13 : 0.075) : OTHER_CRAFT.test(b.noun) ? 0.17 : b.carrier ? (/^flying (?!hero)/.test(String(b.bird || '')) ? 0.2 : 0.14) : onSlope(b) ? 0.13 : b.flight ? 0.09 : bodies.length === 1 && (big < 0.7 || spot === 'space') ? 0.15 : 0.06)) / big, 1, homely ? (/paper (?:aero|air)?plane|paper dart/.test(b.noun) ? 3 : bodies.length === 1 && !b.flight && big < 0.3 && bw > 4 ? 7 : big < 0.12 ? 3.2 : big < 0.23 ? 2.4 : 1.7) : big < 0.02 || (bodies.length === 1 && !b.flight && !onSlope(b) && big < 0.12) ? (/puck/.test(b.noun || '') ? 80 : 40) : b.flight && big < 0.6 && frameH > 45 && shapes.every((q) => ['ground', 'water'].includes(q.piece)) ? 30 : soars ? 120 : 14); b.vscale = k; b.size = { lift: b.size.lift * k, r: b.size.r * k, top: b.size.top * k }; }
  // (a block on its own: never under a sixteenth of the picture's height)
  if (sub.family === 'block' && bodies.length === 1) { const k = clamp((frameH * (onSlope(sub) ? 0.065 : 0.05)) / sub.side, 1, onSlope(sub) ? (indoor ? 1.5 : 3) : 1.8);   /* (big enough to read, never a crate wider than the slope's own track) */ sub.side *= k; sub.size = { lift: sub.size.lift * k, r: sub.size.r * k, top: sub.size.top * k }; }
  // (an animal in a wide picture, bigger than life, as the small things are)
  for (const b of bodies) if (b.family === 'creature' && !b.vscaleAt) { const k = clamp((frameH * (b.size.top < 0.2 ? 0.05 : b.by ? 0.115 : 0.075)) / b.size.top, 1, b.size.top < 0.2 ? 14 : b.by ? 5.5 : b.flight ? 3.2 : 3.5); if (k > 1.02) { b.vscale = k; b.vscaleAt = () => k; b.size = { lift: b.size.lift * k, r: b.size.r * k, top: b.size.top * k }; } }
  // (and somebody flung a long way: seen from far off, to twice their size)
  for (const b of bodies) if (b.family === 'person' && (b.flight || pieces.some((q) => q.kind === 'winch' && q.key === b.key)) && !b.vscaleAt && !b.swims) { const S0 = b.size || { lift: 0.9, r: 0.4, top: 1.8 }, k = clamp((frameH * (b.flight ? 0.125 : 0.085)) / S0.top, 1, b.flight && frameH > 25 && shapes.every((q) => ['ground', 'water'].includes(q.piece)) ? 4.5 : b.by ? 2.4 : 1.8); if (k > 1.02) { b.vscale = k; b.vscaleAt = () => k; b.size = { lift: S0.lift * k, r: S0.r * k, top: S0.top * k }; } }
  // (someone under a parachute, seen from far enough off to take in the whole way down: larger than life, the canopy with them)
  for (const b of bodies) if (b.family === 'skydiver') { b.bare = !/para(?:chut|troop)|canopy/i.test(String(title)) || /\b(?:before|without|unopened|has(?: not|n['’]t) (?:yet )?opened)\b/i.test(String(title)) && !b.segs.some((q) => q.kind === 'drive' && q.t0 > b.t0 + 1e-6); const k = clamp((frameH * (b.bare ? 0.17 : 0.2)) / (b.bare ? 2.4 : 8.2), 1, b.bare ? 12 : 9); b.vscale = k; b.vscaleAt = () => k; b.size = b.bare && !b.segs.some((q) => q.kind === 'drive' && q.t0 > b.t0 + 1e-6) ? { lift: 0.55 * k, r: 0.6 * k, top: 1.0 * k } : { lift: k, r: 0.6 * k, top: (!b.bare && b.segs.some((q) => q.kind === 'drive') ? 8.6 : 2) * k }; }
  // (and while the picture is still close on whoever sent it off, what they sent is its own size, near enough: it grows as the picture draws back)
  if (opening && sent.size) { const full = sent.family === 'plank' ? clamp((frameH * (sent.long.round && sent.long.L > 1.8 ? 0.26 : 0.12)) / sent.long.L, 1.8, 6) : sent.vscale || 1, h1 = frameH, at = (t) => { const c = place({ aspect: 1.6, t }); return clamp((2 * c.r * Math.tan((fov * RAD) / 2)) / h1, 0, 1); }; let memo = [-1, 1];
    const part1 = (t) => { if (memo[0] !== t) memo = [t, at(t)]; return memo[1]; };
    if (sent.sprite && sent.sprite !== 'none') { const real = Math.min(sent.size.r, shot.which === 'sling' ? 0.03 : /rifle|pistol|spring|blowpipe/.test(shot.which || '') ? 0.02 : 0.11); sent.sizeAt = (t) => Math.max(real, sent.size.r * part1(t)); } else if (['object', 'plank'].includes(sent.family) && !sent.vscaleAt) sent.vscaleAt = (t) => Math.max(1, full * part1(t)); }
  if (sub.family === 'parcel') sub.vscale = clamp((frameH * 0.04) / (sub.side * 0.65), 1, 6);
  if (sub.family === 'plank') sub.vscale = clamp((frameH * 0.12) / sub.long.L, 1.8, 6);   // (a board drawn half as big again at least: it is thin, and seen edge on)

  // (two that collide are drawn side by side, touching when they do: js/scene/beside.js)
  { const half = (b) => (b.vscale || 1) * ({ car: 2.1, bus: 6, lorry: 5, motorbike: 1.05, person: 0.3 }[b.family] ?? (b.family === 'object' && b.obj ? b.obj.size[0] / 2 : b.family === 'creature' ? (creatureOf(b.noun)?.long || 1) * 0.5 : b.family === 'block' ? b.side / 2 / (b.vscale || 1) : (b.size?.r || 0.1) / (b.vscale || 1)));
    const by = Object.fromEntries(bodies.map((b) => [b.key, b])), off = besideOf(run, (id) => (!by[id] || ['train', 'plane', 'bob'].includes(by[id].family) ? null : half(by[id]))), t0 = Math.min(...run.events.filter((e) => e.kind === 'collides').map((e) => e.t));
    // (a block's point is its front face, not its middle)
    for (const [id, d] of Object.entries(off)) by[id].aside = d + (by[id].family === 'block' ? (by[id].face(Math.max(0, t0 - 0.02)).dir < 0 ? -1 : 1) * half(by[id]) : 0); }

  // the road, the motorway or the runway, as the set has it: every number its own (js/render/course3d.js builds it)
  function roadPlan() {
    const R = { x0: box.xLo - span * 3 - 200, x1: box.xHi + span * 3 + 200, kind: wayKind };
    if (wayKind === 'motorway') {
      const h = piece('highway') || {};
      R.hw = { lanes: h.lanes ?? 3, laneWidth: h.laneWidth ?? 3.65, centralBarrier: h.centralBarrier ?? true, hardShoulder: h.hardShoulder ?? true, crashBarrier: h.crashBarrier ?? true, signs: h.signs ?? true, lighting: h.lighting ?? true, traffic: h.traffic || 'light' };
      R.z = 0;
    } else if (wayKind === 'runway') {
      const r = piece('runway') || {}, pl = grounded || bodies.find((b) => b.family === 'plane');
      R.rw = { width: r.width ?? 45, length: r.length ?? 2500, markings: r.markings || 'full', lights: r.lights ?? true, taxiway: r.taxiway ?? true, terminal: r.terminal ?? true, windsock: r.windsock ?? true };
      // the threshold: where a landing touches down is the aiming point, 300 m in (less on a short one); a take-off starts a little way in
      const td = pl && run.events.find((e) => e.body === pl.key && e.kind === 'lands' && fin(e.t));
      const p0 = pl?.pos(pl.t0), inn = Math.min(300, R.rw.length * 0.15);
      R.th = td ? td.p[0] - inn : p0 && p0.y < 1.5 ? p0.x - Math.min(150, R.rw.length * 0.08) : box.xLo - 50;
      R.z = 0; R.x0 = R.th - 1200; R.x1 = R.th + R.rw.length + 400;
    } else {
      const r = piece(wayKind === 'street' ? 'street' : 'road') || piece('road') || {};
      const W = r.width ?? (wayKind === 'street' ? 6.5 : 7.3), n = Math.max(1, Math.round(r.lanes ?? (W < 5 ? 1 : 2))), w = W / n;
      // (Britain: driven on the left — going along +x the left is −z, so the vehicle's lane, on z = 0, is the far one of
      // the road's from the camera, and the road's middle on its near side)
      // (and going along −x its left is +z: the road's middle on the far side of it, the vehicle in the near lane)
      const drv = bodies.find((b) => b.drives), back = drv && drv.vel(drv.t0 + 0.01).x < -1e-6;
      R.W = W; R.lanes = n; R.z = n > 1 ? (back ? -1 : 1) * (W - w) / 2 : 0;
      for (const k of ['surface', 'markings', 'kerb', 'pavement', 'verge', 'lamps']) R[k] = r[k];
      // (a single-track lane — one lane, under 4.5 m — is a country lane, as it is in Britain: no kerb, no pavement, no
      // lamps, no lines, the grass verge and the hedge at its very edge, and a passing place now and then)
      const lane = n === 1 && W < 4.5;
      if (/cobbl/.test(roadIs)) R.surface ||= 'cobbles', R.markings ||= 'none'; else if (/gravel/.test(roadIs)) R.surface ||= 'gravel'; else if (/dirt|mud|farm track|unmade/.test(roadIs)) R.surface ||= 'dirt'; R.surface ||= 'tarmac'; R.markings ||= 'centre'; R.verge ||= 'grass'; R.kerb ??= true; R.pavement ??= true; R.lamps ??= true;
      if (lane) {   // (what the question's own set does not say of it, a lane's way: the set's defaults are a street's)
        const own = ownSet.find((q) => q.kind === 'road' || q.kind === 'street' || q.kind === 'lane') || {};
        R.lane = true; if (own.markings == null) R.markings = 'none'; if (own.kerb == null) R.kerb = false; if (own.pavement == null) R.pavement = false; if (own.lamps == null) R.lamps = false;
      }
    }
    // (on a cliff top: the road at its height, along its edge — a car stood still on it is parked side on to the sea)
    if (cliffCar && wayKind !== 'runway') {
      const p0 = cliffCar.pos(0), still = cliffCar.vPeak < 1e-3, rid = riders.find((r) => r.host === cliffCar.key), oz = rid ? rid.off[2] : 0;
      // (parked side on, facing the camera in its left-hand lane, the sea on its nearside, Britain: its window — on its
      // left, the passenger's — is then seaward, |oz| out from its middle, and the car stands so that window is where
      // the engine starts the throw)
      R.cliff = { y: topY, edge: first.edge[0], still, car: cliffCar.key, cx: still ? p0.x - Math.abs(oz) : p0.x, cz: still ? p0.z + oz : p0.z };
      if (still) cliffCar.parked = { x: R.cliff.cx, z: R.cliff.cz, turn: -Math.PI / 2 };
    }
    return R;
  }
  const sky = piece('sky');
  const plan = {
    backFar: farthest,   // (how far back the camera ever stands: the horizon is set beyond it)
    groundY,
    coaster: /roller ?coaster|big dipper/.test(words.toLowerCase()) && raised ? land : null,
    land: raised && !hasWell && !indoor && !spot && !(/roller ?coaster|big dipper/.test(words.toLowerCase())) ? { pts: land, snow, rough: Math.min(14, span * 0.05) } : null,
    surfaces: W.surfaces || [], g,
    shapes, links, springs, riders, supports, cranes, things: bodies, bridge: bridgeAt,
    road: road ? roadPlan() : null,
    rails: rails ? { x0: box.xLo - span * 3 - 200, x1: box.xHi + span * 3 + 200 } : null,
    snow, words: words.toLowerCase(), place: spot, placeY: spot && pads ? shapes.find((q) => q.piece === 'ground').from[1] : 0, indoor, workshop, bench, hasWell, waterLow, standsUp, span, box, frame: F, kind, cam: ref, tMax, air, set, grounded: grounded?.key || null,
    events: run.events, landings: landing, carrier: carrier?.key, panes, crash,
    heard: heardAt, sound: S.given?.find((q) => fin(q.heard))?.c || 340,
  };
  const moments = [...new Set([...panes, ...broke, ...(crash ? [crash] : []), ...run.events.filter((e) => MOMENT_KINDS.has(e.kind))].filter((e) => fin(e.t) && e.t > 1e-6 && e.t < tMax - 1e-6).map((e) => Math.round(e.t * 1e6) / 1e6))].sort((a, b) => a - b);

  // heights worth a bar of their own: how high the plane is, how deep the well, how high the cliff
  const bars = [];
  const metres = (v) => T`${num(v, v < 10 ? 2 : v < 100 ? 1 : 0, { trim: true })} [m]`;
  if (air) { const pl = bodies.find((b) => b.family === 'plane'), q = sub.pos(sub.t0); if (pl && q.y > 20) bars.push({ x: q.x - fw * 0.05, y0: 0, y1: q.y, z: 0, step: q.y > 250 ? 100 : 50, label: metres(q.y) }); }
  for (const s of shapes) if (s.piece === 'well') bars.push({ x: s.from[0] - 1.1, y0: s.from[1] - s.depth, y1: s.from[1], z: 0.4, step: s.depth > 12 ? 5 : 1, label: metres(s.depth) });
  if (STAND === 'cliff' && first.edge[1] > 5) bars.push({ cliff: true, x: first.edge[0] + 1.2, y0: 0, y1: first.edge[1], z: 3, label: metres(first.edge[1]) });
  plan.bars = bars; plan.pieces = pieces;

  // the scale on the ground in front of everything standing on it, where the ground is level under the motion
  const level0 = land.length ? land.every((p) => Math.abs(p[1]) < 1e-6 || p[0] < xLo - 1 || p[0] > xHi + 1) : true;
  // the made models it would like (js/render/assets3d.js): none now — the vehicles, the lamp posts, the trees, the grass,
  // the rocks and the cliff are all drawn in code (js/render/models3d/roadsters.js, js/render/scenery3d.js)
  const assets = [];
  // the hour: one sky for every scene, a clear day, high and white (snow white, its shadows blue), the coast's as well
  // as the field's; indoors the room's own light (js/render/world3d.js)
  const coastal = waterLow || standsUp || cranes.length > 0;
  // (the set's sky says the hour: day, morning, evening, sunset or night — js/render/world3d.js LIGHT)
  const direction = { mood: spot && PLACE[spot].mood ? PLACE[spot].mood : !indoor && sky?.time && sky.time !== 'day' ? sky.time : 'day', why: indoor ? 'room' : coastal ? 'coast' : snow ? 'snow' : 'open' };
  plan.hazeMix = 0.12;
  // (a room as high as the camera sees: its back wall up past the top of the picture)
  if (indoor) { const top = ref.pos[1] + Math.max(0, ref.pos[2] + 2.6) * Math.tan(((fov / 2 - pitch + 3) * Math.PI) / 180); plan.room = { x0: box.xLo - 2.2, x1: box.xHi + 2.2, h: Math.max(3.1, box.yHi + 0.6, Math.min(top + 0.3, 7)), back: -2.6, front: Math.max(4, ref.pos[2] + 3), ...(bench ? { y0: -0.92 } : {}) }; }
  if (homely) plan.room = { things: bodies, tMax, tilted: sloped.length > 0, home: setIs.includes('gym') ? 'hall' : roomKind(words), ...(roomKind(words) === 'games' ? { y0: -0.86 } : {}), x0: Math.min(F.x0, box.xLo), x1: Math.max(F.x1, box.xHi), back: -2.2, front: Math.max(4, ref.pos[2] + 1.5), h: Math.max(2.7, box.yHi + 0.9), stand: STAND === 'stand' ? { what: edgeIs, x: first.edge[0], h: first.edge[1], L: lengthOf(edgeIs) ?? 1 } : null };
  else if (STAND === 'stand' && /\b(tree|branch|bough|treetop)\b/.test(edgeIs)) plan.tree = { x: first.edge[0], h: first.edge[1] };
  else if (STAND === 'stand') plan.stand = { what: edgeIs, x: first.edge[0], h: first.edge[1], L: lengthOf(edgeIs) ?? 1 };
  // (let fall or thrown up in a tree, with no edge said: the branch it leaves, and whoever the question puts on it)
  if (!plan.tree && !standsUp && !strings0 && /\b(tree|branch|bough)\b/i.test(title)) { const b = bodies.find((q) => q.segs[0]?.kind === 'fly' && q.pos(0).y > 1.5 && q.pos(0).y < 40 && !(run.bodies[q.key]?.carried)); if (b) plan.tree = { x: b.pos(0).x, h: b.pos(0).y }; }
  if (plan.tree) plan.tree.who = (/\b(monkey|chimp\w*|squirrel|cat|kitten|tomcat)\b/i.exec(title) || [])[1]?.toLowerCase() || null;
  plan.edgeKind = STAND; if (buildingAt) plan.building = buildingAt; if (ledgeAt) plan.ledge = ledgeAt; if (net) plan.net = shapes.find((q) => q.piece === 'box').from[0];
  // (a grassy bank: its face as sloping as what comes off it leaves room for)
  if (bankAt) { let run = bankAt.h * 0.7; for (const b of bodies) for (let j = 0; j <= 120; j++) { const q = b.pos(b.t0 + ((b.tEnd - b.t0) * j) / 120), d = 1 - q.y / bankAt.h; if (d > 0.03 && q.x > bankAt.x - 0.01) run = Math.min(run, (q.x - bankAt.x - 0.25) / d); } plan.bank = { ...bankAt, run: Math.max(run, 0.04 * bankAt.h) }; } if (saucer) plan.saucer = saucer; if (raised && !snow && bodies.some(wheeled) && inclines.some((s) => s.piece !== 'ramp')) plan.hillRoad = true;
  // (where a small animal is running to: its hole, the distance the question gives from where it sets off)
  if (/\b(mouse ?hole|hole|burrow|warren|den)\b/.test(words.toLowerCase())) { const a = (S.asks || []).find((q) => fin(q?.at?.distance) && byKey[q.thing]?.family === 'creature'); if (a) { const b = byKey[a.thing], p = b.pos(b.t0), way = Math.sign(b.pos(b.tEnd).x - p.x) || 1; plan.hole = { x: p.x + way * a.at.distance, y: p.y, way, r: Math.max(0.12, b.size.top * 1.1, frameH * 0.035) }; } }
  const ruler = !hasWell && !indoor && bodies.some((b) => goes(b) > 0.3) && level0 && !snow && !cranes.length && !bodies.some((b) => b.family === 'lift') && kind !== 'side' && kind !== 'air' && !shapes.some((s) => s.piece === 'box' && fin(s.height)) ? 0 : false;
  // (a wall whose height nobody gave, only something to throw at, has no size written on it)
  { const said = [...title.replace(/(\d),(?=\d{3}\b)/g, '$1').matchAll(/(\d+(?:\.\d+)?)(?![\d.]*\d)(?! ?(?:k?m ?\/|k?m ?s\b|k?m ?h\b|mph\b|s\b|secs?\b|seconds?\b|min|kg\b|g\b|°|deg|k?N\b|k?J\b|k?W\b))/g)].map((m) => +m[1]), any = /\d|\b(?:half|quarters?|thirds?)\b/.test(title); plan.untold = (h) => any && !(S.asks || []).some((a) => /height|clear/.test(String(a?.q))) && !(S.course || []).some((p) => p.height === '?') && !said.some((n) => [1, 0.01, 0.001, 1000].some((k) => Math.abs(n * k - h) < 1e-6 * Math.max(1, h)));
    plan.bars = plan.bars.filter((q) => !(cruise || q.cliff) || !plan.untold(q.y1 - q.y0)); }   // (how high it cruises, when nobody said, is not a fact of the question)
  // (a dartboard on that wall, its bull level with the hand it was thrown from)
  if (/\bdart/i.test(title) && /\bboard\b|dartboard/i.test(title)) { const s = shapes.find((q) => q.piece === 'box'), b = bodies.find((q) => /\bdart\b/i.test(q.is || q.name || q.key || '')) || bodies[0]; if (s && b) plan.dartboard = { x: s.from[0], y: b.pos(b.t0).y }; }
  const rulerZ = Math.max(1.6, F.z1 + 0.4);
  // (a ruler reads from where the flight begins, so the range is read off it: thrown from a window 27 m along, its 0 is there)
  const flier = bodies.filter((b) => b.flight).sort((p, q) => p.flight[0] - q.flight[0])[0], rulerX0 = flier ? flier.pos(flier.flight[0]).x : 0;

  // asked for a force: every force on it, drawn where it acts, and its acceleration (js/scene/pulls.js)
  const pulled = byKey[pulledIn(S)], forces = pulled && !(W.name === 'space') && pullsOn(result, pulled.key, pulled.t0 + 1e-3) ? (t) => {
    const F = pullsOn(result, pulled.key, clamp(t, pulled.t0 + 1e-3, Math.max(pulled.t0 + 1e-3, pulled.tEnd - 1e-3))); if (!F) return [];
    const p = pulled.pos(t), s = pulled.size, top = s.top || 1, big = Math.max(...F.filter((q) => q.sym !== 'a').map((q) => q.value)), z = (p.z || 0) + (pulled.family === 'lift' ? 1.2 : 0);
    const up = F.every((q) => !q.dir[0]), side = Math.min(s.r || 1, frameH * 0.12), span = pulled.family === 'lift' ? Math.min(frameH, top * 3.4) : frameH, long = (q) => span * (up ? 0.03 + (0.085 * q.value) / big : 0.07 + (0.13 * q.value) / big), said = (q) => T`${q.sym} = ${num(q.value, q.value < 10 ? 3 : 0, { trim: true })} ${q.sym === 'a' ? '[m s^-2]' : '[N]'}`;
    return F.map((q) => {
      const [dx, dy] = q.dir, L = q.sym === 'a' ? span * 0.12 : long(q), at = q.sym === 'a' ? (up ? [side * 1.5, top * 0.5 - (dy * L) / 2] : [-(dx * L) / 2, top + frameH * 0.16]) : up ? (dy > 0 ? [-side * 0.3, top * 0.84] : [-side * 0.3, top * 0.42]) : [dx * (s.r || 1), Math.min(top * 0.3, frameH * 0.2)];
      return { x: p.x + at[0], y: p.y + at[1], z, dx: dx * L, dy: dy * L, label: said(q), ...(q.sym === 'a' ? { hue: 'acc' } : {}) };
    });
  } : null;

  return {
    kind: 'lab', any3: true, kit3: 'scene', id: `scene:${title || order.join('+')}`, tMax, bodies, units: ['m'], title, moments,
    scene: {
      // (indoors and on the snow the even light flattens everything: more of the sun, less of the sky's, darker shadows)
      // (a bench rig: the room dim and the sun through the window doing the work, a pool of it on the bench and the shadows thrown forward)
      ...(indoor && bench ? { light: { amb: 0.36, power: 2.2, fill: 0.14, exp: 0.9 } } : indoor ? { light: { amb: 0.62, power: 3.7, fill: 0.28 } } : snow ? { light: { amb: 0.6, power: 3.1, fill: 0.22, skyTint: 0x6f98d8, floorTint: 0xaab8cc, dir: [-1.35, 1.1, -0.3], exp: 0.94 } } : {}),
      backdrop, mood: direction.mood, ...(spot === 'space' ? { void: true } : {}), direction, meadow: true, hazeMix: 0.12, ...(ground ? { ground } : {}), box, props, ruler, rulerZ, rulerX0, trees: false, assets: [...new Set(assets)],
      cam: { place, yaw, pitch, fov, ...(running && bodies.length > 1 ? { runs: running } : {}), ...(downhill ? { goesWith: downhill } : {}) },
      // (from the air the fields melt into the haze well before their edge: height is read by how far off the land fades)
      // (and along a runway the air is clear: from the approach, 50 m up, the threshold, its lights and the PAPI are plain,
      // and the far end is still there)
      fog: soars ? { near: farthest * 1.15, far: Math.max(farthest * 5, 900) } : air ? { near: ref.r * 0.9, far: clamp(ref.r * 5, 900, 2300) } : kind === 'runway' ? { near: Math.max(ref.r * 1.6 + 40, 600), far: Math.max(ref.r * 14, 3800) } : { near: farthest * 1.6 + 40, far: Math.max(farthest * 14, 900) },
      arrows: { max: 0.16, label: true }, ...(forces ? { forces } : {}),
      ink: spot === 'space' ? { text: '#ffffff', halo: 'rgba(8,12,24,0.85)' } : { text: '#1f1a14', halo: 'rgba(255,251,244,0.94)' },
      follow: [subject],
      ...(indoor ? { room: plan.room } : {}),
      plan,
      over: (g2, t, o) => overScene(g2, t, o, plan, bodies),
      build(c) { buildCourse(c, plan); },
    },
  };
}

/* ── framing: the camera that puts a box at a share of the picture, from a direction ─────────────── */

/** Stand back along (yaw, pitch) from the middle of box B until all of it is inside fillW × fillH of the picture. */
export function fit(B, { yaw = 0, pitch = 0, fov = 40, aspect = 1.6, fillW = 0.75, fillH = 0.8, z = 0 }) {
  const look = [(B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2, z];
  const dir = [Math.sin(yaw * RAD) * Math.cos(pitch * RAD), Math.sin(pitch * RAD), Math.cos(yaw * RAD) * Math.cos(pitch * RAD)];
  const corners = [];
  for (const x of [B.x0, B.x1]) for (const y of [B.y0, B.y1]) for (const zz of [B.z0 ?? -1, B.z1 ?? 1]) corners.push([x, y, zz]);
  const ty = Math.tan((fov * RAD) / 2), tx = ty * aspect;
  const ok = (r) => {
    const pos = look.map((v, i) => v + dir[i] * r), f = dir.map((v) => -v);
    const rt = norm(cross(f, [0, 1, 0])), up = cross(rt, f);
    for (const c of corners) {
      const d = c.map((v, i) => v - pos[i]), depth = dot(d, f);
      if (depth <= 0.1) return false;
      if (Math.abs(dot(d, rt) / depth / tx) > fillW || Math.abs(dot(d, up) / depth / ty) > fillH) return false;
    }
    return true;
  };
  let lo = 0.1, hi = 1e6;
  for (let i = 0; i < 60; i++) { const m = Math.sqrt(lo * hi); if (ok(m)) hi = m; else lo = m; }
  return { look, pos: look.map((v, i) => v + dir[i] * hi), r: hi, fov };
}
/** Composed in thirds, for level ground: the horizon at `horizon` of the picture's height from its top, the ground the
    box stands on (y0, at its middle) at `foot`, the camera raised to make that so; stood back along yaw until all of
    the box is inside fillW × fillH of the picture. */
export function fitThirds(B, { yaw = 0, fov = 40, aspect = 1.6, fillW = 0.75, fillH = 0.8, z = 0, horizon = 0.34, foot = 0.7, y0 = 0 }) {
  const ty = Math.tan((fov * RAD) / 2), tx = ty * aspect, p = Math.atan((1 - 2 * horizon) * ty), dep = p + Math.atan((2 * foot - 1) * ty);
  const yw = yaw * RAD, back = [Math.sin(yw), 0, Math.cos(yw)], cx = (B.x0 + B.x1) / 2;
  const f = [-Math.sin(yw) * Math.cos(p), -Math.sin(p), -Math.cos(yw) * Math.cos(p)], rt = norm(cross(f, [0, 1, 0])), up = cross(rt, f);
  const corners = [];
  for (const x of [B.x0, B.x1]) for (const y of [B.y0, B.y1]) for (const zz of [B.z0 ?? -1, B.z1 ?? 1]) corners.push([x, y, zz]);
  const posAt = (d) => [cx + back[0] * d, y0 + d * Math.tan(dep), z + back[2] * d];
  const ok = (d) => {
    const pos = posAt(d);
    for (const c of corners) {
      const q = c.map((v, i) => v - pos[i]), depth = dot(q, f);
      if (depth <= 0.1) return false;
      if (Math.abs(dot(q, rt) / depth / tx) > fillW || Math.abs(dot(q, up) / depth / ty) > fillH) return false;
    }
    return true;
  };
  let lo = 0.1, hi = 1e6;
  for (let i = 0; i < 60; i++) { const m = Math.sqrt(lo * hi); if (ok(m)) hi = m; else lo = m; }
  const pos = posAt(hi), r = Math.hypot(hi, pos[1] - y0);
  return { look: pos.map((v, i) => v + f[i] * r), pos, r, fov, pitch: p / RAD };
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };

/* ── what a scene says about itself over the picture: its angles, its arcs, a height bar, a pulse where something is
   let go and a ring where it lands (nothing drawn over the subject itself: its name stands clear of it, js/render/lab.js). All of it the engine's numbers, placed. ── */
function overScene(g, t, o, plan, bodies) {
  const { at, D, P, L, flown, T, num } = o, h = D.h || 600, w = D.w || 960, ink = o.ink || '#ffffff', glow = ink === '#ffffff' ? 'rgba(0,0,0,0.55)' : 'rgba(255,251,244,0.95)';
  const line = (pts, { color = ink, width = 2, dash = null, alpha = 1 } = {}) => { const q = pts.filter((p) => p.seen); if (q.length < 2) return; g.save(); g.globalAlpha = alpha; g.strokeStyle = color; g.lineWidth = width; g.setLineDash(dash || []); g.lineCap = 'round'; g.beginPath(); g.moveTo(q[0].x, q[0].y); for (const p of q.slice(1)) g.lineTo(p.x, p.y); g.stroke(); g.restore(); };
  const shadowed = (fn) => { g.save(); g.shadowColor = glow; g.shadowBlur = 5; fn(); g.restore(); };
  // a point of the path resolved (js/render/scene3d.js resolveAt): there, the velocity the engine has at that instant,
  // its horizontal part dashed and its vertical part solid, each labelled, the whole of it thinner — as the stage's own
  // arrows are (colour the quantity, dash the direction)
  // a vehicle speeding up (a take-off run, a car pulling away): the engine's acceleration as an arrow from its nose, the
  // way it goes, in the acceleration's colour and dashed (it is along the ground), its value on it
  for (const b of bodies) {
    const a = b.accelAt?.(t); if (!fin(a) || Math.abs(a) < 5e-3 || !o.arrow || o.done) continue;
    // (driven straight up or down: the arrow stands beside it, whole, the way the engine drives it)
    const go = b.vel(t + 0.02); if (Math.abs(go.y) > 3 * Math.abs(go.x)) {
      const z = D.sizeOf ? D.sizeOf(b) : { lift: 0 }, p = b.pos(t), q0 = at(p.x, p.y + (z.lift || 0), p.z || 0), q1 = at(p.x, p.y + (z.lift || 0) + 1, p.z || 0); if (!q0.seen) continue;
      const up = Math.sign(go.y) * Math.sign(a) * (Math.sign(q0.y - q1.y) || 1), x = q0.x - 46, y0 = q0.y + 29 * up, y1 = q0.y - 29 * up;
      shadowed(() => o.arrow(g, x, y0, x, y1, { color: P.acc || '#7c3aed', width: 2.6, head: 9 }));
      L.add(T`a = ${num(Math.abs(a), 2)} [m s^-2]`, x - 8, (y0 + y1) / 2, { color: P.acc || '#7c3aed', size: 13, weight: 800, align: 'right', pri: 7, maxPush: 20 }); continue;
    }
    const z = D.sizeOf ? D.sizeOf(b) : { lift: 0 }, p = b.pos(t), v = b.vel(t), k = Math.hypot(v.x, v.y) > 0.1 ? Math.sign(v.x || 1) : 1;
    const c0 = at(p.x + (z.dx || 0), p.y + (z.lift || 0), p.z || 0), c1 = at(p.x + (z.dx || 0) + k * 4, p.y + (z.lift || 0), p.z || 0);
    if (!c0.seen || !c1.seen) continue;
    const ux = c1.x - c0.x, uy = c1.y - c0.y, ul = Math.hypot(ux, uy) || 1, len = 58, ex = c0.x + (ux / ul) * len * Math.sign(a), ey = c0.y + (uy / ul) * len * Math.sign(a) + 16, sy = c0.y + 16;
    shadowed(() => o.arrow(g, c0.x, sy, ex, ey, { color: P.acc || '#7c3aed', width: 2.6, head: 9, dash: [6, 4] }));
    L.add(T`a = ${num(Math.abs(a), 2)} [m s^-2]`, ex + (ex >= c0.x ? 8 : -8), ey + 4, { color: P.acc || '#7c3aed', size: 13, weight: 800, align: ex >= c0.x ? 'left' : 'right', pri: 7, maxPush: 20 });
  }
  if (plan.resolve && Number.isFinite(plan.resolve.t)) {
    const b = bodies.find((q) => q.key === plan.resolve.id) || bodies[0], tr = Math.min(Math.max(plan.resolve.t, 0), plan.tMax), p = b.pos(tr), v = b.vel(tr);
    // (at the stage's own scale and from the same point as its arrows — js/render/lab.js overlay3 — so where the film
    // stands on this instant its two arrows are these, and only the whole and the time are added to them)
    const z = D.sizeOf ? D.sizeOf(b) : { lift: 0 }, cx = p.x + (z.dx || 0), bz = p.z || 0, c = at(cx, p.y + (z.lift || 0), bz), col = P.vel || '#e8743b';
    if (c.seen) {
      const vmax = Math.max(...bodies.map((q) => Math.max(q.speed(q.t0 + 1e-6), q.speed(Math.min(q.tEnd, plan.tMax)), q.vPeak || 0)), 1e-6), vs = (0.24 * (D.reach || 300)) / vmax;
      let e1 = at(cx + v.x * vs, p.y + (z.lift || 0), bz + (v.z || 0) * vs), e2 = at(cx, p.y + (z.lift || 0) + v.y * vs, bz);
      if (D.w && D.h) [e1, e2] = holdArrows(c, e1, e2, { max: 0.16, w: D.w, h: D.h });
      const stageDraws = b === bodies[0] && Math.abs(tr - t) < 1e-6 && flown && !o.done;
      const across = Math.hypot(v.x, v.z || 0), l1 = Math.hypot(e1.x - c.x, e1.y - c.y), l2 = Math.hypot(e2.x - c.x, e2.y - c.y);
      const ex = e1.x + e2.x - c.x, ey = e1.y + e2.y - c.y;
      shadowed(() => {
        if (!stageDraws) {
          if (l1 > 8) o.arrow(g, c.x, c.y, e1.x, e1.y, { color: col, width: 2.6, head: 9, dash: [6, 4] });
          if (l2 > 8) o.arrow(g, c.x, c.y, e2.x, e2.y, { color: col, width: 2.6, head: 9 });
        }
        // the whole velocity: the diagonal of the two parts, thinner, and the far sides of their parallelogram faint
        if (l1 > 8 && l2 > 8) {
          o.arrow(g, c.x, c.y, ex, ey, { color: col, width: 1.8, head: 8 });
          line([{ x: e1.x, y: e1.y, seen: true }, { x: ex, y: ey, seen: true }, { x: e2.x, y: e2.y, seen: true }], { color: col, width: 1, dash: [3, 4], alpha: 0.5 });
        }
        g.save(); g.strokeStyle = col; g.lineWidth = 2.2; g.beginPath(); g.arc(c.x, c.y, 9, 0, Math.PI * 2); g.stroke(); g.restore();
      });
      if (!stageDraws) {
        if (l1 > 24) L.add(T`${slowly(across)} [m s^-1]`, e1.x + (e1.x >= c.x ? 8 : -8), e1.y - 10, { color: col, size: 13, weight: 700, align: e1.x >= c.x ? 'left' : 'right', pri: 9, maxPush: 20 });
        if (l2 > 24) L.add(T`${slowly(Math.abs(v.y))} [m s^-1]`, e2.x + 8, e2.y + (e2.y >= c.y ? 14 : -6), { color: col, size: 13, weight: 700, align: 'left', pri: 9, maxPush: 20 });
      }
      if (l1 > 8 && l2 > 8) L.add(T`${num(Math.hypot(v.x, v.y, v.z || 0), 1)} [m s^-1]`, ex + (ex >= c.x ? 10 : -10), ey + (ey >= c.y ? 14 : -8), { color: col, size: 13, weight: 800, align: ex >= c.x ? 'left' : 'right', pri: 9, maxPush: 24 });
      L.add(T`t = ${num(tr, 2)} [s]`, c.x - (e1.x >= c.x ? 16 : -16), c.y - 16, { color: ink, size: 13, weight: 800, align: e1.x >= c.x ? 'right' : 'left', pri: 9, maxPush: 30 });
    }
  }

  // the sizes the question gives, each on its thing: a short slope's length along it, the floor to a spring, a bus's
  // height and the gap to it, the height of what something leaps from (each a line with its ends ticked, and the size)
  const dim = (A, B, label, { side = 1, z = 1.2, along = 0.5 } = {}) => {
    const a = at(A[0], A[1], z), b = at(B[0], B[1], z); if (!a.seen || !b.seen) return;
    const ux = b.x - a.x, uy = b.y - a.y, ul = Math.hypot(ux, uy); if (ul < 34) return;   // (too short to read with its label beside it: left out)
    const nx = (-uy / ul) * side, ny = (ux / ul) * side;
    shadowed(() => {
      line([a, b], { width: 1.6, alpha: 0.9 });
      for (const q of [a, b]) line([{ x: q.x - nx * 6, y: q.y - ny * 6, seen: true }, { x: q.x + nx * 6, y: q.y + ny * 6, seen: true }], { width: 1.6 });
    });
    L.add(label, a.x + (b.x - a.x) * along + nx * 16, a.y + (b.y - a.y) * along + ny * 16 + 5, { color: ink, size: 13, weight: 800, align: 'center', pri: 6, maxPush: 18 });
  };
  const metres = (v) => T`${num(v, 2, { trim: true })} [m]`;
  plan.shapes.forEach((s, i) => {
    const prev = plan.shapes[i - 1];
    if ((s.piece === 'slope' || s.piece === 'hill' || s.piece === 'ramp') && Math.hypot(s.to[0] - s.from[0], s.to[1] - s.from[1]) < SHORT) {
      const len = Math.hypot(s.to[0] - s.from[0], s.to[1] - s.from[1]), d = Math.min(len * 0.3, Math.max(0.32, 0.22 + Math.max(0, ...plan.things.filter((b) => ['block', 'object', 'parcel', 'ball'].includes(b.family)).map((b) => (b.size?.top || 0))))), ux = (s.to[0] - s.from[0]) / len, uy = (s.to[1] - s.from[1]) / len;
      if (fin(s.tall)) { const hi = s.from[1] > s.to[1] ? s.from : s.to, lo = hi === s.from ? s.to : s.from, x = hi[0] - Math.sign(lo[0] - hi[0]) * 0.35; dim([x, lo[1]], [x, hi[1]], metres(s.tall), { side: 1, z: 0.62 }); }
      if (!s.unsaid) dim([s.from[0] - uy * d, s.from[1] + ux * d], [s.to[0] - uy * d, s.to[1] + ux * d], metres(len), { side: -Math.sign(ux) || 1, z: 0.62, along: 0.76 });   // (its size towards the foot, clear of the arrows on what slides)
      // rough or smooth, said on the slope itself, below it (the length is above): what the question says of its surface
      if (fin(s.mu)) { const m = at((s.from[0] + s.to[0]) / 2 + uy * 0.5, (s.from[1] + s.to[1]) / 2 - ux * 0.5, 0.62); if (m.seen) L.add(s.mu > 0 ? `rough, ${T`mu = ${num(s.mu, 2, { trim: true })}`}` : 'smooth', m.x, m.y + 14, { color: ink, size: 13, weight: 800, align: 'center', pri: 5, maxPush: 18 }); }
    }
    if (s.piece === 'spring' && prev && prev.to && s.from[0] - prev.to[0] > 0.3) dim([prev.to[0], s.from[1] + 0.02], [s.from[0], s.from[1] + 0.02], metres(s.from[0] - prev.to[0]), { side: 1, z: 0.62 });
    if (s.piece === 'spring' && prev && prev.to && s.from[0] - prev.to[0] > 0.3 && fin(prev.mu) && prev.mu > 0 && !(s.mu > 0)) { const m = at((prev.to[0] + s.from[0]) / 2, s.from[1], 0.62); if (m.seen) L.add('smooth floor', m.x, m.y + 44, { color: ink, size: 13, weight: 800, align: 'center', pri: 5, maxPush: 30 }); }
    // (a gap jumped — a river, a ditch, a canyon: how wide it is, across it at the level it is jumped from)
    if (s.piece === 'gap' && fin(s.length) && s.length >= 1 && !plan.untold?.(s.length)) dim([s.from[0], s.from[1] + 0.15], [s.from[0] + s.length, s.from[1] + 0.15], metres(s.length), { side: -1, z: 2.5 });
    // (off a table or a bench indoors: how high its edge is, from the floor, beside the edge it falls from)
    // (and outdoors, what the question gives: a cliff's, a bridge's, a castle wall's height down its face, a bank's drop beside it)
    if ((s.piece === 'cliff' || (s.piece === 'drop' && !plan.indoor)) && fin(s.height) && s.height >= 1 && s.edge && s.foot && !plan.untold?.(s.height) && !(plan.bars || []).some((q) => Math.abs(q.y1 - q.y0 - s.height) < 0.5)) { const x = s.edge[0] + (s.piece === 'cliff' ? -Math.max(0.6, s.height * 0.03) : 0.4); dim([x, s.foot[1]], [x, s.edge[1]], metres(s.height), { side: 1, z: s.piece === 'cliff' ? Math.max(2, s.height * 0.08) : 2.5 }); }
    if (s.piece === 'drop' && plan.indoor && fin(s.height) && s.height < 3 && s.edge && s.foot && !plan.untold?.(s.height)) dim([s.edge[0] + 0.06, s.foot[1]], [s.edge[0] + 0.06, s.edge[1]], metres(s.height), { side: 1, z: 0.72 });
    if (s.piece === 'box' && fin(s.height)) {
      if (s.id !== 'face' && !plan.untold?.(s.height)) dim([s.from[0] - 0.5, s.from[1]], [s.from[0] - 0.5, s.from[1] + s.height], metres(s.height), { side: 1, z: 1.6 });
      // (down from one top to another: how much lower it is, which is what was said, and not how high either stands)
      { const hi = (plan.shapes.find((q) => q.id === 'face' && q.edge) || {}).edge, y2 = s.from[1] + s.height; if (s.id === 'face2' && hi && hi[1] - y2 > 0.3 && !plan.untold?.(+(hi[1] - y2).toFixed(6))) dim([s.from[0] - 0.35, y2], [s.from[0] - 0.35, hi[1]], metres(+(hi[1] - y2).toPrecision(6)), { side: 1, z: 1.2 }); }
      const back = prev ? (prev.to ? prev.to[0] : prev.from[0] + (prev.length || prev.width || 0)) : null;
      const sup = (plan.supports || []).find((q) => q.x <= s.from[0]), x0 = sup ? sup.x : back;
      if (fin(x0) && s.from[0] - x0 > 0.5) dim([x0, s.from[1] + 0.02], [s.from[0], s.from[1] + 0.02], metres(s.from[0] - x0), { side: 1, z: 1.6 });
    }
  });
  // a spring squashed: how far, as a size under it from where its free end was to where it is now
  for (const sp of plan.springs || []) {
    const x = sp.compression(t); if (!(x > 0.02)) continue;
    const y = sp.contact[1] - 0.06, a = at(sp.contact[0], y, 0.62), b = at(sp.contact[0] + x, y, 0.62);
    if (!a.seen || !b.seen || Math.abs(b.x - a.x) < 10) continue;
    shadowed(() => { line([a, b], { width: 2 }); for (const q of [a, b]) line([{ x: q.x, y: q.y - 6, seen: true }, { x: q.x, y: q.y + 6, seen: true }], { width: 2 }); });
    L.add(`compressed ${T`${num(x, 2)} [m]`}`, (a.x + b.x) / 2, a.y + 22, { color: ink, size: 13, weight: 800, align: 'center', pri: 7, maxPush: 24 });
  }
  for (const q of plan.supports || []) if ((q.kind === 'rock' || q.kind === 'wall') && fin(q.top) && q.top - q.y > 0.3) dim([q.x - (q.len || 0.9) * 0.8, q.y], [q.x - (q.len || 0.9) * 0.8, q.top], metres(q.top - q.y), { side: -1, z: 1.2 });

  // the angles of the slopes and ramps, as an arc from the level with the size in degrees: a short slope's at its foot,
  // between it and the floor it runs onto; a hillside's where it starts, below the level it leaves
  for (const s of plan.shapes) {
    if (!(s.piece === 'ramp' || s.piece === 'slope' || s.piece === 'hill') || !fin(s.angle) || s.noAngle) continue;
    const short = Math.hypot(s.to[0] - s.from[0], s.to[1] - s.from[1]) < SHORT, footUp = short && s.to[1] < s.from[1];
    const rise = s.to[1] > s.from[1] || footUp, v = footUp ? s.to : s.from, far = footUp ? s.from : s.to, dx = Math.sign(far[0] - v[0]) || 1, a = (s.angle * Math.PI) / 180;
    const R = Math.min(Math.hypot(far[0] - v[0], far[1] - v[1]) * 0.45, Math.max(1.2, plan.frame ? (plan.frame.x1 - plan.frame.x0) * 0.08 : 2));
    const za = short ? 0.62 : 1.6;   // (a made slope's arc on its near edge; a hillside's out in front of it)
    const pts = []; for (let i = 0; i <= 24; i++) { const u = (i / 24) * a * (rise ? 1 : -1); pts.push(at(v[0] + dx * R * Math.cos(u), v[1] + R * Math.sin(u), za)); }
    const lvl = [at(v[0], v[1], za), at(v[0] + dx * R * 1.35, v[1], za)];
    shadowed(() => { line(lvl, { color: ink, width: 1.6, dash: [5, 4], alpha: 0.9 }); line(pts, { color: ink, width: 2.2 }); });
    const m = pts[12]; if (m?.seen) L.add(/\b1 in \d/.test(plan.words || '') && s.angle < 12 ? `1 in ${num(1 / Math.sin(s.angle * RAD), 0)}` : `${num(s.angle, 1, { trim: true })}°`, m.x + dx * 16, m.y + (rise ? -4 : 12), { color: ink, size: 14, weight: 800, align: dx > 0 ? 'left' : 'right', pri: 7, maxPush: 16 });
  }
  // a swing: the arc it can go round, dashed, from the pivot
  for (const l of plan.links) {
    if (!(l.kind === 'string' || l.kind === 'rod') || !l.pivot) continue;
    for (const k of l.holds) {
      const b = bodies.find((q) => q.key === k); if (!b) continue;
      const sw = b.segs.filter((s) => s.kind === 'swing'); if (!sw.length) continue;
      let lo = Infinity, hi = -Infinity;
      for (const s of sw) for (let i = 0; i <= 30; i++) { const tq = s.t0 + ((Math.min(s.t1, plan.tMax) - s.t0) * i) / 30, q = b.pos(tq), th = Math.atan2(q.x - l.pivot[0], l.pivot[1] - q.y); lo = Math.min(lo, th); hi = Math.max(hi, th); }
      const pts = []; for (let i = 0; i <= 48; i++) { const th = lo + ((hi - lo) * i) / 48; pts.push(at(l.pivot[0] + l.L * Math.sin(th), l.pivot[1] - l.L * Math.cos(th), l.pivot[2] || 0)); }
      shadowed(() => line(pts, { color: ink, width: 1.8, dash: [6, 5], alpha: 0.85 }));
      // and the angle it starts at, from the vertical
      const th0 = (() => { const q = b.pos(sw[0].t0); return Math.atan2(q.x - l.pivot[0], l.pivot[1] - q.y); })();
      // (shown while the swing is setting off, gone once it has left it: a stale angle points at nothing)
      const s0 = sw[0], fade = 1 - smooth(s0.t0 + (Math.min(s0.t1, plan.tMax) - s0.t0) * 0.35, s0.t0 + (Math.min(s0.t1, plan.tMax) - s0.t0) * 0.7, t);
      if (Math.abs(th0) > 0.08 && fade > 0.02 && !l.noAngle) {
        const Rr = l.L * 0.3, arc = []; for (let i = 0; i <= 16; i++) { const th = (th0 * i) / 16; arc.push(at(l.pivot[0] + Rr * Math.sin(th), l.pivot[1] - Rr * Math.cos(th), l.pivot[2] || 0)); }
        const vert = [at(l.pivot[0], l.pivot[1], l.pivot[2] || 0), at(l.pivot[0], l.pivot[1] - Rr * 1.4, l.pivot[2] || 0)];
        shadowed(() => { line(vert, { width: 1.4, dash: [4, 4], alpha: 0.8 * fade }); line(arc, { width: 2, alpha: fade }); });
        const m = arc[8]; if (m?.seen && fade > 0.5) L.add(`${num(Math.abs(th0) / RAD, 1, { trim: true })}°`, m.x + (th0 < 0 ? -10 : 10), m.y + 14, { color: ink, size: 14, weight: 800, align: th0 < 0 ? 'right' : 'left', pri: 7, maxPush: 16 });
      }
    }
  }
  // a height: a bar beside the drop, with its size (a plane's height, a cliff's, a well's depth)
  for (const bar of plan.bars || []) {
    // (as much of it as is in the picture: a frame that follows a stone down a deep well has only part of it in view)
    const ys = []; for (let i = 0; i <= 80; i++) ys.push(bar.y0 + ((bar.y1 - bar.y0) * i) / 80);
    const vis = ys.map((y) => ({ y, q: at(bar.x, y, bar.z || 0) })).filter(({ q }) => q.seen && q.y > -2 && q.y < h + 2);
    if (vis.length < 2) continue;
    // (upright on the screen, at its foot's x: a height is drawn plumb, never leaning with the perspective)
    const a = vis[0].q, b = { ...vis[vis.length - 1].q, x: a.x };
    shadowed(() => {
      line([a, b], { width: 2.2 });
      for (const y of [bar.y0, bar.y1]) { const q = at(bar.x, y, bar.z || 0); if (q.seen && q.y > 0 && q.y < h) line([{ ...q, x: a.x - 7 }, { ...q, x: a.x + 7 }], { width: 2.2 }); }
      if (bar.step) for (let y = bar.y0 + bar.step; y < bar.y1 - bar.step * 0.3; y += bar.step) { const q = at(bar.x, y, bar.z || 0); if (q.seen && q.y > 0 && q.y < h) line([{ ...q, x: a.x - 4 }, { ...q, x: a.x + 4 }], { width: 1.6 }); }
    });
    L.add(bar.label, (a.x + b.x) / 2 - 12, Math.max(20, Math.min(h - 20, (a.y + b.y) / 2)), { color: ink, size: 14, weight: 800, align: 'right', pri: 8, maxPush: 20 });
  }

  // the subject is always seen. Where it is under 7 px in radius in the picture (a parcel from 500 m, a stone at the
  // bottom of a deep well), or hidden — still inside what carries it, behind the grass, a fuselage, another body — it is
  // drawn at that size over itself: a ball as a ball, a parcel as a parcel, anything else as a marker of its own colour;
  // solid and outlined, never a ring round it
  const sb = bodies[0], sp = sb.pos(t), sz = sb.size || { lift: 0, r: 0.3 }, sc = at(sp.x, sp.y + (sz.lift || 0), sp.z || 0), MIN = Math.max(6, 7 * (h / 600));
  if (sc.seen) {
    const big = sb.vscaleAt && (sb.vscale ?? 1) === 1 ? sb.vscaleAt(t) : sb.vscale || 1, rpx = (sz.r || 0.3) * big * sc.s, held = !!sb.rides && t < sb.t0;
    // (whether it is hidden is a ray through the whole scene: asked again every 90 ms, not every frame — a marker that
    // comes or goes a few frames late is not seen to, and the ray was a tenth of every frame)
    const ms = globalThis.performance?.now?.() ?? Date.now(), seen = (plan._seen ||= { at: -1e9, v: true });
    if (o.visible && (ms - seen.at > 90 || ms < seen.at)) { seen.v = o.visible(sp.x, sp.y + (sz.lift || 0), sp.z || 0, (sz.r || 0.3) * big); seen.at = ms; }
    const hidden = held || (o.visible ? !seen.v : false);
    // (a stone falling down a well's shaft is grey on the shaft's dark stone: once it is below the lip, its marker goes with it)
    const wellP = (plan.shapes || []).find((q) => q.piece === 'well'), inShaft = !!wellP && sp.y < wellP.from[1] - 0.25;
    // (held at a car's window it is in the passenger's hand, seen there: no marker over the roof)
    const atWindow = held && rpx >= MIN * 0.6 && (plan.riders || []).some((r) => r.key === sb.key && r.spot === 'window');
    if ((rpx < MIN || hidden || inShaft) && !atWindow) {
      const R0 = inShaft ? Math.max(MIN * 1.3, Math.min(rpx, MIN * 1.7)) : Math.max(MIN, Math.min(rpx, MIN * 1.6));
      g.save(); g.lineWidth = 1.6; g.strokeStyle = '#1f1a14'; g.shadowColor = 'rgba(255,251,244,0.9)'; g.shadowBlur = 3;
      const fam = sb.family === 'bob' || sb.family === 'ball' ? 'ball' : sb.family;
      g.fillStyle = fam === 'ball' ? '#f2efe8' : fam === 'parcel' ? '#c89a5a' : fam === 'block' ? '#b07a48' : '#e0a33a';
      if (fam === 'parcel' || fam === 'block') {
        // (a box seen a little from above: its top lighter, a band of tape round it)
        const a = R0 * 1.05, b = R0 * 0.8, d = R0 * 0.45;
        g.beginPath(); g.rect(sc.x - a, sc.y - b + d * 0.5, 2 * a, 2 * b - d * 0.5); g.fill(); g.stroke();
        g.fillStyle = '#e2bf86'; g.beginPath(); g.moveTo(sc.x - a, sc.y - b + d * 0.5); g.lineTo(sc.x - a + d, sc.y - b - d * 0.5); g.lineTo(sc.x + a + d, sc.y - b - d * 0.5); g.lineTo(sc.x + a, sc.y - b + d * 0.5); g.closePath(); g.fill(); g.stroke();
        g.shadowBlur = 0; g.fillStyle = 'rgba(120,80,30,0.55)'; g.fillRect(sc.x - 1.5, sc.y - b + d * 0.5, 3, 2 * b - d * 0.5);
        g.restore();
      } else if (sb.sprite === 'stone') {
        // (a stone as a stone: a grey lump, lit from above, never a white ball)
        const lump = [1, 0.82, 0.95, 0.78, 1.05, 0.86, 0.92, 0.8];
        g.fillStyle = '#9a958c'; g.beginPath();
        lump.forEach((k, i) => { const a = (i / lump.length) * Math.PI * 2 + 0.3, x = sc.x + Math.cos(a) * R0 * k * 1.08, y = sc.y + Math.sin(a) * R0 * k * 0.9; if (i) g.lineTo(x, y); else g.moveTo(x, y); });
        g.closePath(); g.fill(); g.stroke(); g.shadowBlur = 0;
        g.fillStyle = 'rgba(255,255,255,0.28)'; g.beginPath(); g.ellipse(sc.x - R0 * 0.25, sc.y - R0 * 0.3, R0 * 0.45, R0 * 0.25, -0.3, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.ellipse(sc.x + R0 * 0.3, sc.y + R0 * 0.35, R0 * 0.5, R0 * 0.22, -0.2, 0, Math.PI * 2); g.fill();
        g.restore();
      } else {
      g.beginPath(); g.arc(sc.x, sc.y, R0, 0, Math.PI * 2); g.fill(); g.stroke(); g.shadowBlur = 0;
      if (fam === 'ball') { g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.arc(sc.x + R0 * 0.25, sc.y + R0 * 0.25, R0 * 0.62, 0, Math.PI * 2); g.fill(); }
      g.restore();
      }
    }
  }
  // a throw sideways (out of a car's window): the velocity's two horizontal parts, each its own dashed arrow with its
  // size — along the road (the car's) and across it (the throw) — beside the stage's one arrow for the two together
  if (flown && !o.done && sc.seen && t > sb.t0 && sb.flight && t < sb.flight[1]) {
    const v = sb.vel(t);
    if (Math.abs(v.z) > 0.3 && Math.abs(v.x) > 0.3) {
      const vmax = Math.max(...bodies.map((b) => Math.max(b.speed(b.t0 + 1e-6), b.speed(Math.min(b.tEnd, plan.tMax)), b.vPeak || 0)), 1e-6), vs = (0.24 * (D.reach || 10)) / vmax;
      const y = sp.y + (sz.lift || 0), z = sp.z || 0;
      const eA = at(sp.x + v.x * vs, y, z + v.z * vs), eV = at(sp.x, y + v.y * vs, z), lA = Math.hypot(eA.x - sc.x, eA.y - sc.y), lV = Math.hypot(eV.x - sc.x, eV.y - sc.y);
      const k = Math.min(1, (0.16 * h) / Math.max(lA, lV, 1e-9));
      const ex = at(sp.x + v.x * vs, y, z), ez = at(sp.x, y, z + v.z * vs);
      // (the part along the road only where the carrier's own arrow does not already say it: the same speed twice is clutter)
      const along = (plan.riders || []).map((r) => bodies.find((q) => q.key === r.host)).find(Boolean), same = along && Math.abs(along.speed(t) - Math.abs(v.x)) < 0.05;
      for (const [e, val] of same ? [[ez, Math.abs(v.z)]] : [[ex, Math.abs(v.x)], [ez, Math.abs(v.z)]]) {
        if (!e.seen) continue;
        const qx = sc.x + (e.x - sc.x) * k, qy = sc.y + (e.y - sc.y) * k;
        if (Math.hypot(qx - sc.x, qy - sc.y) < 14) continue;
        if (o.arrow) { g.save(); g.globalAlpha = 0.85; o.arrow(g, sc.x, sc.y, qx, qy, { color: P.vel, width: 2, head: 8, dash: [3, 4] }); g.restore(); }
        L.add(T`${num(val, 1)} [m s^-1]`, qx + (qx >= sc.x ? 8 : -8), qy + 14, { color: P.vel, size: 13, weight: 700, align: qx >= sc.x ? 'left' : 'right', pri: 5, maxPush: 24 });
      }
    }
  }
  // from the air: a plumb line from what is falling down to the ground under it, with how high it is now — the drop
  // reads as a height, not a slant across the fields
  // from the air: the plane over what it dropped — a faint line straight down from the one to the other, which says
  // without words that it is still under the plane (they go along at the same speed)
  if (plan.air && flown && sc.seen && sb.flight && t > sb.flight[0]) {
    const pl = bodies.find((q) => q.family === 'plane'), pp = pl && pl.pos(t), pq = pp && at(pp.x, pp.y, pp.z || 0);
    if (pq?.seen && pq.y < sc.y - 24) shadowed(() => line([pq, sc], { width: 1.4, dash: [3, 5], alpha: 0.6 }));
  }
  if (plan.air && flown && sc.seen && sb.flight && t > sb.flight[0] && t < sb.flight[1]) {
    const gq = at(sp.x, 0, sp.z || 0);
    if (gq.seen) {
      shadowed(() => line([sc, gq], { width: 1.6, dash: [5, 5], alpha: 0.85 }));
      g.save(); g.fillStyle = 'rgba(31,26,20,0.55)'; g.beginPath(); g.ellipse(gq.x, gq.y, 9, 3.5, 0, 0, Math.PI * 2); g.fill(); g.restore();
      if (sp.y > 15) L.add(`height ${T`${num(sp.y, 0)} [m]`}`, (sc.x + gq.x) / 2 + 10, (sc.y + gq.y) / 2, { color: ink, size: 13, weight: 800, align: 'left', pri: 6, maxPush: 24 });
    }
  }
  // a splash heard: the sound going back up the shaft from the water at its own speed, and the time it took the stone
  // and the sound, the engine's — the fall to the splash, the rest of the time the question gives
  const wellS = (plan.shapes || []).find((q) => q.piece === 'well'), splash = wellS && (plan.landings || []).find((e) => e.body === sb.key);
  if (wellS && splash && fin(plan.heard) && t >= splash.t) {
    const yW = splash.p[1], lip = wellS.from[1], up = Math.min(lip, yW + (t - splash.t) * plan.sound), xc = wellS.from[0] + wellS.width / 2;
    const tSound = plan.heard - splash.t;
    shadowed(() => {
      for (let k = 0; k < 3; k++) {
        const yk = up - k * 0.9; if (yk < yW) continue;
        const a = at(xc - wellS.width * 0.42, yk, 0), b = at(xc, yk + 0.35, 0), c2 = at(xc + wellS.width * 0.42, yk, 0);
        if (!a.seen || !c2.seen) continue;
        g.save(); g.globalAlpha = (1 - k * 0.3) * (up >= lip ? Math.max(0, 1 - (t - splash.t - (lip - yW) / plan.sound) * 2) : 1); g.strokeStyle = '#ffd166'; g.lineWidth = 3; g.beginPath(); g.moveTo(a.x, a.y); g.quadraticCurveTo(b.x, b.y, c2.x, c2.y); g.stroke(); g.restore();
      }
    });
    // (its way up the shaft, kept: a dashed line from the water, an arrowhead where the sound has got to — it is over in
    // a tenth of a second, so the line stays to say where it went)
    const xs = xc + wellS.width * 0.28, way = []; for (let i = 0; i <= 40; i++) way.push(at(xs, yW + 0.15 + ((up - yW - 0.15) * i) / 40, 0));
    const s1 = way[40], inView = way.filter((q) => q.seen && q.y > -4 && q.y < h + 4);
    if (inView.length > 1) shadowed(() => { line(inView, { color: '#ffd166', width: 3, dash: [9, 6] }); if (s1.seen && s1.y > 4 && s1.y < h) { g.save(); g.fillStyle = '#ffd166'; g.beginPath(); g.moveTo(s1.x, s1.y - 4); g.lineTo(s1.x - 7, s1.y + 10); g.lineTo(s1.x + 7, s1.y + 10); g.closePath(); g.fill(); g.restore(); } });
    const q = at(xc + wellS.width * 0.6, up < lip ? Math.min(up, lip - 0.5) : yW + 2.2, 0);
    if (q.seen) L.add(`the splash’s sound, rising at ${T`${num(plan.sound, 0)} [m s^-1]`}`, q.x + 10, q.y, { color: ink, size: 13, weight: 700, align: 'left', pri: 6, maxPush: 30 });
    if (fin(tSound) && tSound > 0) L.add(`falling ${T`${num(splash.t, 2)} [s]`} + sound rising ${T`${num(tSound, 2)} [s]`} = ${T`${num(plan.heard, 2, { trim: true })} [s]`}`, w / 2, h - 28, { color: ink, size: 15, weight: 800, align: 'center', pri: 9, maxPush: 0 });
  }
  // a pulse where it is let go, a ring where it lands
  for (const e of plan.events) {
    if (!fin(e.t) || !(e.kind === 'released' || e.kind === 'lands' || e.kind === 'collides')) continue;
    const age = t - e.t; if (age < 0 || age > 0.9 || (e.t < 1e-6 && e.kind === 'released')) continue;
    const q = at(e.p[0], e.p[1], e.p[2] || 0); if (!q.seen) continue;
    const u = age / 0.9, R = 10 + u * (e.kind === 'released' ? 26 : 44);
    g.save(); g.globalAlpha = (1 - u) * 0.9; g.strokeStyle = e.kind === 'released' ? '#ffffff' : P.mark || '#ffd166'; g.lineWidth = 3 * (1 - u) + 1;
    g.beginPath(); if (e.kind === 'lands') g.ellipse(q.x, q.y, R, R * 0.4, 0, 0, Math.PI * 2); else g.arc(q.x, q.y, R, 0, Math.PI * 2); g.stroke(); g.restore();
  }
  void w; void flown; void T;
}

export { landOf, heightAt, RAD };
