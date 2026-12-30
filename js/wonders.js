// wonders.js — the experiments beyond SUVAT, as data. The engine is js/core/wonders.js, the stage js/render/wonder.js,
// the kit js/kits/wonder.js. Each is something you do by hand and one surprise; what each is about is in `about`.
export const WONDERS = [
  { id: 'nose-pendulum', wonder: 'nose', about: 'Energy', name: 'The ball that can’t hit you', sub: 'a bowling ball, let go from your nose', you: 'Let the ball go',
    claim: 'It can’t come back higher than it started.',
    note: 'A bowling ball hangs from the roof of a hall. You hold it to your nose, let go, and stand still while it swings away and comes back at your face. It stops at your nose. Its energy is all height where you let it go, all speed at the bottom, and all height again when it returns, so it cannot climb any higher than it began. Give it a push, though, and it has more to spend.',
    place: 'A physics hall, a bowling ball on a long cable, and someone brave',
    fields: [{ key: 'th', label: 'How far it is pulled back (°)' }, { key: 'push', label: 'Push it off at (m s⁻¹)', optional: true, placeholder: '0' }], example: { th: 34.5, push: 0, g: 9.81 },
    chips: [{ key: 'push', name: 'How it goes', values: [0, 1, 2], words: ['Just let go', 'Push gently', 'Push hard'] }],
    why: [
      ['Do not lean in', 'the ball comes back to where it was let go from, not to where you are now. Lean forward after letting go and it will meet your face on the way up.'],
      ['The air', 'a real ball loses a little energy to the air and the cable, so it comes back a centimetre or two short. The error is always on your side.'],
      ['The cable', 'pulls at right angles to the way the ball is moving, so it does no work: it changes the ball’s direction and never its energy.'],
    ],
    caveat: 'The engine steps the swing exactly, large angle and all, and takes the ball as a point on a light cable with nothing lost to the air.' },
  { id: 'arms-in', wonder: 'spin', about: 'Turning', name: 'Pull your arms in', sub: 'spinning on a turntable, a weight in each hand', you: 'Pull the weights in',
    claim: 'Nobody pushes you. You spin faster anyway.',
    note: 'You stand on a turntable that turns freely, going slowly round with a weight in each outstretched hand. You pull the weights in to your chest and spin several times faster, though nothing has pushed you. It is how an ice skater’s spin tightens, and why a collapsing star can end up turning hundreds of times a second.',
    place: 'A physics hall, a turntable, and two dumbbells',
    fields: [{ key: 'kg', label: 'The weight in each hand (kg)' }, { key: 'rin', label: 'How far from the middle they are pulled in to (m)' }], example: { kg: 3, rin: 0.16, g: 9.81 },
    chips: [{ key: 'kg', name: 'In each hand', unit: 'kg', values: [1, 3, 5] }],
    why: [
      ['The turntable', 'a real one rubs a little, so a real spin dies away over a minute or so.'],
      ['You', 'your body and arms have their own spread, which the engine takes as fixed numbers: a trunk of 1.9 kg m², and arms of 3.2 kg each.'],
      ['Where the energy comes from', 'the spin has more energy with the arms in. Your muscles gave it, pulling the weights towards the middle while they tried to go straight on.'],
    ],
    caveat: 'The engine keeps the angular momentum exactly the same throughout, and works out the spin from the spread at every instant.' },
];
