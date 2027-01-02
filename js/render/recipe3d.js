// recipe3d.js — a recipe's place and things, as the 3D stage builds them.
//
// The composer (js/compose/registry.js) has some sixty backdrops and eighty
// figures. The 3D stage does not model each: it has a dozen SETTINGS — a field,
// a cliff over the sea, a rock face over a valley, a stone tower, a building, a
// table in a room, a hall, a deck over the water, a road, the desert, the Moon,
// snow — and a dozen MOVERS (each ball as itself, a stone, an apple, a parcel,
// a person, a car, a lorry). PLACE3 says which setting each backdrop is drawn
// as, FIGURE3 which mover each figure is; a backdrop or figure not listed falls
// back to the field and the parcel, never to bare blocks. Adding a backdrop to
// the registry costs one line here.
//
// Nothing here moves anything (rule 4): the movers are the engine's, read by
// js/render/stage3.js; this only says what they look like and what they stand on.

import { FIGURES } from '../compose/registry.js';

/* Each backdrop: the setting, its hour, its edge (what something launched from a height stands on), the dressing
   (js/render/sets3d, by its name) and, where it differs from grass, the ground's colour. */
const FIELD = { backdrop: 'field', set: 'field' };
const SEA = { backdrop: 'sea', mood: 'day', edge: 'deck' };
export const PLACE3 = {
  ground: FIELD, orchard: FIELD, forest: { ...FIELD, mood: 'evening' }, garden: FIELD, farm: { ...FIELD, mood: 'evening' }, playground: FIELD,
  golf: FIELD, pitch: FIELD, rugby: FIELD, stadium: FIELD, cricket: FIELD, court: FIELD, fairground: { ...FIELD, mood: 'evening' }, treehouse: { ...FIELD, edge: 'tower' },
  highjump: FIELD, air: { ...FIELD, mood: 'day' },
  cliff: { backdrop: 'field', set: 'coast', mood: 'sunset', edge: 'cliff' },
  mountain: { backdrop: 'field', mood: 'evening', edge: 'rock', ground: '#6f8a5a' }, canyon: { backdrop: 'field', mood: 'desert', edge: 'rock', ground: '#b07a4a' },
  quarry: { backdrop: 'field', mood: 'day', edge: 'rock', ground: '#a8a49a' }, waterfall: { backdrop: 'field', mood: 'evening', edge: 'rock' },
  dam: { backdrop: 'field', mood: 'evening', edge: 'building' }, volcano: { backdrop: 'field', mood: 'dusk', edge: 'rock', ground: '#3a3634' },
  tower: { backdrop: 'field', set: 'castle', mood: 'evening', edge: 'tower' }, castle: { backdrop: 'field', set: 'castle', mood: 'evening', edge: 'tower' },
  lighthouse: { ...SEA, edge: 'tower', mood: 'sunset' }, well: { backdrop: 'field', edge: 'tower' }, mineshaft: { backdrop: 'field', edge: 'tower', mood: 'evening' },
  bridge: { backdrop: 'field', mood: 'evening', edge: 'building' }, house: { backdrop: 'field', edge: 'building', mood: 'evening' },
  city: { backdrop: 'road', mood: 'evening', edge: 'building', city: true }, carpark: { backdrop: 'road', edge: 'building' }, site: { backdrop: 'field', edge: 'building', ground: '#7a6a52' },
  table: { backdrop: 'room', edge: 'table' }, room: { backdrop: 'room', edge: 'table' },
  hall: { backdrop: 'room', hall: true }, arena: { backdrop: 'room', hall: true }, circus: { backdrop: 'room', hall: true },
  board: { ...SEA, edge: 'tower', mood: 'day' },
  sea: SEA, ship: { ...SEA, mood: 'sunset' }, oilrig: SEA, pier: SEA, harbour: { ...SEA, mood: 'evening' }, lake: { ...SEA, mood: 'evening' }, polar: { ...SEA, ground: '#cfe2ef' }, island: SEA,
  beach: { backdrop: 'field', mood: 'day', ground: '#d9c79c' },
  road: { backdrop: 'road' }, runway: { backdrop: 'road', mood: 'day' }, skatepark: { backdrop: 'road' }, rails: { backdrop: 'road', mood: 'evening' },
  desert: { backdrop: 'field', set: 'desert', mood: 'desert', ground: '#c8a46a' },
  moon: { backdrop: 'field', mood: 'moon', ground: '#8e9096' }, planet: { backdrop: 'field', mood: 'moon', ground: '#6e6a7a' }, mars: { backdrop: 'field', mood: 'mars', ground: '#a85a36' },
  snow: { backdrop: 'field', mood: 'day', ground: '#eef2f6' },
};
/** whoever and whatever goes by itself: nobody stands there having thrown it */
const NO_THROWER = /\b(?:skier|snowboarder|skateboarder|cyclist|rider|surfer|diver|person|man|woman|boy|girl|motorcycle|motorbike|bus|tractor|truck|train|snowmobile|speedboat|jet ski|boat|van|rocket|firework|horse|dog|cat|bird|fish|dolphin|salmon|frog|penguin|plane|helicopter)s?\b/;
export const placeOf3 = (name) => PLACE3[name] || FIELD;

/* Each figure: the mover it is drawn as. Anything not here is a parcel-sized thing of its own colour. */
const PEOPLE = ['runner', 'cyclist', 'skier', 'snowboarder', 'diver', 'skateboarder', 'horse'];
const VEHICLES = { car: 'car', bus: 'truck', lorry: 'truck', tractor: 'car', monsterTruck: 'car', motorcycle: 'car', snowmobile: 'car', train: 'truck', speedboat: 'car', jetski: 'car' };
export const FIGURE3 = {
  ball: 'football', football: 'football', volleyball: 'football', rugbyBall: 'football', tennisBall: 'tennisBall', cricketBall: 'cricketBall', baseball: 'cricketBall', hockeyBall: 'cricketBall',
  basketball: 'basketball', golfBall: 'golfBall', shot: 'shot', particle: 'shot', marble: 'shot', coin: 'shot', hammer: 'shot', bullet: 'bullet',
  stone: 'stone', brick: 'stone', hailstone: 'stone', snowball: 'snowball', apple: 'apple', coconut: 'stone', egg: 'snowball', waterBalloon: 'apple',
  monkey: 'monkey', banana: 'banana',
  ...Object.fromEntries(PEOPLE.map((p) => [p, 'jumper'])), ...VEHICLES,
};
export const figureOf3 = (name) => FIGURE3[name] || 'parcel';

/* THE THING ITSELF. Everything FIGURE3 does not have is a parcel there, and several it has are only near (a motorcycle
   was a car, a coin a steel ball). So a composed scene's cup was a cardboard box. Only the movers that are the thing
   itself are used; any other is drawn by its name, as a described scene draws it (js/render/world3d.js 'named'). */
const ITSELF = new Set(['ball', 'football', 'volleyball', 'tennisBall', 'cricketBall', 'baseball', 'hockeyBall', 'basketball', 'golfBall', 'shot', 'particle', 'marble', 'bullet', 'stone', 'hailstone', 'snowball', 'apple', 'monkey', 'banana', 'runner', 'diver', 'car', 'lorry', 'parcel']);
const BOXES = /^(?:(?:cardboard|wooden|plastic|big|large|small) )?(?:parcel|package|box|carton|packet)$/;
/** the mover for one of a recipe's objects: { sprite, noun? } */
export function moverOf3(o) {
  const fig = o?.figure, name = fig === 'thing' ? String(o.thing || '').trim() : String(FIGURES[fig]?.label || fig || '').replace(/^(?:an?|the) /, '');
  if (!name || BOXES.test(name)) return { sprite: fig === 'thing' || !fig ? 'parcel' : figureOf3(fig) };
  return ITSELF.has(fig) ? { sprite: figureOf3(fig) } : { sprite: 'named', noun: name };
}

/** Stand a composed scene's place and things in: the backdrop, the hour, the dressing, the edge it is launched from. */
export function dressRecipe(like, r) {
  if (!like || !r) return like;
  const P = placeOf3(r.backdrop), sc = like.scene;
  sc.backdrop = P.backdrop; if (P.mood && !sc.mood) sc.mood = P.mood; if (P.set) sc.set = P.set; if (P.ground) sc.ground = P.ground;
  const objs = r.objects || [];
  like.bodies.forEach((b, i) => { const o = objs[i]?.figure ? objs[i] : objs[0]; if (o?.figure) Object.assign(b, moverOf3(o), { least: P.backdrop === 'room' ? 0.28 : 0.45 }); });
  // what it is launched from: the edge at its height (the engine's start), and whoever throws it standing there
  const b0 = like.bodies[0], p0 = b0.pos(0), h = p0.y;
  sc.props = sc.props.filter((p) => p.kind !== 'tower' && p.kind !== 'person');
  if (h > 0.3 && P.edge) {
    const w = Math.max(2.4, Math.min(12, h * 0.2));
    if (P.edge === 'cliff') sc.props.push({ kind: 'cliff', x: p0.x + 0.15, h });
    else if (P.edge === 'rock') sc.props.push({ kind: 'cliff', x: p0.x + 0.15, h, sea: false, rock: true });
    else if (P.edge === 'tower') sc.props.push({ kind: 'tower', x: p0.x + 0.15, h, w });
    else if (P.edge === 'building') sc.props.push({ kind: 'building', x: p0.x + 0.15, h, w: Math.max(6, w * 1.4) });
    else if (P.edge === 'table') sc.props.push({ kind: 'table', x: p0.x + 0.1, h });
    else if (P.edge === 'deck') sc.props.push({ kind: 'deck', x: p0.x + 0.15, h });
  } else if (h > 0.3 && P.backdrop !== 'room') sc.props.push({ kind: 'building', x: p0.x + 0.15, h, w: Math.max(4, h * 0.3), wall: true });
  // indoors, at arm's length, a ball is its own size (outdoors each is drawn larger than life, to be seen across a field)
  if (P.backdrop === 'room') for (const b of like.bodies) { const r0 = { shot: 0.012, golfBall: 0.021, tennisBall: 0.033, cricketBall: 0.036, football: 0.11, basketball: 0.12, apple: 0.04, stone: 0.03, snowball: 0.04 }[b.sprite]; if (r0) b.size = { lift: r0, r: r0, top: 2 * r0 }; }
  // a city: the streets' other buildings behind, lower and higher, set back from the motion
  if (P.city) { const q = (i) => ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1, span = Math.max(40, (sc.box.xHi - sc.box.xLo) * 1.6); for (let i = 0; i < 9; i++) sc.props.push({ kind: 'building', x: sc.box.xLo - 10 + (i * span) / 8 + q(i) * 6, h: 8 + q(i + 20) * 26, w: 8 + q(i + 40) * 7, z: -(22 + q(i + 60) * 30) }); }
  if (P.backdrop === 'room') { sc.room = { x0: sc.box.xLo - 2, x1: sc.box.xHi + 2, h: Math.max(3.1, sc.box.yHi + 0.8) }; if (P.hall) sc.room.hall = true; }
  const thrown = !!objs[0] && !['car', 'truck', 'jumper'].includes(b0.sprite) && !['apple', 'snowball'].includes(b0.sprite) && !(b0.sprite === 'named' && NO_THROWER.test(b0.noun)) && P.edge !== 'table';
  if (thrown && like.bodies.length === 1) sc.props.push({ kind: 'person', x: p0.x - 0.7, y: Math.max(h, 0) });
  // a vehicle that leaves an edge drives off it: the car's own wheels are on the ground it leaves
  return like;
}
