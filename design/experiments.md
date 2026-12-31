# Fun experiments — the plan

The headline on Home says "Fun experiments!" and until now the site had two:
Monkey vs Hunter and Dropping vs Firing a Bullet. This is the research, the
rules those two taught us, and the plan for the rest.

Asked for by the user on 21 December 2026: research the classic experiments,
decide where the "you doing it" part is in each (throwing the banana, pulling
the string), plan the covers and the looks in detail, follow the way the first
two were made, and put them on the site.

## What the first two taught us

Read off their commits (127629f, cba7719, 735e87f, cfc560a, b0894f5, c5a2ec4).
Every new experiment keeps all eight.

1. **A toy, not a menu.** Monkey vs Hunter first opened on a card offering
   three speeds. It was rebuilt so you move something and the answer moves.
2. **It can fail.** Two scenarios were removed because they were built so they
   could not fail. The verdict comes from the engine, and a miss is a real,
   tested outcome with its own explanation.
3. **You start it by hand.** The bullet waits for its string: the clock starts
   on the frame your pull trips the rod. The rig is staging, not physics.
4. **It explains the corners.** Where the picture seems to contradict the rule
   (too fast to see, too slow to arrive, g = 0), the ending says why.
5. **A real place, at a true scale.** A jungle with a tree whose branches are
   data; a night workshop drawn 1:1. Never a blank stage.
6. **The cover looks like the place it opens into.**
7. **It opens on the experiment, not on a form.** The values screen is one
   click away for anyone who wants to type numbers.
8. **An ending worth reading.** What happened, in your own numbers, then
   "where this stops being the real thing": each simplification named.

## The research

Sources are at the foot. What the university demonstration catalogues (PIRA
numbers 1C and 1D) and the school practicals agree are the classics of
constant-acceleration motion:

| Demonstration | What it shows | Status |
|---|---|---|
| Monkey and hunter (PIRA 1D60.30) | both fall the same ½gt² | built |
| Simultaneous fall: dropped and fired (1D60.20) | the components are independent | built |
| Ruler-drop reaction time (1C30.55) | s = ½gt² read backwards gives t | built: Catch the ruler |
| The plane and the package | the package keeps the plane's velocity | built: The supply drop |
| Galileo's inclined plane with bells (Museo Galileo inv. 1041; string-and-weights 1C20.20) | s ∝ t², the odd-number rule | built: Galileo's bells |
| Hammer and feather, Apollo 15 | g is the same for every mass | built: Hammer and feather |
| Ballistic cart (1D60.10) | a ball fired up from a moving cart lands back in it | built: The cart that catches its own ball |
| Arrow at a fixed target | aim above it by exactly the fall | built: Aim above the apple |
| Human cannonball into a net | range decides where the net goes | built: The human cannonball |

Facts checked for the pieces that quote the real thing:

- **Ruler drop.** t = √(2s/g). A typical reaction is about 0.2 s, which is
  19.6 cm at g = 9.8. The distance goes as the square of the time, so twice
  the distance is not twice the time. A banknote (15.6 cm) falls its own
  length in 0.18 s, which is why almost nobody catches one.
- **Apollo 15, 2 August 1971.** David Scott let go of a 1.32 kg geological
  hammer and a falcon feather from about 1.6 m. They reached the surface
  together. At the Moon's 1.62 m s⁻² that fall takes about 1.4 s. NASA's
  report prints the feather as 0.03 kg; NSSDC notes that is probably a typo
  for a few grams. We quote the hammer's mass only.
- **Galileo's bells.** The Museo Galileo's plane (early 19th century, maker
  unknown) has five bells and a pendulum; the ball strikes a bell at each
  swing, the gaps between bells growing as the odd numbers. No document
  proves Galileo ran it in this form, and the ending says so. One
  reconstruction uses a 6.7 m beam. The string-and-weights version of the
  same idea puts weights at 10, 40, 90, 160, 250 cm and they land 0.14 s apart.
- **Ballistic cart.** Works at any steady speed; the practical limit is that
  the cart keeps a constant velocity while the ball is in the air. That limit
  is our failure mode.
- **Supply drop.** The package stays directly under the aircraft all the way
  down, so it must be let go v√(2h/g) before the target.

## How an experiment is built

The same way as a library scenario (design/library/build-rules.md), with one
addition.

```
js/experiments.js     the experiments, as data (never in SCENARIOS: the twelve stay twelve;
                      never in LIBRARY: these name no paper, and the reader's catalogue is untouched)
js/core/<name>.js     the engine: the motion, the verdict, the working (rule 4)
js/kits/<name>.js     boxes, readouts, graphs, ending, and its `hand`
js/render/<name>.js   the stage and the rig you start it with
js/render/covers.js   the cover of each one
test/experiments.test.mjs
```

**The hand.** A kit may have a `hand`: the part you do. `js/app.js` reaches it
the way it reaches the bullet's string, and for every experiment the same way:

| | |
|---|---|
| `reset(ctx)` | arm it: wait at t = 0 for the student |
| `pointer(kind, x, y, e, ctx)` | a press, a drag or a release on the stage, in the stage's own pixels; true if it was the rig's |
| `press(ctx)` | the keyboard and the ▶ button do the same thing as the hand |
| `step(dt, ctx)` | every frame: the staging before the clock starts |
| `live()` | true while the clock must run in real seconds (the ruler: your reaction is real time) |

`ctx.set(values)` puts numbers into the experiment's boxes and solves again;
`ctx.start()` starts the clock. The hand is staging: it decides WHEN and WITH
WHAT numbers, and the engine decides everything that happens next.

Replay arms it again, exactly as the bullet's string does.

## The experiments

### 1 · Catch the ruler — how fast are you?

- **The claim.** A falling ruler is a clock. Where you catch it is how long
  you took: t = √(2s/g).
- **You.** Press Ready. The fingers above let go after a random wait (1.2 to
  3.5 s, so it cannot be anticipated). Click, tap or press Space to pinch it.
  The catch is timed from the event's own timestamp, not from a frame.
- **Engine** `js/core/ruler.js`: s (cm, where the ruler was caught), the
  ruler's length L, g. Gives t; the speed it had reached; how much of the
  ruler was left; and the same reading as a braking car's thinking distance
  at 30 mph and 70 mph (v × t, constant speed: one more line of SUVAT).
- **It can fail.** Too soon (a press before it drops: "that was a guess");
  too late (all 50 cm through: slower than 0.32 s).
- **Stage.** A lab bench end on, a hand above holding a 50 cm rule, yours
  below, open. The rule's own scale is the readout: the reading sits between
  the finger and thumb. A row of "where people catch it" bands on the rule:
  under 15 cm, 15 to 25, over 25.
- **Readouts.** Fallen (cm), your time (ms), speed at the catch.
- **Graphs.** s–t (the curve: twice the distance is √2 times the time),
  v–t, a–t.
- **Ending.** "0.204 s." Then what that is in metres at 30 and 70 mph.
- **Not the real thing.** The screen and the mouse add a few hundredths of a
  second; a real ruler read by eye is good to a few millimetres; anticipating
  the drop; air; the ruler starts between the fingers, not above them.
- **Cover.** The rule mid-fall between two fingers, the scale readable.

### 2 · The supply drop — let it go early

- **The claim.** The crate leaves the aircraft with the aircraft's velocity
  and keeps it, so it stays under the aircraft all the way down and lands
  v√(2h/g) beyond where it was let go.
- **You.** The aircraft flies in. Press the release (click the stage, Space
  or ▶) when you judge it. Let go over the camp and it lands far beyond.
- **Engine** `js/core/airdrop.js`: v, h, d (how far before the target it was
  released), g, and the target's half-width. Gives the time of fall, where it
  lands, the miss (signed: short or long), the right d, the speed and angle
  it lands at.
- **It can fail.** Short, long, or on the mark. The first instinct (release
  overhead) always overshoots by exactly v√(2h/g): the ending says so.
- **Stage.** A snowfield and research camp (tents, a flag, a marked drop
  zone), mountains behind, a ski-equipped supply plane crossing. The crate
  falls with a strobe trail; a dashed plumb line from the plane to the crate
  shows it stays underneath. Snow bursts on landing.
- **Readouts.** Time, height, distance to the target, the crate's speed.
- **Graphs.** x–t and y–t, vx (dashed, flat) and vy (solid), a–t.
- **Ending.** "12 m long." and the release point that would have done it.
- **Not the real thing.** Air resistance (a real crate drifts back and needs
  a parachute), wind, the aircraft's own height and speed changing.
- **Cover.** The plane, the crate under it on its plumb line, the camp ahead.

### 3 · Galileo's bells — hear acceleration

- **The claim.** A ball let go down a slope covers 1, 4, 9, 16 units by the
  1st, 2nd, 3rd, 4th beat: s ∝ t². Bells spaced evenly ring faster and
  faster; bells at 1, 4, 9, 16 ring a steady beat.
- **You.** Drag the four bells along the plane, then lift the gate (click
  the ball, Space or ▶). You hear the rhythm you built. One press sets
  Galileo's spacing; another sets them evenly.
- **Engine** `js/core/bells.js`: slope angle, the four bell positions, g.
  a = g sin θ (a smooth slope, the A-level model). Gives each ring's time,
  the gaps between rings, whether the beat is even (within 4%), and the
  spacing that would make it so.
- **It can fail.** An uneven beat is the usual first result, and the ending
  gives the gaps in seconds.
- **Stage.** A 17th-century study: plaster wall, a window, a long grooved
  beam on trestles, brass bells on arches over the groove, a bronze ball, a
  pendulum beside it swinging the beat. Each bell swings and flashes when
  struck. Sound: a struck bell, synthesised, only after the student's own
  press.
- **Readouts.** Distance down the plane, speed, time; the last gap.
- **Graphs.** s–t with a tick at each bell, v–t, a–t.
- **Ending.** "A steady beat." or "Faster and faster.", with the four gaps.
- **Not the real thing.** A real ball rolls, so it gains spin as well as
  speed and a = (5/7) g sin θ: every time is longer by the same factor, and
  the ratios 1:4:9:16 are untouched. Friction; the bells take a little from
  the ball; whether Galileo ran it with bells at all.
- **Cover.** The beam, four bells at the odd-number gaps, the ball.

### 4 · Hammer and feather — on the Moon

- **The claim.** With no air, everything falls at the same rate.
- **You.** Take hold of the hammer and feather, lift them as high as you
  like, and let go. Releasing the pointer releases them.
- **Engine** `js/core/moondrop.js`: h, g. Gives the time, the landing speed,
  and the same drop at Earth's g for comparison (drawn as a faint pair).
- **It can fail.** It cannot, and that is the experiment; so the corner it
  explains is the other one: "the feather would lose on Earth" is air, not
  gravity. The Earth pair falling beside it lands 2.5 times sooner.
- **Stage.** Hadley plain: black sky, the Earth, the Apennine front, the
  lander, a suited astronaut with both arms out, grey regolith with boot
  prints. Dust puffs low and falls straight back (no air).
- **Readouts.** Height, speed, time. g chips: Moon, Mars, Earth.
- **Graphs.** h–t, v–t, a–t, the Earth pair as a second line.
- **Ending.** "Together, after 1.41 s." Scott's words are not quoted.
- **Not the real thing.** On Earth, air; the feather's flutter; the hammer
  is not a point; g taken as uniform.
- **Cover.** The astronaut, the two objects level, half-way down.

### 5 · The cart that catches its own ball

- **The claim.** A ball fired straight up from a moving cart keeps the
  cart's sideways velocity, so it comes down into the cart.
- **You.** Shove the cart: drag it and let go, and your flick is its speed.
  It fires as it passes the gate.
- **Engine** `js/core/cart.js`: the cart's speed v, the ball's launch speed
  u, the cart's acceleration a (0, or negative with the brake on), g. Gives
  the flight time 2u/g, the height, how far both travel, and the gap between
  them at the landing: ½|a|T².
- **It can fail.** Brake on: the cart slows, the ball does not, and it lands
  ahead. That is the rule's own limit.
- **Stage.** A lab bench, an aluminium track, a brass-funnelled cart, a
  light gate. The ball's path drawn in the room; a small inset drawn riding
  with the cart, where the ball only goes up and down.
- **Ending.** "Back in the funnel." or "4 cm ahead of the cart."
- **Cover.** The cart, the ball's arc over it, the funnel under the end.

### 6 · Aim above the apple — straight at it goes under

The other half of the monkey. Built second, from the reserve.

- **Claim.** An arrow aimed straight at an apple that stays put passes under
  it by exactly ½gT², the distance it fell on the way. Aim that far above
  and it hits.
- **You.** *Aim and let go.* The archer stands at full draw. Press and hold
  to take the aim, move up or down to raise or lower it (1.5 cm up the wall
  for each pixel, fine enough to split an apple on a phone), let go to
  shoot. A press with no move shoots straight at the apple: the first thing
  everyone does, and the lesson's first half.
- **Engine.** `js/core/bow.js`. Speed off the string, distance, the apple's
  height, the aim. Across gives T; ½gT² is the fall below the aim line; the
  arrow arrives that far under where it was aimed, always. Also the aim that
  hits (the flatter root), and the shot that comes down in the grass first.
- **It can fail.** Under, over, or short of the barn. Aiming above by what
  the first shot fell is a hit on a 9 cm apple, by a few millimetres' margin
  less than its radius: the rule is exact only at the aim that hits, because
  a higher aim is a slightly longer flight. The ending says so.
- **Stage.** A farmyard, side on at true scale: 18 m of yard, the barn's end
  wall edge on, the apple on a peg on its corner post, a height scale up the
  post. The aim line is drawn to the wall. In flight, the drop from the aim
  line to the arrow at equal times; at the end, ½gT² bracketed on the wall.
  A brass lens shows the apple close to, where a hit and a near miss are two
  pixels apart.
- **Ending.** "1.77 m under the apple." or "Through the apple."
- **Not the real thing.** Drag and fletching; a real bow's sight, which is
  this aim-off built in; the arrow as a point; one speed however it is aimed.
- **Cover.** The archer, the dashed aim to the apple, the arrow's curve
  under it, the fall bracketed.

### 7 · The human cannonball — where does the net go?

- **Claim.** Whatever leaves a cannon is a projectile, so where it comes
  down is known before it is fired. The net has to be there already.
- **You.** *Place the net.* Drag the net along the ground, then fire: click
  the cannon, or Space. It opens with the net well short, where a guess
  might put it. After a shot the net can be taken hold of again.
- **Engine.** `js/core/cannonball.js`. In the barrel, v² = u² + 2as: from
  rest to 20 m s⁻¹ in 6 m is 33 m s⁻², 3.4 g. Then the two parts of the
  launch, the time down to the net's height (the quadratic's positive root),
  the distance that gives, the top of the flight, and if the net is not
  within half its length of that, the same flight on to the ground.
- **It can fail.** Too near and it sails over; too far and it is already
  below the net. A miss leaves a mark where it came down through the net's
  level, which is where the net belonged.
- **Stage.** A showground: a big top paled into the distance, bunting, the
  circus cannon from `launchers.js`, a catch net on its frame, a ground scale
  from the muzzle. What flies is a test dummy in a crash helmet, which is
  what a real crew fires first. Strobe positions, the top marked, velocity
  in its two parts.
- **Ending.** "In the net." or "11.3 m beyond the net."
- **Not the real thing.** Air resistance (why the dummy goes first); the
  cannon is a spring or compressed air, the bang is for show, and its push
  is not even; a body, not a point; the record, 59.43 m, 13 March 2018.
- **Cover.** Dusk, the cannon, the dummy at the top of its arc, the net.

## As built, 21 December 2026

All five are built as planned, with these differences. The ruler's bands
became a paper strip of seconds stuck to the rule, and a lens on the reading.
The supply drop's plane comes round again until the crate is let go. The
cart is sent off by a sprung plunger whose travel is its speed (a flick was
too hard to control), and its brake is a strip of felt after the gate. The
moon drop takes the two masses as boxes, so that changing them can be seen
to change nothing.

After the critic's round (the same day): the ruler is a metre rule by default,
because a reaction on a screen is nearer 0.25 s than 0.2 s and a half-metre
rule is gone in 0.32 s; a catch under 0.1 s is called a guess by the engine.
The bells' gaps are counted from the knock as the peg lifts, which is heard
and marked on the tape, so 1 : 4 : 9 : 16 is the steady beat and nothing else
is. The supply drop says "over the camp" only when it was.

## The two from the reserve, 21–22 December 2026

Built the same night at the user's word, to the pattern above. Differences
from the one-line plan: the bow is not pulled back with the pointer. A pull
gave an aim too coarse to hit an apple (a pixel of pointer was 10 cm at the
wall), so the archer stands drawn and the hand only raises or lowers the aim,
geared down. The cannon's lanyard is drawn but the whole cannon is the
button. Both were looked at as drawn frames (the canvas recorded to SVG in
node and rasterised), laptop and phone, both themes and in Arabic; neither
has yet been driven in a real browser.

### After their critic

One critic, as the gate says, and it failed both. Fixed from its list. The
cannonball: the net could not be dragged far enough to be too far (now it
can, and it opens somewhere that is never a catch); a centimetre outside the
net was printed as "0.0 m" (the catch is judged, and printed, to the
centimetre); a net above the muzzle, a barrel longer than its muzzle is high
and a net on top of the cannon are refused, and a blank muzzle height is as
much as the barrel needs; the top of the flight is two lines, the rise and
then the muzzle's height. The bow: the ending said "Closer." with nothing to
compare (it now says what the aim was: below, above but short, too much, or
straight, with a finger's wobble still counted straight); the line "aimed at
− fallen = arrives at" is worked from the numbers printed in it; at a low
speed the aim that hits passes over the roof and the hand may now take it;
the lens is kept on a phone, and moved off the aim line on a laptop; the
claim no longer says the first fall is exactly the aim-off; the sight is
described the right way up. Both: the ending card no longer opens over a rig
the student has taken hold of again, and each stage says how to go again.

Left: neither can be aimed or moved from the keyboard, only fired; on a
phone each stage is a strip across the middle of the screen, because the
scale is true and the motion is wide.

## The punchline, 22 December 2026

The user asked what the point of each one is, the thing you see happen, and
for it to be on the site, short. So `claim` is now that and nothing else: nine
words at most, under the name on every cover, in place of the teaser and the
sentence that used to sit there. The longer explanation is the `note` and the
ending card. The suite holds each to its length.

| | Punchline |
|---|---|
| Dropping vs Firing a Bullet | Dropped or fired, they land together. |
| Monkey vs Hunter | It lets go. You hit it anyway. |
| Catch the ruler | Where you catch it is your reaction time. |
| The supply drop | Let go overhead and you miss. |
| Galileo's bells | Evenly spaced bells ring faster and faster. |
| Hammer and feather | With no air, feather and hammer land together. |
| The cart that catches its own ball | Fire the ball up. The cart catches it. |
| Aim above the apple | Aim straight at it and you miss. |
| The human cannonball | The net is in place before the bang. |

## The going-over, and twenty more, 22 December 2026

The user watched the first seven and said three things. Everything is over
too quickly to see the point of it. Catch the ruler is a game and Galileo's
bells are music: take them out. And find twenty more, physics ones, with the
same care, the punchline first.

**What an experiment ends on.** Not a card over the stage any more. The stage
is given room beside a card headed "Let's see what happened" and the motion
is gone over again slowly, a beat at a time (js/recap.js). A beat moves the
stage to its instant, says one thing in a sentence, shows the line of physics
if there is one, and adds a row to a table of what the engine had worked out
by then, with the cells the punchline is about picked out. The last beat is
the punchline. It plays through once by itself; the student can step, go
back, press a row to jump to it, or play it again. A kit gives its beats as
`recap(solved)`; the monkey's and the bullet's are in js/app.js. The cart's
first beat is the gate: what the launcher does there, and why firing the ball
upwards takes nothing from the speed it already had.

**Removed:** Catch the ruler, Galileo's bells (engines, kits, stages, sound).

**Twenty more.** Chosen for a punchline a student would not have predicted,
from the demonstration catalogues (PIRA 1C and 1D; Maryland's C2), Galileo's
*Two New Sciences* (the ship, the chords, the odd numbers, the slopes), and
the standard surprises of a kinematics course. No games, no sound.

| Experiment | Punchline | Where it comes from |
|---|---|---|
| The ball from the mast | Dropped from the mast, it lands at its foot. | Galileo's ship; Maryland C2-28, ball dropped by a walker |
| Fired backwards off a truck | Fired back at the truck's speed, it just drops. | the MythBusters test, 2010 |
| What goes up | It comes back as fast as it left. | symmetry of a vertical throw |
| Two angles, one landing | 30° and 60° land in the same place. | complementary angles |
| The farthest throw | 45° throws it farthest. | range against angle |
| Up, flat or down | Up, flat or down: the same landing speed. | v² = u² + 2gh off a cliff |
| Twice the speed | Twice the speed, four times the stopping distance. | braking distance, the Highway Code's square law |
| The chase | Level at last, and going twice as fast. | the police car and the speeder |
| Run for the bus | A little too slow and you never catch it. | the runner and the bus |
| Galileo's chords | Every wire takes the same time. | Galileo's theorem of chords; an apparatus for it is in the Museo Galileo |
| Steep or gentle | Steep or gentle, the same speed at the bottom. | Galileo's inclined planes |
| Thrown twice as hard | Twice the speed up, four times the height. | H = u²/2g |
| Further every second | Each second it falls further: 1, 3, 5, 7. | Galileo's odd-number rule |
| The same jump, on the Moon | The same jump, six times as high. | g on the Moon |
| Gravity, slowed down | A near-equal partner makes a fall slow. | Atwood's machine |
| Faster off the table | Twice as fast off the edge, same time down. | PIRA 1D60.20, in two speeds |
| A second apart | Dropped a second apart, they drift further apart. | two drops, one delay |
| Thrown after it | Thrown too gently, it never catches up. | the same, with a throw |
| The gap jump | Speed clears the gap. Mass has no say. | range; no m in it |
| Braking on ice | On ice, stopping takes seven times as far. | a = μg |

**How they are built.** Not twenty engines and twenty stages: that was two
days' work for seven. Every one of these is two or three particles, each at
rest, steady or accelerating at a constant rate between a start and an end.
So there is one engine file, js/core/labs.js, with one `mover` and twenty
short solvers; one stage, js/render/lab.js, that draws whatever place and
movers a solver names, with the site's own figures, props and backdrops; one
kit factory, js/kits/lab.js; and the list, js/labs.js. A cover is drawn from
the experiment's own motion. The hand is the same for all: chips on the stage
change the one number the experiment is about, and a press starts it.

**Checked, and not.** Every solver against its own numbers and every value
its chips offer; the notation sweep in English and Arabic; each stage drawn
without a browser, mid-run, armed and ended. The ending card, being part of
the page, cannot be drawn that way: it has to be seen in a browser.

## Where they live on the site

- A place of their own: **Experiments** in the sidebar (G then E), every
  experiment as a large cover with its "you" line on it.
- A row on Home, above "Or start from a scenario".
- The command menu finds each one by name.
- Monkey vs Hunter and Dropping vs Firing a Bullet are on the same page, and
  stay where they were in Scenarios.

## The gate

Every suite, plus `test/experiments.test.mjs`: each engine against hand
calculations, each verdict, the notation sweep over everything each one can
say (in Arabic too), the rule that an experiment opens armed. Then a critic,
one at a time, as the build rules say.

## Sources

- Harvard Natural Sciences Lecture Demonstrations, Shoot the Monkey — sciencedemonstrations.fas.harvard.edu/presentations/shoot-monkey
- University of Colorado, Cart with Cannon — physicslabs.colorado.edu/demos/mechanics/motion-in-two-dimensions/projectile-motion/cart-with-cannon/
- UCSB lecture demonstrations, Ball over tunnel — web.physics.ucsb.edu/~lecturedemonstrations/Composer/Pages/08.24.html
- NASA NSSDC, Apollo 15 Hammer-Feather Drop — nssdc.gsfc.nasa.gov/planetary/lunar/apollo_15_feather_drop.html
- NRICH, How do you react? — nrich.maths.org/7033
- University of Iowa, 1C30.55 Reaction Times — instructional-resources.physics.uiowa.edu/demos/1c3055-reaction-times
- Museo Galileo, Inclined plane (inv. 1041) — catalogue.museogalileo.it/object/ModelInclinedPlane.html
- Simon Fraser University, 1C20.20 Equal Time Equal Distance Drop — sfu.ca/physics/demos/demos-experiments/equal-time-equal-distance-burnaby.html
- The Physics Classroom, The Plane and The Package — physicsclassroom.com/mmedia/vectors/pap
- Guinness World Records, farthest human cannonball — guinnessworldrecords.com/world-records/68721-human-cannonball-farthest-distance
- HowStuffWorks, How a Human Cannonball Works — entertainment.howstuffworks.com/arts/circus-arts/human-cannonball.htm
- Wikipedia, Human cannonball — en.wikipedia.org/wiki/Human_cannonball


## Ten taken out, 22 December 2026

The user's word: these were obvious, with weak punchlines. Removed completely (engine, kit, stage, cover, tests, Arabic):
The supply drop, The human cannonball, What goes up, The chase, Run for the bus, Steep or gentle, Faster off the table,
A second apart, Thrown after it, The gap jump.

Seventeen remain: Monkey vs Hunter, Dropping vs Firing a Bullet, Hammer and feather, The cart that catches its own ball,
Aim above the apple, and twelve on the shared engine (the mast, fired backwards, two angles, the farthest throw, off the
cliff, twice the speed, Galileo's chords, thrown twice as hard, further every second, the jump on the Moon, gravity slowed
down, braking on ice). Twice the speed has a view from the road in 3D; Galileo's chords has wires the student moves.

## The stages in three dimensions, 22 December 2026

Ten of the shared experiments (all but the two with cars side by side) are now drawn in three
dimensions by `js/render/world3d.js`, as the braking road already was by `js/render/brake3d.js`.
The camera looks square-on at the plane the motion is in and never turns, so that plane is still
drawn at the stage's own scale: the paths, the arrows and the scale along the ground are the flat
stage's own, laid over the picture, and a mover is where its path says it is. What is added is the
ground running back to the horizon, things with a thickness, the light of the hour the cover is
painted at, and a shadow under each mover. A chip turns it back to the flat view; where there is
no WebGL the flat view is what is drawn.

Each place is then dressed by a set of its own (`js/render/sets3d/`): the wake, the buoy and the gulls at
sea; surf, sea stacks and a lighthouse under the cliff; telegraph poles, buttes and the truck's dust in the
desert; a pavilion, hoardings and floodlights on the field; a castle round the tower; the lander and a park
either side of the Moon jump; a bench, a clock and a ladder in the workshop. A set adds to the scene and
moves only its own things. Braking on ice is the braking road in winter, one lane sheet ice.

Where something carries the thing that is let go (the ship, the truck), a chip watches the stage from it:
the carrier keeps its place and the world goes by, so the ball is seen to fall straight down the mast.

The things themselves are modelled in `js/render/models3d/` (a gaff cutter, a flatbed truck and its cannon,
the thrower and the astronaut, a stone keep); each is optional, and the plain one in `world3d.js` stands in
where it is missing.

Not yet in three dimensions: the five experiments with stages of their own (the hammer and the feather,
the cart, the apple, the monkey, the bullet).

## Beyond SUVAT, 30 December 2026

Thirteen experiments on the rest of mechanics, one surprise each, each with a person doing something by hand and one thing
the student takes hold of. `js/core/wonders.js` calculates, `js/wonders.js` is the data, `js/render/wonder.js` is the
stage and the hand; the places are in `js/render/wonder3d/scenes/` and, flat, in `js/render/wonder2d/`.

| | about | taken hold of | the surprise |
|---|---|---|---|
| The ball that can’t hit you | energy | how far back the ball is, and a push | it stops at your nose |
| Pull your arms in | angular momentum | how far in the weights come | you spin faster and nobody pushed |
| Hold up a piano with one hand | friction round a post | the turns of the rope | 2256 N becomes 8 N |
| The egg you can’t break | impulse | how hard it is thrown, and at what | a sheet stops it whole |
| Walk to the bell | momentum | how far you walk | three metres of steps, one of progress |
| The drum that won’t come | moments | the rope’s angle | pull it towards you and it rolls away |
| A bucket over your head | circular motion | how fast it is swung | upside down, and the water stays in |
| A little ball on a big one | collisions | how high they are dropped from; the big ball in or out | five times as high as it fell |
| The spring that waits | waves | how high it is held; a ball on it or not | the bottom hangs still until the top arrives |
| The wheel that won’t fall | gyroscopes | how fast it spins | held at one end, it stays up |
| The racket that turns itself over | rotation | how high, and which way it is spun | one flip, and it has turned over too |
| The race nobody can fix | rolling | the tilt of the ramp | a marble ties with a bowling ball |
| The block that spins | momentum | how far off the middle it is hit | it spins as well, and rises just as high |

Four stand in the hall (the ball, the arms, the two balls and the wheel). The other nine are out of doors,
on three sides of one yard: the piano, the race and the block at the harbour stores, the drum, the trolley and the spring on the quay, the bucket, the racket and the egg at the farm (`PLACE` in `scenes/index.js`).
A place is fetched only when an experiment in it is opened.

The places, the person and the props are modelled in Blender (`tools/blender/`), the places’ light baked there in Cycles
(`hall.py --bake` or `yard.py --bake`, then `light.py`), and packed for the page by `pack.mjs` into `assets/3d/wonders/`. The person is
posed by code from the moment alone, so the clock can be taken anywhere. `node tools/wonder-shot.mjs <wonder> --page`
draws any moment of any of them to a picture with no browser.
