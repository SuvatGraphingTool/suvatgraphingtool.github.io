// experiments.js — the experiments: each one a classic demonstration that the
// student starts with their own hand.
//
// The first two were hand-built among the twelve and still are (Monkey vs
// Hunter, Dropping vs Firing a Bullet, in js/scenarios.js). These are built
// since, each through a kit (js/kits/), exactly as a library scenario is —
// its own engine in js/core/, its own stage in js/render/ — with one thing
// added: the kit has a `hand`, the rig on the stage that the student works,
// and the clock does not start until they have (see armHand in js/app.js).
//
// They are kept apart from SCENARIOS (the twelve stay twelve) and from
// LIBRARY (these name no exam paper, and Ask Suvat's catalogue of the library
// is not theirs to change). The research, the rules they keep and the plan
// are in design/experiments.md.
//
//   you     what the student does, in three words: on the cover
//   claim   its punchline, what you see happen, in nine words at most: on the cover
//   hands   opens straight onto the stage, armed
//   cover   its picture, by name, in js/render/covers.js

import { LABS } from './labs.js';
import { WONDERS } from './wonders.js';

const REAL = 'Where this stops being the real thing';
const LEAD = 'The model is the A-level one, as everywhere on this site, and each of these is something it leaves out. None of it was computed.';

export const EXPERIMENTS = [
  { id: 'hammer-and-feather', group: 'fun', kit: 'moondrop', hands: true, cover: 'moondrop',
    name: 'Hammer and feather',
    sub: 'on the Moon',
    you: 'Lift and let go',
    claim: 'With no air, feather and hammer land together.',
    note: 'An astronaut holds out a 1.32 kg hammer and a falcon’s feather and lets both go. Each one’s weight is mg and the same m is what has to be moved, so a = g for both: one free fall, twice, and they land together.',
    params: { h: 1.6, g: 1.62 },
    place: 'The plain at Hadley, on the Moon, 2 August 1971',
    example: { h: 1.6, g: 1.62 },
    rate: 1,
    ending: {
      close: 'See the drop',
      realTitle: REAL,
      realLead: LEAD,
      why: [
        ['On the Earth, in air', 'the feather loses, badly. That is the air, not gravity: its drag is large beside the feather’s tiny weight and small beside the hammer’s. Take the air away, as a vacuum chamber does, and they land together on the Earth as well.'],
        ['On the Moon there is almost none', 'so this is one of the few places the model with no air resistance is not a simplification at all.'],
        ['Points, let go at the same instant', 'each is taken as a particle let go from rest at exactly the same height at the same moment. Two gloved hands are never quite that tidy.'],
        ['g is one number', 'taken as the same all the way down, which over a metre or two it is.'],
      ],
      caveat: 'What the engine did compute: each one’s acceleration from its own weight and mass, the time of the fall, the speed they land at, and the same drop at the Earth’s g.',
    } },
  { id: 'ballistic-cart', group: 'fun', kit: 'cart', hands: true, cover: 'cart',
    name: 'The cart that catches its own ball',
    sub: 'fired straight up, from a moving cart',
    you: 'Send the cart off',
    claim: 'Fire the ball up. The cart catches it.',
    note: 'A cart rolls along a track and fires a ball straight up as it passes a gate. The ball leaves with the cart’s speed along the track as well, and keeps it, so it comes down where the cart has got to. Put felt on the track and the cart slows, the ball does not, and it lands ahead.',
    params: { v: 1.2, u: 3.2, g: 9.81 },
    place: 'A laboratory bench: a track, a cart with a funnel, and a light gate',
    example: { v: 1.2, u: 3.2, g: 9.81 },
    rate: 0.6,
    ending: {
      close: 'See the flight',
      realTitle: REAL,
      realLead: LEAD,
      why: [
        ['The cart keeps its speed', 'on a real track it slows a little all the time, from friction at its axles, so a real ball lands a few millimetres ahead even on bare rail. The funnel is wide enough to forgive that.'],
        ['Straight up', 'the launcher is taken to fire exactly at right angles to the track. A tilt of a single degree sends the ball forwards or back by a few centimetres, most of the funnel’s width.'],
        ['Air resistance', 'at these speeds, over half a second, it changes the landing by less than the ball’s own width.'],
        ['A level track', 'on a tilted one both the ball and the cart gain speed down the slope, and it still lands in the cart. That is another experiment.'],
      ],
      caveat: 'What the engine did compute: how long the ball is in the air and how high it rises, how far the ball and the cart each travel along the track in that time, and the gap between them when it comes down.',
    } },
  { id: 'aim-above-the-apple', group: 'fun', kit: 'bow', hands: true, cover: 'bow',
    name: 'Aim above the apple',
    sub: 'straight at it goes under',
    you: 'Aim and let go',
    claim: 'Aim straight at it and you miss.',
    note: 'An archer shoots at an apple hung on a barn wall. The arrow leaves along the line it is aimed on and falls away from that line the whole way across: by ½gT², where T is the time it takes to get there. The apple stays where it is, so the aim has to be above it by that much. (The monkey, in its own experiment, let go and fell with the shot; an apple on a wall does not.)',
    params: { u: 30, D: 18, H: 2.4, g: 9.81 },
    place: 'A farmyard: a bow, a barn eighteen metres off, and an apple on its corner post',
    example: { u: 30, D: 18, H: 2.4, g: 9.81 },
    rate: 0.3,
    ending: {
      close: 'See the shot',
      realTitle: REAL,
      realLead: LEAD,
      why: [
        ['The monkey and the apple', 'aim straight at a monkey that lets go as you shoot and you hit it, because it falls exactly as far as the shot does. The apple does not fall, so the same aim passes underneath. It is one rule, seen twice.'],
        ['Air resistance', 'a real arrow slows a little on the way, so it takes longer to arrive and falls further than this says. Its feathers are there to keep it pointing along its path, and they add to the drag.'],
        ['A bow’s sight', 'a real archer does not point the arrow at the target either. A bow’s sight is set so that when the eye, the sight and the target are in line, the arrow is already pointing a little above. It is reset for each distance, for exactly this reason.'],
        ['A point, not a shaft', 'the arrow is taken as its own point. A real one is most of a metre long, bends as it leaves the string, and turns to follow its path.'],
        ['One speed', 'the arrow is taken to leave at the same speed however it is aimed. A real bow, drawn the same, comes close to that.'],
      ],
      caveat: 'What the engine did compute: how long the arrow is in the air, how far it falls below its aim in that time, where it arrives, and, when there is one, the aim that hits.',
    } },
  ...LABS.map((x) => ({ id: x.id, group: 'fun', kit: `lab-${x.lab}`, hands: true, cover: `lab:${x.lab}`,
    name: x.name, sub: x.sub, you: x.you, claim: x.claim, note: x.note, params: x.example, place: x.place, example: x.example,
    ending: {
      close: 'See the stage',
      realTitle: REAL,
      realLead: LEAD,
      why: [
        ['Air resistance', 'nothing here is slowed by the air. Real things are, a little or a lot, and the faster and lighter they are the more it shows.'],
        ['Points, not things', 'each mover is taken as a single point, with no size, no spin and nothing that bends or slips.'],
        ['One g, flat ground', 'gravity is taken as the same everywhere on the stage, and the ground as level.'],
      ],
      caveat: 'What the engine did compute: every time, distance and speed on the stage, in the table and in the working.',
    } })),
  ...WONDERS.map((x) => ({ id: x.id, group: 'fun', kit: `wonder-${x.wonder}`, hands: true, about: x.about, cover: `wonder:${x.wonder}`,
    name: x.name, sub: x.sub, you: x.you, claim: x.claim, note: x.note, params: x.example, place: x.place, example: x.example,
    ending: { close: 'See the stage', realTitle: REAL, realLead: LEAD, why: x.why, caveat: x.caveat } })),
];
