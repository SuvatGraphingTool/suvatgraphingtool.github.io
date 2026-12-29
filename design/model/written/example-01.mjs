// example-01 — "show me one": the student names a topic, or none, and asks to be shown something.
// The reader returns the library scenario that does that topic with example: true and no boxes
// (worker/src/schema.js, WHEN THEY ASK YOU TO SHOW THEM SOMETHING); the app plays its own exam numbers.
const ex = (scenario) => ({ scenario, example: true });

const rows = [
  ['can you do vectors?', 'messy', ex('vectors-ij')],
  ['Show me an example with two ships and i and j vectors', 'plain', ex('two-in-a-plane')],
  ['show me something with a bounce', 'plain', ex('bounce')],
  ['Give me an example of two cars on a road', 'plain', ex('two-on-a-road')],
  ['I don’t have a question, can you show me something from a cliff?', 'plain', ex('from-a-height')],
  ['do one with a pulley', 'messy', ex('over-a-pulley')],
  ['Can you show my class a moments question with a plank on two supports?', 'teacher', ex('plank-on-two-supports')],
  ['show me a collision', 'messy', ex('a-direct-collision')],
  ['I want to see a lift going up and stopping', 'plain', ex('the-lift')],
  ['Show me a parachute jump in stages', 'plain', ex('parachute-stages')],
  ['Can you show a velocity–time graph question?', 'plain', ex('vt-graph')],
  ['example of a displacement time graph please', 'messy', ex('xt-graph')],
  ['Show me variable acceleration, with calculus', 'plain', ex('variable-acceleration')],
  ['have you got anything on centre of mass', 'messy', ex('centre-of-mass')],
  ['Show me a sledge pulled by a rope', 'plain', ex('pulled-by-a-rope')],
  ['Could you show an example about a car driven at constant power up a hill?', 'esl', ex('driven-at-a-power')],
  ['show me a ball thrown over a wall', 'child', ex('over-the-wall')],
  ['I want to see two balls thrown at each other!', 'child', ex('thrown-towards')],
  ['Demonstrate a boat crossing a river for my Year 12s.', 'teacher', ex('across-the-river')],
  ['show me a plane flying in wind', 'messy', ex('flying-in-a-wind')],
  ['Please show me one about something going up a rough slope.', 'esl', ex('up-a-rough-slope')],
  ['Can you show a firework rocket?', 'child', ex('firework-rocket')],
  ['Give an example on an elastic string', 'esl', ex('on-an-elastic-string')],
  ['show me circular motion', 'messy', ex('round-a-horizontal-circle')],
  ['Show my students something held in equilibrium by two strings.', 'teacher', ex('held-in-equilibrium')],
  ['Show me a train journey in stages', 'plain', ex('journey-stages')],
  ['can u show a robot thing where they get closest', 'messy', ex('robots-closest')],
  ['I would like to see the example of two trains leaving a station together.', 'esl', ex('two-trains')],
  ['Show me something dropped into water', 'child', ex('into-the-water')],
  ['Show me an example of air resistance', 'plain', ex('with-air-resistance')],
];

for (const [input, voice, output] of rows) console.log(JSON.stringify({ input, output, voice }));
