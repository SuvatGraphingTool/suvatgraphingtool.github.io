// scene/reader.js — a student's words → the scene description (js/scene/ir.js), by a model,
// checked by the engine, and sent back with the engine's own complaint until it runs.
//
// The draw-anything plan, U1–U5 (design/research/draw-anything-plan.md):
//   restate first, in plain words, frame by frame (the research: restate-then-structure);
//   then name things and relations only — never a coordinate, never a computed number;
//   worked examples of the kind asked (retrieval);
//   the engine checks; its error codes go back for up to `repairs` rounds;
//   and nothing is ever refused (the user, 31 Dec): what is not a motion along a course is a
//   SKETCH — its things, quantities, laws and arrows — solved by js/scene/laws.js and drawn.
//
// The model is passed in (ask(prompt) → text), so the same reader runs in the Worker,
// in node for the bench (tools/drawbench), and in tests with a stub.

import { PIECES, solve } from './ir.js';
import { BANK, pick } from './examples.js';
import { invented, inventedErrors, inventedInSketch, forgotten } from './invented.js';
import { solveSketch } from './sketch.js';
import { LAWS } from './laws.js';
import { SETUPS, setupFrom } from './setups.js';
import { markPicks } from './clarify.js';
import { setLines } from './set.js';
import { applyEdit, pathOf } from './patch.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x);
const setupLines = Object.entries(SETUPS).map(([k, S]) => `  ${k}: ${S.what}; letters ${S.letters.join(', ')}`).join('\n');
const lawLines = Object.entries(LAWS).map(([k, L]) => `  ${k}: ${L.says.replace(/\^2/g, '²')}   (${L.what}; letters ${L.vars.join(', ')})`).join('\n');
const pieceLines = Object.entries(PIECES).map(([k, p]) => `  ${k}: ${p.what}. Takes: ${p.takes.join(', ')}.`).join('\n');

export const ANCHORS = `cliff/drop: .edge (top corner), .foot, .back (far end of the top)
ramp/hill: .bottom (its base, its foot), .lip (= .top)        slope: .top, .bottom
box: .roof (near corner of its top), .far    well: .top, .bottom    gap: .near, .far
spring: .contact      ground/water: .start, .end
A piece's id is its own "id" if given, else its piece name (a second of the same piece: name2).`;

export const SYSTEM = `You turn a mechanics question (A-level, UK) into a SCENE: a JSON description a physics engine lays out, runs and answers. You never calculate. You name things and how they are related; the engine works out every number.

Reply with ONE JSON object, nothing else:
{
 "restate": "the situation in plain words, frame by frame: what moves, relative to what, each stage in order, which numbers are relative to a vehicle",
 "scene": { ... }                    // a motion along a course; or, for ANYTHING else:
 "sketch": { ... }                   // its things, quantities, laws and arrows (see THE SKETCH)
}
Every question is drawn. There is no "outside", no refusal: forces, pulleys, circles, fields, a jelly hit with a hammer — all are drawn.
Only a message with no physical situation in it at all (a greeting, "thanks", "what's up") is not drawn: reply {"chat": "a short friendly answer that invites a question"}.
Draw what THIS question says, and only that: its own objects, its own place, its own numbers. Never carry a cliff, a speed or a setting over from an example or from anything else.

THE SCENE
{
 "g": 9.8,                          // only if the question gives g (Mars 3.7, Moon 1.6, "take g = 10")
 "course": [ pieces, left to right in the direction of motion, starting where the motion starts ],
 "things": [ ... ],
 "links": [ ... ],                  // strings, rods, springs (only if any)
 "asks": [ what the question wants ],
 "given": [ facts that fix a "?" ]  // only if some number is "?"
}

COURSE PIECES (every piece optional except one; at least [{"piece":"ground"}]):
${pieceLines}
Each piece may have "id" and "is" (what it really is: "tower", "building", "table", "bridge", "bus", "wall", "river", "road", "snow", "ice"...), and "e" (coefficient of restitution, if things bounce on it).
A ramp RISES to its lip; a slope FALLS away. Something sliding DOWN is on a slope; something going UP and off is on a ramp.
Heights, lengths and depths in metres; angles in degrees from the horizontal; "mu" = coefficient of friction (omit = smooth).
The ground before a cliff's edge is its top; after a drop the next piece is at the bottom. A far bank lower than the near one ("lands 5 m lower", "the far side is 2 m below") is the gap, then {"piece":"drop","height":5}, then the ground: a gap's own depth is only how deep the river or ravine is. A thing that lands on water or ground stops there.

ANCHORS (a point on a piece: "<id>.<point>"):
${ANCHORS}

THINGS: {"id","is","mass"?, "start", "launch"?, "moves"?, "story"?}
 start, exactly one of:
  {"at": "cliff.edge", "height"?: 1.6, "along"?: 100}   on a point of the course, optionally this far above it and this far on along it (a second train 2000 m down the line)
  {"air": 500}                              up in the air this high above the start of the course (a plane, a drone, a balloon)
  {"in": "car", "spot": "window|hand|floor|roof", "height"?: 1.2, "when"?: 2}   carried by another thing; leaves it at time "when" (default 0)
  {"hangs": "cable"}                        on the end of a link
  Any start may add "when": seconds — it sets off that long after the others.
  spot: "window" or "roof" = it leaves the vehicle and falls outside to the ground; "hand" or "floor" = inside (a train, a bus, a lift), it comes back down onto the vehicle's floor. "height" with hand/floor is above the floor.
 launch: {"speed", "angle"?, "dir"?: "forward|back|up|down|sideways", "by"?: "person"}
  — AS SEEN FROM WHATEVER IT LEAVES. A ball thrown at 10 m/s out of a car going 20 m/s: launch speed 10, the car's speed under "moves". Never add them yourself.
  — angle: above the horizontal (negative = below). "straight up" = dir "up". "horizontally" = angle 0. "dropped"/"falls"/"let go" = no launch.
  — "back": thrown backwards relative to the vehicle: dir "back" and the speed as a positive number. Below the horizontal: a NEGATIVE angle.
  — "to": "plane": the angle is measured from the slope it stands on, not the horizontal ("projected at 30° to an inclined plane": angle 30, to "plane"). Ask the range along it with "along": that piece's id.
  — a launch with NO angle from a point on a floor, slope or incline (not an edge) sends it ALONG that surface: "projected up the incline at 6 m/s", "given a push along the floor at 3 m/s". It then follows the course on its own: round joins, off edges, back down a slope it cannot stay on.
 moves: {"speed", "accel"?, "dir"?: "forward|back|up|down", "angle"?: degrees, "until"?: seconds | "stops"}  — "angle" is a heading above the horizontal (negative = descending: a plane on its glide path, -3; a car up a 10° hill, 10)  (a rocket's burn time: until 3, and after it, it flies free) — a vehicle, a runner, a lift, a balloon: anything that moves under its own power, at a steady speed or a steady acceleration (negative = braking). "from rest" = speed 0. A lift or a rising balloon: dir "up".
 "e" and "bounces": a thing that bounces: e (if the question gives it on the thing) and how many bounces to follow (default 3 when e is given).
 story: the stages, ONLY when the obvious ones are not enough. Each stage: {"do": ...}
  "ride" {"on","until": seconds}     carried by "on"
  "release" {"speed"?, "angle"?, "dir"?}   let go / thrown off what carried or held it (speed relative to it)
  "fly" {"until"?: "lands" | "top" | {"height": h, "dir": "up|down"}}
  "drive" {"accel", "dir"?, "angle"?, "until": {"time"|"distance"|"height"} | "stops"}   (braking: a negative accel, until "stops"; a plane gliding down to the runway: angle -3, until {"height": 0}, then a level drive with "dir": "forward" braking until "stops")
  "land" {"angle"?, "decel"?}        a plane coming in to land: down its glide path to the runway, then braking to a stop (leave out what is not given: the engine takes the usual 3°, 70 m/s, 2 m/s² and says so)
  "take off" {"accel"?, "thrust"?, "speed"?, "angle"?, "height"?}   a plane speeding up along the runway to lift-off speed, then climbing away
 "take off" and "land" are for PLANES on a runway only. A rocket, a helicopter, a lift or a balloon going straight up under its own power: moves {"speed":0,"dir":"up","thrust":N,"until":burn seconds} — the engine takes off its weight itself; after "until" it flies free.
 A lift (elevator) going up or down is a scene: moves {"speed":0,"dir":"up"|"down","accel":a,"until":seconds}; "the tension in the cable" is q "tension". Something driven into a wall: course [ground, {"piece":"box","is":"wall"}], moves {"speed":v}, story [{"do":"hit","thing":"wall","e"?}] — it travels to the wall first.
 Friction or drag given in newtons is "resistance". Asked for the tension in a lift's cable, a driving force, the thrust or the braking force needed: q "tension" / "driving force" / "thrust" / "braking force" (the engine finds it from the motion).
 FORCES ON SOMETHING MOVING ALONG THE COURSE go in the scene, never a sketch beside it: "force" (a driving force, an engine's force, a push or pull along the way, N), "thrust" (N), "resistance" (N, against the motion) on its "moves" or on a "drive" / "take off" stage, and its "mass" on the thing if given. The engine finds the acceleration by F = ma; a mass not given is left out (the engine takes a typical one and says so). "A plane taking off with 3000 N from its engine" = story [{"do":"take off","thrust":3000}]. "A 1200 kg car, driving force 3000 N, resistance 600 N, from rest for 10 s" = mass 1200, moves {"speed":0,"force":3000,"resistance":600,"until":10}.
  "slide" {"on": piece id, "mu"?, "until"?: "end"|"stops"|{"distance"}}
  "swing" {"on": link id, "until": "bottom"|"top"|"turn"|{"angle"}}
  "spring" {"on": spring id, "until"?: "leaves"}   into a spring until it is most compressed; with until "leaves", back out again (the speed it bounces back with)
  "hit" {"thing", "e"}                collide with another thing (e = coefficient of restitution); it travels to it first if they are apart. "thing" may be a piece of the course (a wall box, the floor, a trampoline) to bounce off it
  "spring" {"on": spring id, "compressed": metres, "angle"?}   a spring gun: held compressed, then let go (it leaves at the spring's natural length)
  "wait" {"until": "hit", "by": thing} stay still until hit
  Without a story: a thing in a vehicle rides, is released (with its launch) and flies; a thing hanging swings to the bottom; a thing at a slope's top slides; a launched thing flies; a thing up in the air falls.

LINKS: {"id","is": "string|rod|spring", "length"?, "angle"?: degrees from straight down (positive = the way the course runs), "holds": thing id, "pivot"?: an anchor it stands above, "above"?: the pivot's height above that anchor (or above the ground, with no pivot), "clear"?: how high the lowest point of the swing is above the ground, "k"?: N/m for a spring}

THE SET (what the place looks like; optional; the engine never reads it, the drawing does)
 "set": [{"kind", ...its own values}] — every detail of the place the question gives goes here: "a road 3 m wide" = {"kind":"road","width":3}; "a three-lane motorway" = {"kind":"highway","lanes":3}; "at night" = {"kind":"sky","time":"night"}. Leave out what is not said: each kind has real sizes already. "along": [from, to] in metres along the course, "side": near|far|both|under|behind|ahead, "at": [along, up, across].
 Kinds and their values:
${setLines()}
 Anything not in the list: {"kind":"assembly","name":"goalpost","parts":[{"shape":"box|cylinder|sphere|cone|wedge|torus|capsule|plane","size":[length,height,width],"at":[along,up,across],"colour":"#rrggbb"}]} at real sizes in metres.
 Pick the kind the words mean, with common sense: a car or truck goes on a "road" (a "highway" for a motorway or dual carriageway), a plane on a "runway", a train on a "railway"; never a park for a car.

ASKS: {"q": "time|distance|range|height|max height|drop|speed|angle|acceleration|force|tension|driving force|thrust|braking force|compression|heard|clearance|lead|average speed|time above|kinetic energy|potential energy|momentum|power|work", "thing", "at"?: "lands|top|release|bottom|end|compressed|stops|collision|turn|meet|lifts off" or {"distance": metres} or {"time": seconds} ("after 2 s") or {"height": metres}, "n"?: 2, "with"?: thing id, "from"?: thing id or "start", "along"?: "ground", "afterBounce"?: n, "over"?: piece id}
 — "when/where do they meet / catch up / overtake / pass / collide in mid-air" = at "meet" with the other thing.
 — "does it clear the wall / get over the net": a box piece for the wall, and q "clearance" over it (positive = clears). "how high is it when it is 40 m away" = q "height", at {"distance": 40}. "by how many seconds does it win the 50 m race" = q "lead", "with" the other, at {"distance": 50} (from the start line).
 — "how far apart are they after 20 s" = q "distance", "with" the other, at {"time": 20}. A given "both hit the ground together" = {"thing": "b", "at": "lands", "same": "a"}.
 — "when it is 1.8 m above the ground" = at {"height": 1.8} (on the way down; add "dir":"up" for the way up).
 — "how far has the boat gone when the stone lands" = thing "boat", at "lands", "of": "stone".
 — "at the end" of a story (the angle a swing reaches, the distance a drive covers) = at "end": the last thing that happens to it.
 — "the second time it lands" = at "lands", n 2. "how high after the second bounce" = q "max height", afterBounce 2.
 — "how high does it get", "its greatest height (above the ground)" = q "height" at "top" (above the ground). "How far above the point of projection / its start does it rise" = q "max height".
 — "how far does it go" from a moving vehicle means over the ground, from where it left: along "ground", no "from". Only "compared to the bus / relative to the train / from the bus" is "from" that vehicle.
 — "how far from the car/the boat/the thrower" = distance with "from" that thing. "How far from the foot of the cliff / the ledge / the table" = "from": "cliff.edge" (or that piece's anchor), along "ground". "How far up the second slope" = "from": "hill.bottom". "Distance between the first and second bounce" = "fromLanding": 1, at "lands", n 2.
 — A "?" you were asked to find is reported by itself: you need no ask for it. Two angles (or two times) that both work are both reported.
 — "how far horizontally" = distance, along "ground".
GIVEN (when a number the engine needs is what the question asks for, write that number as "?" and give the fact that fixes it):
 {"thing","at": "lands", "time"|"distance"|"height"|"speed"|"heard"|"compression"|"angle": value, "c"?: speed of sound}
 A fact may carry any field an ask has: {"thing":"ball","afterBounce":1,"height":10} = it rises 10 m after the first bounce; {"thing":"car","at":"stops","time":5} = it stops after 5 s.
 At most TWO "?" per scene, each with its own fact ("lands 30 m away after 2 s: find the speed and the height" = launch speed "?" and cliff height "?", two facts).
 ANY number can be "?": a vehicle's speed, an acceleration, a height, an angle, a launch speed. "Find the speed of the belt if the ball lands 2 m away" is a scene with the belt speed "?".

RULES
- Never compute, never add or subtract speeds. Copy numbers from the question; convert units only (km/h ÷ 3.6, mph × 0.44704, cm → m, ft × 0.3048, g → kg) and say so in restate. Numbers in words become numbers.
- Finding e from how high it bounces back, or μ from where it comes to rest, is a scene: that number is "?" and the bounce height or the stopping distance is the given.
- Never invent a number the question does not give — not a mass, not a height, not a speed, not a spring's k, not how high a plane flies, not how fast something is thrown: leave it out and the engine uses a real size and says it assumed it. Never work a number out either (a braking time, a halfway height): give the moment ("until": "stops") and let the engine find it. A "smooth" surface: no "mu".
- A spring in the course is all the spring needs: no link for it.
- A cliff piece after a slope or a floor has no top of its own: its edge is where that piece ends ("slides down the roof and off the gutter 6 m up" = slope then cliff height 6).
- Dropped or thrown FROM a plane, drone, helicopter, balloon or crane: spot "window" (it falls out). Inside a train, bus or lift: "hand" or "floor" (it lands back on the floor). On a bus's top deck or roof: spot "roof" with "height" = how high above the road.
- From the ground with no height given = height 0. Never add a hand height of your own.
- Ignore details that do not change the motion (colours, names, why it happened). Keep every number that does.
- Speeds of things in or on a vehicle are relative to that vehicle.
- If the question has parts (a)(b)(c), one scene for the situation and one ask per part.
- Several things at once are fine: two balls, a car and a cyclist, a dropped stone and a boat. Give each its own start.
- A pendulum, a swing, a bob on a string, a crane swinging a load: a scene (a string link; "angle" is from the vertical, 90 = released from horizontal). A full circle at steady speed is a sketch.
- Slopes and inclines may be given by "height" instead of "length".
- Something thrown, dropped or jumping in or off a moving car, train, boat, lift or board is a scene, even when the question says "relative motion", "prove" or "explain": draw it, and the engine shows where it comes down. "Relative velocity" is a sketch only for crossing rivers, headings and closest approach.
- A question about energy or work done is still a scene when something moves along a course: "a cart at 3 m/s climbs a 5 m high smooth incline, its speed at the top" = a ramp with height 5 and the cart launched along it; the engine finds the speed. A driving force, thrust or resistance in newtons on a vehicle, a plane, a boat or a box moving along a course is a scene too (see FORCES above): a car, a train, a plane taking off, a box pushed along the floor.
- A number the question does not give is left out (the engine takes a sensible one and says so). A question with no numbers at all is still drawn, never refused.
- When it is not a motion along a course, reply with a "sketch", NOT a forced scene: pulleys and connected particles; motion in a circle (loops, bends, humpback bridges, conical pendulums); tension in strings between particles, a force at an angle on a body that stays put, forces with nothing moving along a course; equilibrium and moments; v or a given as a function of t (calculus); vectors in i and j; rolling without slipping; air resistance; relative velocity of ships or rivers; impulse and momentum with no motion to draw; and anything else at all, beyond mechanics too (electric and magnetic fields, gravitation, pressure). Never refuse.
- A follow-up that changes the drawing ("make the road 3 m wide", "put it at night", "two lanes, not three") changes only that: see EDITS.
- Words, not physics, decide the pieces: "off a cliff into the sea" = cliff + water; "off a table" = cliff with is "table"; "lands on a slope" = slope after the edge; "down a well" = well.

EDITS (a follow-up about the scene drawn now)
When you are shown THE SCENE DRAWN NOW and the student's next words change it — a size, a speed, the place, the time of day, one thing more or one less — reply with only what changes:
 {"edit": [{"op":"set","path":"set[0].width","value":3}, {"op":"add","path":"set","value":{"kind":"sky","time":"night"}}, {"op":"remove","path":"set[2]"}], "restate": "the question, as it is now"}
 Paths are the scene's own: "set[0].lanes", "things[1].moves.speed", "things[0].launch.angle", "course[0].height". A value the drawing has only as a default (no such key yet) is set all the same: "set[0].width". A place that is a different kind ("on a runway, not a road") is a "set" of that whole entry: {"op":"set","path":"set[0]","value":{"kind":"runway"}}.
 If the words are a new question, not a change to this one, reply with a whole new "scene" or "sketch" as usual.

THE SKETCH (for everything that is not a motion along a course)
{
 "g"?: 9.8,
 "things": [{"id","is","on"?: "floor|table|slope|air|space|water|string|track", "angle"?: the slope's angle}],
 "quantities": [{"sym","of"?: thing id,"value": number or "?","unit"?,"say"?: its name in words,"assumed"?: "why this value"}],
 "laws": [{"law","of"?: thing id,"bind"?: {"letter": "sym" or "sym@thing"}}],
 "arrows": [{"of": thing id,"sym","kind": "force|velocity|acceleration|impulse|momentum","dir": "right|left|up|down|into|out" or degrees anticlockwise from the right,"say"?}],
 "field"?: {"kind": "magnetic|electric|gravitational","dir": "into|out|up|down|left|right","sym"?},
 "motion"?: [{"of","kind": "line|circle|still","dir"?, "u"?, "a"?, "v"?, "r"?: the SYMBOLS that set it, "for"?: seconds to show}],
 "asks": [{"sym","of"?}]
}
 — quantities: copy every number the question gives, by symbol, on the thing it belongs to. What it asks for is "?".
 — a quantity the question needs but never gives (a jelly's mass, a proton's charge, g on Jupiter): a sensible value with "assumed": "why" (it is shown to the student as assumed). Never work a number out yourself: the laws do it.
 — laws: name each law that applies; the engine solves them all, together where they share unknowns. A law's letters are its own; "of" puts them on a thing (with "of": "A", its m is A's m); "bind" names one as written ({"F": "T"} uses the shared T for its F; {"W": "W@B"} uses B's weight; {"a": "a"} the one a both share). Two forces along a line: "resultant" (R = P − Q) or "sum" (R = P + Q), bound to their symbols.
 — arrows: every force on each thing (weight down, normal reaction, friction, tension, the push), and its velocity and acceleration. Forces are drawn in ink, velocity and acceleration in their colours.
 — motion: what moves, so it is played: a line from rest or u with acceleration a, or a circle of radius r at speed v.
 — letters: m mass, W weight, L a string's, rod's or ladder's length, l and lambda an elastic string's natural length and modulus (k a spring's stiffness), theta an angle (two angles: theta1, theta2), r a radius, u and v speeds (of a thing: "of"), e restitution, mu friction, P power, R resistance, T tension.
LAWS:
${lawLines}
WHOLE ARRANGEMENTS (one law that is all of its equations — use it alone when the question is that arrangement; bind each letter to its quantity):
${setupLines}`;

/** worked examples: the student's words, then the reply */
export const EXAMPLES = [
  {
    text: 'A ball is dropped out of the window of a car moving at 20 m/s. How long until it hits the road, and how far does it travel?',
    reply: { restate: 'A car drives along a road at 20 m/s. A ball is let go from its window with no speed relative to the car, so it starts with the car’s 20 m/s forward and falls to the road. Window height not given.',
      scene: { course: [{ piece: 'ground', is: 'road' }], set: [{ kind: 'road' }], things: [{ id: 'car', is: 'car', moves: { speed: 20 } }, { id: 'ball', is: 'ball', start: { in: 'car', spot: 'window' } }], asks: [{ q: 'time', thing: 'ball' }, { q: 'distance', thing: 'ball', along: 'ground' }] } },
  },
  {
    text: 'A plane comes in to land on a 45 m wide runway at night, touching down at 75 m/s. How far does it roll before it stops?',
    reply: { restate: 'A plane glides down to a runway 45 m wide, at night. It touches down at 75 m/s and brakes to a stop; how far it rolls is asked. Its braking and its glide path are not given.',
      scene: { course: [{ piece: 'ground', is: 'runway' }], set: [{ kind: 'runway', width: 45 }, { kind: 'sky', time: 'night' }], things: [{ id: 'plane', is: 'plane', moves: { speed: 75 }, story: [{ do: 'land' }] }], asks: [{ q: 'distance', thing: 'plane', at: 'stops', fromLanding: 1, along: 'ground' }, { q: 'time', thing: 'plane', at: 'stops' }] } },
  },
  {
    text: 'plane taking off from the runway, it has a force of 3000 N from the engine, its a propeller plane',
    reply: { restate: 'A propeller plane takes off from a runway, pushed along it by a 3000 N force from its engine. Its mass, lift-off speed and climb are not given.',
      scene: { course: [{ piece: 'ground', is: 'runway' }], set: [{ kind: 'runway' }], things: [{ id: 'plane', is: 'propeller plane', story: [{ do: 'take off', thrust: 3000 }] }], asks: [{ q: 'acceleration', thing: 'plane' }, { q: 'distance', thing: 'plane', at: { height: 0.01, dir: 'up' }, along: 'ground' }, { q: 'time', thing: 'plane', at: { height: 0.01, dir: 'up' } }] } },
  },
  {
    text: 'i push a 5 kg box along the floor with 40 N, friction is 15 N, how fast is it going after 3 s',
    reply: { restate: 'A 5 kg box starts from rest on a floor, pushed along it by 40 N against 15 N of friction. Its speed after 3 s is asked.',
      scene: { course: [{ piece: 'ground', is: 'floor' }], set: [{ kind: 'room' }], things: [{ id: 'box', is: 'box', mass: 5, moves: { speed: 0, force: 40, resistance: 15 } }], asks: [{ q: 'acceleration', thing: 'box' }, { q: 'speed', thing: 'box', at: { time: 3 } }] } },
  },
  {
    text: 'A rocket of mass 1000 kg launches straight up with a thrust of 20 kN. The engine burns for 10 s. How high does it get?',
    reply: { restate: 'A 1000 kg rocket rises from rest straight up under 20 kN of thrust for 10 s; then it flies on freely under gravity until it stops rising. Its greatest height is asked.',
      scene: { course: [{ piece: 'ground' }], set: [{ kind: 'desert' }], things: [{ id: 'rocket', is: 'rocket', mass: 1000, moves: { speed: 0, dir: 'up', thrust: 20000, until: 10 } }], asks: [{ q: 'height', thing: 'rocket', at: 'top' }, { q: 'acceleration', thing: 'rocket' }] } },
  },
  {
    text: 'A jet accelerates from rest along a runway and takes off. How long a runway does it need?',
    reply: { restate: 'A jet speeds up from rest along the runway until it lifts off, then climbs away. The runway it needs is how far it goes before it leaves the ground. Its acceleration and lift-off speed are not given.',
      scene: { course: [{ piece: 'ground', is: 'runway' }], set: [{ kind: 'runway' }], things: [{ id: 'jet', is: 'jet', story: [{ do: 'take off' }] }], asks: [{ q: 'distance', thing: 'jet', at: { height: 0.01, dir: 'up' }, along: 'ground' }, { q: 'time', thing: 'jet', at: 'end' }] } },
  },
  {
    text: 'A man on a train moving at 15 m/s throws a ball straight up at 8 m/s. Where does it land?',
    reply: { restate: 'The train moves at 15 m/s. The ball leaves the man’s hand straight up at 8 m/s relative to the train, so as seen from the ground it also moves forward at 15 m/s. It comes back down to the train floor.',
      scene: { course: [{ piece: 'ground', is: 'rails' }], things: [{ id: 'train', is: 'train', moves: { speed: 15 } }, { id: 'ball', is: 'ball', start: { in: 'train', spot: 'hand' }, launch: { speed: 8, dir: 'up' } }], asks: [{ q: 'distance', thing: 'ball', from: 'train', along: 'ground' }, { q: 'time', thing: 'ball' }] } },
  },
  {
    text: 'A stone is dropped down a well. The splash is heard 3 s later. Take the speed of sound as 340 m/s and g = 9.81. How deep is the well?',
    reply: { restate: 'A stone falls from rest from the top of a well to the water. The 3 s is the fall plus the time for the sound to come back up. The depth is unknown: it is what the 3 s fixes.',
      scene: { g: 9.81, course: [{ piece: 'well', depth: '?' }], things: [{ id: 'stone', is: 'stone', start: { at: 'well.top' } }], given: [{ thing: 'stone', at: 'lands', heard: 3, c: 340 }], asks: [{ q: 'drop', thing: 'stone' }] } },
  },
  {
    text: 'A skier leaves a ramp angled at 20° at 15 m/s and lands on a slope falling away at 30° below the lip. How far down the slope does she land?',
    reply: { restate: 'The skier leaves the lip of a 20° ramp at 15 m/s along the ramp, flies, and lands on a 30° slope that starts below the lip.',
      scene: { course: [{ piece: 'ramp', angle: 20 }, { piece: 'slope', angle: 30 }], things: [{ id: 'skier', is: 'skier', start: { at: 'ramp.lip' }, launch: { speed: 15, angle: 20 } }], asks: [{ q: 'distance', thing: 'skier' }] } },
  },
  {
    text: 'A 2 kg block slides from rest down a 5 m rough ramp at 30° (μ = 0.2), then 2 m along a smooth floor into a spring of stiffness 500 N/m. Find the greatest compression.',
    reply: { restate: 'Stage 1: the block slides from rest down 5 m of a 30° slope with μ = 0.2. Stage 2: 2 m along a smooth floor. Stage 3: into a spring, k = 500 N/m, until it is most compressed.',
      scene: { course: [{ piece: 'slope', angle: 30, length: 5, mu: 0.2 }, { piece: 'spring', k: 500, gap: 2 }], things: [{ id: 'block', is: 'block', mass: 2, start: { at: 'slope.top' }, story: [{ do: 'slide', on: 'slope' }, { do: 'slide', on: 'spring.floor', until: { distance: 2 } }, { do: 'spring', on: 'spring' }] }], asks: [{ q: 'compression', thing: 'block', at: 'compressed' }] } },
  },
  {
    text: 'A crane on a 40 m cliff holds a car on a 12 m cable, pulled back 40° from the vertical. It is let go, swings out over the sea and the cable is released at the far end of the swing. How long does the car take to hit the water?',
    reply: { restate: 'A car hangs on a 12 m cable from a crane at the cliff edge, pulled back 40° (towards the land). Let go, it swings out over the sea to the end of its swing, where it is momentarily still, and is released there; it then falls into the sea.',
      scene: { course: [{ piece: 'cliff', height: 40 }, { piece: 'water' }], things: [{ id: 'car', is: 'car', start: { hangs: 'cable' }, story: [{ do: 'swing', on: 'cable', until: 'turn' }, { do: 'release' }, { do: 'fly' }] }], links: [{ id: 'cable', is: 'string', length: 12, angle: -40, holds: 'car', pivot: 'cliff.edge' }], asks: [{ q: 'time', thing: 'car', at: 'lands' }] } },
  },
  {
    text: 'yo my mate lobs his phone backwards out the bus window at 5 m/s, bus doing 30 mph. where does it land compared to the bus',
    reply: { restate: 'The bus moves at 30 mph = 13.41 m/s (× 0.44704). The phone is thrown backwards out of the window at 5 m/s relative to the bus, horizontally. It falls to the road. Window height not given.',
      scene: { course: [{ piece: 'ground', is: 'road' }], things: [{ id: 'bus', is: 'bus', moves: { speed: 13.4112 } }, { id: 'phone', is: 'phone', start: { in: 'bus', spot: 'window' }, launch: { speed: 5, angle: 0, dir: 'back' } }], asks: [{ q: 'distance', thing: 'phone', from: 'bus', along: 'ground' }] } },
  },
  {
    text: 'A lift accelerates upwards at 2 m s^-2. A bolt comes loose from the ceiling, 2.5 m above the floor. How long until it hits the floor?',
    reply: { restate: 'The lift speeds up upwards at 2 m/s². The bolt starts 2.5 m above the lift floor, moving with the lift, then falls freely onto the rising floor.',
      scene: { course: [{ piece: 'ground' }], things: [{ id: 'lift', is: 'lift', moves: { speed: 0, accel: 2, dir: 'up' } }, { id: 'bolt', is: 'bolt', start: { in: 'lift', spot: 'floor', height: 2.5 } }], asks: [{ q: 'time', thing: 'bolt', at: 'lands' }] } },
  },
  {
    text: 'Two trains start 2 km apart on the same track, heading towards each other at 20 m/s and 30 m/s. When and where do they meet?',
    reply: { restate: 'Train A from the start at 20 m/s forwards; train B 2000 m along the track at 30 m/s backwards (towards A). Steady speeds. Find when they are level and where, measured from A’s start.',
      scene: { course: [{ piece: 'ground', is: 'rails' }], things: [{ id: 'A', is: 'train', moves: { speed: 20 } }, { id: 'B', is: 'train', start: { at: 'ground.start', along: 2000 }, moves: { speed: 30, dir: 'back' } }], asks: [{ q: 'time', thing: 'A', at: 'meet', with: 'B' }, { q: 'distance', thing: 'A', at: 'meet', with: 'B', along: 'ground' }] } },
  },
  {
    text: 'A watermelon is fired from a trebuchet at 25 m/s at 45° towards a castle wall 8 m tall, 40 m away. Does it clear the wall?',
    reply: { restate: 'Launched from ground level at 25 m/s, 45° above the horizontal; a wall 8 m high stands 40 m away. Does its path pass over the top of the wall?',
      scene: { course: [{ piece: 'ground', length: 40 }, { piece: 'box', is: 'wall', gap: 0, length: 1, height: 8 }, { piece: 'ground' }], things: [{ id: 'melon', is: 'watermelon', start: { at: 'ground.start' }, launch: { speed: 25, angle: 45 } }], asks: [{ q: 'clearance', thing: 'melon', over: 'box' }, { q: 'height', thing: 'melon', at: { distance: 40 } }] } },
  },
  {
    text: 'A tennis ball is dropped from 2 m onto a hard floor, e = 0.7. How high does it rise after the second bounce?',
    reply: { restate: 'Dropped from rest 2 m above a floor; each bounce has e = 0.7. Find the greatest height after the second bounce.',
      scene: { course: [{ piece: 'ground', e: 0.7 }], things: [{ id: 'ball', is: 'tennis ball', start: { at: 'ground.start', height: 2 } }], asks: [{ q: 'max height', thing: 'ball', afterBounce: 2 }] } },
  },
  {
    text: 'Two particles of mass 3 kg and 5 kg hang over a smooth pulley. Find the acceleration and the tension.',
    reply: { restate: 'A light string over a smooth pulley: A (3 kg) on one side, B (5 kg) on the other. B is heavier, so B goes down and A up with the same acceleration a; the tension T is the same all along the string.',
      sketch: {
        things: [{ id: 'A', is: '3 kg particle', on: 'string' }, { id: 'B', is: '5 kg particle', on: 'string' }],
        quantities: [{ sym: 'm', of: 'A', value: 3 }, { sym: 'm', of: 'B', value: 5 }, { sym: 'a', value: '?', say: 'the acceleration' }, { sym: 'T', value: '?', say: 'the tension' }],
        laws: [{ law: 'weight', of: 'A' }, { law: 'weight', of: 'B' },
          { law: 'resultant', bind: { R: 'F@A', P: 'T', Q: 'W@A' } }, { law: 'resultant', bind: { R: 'F@B', P: 'W@B', Q: 'T' } },
          { law: 'newton2', of: 'A', bind: { a: 'a' } }, { law: 'newton2', of: 'B', bind: { a: 'a' } }],
        arrows: [{ of: 'A', sym: 'T', kind: 'force', dir: 'up' }, { of: 'A', sym: 'W', kind: 'force', dir: 'down' }, { of: 'B', sym: 'T', kind: 'force', dir: 'up' }, { of: 'B', sym: 'W', kind: 'force', dir: 'down' },
          { of: 'A', sym: 'a', kind: 'acceleration', dir: 'up' }, { of: 'B', sym: 'a', kind: 'acceleration', dir: 'down' }],
        motion: [{ of: 'A', kind: 'line', dir: 'up', a: 'a' }, { of: 'B', kind: 'line', dir: 'down', a: 'a' }],
        asks: [{ sym: 'a' }, { sym: 'T' }] } },
  },
  {
    text: 'You hit a jelly with a force of 20 N.',
    reply: { restate: 'A jelly on a table is pushed by a 20 N force. Its mass is not given, so a typical jelly is taken; Newton’s second law gives the acceleration the push gives it.',
      sketch: {
        things: [{ id: 'jelly', is: 'jelly', on: 'table' }],
        quantities: [{ sym: 'F', of: 'jelly', value: 20, say: 'the push' }, { sym: 'm', of: 'jelly', value: 0.5, assumed: 'a jelly from a mould is about half a kilogram' }, { sym: 'a', of: 'jelly', value: '?', say: 'the acceleration' }],
        laws: [{ law: 'newton2', of: 'jelly' }],
        arrows: [{ of: 'jelly', sym: 'F', kind: 'force', dir: 'right', say: 'the push' }, { of: 'jelly', sym: 'a', kind: 'acceleration', dir: 'right' }],
        motion: [{ of: 'jelly', kind: 'line', dir: 'right', a: 'a', for: 0.3 }],
        asks: [{ sym: 'a', of: 'jelly' }] } },
  },
  {
    text: 'A proton moving at 2 × 10^6 m/s enters a uniform magnetic field of 0.5 T at right angles to it. Find the radius of its path.',
    reply: { restate: 'A proton crosses a uniform magnetic field at right angles, so the magnetic force qvB is always at right angles to its velocity and it moves in a circle of radius r = mv/(qB). Its mass and charge are the proton’s, not given in the question.',
      sketch: {
        things: [{ id: 'p', is: 'proton', on: 'space' }],
        quantities: [{ sym: 'v', of: 'p', value: 2e6 }, { sym: 'B', of: 'p', value: 0.5, unit: 'T' }, { sym: 'm', of: 'p', value: 1.67e-27, assumed: 'the mass of a proton' }, { sym: 'q', of: 'p', value: 1.6e-19, unit: 'C', assumed: 'the charge on a proton' },
          { sym: 'r', of: 'p', value: '?', say: 'the radius of its path' }, { sym: 'F', of: 'p', value: '?', say: 'the magnetic force' }],
        laws: [{ law: 'gyro', of: 'p' }, { law: 'magnetic', of: 'p' }],
        field: { kind: 'magnetic', dir: 'into', sym: 'B' },
        arrows: [{ of: 'p', sym: 'v', kind: 'velocity', dir: 'right' }, { of: 'p', sym: 'F', kind: 'force', dir: 'up' }],
        motion: [{ of: 'p', kind: 'circle', r: 'r', v: 'v' }],
        asks: [{ sym: 'r', of: 'p' }] } },
  },
  {
    text: 'A 5 kg box is pulled up a rough slope at 20° by a rope parallel to the slope with a tension of 40 N. The coefficient of friction is 0.3. Find its acceleration.',
    reply: { restate: 'A box on a rough 20° slope, pulled up it by a rope along the slope. Along the slope: the tension up, the weight’s part mg sin 20° and friction μR down; across it, R = mg cos 20°.',
      sketch: {
        things: [{ id: 'box', is: 'box', on: 'slope', angle: 20 }],
        quantities: [{ sym: 'm', value: 5 }, { sym: 'theta', value: 20 }, { sym: 'T', value: 40, say: 'the tension' }, { sym: 'mu', value: 0.3 }, { sym: 'a', value: '?', say: 'the acceleration' }],
        laws: [{ law: 'weight' }, { law: 'normal' }, { law: 'friction', bind: { F: 'Ff' } }, { law: 'incline', bind: { W: 'Wd' } }, { law: 'sum', bind: { R: 'back', P: 'Wd', Q: 'Ff' } }, { law: 'resultant', bind: { R: 'F', P: 'T', Q: 'back' } }, { law: 'newton2' }],
        arrows: [{ of: 'box', sym: 'T', kind: 'force', dir: 20, say: 'tension' }, { of: 'box', sym: 'R', kind: 'force', dir: 110, say: 'normal reaction' }, { of: 'box', sym: 'Ff', kind: 'force', dir: 200, say: 'friction' }, { of: 'box', sym: 'W', kind: 'force', dir: 'down', say: 'weight' }, { of: 'box', sym: 'a', kind: 'acceleration', dir: 20 }],
        motion: [{ of: 'box', kind: 'line', dir: 20, a: 'a' }],
        asks: [{ sym: 'a' }] } },
  },
];

// (what a thing looks like in 3D, js/scene/looks.js, is no part of the question: never sent back to the model)
const fence = (o) => JSON.stringify(o, (k, v) => (k === 'look' ? undefined : v));

/** the examples for one question: the car window, the bus thrown backwards and the pulley sketch every time, then the six most like it (js/scene/examples.js) */
export function examplesFor(text) {
  const always = [EXAMPLES[0], EXAMPLES.find((e) => /bus window/.test(e.text)), EXAMPLES.find((e) => /pulley/.test(e.text))].filter(Boolean);
  return pick(String(text || ''), { always, pool: [...EXAMPLES.filter((e) => !always.includes(e)), ...BANK], k: 6 });
}

/** the instructions and the worked examples (a system prompt, where a model takes one) */
export function readerSystem({ examples, text } = {}) {
  examples ??= text != null ? examplesFor(text) : EXAMPLES;
  const shots = examples.map((e) => `QUESTION: ${e.text}\nREPLY: ${fence(e.reply)}`).join('\n\n');
  return `${SYSTEM}\n\nEXAMPLES\n\n${shots}`;
}

/** what is said about this one question */
export function readerTurn(text) { return `QUESTION: ${String(text).trim()}\nREPLY:`; }

/** the same, sent back with what the engine found wrong */
export function repairTurn(text, reply, errors) {
  const list = errors.slice(0, 12).map((e) => `- ${e.code} at ${e.path || '(scene)'}: ${e.hint}`).join('\n');
  return `QUESTION: ${String(text).trim()}\n\nYOUR LAST REPLY:\n${fence(reply)}\n\nTHE ENGINE COULD NOT RUN IT:\n${list}\n\nMend it: a "scene", or a "sketch" if it is not a motion along a course. Never "outside". Reply with the whole corrected JSON object only.\nREPLY:`;
}

/** a follow-up shown with the scene drawn now: a change to it, or a new question */
export function editTurn(text, base) {
  return `THE SCENE DRAWN NOW (for: ${String(base?.text || '').trim()}):\n${fence({ scene: base?.scene })}\n\nTHE STUDENT NOW SAYS: ${String(text).trim()}\n\nIf this changes the scene drawn now, reply {"edit": [...], "restate": "..."} with only what changes. If it is a new question, reply with a whole "scene" or "sketch".\nREPLY:`;
}

/** the whole prompt for one question, as one text */
export function readerPrompt(text, { examples } = {}) {
  return `${readerSystem({ examples, text })}\n\n${readerTurn(text)}`;
}

/** the prompt that sends a reply back with what the engine found wrong, as one text */
export function repairPrompt(text, reply, errors) {
  return `${SYSTEM}\n\n${repairTurn(text, reply, errors)}`;
}

/** the first JSON object in a model's text */
export function parseReply(text) {
  const s = String(text ?? '').replace(/```(?:json)?/g, '');
  const i = s.indexOf('{');
  if (i < 0) return null;
  for (let j = s.lastIndexOf('}'); j > i; j = s.lastIndexOf('}', j - 1)) {
    try { return tidy(JSON.parse(s.slice(i, j + 1))); } catch { /* try a shorter span */ }
  }
  // cut off, or a bracket short: what is open is closed, from the last place that leaves whole values
  const body = s.slice(i).trimEnd();
  for (let end = body.length, tries = 0; end > 1 && tries < 40; tries++) {
    const open = []; let str = false, bad = false;
    for (let k = 0; k < end; k++) {
      const c = body[k];
      if (str) { if (c === '\\') k++; else if (c === '"') str = false; continue; }
      if (c === '"') str = true; else if (c === '{' || c === '[') open.push(c === '{' ? '}' : ']'); else if ((c === '}' || c === ']') && open.pop() !== c) { bad = true; break; }
    }
    if (!str && !bad) try { return tidy(JSON.parse(body.slice(0, end).replace(/[,\s]+$/, '') + open.reverse().join(''))); } catch { /* a value short: back to the comma before */ }
    end = Math.max(body.lastIndexOf(',', end - 1), body.lastIndexOf('}', end - 2) + 1, body.lastIndexOf(']', end - 2) + 1);
  }
  return null;
}
/* what belongs in the scene, written beside it */
function tidy(r) {
  // (a scene or a sketch written with nothing round it, and gravity written beside what it belongs to)
  if (r && typeof r === 'object' && !r.scene && !r.sketch && Array.isArray(r.things) && !Array.isArray(r.course) && (Array.isArray(r.quantities) || Array.isArray(r.laws))) { const { restate, ...sketch } = r; r = { restate, sketch }; }
  if (r && typeof r === 'object' && typeof r.g === 'number') for (const k of ['scene', 'sketch']) if (r[k] && typeof r[k] === 'object' && r[k].g == null) r[k].g = r.g;
  if (r && typeof r === 'object' && r.scene && typeof r.scene === 'object') for (const k of ['set', 'asks', 'given', 'links']) if (r[k] != null && r.scene[k] == null) { r.scene[k] = r[k]; delete r[k]; }
  if (r && typeof r === 'object' && !r.scene && !r.sketch && Array.isArray(r.course) && Array.isArray(r.things)) { const { restate, ...scene } = r; return { restate, scene }; }
  return r;
}

/** "for how long is it more than 10 m up?" is a length of time, not the first moment it is there */
function said(text, reply) {
  const asks = Array.isArray(reply?.scene?.asks) ? reply.scene.asks.filter((a) => a && typeof a === 'object') : [], question = text.slice(Math.max(0, text.search(/\b(?:how|what|find|calculate|work out|determine)\b/i)));
  // (let go by a crane, read as pushed off a cliff nobody mentioned: it hangs from the crane)
  const C = reply?.scene?.course; if (/\bcrane\b/i.test(text) && !/\b(cliff|roof|tower|building|bridge|ledge|platform|quay|edge)\b/i.test(text) && Array.isArray(C) && ['cliff', 'drop'].includes(C[0]?.piece) && fin(C[0].height) && C.length === 2 && !C[0].is) {
    const id = C[0].id || C[0].piece, on = (reply.scene.things || []).filter((t) => String(t?.start?.at || '').split('.')[0] === id); if (on.length && on.every((t) => !t.launch && !t.moves)) { for (const t of on) t.start = { air: C[0].height + (fin(t.start.height) ? t.start.height : 0) }; reply.scene.course = C.slice(1); }
  }
  // (a net is a net: no thicker than one, whatever length the reading made up for it)
  if (Array.isArray(C)) for (const p of C) if (p?.piece === 'box' && /\bnet\b/i.test(String(p.is || p.id || '')) && fin(p.length) && p.length > 0.1 && !new RegExp(`(?<![\\d.])${String(p.length).replace('.', '\\.')}(?![\\d.])`).test(text)) p.length = 0.02;
  // (hit from a height on a court, read as off a table: whoever hits it stands on the court)
  if (/\b(tennis|badminton|shuttlecock|volleyball|squash)\b/i.test(text) && !/\b(cliff|roof|tower|building|bridge|ledge|platform|table|wall|balcony|window)\b/i.test(text) && Array.isArray(C) && ['cliff', 'drop'].includes(C[0]?.piece) && fin(C[0].height)) {
    const id = C[0].id || C[0].piece, h = C[0].height, on = (reply.scene.things || []).filter((t) => String(t?.start?.at || '').split('.')[0] === id), next = C[1]?.piece === 'box' && fin(C[1].gap) ? C[1] : null;
    if (on.length && !asks.some((a) => String(a.from || a.at || '').startsWith(`${id}.`))) { const gid = C.some((p, i) => i && (p.id || p.piece) === 'ground') ? 'court' : 'ground'; reply.scene.course = [{ piece: 'ground', ...(gid === 'court' ? { id: gid } : {}), is: 'court', ...(next ? { length: next.gap } : {}) }, ...(next ? [{ ...next, gap: 0 }, ...C.slice(2)] : C.slice(2))]; for (const t of on) t.start = { at: `${gid}.start`, height: h }; }
  }
  // (let go from so high above its lowest point: the angle that is, on whatever length of string it hangs by)
  const up = /(?:from rest|let go|released?|pulled (?:back|aside|to one side)|starts?)\b[^.?]{0,60}?(\d+\.?\d*)\s*(c?m)\s+(?:higher than|above)\s+(?:its|the|his|her|their)\s+(?:lowest|bottom)/i.exec(text);
  if (up) for (const l of Array.isArray(reply?.scene?.links) ? reply.scene.links : []) if (l && l.is !== 'spring' && !(fin(l.angle) && new RegExp(`(?<![\\d.])${String(l.angle).replace('.', '\\.')}\\s*(?:°|deg)`).test(text))) { const h = +up[1] * (up[2] === 'cm' ? 0.01 : 1), L = fin(l.length) ? l.length : (l.length = Math.max(2.5, 1.5 * h)); if (h > 0 && h < 2 * L) l.angle = (Math.acos(1 - h / L) * 180) / Math.PI; }
  // (its kinetic energy, answered with a speed: the energy asked for)
  for (const [re, q] of [[/kinetic energy/i, 'kinetic energy'], [/momentum/i, 'momentum']]) if (re.test(question) && !/change in|lost|loss|gain|\bspeed\b|velocity|how fast/i.test(question)) for (const a of asks) if (a.q === 'speed') a.q = q;
  // ("how far along the ground does it go", down a slope first)
  if (/how far (?:does it (?:go|slide|travel|move) )?(?:along|across|over) the (?:\w+ )?(?:ground|floor|table|surface|track|road|ice|carpet|horizontal)|distance (?:it )?(?:\w+ ){0,2}(?:along|across|on) the (?:horizontal|rough|level|ground|floor)/i.test(question)) for (const a of asks) if (a.q === 'distance' && !a.from && !a.along && ['stops', 'end'].includes(a.at)) a.along = 'ground';
  if (!/\b(?:for how long|how long is (?:it|the)|(?:length of|total|the) time (?:for which|during which|that)|how (?:much|long) .{0,30}time)\b[^.?]{0,70}\b(?:above|more than|higher than|at least|over|exceed\w*)\b/i.test(text)) return;
  for (const a of Array.isArray(reply?.scene?.asks) ? reply.scene.asks : []) if (a?.q === 'time' && a.at && typeof a.at === 'object' && fin(a.at.height)) { a.q = 'time above'; if (/above (?:its|the) (?:starting|start|point of projection|point it)/i.test(text)) a.from = 'start'; }
}

/**
 * Read a question into a solved scene.
 * @param {string} text
 * @param {(prompt: string) => Promise<string>} ask   the model
 * @returns {{ ok, reply, result?, errors?, invented?, rounds, log }}
 */
export async function read(text0, ask, { repairs = 2, examples, base, picks } = {}) {
  const log = [];
  // one of the standard arrangements, with every number in its place (js/scene/setups.js): no model asked
  if (!base) {
    const known = setupFrom(text0);
    if (known && picks) markPicks(known, picks);   // (numbers chosen for the student when they left them to Suvat: said to be so)
    if (known) try {
      const result = known.scene ? solve(known.scene) : solveSketch(known.sketch);
      if (result.ok && (!known.scene || result.answers.every((a) => a.ok))) return { ok: true, reply: { restate: String(text0).trim(), ...(known.scene ? { scene: known.scene } : { sketch: known.sketch }) }, result, rounds: 0, log: [{ setup: known.setup }], setup: known.setup };
    } catch { /* read as any other */ }
  }
  let kept = null, drawable = null;   // (a scene that ran but has a number the question never gave: kept in case its repair is worse)
  // a follow-up to a scene drawn already: shown that scene, it may answer with only what changes
  const edits = !!(base?.scene && base.text);
  // (the question, now: what was asked, and what was said since — the numbers of both are the student's own)
  const text = edits ? `${String(base.text).slice(0, 1000)}\n${String(text0).slice(0, 900)}` : text0;
  // (the model is told the prompt as one text; a caller that builds its own, as the reader's Worker does, has the parts)
  let reply = parseReply(edits
    ? await ask(`${readerSystem({ examples, text: text0 })}\n\n${editTurn(text0, base)}`, { text: text0, base })
    : await ask(readerPrompt(text, { examples }), { text }));
  if (edits && reply && Array.isArray(reply.edit) && !reply.scene && !reply.sketch) {
    const made = applyEdit(base.scene, reply.edit);
    log.push({ edit: reply.edit, ...(made.ok ? {} : { errors: made.errors }) });
    // (an edit that cannot be made is mended like any reply: the whole scene, with what was wrong)
    reply = made.ok ? { scene: made.scene, restate: reply.restate || base.restate, edited: reply.edit } : { scene: base.scene, restate: reply.restate, badEdit: made.errors };
  }
  log.push({ reply });
  // (after an edit, a number the scene drawn before already had is not new: only what the edit brought is checked)
  const was = (path) => { const k = pathOf(path); return k ? k.reduce((o, x) => (o == null ? o : o[x]), base?.scene) : undefined; };
  const inventedNow = (scene) => invented(text, scene).filter((x) => !edits || was(x.path) !== x.value);
  // once: a number of the question's with no place in the drawing, or a tension, a force, a speed that comes out as nothing.
  // The reply it has is kept, in case the second is worse.
  let looked = edits;
  const lookAgain = (reply, result, round) => {
    if (looked || round >= repairs) return null; looked = true;
    const lost = forgotten(text, reply), nil = (result.answers || []).filter((a) => a.ok && fin(a.value) && Math.abs(a.value) < 1e-9 && /tension|force|speed|velocity|height|distance|thrust|power|energy|work/.test(String(a.ask?.q || '')));
    if (!lost.length && !nil.length) return null; kept ||= { ok: true, reply, result, rounds: round, log };
    return { ok: false, errors: [...lost.map((x) => ({ code: 'forgotten', path: '', hint: `The question says “${x.near}” and nothing in your reply uses it. Give it its place: how long a stage lasts ("until": {"time": …}), how far, how fast, a distance given. If this cannot be a scene, reply with a sketch whose laws use it. If it truly changes nothing, send the same reply again.` })), ...nil.map((a) => ({ code: 'comes-to-nothing', path: `asks ${JSON.stringify(a.ask)}`, hint: `This came out as 0, so what makes it is missing: the force, the launch, the thing it is joined to, or the moment it is asked at. If a scene cannot hold it, reply with a sketch and its laws.` }))] };
  };
  for (let round = 0; ; round++) {
    said(text, reply);
    if (!reply) return kept || drawable || { ok: false, errors: [{ code: 'no-json', hint: 'The reply was not JSON.' }], rounds: round, log };
    if (typeof reply.chat === 'string' && !reply.scene && !reply.sketch) return { ok: false, chat: reply.chat.slice(0, 400), reply, rounds: round, log };
    let result;
    // NEVER "OUTSIDE" (the user, 31 Dec): anything at all is drawn — a course scene, or a sketch with its laws
    if (!reply.scene && !reply.sketch) result = { ok: false, errors: [{ code: 'not-drawn', path: '', hint: 'Every question is drawn: reply with a "scene", or, when it is not a motion along a course (forces, pulleys, circles, fields, collisions, equilibrium, anything else), a "sketch" with its things, quantities, laws and arrows. Never "outside".' }] };
    else if (!reply.scene) {
      try { result = solveSketch(reply.sketch); } catch (e) { result = { ok: false, errors: [{ code: 'crashed', path: 'sketch', hint: String(e.message) }] }; }
      if (result.ok) {
        const made = inventedInSketch(text, reply.sketch);
        const again = made.length ? null : lookAgain(reply, result, round);
        if (!again && (!made.length || round >= repairs)) return { ok: true, reply, result, rounds: round, log, ...(made.length ? { invented: made } : {}) };
        if (!again) kept ||= { ok: true, reply, result, rounds: round, log, invented: made };
        result = again || { ok: false, errors: made.map((x) => ({ code: 'invented', path: x.path, hint: `${x.value} is not in the question. If the question truly leaves it out, keep it with "assumed": "why" (it is shown to the student as assumed); never work a number out yourself — that is what the laws are for.` })) };
      } else if (!drawable && result.errors?.every((e) => e.code === 'unfixed')) {
        // (still drawn, in the end, if no repair does better: the sketch with what its laws fix, the rest said to be not fixed)
        const fixed = new Set((result.partial?.answers || []).filter((a) => a.ok).map((a) => `${a.ask.sym}@${a.ask.thing || ''}`));
        const sk = reply.sketch, keep = (q) => q?.value !== '?' || fixed.has(`${q.sym}@${q.of || ''}`);
        let part = null;
        try { part = solveSketch({ ...sk, quantities: (sk.quantities || []).filter(keep), asks: (sk.asks || []).filter((a) => fixed.has(`${a?.sym}@${a?.of || ''}`)) }); } catch { /* none */ }
        if (part?.ok) drawable = { ok: true, partial: true, reply, rounds: round, log, result: { ...part, answers: result.partial.answers } };
      }
    }
    else try { result = solve(reply.scene); } catch (e) { result = { ok: false, errors: [{ code: 'crashed', path: '', hint: String(e.message) }] }; }
    if (reply.badEdit) { result = { ok: false, errors: reply.badEdit }; const { badEdit, ...rest } = reply; reply = rest; }
    if (reply.sketch && !reply.scene) { /* (a sketch's errors are already in result) */ }
    else if (result.ok) {
      const bad = result.answers.filter((a) => !a.ok);
      const made = inventedNow(reply.scene);
      const again = bad.length || made.length ? null : lookAgain(reply, result, round);
      if (!again && !bad.length && (!made.length || round >= repairs)) return { ok: true, reply, result, rounds: round, log, ...(made.length ? { invented: made } : {}) };
      if (again) result = again;
      else if (!bad.length) { kept ||= { ok: true, reply, result, rounds: round, log, invented: made }; result = { ok: false, errors: inventedErrors(made) }; }
      else {
        // (the motion runs: drawn in the end, if no repair answers every ask, with the ones not found said so)
        drawable ||= { ok: true, partial: true, reply, result, rounds: round, log };
        result = { ok: false, errors: bad.map((a) => ({ code: 'unanswered', path: `asks ${JSON.stringify(a.ask)}`, hint: a.why || 'the engine could not answer this ask' })) };
      }
    } else if (reply.scene) result.errors = [...result.errors, ...inventedErrors(inventedNow(reply.scene))];
    if (!result.ok && !result.errors?.length) result.errors = [{ code: 'not-drawn', path: '', hint: 'It could not be run: check it.' }];
    log.push({ errors: result.errors });
    if (round >= repairs) return kept || drawable || { ok: false, reply, errors: result.errors, rounds: round, log };
    reply = parseReply(await ask(repairPrompt(text, reply, result.errors), { text, reply, errors: result.errors }));
    log.push({ reply });
  }
}
