# @cf/openai/gpt-oss-120b on the reader prompt

**1. Twelve most‑likely failure modes**

| # | Failure mode (what the model does) | Triggering student question (example) | Wrong JSON produced (concise) | Prompt fix (exact wording) |
|---|------------------------------------|----------------------------------------|------------------------------|----------------------------|
| 1 | **Wrong frame of reference** – treats a launch speed as absolute instead of relative to the vehicle. | “A man on a train moving at 15 m s⁻¹ throws a ball straight up at 8 m s⁻¹. Where does it land?” | `"launch":{"speed":8,"dir":"up"}` (no mention of train speed) | Add: *“When a launch is described “relative to” a moving vehicle, the launch object must inherit the vehicle’s `moves.speed` as a base velocity; only the *additional* speed/angle is stored in `launch`.”* |
| 2 | **Incorrect sign of an angle** – interprets “downwards” as a positive angle. | “A ball is thrown downwards at 5 m s⁻¹ from a roof.” | `"launch":{"speed":5,"angle":5}` | Add: *“`angle` is measured **above** the horizontal; a downward launch must be given a **negative** angle or `dir:"down"` and `angle` omitted.”* |
| 3 | **Invented numbers** – fills missing heights or lengths with arbitrary defaults. | “A stone is dropped down a well. The splash is heard 3 s later.” | `"course":[{"piece":"well","depth":5}]` (depth invented) | Add: *“Never supply a value that does not appear in the question; if a dimension is unknown write `"depth":"?"` and place the known fact in `given`.”* |
| 4 | **Mis‑reading “relative to”** – treats “5 m s⁻¹ backwards” as a forward speed. | “He throws the phone backwards at 5 m s⁻¹ while the bus goes 40 mph.” | `"launch":{"speed":5,"dir":"forward"}` | Add: *“If the text says “backwards” or “towards the rear”, set `dir:"back"` (or `angle` = 180°) and do **not** flip the sign.”* |
| 5 | **Wrong piece order** – puts a drop before the cliff that creates it. | “A snowball slides off a 40° roof and then falls 8 m to the ground.” | `"course":[{"piece":"drop","height":8},{"piece":"cliff","angle":40}]` | Add: *“The order of `course` must follow the physical sequence from start to finish; a `drop` can only follow a piece that ends with an edge (cliff, ramp, box, etc.).”* |
| 6 | **Missing piece type** – uses `ground` for a roof or table edge. | “A ball rolls off a table 1.2 m high.” | `"course":[{"piece":"ground","height":1.2}]` | Add: *“When the top surface is a horizontal platform that ends abruptly, use `piece":"cliff"` with `is` set to the object type (e.g. `"is":"table"`).”* |
| 7 | **Forgot to attach `launch` to the correct anchor** – launches from the world origin instead of from the vehicle. | “A drone flying at 15 m s⁻¹ drops a watermelon.” | `"things":[{"id":"watermelon","launch":{"speed":0}}]` (no `in` reference) | Add: *“If a thing is *dropped* from a moving object, its `start` must be `{"in":"drone","spot":"bottom"}` and `launch` omitted (or `launch` with zero relative speed).”* |
| 8 | **Units not converted** – leaves km h⁻¹ as‑is. | “The bus travels at 40 mph.” | `"moves":{"speed":40}` | Add: *“All speeds must be converted to m s⁻¹ using the given conversion factors; the conversion step must be performed and noted in `restate`.”* |
| 9 | **Incorrect `asks` target** – asks for “range” when the question asks for “time”. | “How long does the ball take to hit the road?” | `"asks":[{"q":"distance","thing":"ball"}]` | Add: *“The `q` field must match the verb in the question (time → `time`, distance → `distance`, etc.).”* |
|10| **Mis‑interpreting “smooth” as “mu = 0” but still writing a `mu` field** – engine then treats it as a frictional surface. | “A block slides down a smooth ramp.” | `"piece":"ramp","mu":0.0` | Add: *“If a surface is described as smooth, omit the `mu` attribute entirely; only include it when a coefficient is explicitly given.”* |
|11| **Wrong `thing` type for a pulley system** – creates a `scene` instead of using `outside`. | “Two masses hang over a smooth pulley.” | Full scene with `course` etc. | Add: *“If the problem involves only linked particles (pulley, Atwood, rotating disc) and no spatial trajectory, the model must output an `outside` block with `kind` set appropriately and **never** a `scene`.”* |
|12| **Missing `given` entry for a “?”** – puts the unknown directly in `asks` instead of `given`. | “How deep is the well if the splash is heard after 3 s?” | `"asks":[{"q":"drop","thing":"stone"}]` (no `given`) | Add: *“When a quantity is unknown and must be solved for, place a placeholder `"?"` in the relevant `course` or `thing` field and add a matching entry in `given` that supplies the known relationship (time, sound, etc.).”* |

---

**2. Schema gaps – situations the current schema cannot express**

| # | Situation (A‑level style) | Why current schema fails | Minimal schema addition |
|---|----------------------------|--------------------------|--------------------------|
| 1 | **Variable acceleration on a slope** (e.g., “the block accelerates down the slope, then a constant force is applied for 3 s”). | No field to specify a time‑varying `accel` on a `slide` action. | Add to `story` action `"slide":{"on":"piece","accel":value,"until":{"time":t}}` (allow `accel` separate from constant speed). |
| 2 | **Energy‑loss coefficient on a spring** (e.g., “the spring is damped, losing 20 % of its energy each compression”). | No way to encode non‑elastic spring behaviour. | Extend `links` with optional `"damping":fraction` (0‑1). |
| 3 | **Two‑stage launch** (e.g., “the ball is thrown upward, reaches a peak, then a second impulse of 2 m s⁻¹ is given”). | Only one `launch` per thing is allowed. | Allow `story` action `"impulse":{"speed":v,"dir":"up|down|..."}"` after a `fly` or `rise` stage. |
| 4 | **Rotating reference frame** (e.g., “a mass slides on a rotating turntable”). | No representation of rotation of a piece. | Add optional `"rotation":{"angular_speed":ω,"axis":"z"}` to any `piece`. |
| 5 | **Collision with restitution** (e.g., “the ball hits a wall with e = 0.8 and rebounds”). | `hit` action only has `thing` and `e` but no subsequent motion description. | Allow `"hit":{"thing":id,"e":0.8,"after":{"speed":v,"dir":"back"}}`. |
| 6 | **Variable friction** (e.g., “µ changes from 0.2 to 0.05 halfway down the ramp”). | `mu` is a single scalar per piece. | Permit `"mu":[{"range":"0‑2","value":0.2},{"range":"2‑5","value":0.05}]`. |
| 7 | **Air resistance** (e.g., “projectile experiences a drag force proportional to v²”). | No drag model. | Add optional `"drag":{"coeff":c,"type":"quadratic"}` to `thing`. |
| 8 | **Multiple simultaneous forces** (e.g., “a block is pulled by a rope while a constant wind pushes it”). | Only one `launch` or `moves` vector per thing. | Add `"forces":[{"type":"rope","magnitude":F,"dir":"forward"},{"type":"wind","magnitude":W,"dir":"side"}]`. |
| 9 | **Time‑dependent pulley length** (e.g., “the rope is being let out at 0.5 m s⁻¹”). | `links` have fixed `length`. | Allow `"length":"?"` with a `given` entry `"link":"cable","rate":0.5`. |
|10| **Non‑planar motion** (e.g., “the marble rolls off a table and spirals around a pole”). | All motion is confined to a single 2‑D plane. | Add optional `"plane":"xy"` or `"plane":"xz"` to `thing`. |
|11| **Mass‑changing system** (e.g., “sand leaks from a cart at 0.2 kg s⁻¹”). | No way to vary `mass`. | Add `"mass_rate":-0.2` to `thing`. |
|12| **Constraint that a thing must stop exactly at a given point** (e.g., “the block stops exactly at the spring”). | `slide` can stop at `"stops"` but not at a specific anchor. | Add `"until":{"at":"spring.contact"}` to `slide`. |

---

**3. Ambiguous instruction rewrites & three new worked examples**

**Rewrites (concise, imperative):**

1. **Launch definition** – *“`launch` describes the **relative** velocity of the thing **at the instant it leaves** its parent (vehicle, hand, rope, etc.). Do **not** add the parent’s `moves.speed`; the engine will vector‑add it automatically.”*

2. **Angle convention** – *“`angle` is measured **above the horizontal** (positive upward). A downward launch must be expressed either with a negative `angle` **or** with `dir:"down"` and **no** `angle` field.”*

3. **Missing numeric data** – *“If the problem does not give a numeric value for a required field, insert the placeholder `"?"` and create a matching entry in `given` that supplies the known relationship (time, sound, etc.). Do **not** guess a plausible size.”*

4. **Course ordering** – *“List `course` pieces in the exact order the object encounters them, starting with the piece that contains the initial `start` point. A `drop` may only follow a piece that ends with an `.edge` or `.lip` anchor.”*

5. **When to use `outside`** – *“If the entire problem can be solved by algebraic equations without a spatial trajectory (e.g., pure pulley, static equilibrium, vector addition), output only an `outside` block and **no** `scene`.”*

---

### New worked examples (hardest cases)

#### Example A – Backward launch from a moving vehicle, with explicit angle
**Question**  
“A cyclist rides at 12 km h⁻¹ and throws a 0.5 kg ball backwards at 4 m s⁻¹, 30° below the horizontal. How far does the ball land from the cyclist?”

**JSON reply**  

```json
{
  "restate":"A cyclist moves forward at 12 km h⁻¹ (3.33 m s⁻¹). He throws a ball backward at 4 m s⁻¹, 30° below the horizontal, so the ball’s launch is relative to the bike with `dir:\"back\"` and `angle`‑30°. The ball then follows a projectile path and lands on the ground.",
  "scene":{
    "g":9.8,
    "course":[{"piece":"ground","is":"road"}],
    "things":[
      {"id":"bike","is":"bike","moves":{"speed":3.33}},
      {"id":"ball","is":"ball","mass":0.5,
       "start":{"in":"bike","spot":"hand"},
       "launch":{"speed":4,"dir":"back","angle":-30}}
    ],
    "asks":[{"q":"distance","thing":"ball","from":"bike","along":"ground"}]
  }
}
```

#### Example B – Variable friction on a ramp
**Question**  
“A 2 kg block starts from rest at the top of a 6 m long ramp inclined at 25°. The coefficient of friction is 0.3 for the first 3 m and 0.1 for the remaining part. What speed does it have at the bottom?”

**JSON reply**  

```json
{
  "restate":"The block slides down a 25° ramp 6 m long. Friction changes halfway: µ=0.3 for 0‑3 m, µ=0.1 for 3‑6 m.",
  "scene":{
    "g":9.8,
    "course":[{
      "piece":"ramp","angle":25,"length":6,
      "mu":[{"range":"0-3","value":0.3},{"range":"3-6","value":0.1}]
    }],
    "things":[
      {"id":"block","is":"block","mass":2,
       "start":{"at":"ramp.top"},
       "story":[{"do":"slide","on":"ramp"}]
    }],
    "asks":[{"q":"speed","thing":"block","at":"bottom"}]
  }
}
```

#### Example C – Pulley‑plus‑incline (requires `outside`)
**Question**  
“A 150 kg piano rests on a smooth 20° incline attached by a light rope over a frictionless pulley to an 80 kg hanging crate. The system is released from rest. Does the piano move up or down and what is its acceleration?”

**JSON reply**  

```json
{
  "restate":"Two masses are linked by a light rope over a frictionless pulley. One mass sits on a smooth 20° incline, the other hangs vertically.",
  "outside":{
    "kind":"pulley",
    "why":"Two connected masses, one on an incline, one hanging – pure algebraic acceleration problem."
  }
}
```

---

**4. Mental test of the 18 supplied questions**

| # | Pass / Fail | Reason (if fail) |
|---|-------------|------------------|
| 1 | **Fail** | The phrase “throws it at 5 m s⁻¹ backwards” will likely be mis‑interpreted as forward; also speed conversion from mph must be done. |
| 2 | **Pass** | Straightforward incline with tension, friction, and a time ask – fits `slide` + `asks` (time, speed). |
| 3 | **Fail** | This is a classic pulley‑incline system; the prompt should direct the model to output `outside` (pulley) instead of a scene. |
| 4 | **Pass** | Requires ramp → slope → drop → projectile; all pieces exist. Must ensure `cliff` with `is:"roof"` and correct `drop` height. |
| 5 | **Pass** | Spring on a rough horizontal surface; uses `ground` with `mu` and a `spring` link; no extra physics needed. |
| 6 | **Fail** | “Marble rolls down a funnel, hits a spring at the bottom, and the spring pushes it up a ramp.” This involves a **curved funnel** (cylindrical surface) which is not in the schema; also a change of direction after the spring is not captured. |
| 7 | **Fail** | Mixed motions (cyclist on a high floor, then a ball rolled up stairs) involve a **vertical drop** from a height of 12 m plus a **rolling** motion up stairs; the schema lacks a “stairs” piece and cannot handle two independent objects with different start times in the same scene. |
| 8 | **Pass** | Platform accelerates downwards while ball is thrown upward; can be modelled with `platform` `moves` (accel) and `ball` `launch`. |
| 9 | **Pass** | Simple projectile from a horizontal edge; `ramp` → `drop` → `fly` works. |
|10 | **Pass** | Drop onto a trampoline is a `drop` onto a `spring` (spring fixed to ground). Needs `spring` with `k`. |
|11 | **Fail** | “Crane lifts … then drops it onto a moving conveyor belt” is a **collision with a moving surface**; the schema has only `hit` with a static `thing`. No way to specify belt speed. |
|12 | **Pass** | Block slides, hits spring, bounces back – can be expressed with `slide`, `spring`, then another `slide` (or `bounce` via `story`). |
|13 | **Pass** | Drone moving horizontally drops watermelon; `drone` `moves`, `watermelon` `start` in `drone`, no launch. |
|14 | **Pass** | Skateboarder launch from ramp at 45°; `ramp` → `fly` → `ground`. |
|15 | **Pass** | Two‑stage: rough ramp → smooth floor → spring; all pieces exist. |
|16 | **Pass** | Table edge is a `cliff` with `is:"table"`; `ball` `fly` to ground, distance check against cup location (simple `ask` distance). |
|17 | **Pass** | Icy slope → cliff → drop → projectile; `slope` with `mu:0`, `cliff` with `is:"ice"`, `drop`. |
|18 | **Fail** | Requires **relative motion** of a person running **while** a falling object is in the air and a **collision detection** at a specific height (head). The schema cannot express a moving observer with a time‑dependent catch condition; also “head height” is a vertical offset from the ground, not a piece. |

**Summary of failures:** 1, 3, 6, 7, 11, 18 – each violates the current schema or the prompt’s rules as identified above.
