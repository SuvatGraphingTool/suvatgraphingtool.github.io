# Draw anything, part 2: a system, not scenarios

The user, 30 Dec: "It's not about a specific scenario. It's about building an entire system that
can just draw anything… a plane landing on a runway… make it look really good… time is not the
issue… the 3D should show the projectile, the journey, and you can resolve any point… there
should always be graphs… modify every tiny little detail about the scene."

Part 1 (draw-anything-plan.md) built the physics layer: question → scene IR → engine → 3D, the
laws engine and sketches for everything else, the invented-number guard. What it does not have
is the rest of what a person drawing a scene has in their head. That is three layers.

## 1 · The set: what the place IS, as parameters

Today the course says "ground, is: highway" and the 3D picks a look. A highway, a runway, a
road 3 m wide cannot be said. So the scene gets a SET beside its physics:

```
set: [
  { kind: "road", along: [0, 400], width: 3, lanes: 1, surface: "tarmac", markings: "centre", verge: "grass", barrier: "none" },
  { kind: "runway", along: [-200, 2500], width: 45, markings: "threshold", lights: true },
  { kind: "assembly", name: "control tower", at: [300, 0, -120], parts: [ {shape:"cylinder", r:3, h:25, colour:"#d8d2c4"}, {shape:"box", ...} ] }
]
```

- A REGISTRY of parametric set pieces (js/scene/set.js), each with its parameters, units,
  defaults, ranges and real sizes: road, highway (carriageway, lanes, central barrier, hard
  shoulder), street, runway, taxiway, railway, bridge, river, sea, beach, cliff, hill, slope,
  field, park, car park, building, house, tower, wall, fence, hedge, tree line, table, room,
  lab bench, sports pitch, track, ice rink, well, crane, ramp…
- A REAL-SIZE TABLE for every noun (a car 4.5 m, an A320 37.6 m, a lane 3.65 m), so nothing is
  drawn at the wrong scale unless the question says so.
- ASSEMBLY: what no piece covers is built from primitives (box, cylinder, sphere, cone, wedge,
  extrusion) with sizes, colours and materials. The model composes it, and the checker holds it
  to real sizes and keeps it off the motion's path.
- Defaults come from the physics (a vehicle → its road; a plane landing → a runway; "into the
  sea" → a beach and the sea), and the question's own words override them.
- The engine never reads the set (rule 4). The set never changes a number.

## 2 · Every detail can be changed: edits, not redraws

A follow-up ("the road is 3 m wide", "make it night", "put a bridge over the river", "the ball
is thrown at 40°") is an EDIT of the current scene. The reader is shown the scene as it stands
and replies with a patch: `[{op:"set", path:"set[0].width", value:3}]`. The patch is checked,
the engine runs again when the physics changed, and the stage rebuilds only what changed.
Some edits need no model at all ("3 m wide" names a piece and a size).

## 3 · Time is not the issue: draw in passes

The loading screen already covers the wait. So:

1. Restate, then plan: who moves, relative to what, the phases, the place.
2. Physics IR, engine-checked, up to 2 repairs (today).
3. SET pass: the place designed on its own, by the strongest free model with thinking on, given
   the registry and the real sizes.
4. Render, then look: a frame of the 3D sent to a vision model with yes/no facts taken from the
   question ("is the plane on a runway?", "is the road 3 m wide?"). Any "no" becomes a patch.
   One or two rounds.
5. Stages shown on the loading screen as they happen.

## 4 · One screen: 3D, 2D and graphs together

The drawn screen becomes a studio:

- **3D**, the main view: the journey traced, and resolve at any point (click the path or
  scrub: the velocity and its two components, labelled).
- **2D**, the abstracted flight beside it: the same projectile, flat, side on, resolvable.
- **Graphs**, always there, behind a small graph-icon button: displacement–time (horizontal
  and vertical), velocity–time (both components), speed–time, acceleration–time, distance–time,
  height–distance (the path). They come from the engine's own samples.
- One clock for all three.

## Who builds what

| Piece | Session |
|---|---|
| The studio screen: 3D + 2D + graphs, one clock, the graph button | lead |
| Graph series from the engine (js/scene) | lead |
| The set language, registry, real sizes, checker (js/scene/set.js) | lead |
| The reader's set pass, edits as patches | lead |
| Rendering every set piece and assembly in 3D, to the experiments' bar | 3D session |
| Resolve at any point in 3D (picking the path, the arrows) | 3D session |
| Render-then-look vision loop | lead, then both |
| Benchmark: strange prompts every round ("a plane landing on a runway"), every failure a test | lead |
