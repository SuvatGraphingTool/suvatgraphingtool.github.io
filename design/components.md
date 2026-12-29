# The component library

The pieces the Past-paper library's scenarios are built from, written down so a
later scenario — or an AI composing one on the spot — can reuse them instead of
writing its own. Each entry says what the piece is, what it takes, what it gives
back, and which scenarios use it.

The house rules hold for every piece: only `js/core/` calculates (rule 4), every
formula goes through `js/notation.js` (rule 1), colour is the quantity and dash
is the direction (rule 2), and no canvas text is under 13 px (rule 3).

## How a library scenario is put together

```
js/library.js        the scenario, as data: name, note, sources, kit, ending
js/kits/<kit>.js     the pieces wired for the app: boxes, solve, stage, HUD,
                     graphs, working, sketch, ending — no physics of its own
js/core/…            the engine
js/render/…          the stage
```

`js/app.js` reaches every kit through one route, `kit()`: if the chosen scenario
has a `kit`, the values screen, the solve, the stage, the HUD, the graphs, the
working panel and the ending card all ask it. The original twelve never set
`kit` and never take that route.

## Kits

### Kit interface — `js/kits/index.js`

A kit is an object with:

| field | what it is |
|---|---|
| `id`, `verb` | its name, and the launch button's label |
| `voice` | `{ h, sub }` — the values screen's heading and line under it (HTML) |
| `fields` | the boxes: `{ key, col, label, hint, optional?, say? }`. `col` groups them into columns named by `cols` |
| `cols` | `{ A: 'Particle A', … }` — column headings, in order |
| `g` | the values of g offered one press away; g also has its own box |
| `hides` | `{ shows: [...], extras: [...], bounce }` — options its stage has nothing to say about |
| `read(values)` | the typed boxes → the engine's input |
| `solve(input)` | the engine; answers `{ ok, reason?, f, derived, notes, moment, convention, extras, … }` with `f.tMax` for the transport |
| `working(solved, t)` | the working panel's steps, `[{ title, rows: [{ f, s, r }], note }]` |
| `render(canvas, cam, opts)` | the stage |
| `hud(f, t)` | `{ left: [{ k, v, unit, hue }], right: [...] }` |
| `graphs(f, t, P)` | specs for `drawGraph`, one per canvas `g-s`, `g-v`, `g-a` |
| `thumb(scenario)` | the card's SVG sketch, from `scenario.params` |
| `ending(solved, scenario.ending)` | `{ eyebrow, title, body }` for the ending card; the scenario's `ending` supplies what the model leaves out |
| `dir(v)` | optional: a word for a signed velocity, said back under its box |
| `resolveAxis` | optional: how the Resolve card reads the motion (`js/kitresolve.js`) — `'along'`, `'vertical'` or `'down'` for one line, `'map'` (east, north, a bearing), `'ij'` (i, j, the angle to i) or `'bank'` (along and across a river) from above. Blank: whichever of x and y moves |
| `resolveUnits(f)` | optional: `[s, v, a, t]` units for a question in letters (`× U²⁄g` …), or null for metres and seconds |
| `resolve(solved, t, f)` | optional: the card itself, `{ blocks: [{ name, hue, rows: [{ name, value, unit, formula, sub, note }] }], note }`, in place of the generic reading |

**Resolve, on every stage.** The card is read by `resolveKit` (js/kitresolve.js) from the motion `f` the engine returns: `pos`/`vel`/`accel` for one object; `posA`/`posB` (with `velA`/`velB`, or a constant `A.v`/`B.v`), the pair's `at(t)`, or `yP`/`yQ` for two, a block each. A new kit — the composer's included, which spreads its engine's kit — gets Resolve for free; it only names `resolveAxis` when its coordinates cannot say which way is up. `test/library.test.mjs` opens it on every library example at half its run.

| field | (added for `journey`) |
|---|---|
| `rows` | `[{ title, fields, hint? }]` — groups across the full width under the columns |
| field `type: 'choice'` | chips, one of `options: [{ v, label }]` or none; read as a string |
| field `placeholder` | what an empty box shows; optional ones default to 0 |
| `g` | may be left out: a kit with no gravity in it has no g row |
| `hud(f, t, { rate })` | the playback rate is passed in, for a time-lapse to say what actually plays |
| `lapse(f)` | optional: play the motion as a labelled time-lapse (`timeLapse` in js/core/pace.js) |

| kit | used by |
|---|---|
| `pair` — `js/kits/pair.js` | `pair-vertical` |
| `journey` — `js/kits/journey.js` | `journey-stages` |
| `lanes` — `js/kits/lanes.js` | `two-on-a-road`, `passed-at-x` |
| `plane` — `js/kits/plane.js` | `vectors-ij` |
| `target` — `js/kits/target.js` | `over-the-wall` |
| `height` — `js/kits/height.js` | `from-a-height` |
| `catcher` — `js/kits/catcher.js` | `catch-it` |
| `trip` — `js/kits/trip.js` | `there-and-back` |
| `jump` — `js/kits/jump.js` (engine: journey) | `parachute-stages` |
| `twoplane` — `js/kits/twoplane.js` | `two-in-a-plane` |
| `models` — `js/kits/models.js` (engine: journey) | `three-models` |
| `wind` — `js/kits/wind.js` | `flying-in-a-wind` (engine js/core/wind.js; stage js/render/wind.js: from above, an airliner on its heading, the triangle on a card) |
| `river` — `js/kits/river.js` | `across-the-river` (engine js/core/river.js; stage js/render/river.js: a river from above, a steered boat, the velocity triangle) |
| `heli` — `js/kits/heli.js` | `over-the-rock` (engine js/core/heli.js on plane.js's motion; stage js/render/heli.js: the sea from above, the lighthouse, the rock in its surf, a coastguard helicopter with its rotor turning; `heliTop` is exported) |
| `ice` — `js/kits/ice.js` | `down-the-ice` (engine js/core/ice.js; stage js/render/ice.js: a curling sheet from above, lines A, B, C, the house round D, the stone turning as it slides) |
| `wall` — `js/kits/wall.js` | `back-off-the-boards` (engine js/core/wall.js, with js/core/impulse.js at the wall; stage js/render/wall.js on ice.js's exported `rink` and `stoneTop`) |
| `hill` — `js/kits/hill.js` | `freewheeling` (engine js/core/hill.js on the twelve's suvat `solve`, then F = ma along the slope; stage js/render/hill.js: a lane down a hillside at its true angle, a cyclist leaning into it, the forces on a card) |
| `rough` — `js/kits/rough.js` | `up-a-rough-slope` (engine js/core/rough.js: R, F = μR, F = ma, and back down if μ < tan α; stage js/render/rough.js: a snowy hillside, a wooden sledge, the forces on a card) |
| `runout` — `js/kits/runout.js` | `down-and-across` (engine js/core/runout.js: down a slope — smooth, μ, a friction force, or two speeds giving a and μ — then friction on the level to rest, or a stop on the slope; stage js/render/runout.js: a snowy hill and its flat, or a loading ramp onto a warehouse floor, with a `suitcase` figure) |
| `drive` — `js/kits/drive.js` | `up-and-down-the-hill` (engine js/core/drive.js: a driving force against a resistance on a slope, D − R ∓ m g sin α = ma, up the hill, down it or both, then SUVAT over a distance; or, given the speed at the end, the driving force or the resistance; stage js/render/drive.js: a road up a hillside from a village, a car or a `lorry` each way, with `cottage` and `marker` posts, the forces on a card) |
| `tank` — `js/kits/tank.js` | `into-the-water` (engine js/core/tank.js: free fall to a liquid's surface, then m g − R = m a through a given depth to the bottom, or to rest; stage js/render/tank.js: an indoor pool with a diving platform, or a cylinder of oil under a clamp stand, a splash and bubbles, the forces on a card) |
| `lastfall` — `js/kits/lastfall.js` | `last-stretch` (engine js/core/lastfall.js: a free fall known only by its last stretch — the speed there V − d, V ÷ k, or the stretch's time — giving V, then H and the times; stage js/render/lastfall.js: the heights tower or cliff over fields, a marker at the point, plates for the speeds) |
| `course` — `js/kits/course.js` | `change-of-course` (engine js/core/course.js: one ship, two constant velocities on a 24-hour clock — the rock from when the first course would reach it, the turn, then when it is due a compass direction of the rock and its distance at a time; stage js/render/course.js: the sea from above, a coast with `radarStation`, the `rockSubmerged` with its `dangerBuoy`, `shipTop` from js/render/twoplane.js with a foam trail round the turn) |
| `slopedrop` — `js/kits/slopedrop.js` | `slope-and-drop` (engine js/core/slopedrop.js: P down a smooth slope at a = g sin θ, Q falling from a point level with P's start, meeting below it — y_Q = s_P sin θ gives T, then the speeds and XY; stage js/render/slopedrop.js: a lab with `labWall` from js/render/bench.js, an air track on a trestle, a glider, a clamp stand with an electromagnet and a steel ball) |
| `bicycle` — `js/kits/bicycle.js` | `one-bicycle` (engine js/core/bicycle.js: two travellers sharing one bicycle, constant speeds, arriving together — D, B's walk, T and J; stage js/render/bicycle.js: `road`, `verge`, `markerPost` from js/render/lanes.js, the cyclist and runner from js/render/figures.js, a riderless `bicycle` on its stand, a fingerpost and a village) |
| `slopegates` — `js/kits/slopegates.js` | `timed-up-the-slope` (engine js/core/slopegates.js: two timed stretches up a slope give u and a; F = ma along a rough slope gives μ, and whether it slides back; stage js/render/slopegates.js: `labWall` and `labBench` from js/render/bench.js, a sanded board, `lightGate`s at P, Q, R and a timer) |
| `airdrag` — `js/kits/airdrag.js` | `with-air-resistance` (engine js/core/airdrag.js: one fall with no air resistance and with a constant one — mg − R = ma, or R from a or the landing speed; stage js/render/airdrag.js: `PLACE_ART.city` from js/render/places.js, the ball and its ghost side by side, its forces on it, `dust` from js/render/effects.js) |
| `dropramp` — `js/kits/dropramp.js` | `drop-or-ramp` (engine js/core/dropramp.js: a drop at g and a slide down a rough ramp from the same height — R, F, mg sin θ − F = ma, its length; stage js/render/dropramp.js: `loadingBay` from js/render/runout.js, a ramp, a conveyor, two flatbed trolleys, `parcel` from js/render/figures.js, a forces card) |
| `force` — `js/kits/force.js` | `pushed-by-a-force` (engine js/core/force.js: a from two velocities, the force or as given; F = ma, |F|, its angle with i; then js/core/plane.js; stage js/render/hovercraft.js: `frozenLake`, `pineAbove`, `hovercraftTop`, on `drawPlane` from js/render/vectors.js; the readouts, graphs and asks are the `plane` kit's) |
| `boundary` — `js/kits/boundary.js` | `boundary-catch` (engine js/core/boundary.js on target.js's `flight`: the hit read at the boundary, caught under the reach L, over it, or back down short; H, T, R on level ground; p = mv. Stage js/render/boundary.js: the composer's `cricket` ground, the batter and the fielder from js/render/cricket.js, the reach as a band at the rope, two lenses enlarging the batter and the boundary) |
| `rope` — `js/kits/rope.js` | `pulled-by-a-rope` (engine js/core/rope.js: R + T sin θ = m g cos α, F = μR, T cos θ − m g sin α − F = ma, then let go to rest and, on a slope, back; stage js/render/rope.js: a snowfield, the sledge and pines from js/render/rough.js, a person walking ahead with the rope, a free-body diagram on a card) |
| `beam` — `js/kits/beam.js` | `plank-on-two-supports` (engine js/core/beam.js: a plank on two supports, its weight at the middle or at G, a particle and a walking person; resolve and take moments for the two reactions, or one reaction and the one unknown the paper asks for, given a reaction, equal, a ratio, or on the point of tilting; the walk's reactions and where it tips. Stage js/render/beam.js: `landscape`, a stream, `stone` piers, a plank, `rock` (exported), `runner` from js/render/figures.js, every force where it acts, a scale from A) |
| `calculus` — `js/kits/calculus.js` | `variable-acceleration` (engine js/core/calculus.js: s, v or a a polynomial in t, unknown coefficients from values at times; `der`, `integ`, `polySrc`, `roots` exported; at rest, turning velocity, distance travelled. Stage js/render/calculus.js: `labWall`, `labBench`, an air track, `glider` (exported), the path with its turns ringed, the polynomials on a card) |
| `statics` — `js/kits/statics.js` | `held-in-equilibrium` (engine js/core/statics.js: two strings' tensions, or a particle on a rough plane at the point of moving: R and the force or μ, and whether it stays without the force; the force ramped for the stage. Stage js/render/statics.js: a beam and a knot, `pulleyWheel` and `hangingMass` from js/render/pulley.js, a ramp, `parcel` (exported), the friction gauge) |
| `collision` — `js/kits/collision.js` | `a-direct-collision` (engine js/core/collision.js: momentum with a velocity after, coalescing or e; a mass from both after; impulses, kinetic energy lost, braking afterwards. Stage js/render/collision.js: `railBed`, `truck` and `pool` (exported), the collision point, a momentum card) |
| `power` — `js/kits/power.js` | `driven-at-a-power` (engine js/core/power.js: D = P/v and F = ma for P, v, a or R, level or a hill; the engine cut; the work–energy principle over a stretch; constant-power motion integrated. Stage js/render/power.js: a road turned to the hill's angle, `car` from js/render/figures.js, moving distance posts, a speedometer) |
| `elastic` — `js/kits/elastic.js` | `on-an-elastic-string` (engine js/core/elastic.js: Hooke's law, elastic energy, the balance point and greatest speed, turning points, SHM while taut, the motion by RK4. Stage js/render/elastic.js: a ramp or a clamp stand, the string taut or slack, the marks, energy bars) |
| `circular` — `js/kits/circular.js` | `round-a-horizontal-circle` (engine js/core/circular.js: a conical pendulum, inextensible or elastic; any one of θ, ω, v, T, r, depth. Stage js/render/circular.js: the cone and the circle in perspective, the forces card) |
| `com` — `js/kits/com.js` | `centre-of-mass` (engine js/core/com.js: standard pieces on one axis, added or cut away, `SHAPES` exported; Σ W x ⁄ Σ W or one piece's weight. Stage js/render/com.js: the cross-section, the hollow, G) |
| `varforce` — `js/kits/varforce.js` | `force-that-changes` (engine js/core/varforce.js: F(x) a polynomial and an exponential; v dv/dx integrated; one speed fixes the constant. Stage js/render/varforce.js: a track or ramp, the changing force, F against x) |
| `resisted` — `js/kits/resisted.js` | `against-a-resistance-kv` (engine js/core/resisted.js: a(v) = A − k₁v ⁄ m − k₂v² ⁄ m, `phase` exported — the pure cases integrated exactly, the mixed one numerically; terminal speed, speed at a time, time and distance to a speed, speed after a distance, a throw up and back. Stage js/render/resisted.js: `labWall`, `table`, a glass cylinder of oil; `skyscape`, `grass`; `water`, `speedboat` from js/render/vehicles.js; images at equal times; the resistance-against-speed card) |
| `vcircle` — `js/kits/vcircle.js` | `round-a-vertical-circle` (engine js/core/vcircle.js: string, rod, bead, inside or outside a smooth sphere; energy and the radial equation, `HOLDS` exported; complete, swing, slack or leave, balance; the flight after, to the floor or until taut again; a cut at an asked point. Stage js/render/vcircle.js: a wall bracket, a hoop on a retort stand, a cut-away drum, a polished sphere on `floorboards`; the force-against-angle card) |
| `topple` — `js/kits/topple.js` | `slide-or-topple` (engine js/core/topple.js: a block, com.js pieces, or a prism by its corners, `polyCentroid` and `readPts` exported; the five equilibrium conditions linear in P, the interval of P that holds it and what breaks at each end; tilting: tan α = μ against x_G ⁄ y_G. Stage js/render/topple.js: a hinged oak ramp with grit and a screw jack, the cross-section (hatched for a solid, hollow where cut away), G and its vertical, P, R where it acts, F; the base-and-friction card) |
| `vcalc` — `js/kits/vcalc.js` | `vectors-in-t` (engine js/core/vcalc.js on calculus.js and plane.js: r, v or a a vector of polynomials in t; each component differentiated or integrated with a constant vector; parallel to i, j or a vector (or that way only), due a compass point of O, a speed, the least speed, a parallel to i or j, AB between two times, F = ma; `vpoly`, `tc` exported. Stage js/render/vcalc.js: `warehouseFloor` and `robotTop` (exported) on `drawPlane`, which now takes `f.accAt(t)` for a changing acceleration) |
| `ladder` — `js/kits/ladder.js` | `ladder-against-a-wall` (engine js/core/ladder.js: a ladder on rough ground against a smooth or rough wall, or on a smooth rail — resolve twice, moments about the foot, F = μR (and F_w = μ_w S): the least μ, the angle, how far up; a rod hinged to a wall held by a string or strut — moments about the hinge, the hinge's components, size and angle, the furthest load for a breaking tension; `CLIMB` exported. Stage js/render/ladder.js: a house wall and a wooden ladder with a climbing decorator, a barrier rail, a café sign on a hinged bracket; every force in ink, to one scale) |
| `pulley` — `js/kits/pulley.js` | `over-a-pulley` (engine js/core/pulley.js: two particles over a smooth pulley, each hanging (90°), on a table (0°) or a face at its own angle, smooth or rough; Newton's second law for each along its line, one T and one a, or held by friction and the μ for limiting equilibrium; the falling one meets the floor and the other goes on alone. Stage js/render/pulley.js: `labWall`, `table` from js/render/bench.js, a wooden wedge, `pulleyWheel`, `hangingMass` and `slideBlock` (exported), the string slack after the landing, a free-body card for each) |
| `cable` — `js/kits/cable.js` | `lift-cable-floor` (engine js/core/cable.js: the journey's three stages, then T − (M + m)g = (M + m)a and R − mg = ma in each; stage js/render/cable.js: the lift's stage, with free-body diagrams of lift and passenger on a card) |
| `slide` — `js/kits/slide.js` | `down-a-rough-slope` (engine js/core/slide.js: from rest down a rough slope, a from R, F = μR, F = ma — or μ from the run; stage js/render/slide.js: a lifeboat slipway into the sea, a house roof, a wedge on a lab bench, the forces on a card) |
| `sink` — `js/kits/sink.js` | `into-soft-ground` (engine js/core/sink.js: up from A to the ground, then m g − R = ma and SUVAT to rest in it; stage js/render/sink.js: a field cut away to its soil, the thrower on the ground or a tower, a magnifier that replays the sink slowed down) |
| `runway` — `js/kits/runway.js` | `take-off` (engine js/core/runway.js on the twelve's suvat `solve`; stage js/render/runway.js: an airfield, a twin-jet) |
| `rocket` — `js/kits/rocket.js` | `firework-rocket` (engine js/core/rocket.js; stage js/render/rocket.js: a dusk field, flame and sparks, a burst at the top) |
| `lift` — `js/kits/lift.js` | `the-lift` (the journey's engine; stage js/render/lift.js: a building cut away to its lift shaft) |
| `roof` — `js/kits/roof.js` | `above-the-roof` (engine js/core/roof.js, which hands the two particles to js/core/pair.js; stage, readouts and graphs borrowed from `pair`) |
| `together` — `js/kits/together.js` | `land-together` (engine js/core/together.js; stage js/render/together.js: the heights `tower`, two people on its battlements, two stones landing at once) |
| `heightrange` — `js/kits/heightrange.js` | `higher-than-far` (engine js/core/heightrange.js; stage js/render/heightrange.js: a park, a tripod launcher, a fan of arcs, H and R side by side) |
| `bridge` — `js/kits/bridge.js` | `from-the-bridge` (engine js/core/bridge.js; stage js/render/bridge.js: a footbridge end on over a road, a thrower on the deck, a runner below) |
| `apples` — `js/kits/apples.js` | `two-apples` (engine js/core/apples.js; stage js/render/apples.js: an orchard, an apple tree to scale, a shaded apple with a stem and leaf) |
| `flighttime` — `js/kits/flighttime.js` | `in-the-air-over-a-wall` (engine js/core/flighttime.js; stage, readouts and graphs borrowed from `clears`, in the letter d) |
| `bounce` — `js/kits/bounce.js` | `bounce`, `back-past-the-start` (the rebound found from a later time: `T` with `y`) |

## The experiments — a kit with a `hand` (`js/experiments.js`, design/experiments.md)

An experiment is a kit like any other, with one more field: `hand`, the rig on
its stage that the student works. `js/app.js` reaches it through `armHand`, the
way it reaches the bullet's string, and holds the clock at t = 0 until the
student has done their part.

| `hand` field | what it is |
|---|---|
| `reset(ctx, why)` | arm it (`why`: `'card'`, `'launch'`, `'replay'`); false to decline and simply play (a reading typed on the values screen) |
| `pointer(kind, x, y, e, ctx)` | `'down'`, `'move'`, `'up'`, `'cancel'` in the stage's own pixels, whatever the pan and zoom; truthy if it was the rig's (a string is the cursor) |
| `press(ctx)` | Space and the ▶ button do what the hand does |
| `step(dt, ctx)` | every frame: the staging in front of the clock |
| `live()` | true while the clock must run in real seconds, whatever the playback speed |
| `look()` | an instant was named on the scrubber: stop waiting |

`ctx.set(values)` puts numbers in the kit's boxes and solves again (`undefined`
clears one); `ctx.start()` starts the clock; `ctx.finish()` ends it at the
motion's new end; `ctx.values`, `ctx.solved`, `ctx.t`, `ctx.playing`, `ctx.rate`.
The hand is staging: it says when, and with what numbers. The engine does the rest.

| kit | experiment |
|---|---|
| `ruler` — `js/kits/ruler.js` | `catch-the-ruler` (engine js/core/ruler.js: t = √(2s/g) from the reading, the speed, twice the distance, a car's distance in that time; stage js/render/ruler.js: `labWall`, `labBench`, two hands drawn in two passes round the rule, a paper strip of seconds, a brass lens enlarging the reading) |
| `airdrop` — `js/kits/airdrop.js` | `supply-drop` (engine js/core/airdrop.js: the fall from the height alone, the carry across, the miss, the release that hits; stage js/render/airdrop.js: `skiPlane` is exported; a snowfield, a camp, a marked drop zone, a scale back from the target) |
| `bells` — `js/kits/bells.js` | `galileos-bells` (engine js/core/bells.js: a = g sin θ, each ring's time, the gaps, a steady beat or not, where the squares put the bells; stage js/render/bells.js: a study, a beam on trestles, bells on hoops that drag, a pendulum, a tape of the rhythm; js/render/chime.js is the sound, at the engine's times) |
| `moondrop` — `js/kits/moondrop.js` | `hammer-and-feather` (engine js/core/moondrop.js: a = mg ÷ m for each, the fall, the same drop at the Earth's g; stage js/render/moondrop.js: Hadley plain, the lander, an astronaut whose arms follow the height) |
| `cart` — `js/kits/cart.js` | `ballistic-cart` (engine js/core/cart.js: 2u/g in the air, how far the ball and the cart each go, the gap; stage js/render/cart.js: `labWall`, `labBench`, a rail, a sprung plunger, a light gate, a card of the flight as the cart sees it) |

Their covers are in `js/render/covers.js`, by name; `test/experiments.test.mjs`
works each rig as a student would.

## A question in parts — `parts` on a scenario, `js/parts/`

Most papers ask two, three or four things about one motion. A library
scenario lists them in `parts`, from its FIRST paper (the one `example` holds),
and the stage steps through them: (a) (b) (c) buttons over the transport, and
"Show me part (b)" plays on to that part's moment and stops there. The part's
moment is ringed on every graph, its working step is lit in the working panel,
and its answer is the engine's own number with the real numbers substituted.

```js
parts: [
  { label: 'a', kind: 'time', ask: 'How long after A is thrown do the two collide?',
    find: 'meet.t', sym: 't', unit: 's', dp: 3, at: 'meet.t', step: 'meet', paper: 3.5 },
  { label: 'b', kind: 'height', ask: 'How high above the ground are they then?',
    find: 'meet.x', sym: 'h', unit: 'm', at: 'meet.t', uses: ['a'], paper: 8.75 },
  { label: 'c', kind: 'time', ask: 'B is now dropped 2 s after A. When do they meet?',
    given: { 'B.t0': 2 }, find: 'meet.t', sym: 't', unit: 's', at: 'meet.t', paper: 2.75 },
  { label: 'd', out: 'needs momentum, which is another chapter' },
]
```

| field | what it is |
|---|---|
| `label` | `'a'`, `'b'`, `'ii'`, `'c ii'`… — shown as (a), (b), (ii), (c)(ii) |
| `ask` | what the part asks, in our OWN words (the papers are copyrighted). Prose; any maths in it goes between `$` signs and is set by `js/notation.js` (`'the velocity at $t = 2$'`) |
| `kind` | what it answers: `time` `height` `distance` `displacement` `speed` `velocity` `acceleration` `angle` `position` `meeting` `time-above` `area` `impulse` `show` (a "show that"), `force` (a force found with F = ma: the resultant, or a resistance or friction from it), `graph` (a sketch: no `find`, the stage is the answer, `say` tells the student where to look), `other`. The reader matches on it |
| `find` | which engine output answers it: a dotted path into the kit's `solve()` answer (`'meet.t'`, `'f.tFlight'`, `'answers.0.value'`). A segment `name(3)` calls the engine's own function there (`'f.startOf(3)'`, `'f.posA(10).x'`). A segment that meets an array is an index if it is a number, else the element whose `key`, `name`, `id` or `kind` it is (`'extras.tMeet'`, `'events.overtake.t'`). A list of paths for a part with two answers (`['x.0', 'x.1']`: two times) |
| `sym`, `unit`, `dp` | how the answer is typeset: `M`${sym} = ${num(v, dp)} [${unit}]`` — `sym` is notation source (`'v'`, `'t_1'`, `'theta'`), `unit` too (`'m s^-1'`). `dp` defaults to 2; `trim: true` drops trailing zeros. `suffix` is notation after the number, for an answer in letters (`suffix: 'u/g'` sets 2u/g; a coefficient of 1 is left out) or a degree sign. `vec: true` with two paths sets them as one vector in i and j. `words: { yes, no }` for an answer that is true/false |
| `at` | the part's moment on the stage: a path like `find`, a number of seconds, or `'end'`. Left out: the moment of `find` if it is a time, else the end |
| `span` | `[from, to]` instead of `at`, for an interval (a time above a line): both ends ringed, the band marked on the clock |
| `graph` | for a `graph` part: which graph it asks for (`'g-s'`, `'g-v'`, `'g-a'`); the velocity–time one when left out |
| (stage) | a kit's stage gets the part on show as `o.askPart` (the part object, or null), so it can mark what the part asks for |
| (graphs) | a series whose `fn` returns NaN past its own end (a motion that is over) is tagged beside its last point, not in the margin; early tags are spread among themselves and never push a margin tag; the tag margin is as wide as the widest tag |
| `step` | which working step answers it: text matched against the step titles (case and tags ignored), or an index into `kit.working()` |
| `given` | `{ box: value }` — boxes this part adds or changes, from this part on, keyed as `example` is. Leave it out when the example already holds everything |
| `carry` | `{ box: 'a' }` — from this part on, the box takes part (a)'s answer: the ENGINE's value, never a typed one. The part says so: "using t = 3.5 s from (a)" |
| `uses` | `['a']` — the part leans on (a)'s answer without changing a box; it says so the same way |
| `paper` | the mark scheme's answer (a number, or a list for `find` lists), for `test/library.test.mjs` only; `tol` its tolerance (default: half the last place the paper gives). Never shown as the app's answer — rule 4 |
| `rel` | `'>'`, `'<'`, `'>='` or `'<='` for an answer that is a range: `θ > 76.0°` (default `=`) |
| `note` | one line said under the answer, notation between `$` signs (`'They meet at $O$ itself.'`) |
| `out` | instead of everything else: the part is out of scope, and why. It shows as a dimmed chip |

A scenario may also list `answers`: more outputs in the same shape (with `say`
instead of `label` and `ask`, and `example`, that paper's own boxes, when the
scenario's example cannot answer it), for what its OTHER papers ask — the whole
distance, the top speed. An answer with `when` (a pattern) is matched only to a
question whose words it fits: From a height's hoop distance, `when: 'hoop|basket…'`. Ask Suvat's reader picks a part's answer from a
scenario's parts and answers by key (`speed1`, `speed2`, `graph`, `time`: the
kind, numbered when it comes twice), see `js/parts/answers.js`; the list it is
shown is generated by `node tools/reader-catalogue.mjs` into
`worker/src/library.js`, and a test fails when that is out of date — run it
after changing a scenario's `parts`, `answers`, boxes or `example`. A scenario's `reader` is one line to the reader on how its boxes go together, where the labels are not enough (`journey-stages`).

The boxes for part (k) are the student's boxes at launch, then every earlier
part's `given` and `carry`, in order. A part whose boxes differ from the one
before re-solves. With the student's own numbers the parts still step, and
every answer is what the engine says for those numbers.

`js/parts/parts.js` is pure (lookups and merges, no physics): `pick`,
`partBoxes`, `answerOf`, `momentOf`, `stepOf`. `js/parts/strip.js` draws the
strip, the clock ticks and the working panel's part card. `js/app.js` only
holds `state.part` and calls them.

## The composer — `js/compose/`, `js/render/composed.js`

Ask Suvat's answer to a question no scenario draws ("a car is driven off a
cliff"): a RECIPE that names pieces already listed on this page, checked,
assembled and played by the library's own route.

```json
{ "title": "A car off a cliff", "backdrop": "cliff", "engine": "projectile",
  "objects": [{ "figure": "car", "name": "the car" }],
  "numbers": { "h": 40, "u": 15, "theta": 0 }, "effects": ["splash"] }
```

| file | what it is |
|---|---|
| `js/compose/registry.js` | the pieces, as data: `BACKDROPS` (cliff, tower, bridge, house, ground, sea, road, rails, orchard, hall — each with the engine's `place` word, what is `below`, and whether it has an `edge` to launch from), `FIGURES` (car, lorry, train, cyclist, runner, motorcycle, ball, stone, particle, ship, robot — real size `m`, least drawn size `min`, `views`), `EFFECTS` (splash, dust, ring, flash), `ENGINES` (projectile, stages, overtake, pair, bounce, plane — each the kit it wraps, its view, how many objects, its `boxes`; `ready` says whether the composed stage draws it yet), `ANSWERS` per engine in the parts format |
| `js/compose/recipe.js` | `check(recipe)` → `{ ok, recipe }` or `{ ok: false, reason }`: an unknown piece, a figure the engine's view cannot draw, a number that is not one of the engine's boxes, a negative height, an angle past 90°, a misread huge number — each refused in words. `compose(recipe)` → `{ scenario, kit, boxes }`: a scenario in the library's shape (`group: 'composed'`, `answers` from the engine) and a kit that is the engine's own kit with the composed stage, so the values screen, solve, working, readouts, graphs and parts are the engine's. g left out is Earth's (the app's 9.81) |
| `js/compose/reveal.js` | the veil a composed scene arrives behind: a blurred copy of the stage's canvas, a sweeping light, the Ask Suvat orb, each of the recipe's pieces named and ticked as it goes in (`steps(recipe)`), then lifted from the top down onto the motion. Styles: `css/compose.css` |
| `js/render/composed.js` | the stage. Side on, one scale both ways (`fitClear`); the backdrop from `heights.js` (`seaScene`, `seaCliff`, `riverScene`, `bridge`, `fields`, `tower`, `curtainWall`, `tree`), `target.js` (`house`), `apples.js` (`appleTree`, `apple`), `scenery.js` (`tarmac`, `railBed`, `interior`, `floorboards`, `water`); a thrown figure leaves `thrower`'s hand; a vehicle or a person is the moving thing, drawn round the engine's point, turned to its velocity, wheels turning; the landing effect at the engine's time (`bigSplash`, `dust`, `pulse`, `flash`); the path, velocity (components dashed across, solid up), acceleration, the height and the landing distance as dimension lines |

`byId` finds composed scenarios (`COMPOSED` in `js/scenarios.js`); the app
registers each kit under the scenario's id. `SUVAT.compose(recipe, parts)` in
the console composes and plays one. The reader is told the pieces by a list
generated from the registry: `node tools/compose-catalogue.mjs` writes
`worker/src/compose.js`, and `test/compose.test.mjs` fails when it is stale.

Engines the composed stage draws:
- `projectile` (js/core/height.js; its places `ground`, `water`, `road`,
  `track`, `floor`, `house`, `tree` take a launch from level ground, h = 0,
  and say each place in its own words) — `launch()` in composed.js.
- `pair` and `bounce` (the library's pair and bounce kits, their own boxes,
  including word boxes like `start: drop | down | up`) — `column()` in
  composed.js: the place at x = 0, the line just past its edge, whoever lets
  go standing on the edge (or on the ground below, or holding it at hand
  height in a hall), a trail, a meeting that flashes with its height and time
  marked, a bounce that rings the ground and squashes the ball, the height
  after each bounce marked as it is reached. They take only solid ground below
  (`below`) and only small things (`figures`).
- `stages`, `overtake` and `plane` are listed with `ready: false` and refused
  with that reason: the library's own scenarios already draw a road, rails or
  a map with the figure chosen.

A part that is another place or another motion carries its own `recipe`
(`{ label, asks, answer, recipe }`). `scenesOf(parts)` in recipe.js splits
them: the main scene steps through the rest; each scene of its own is composed
and registered, its part answered by its own engine in the chat reply, with
"Show me this scene" (`showScene(id)` in app.js) opening it behind its veil.

`worker/src/composeplace.js` `toComposed()` runs after the lead's `toPlace()`:
a library pair-vertical or bounce reading whose words name a tower, building,
house or hall becomes a composed recipe with that backdrop — the same boxes,
the parts' answer keys renamed to the composed engine's.

What moves is what is drawn. The reader names it (`who`, in the question's
own word); `figureOf(who)` in registry.js maps the word to a figure, exactly
(diver, person, she → `diver`; parcel, box → `parcel`; football → `ball`) or
as the closest one there is, and then the reply says so ("Drawn as a particle:
there is no rocket figure yet"). `fromReading(x)` in recipe.js turns a reading
of the twelve's launches or of From a height whose mover is not a ball or a
stone into a composed scene with that figure in that place, the numbers moved
unchanged; `app.js` `readInto` tries it first. In the Worker,
`toFigure()` (composeplace.js) fills `who` from the words if the model left it
out, and reads a person who JUMPS with no angle as straight up (θ = 90),
marking `assumed: ['angle']` so the reply says so; `toPlace` carries `who` and
`assumed` along. Places the composer added: `board` (From a height's diving
stand over its pool — `poolScene`, `divingBoard`), `air` (high over fields,
let go beside a hovering balloon; a helicopter or a plane is said to be drawn
as one). js/core/height.js gained the places `water`, `road`, `track`,
`floor`, `house`, `tree`, `air`, each in its own words.

What it lands on follows the question. The reader names it (`below`: sea,
ground, water, river, road, beach), and the Worker reads it from the words
when the model did not ("hits the ground", "at the bottom is the ground");
`toPlace` carries it. js/core/height.js `BELOW` lets any place land on
another surface in its own words ("hits the ground at the foot of the
cliff"). A backdrop lists the surfaces it can stand over (`belows`: a cliff
over the sea, the ground or a beach; a bridge over a river or a road; a tower
or a house over the ground or a road); `belowOf()` reads the word, and
`placeOf(recipe)` is the backdrop as the recipe has it. `fromReading` composes
a From-a-height reading whose surface is not the place's own, whatever moves.
The stage draws a cliff over fields with `scree()` at its foot, or over sand,
and a bridge over a road; the landing kicks up dust.

Places in `js/render/places.js` (PLACE_ART, by the registry's backdrop
name; each paints the backdrop and what it is launched from, called by
composed.js scenery()): `mountain` (two ranges of peaks lit on one face and
shaded on the other, snow to a ragged line, the far range hazed; a pine
shoulder, hillsides falling away to the valley floor and its stream; the
library's cliff as the ledge, scree at its foot), `forest` (trees to scale,
15–25 m, in three layers with mist between, light slanting through, great
foreground trunks, a forest floor of litter, moss, ferns and a path; a timber
platform with a rail and a ladder), `harbour` (a quay with its coping, tide
line, fenders, chain, bollard and ladder; boats with wheelhouses, masts and
reflections out in the harbour; a breakwater and a lighthouse), `city` (a
skyline, nearer blocks, the office block with a parapet and rooftop plant;
the street with a kerb, lamps and parked cars; `cityWidth()` frames the
block and puts the height's dimension beside it), `moon` (stars, the Earth
across a curved terminator, a far crater rim, a cratered plain, the cliff in
grey; g 1.62) and `mars` (a butterscotch sky with dust low over the plain,
stepped mesas, the cliff in red, or a launch pad with a gantry; g 3.71). On
the Moon and Mars the thrower wears a spacesuit (`thrower(…, { suit })`).
`seaCliff(…, { tones, cap, foam })` recolours the library cliff, leaves its
turf off, or its sea foot. A backdrop with its own g (registry `g`) uses it
unless the question gives one, and the reply says so. Two from one place:
the `twin` engine (js/core/twin.js, js/kits/twin.js), drawn by launch() as
one mover or two: B waits behind A (a thrower's span, or a vehicle's
length) and eases onto the engine's point as it goes; each has its own
H_max, and its labels carry its letter.

Props in `js/render/props.js` (`drawProp(g, kind, x, y, R, spin, ring)`,
each shaded and lit from the left, turning as it flies): `football`,
`tennisBall`, `golfBall`, `basketball`, `shot`, `snowball`, `waterBalloon`,
`phone`, `book`, `hammer` — registry figures with `prop: true`, read from a
question's words by `figureOf()`. A ball of a sport stays on the twelve's
pitch (fromReading's BALLISH); a phone, a book, a hammer or a water balloon
is composed and drawn as itself. Two on one vertical line can be any prop;
a bounce, a ball of a sport.

Effects in `js/render/impacts.js`, each at the engine's moment (age, life),
leaving what it makes once its life is over: `crater` (a bowl with a lit rim,
ejecta in rays; the Moon's and Mars's own landing, registry `lands`),
`snowPuff` (registry `snow`: puffs and clods, a dent left), `divot` (turf
clods, a scar), `sparks` (streaks and a hot glow), `confetti` (paper bursting
up and fluttering down) and `smokeTrail` (registry `smoke`: puffs along the
path behind it, swelling and thinning; a rocket's by default). Wet landings
keep their splash. Places `snow` (peaks, snow-laden pines, drifts, ski
tracks; a rock ledge under a snow cap with a cornice) and `desert` (a hazy
sky, buttes in heat shimmer, dunes with windward slopes and shaded slip
faces, rippled sand, cacti; a sandstone outcrop), both level places in
js/core/height.js. A place that draws its own ledge names it in the title
(registry `high`: "a snowy ledge", "a ledge on the Moon"). Also `splat` (a water balloon
bursting on dry ground, its own landing: registry figure `lands`) and
`crack` (a dropped phone's).

Animals in `js/render/animals.js` (`cat`, `dog`, `monkey`, `frog`, each
`(g, x, y, L, P, { leap, land, spin, ring })`): crouched on the edge, they
spring, stretch out in the air and reach down to land; registry figures with
`animal: true`. A squirrel or a fox is drawn as the cat, a flea or a kangaroo
as the frog, and the reply says so. `javelin(g, x, y, L, ang)`, thrown and
pointed along its path.

Strikers in `js/render/athletes.js`: `golfer` and `kicker`, `(g, X, Y, H, P,
{ pose, ring })`, feet at (X, Y), the ball at `GOLF_BALL_AT` / `KICK_BALL_AT`
of their height ahead of the feet; pose 0 the backswing or the leg drawn
back, 0.5 the strike, 1 the follow-through. A golf ball is hit and a
football kicked by them (registry figure `verb`), except from a hand's
height. Places `pier` (a seaside pier on iron piles braced in X, railings
and lamps open at its end, beach huts and a pavilion along the shore, gulls)
and `site` (scaffolding up a concrete frame, safety netting, a tower crane
with a load on its hook, mud with ruts, a skip and sand).

Carriers in `js/render/carriers.js` (`helicopter`, `plane`, `drone`, `bird`;
registry `CARRIERS`, `carrierIn(text)`; a recipe's `carrier`, backdrop `air`
only, a balloon if left out or unknown): drawn at the point it lets go from,
holding the thing before; a moving one (a plane, a drone flying across)
keeps over what it drops at the engine's speed across and flies on off the
frame after it lands, fading; a hovering one fades where it is. The
helicopter is rescue yellow and the plane a light cargo plane, high wing
and propeller, its belly door at the point, aft of the wing; the drone has
four rotor discs and landing legs; the gull is outlined and its wings are
never flat. No thrower is drawn under a carrier (`thrown` excludes it), and
labels keep off it (`L.reserve`). A recipe keeps the question's own word
(`carrierWord`: "a seagull") for its title and caption, and the reader
composes a stone or a ball let go from a helicopter, a plane, a drone or a
bird rather than leaving it to the twelve. What a carrier lets go is what
moves (`whoIn`). Off a carrier, "Out from the edge" reads "Across from
where it was let go". Thrown from a hand's height, a thing
starts in the hand of the thrower (drawn larger than the scale so it reads)
and eases onto the engine's path; struck balls are to scale with a small
floor, resting one radius up off the ground.

Batch 7. Places `canyon` (banded red rock walls with buttresses and ledges,
mesas on the far rim in haze, a silt-green river in the gorge; from the near
rim, a juniper on it), `waterfall` (a wooded gorge, the river pouring over a
mossy rock step into a plunge pool with foam rings and spray; it leaves from
the dry rock beside the lip) and `lighthouse` (on its rock in the sea, white
and red bands, from the gallery round its lantern; its beam turns at night);
`strata()` lays banded rock for any of them. Effects in `impacts.js`:
`leaves` (a forest's own landing: autumn leaves flung up and fluttering
down, a scatter left), `sandSpray` (registry `sand`, a desert's: grains in a
low fan, a cloud, a dent with heaps), `mud` (a building site's: a crown of
wet mud, clots, a puddled dent with spatters; on the open side only) and
`burst` (a firework's at the top of its flight, on its own wall clock from
the engine's `tApex`: a flash, shells of stars drooping and twinkling out;
deeper tones ringed dark by day). Figure `firework` (composed.js
`firework()`: a red paper tube with a gold band, its cap and guide stick,
sparks at the launch; after its burst, only the charred tube and stick fall,
tumbling); it trails smoke and bursts by default. A backdrop's `lands`
(forest leaves, desert sand, site mud) is its landing's effect.


Batch 8, the sports grounds. Places `pitch` (a football stadium: the stand
across with its crowd, roof and floodlight pylons, advertising boards, the
pitch mown in stripes; from a height, `grandstand()`: an upper tier
cantilevered out to its front edge over a lower tier set back, crowd on
both), `golf` (a tree line and a clubhouse, the fairway in stripes between
the rough, a bunker clear of the landing, the green round where it lands
and the pin just beyond, its flag waving; from a height, a raised tee on a
wall of railway sleepers) and `stadium` (athletics: the far straight's red
lanes, the infield with white arcs every ten metres out from the throw, the
near track along the foot of the frame). Helpers `crowd()`, `farStand()`,
`mownTurf()`. Effect `net` in `impacts.js` as `goal(g, G, age, life)`: a
goal side on, its front post where the path comes down through 1.8 m and
its net just behind the landing, the back bulging and swinging back when
the ball meets it; a football (or a ball) on a pitch goes in the goal by
default, anything else digs a divot. `archer(…, { pose, aim, ring })` and
`archerHand(H, aim)` in `athletes.js`: an arrow is shot by an archer, the
bow arm out along the aim, the string drawn to the cheek and loosed; the
arrow sits on the bow (sized to the archer) and eases onto the engine's
path. Golf and athletics words (`fairway`, `tee box`, `shot put`, `athletics
track`…) name their places; football words keep the app's own pitch.


Batch 9. Places `ship` (a ship at sea side on, its stern at the edge: a dark
hull over red antifouling, portholes, a white deckhouse with its funnel and
lifeboats, a rail open at the stern, a wake), `dam` (the crest of a
concrete dam with its rail and lamp, the wall in lifts with seepage stains,
the spillway pouring beside it, the reservoir behind among wooded hills, the
river below) and `playground` (trees behind a fence, swings swaying on an
A-frame, a see-saw, a blue-grey rubber surface; from a height, a play
tower's platform with its roof, ladder and slide behind). After batch 7's
critic: the canyon in ochre and buff (clear of the velocity's orange), the
waterfall's curtain in ragged ribbons with the river running to its lip,
leaves in yellows and olives, sand spray shadowed and pale-topped with dot
grains, mud dark and wet, a firework's burst twice the size with the apex
label held off it, its smoke stopping where it bursts, its tube blue; a
carrier is part of a composed scene's id. After batches 8–9's critic: the
stadium's track is blue (a red one hid the path, rule 2) and its arcs run
only out to the landing; `grandstand()` is seen end on, stepped tiers with a
spectator on each step, a cantilevered roof on its column, the far stand
kept below it; the goal's net bulges over half a second; golf's clubhouse
stands in front of its trees, its tee markers are pegs, its pin clear of
the landing's label; an archer's arrow is drawn at the engine's point
unless the bow hand is there; the ship's deckhouse is smaller, its rail
dark, its lifeboats yellow on davits, its hull plated with an anchor; the
dam has its reservoir and a spillway from the crest; the playground's
swings and see-saw stand clear of the whole flight, on a rubber strip in
the grass, its tower roofed above head height. A From-a-height reading of
a place the composer draws (ground, snow, a ledge, a green, a branch) is
composed there; a branch over a river is the orchard's tree on a bank; a
diving bird is figure `bird`.

Batch 10. Figures in `js/render/vehicles.js` (`VEHICLES`: each `draw` and
its `mid`, the engine's point above what it runs on): `bus` (blue, a white
roof band, its windows lit at night, a door, two axles), `tractor` (green,
a big rear wheel with tread and a small front one, yellow hubs, a glazed
cab with its driver, an exhaust stack), `speedboat` (a white hull with its
stripe, windscreen, driver, outboard, spray at the bow; its waterline at
Y), `jetski` (and its rider in a life jacket), `skier` (in the tuck, skis
tipping up in the air), `snowboarder` (arms out, grabbing the board in the
air) and `horse` (and its rider: legs walking on the ground, folded as it
jumps, the rider forward over its neck). Effects `skid` (tyre marks laid
behind where a vehicle comes down, which stay, and smoke billowing from its
wheels as it brakes; a car, lorry, motorcycle, bus or tractor landing on dry
ground, by default) and `bubbles` (something heavy sinking away after it
goes into water, bubbles wobbling up where it went in; by default for a
stone, a shot, a coin, a phone, a vehicle… — never a ball or a boat). A
vehicle down on dry ground settles level on its wheels.

Batch 11. Places `beach` (the sea with breakers rolling in, the wet sand
shining, the dry sand with striped parasols and towels clear of the flight;
from a height, the promenade's sea wall with its rail; it lands in sand),
`room` (papered walls, a curtained window with its light falling, a
picture, a sofa and a bookcase clear of the flight, a rug on floorboards;
from a height, the landing at the top of the stairs with its banister) and
`planet` (another world for a question's own g: a ringed giant and two
moons in a dark sky, a slate-and-rust plain with glassy crystal outcrops;
from a height, a rock ledge; it lands in a crater). Effect `catch` in
`impacts.js` as `diveCatch()`: a fielder diving from beyond the landing,
stretched flat, takes it in both hands just above the ground (labels kept
off them). Beach words never take a cliff, pier or harbour's question.

Batch 12, launchers, in `js/render/launchers.js` (`LAUNCHER_ART`,
`launcherSize`; registry `LAUNCHERS`, `launcherIn(text)`; a recipe's
`launcher`, engine projectile, any backdrop but the air): drawn at the
launch point in place of a person, aimed along the engine's launch angle.
`cannon` (dug into a pit behind a wall of sandbags, its muzzle at the
surface; it recoils, flashes and rolls out smoke as the engine's clock
starts), `ramp` (a timber kicker on its frame rising to its lip at the
launch angle; on level ground it stands on the ground and is the height,
with no wall) and `catapult` (its arm loaded down to the cup at the launch
point, swinging up against its padded crossbar as it lets go). Titles say
"fired from a cannon", "off a ramp", "flung from a catapult"; the reader
composes a ball or a stone that a launcher sends off.

Batch 13, more balls and who strikes them. Props `rugbyBall` (a leather
oval, end over end, kicked by the kicker), `cricketBall` (deep cherry with
its white seam), `baseball` (white with red stitching) and `volleyball`
(white, blue and yellow panels). In `athletes.js`: `server(…, { pose })`, a
tennis player whose racquet drops behind the back, swings up to meet the
ball at full stretch (`SERVE_AT`) and follows through; `batter(…, { pose,
bat })`, side on, the bat cocked behind the head, swung level through the
ball at waist height (`BAT_AT`) and round over the shoulder, a flat willow
blade and pads for cricket, a round bat and helmet for baseball. A serve
from up to 3.4 m is struck by the racquet, never off a wall; the reply says
"struck by the racquet" or "by the bat".

Batch 14, more animals. `kangaroo` in `animals.js` (an animal like the cat:
crouched, stretched out in the hop, its feet swinging forward to land; its
tail out behind), and `SWIMMERS`: `dolphin` and `fish` (a salmon), drawn
along their path with their tails beating; from the water (h 0 over the sea
or a river) each waits as a dark shape below the surface, bursts out in a
splash, and goes back in with another; no jetty is drawn under them. Their
titles say "leaping from the open sea".

Batch 15. Places `carpark` (a multi-storey car park: concrete decks on
columns, cars parked on each, a barrier with hazard paint along each edge,
open on the top deck where it leaves from, the stair tower with its lit P
sign, the street below), `volcano` (an ash-hazed sky, its cone with lava
white-hot in the crater and crimson down a channel — never the velocity's
orange — an ash plume leaning back over the cone, a plain of old flows; a
rock thrown out of its crater flies red-hot trailing smoke, no one throwing
it, and lands in a crater) and `quarry` (drilled limestone benches stepping
down, a safety bund on top, a rock pool and a dump truck on the floor). After batches
11–14's critic: the catapult is cocked back and throws over the top
(`catapultArm()`: the stone rides in its cup as the arm swings up over the
first moments, then is on the engine's path); the cannon's barrel rests over
its sandbag parapet; a launcher keeps labels off it; the diving catch
arrives with the ball, over the end of its flight, its hands at it; a thrower
sized to a hand's height never shrinks below its floor; the room's stairs
have a handrail and a cupboard wall under the landing, no sofa behind them;
places can keep labels off their props (`c.reserve`); a salmon or a dolphin
may leap from the water at the foot of a place with an edge (h 0, the
engine's level place `pool`; at a waterfall it brings its fall); the
kangaroo is filled, not outlined. After batch 15's critic: the car park's
barriers are a low kerb and cables on posts, so its parked cars show, its
stair tower kept on the canvas with its sign below the readouts; the volcano
is a broad cone with concave flanks, a dished crater behind the rim with a
small white-hot and crimson glow (never orange), a plume pale enough by
night, lobed old flows on the plain, its rock's smoke under the flown path;
the quarry's far wall recedes in hazed grey benches with rubble on each
ledge, its near face warmer and darker with shadowed steps, its pool and
truck placed clear of the whole flight; the landings are named "the
street", "the plain", "the quarry floor". Then: carrier `cloud` (a rain cloud,
billowing domes lit from above over a flat dark base, rain streaking from it,
lightning now and then at night; "falling from a cloud"); props `hailstone`
and `raindrop` (fall by themselves, no thrower); animal `goat` (a shaggy
off-white coat, swept-back horns and a beard, through `quadruped`'s new
`head` hook); a rock, a boulder or an outcrop it leaves from is the
mountain's ledge ("A goat off a rock").

Figures added to `figures.js`: `diver(g, cx, cy, H, P, { tuck, arms, spin, dir })`
— a person in a swimsuit and cap, drawn round the hip so a stage can turn
them; `tuck` 0–1 folds the knees to the chest and the arms round the shins,
`arms` 0–1 swings them from the sides through in front to overhead; on the
composed stage a jump upwards tucks and turns one and a half times to enter
head first, a dive out tips over gently, and the entry splashes with
`ripples()` spreading. `DIVER_FEET` stands one on a board. `skateboarder(…)`
— the same person crouched on a deck with trucks and turning wheels
(`SKATE_FEET`). `parcel(g, cx, cy, L, P, { spin })` — a taped cardboard box
with a label.

Pieces the composer added (composed.js): `wall(g, x0, edge, top, Y, k)` — a
dressed stone wall with a coping; `jetty(g, x0, edge, deck, Y, bottom, k)` — a
timber jetty on piles over the sea. figures.js gained `airborne` (no ground
shadow under a figure in the air).

## Engine models — `js/core/`

### Numbers — `js/core/numeric.js`

`snap(x)` — floating-point dust off a number and nothing else: 8.749999999999993
is 8.75, 2⁄3 stays 2⁄3. `rat(c, maxQ)` — c as p⁄q in lowest terms when it is one
with a small q. Every engine uses these two; there are no private copies.

### Pace — `js/core/pace.js`

`timeLapse(tMax)` — the multiple of real time (1, 2, 5, 10, 20…) that plays a
motion lasting minutes inside about fifteen seconds; `lapseNote(value, tMax,
lapse)` — the pace card's sentence for it. A kit opts in with `lapse(f)`.

### Motion in stages — `js/core/stages.js`

`staged(stages)` — one object along one straight line, in stages of constant
acceleration. A stage is `{ t0, t1, x0, u, a, kind }`; before the first it is
still where the first starts, after the last it is still where the last ends.
Gives `pos(t)`, `vel(t)`, `acc(t)`, `state(t)` (with the stage it is in),
`stageAt(t)`.

`meetings(A, B, { from, to })` — every moment two staged motions are at the
same place. Between consecutive stage changes of either, the difference is a
quadratic, so the meetings are its roots — found exactly, never searched for.
Two moving together are reported once, as `together`. This is the engine for
every "when do they meet / when does B overtake A / when do they collide"
question on one line: vertical, along a road, or a race.

`quadRoots(c2, c1, c0)` — the real roots, in order, numerically stable.

`toLevel({ t0, x0, u, a, kind }, level)` — a stage that runs until the object
first reaches a level (the ground); `t1` is Infinity when it never does.
`rebound(prev, k, level)` — the stage after an impact: from where and when
`prev` ended, back the other way at k times the speed it arrived with, until
it reaches the level again (kind `'rebound'`, with `vIn`). A bouncing ball is
`staged([toLevel(...), rebound(...), rebound(...)])`: position continuous,
velocity jumping at every impact. `timesAt(m, x, { from, to })` — every
moment a staged motion is at position x, each `{ t, v }`.

Used by: `pair-vertical`, `journey-stages`, `two-on-a-road`, `bounce`.

### Two particles in one vertical line — `js/core/pair.js`

`particle({ h, u, t0, g })` — a particle held at height `h` until `t0`, then
free with a = −g, then at rest on the ground. Its stages, plus `tLand`, `vLand`,
`tTop`, `yTop`.

`solvePair({ A, B, g })` — each `{ h, u, t0 }`, up positive, heights from the
ground, `t0` blank for 0. Finds the first meeting while both are above the
ground, or says why there is none (never in the air together; one stays above;
the same motion twice). Gives `meet { t, x, vA, vB }`, `rows` (each particle's
u, v, a, s, t at the meeting, t from its own start), `extras` (time, height,
both speeds, the difference in speeds, the closing speed) and `f`, whose
`at(t)` and `gap(t)` the stage reads.

`pairWorking(solved)` — the heights multiplied out, set equal, solved (linear
when the t² terms cancel, the quadratic formula when they do not), the height,
both velocities.

`poly([c0, c1, c2], dp, { desc })` — a polynomial as notation source, written
the way a student writes it.

Used by: `pair-vertical`.

### A journey in stages — `js/core/journey.js`

`solveJourney({ u, stages: [{ kind, v, t, a }], T, D, rel, at })` — any number
of stages (up to `MAX_STAGES`), each `kind` one of `KINDS`: `up` and `down`
change speed at a steady rate `a` (a size) to `v` in time `t`; `hold` holds the
speed for `t`. `u` is the speed at A; any of it may be left out. `rel: { kind:
't' | 'a', x, y, k }` says stage x's time (or rate) is k × stage y's. Questions
`at: { t, s, v }`. Every speed and time is written as `c0 + c1·x` in the one
unknown x — the speed the paper leaves out (V), or else the time it names —
from each stage's own v = u ± at, the relation and the whole time; then the
equation left over, usually the area (each stage's piece, ½(u + v)t or ut,
added up), is solved for it, linear or quadratic, and roots that make a time
negative, a speed negative, or a stage go the wrong way are rejected with the
reason. Anything given and not needed is cross-checked. Gives `J` (`w`
boundary speeds, `t`, `a`, `s` per stage, `T`, `D`, and `v1…`, `t1…`,
`a1…`, `s1…`), `rows`, `steps`, `answers`, and `f`, a staged motion with
`stageAt(t)` and `startOf(i)`.

The three-stage trapezium, rest to rest, is still asked in its own names:
`solveJourney({ V, t1, t2, t3, a1, a3, T, D, rel: { kind: 't3=k*t1' | 'a3=k*a1'
| 't1=k*t2', k } })` (`threeStages()` turns it into stages), and its working
keeps the mark schemes' D = ½(T + t₂)V.

`journeyMotion(J)` — the stages as a motion. `askAt(f, J, at)` — the speed and
the distance gone at a time, the time at a distance, every time at a speed,
each worked inside its own stage and added on to the stages before.

Used by: `journey-stages`.

### Two on one road (or two tracks) — `js/core/overtake.js`

`mover({ t0, x0, u, hold, a, V, tau, ends }, name)` — one vehicle: waiting at
x0 until t0, holding u for `hold` seconds (blank is none), changing speed from
u at a for tau to V, then holding V (V = 0: at rest); any two of a, V, tau fix
the third, a alone keeps accelerating. `timeAt(mover, X)` — when it first
reaches X (coming to rest exactly at X counts, though it is a tangent).

`ends: true` — its change of speed ends exactly at `line` (V blank is 0: it
comes to rest there, "beside the point Y"). The line then fixes whichever one
of its hold, rate and time changing speed is missing, from the area under its
speed–time graph: s = uT + ½(u + V)t. Two that both come to rest at the line
at one instant are one `line` event with `rest: true` (with `first` set when
one stopped there earlier), never "the same motion twice".

`find: 'A.hold'` — the time T_A it holds its first speed: for one that ends at
the line, from s = uT + ½(u + V)(t − T) with t the other one's time to the
line (Edexcel M1 J16 Q4, J10 Q5, as the mark schemes write it); for one that
does not, from the rectangle, the change and the rectangle after it. With
`ends`, `find` may also be its rate, its time changing speed or its V, and the
rest of its change is worked after it. `sameSpeed(A, B, tMax)` — where the two
speed–time graphs cross (`f.crossings`). `f.dist(t)` — each one's distance so
far, the area under its line. `where: 'rail'` draws two trains on parallel
tracks between the trackside posts X and Y (figures.js `train`, `rails`,
`post`), and everything the engine says then calls the start X and the line Y
(`railWords`). The kit adds `lights` (figures.js `trafficLights` at the start)
and `figs: { A, B }` — each one's figure on the road from `FIGURES` (car,
motorcycle, lorry, cyclist, runner); the default is two cars on one road.

`solveOvertake({ A, B, line, at, find })` — every moment the two are level
(`events`, each with a `kind`: `start`, `overtake`, `level` — level without
passing, as at a tangency — `line` and `time`, level at the line or the time
asked about), and, with `find: 'B.V'` (or a, tau, for A or B), the one hidden
number that makes them level at `line` or at `at` — whether it is still
changing speed then or holding its speed. A root that cannot be (a negative
speed, a time longer than there is, a change of speed against its
acceleration) is in `rejected` with its reason; with no answer at all, the
refusal says how far it can get in that time, at best and at worst. Gives `found`, `extras` (each one's time and speed
at the line, the time on a late one's own clock, the difference in speeds) and
`f` with `at(t)` and `gap(t)`. `overtakeWorking(solved)` — the other one's time
at the line, the equation for the hidden number (as the mark schemes write it),
and each crossing as two positions in t set equal.

Used by: `two-on-a-road`.

### A particle in a plane, in i and j — `js/core/plane.js`

`solvePlane({ r0, u, a, vT, T, at })` — vectors as `{ x, y }` (x east, y
north); `vT` at time `T` instead of `u` runs back to u = v − aT. `at` asks:
`t` (velocity, position, speed), `moving` and `due` (compass keys of
`COMPASS`), `par` (`{ x, y }`: moving parallel to a vector, either way along
it), `x` or `y` (a coordinate), `speed`. An answer that holds for a stretch
(`always`, with `t` and `until`) has the times it starts and stops worked,
not only stated. Each answer comes with its rows
of working; `planeWorking` puts the two vector equations first. `vsrc(v)`
writes a vector as notation source (`-2vec(i) + 2vec(j)`).

Used by: `vectors-ij`.

### A projectile past one point — `js/core/target.js`

`flight({ ux, uy, h0, g }, P, kind)` — one projectile read at the point
P = { d, H }: the time and height there, the clearance, whether it is still
rising, the greatest height before it, where it lands (or that it hits a solid
`kind` it does not clear), and `span`, where a wall of height H would be
cleared. `KINDS` — wall, net, tree, face (a wall it hits), point.

`solveTarget({ g, h0, u, theta, ux, uy, d, H, tAt, kind, find, T, top, flag, pick, from, winLo, winHi, winBreak })` — kind is wall, fence, net, tree, face (a wall it hits, perhaps with a window) or point;
— given the launch, what happens at the point; or, with `find`, the angle
(`theta`: a quadratic in tan θ, two roots), the speed (`u`), or both from the
time to the point (`time`, with `T`) or from the greatest height (`apex`). `flights` holds
every answer, steepest first; `pick` chooses the one flown. `targetWorking` —
the find, the path as an equation in x, the point, the top, the landing, the
mark, and where a wall that high is cleared.

Used by: `over-the-wall`.

### A ball struck towards a fielder on the boundary — `js/core/boundary.js`

`solveBoundary({ u, theta, d, L, m?, g })` → `{ ok, verdict: 'catch' | 'over' | 'short', at: { t, y, speed, margin }, tShow, R, H, T, p, verdictHTML, f, … }`.
The projectile of `flight` (js/core/target.js) read at the boundary: t = d ÷ uₓ, y = u_y t − ½gt².
Caught when 0 ≤ y < L (strictly under the reach), over when y ≥ L, short when it is back at the
height it was struck from before the boundary. Then H, T and R on level ground, and p = mv with v
the speed it is struck at. `verdictHTML` is the exam answer, typeset by the engine. The motion `f`
ends at the catch (the ball at rest in the hands after it) or where it comes down. Used by:
`boundary-catch`.

### An impulse — `js/core/impulse.js`

`impulseLink({ m, I, u, v })` — the one momentum step a SUVAT motion takes,
along one line: I = m(v − u), with u just before and v just after, signed the
same way as I. Give the mass and any two of I, u, v; the third comes back with
the working row that found it (`row: { f, s, r }`, set as maths), or
`{ ok: false, reason }` — no mass, too little, or three that disagree. In scope
(build-rules.md) as a link between flights: a bounce, a kick, a catch. Never a
collision between two bodies or a force over a time.

Used by: `bounce` (up positive: before is −V, after +w, so I = m(w + V)).

### A ball that bounces — `js/core/bounce.js`

`solveBounce({ start, h, U, V, w, H, e, m, I, n, y, stop, axis, g })` — `start` is
`'drop'`, `'down'` or `'up'`; any two of the height h, the throw speed U and
the impact speed V fix the throw (one when released); any one of the rebound
speed w, the rebound height H or the fraction kept e fixes the bounce (more
are cross-checked to 1 %, and a rebound faster than the impact is refused).
Watches to the n-th impact (1–6, default 2), or with `stop: 'y'` to the first
time after the bounce it is at height y. `axis` `'up'` or `'down'` is the sign
convention every signed number is reported in; heights stay heights. Gives
`impacts` (each `{ k, t, vIn, vOut, H, gap }`), `crossings` of y (each `{ t,
after, since, dir }`), `top0` (the top of an upward throw), `extras` and `f`,
whose `at(t)` gives `{ y, v, a, vUp, flight }` and whose `jumps` are the
impact times. `bounceWorking(solved)` — the fall (v² = u² + 2as, then
v = u + at), the bounce, each flight between impacts, the total, and the
height asked about, all in the student's convention. `bounceMotion({ h, u, g,
e, impacts })` — the bare staged motion, up positive.

**The impulse — the one momentum step, for this vertical bounce only.** With
the mass m and the impulse I from the ground, the speeds before and after add
to I/m (arriving down, leaving up: I = m(v_after + v_before)). With the
rebound given it finds the impact speed — and the throw from it (Edexcel M1
June 2018 Q4: 7 N s on 0.2 kg rebounding at 10 m s⁻¹ hit at 25, so U = 24);
with the impact speed known it finds the rebound; with the mass alone the
impulse is found (`params.I`). Its working is its own first step. Nothing
else in the engines is momentum: a collision, a recoil or a force over a
time is another chapter. `yAfter` is the first time it is at y after the
bounce, whether or not the run stops there.

Used by: `bounce`.

### A throw from a height — `js/core/height.js`

No new physics: `solveHeight({ place, h, theta, u, v, s, t, g, level })` hands the
launch to the twelve's `solveLaunch` and reads the flight with `timeAbove`
(js/core/projectile.js). It adds what a cliff or tower question asks: the
greatest height above the sea or ground, the time in the air, the landing
speed, and the times at a height above the throw (`level`). `levelRows` writes
that last as working; the rest of the working is the twelve's `buildWorking`.
`PLACES` — cliff (over the sea), tower (over the ground), bridge (over a river), diving board (over a pool), well (straight down to its water), balloon (rising; what it lets go moves up at its speed).

Used by: `from-a-height`.

### Thrown and caught — `js/core/catch.js`

`solveCatch({ g, h, u, theta, yc, c: { t0, u, a }, find })` — the twelve's
projectile (`flight`) and one straight-line run along the ground: the ball's
vertical motion gives when it is at the catch height (on the way down), its
horizontal motion where; the catcher's s = u(t − t₀) + ½a(t − t₀)² gives the
number the paper hides (`find`: 'a', 'u' or 't0'), or with all given, how far
it is from the ball then. `catchWorking` lays the two out.

Used by: `catch-it`.

### A graph in segments — `js/core/trip.js`

`solveTrip({ segs: [{ u, v, t, who }], T, back })` — a velocity–time graph of
straight segments, each from its start velocity (the last one's end, or a
jump to `u`) to `v` over `t`; below zero is going back. Up to two times left
blank: a moving one fixed by ending back at the start of segment `back` (the
area from there sums to zero), a stop fixed by the total time `T`. Each
segment's acceleration and displacement as working (`tripWorking`).

Used by: `there-and-back`.

### Up a rough slope — `js/core/rough.js`

Projected up a rough slope. `solveRough({ u, alpha, mu, m, g })`: `a` up the
slope from −g(sin α + μ cos α) (with m, R and F in newtons, through R = m g cos α
and F = μR), `sUp` and `tUp` to rest, `stays` (μ ≥ tan α), and if not `aDown`,
`vBack`, `tDown` back to the start. The motion turns at `f.tTop`.

### Down the slope and across the flat — `js/core/runout.js`

`solveRunout({ look, alpha, u, L, mu1 | F1 | (vB, dB), m, mu2 | F2, vAsk, g })`: the slope's
acceleration `a1` (and `mu1` from two speeds), the speed `vBot` at the foot, then on the
level `a2`, `s2`, `t2` to rest — or `stopsOnSlope` with `dStop` (the longest the slope can
be when L is left out). `tAsk` is the time a given speed is reached on the slope. The path
is one coordinate: down the slope, then along the level.

**Stage pieces** (`js/render/runout.js`): `suitcase(g, L)` — a hard-shell case with ribs,
handle and wheels; a loading dock and a chequer-plate ramp onto a concrete floor; or the
rough slope's snow, sledge and pines on a hill with its flat.

### Pulled by a rope — `js/core/rope.js`

Pulled by a rope at θ to a rough surface (level, or a slope at α — or tan α), then
let go. `solveRope({ m, mu, alpha | tanA, theta, T | a, v, g })`: R with the rope's
lift, F = μR, `a` from the tension or `T` from the acceleration; let go at `v`, the
deceleration `a2`, `s2` and `t2` to rest; on a slope `stays` (μ ≥ tan α) or `aBack`.
Drawn from rest to `v`. `f.phase(t)` is 'pull', 'free', 'rest' or 'back'.

**Stage pieces** (`js/render/rope.js`): reuses `sledge` and `pine`, now exported from
`js/render/rough.js`, and `runner` walking ahead with its hand reaching for the rope;
a free-body card that tilts with the surface and loses the rope's arrow when it is
let go.

### The lift, its cable and its floor — `js/core/cable.js`

A lift raised by a light cable, a passenger on its floor. `solveCable({ a1, V,
t1, t2, t3, a3, D, M, m, g })`: the journey's `solveJourney` for the motion,
then in each stage the tension `T` = (M + m)(g + a) and the floor's push `R` =
m(g + a) — `T1`…`T3`, `R1`…`R3`, and `f.tension(t)`, `f.floor(t)`, `f.weight`, `f.weightPassenger`. The lift's
mass may be left out (only the floor's push) or the passenger's (only the cable, T − Mg = Ma). Refuses a
deceleration of g or more (the cable would go slack).

**Stage pieces** (`js/render/cable.js`): the lift's own stage (`js/render/lift.js`,
which now takes `o.keepRight` / `o.keepBottom` / `o.keepRect` to leave room for a card, keeping its labels out
of it, and `o.out` to hand back the car's place and the building's walls), and a
card of free-body diagrams — lift and passenger with T and their weight, the
passenger with R and theirs — redrawn for the stage it is in, at one scale.

### Down a rough slope — `js/core/slide.js`

Let go from rest down a rough slope. `solveSlide({ look, alpha, mu, s, t, v, m, g })`:
with μ, `a` = g(sin α − μ cos α) (and with m, R, F and the weight's component in
newtons) and one of s, t, v for the run through the twelve's `solve`; without μ,
two of s, t, v give `a`, and F = ma along the slope gives `mu`. Refuses μ ≥ tan α
(it never starts to slide) and an acceleration above g sin α.

**Stage pieces** (`js/render/slide.js`): `lifeboat(g, L)` — a lifeboat side on,
dark hull, bright upper strake, wheelhouse, mast and rail; `roofTile(g, L)`;
`woodBlock(g, L)` — a lab block with its grain and hook; a lifeboat station's
boathouse with open doors on a slipway of concrete on piles; a house with a
tiled roof, chimney and gutter; a wooden wedge on a lab bench.

### Into soft ground — `js/core/sink.js`

Projected straight up from A, h above soft ground, then sinking into it against a
constant resistance. `solveSink({ h, u | H | vL, y, m, R | depth, g })`: `u`
from whichever launch figure is given, `T` to the ground and `vL` there, the
times `tAt` at a height y above A; in the ground (down positive) `a` from
m g − R = ma, or from v² = u² + 2as with the depth, then `depth` or `R`, and
`tSink`. The motion (`f.pos`, `f.vel`, `f.acc`, up from A) holds at rest for
a pause after `f.tRest`, in which `f.replay(t)` gives the real instant a slowed
replay of the landing shows, `f.slow` times slower — for a stage whose event
is too small and quick to see at the motion's own scale.

**Stage pieces** (`js/render/sink.js`): `soil()` — a cut-away face of ground
under the turf (topsoil, clay, stones, roots, a soft wet patch); a round
magnifier fixed to the screen, joined to the spot it enlarges, that shows the
replay with the forces in the ground and the depth bracketed.

### Freewheeling downhill — `js/core/hill.js`

Down a slope with a constant acceleration, and F = ma along it. `solveHill({
u, v, s, t, a, m, R, alpha, g })`: three of the five (or the angle and two of
them) through the twelve's `solve`; with m, the resultant `F`, and the angle
the slope must have with no resistance (`alpha0`) and against R (`alphaR`), from
m g sin α − R = ma. Given α, the same equation gives a first.

### Back off the boards — `js/core/wall.js`

A slide against a constant resistance into a wall and back. `solveWall({ uA,
uB, AB, AC, R | m, I | w })`: a from v² = u² − 2as, the speed at C, F = ma for
m (or R), the rebound through `impulseLink` (js/core/impulse.js), then the time
`tBack`, distance `back` and resting place `stopAt` from A. The motion `f`
turns round at `f.tC`.

### Down the ice — `js/core/ice.js`

A constant deceleration along ABCD from speeds alone. `solveIce({ uA, uB, uC,
AD | AB | BC | a })`: each distance over a from v² = u² − 2as, the ratio AB : BC
in lowest terms (`ratio`, `ratioSrc`), then — given one more number — a, AB,
BC, CD, AD and the times `tB`, `tC`, `tD`. With none, `scaled` is false and
everything is over a (a = 1): the kit's `resolveUnits` and readouts say so.

### Over the rock — `js/core/heli.js`

A helicopter at a constant height with a constant acceleration in i (east) and
j (north), on `planeMotion`. `solveHeli({ r0, u, a, T, D, P })`: its speed and
bearing at T; the first time it is D from its start (from rest ½|a|t² = D, else
the first root of |ut + ½at²| = D); whether it passes directly over P (the i
equation's times, checked in j), and then the average velocity, its size, the
path length and the average speed, and whether they agree (`straight`).
Answers in `answers.T`, `answers.D`, `answers.P`.

### Two in a plane — `js/core/twoplane.js`

`solveTwoPlane({ units, A: { r0, v }, B: { r0, v, w }, find, at: { due, bOfA, dueT, apart } })`
— two at constant velocities; everything is about Δ = r_A − r_B, linear in t:
when one is due a compass direction of the other (and how far apart then),
when they are a distance apart (|Δ|² = d², a quadratic), and p in B's velocity
p·w from a direction at a given time. `bearing(v)` (exported) — clockwise
from north. `twoPlaneWorking` writes each.

Used by: `two-in-a-plane`.

### One question, three models — `js/core/models.js`

`solveModels({ u, D, a, limit, react })` — model 1 brakes to the sign, model 2
to the limit and holds, model 3 after the reaction time; each is the journey
in stages. When the numbers will not let a model do what it says, it does what
it can and says so: it stops short of the sign, reaches it still above the
limit, or passes it during the reaction time. Used by: `three-models`.

### Off the edge, across — `js/core/bench.js`

`solveBench({ look, g, u, d, tGap, drop, H, R })` — the twelve's `flight` at
θ = 0, measured from the edge: the speed given, or from two strips `d` apart
broken `tGap` apart (u = s/t), or from the edge's height and how far out it
lands; how far it has dropped at the second strip, and whether a strip set
`drop` lower is broken at its centre (within half a millimetre); the floor,
when the height is given. `benchWorking` writes each. Used by: `off-the-bench`.

### Through two points, in a letter — `js/core/clears.js`

`solveClears({ P, Q, beyond, u, a, g })` — from O on the ground, it just clears
a wall Pa away and Qa high and lands `beyond`·a past it. Both points in
2U²y = 2UVx − gx² give 2UV = gRa and U² = ga·P(R − P)⁄(2Q), so
tan θ = RQ⁄(P(R − P)) with no a in it; the speed or a fixes the other, then the
greatest height (in a and in metres) and the time. The motion is `flight`.
`ka(c)` (exported) writes c·a as notation source. Used by: `wall-in-a-letter`.

### Stage by stage — `js/core/chain.js`

`solveChain({ look, stages: [{ s, u, v, a, t }], S, T })` — up to four stages
along one line, each solved by the twelve's `solve` (js/core/suvat.js) from any
three of its five, the numbers typed preferred over those carried in. Speeds
carry across each join both ways (a blank start is the last stage's end, a
blank end is the next stage's start); a whole distance `S` or time `T` fills
the one stage missing it; a stage given four or five is checked. Then the
whole: distance, time, average speed. `chainWorking` writes each stage as the
solver did. Used by: `stage-by-stage`.

### Do they collide? — `js/core/collide.js`

`solveCollide({ A: { r0, u, a }, B: { r0, u, a }, at })` — two particles, each
the library's `planeMotion`; each position written as a quadratic in t part by
part; the part with fewest roots solved (`quadRoots`) and the other checked at
each root: they collide only where both agree. `at` gives each position at a
time. `collideWorking` writes it the paper's way. Used by: `do-they-collide`.

### Known from two moments — `js/core/snapshots.js`

`solveSnapshots({ r0, u, tu, a, at2: { kind, t, v }, a2, ask: { t, dir } })` —
a constant acceleration in i and j fixed by two moments: two velocities (a is
the change over the time between, u run back to t = 0), or two positions with
the velocity or the acceleration (the other from r = r₀ + ut + ½at²). At the
second moment the acceleration may change (`a2`): the second stage starts from
that position and velocity. Asks: velocity, speed and position at a time; when
it is moving in a compass direction (one linear relation, checked for the
right way). Each stage is `planeMotion`. Used by: `two-moments`.

### A displacement–time graph — `js/core/xtgraph.js`

`solveXt({ x0, pts: [{ t, x }], speed, ask: { ts }, tail: { c0, c1, c2, speed } })`
— straight pieces between corners: one corner time may be blank, found from
the speed of the sloping piece next to it (and every sloping piece checked
against the speed); the velocity in a piece is its gradient; distance is the
sum of each piece's size, displacement where it ends. After the last corner,
x = c₀ + c₁t + c₂t² (checked to join): v = c₁ + 2c₂t, and when its speed is
given. Used by: `xt-graph`.

### Two robots: closest approach — `js/core/robots.js`

`solveRobots({ R: { r0, v | r1, t1 }, S: { r0, v }, side })` — the motions
are `solveTwoPlane` (which finds a velocity from two positions); the vector
SR = r_R − r_S is linear in t, so d² is a quadratic, least where its gradient
is zero (or at t = 0 when they are already moving apart; never changing when
the velocities are equal). The floor is a square of side `side` centred on O;
when each robot would reach its edge is found, and a closest moment after it
is said to be off the floor. Used by: `robots-closest`.

### Two thrown up, in letters — `js/core/letters.js`

`solveLetters({ k, when, c, U, g })` — P up from O at U; Q up from O at kU,
when P is at its top (`when: 'top'`) or c·U⁄g after it. Run with U = g = 1, so
every time is a number times U⁄g and every length a number times U²⁄g;
`inLetters(c, top, bottom)` (exported) writes c·U²⁄g as (3U²)⁄(8g), U⁄g, 0.
Both have a = −g, so the ½gτ² terms cancel and the meeting is linear in τ.
With numbers for U and g, every answer in metres and seconds too. Used by:
`two-up-letters`.

### Two trains, one journey — `js/core/twotrains.js`

`solveTwoTrains({ A: spec, B: spec, ask: { t } })` — each train is the
journey engine (`solveStages`); when B's stages leave one number open, it is
solved again with A's distance (the same two stations), and the two must
arrive together. Equal speeds: in every stretch where each is in one stage,
v_A − v_B is linear in t — one root per stretch. The gap at a time is the
difference of the two `askAt` distances. Used by: `two-trains`.

### Past the posts, one acceleration — `js/core/posts.js`

`solvePosts({ gaps: [{ s, t }], u, a, look })` — from the first post to each
later one, s = ut + ½at² in the same u and a: two give a pair of simultaneous
equations (solved by substitution, written out), a third is checked; either u
or a may be given instead. Each post's speed is v = u + at. The motion is in
the chain shape (`kind: 'chain'`, stretches named P to Q…) so the
stage-by-stage road draws it, its posts named. Used by: `past-the-posts`.

### A velocity–time graph — `js/core/vtgraph.js`

`solveVt({ v0, pts: [{ t, v }], ask: { t, s } })` — straight pieces between
corners: each piece's gradient (the steepest the greatest acceleration), its
area (the running displacement, piece by piece), and every time the
displacement is a given value — back where it started by default — from
s = ut + ½at² within the piece (`quadRoots`). Also the displacement and
velocity at a time, and the distance travelled. Used by: `vt-graph`.

### Falling past two marks — `js/core/marks.js`

`solveMarks({ mode, g, vM, vN, t, h, H, k, look })` — down positive, a = g:
in numbers the twelve's `solve` works M to N from two of the speed at M, the
speed at N, the time and the distance; then how far above M it was dropped
from rest (v² = 2gs), and the ground when M's height is given. In letters
(the speed at N k times u at M) the same equations with u = g = 1, written by
`inLetters`: t = (k − 1)u⁄g, MN = (k² − 1)u²⁄(2g). Used by: `past-two-marks`.

### Thrown towards each other — `js/core/towards.js`

`solveTowards({ g, A: { u, theta, h }, B: { u, theta, h, t0 }, D, range })`
— each the twelve's `flight`, timed from its own launch (B t0 after A); AB
given, or A's range (u² sin 2θ⁄g). Level across is one linear equation in t;
each one's height then; they collide when the heights agree within a
millimetre and both are in the air, else pass (the gap said) or never meet
(one landed first, or A past before B is thrown). Used by: `thrown-towards`.

### Under the ceiling — `js/core/ceiling.js`

`solveCeiling({ g, h, u, top, C })` — straight up from h above the floor:
the speed given or found from the greatest height (v² = u² + 2as at the top);
under a ceiling C, whether it reaches it — if so, the speed there and the first
time (`quadRoots`), the run ending there; if not, the gap below; else the time
back to the floor. The motion is `flight` at 90°. Used by: `under-the-ceiling`.

## Notation — `js/notation.js`

`vec(i)`, `vec r` — a vector, in bold (HTML `<b class="m-vec">`, canvas
Unicode mathematical bold italic 𝒊). Added for `vectors-ij`; any vector anywhere.
A vector is held to its coefficient on one line (`.m-nb`): 28𝒊 never breaks.

`paren(src)` — a piece of notation source in brackets when it has a + or − at
its top level, so it can go into a product or after a minus as it stands
(`20 - V` → `(20 - V)`; `V`, `2V` and `(V - 5)/2` unchanged). Any substitution
built from pieces uses it, so no piece is ever a bracket short.

## Stages — `js/render/`

### The camera — `js/render/kitview.js` (every library stage, for free)

Drag to pan, wheel or pinch to zoom, Fit and double-click to reset: the
twelve's own camera (`scene.createCamera`, `attachControls`, `fitView`,
`easeCamera`), not a copy. `kitView(canvas, cam)` reads it as a view onto the
stage's pixel layout before the kit draws, and `fitCanvas` applies it, so a kit
needs no code of its own. Zoom runs from the fit (1) in to 6 — never out past
it, so the stage's labels stay above the 13 px floor — and a pan stops at the
layout's edges. The app calls it at its one render line for kits.
What belongs to the screen rather than the place — a graph panel, a key —
is drawn after the scene, after `unview(g)` (`util.js`), so it neither zooms
nor pans, with its own `labels()`.

### Scenery — `js/render/scenery.js` (every library stage stands on these)

The places, drawn as places, in the stadium's colours (`env()` reads the
theme's sky, haze, sun, grass, earth, concrete, window and shadow tokens; all
under about 35% saturation, away from the physics hues). Seeded (`rng`), so a
scene draws the same every frame.
- `skyscape(g, x0, y0, x1, horizon, { seed, sun, clouds, far })` — the sky in
  the theme's three bands, the sun's glow low on the left, soft clouds, and a
  far layer: `'hills'` (two misted ridges), `'skyline'` (low blocks, lit
  windows at night), `'trees'` (a tree line), or `'none'`; haze at the horizon.
- `grass`, `sandGround`, `tarmac` (grain, edge line, dashed centre, kerb,
  verge), `railBed` (ballast, sleepers end on, a rail with a bright head),
  `floorboards`, `water` (crests drifting with `phase`), `stone` (courses lit
  from the left), `interior` (a wall, high windows with light falling, a dado
  and panels), `softShadow(g, x, y, rx, ry)`.
- From above: `seaFromAbove`, `floorFromAbove` (tiles, grout, a sheen),
  `fieldFromAbove` (mown stripes), `skyFromAbove` (cloud shadows).
- `paper(g, x, y, w, h)` — a sheet with a shadow and a fine grid: a graph drawn
  over a scene sits on it, so it reads.
- `landscape(g, w, h, Y, o)` — a whole outdoor scene: `skyscape` down to the
  ground at Y, grass (or sand or water) below.
- `fitSide(box, area, { sky })` — fit a side-on motion's own extent (metres,
  y up) to the canvas at one scale both ways. A wide, low motion leaves height
  spare; the ground comes up to take most of it rather than leave the action
  in a strip under an empty sky. Returns `{ k, X, Y, ox, oy }`.

### Effects — `js/render/effects.js`

The moments a motion has: `dust`, `splash`, `pulse` (two meet; a mark
passed), `flash` (a collision), `squash(age, life)` (a bounce),
`speedLines`. Each takes `age` — the time since the ENGINE's event — and a
`life`; `ageOf(t, tEvent, tMax)` gives both (an event at the very end, where
playback stops, shows a third of the way through, so the impact still reads).
The engine says when; the art only shows it (rule 4).

### Figures, detailed — `js/render/figures.js`

`car` — a painted body with a sheen, glass with a highlight, a door seam,
`roadWheel`s in their arches turning with the distance, a headlight and a tail
light that glows when `brake` (slowing: v·a < 0), a soft shadow. `train` —
cream carriages with a livery stripe, glazed windows and doors, bogies with
road wheels, a headlight, a pantograph, a soft shadow. `runner` — dressed (a
shirt, shorts, skin lit from the left, hair, shoes), the far limbs in shade, a
soft shadow; the stride is unchanged. The surfaces `roadway`, `rails` and
`runningTrack` draw the scenery's tarmac, railway bed and a red running track.

### One question, three models — `js/render/models.js`

Three lanes of one road, the same `car` in each, `speedSign(g, x, Y, limit, P)`
(exported) at the same distance: model 1 brakes to the sign, model 2 to the
limit and holds, model 3 after a reaction time. Kit `models`, engine: the
journey in stages, once per model. Used by: `three-models`.


### Two on a map — `js/render/twoplane.js`

A map from above at one scale (sea for ships, sky for birds), both tracks, the
vector from B to A, each asked moment ringed; `shipTop(g, x, y, s, a, color, P)`
and `birdTop(g, x, y, s, a, color)` (exported). Used by: `two-in-a-plane`.

### A bench or a table, side on — `js/render/bench.js`

Measured from the edge at one scale both ways: `labWall`, `labBench` (the end
of a laboratory bench), `table` (a top and two legs), `foilStrip(g, x, y, half,
P, { torn })` (a strip on a clamp stand, its centre marked, torn where the ball
went through) and `launcher` (magnets and ball bearings) — all exported. The
gap between the strips and how much lower the second is as dimension lines;
where the second is broken ringed, with how far from its centre. With a table,
the floor and how far out it lands. Kit `bench`. Used by: `off-the-bench`.

### Over a brick wall, in a letter — `js/render/clears.js`

Sky and level ground (`sky`, `groundStrip` from heights.js), O and the angle,
`brickWall(g, x, top, Y, wPx, P)` (exported), the path grazing its top (ringed
"just clears"), the greatest height; each length a dimension line labelled in
the letter and in metres at once (a = 70.2 m). Kit `clears`. Used by:
`wall-in-a-letter`.

### Stage by stage, side on — `js/render/chain.js`

The whole distance at one scale on the figure's own surface (`surface`,
`post`, `drawFigure` from figures.js): a numbered post where each stage
begins, each stage's distance and time as a dimension line under the road,
what it does over each (speeding up, slowing down, steady, with a), the speed
at each post once passed, and the car, cyclist or train where it is now with
its velocity (dashed). Kit `chain`. Used by: `stage-by-stage`. Named posts (a stretch's `name` and `end`) take letters, and the last post stands at the end; used by kit `posts` (`past-the-posts`) too.

### Two on a surface, from above — `js/render/collide.js`

The surface at one scale both ways, grid, O, i and j; each path a faint curve
and the part travelled strong, A in the quantity's hue and B in stone; `puck(g,
x, y, r, color, P)` (exported) with its letter and its velocity now; the
collision ringed with its time and position vector; an asked time marked on
both paths. Kit `collide`. Used by: `do-they-collide`.

### Known from two moments, from above — `js/render/snapshots.js`

The plane at one scale both ways, grid, O and north; the path in the
displacement hue, faint in full and strong so far; the second moment marked
(and "the acceleration changes" there); each asked moment ringed; the puck
(`puck` from collide.js) with its velocity and acceleration. Kit `snapshots`.
Used by: `two-moments`.

### A displacement–time graph, and the line — `js/render/xtgraph.js`

Above, the (t, x) graph as the paper draws it (the blank corner marked T, the
formula part curving, the time now a dashed upright, asked velocities and
times ringed); below, the line at one scale with A, the particle and its
velocity (dashed), "at rest" on the flat pieces. Kit `xtgraph`. Used by:
`xt-graph`.

### A square floor from above — `js/render/robots.js`

The floor at one scale both ways, tiled, its corners A, B, C, D and centre O;
`robotTop(g, x, y, s, a, color, P)` (exported) — a robot from above, turned the
way it goes; each track over the run (to the earlier of the floor's edge and a little past the closest moment); the vector from S to R now with
its length; the closest moment ringed with its time and distance. Kit
`robots`. Used by: `robots-closest`.

### Two thrown up, in letters — `js/render/letters.js`

One vertical line through O at one scale, P and Q drawn a little apart on it,
each with its velocity (solid); P's greatest height H marked with its value in
letters; where they collide ringed with τ and the height in letters. The HUD
and graphs read in U⁄g, U²⁄g and U when no numbers are given. Kit `letters`.
Used by: `two-up-letters`.

### Two tracks between two stations — `js/render/twotrains.js`

Side on at one scale: two `rails`, `station(g, L, x, top, bottom, name, P)`
(exported) at each end spanning both — a platform under a canopy and its name;
each `train` with its front at its position, A near and B far, velocities
dashed; the gap between their fronts as a dimension line; the same-speed
moments and the asked gap written as they pass (no ring: a dimension line and its length). Kit `twotrains`. Used by:
`two-trains`.


### A parachute jump — `js/render/jump.js`

A column of sky at one scale from the aircraft to the fields: `aircraft(g, x,
y, L, P)` and `fields(g, x0, x1, Y, bottom)` (exported), a height ruler, the
jumper in free fall and then under a canopy, a marker where each stage
begins. The engine is the library's journey in stages, read downwards (kit
`jump`). Used by: `parachute-stages`.


### A road under its graph — `js/render/trip.js`

The (t, v) graph drawn on the stage, its area shaded up to now (forwards and
back), over a road at one scale with the `car` (driven, then parked), the
driver (`runner`) on foot, and `shopfront(g, x, Y, H, P)` (exported) where the
driver stops. Used by: `there-and-back`.


### A beach — `js/render/beach.js`

`render(canvas, cam, { traj, t, show, fired })` for `traj.kind === 'catch'`.
One scale both ways; sky and a strip of sea from `heights.js`, `sand(g, x0,
x1, Y, bottom)` (exported), the thrower (`runner`, standing) and the `dog`
from `figures.js`, the catch ringed, launch and catch heights and the catch
distance as dimension lines. Used by: `catch-it`.

`figures.js` gained `dog(g, X, Y, L, P, { dir, phase, still })` — a dog side on,
galloping; a standalone export, not one of the road's FIGURES.


### A cliff or a tower — `js/render/heights.js`

`render(canvas, cam, { traj, t, show, fired })` for a flight with `traj.place`.
One scale both ways, the drop drawn to scale. Reusable backdrop pieces:
`sky(g, x0, y0, x1, horizon)`, `sea(g, x0, x1, Y, bottom)` (grey-blue, never the
displacement hue), `seaCliff(g, x0, edge, top, Y)` (strata, grass cap, a face
that leans back), `tower(g, edge, top, Y, width)` (stone courses, battlements),
`groundStrip(g, x0, x1, Y, bottom)`, `bridge(g, x0, edge, top, Y)`, `well(g, x0, x1, cx, half, top, Y, bottom)`,
`divingBoard(g, x0, edge, top, Y, bottom)`, `balloon(g, x, y, s, P)`. The thrower is `figures.js`'s `runner`,
standing still. Used by: `from-a-height`.


### Side on, past one point — `js/render/target.js`

`render(canvas, cam, { traj, t, show, fired })` with `traj.kind === 'target'`.
One scale both ways; the thing at the point drawn by its kind with its height
and distance as dimension lines; a second answer's path faint; at the point,
the clearance or the hit. Used by: `over-the-wall`.


### A catch on the boundary, side on — `js/render/boundary.js`, `js/render/cricket.js`

`render(canvas, cam, { traj, t, show, fired })` with `traj.kind === 'boundary'`. One scale both
ways on the composer's `cricket` ground (js/render/places.js, which now takes `c.pavilionX` and
exports `placeSky`, `crown`, `crowd`, `mownTurf`). The 55 m (d) is a dimension along the ground; the
reach a band at the rope; the height there a dimension in the displacement's hue; a caught ball's
unflown path dotted to where it would have come down. Two round lenses enlarge the batter (the
swing, θ) and the boundary (the reach, the fielder, the catch). The ball reports itself with
`noteMover(…, { strong: true })`, so the trajectory resolves anywhere after the first run.

js/render/cricket.js, for any cricket stage: `cricketBatter(g, X, Y, H, { pose })` (whites, pads
with canes and straps, gloves, a helmet with its grille, a bat with grip, splice and blade; pose 0
up behind, 0.5 through the ball, 1 the follow-through) and `batContact(H)`, where the bat meets
the ball, and `smear` (the downswing just gone, as faint bats along its arc); `fielder(g, X, Y, H,
{ hands, closed, leap, crouch, gait, look, onKnees, holding })` (whites and a sun hat, a shoulder
block and a neck, facing −x: ready with knees bent, two short steps, reaching, leaping and landing,
hands on knees; mitts with thumbs whose fingers curl round a ball `holding` draws) with
`FIELDER_REACH`; `boundaryRope(g, x, oy, h, horizon, { back })`, an arc of the oval out to the
line of the motion; `boundaryStand(g, x0, oy, w, k)`, the boards, a walkway and a raked stand with
its crowd, roof and floodlight, rising away to the right; `crack(g, x, y, u, R)`, the flash of the
bat on the ball. Used by: `boundary-catch`.

### A map in i and j — `js/render/vectors.js`

`render(canvas, cam, { traj, t, show, fired })` with `traj.kind === 'plane'`.
One scale both ways, grid in metres, O, a north arrow, the path (flown strong,
to come faint), the position vector, the velocity (components when asked),
the acceleration when asked, each answer ringed with its time.

Used by: `vectors-ij`.

### Figures — `js/render/figures.js`

- `thrower(g, X, Y, H, P, { dir, pose, aim, ring })` — a dressed person who
  winds up (`pose` 0) and releases (1) along `aim` degrees, feet at (X, Y),
  at least `THROWER_MIN` (50 px) tall. `throwerHand(H, aim)` is the hand at
  release. Every launch with a person behind it uses it.
- `ballAt(g, x, y, r, color)` — the stadium's shaded ball, with a ring in
  `color` when there are two to tell apart. Never a hollow ring or a dot.
- `hudBoxes(w, rows)` (in `util.js`) — the readouts' boxes over the stage, at
  laptop and phone sizes, for `labels().reserve` and for keeping key art out
  from under them. Every stage uses it rather than its own guess.
- `sig3(x)` (in `util.js`) — a ruler's or a tag's number to three significant
  figures, as a paper answers.

Everything that moves or stands in a straight-line question, drawn one way so
any stage can use any of them:

```js
import { car, lorry, train, cyclist, motorcycle, runner, ball, particle,
         trafficLights, post, roadway, rails, runningTrack, surface,
         FIGURES, drawFigure, phaseFor } from './figures.js';
car(g, X, Y, L, P, { dir, phase, ring });
```

- **(X, Y)** is the figure's FRONT, standing on y = Y (the road surface, the
  rail head, the track). It faces right; `dir: -1` mirrors it about X to face
  left, front still at X.
- **L** is its drawn length in px — for `runner`, her height; for `ball` and
  `particle`, the diameter. **P** is `palette()`.
- **`phase`** ∈ [0, 1) turns wheels and moves legs (a wheel turn, a turn of the
  cranks, a running stride). `phaseFor(kind, L, px, { cars })` gives it from
  the px travelled, so wheels roll without slipping and stop when it stops.
- **`ring`** — an outline colour to tell B from A (`P.second`).
- `train(…, { cars })` — 1 to n carriages in the length L, the front one with a
  cab; bogies under each. `runner(…, { still: true })` stands upright.
- In the page's ink (card fill, strong outline, faint glass), never a
  quantity's hue (rule 2), and they draw no text, so a mirrored one never
  reads backwards.

| piece | what it is |
|---|---|
| `lorry`, `car`, `cyclist`, `motorcycle`, `train`, `runner` | the six travellers, in `FIGURES` with `label`, `noun`, `verb`, `size` (drawn length beside a lorry of 1), `top`/`mid` (where the acceleration and velocity arrows go; every `top` is the lorry's, under the posts' letter plates), `ground`, `brakes` (false for the runner: she slows down), `min` (least px, so a person stays readable on a phone), `cars` (the train's carriages) |
| `ball`, `particle` | the stadium's ball (`ballSprite`), and a plain bead for "particle P" (centred on X, Y) |
| `drawFigure(g, kind, X, Y, L, P, opts)` | any of them by name |
| `post(g, labels, X, Y, letter, color, P, { dashed, height })` | a roadside or trackside post with its letter on a plate — A, B, X, Y, the mid-point M; `labels` is the stage's `labels()` queue |
| `trafficLights(g, x, Y, H, P, { lit })` | a post H tall with three lamps; `lit` is `'red'`, `'amber'`, `'green'` or null, in its real colour (`LAMPS`) |
| `roadway`, `rails`, `runningTrack` `(g, x0, x1, Y, P)` | the three surfaces, side on, their top at Y. Two parallel tracks are two `rails` calls. `surface(g, ground, …)` picks by `FIGURES[kind].ground` |

Not to scale with one another — a real cyclist is a seventh of a lorry and
would vanish — so `FIGURES[kind].size` keeps one stage's traveller the same
visual weight whichever it is.

The runner's planted foot stays planted (her stride is matched to the sweep of
her leg; a test traces it), and every wheel turns forwards. Drive the phase from
the distance travelled, not the displacement, so it keeps rolling forwards
after a turn-round.

`travellerIn(text)` in `js/core/question.js` — the traveller a question names
first (a key of `FIGURES`), so a read question draws its own object.

Used by: `road` (Along a straight road: the six, chosen on its values screen;
the lorry is pixel-identical to the drawing it replaced), `two-on-a-road`
(cars, trains, rails, posts).

### Two lanes under two speed–time graphs — `js/render/lanes.js`

`render(canvas, cam, { traj, t, show, fired })` with `traj.kind === 'overtake'`.
Above: both speed–time graphs (dashed, A velocity hue, B second-object stone),
each moment they are level marked under the axis. Below: two lanes, the start,
the line, cars, equal-time marks, velocity arrows, the gap between fronts, and
each meeting across both lanes.

Used by: `two-on-a-road`.

### The speed–time graph over the way from A to B — `js/render/journey.js`

`render(canvas, cam, { traj, t, show, fired })` with `traj.kind === 'journey'`
and `traj.who` a traveller from `FIGURES`. Above: the speed–time graph as the
paper sketches it (dashed, horizontal motion) — each speed at a stage change on
the speed axis with a dashed line to its corner (the unknown named V), each
time it changes on the time axis, each stage bracketed with its time — the area
filling in the displacement colour to the cursor, each stage's piece named once
passed, the instants a question named ringed. Below: the way from A to B on the
traveller's own surface — traffic lights where a car or bike starts or stops,
a station platform for a train, start and finish lines on a running track —
the stages as dashed displacement brackets, the traveller, equal-time marks,
the velocity and acceleration arrows.

Used by: `journey-stages`.


### The vertical line — `js/render/column.js`

`render(canvas, cam, { traj, t, show, fired })` with `traj.kind === 'pair'`.
Tall rather than wide: the ground, a height scale clear of the readouts, one
dashed vertical line, a tower with a ledge for anything that starts above the
ground (left for A, right for B). Each particle's equal-time marks on its own
side of the line; velocity arrows, solid, in the velocity hue; acceleration
arrows when asked; a held particle says when it is let go; the gap between two
as a solid teal bracket with guides; at the meeting a burst and a line across
with the engine's time and height. Frames the whole motion and does not pan.

Used by: `pair-vertical`.

### A ball over the ground — `js/render/bounce.js`

`render(canvas, cam, { traj, t, show, fired })` with `traj.kind === 'bounce'`.
Hard ground and a brick balcony at the start height; the ball at a visible
size sitting on the ground at impact (its bottom is the model's point), its
shadow, a squash and a burst as it lands; equal-time marks, the way down and
the way up in two lanes, earlier flights fainter; the start height and the
latest rebound height as displacement brackets; B, the height asked about, as
a lime line with its times ringed; the latest impact's speeds in and out; the
velocity arrow labelled in the chosen convention, which the stage states with
an arrow. Reusable on their own: `court(g, x0, x1, groundY, bottom, P,
pxPerM)` — paving on earth in the scene tones; `balcony(g, xWall0, xWall1,
tip, yPx, groundY, pxPerM, P)` — a brick wall, a window to each storey, and a
railed ledge out to `tip` at a height. `sketch(f)` — the card's SVG.

Used by: `bounce`.

## The 3D stage — one system: a recipe in, a place out

Any motion the app can solve gets a 3D scene: the twelve, the experiments, the library's
scenarios, the ten mechanics kits, and every recipe the composer makes from a question. The
AI's only job stays writing the recipe. Nothing is generated: the engine solves (rule 4), the
stage builds the place from a kit of parts, and a film picks the camera.

```
recipe / scenario ─► engine (js/core) ─► js/render/stage3.js  buildLike(K, f, scenario)
                                           │  a flat kit      → js/render/kits3d.js   kitLike(K, f)
                                           │  a composed one  → js/render/recipe3d.js dressRecipe(like, recipe)
                                           ▼
                                    the "like": { bodies (the engine's movers), tMax, moments, still,
                                                  scene: { backdrop, mood, box, cam, room, set, ground,
                                                           props, build, forces, marks, ruler } }
                                           ▼
                     js/render/world3d.js (three.js r160, vendor/three)  ◄─ js/render/parts3d.js
                                           ▼                              ◄─ js/render/sets3d/*.js
                     js/render/lab.js overlay3: paths, velocity arrows, forces, marks, labels (2D, 13 px floor)
```

### For another page — `openScene` (`js/render/scene3d.js`)

```js
import { openScene } from './render/scene3d.js';
const s = await openScene(input, box, { autoplay: true, loop: true, seconds, onTime });
if (!s.ok) show(s.reason);          // a sentence a student can read
s.play(); s.pause(); s.seek(t); s.resetView(); s.t(); s.destroy();
```

`input` is a composer recipe (`{ backdrop, engine, objects, numbers, … }`, through
`composeKindly`; `kindly: false` for the strict `compose`), or `{ library: id, values }`
(the scenario's example, or `values` whole in its place), or `{ scenario, kit, values }`, or a
motion already solved, `{ scenario, traj, second }` (the whiteboard's `solveObject`, the twelve included).
It fills `box` (any element with a size), solves, builds, and plays: a short hold, the motion
fitted into 3–8 s on screen and slowed near its moments, a rest, and round again. A drag turns
it, the wheel zooms, a tap plays or pauses. `destroy()` lets go of the GPU.

### The kit of parts — `js/render/parts3d.js`

`makeParts(THREE, tex, TEX)`, made once per renderer (`world3d` `parts()`), so every scene shares
its materials. Every part is a `THREE.Group` at the origin, in metres, real size, its foot on
y = 0 unless it says otherwise.

| Part | What it is |
|---|---|
| `M` | the shared materials: wood, oak, darkWood, steel, satin, alu, brass, black, epoxy, cabinet, rubber, card, tape, cord, elastic, brick, concrete, plaster, glass, sky, lamp |
| `paint(hex, o)`, `matt(hex, o)` | a lacquered or a matt colour |
| `mesh`, `at`, `rounded(w, h, d, r, mat)` | a mesh that casts and takes shadow; placed; a box with rounded edges |
| `cord(r, mat)` → `{ o, set(a, b, slack) }` | a string between two points; straight, or sagging when slack |
| `room({ x0, x1, back, h, front })` | a school laboratory: vinyl floor, walls, windows, a whiteboard, the back bench with its apparatus, lamps |
| `bench(x0, x1, top, depth)` | a lab bench: epoxy top, cabinets, drawers |
| `stand(h, arm)`, `pulley(r)` → `{ o, wheel }` | a clamp stand; a grooved pulley on its bracket |
| `slotted(kg)`, `block(w, h, d, 'wood' or 'parcel')` | slotted masses on a hanger (`userData.height`); a block or a parcel |
| `wedge(len, deg, depth, side)`, `plank(L, th, w)`, `pier(h, w)` | a wooden wedge; a plank; a brick pier |
| `airTrack(len)`, `glider(len)` | an air track and the glider riding its ridge |
| `rails(x0, x1)`, `truck(len, hex)` → `{ o, wheels, r }` | a railway line on its bed; a wagon |
| `car(hex)` → `{ o, wheels, r, L }`, `road(x0, x1)` | a saloon; a road with its markings |
| `bob(r)`, `plinth(h, r)` | a pendulum bob; a turned plinth |
| `revolve(outline, mat, half)`, `lamina(pts, depth, mat, holes)` | a solid of revolution (the back half, cut through); a lamina, with holes |
| `country(cx, span, { seed, back, trees })` | grass, trees kept back from the motion, low hills |

### The ten mechanics kits — `js/render/kits3d.js`

`kitLike(K, f)` gives each flat kit's solved motion as a place: an adapter of data over the
parts, reading the engine's own positions at the time asked (rule 4). The kit's own stage stays
as the **2D** view, "side on, as on the paper"; the chips switch (`lab.rig.view`).

| Kit | Its place |
|---|---|
| pulley | on a bench: a block on the bench (or on a tall table where the drop is longer than a bench is high), on a wedge, or both hanging from a stand's arm past the bench's end; outdoors with parcels when it is too big for a room |
| beam | a plank on two brick piers over a stream, the person walking out on it, tipping where it tips |
| calculus | an air track on the bench, the glider on it, "at rest" where it stops |
| statics | a parcel held on a wedge (P, R, F), or a knot in two strings from a wooden frame holding a weight |
| collision | two gliders on an air track, or two railway wagons on their line when they weigh tonnes |
| power | a car on a hill road through the country, driving force and resistance |
| elastic | a parcel on an inclined board held by an elastic string from a peg; or a mass hanging from it on a stand |
| circular | a conical pendulum from a gantry on the bench, its circle marked out |
| com | the solid cut through on a plinth, or the lamina on its stand, G and O marked; a solid a metre across is shown as a model at a scale, the labels in the engine's numbers |
| varforce | the slope scene, or the air track when it is level |

### A recipe's place — `js/render/recipe3d.js`

`PLACE3` maps each of the composer's backdrops (all 57 today; to find any left out:
`Object.keys(BACKDROPS).filter((k) => !PLACE3[k])`) to a setting: `backdrop` (field, sea, road,
room), `mood` (the hour), `set` (a dressing from `js/render/sets3d/`), `edge` (what something
launched from a height stands on: cliff, rock face, tower, building, table, deck) and `ground`.
`FIGURE3` maps each figure to a mover (each ball as itself, a stone, an apple, a parcel, a
person, a car, a lorry). Anything not listed falls back to the field and the parcel, never to
blocks. A new backdrop in the registry costs one line in `PLACE3`.

### The bullet's range — `js/render/range3d.js`

Dropping vs Firing a Bullet has a 3D stage of its own, because it is an experiment
the student starts by hand. An indoor range: polished concrete, charcoal acoustic
panels, baffles and strip lights with their pools of light, a steel backstop with a
paper target. On an oak bench stands **one rig**: a scoped rifle on a pedestal rest
and a rear bag, and beside it the release rod of the flat stage, with its shelf just
past the muzzle holding the second round, the trigger wire and the elastic cord with
its wooden toggle.

- **The string is the flat stage's string.** The rig's state lives in
  `js/render/range.js` (`rigFor(f)`, one per flight) and moves by
  `js/render/stringrig.js`. The 3D stage only draws it, and tells range.js how a
  pointer maps into rig space (`rigView({ toRig, reach })`: a ray from its camera onto
  the rig's plane). So the pull, the trip and the clock are the 2D ones, and
  `js/app.js` starts the flight the same way. `stage3.slow` is 1 here: the bullet
  runs on the flat stage's clock exactly.
- **Then the screen splits.** One camera rides beside the fired round, the other
  watches the dropped one fall past the bench end. Both stand at the same distance
  from their round's line, at the same height and turned the same way, so a height is
  at the same place in both pictures: the gold "same height" line runs straight
  across, and both rounds reach the floor on the same frame. Each half shows its
  height and the time on the one clock, and at the landing both halves light up
  together. Below 620 px wide the halves stack, under the readouts.
- **The rules hold:** positions are `f.pos` / `second.pos`, the velocity's parts are
  drawn solid down and dashed across, every number goes through `num`/`T`, and nothing
  is under 13 px. Where WebGL is missing, the flat stage draws.

### The veil — `js/render/veil3d.js`

No 3D place is shown before it has been made and drawn once where nobody sees it.
The first time one is asked for, a frosted white veil goes over the stage at once
(the scene's name, a thin line that fills), and behind it, a frame at a time:
three.js and the place's modules arrive, the place is built, its shaders are
compiled (`compileAsync` where the GPU can), and it is drawn twice and thrown away.
Then the veil fades (250 ms) and the first frame the student sees is an ordinary one.
`world3d.prepare(o)` does the work and `world3d.ready(o)` says a place is warm (any size);
`lab.js` gates every 3D draw on them, `range3d.js` does the same for the bullet, and
`openScene` for the whiteboard's boxes, which also keeps the last box's world for the next.
The line animates on the compositor, so it stays smooth while a build holds the page.

### Taste, and what it costs

- **Light.** One sun with soft shadows (PCF), a fill from the camera's side, a sky-and-ground
  hemisphere, an environment map baked once per mood (PMREM). ACES tone mapping. Moods:
  day, evening, sunset, dusk, desert, room, moon, mars.
- **Sky and air.** A shader dome: the zenith down to a haze band that is the fog's own colour,
  the sun's glow and disc, clouds or stars painted once. Fog is the cheap depth of field: far
  things soften into the haze. The Moon has no air: no fog, a black sky, the Earth up in it.
- **Materials.** PBR throughout; a world-space colour drift on large ground (`macro`) so grass
  never tiles; trees from lumpy spheres, darker underneath.
- **Camera — the film** (`js/render/shots.js`). Establish the whole place, follow, lean in at the
  moments (a landing, a meeting, the end), then flatten square-on, the paper's view. A slow arc
  round the motion and a crane down at the start, so no shot is quite still. `cam.fit` keeps
  every mover in frame at real size; `cam.frame` frames a bench rig whole and only leans in a
  little. The student's drag, zoom or Wide view takes the camera from the film.
- **Speed.** Three quality tiers (`high`, `mid`, `low`: pixel ratio and shadow map), picked from
  the GPU's name (`?q3d=` forces one), stepping down by itself when frames run slow. Nothing is
  loaded from the network: every texture is painted on a canvas, every part built from
  primitives.

### Adding to it

- **A part:** a function in `parts3d.js` returning a group in metres; add it to the returned
  object and to the table above.
- **A kit's place:** an adapter in `kits3d.js` (`ADAPT`) returning `like(id, tMax, bodies, scene)`.
  Bodies are `mover(...)` over the engine's own positions (`sprite: 'none'`, the build draws
  them); `scene.build(c)` adds parts and `c.live(fn)` moves them with `t`; `forces(t)` and
  `marks(t)` are drawn over it, labels through `T` (rule 1).
- **A backdrop or figure:** one line in `PLACE3` or `FIGURE3`.

## Graph overlays — `js/render/graphs.js`

`drawGraph(canvas, spec)` takes two optional additions, available to any
scenario:

- **series `tag`** — a letter (A, B) drawn at the start of the line, in its
  colour, for graphs with one line per object.
- **spec `points`** — `[{ t, y, color, label?, dx?, dy? }]`: an event the engine found
  (where two lines cross), drawn as a ring once the time cursor reaches it;
  its label goes below-left, or `dx`, `dy` px from the ring (a positive `dx`
  puts it on the right).
- **spec `notePri`** — the note's priority (default 4): a note the graph cannot be
  read without, such as a sign convention, outranks the other labels.
- **series `jumps`** — times where the value itself jumps in an instant (a
  velocity at a bounce): drawn as separate pieces with a thin dashed upright
  between the value before and after, in the neutral axis colour (a jump is not a
  quantity, and a dashed line in a quantity's hue reads as horizontal), as the
  mark schemes sketch it.
- **series `breaks`** — times where the series jumps (an acceleration changing
  from one constant to the next, a particle let go): drawn as separate pieces,
  with no vertical line joining them.
- **shade `color`** — the colour of what the area IS (displacement under a
  velocity line), when it is not the line's own.
- **`yScale(series, tMax)`** — the pure range and ticks every graph uses: the
  step from the data, room below and more above so a top line clears the title.

Used by: `pair-vertical` (tags, points), `journey-stages` (points: the instants asked about), `bounce` (jumps, points with `dy`).

## Home screen

### The Past-paper library section — `index.html` `#library`, `js/app.js` `buildLibrary`

Cards for every entry in `js/library.js`, in the same card style as the twelve,
each with its papers under its note. The search box matches every word typed
against the name, the note, the boards and papers, and the entry's `tags`.

### A house and a fence — `js/render/target.js`

`house(g, edge, sill, Y, w, from, P)` (exported) — a house side on, its wall's
face at the launch, with a window whose sill is the launch height, or its roof's
eave there; `fence(g, x, top, Y, P)` (exported) — a garden fence of boards and
rails. The over-the-wall stage frames the house — its width, eave and roof — at the same scale when the
throw is from a window or a roof (the kit's `from` choice); the fence is a
kind of thing to clear. A wall it hits may carry a window (`winLo`, `winHi`,
`winBreak`): the engine says whether the hit is in it and whether it breaks;
the window is drawn glazed in the wall. Used by: `over-the-wall`.

### A velocity–time graph, and the line — `js/render/vtgraph.js`

Above, the (t, v) graph as the paper draws it (dashed, the steepest heavier with
its a; the area shaded to now, stronger above the axis than below; each return
to the start ringed); below, the line at one scale with O and the object and
its velocity. Kit `vtgraph`. Used by: `vt-graph`.

### Falling past a window — `js/render/marks.js`

Down the page at one scale: `buildingWall(g, x0, edge, top, Y, wy0, wy1, P)`
(exported) — a wall with a window from M to N — or a cliff face; the release
point, M and N as level lines with the distances between (in u²⁄g in letters);
the ball falling beside the wall, its velocity solid, each mark ringed with its
speed as it passes; the ground when given. Kit `marks`. Used by:
`past-two-marks`.

### Two throwers, side on — `js/render/towards.js`

Level ground from A to B at one scale both ways, a `runner` at each end facing
the other, each path faint in full and strong so far (A in the quantity's hue,
B in stone), each ball's velocity; where they are level across, ringed with the
time and height when they collide, or the gap between them when they pass.
Kit `towards`. Used by: `thrown-towards`.

### A sports hall, side on — `js/render/ceiling.js`

The floor, `hallCeiling(g, x0, x1, Y, P)` (exported — a slab with beams), the
kicker (`runner`); the ball up one line and down beside it, its velocity solid;
the greatest height marked; the moment it meets the ceiling ringed with the
time and speed. Kit `ceiling`. Used by: `under-the-ceiling`.


## Anything a question throws — `js/compose/things.js`

An object past the hand-built figures is never refused and never a dot. `figureOf(word)`
gives `{ figure: 'thing', thing: name }`; a recipe's object is `{ figure: 'thing', thing }`, and
`pieceOf(object)` is its figure. The ladder, best first: a hand-built `FIGURES` entry; a curated
icon (`tools/icon-catalogue.mjs` → `js/compose/icons.json`, fetched only when needed); a drawing
from the Worker (`POST /draw`, cached for everyone); the object's name on a rounded shape.
`js/compose/pictures.js` resolves it before the veil lifts; `js/compose/svgsafe.js` holds every
SVG to one allowlist, on the server and in the browser. To add an icon: a row in `ROWS`, look at
it at game size on a dark and a light backdrop, and run the tool.

What it is made of says what landing does (`LANDS`): glass and china shatter, soft things burst,
rubber squashes, metal clangs, stone and heavy things thud, wood splinters, paper and cloth
flutter, and water always wins (`js/render/landings.js`). Drawing only: the engine's numbers do
not change, and no rebound is claimed.

**Who sends it off.** Everything named in the question appears in the scene. `senderIn(text)`
reads a person, an animal or a picture from the student's own words ("pushed by a man", "a dog
knocks a vase"), `recipe.sender` carries it, and `drawSender` stands them at the launch point
with a pose for the verb: push, throw, kick, drop or knock. No one is added when no one is named.

**What moves says where it is.** A stage that draws in its own pixels reports each moving thing as
it draws it, with `noteMover(ctx, x, y, r)` from `js/render/util.js`, so hovering offers Resolve
on it at its real size and position. The velocity arrow and the common figures report by themselves,
so a new stage gets this for free; report exactly (`{ strong: true }`) if its mover is unusually
large or drawn by hand.
