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
    note: 'A ruler is let go without warning and you catch it. It fell from rest, so the length that slipped through your fingers is s in s = ½gt², and that gives the time you took. About 20 cm is 0.2 s.',
    params: { L: 100, g: 9.81 },
    place: 'A school laboratory: a metre rule, and your hand',
    example: { L: '100', g: 9.81 },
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
        ['Air resistance', 'a real crate is slowed across as well as down, so it falls behind the aircraft and lands short of where this says. Real supply drops also use a parachute, which slows the fall and changes all of this.'],
        ['Wind', 'a steady wind carries the crate with it for the whole fall. Nothing here has any.'],
        ['The aircraft holds its line', 'level, at one speed, straight at the target. A real pilot is climbing, turning or slowing as the load goes.'],
        ['A point, on flat ground', 'the crate has no size and does not tumble, bounce or slide, and the snow is level.'],
      ],
      caveat: 'What the engine did compute: the time of the fall from the height alone, how far the crate carries across in that time, where it lands, and its speed and direction as it does.',
    } },
  { id: 'galileos-bells', group: 'fun', kit: 'bells', hands: true, cover: 'bells',
    name: 'Galileo’s bells',
    sub: 'hear acceleration',
    you: 'Place the bells',
    claim: 'A ball let go down a slope rings bells as it passes. Space them evenly and they ring faster and faster; space them 1, 4, 9, 16 and the beat is steady.',
    note: 'A ball is let go from rest down a gentle slope, under four bells you can move. It covers s = ½at², so in one, two, three and four beats it has gone 1, 4, 9 and 16 units. Bells at those marks ring a steady beat; the gaps between them run 1, 3, 5, 7.',
    params: { theta: 6, L: 4, g: 9.81 },
    place: 'A study in Tuscany: a grooved beam, four bells and a pendulum',
    example: { theta: 6, L: 4, g: 9.81 },
    rate: 1,
    ending: {
      close: 'See the plane',
      realTitle: REAL,
      realLead: LEAD,
      why: [
        ['A real ball rolls', 'so some of what it gains goes into spinning. On a flat track it speeds up at five sevenths of g sin θ, and in a groove at less still. Every time is longer by the same factor, so the rhythm, and the ratios 1 : 4 : 9 : 16, are exactly as here.'],
        ['Friction, and the bells', 'the groove takes a little from the ball and so does each bell it strikes. On a real plane the last gaps come out slightly long.'],
        ['The history', 'the plane with bells that survives in Florence was made in the early nineteenth century. No document shows Galileo ran it in this form; he timed his own with a water clock, and wrote that the distances went as the squares of the times.'],
        ['The beat is judged by ear', 'a real plane is tuned by listening, and moving a bell until the rhythm sounds right. Steady here means the gaps agree to within six parts in a hundred.'],
      ],
      caveat: 'What the engine did compute: the acceleration down the slope, the time each bell rings, the gaps between rings, and where the bells would hang for a steady beat on this plane.',
    } },
  { id: 'hammer-and-feather', group: 'fun', kit: 'moondrop', hands: true, cover: 'moondrop',
    name: 'Hammer and feather',
    sub: 'on the Moon',
    you: 'Lift and let go',
    claim: 'With no air, a hammer and a feather let go together land together. Apollo 15 did it on the Moon in 1971.',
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
    claim: 'A ball fired straight up from a rolling cart comes down into the cart, however fast the cart is going. Unless the cart slows.',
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
    claim: 'An arrow aimed straight at an apple passes under it, by exactly the distance it fell on the way. To hit, the aim has to be above the apple by the fall.',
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
  { id: 'human-cannonball', group: 'fun', kit: 'cannonball', hands: true, cover: 'cannonball',
    name: 'The human cannonball',
    sub: 'where does the net go?',
    you: 'Place the net',
    claim: 'Whatever leaves a cannon is a projectile, so the place it comes down is known before it is fired. The net has to be standing there already.',
    note: 'Before a performer climbs into the cannon, a dummy of the same weight is fired to check where the net belongs. It leaves the barrel at a known speed and angle, and from there it is a projectile: up and across are worked separately, and the flight comes back down to the net’s height at one distance only.',
    params: { u: 20, theta: 40, g: 9.81 },
    place: 'A showground: a cannon, a catch net, and a test dummy in a crash helmet',
    example: { u: 20, theta: 40, g: 9.81 },
    rate: 1,
    ending: {
      close: 'See the flight',
      realTitle: REAL,
      realLead: LEAD,
      why: [
        ['Air resistance', 'a body moving this fast is slowed by the air, so a real flight comes down short of where this says. It is one reason a real crew fires a dummy first and moves the net to where it lands.'],
        ['The cannon', 'a circus cannon does not use gunpowder. A spring or compressed air drives a platform up the barrel, and the bang and the smoke are added for the show. The push is hardest at the start, not even all the way as it is taken here.'],
        ['A body, not a point', 'the performer is taken as a particle. A real one turns in the air to land on their back, and it is their centre of mass that follows the curve.'],
        ['How far it has been done', 'the longest flight on record is 59.43 m, in 2018. Nothing here was fitted to it.'],
      ],
      caveat: 'What the engine did compute: the acceleration in the barrel, the two parts of the launch velocity, the height of the flight, where it comes back down to the net’s height, and, if the net is not there, where it reaches the ground.',
    } },
];
