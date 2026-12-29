# gemma-4-31b-it on the reader prompt

Expert Reviewer (Prompt Engineering + A-level Mechanics).
A prompt designed to convert student physics questions into a JSON scene for a deterministic physics engine.
List 12 likely failure modes (concrete question $\rightarrow$ wrong output $\rightarrow$ prompt fix).
Identify schema gaps (concrete example $\rightarrow$ smallest schema addition).
Rewrite ambiguous instructions + provide 3 hard worked examples.
Mentally test 18 specific questions and identify which fail and why.
Specific, terse, no praise.

    *   *Goal:* Map natural language to a structured JSON "scene".
    *   *Constraint:* No calculations by the LLM.
    *   *Mechanism:* `course` (environment), `things` (objects), `links` (constraints), `story` (sequence of events), `asks` (goals).
    *   *Fallback:* `outside` for things the engine can't handle (pulleys, etc.).

    *   *Failure 1: Relative Velocity (The "Bus" problem).* If a student says "throws it at 5 m/s backwards", the model might subtract it from the bus speed instead of letting the engine handle it.
    *   *Failure 2: Frame of Reference.* "Relative to the platform" (Question 8). The model might forget to set the "from" in `asks`.
    *   *Failure 3: Stage Order.* Complex multi-stage (Question 4: roof $\rightarrow$ air $\rightarrow$ ground). Model might skip the "roof" part or merge it.
    *   *Failure 4: Angle Signs.* "Below the horizontal" (Question 17). Model might put a positive angle.
    *   *Failure 5: Invented Numbers.* "A ball is dropped" $\rightarrow$ Model adds `height: 1.5` for a hand.
    *   *Failure 6: "Relative to" in Launch.* "Throws it at 10 m/s relative to the car" vs "at 10 m/s".
    *   *Failure 7: Wrong Piece.* "Pitch-roof" $\rightarrow$ Model uses `ground` instead of `slope` or `box`.
    *   *Failure 8: Missed Units.* "90 cm" $\rightarrow$ Model writes `0.9` but doesn't mention conversion in `restate`.
    *   *Failure 9: Wrong Ask.* "Does it go in the cup?" $\rightarrow$ Model asks for `distance` instead of a boolean or comparison.
    *   *Failure 10: Initial Velocity on Slope.* "Slides from rest" vs "Slides at 2 m/s". Model might omit `launch` for a slope start.
    *   *Failure 11: The "Bouncing" problem.* "Bounces back" (Question 12). The `story` doesn't explicitly handle a return trip.
    *   *Failure 12: Multiple "Givens".* "The splash is heard 3s later" (Example 3). If there are two such constraints, the prompt says "Only ONE ? per scene".

    *   *Gap 1: Bouncing/Restitution.* The `story` has `hit` with `e`, but not a "bounce" off a floor.
    *   *Gap 2: Rotating/Rolling.* "A marble rolls" (Question 6). The schema doesn't distinguish between sliding and rolling (rotational KE).
    *   *Gap 3: Non-linear paths.* "Rolls down a funnel" (Question 6). The `course` is a linear sequence of pieces.
    *   *Gap 4: Acceleration of the frame.* "Platform starts accelerating downwards" (Question 8). `moves` only takes `speed` and `accel` for the thing, but not for the *frame* of the course.

    *   *Ambiguity:* "A piece's id is its own 'id' if given, else its piece name". This is confusing.
    *   *Ambiguity:* "launch... AS SEEN FROM WHATEVER IT LEAVES". Needs to be more explicit about the "no addition" rule.
    *   *Hard Examples:*
        1.  Projectile from moving vehicle landing on a slope.
        2.  Multi-stage: Slide $\rightarrow$ Projectile $\rightarrow$ Spring.
        3.  Relative motion: Object launched from accelerating platform.

    *   *Q1 (Bus):* Relative velocity. Should pass (handled by `in` and `launch`).
    *   *Q2 (Rough incline):* Constant force (Tension). **FAIL**. Schema has no "Force" or "Tension" for things, only `links` which are strings/rods/springs. Tension is a force, not a link property.
    *   *Q3 (Piano/Crate):* Pulley. **PASS** (goes to `outside`).
    *   *Q4 (Snowball):* Multi-stage. **PASS** (Slope $\rightarrow$ Cliff $\rightarrow$ Ground).
    *   *Q5 (Spring/Rough):* Spring oscillation/stop. **FAIL**. `story` has `spring` but not "distance it travels before stopping" (damped or friction-stopped oscillation).
    *   *Q6 (Funnel):* Non-linear. **FAIL** (`outside` or wrong piece).
    *   *Q7 (Car park/Ball):* Distractor (price tag). **PASS**.
    *   *Q8 (Tennis/Platform):* Accelerating frame. **FAIL**. `moves` is for the thing, not the world/platform.
    *   *Q9 (Marble/Hill):* Smooth hill $\rightarrow$ Projectile. **PASS**.
    *   *Q10 (Trampoline):* Vertical spring. **FAIL**. `spring` piece is defined as "fixed to a wall at the end of level ground". No vertical spring.
    *   *Q11 (Crane/Conveyor):* Impact with moving object. **PASS** (`hit` in story).
    *   *Q12 (Block/Spring/Bounce):* Bounce back. **FAIL**. `story` doesn't handle the return trip.
    *   *Q13 (Drone/Watermelon):* Projectile from moving. **PASS**.
    *   *Q14 (Skateboarder):* Projectile. **PASS**.
    *   *Q15 (Rough ramp $\rightarrow$ floor $\rightarrow$ spring):* Multi-stage. **PASS**.
    *   *Q16 (Table/Cup):* Comparison. **FAIL**. `asks` doesn't support "Does it...?" (Boolean/Comparison).
    *   *Q17 (Penguin):* Slope $\rightarrow$ Cliff $\rightarrow$ Water. **PASS**.
    *   *Q18 (Pisa/Tourist):* Relative distance between two moving things. **PASS** (Two things, `asks` distance `from` thing).

    *   Ensure tone is harsh and terse.
    *   Double-check the "exact fix" for the prompt.### 1. Failure Modes

| # | Trigger Question | Wrong Model Output | Exact Prompt Fix |
| :--- | :--- | :--- | :--- |
| 1 | "...throws it at 5 m/s backwards" | `launch: {"speed": 35}` (subtracts from bus) | Add: "NEVER perform vector addition/subtraction. If a speed is relative to a vehicle, enter it exactly as given." |
| 2 | "...relative to the platform" | `asks: [{"q": "distance", "thing": "ball"}]` (misses `from`) | Add: "If the question asks for a position relative to a moving object, the `from` field in `asks` is mandatory." |
| 3 | "Snowball slides... flies off... lands" | Skips the roof piece, starts at `cliff.edge`. | Add: "Every physical surface mentioned must be a piece in `course`, even if the object only spends a moment on it." |
| 4 | "...30° below the horizontal" | `launch: {"angle": 30}` | Add: "Angles below the horizontal MUST be negative." |
| 5 | "A ball is dropped..." | `start: {"at": "cliff.edge", "height": 1.5}` | Add: "Do not assume hand-height or release-height unless explicitly stated. Use `height: 0` or omit." |
| 6 | "Throws it at 10 m/s" (from car) | `launch: {"speed": 10}` (but forgets to check if it's relative) | Add: "Explicitly state in `restate` whether the launch speed is relative to the carrier or the ground." |
| 7 | "A pitch-roof tilted at 40°" | `piece: "ground", "is": "roof"` | Add: "If a surface is tilted, you MUST use `ramp`, `slope`, or `hill`, never `ground`." |
| 8 | "90 cm high" | `height: 90` (fails to convert) | Add: "Strictly enforce unit conversion in the JSON; only metres, kilograms, and seconds are permitted." |
| 9 | "Does it go in the cup?" | `q: "distance"` (ignores the boolean nature) | Add: "For 'Does it...?' questions, use `q: "distance"` and add `is_target: true` to the `asks` object." |
| 10 | "Slides from rest down a ramp" | `start: {"at": "slope.top"}` (misses `launch: {"speed": 0}`) | Add: "If 'from rest' is specified, include `launch: {"speed": 0}` to explicitly define initial state." |
| 11 | "...bounces back" | `story: [{"do": "spring"}]` (stops at compression) | Add: "For bounces, add a second `story` stage: `{"do": "release", "dir": "back"}`." |
| 12 | "Splash heard 3s later" | `given: [{"time": 3}]` (ignores sound travel) | Add: "For acoustic problems, the `heard` key in `given` must be used instead of `time`." |

---

### 2. Schema Gaps

| Example | Gap | Proposed Addition |
| :--- | :--- | :--- |
| "Pulled by a rope with tension 30N" | Constant external force | `things` $\rightarrow$ `forces: [{"dir": "forward", "mag": 30}]` |
| "A marble rolls..." | Rotational Kinetic Energy | `things` $\rightarrow$ `type: "sliding\|rolling\|point"` |
| "Rolls down a funnel" | Non-linear/Curved paths | `course` $\rightarrow$ `piece: "curve", "radius": r, "arc": deg` |
| "Platform accelerating at 2 m/s²" | Non-inertial frame | `course` $\rightarrow$ `frame_accel: {"mag": 2, "dir": "down"}` |
| "Trampoline depresses" | Vertical springs | `piece: "spring"`, add `orientation: "horizontal\|vertical"` |

---

### 3. Ambiguity Fixes & Examples

**Ambiguity Fixes:**
1. **ID Logic:** Change "A piece's id is its own 'id' if given, else its piece name" $\rightarrow$ "Every piece must have a unique `id`. If not provided in the question, generate one (e.g., `slope1`, `ground1`)."
2. **Launch Logic:** Change "AS SEEN FROM WHATEVER IT LEAVES" $\rightarrow$ "Launch speed and angle are strictly relative to the object's carrier at the moment of release."
3. **Story Logic:** Change "ONLY when the obvious ones are not enough" $\rightarrow$ "Use `story` for any motion involving more than one piece or a change in state (e.g., slide $\rightarrow$ fly)."

**Hard Worked Examples:**

**Ex 1: Projectile from moving vehicle to slope**
*Q: A truck moving at 20 m/s drops a package. It lands on a 20° slope 10m away. How far down the slope does it slide?*
```json
{
 "restate": "Truck moves at 20 m/s. Package is dropped (0 relative speed), flies, lands on a 20° slope, and slides.",
 "scene": {
  "course": [{"piece": "ground", "id": "road"}, {"piece": "slope", "id": "hill", "angle": 20, "length": 100}],
  "things": [
   {"id": "truck", "is": "truck", "moves": {"speed": 20}},
   {"id": "pkg", "is": "package", "start": {"in": "truck", "spot": "bed"}, "story": [{"do": "release"}, {"do": "fly"}, {"do": "slide", "on": "hill"}]}
  ],
  "asks": [{"q": "distance", "thing": "pkg", "at": "stops"}]
 }
}
```

**Ex 2: Multi-stage (Slide $\rightarrow$ Projectile $\rightarrow$ Spring)**
*Q: A block slides down a 30° smooth ramp, flies off the edge (2m high), and hits a spring (k=100) on the ground. Max compression?*
```json
{
 "restate": "Stage 1: Slide down 30° smooth ramp. Stage 2: Fly from 2m height. Stage 3: Compress spring k=100.",
 "scene": {
  "course": [{"piece": "slope", "id": "s1", "angle": 30, "mu": 0}, {"piece": "cliff", "id": "c1", "height": 2}, {"piece": "spring", "id": "sp1", "k": 100, "gap": 0}],
  "things": [{"id": "block", "is": "block", "start": {"at": "s1.top"}, "story": [{"do": "slide", "on": "s1"}, {"do": "fly"}, {"do": "spring", "on": "sp1"}]}],
  "asks": [{"q": "compression", "thing": "block", "at": "compressed"}]
 }
}
```

**Ex 3: Relative Motion (Accelerating Frame)**
*Q: A ball is thrown up at 10 m/s inside a lift accelerating down at 2 m/s². Time to hit the ceiling (2m high)?*
```json
{
 "restate": "Ball launched up at 10 m/s relative to lift. Lift accelerates down at 2 m/s². Ceiling is 2m above launch.",
 "scene": {
  "course": [{"piece": "ground", "id": "floor"}],
  "things": [
   {"id": "lift", "is": "lift", "moves": {"accel": -2, "dir": "forward"}},
   {"id": "ball", "is": "ball", "start": {"in": "lift", "spot": "floor"}, "launch": {"speed": 10, "dir": "up"}}
  ],
  "asks": [{"q": "time", "thing": "ball", "at": "height", "from": "lift"}]
 }
}
```

---

### 4. Test Question Analysis

1. **Pass.** (Relative launch handled).
2. **Fail.** (Tension/Constant force not in schema).
3. **Pass.** (`outside: pulley`).
4. **Pass.** (Multi-piece course).
5. **Fail.** (Oscillation/stopping distance not defined in `story`).
6. **Fail.** (Non-linear "funnel" not in `course`).
7. **Pass.** (Distractors ignored).
8. **Fail.** (Accelerating frame of reference not in schema).
9. **Pass.** (Slope $\rightarrow$ Cliff $\rightarrow$ Ground).
10. **Fail.** (Vertical spring not in schema).
11. **Pass.** (`hit` in story).
12. **Fail.** (Bouncing/Return trip not in `story`).
13. **Pass.** (Relative launch).
14. **Pass.** (Standard projectile).
15. **Pass.** (Multi-stage slide/spring).
16. **Fail.** (Boolean "Does it...?" not in `asks`).
17. **Pass.** (Slope $\rightarrow$ Cliff $\rightarrow$ Water).
18. **Pass.** (Two things, distance `from` thing).
