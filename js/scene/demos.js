// scene/demos.js — the nine prompts of the draw-anything research, written as
// scene descriptions (js/scene/ir.js), the way the reader is to write them.
//
// They are what the 3D drawing of a scene (js/scene/like3d.js) is checked on:
// the dev page dev/scene3d.html opens any of them by ?demo=…, and
// test/scene3d.test.mjs builds each one. The physics of each is held to a hand
// calculation in test/scene.test.mjs; nothing here is a number the engine does
// not work out from them.

export const DEMOS = {
  'car-window': {
    title: 'A ball thrown sideways out of a car window',
    prompt: 'A car drives along a road at 20 m/s. After 1 s a passenger throws a ball sideways out of the window at 5 m/s. Where does it land?',
    scene: { course: [{ piece: 'ground', surface: 'road' }], things: [
      { id: 'car', is: 'car', moves: { speed: 20, dir: 'left' } },
      { id: 'ball', is: 'ball', start: { in: 'car', spot: 'window', when: 1 }, launch: { speed: 5, dir: 'sideways' } }],
      asks: [{ q: 'time', thing: 'ball' }, { q: 'distance', thing: 'ball', along: 'ground' }] },
  },
  train: {
    title: 'A ball thrown straight up on a moving train',
    prompt: 'A man standing on an open wagon of a train moving at 15 m/s throws a ball straight up at 8 m/s and catches it at the height he threw it from.',
    scene: { course: [{ piece: 'ground', surface: 'rails' }], things: [
      { id: 'train', is: 'train', moves: { speed: 15 } },
      { id: 'ball', is: 'ball', start: { in: 'train', spot: 'hand' }, launch: { speed: 8, dir: 'up' }, story: [{ do: 'ride', on: 'train', until: 0 }, { do: 'release', speed: 8, dir: 'up' }, { do: 'fly', until: { height: 2.8, dir: 'down' } }] }],
      asks: [{ q: 'time', thing: 'ball', at: 'height' }, { q: 'distance', thing: 'ball', at: 'height', from: 'train', along: 'ground' }] },
  },
  well: {
    title: 'A stone dropped down a well',
    prompt: 'A stone is dropped down a well and the splash is heard 3 s later. The speed of sound is 340 m/s. How deep is the well?',
    scene: { g: 9.81, course: [{ piece: 'well', depth: '?' }], things: [{ id: 'stone', is: 'stone', start: { at: 'well.top' } }],
      given: [{ thing: 'stone', at: 'lands', heard: 3, c: 340 }], asks: [{ q: 'time', thing: 'stone' }] },
  },
  plane: {
    title: 'A parcel dropped from a plane',
    prompt: 'A plane flying horizontally at 80 m/s, 500 m up, drops a parcel. How long does it fall, and how far ahead does it land?',
    scene: { course: [{ piece: 'ground' }], things: [{ id: 'plane', is: 'plane', start: { air: 500 }, moves: { speed: 80 } }, { id: 'parcel', is: 'parcel', start: { in: 'plane', height: 0 } }],
      asks: [{ q: 'time', thing: 'parcel' }, { q: 'distance', thing: 'parcel', along: 'ground' }] },
  },
  skier: {
    title: 'A skier off a ramp onto a slope',
    prompt: 'A skier leaves a 20° ramp at 15 m/s and lands on a slope falling away at 30° below the lip. How far down the slope does she land?',
    scene: { course: [{ piece: 'ramp', angle: 20, length: 4 }, { piece: 'slope', angle: 30 }], things: [{ id: 'skier', is: 'skier', start: { at: 'ramp.lip' }, launch: { speed: 15, angle: 20 } }],
      asks: [{ q: 'distance', thing: 'skier', along: 'ground' }, { q: 'time', thing: 'skier' }] },
  },
  spring: {
    title: 'A block down a rough slope into a spring',
    prompt: 'A 2 kg block slides from rest down a 5 m rough slope at 30° (μ = 0.2), along 2 m of smooth floor and into a spring of stiffness 500 N/m. Find the greatest compression.',
    scene: { course: [{ piece: 'slope', angle: 30, length: 5, mu: 0.2 }, { piece: 'spring', k: 500, gap: 2 }], things: [{ id: 'block', is: 'block', mass: 2, start: { at: 'slope.top' },
      story: [{ do: 'slide', on: 'slope' }, { do: 'slide', on: 'spring.floor', until: { distance: 2 } }, { do: 'spring', on: 'spring' }] }],
      links: [{ id: 'spring', is: 'spring', k: 500 }], asks: [{ q: 'compression', thing: 'block', at: 'compressed' }] },
  },
  pendulum: {
    title: 'A pendulum bob strikes another',
    prompt: 'A bob of mass 2 kg on a 1 m string is let go with the string at 60° to the vertical. At the bottom it strikes an equal bob hanging at rest; e = 0.8. How high does each rise?',
    // two strings side by side on a stand 1.3 m high, a bob's width apart, so the bobs just touch where they hang (a
    // Newton's cradle); each bob 2 kg of brass (8500 kg/m³), so 7.7 cm across — drawn the size it is, and big enough to see
    scene: { course: [{ piece: 'ground', length: 0.0766 }, { piece: 'ground' }], things: [
      { id: 'A', is: 'bob', mass: 2, radius: 0.0383, start: { hangs: 'sA' }, story: [{ do: 'swing', on: 'sA', until: 'bottom' }, { do: 'hit', thing: 'B', e: 0.8 }, { do: 'swing', on: 'sA', until: 'turn' }] },
      { id: 'B', is: 'bob', mass: 2, radius: 0.0383, start: { hangs: 'sB' }, story: [{ do: 'wait', until: 'hit', by: 'A' }, { do: 'swing', on: 'sB', until: 'turn' }] }],
      links: [{ id: 'sA', is: 'string', length: 1, angle: -60, holds: 'A', pivot: 'ground.start', above: 1.3 }, { id: 'sB', is: 'string', length: 1, angle: 0, holds: 'B', pivot: 'ground2.start', above: 1.3 }],
      asks: [{ q: 'height', thing: 'B' }] },
  },
  'goat-bus': {
    title: 'A goat jumps onto a bus',
    prompt: 'A goat leaps from a rock 0.8 m high at 9 m/s at 60° above the horizontal. A bus 3 m high and 12 m long stands 4 m away. Does it land on the roof?',
    scene: { course: [{ piece: 'ground', length: 0.001 }, { piece: 'box', is: 'bus', gap: 4, length: 12, height: 3 }, { piece: 'ground' }], things: [{ id: 'goat', is: 'goat', start: { at: 'ground.start', height: 0.8 }, launch: { speed: 9, angle: 60 } }],
      asks: [{ q: 'time', thing: 'goat' }] },
  },
  'lorry-motorway': {
    title: 'A ball thrown up from a lorry on a motorway',
    prompt: 'A lorry travels along a motorway at 25 m/s. A man on its flat back throws a ball straight up at 6 m/s. How far along the motorway does the ball travel before it comes back down to his hand?',
    scene: { course: [{ piece: 'ground', is: 'motorway' }], things: [
      { id: 'lorry', is: 'lorry', moves: { speed: 25 } },
      { id: 'ball', is: 'ball', start: { in: 'lorry', spot: 'hand' }, launch: { speed: 6, dir: 'up' }, story: [{ do: 'ride', on: 'lorry', until: 0 }, { do: 'release', speed: 6, dir: 'up' }, { do: 'fly', until: { height: 2.8, dir: 'down' } }] }],
      asks: [{ q: 'distance', thing: 'ball', along: 'ground' }] },
  },
  'plank-highway': {
    title: 'A plank falls sideways off a truck on a highway',
    prompt: 'A truck drives along a highway at 20 m/s. A plank is pushed sideways off its side at 4 m/s. How long does it fall?',
    scene: { course: [{ piece: 'ground', is: 'highway' }], things: [
      { id: 'truck', is: 'truck', moves: { speed: 20, dir: 'left' } },
      { id: 'plank', is: 'plank', start: { in: 'truck', spot: 'deck' }, launch: { speed: 4, dir: 'sideways' } }],
      asks: [{ q: 'time', thing: 'plank' }] },
  },
  crane: {
    title: 'A crane lets go of a car over a cliff',
    prompt: 'A crane on a 40 m cliff swings a 1200 kg car on a 12 m cable from 40° and lets go at the top of the swing, out over the sea. How long does it fall?',
    scene: { course: [{ piece: 'cliff', height: 40 }, { piece: 'water' }], things: [{ id: 'car', is: 'car', mass: 1200, start: { hangs: 'cable' },
      story: [{ do: 'swing', on: 'cable', until: 'turn' }, { do: 'release' }, { do: 'fly' }] }],
      // (the jib 18 m over the cliff's edge: the car swings clear of the cliff top, 6 m over it at the bottom of the swing)
      links: [{ id: 'cable', is: 'string', length: 12, angle: -40, holds: 'car', pivot: 'cliff.edge', above: 18 }],
      asks: [{ q: 'time', thing: 'car', at: 'lands' }] },
  },
  'car-cliff': {
    title: 'A ball thrown from a car on a cliff top into the sea',
    prompt: 'A car is parked on top of a 100 m cliff. A ball is thrown from its window at 8 m/s at 40° above the horizontal, out over the sea. How long until it hits the water?',
    scene: { course: [{ piece: 'cliff', height: 100 }, { piece: 'water' }], things: [{ id: 'car', is: 'car', start: { at: 'cliff.edge', along: -3 } },
      { id: 'ball', is: 'ball', start: { in: 'car', spot: 'window' }, launch: { speed: 8, angle: 40 } }],
      asks: [{ q: 'time', thing: 'ball' }] },
  },
  'plane-landing': {
    title: 'A plane landing on a runway',
    prompt: 'A plane is landing on a runway.',
    scene: { course: [{ piece: 'ground', is: 'runway' }], things: [{ id: 'plane', is: 'plane', story: [{ do: 'land' }] }], set: [{ kind: 'runway' }], asks: [{ q: 'distance', thing: 'plane' }] },
  },
  'plane-night': {
    title: 'A plane landing on a runway 30 m wide, at night',
    prompt: 'A plane is landing on a runway. Make the runway 30 m wide and put it at night.',
    scene: { course: [{ piece: 'ground', is: 'runway' }], things: [{ id: 'plane', is: 'plane', story: [{ do: 'land' }] }], set: [{ kind: 'runway', width: 30 }, { kind: 'sky', time: 'night' }], asks: [{ q: 'distance', thing: 'plane' }] },
  },
  'lane-road': {
    title: 'A ball thrown from a car on a narrow road',
    prompt: 'A car drives along a road 3 m wide at 20 m/s. A passenger throws a ball sideways out of the window at 5 m/s.',
    scene: { course: [{ piece: 'ground', surface: 'road' }], things: [
      { id: 'car', is: 'car', moves: { speed: 20, dir: 'left' } },
      { id: 'ball', is: 'ball', start: { in: 'car', spot: 'window', when: 1 }, launch: { speed: 5, dir: 'sideways' } }],
      set: [{ kind: 'road', width: 3, lanes: 1 }], asks: [{ q: 'time', thing: 'ball' }] },
  },
  'prop-takeoff': {
    title: 'A propeller plane taking off from a runway',
    prompt: 'A propeller plane takes off from the runway, 3000 N from the engine.',
    scene: { course: [{ piece: 'ground', is: 'runway' }], set: [{ kind: 'runway' }], things: [{ id: 'plane', is: 'propeller plane', story: [{ do: 'take off', thrust: 3000 }] }], asks: [{ q: 'distance', thing: 'plane' }] },
  },
  // ── the scenes people ask Ask Suvat for most, beyond the ones above (held to the same bar) ──
  lift: {
    title: 'A lift rising from rest',
    prompt: 'A lift of mass 800 kg rises from rest with an acceleration of 2 m/s² for 3 s. Find the tension in the cable.',
    scene: { course: [{ piece: 'ground', is: 'floor' }], set: [{ kind: 'building' }], things: [{ id: 'lift', is: 'lift', mass: 800, moves: { speed: 0, dir: 'up', accel: 2, until: 3 } }],
      asks: [{ q: 'tension', thing: 'lift' }, { q: 'height', thing: 'lift', at: 'end' }] },
  },
  'bridge-boat': {
    title: 'A stone dropped from a bridge onto a boat',
    prompt: 'A boat 15 m from a bridge is heading towards it at 5 m/s when a stone is dropped from the bridge, 45 m above the river. Where is the boat when the stone hits the water?',
    scene: { course: [{ piece: 'cliff', height: 45, is: 'bridge' }, { piece: 'water', is: 'river' }], things: [{ id: 'stone', is: 'stone', start: { at: 'cliff.edge' } }, { id: 'boat', is: 'boat', start: { at: 'cliff.foot', along: 15 }, moves: { speed: 5, dir: 'left' } }],
      asks: [{ q: 'time', thing: 'stone', at: 'lands' }, { q: 'distance', thing: 'boat', at: 'lands', of: 'stone', from: 'start' }] },
  },
  'bike-river': {
    title: 'A motorbike jumps a river off a ramp',
    prompt: 'A motorbike leaves a ramp at 25° with a speed of 18 m/s to jump a river 20 m wide. The far bank is 3 m lower than the lip of the ramp. How far past the lip does it land?',
    scene: { course: [{ piece: 'ramp', angle: 25 }, { piece: 'gap', is: 'river', length: 20 }, { piece: 'drop', height: 3 }, { piece: 'ground', is: 'bank' }],
      things: [{ id: 'bike', is: 'motorbike', start: { at: 'ramp.lip' }, launch: { speed: 18, angle: 25 } }], asks: [{ q: 'distance', thing: 'bike', at: 'lands' }] },
  },
  kick: {
    title: 'A footballer kicks a ball up the pitch',
    prompt: 'A footballer kicks a ball from the ground at 20 m/s at 35° above the horizontal. How far up the pitch does it land?',
    scene: { course: [{ piece: 'ground', is: 'football pitch' }], things: [{ id: 'ball', is: 'football', start: { at: 'ground.start' }, launch: { speed: 20, angle: 35 } }],
      asks: [{ q: 'distance', thing: 'ball', at: 'lands' }] },
  },
  cannon: {
    title: 'A cannon fires from a castle wall',
    prompt: 'A cannon on a castle wall 20 m above the ground fires a ball at 40 m/s at 15° above the horizontal. How far from the foot of the wall does it land?',
    scene: { course: [{ piece: 'cliff', height: 20, is: 'castle wall' }, { piece: 'ground', is: 'field' }], things: [{ id: 'ball', is: 'cannonball', start: { at: 'cliff.edge' }, launch: { speed: 40, angle: 15 } }],
      asks: [{ q: 'distance', thing: 'ball', at: 'lands' }] },
  },
  'ski-jump': {
    title: 'A ski jumper leaves the take-off',
    prompt: 'A ski jumper leaves a 10° kicker at 24 m/s and lands on a slope falling away at 35° below the lip. How far down the slope does she land?',
    scene: { course: [{ piece: 'ramp', angle: 10, length: 8, is: 'ski jump' }, { piece: 'slope', angle: 35 }], things: [{ id: 'jumper', is: 'ski jumper', start: { at: 'ramp.lip' }, launch: { speed: 24, angle: 10 } }],
      asks: [{ q: 'distance', thing: 'jumper', at: 'lands' }] },
  },
  ramp: {
    title: 'A block slides down a ramp and off the table',
    prompt: 'A block slides from rest down a smooth ramp 1.5 m long at 30°, then off the edge of a table 0.9 m high. How far from the table does it land?',
    scene: { course: [{ piece: 'slope', angle: 30, length: 1.5 }, { piece: 'ground', is: 'table', length: 0.4 }, { piece: 'drop', height: 0.9 }, { piece: 'ground', is: 'floor' }],
      things: [{ id: 'block', is: 'block', start: { at: 'slope.top' } }], asks: [{ q: 'distance', thing: 'block', at: 'lands' }] },
  },
};
