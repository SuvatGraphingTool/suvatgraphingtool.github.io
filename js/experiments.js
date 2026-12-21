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
//   claim   what it shows, in a sentence: on the cover
//   hands   opens straight onto the stage, armed
//   cover   its picture, by name, in js/render/covers.js

const REAL = 'Where this stops being the real thing';
const LEAD = 'The model is the A-level one, as everywhere on this site, and each of these is something it leaves out. None of it was computed.';

export const EXPERIMENTS = [
  { id: 'catch-the-ruler', group: 'fun', kit: 'ruler', hands: true, cover: 'ruler',
    name: 'Catch the ruler',
    sub: 'how fast are you?',
    you: 'Catch it',
    claim: 'A falling ruler is a clock. Where you catch it is how long you took to react.',
    note: 'A ruler is let go without warning and you catch it. It fell from rest, so the length that slipped through your fingers is s in s = ½gt², and the time you took is √(2s/g). About 20 cm is 0.2 s.',
    params: { L: 50, g: 9.81 },
    place: 'A school laboratory: a half-metre rule, and your hand',
    example: { L: '50', g: 9.81 },
    rate: 1,
    ending: {
      close: 'See the ruler',
      realTitle: REAL,
      realLead: LEAD,
      why: [
        ['The screen and the mouse', 'this ruler is drawn sixty times a second and your press takes a moment to arrive, so a time measured here runs a few hundredths of a second long. A real ruler has neither delay.'],
        ['Reading it by eye', 'on a real ruler the reading is good to a few millimetres at best, and at 20 cm a millimetre either way is half a thousandth of a second.'],
        ['Where it starts', 'the zero is taken to be exactly level with your fingers, at rest. Held a little high or low, every reading is out by that much.'],
        ['Guessing', 'a catch made by anticipating the drop is not a reaction. That is why the wait is a different length every time, and why a real test is repeated and averaged.'],
        ['No air resistance', 'over half a metre a ruler falling edge on loses almost nothing to the air, which is why this practical works so well.'],
      ],
      caveat: 'What the engine did compute: the time from the reading, the speed the ruler had reached, the same fall twice as long, and how far a car travels in that time at a steady speed.',
    } },
  { id: 'supply-drop', group: 'fun', kit: 'airdrop', hands: true, cover: 'airdrop',
    name: 'The supply drop',
    sub: 'let it go early',
    you: 'Let it go',
    claim: 'A crate let go from an aircraft keeps the aircraft’s speed, so it lands far beyond the point it was let go over.',
    note: 'An aircraft flies level over a snowfield towards a camp, and you let its crate go. It falls as if dropped from rest, and all the way down it carries on across at the aircraft’s speed, staying directly underneath. To hit the camp it has to go early.',
    params: { v: 35, h: 120, g: 9.81 },
    place: 'A snowfield, a research camp, and a supply plane coming in',
    example: { v: 35, h: 120, g: 9.81 },
    rate: 1,
    ending: {
      close: 'See the drop',
      realTitle: REAL,
      realLead: LEAD,
      why: [
        ['Air resistance', 'a real crate is slowed across as well as down, so it falls behind the aircraft and lands short of where this says. It is also why real supply drops use a parachute.'],
        ['Wind', 'a steady wind carries the crate with it for the whole fall. Nothing here has any.'],
        ['The aircraft holds its line', 'level, at one speed, straight at the target. A real pilot is climbing, turning or slowing as the load goes.'],
        ['A point, on flat ground', 'the crate has no size and does not tumble, bounce or slide, and the snow is level.'],
      ],
      caveat: 'What the engine did compute: the time of the fall from the height alone, how far the crate carries across in that time, where it lands, and its speed and direction as it does.',
    } },
];
