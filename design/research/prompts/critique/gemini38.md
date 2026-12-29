# gemini-3.8-flash on the reader prompt

### 1. Twelve Most Likely Failure Modes

#### 1. Inverting Launch Direction Relative to Vehicle ("backwards")
* **Trigger Question:** "A bus travels at 20 m/s; a passenger throws a ball backwards at 5 m/s."
* **Wrong Output:** `"launch": {"speed": 5, "dir": "forward"}` or calculating `15 m/s` into launch speed.
* **Prompt Fix:** Under `launch`: `"dir": "forward|back|up|down"` — enforce: *“If thrown backwards relative to travel, set `"dir": "back"` and keep `"speed"` as the positive scalar relative to the vehicle. Never do signed arithmetic.”*

#### 2. Misidentifying Slopes vs Ramps (Course Topology)
* **Trigger Question:** "A skier slides down a 25-degree hill 50 m long, then goes off a 10 m drop."
* **Wrong Output:** `"course": [{"piece": "ramp", "angle": 25, "length": 50}, ...]` (which rises rather than falls).
* **Prompt Fix:** Under `COURSE PIECES`: *“`ramp` gains elevation (start at bottom, lip at top). `slope` loses elevation (start at top, exit at bottom). If an object slides DOWN, use `slope`, never `ramp`.”*

#### 3. Dropping from a Moving Platform vs Stationary Release
* **Trigger Question:** "A drone moving horizontally at 12 m/s drops a package."
* **Wrong Output:** `"launch": {"speed": 0}` inside a stationary frame, or missing `moves` on the carrier, losing horizontal momentum.
* **Prompt Fix:** Under `THINGS`: *“If an object is dropped/released from a moving body, define the carrier with `moves`, and the carried object with `"start": {"in": "<carrier_id>"}` and NO `launch` block.”*

#### 4. Conflating Link Springs and Course Springs
* **Trigger Question:** "A block slides down a ramp into a spring of stiffness 300 N/m."
* **Wrong Output:** Declaring `piece: "spring"` in `course` AND declaring `"links": [{"is": "spring"}]`, causing conflicting anchor references (`spring.floor` vs `links`).
* **Prompt Fix:** Specify: *“A bumper/buffer fixed to ground/wall is ONLY a course piece: `{"piece": "spring", "k": ...}`. Use `"links"` ONLY for suspended pendulums, cords, or masses tied between two bodies.”*

#### 5. Angle Reference Mismatch for Launches off Slopes
* **Trigger Question:** "A projectile is fired at 30° to an inclined plane of 20°."
* **Wrong Output:** `"launch": {"angle": 30}` (interpreted by physics engine as horizontal +30°, actual trajectory is 50° to horizontal).
* **Prompt Fix:** Under `launch.angle`: *“Always specify `angle` relative to the HORIZONTAL. If the problem states 'at $\alpha$ to the incline $\beta$', write `"angle": alpha + beta` if ascending, or state `"relative_to": "surface"`.”*

#### 6. Inventing Default Mass Values
* **Trigger Question:** "A stone is thrown horizontally at 15 m/s from a 30 m cliff. Find range."
* **Wrong Output:** `"things": [{"id": "stone", "mass": 1, ...}]` (inventing `1` or `1200` as in Example 6).
* **Prompt Fix:** Under `RULES`: *“Do NOT populate `"mass"` unless explicitly stated. Kinetic equations without mass must receive an undefined `"mass"` field.”* (Remove bad example in prompt where car defaults to 1200 kg).

#### 7. Missing Two-Body Collisions / Independent Coordinate Origins
* **Trigger Question:** "Car A moves right at 10 m/s from the origin. Car B starts 100 m ahead moving left at 5 m/s. When do they collide?"
* **Wrong Output:** Both started at `"ground.start"`, or ignoring Car B's absolute coordinate.
* **Prompt Fix:** Under `start.at`: *“Add offset parameter: `{"at": "ground.start", "offset": <metres>}` to locate objects along 1D/2D pieces.”*

#### 8. Forcing Connected Particle Dynamics into Kinematic Courses
* **Trigger Question:** "A 5 kg mass on a rough table is pulled by a 20 N force at 30 degrees."
* **Wrong Output:** Inventing a kinematic trajectory or omitting the pulling force entirely to force a scene.
* **Prompt Fix:** Under `outside`: *“Any question requiring unresolved external force vectors ($F \cos\theta$), normal reactions, or free-body equilibrium MUST output `"outside": {"kind": "forces"}`.”*

#### 9. Misidentifying Target of "Distance" Ask
* **Trigger Question:** "A ball drops from a 20 m tower. A runner 15 m away runs to catch it. How far did the runner run?"
* **Wrong Output:** `{"q": "distance", "thing": "ball"}` instead of referencing the runner.
* **Prompt Fix:** Under `ASKS`: *“Set `"thing"` to the specific body whose displacement is requested. If displacement is relative to another entity, explicitly provide `"from": "<other_thing_id>"`.”*

#### 10. Failure to Detect Implicit "Outside" via Over-Simplification
* **Trigger Question:** "A cylinder rolls without slipping down a 30° slope. Find acceleration."
* **Wrong Output:** Modeling it as a point-mass sliding down a smooth slope.
* **Prompt Fix:** Add to outside triggers: *“Rotational dynamics / rolling without slipping (moment of inertia) $\rightarrow$ `"outside": {"kind": "rotational"}`.”*

#### 11. Silent Loss of Negative Vertical Launch Angles
* **Trigger Question:** "A pebble is thrown downwards at 4 m/s at 20 degrees below the horizontal from a bridge."
* **Wrong Output:** `"launch": {"speed": 4, "angle": 20}` (losing the downward pitch).
* **Prompt Fix:** Under `launch`: *“Angles below horizontal MUST be negative numbers: `"angle": -20`.”*

#### 12. Multiple Stages Truncated by Rigid Schema
* **Trigger Question:** "A car accelerates from rest at 2 m/s² for 5 s, cruises for 10 s, then brakes to rest in 4 s."
* **Wrong Output:** Only specifying initial launch or single `"moves"` block.
* **Prompt Fix:** Under `story`: *“For multi-phase 1D vehicle kinematics, chain `"drive"` blocks sequentially inside `"story"`: `[{"do": "drive", "accel": 2, "until": {"time": 5}}, ...]`.”*

---

### 2. Schema Deficiencies for Common A-Level Situations

1. **Non-aligned Applied Forces on Surfaces**
   * *Example:* "A sled is pulled along snow by a rope angled at 35° with tension 50 N."
   * *Addition:* Add `applied_forces` to `things`:
     ```json
     "forces": [{"type": "tension|push", "mag": 50, "angle": 35}]
     ```

2. **Connected Masses / Light Inextensible Strings Over Edges**
   * *Example:* "Block A on a horizontal table is attached via a string passing over a smooth pulley at the edge to hanging mass B."
   * *Addition:* Add `system` link type:
     ```json
     "links": [{"id": "string1", "type": "coupled", "over": "cliff.edge", "connects": ["blockA", "massB"]}]
     ```

3. **Restitution / Bouncing on Course Surfaces**
   * *Example:* "A ball is dropped from 5 m and bounces repeatedly on a concrete floor with $e = 0.75$."
   * *Addition:* Add `e` property to `COURSE PIECES` and a bounce ask:
     ```json
     {"piece": "ground", "e": 0.75}
     ```

4. **Point-to-Point 1D Displacement / Non-Zero Coordinate Start**
   * *Example:* "Two runners start 40 m apart running towards each other."
   * *Addition:* Add coordinate offset to `start`:
     ```json
     "start": {"at": "ground.start", "offset_x": 40}
     ```

5. **Rolling vs Sliding Friction Flag**
   * *Example:* "A sphere rolls down a 30° slope without slipping."
   * *Addition:* Add `motion_type` under `things`:
     ```json
     "motion_type": "point_mass|rolling_sphere|rolling_cylinder"
     ```

---

### 3. Ambiguities & 3 New Worked Examples

#### Ambiguity Rewrites
* **Ambiguity 1:** `"cliff: a high flat top ending at an edge..."` vs `"drop: a sheer drop of this height (no top of its own)..."`
  * *Correction:* "Use `cliff` only when the object starts on, or traverses across, the flat top surface before the drop. Use `drop` when connecting the end of an elevated course piece (e.g., `ramp` or `slope`) vertically downward to the next piece."
* **Ambiguity 2:** `"story: the stages, ONLY when the obvious ones are not enough."`
  * *Correction:* "The engine only assumes default single-stage behaviors (free fall, ballistic trajectory, or continuous uniform sliding on the starting piece). If an object changes surface, hits a bumper, stops, or transitions from being carried to autonomous motion, you MUST write every stage explicitly in `story`."

#### Three Worked Examples

##### Example 1: Downward Projectile Launch into Water from Moving Carrier
* **Question:** A helicopter moves horizontally at 25 m/s at an altitude of 80 m. A flare is fired downwards at 10 m/s at an angle of 30° below the horizontal backwards relative to the helicopter. Find the horizontal distance from the firing point to where it hits the sea.
```json
{
  "restate": "A helicopter flies horizontally at 25 m/s, 80 m above sea level. A flare is fired relative to the helicopter at 10 m/s backwards and 30° below the horizontal. It enters free fall under gravity until reaching the sea. Find horizontal displacement from release point.",
  "scene": {
    "course": [
      {"piece": "water", "id": "sea"}
    ],
    "things": [
      {
        "id": "heli",
        "is": "helicopter",
        "start": {"air": 80},
        "moves": {"speed": 25, "dir": "forward"}
      },
      {
        "id": "flare",
        "is": "flare",
        "start": {"in": "heli"},
        "launch": {"speed": 10, "angle": -30, "dir": "back"},
        "story": [
          {"do": "release"},
          {"do": "fly", "until": "lands"}
        ]
      }
    ],
    "asks": [
      {"q": "distance", "thing": "flare", "along": "ground", "from": "start"}
    ]
  }
}
```

##### Example 2: Multi-Stage Incline, Free Flight, and Sloped Landing
* **Question:** A 500 g model car starts from rest at the top of a smooth 3 m long slope angled at 20° to horizontal. At the bottom of the slope, it drives off a vertical 1.5 m drop and lands on a sand track (mu = 0.6). Find the car's speed immediately before impact with the sand.
```json
{
  "restate": "A 0.5 kg car slides down a 3 m smooth slope angled at 20°, falls off a 1.5 m vertical drop, flies ballistically, and lands on ground. Find speed just before landing.",
  "scene": {
    "course": [
      {"piece": "slope", "id": "slope1", "angle": 20, "length": 3, "mu": 0},
      {"piece": "drop", "id": "drop1", "height": 1.5},
      {"piece": "ground", "id": "sand", "mu": 0.6}
    ],
    "things": [
      {
        "id": "car",
        "is": "car",
        "mass": 0.5,
        "start": {"at": "slope1.top"},
        "story": [
          {"do": "slide", "on": "slope1"},
          {"do": "fly", "until": "lands"}
        ]
      }
    ],
    "asks": [
      {"q": "speed", "thing": "car", "at": "lands"}
    ]
  }
}
```

##### Example 3: Horizontal 1D Interception with Unknown Initial Distance ("?")
* **Question:** An arrow is shot horizontally at 60 m/s from a 1.8 m platform towards an apple on the ground. A gust of wind is ignored. The arrow hits the ground after travelling some distance. If it takes 0.606 s to hit the ground, what was the initial height?
```json
{
  "restate": "An arrow is fired horizontally at 60 m/s from an unknown height platform. It hits the ground after 0.606 seconds. The time fixes the unknown initial height.",
  "scene": {
    "course": [
      {"piece": "cliff", "id": "platform", "height": "?"},
      {"piece": "ground", "id": "target_area"}
    ],
    "things": [
      {
        "id": "arrow",
        "is": "arrow",
        "start": {"at": "platform.edge"},
        "launch": {"speed": 60, "angle": 0}
      }
    ],
    "given": [
      {"thing": "arrow", "at": "lands", "time": 0.606}
    ],
    "asks": [
      {"q": "height", "thing": "platform"}
    ]
  }
}
```

---

### 4. Evaluation of the 18 Test Questions

1. **Pass.** Converts 40 mph to 17.88 m/s. Bus has `moves`, phone starts `in: bus`, `launch: {speed: 5, dir: "back"}`.
2. **Fail.** Outside prompt domain. Involves dynamic resolution of external forces (parallel rope tension, normal reaction, friction coefficient). Must output `"outside": {"kind": "forces"}`.
3. **Fail.** Connected particles over a pulley with non-trivial masses. Must output `"outside": {"kind": "pulley"}`.
4. **Pass.** Course: `slope` (angle: 40, length: 5), `drop` (height: 8), `ground`. Snowball starts at `slope.top`.
5. **Fail.** 1D horizontal damped harmonic motion / non-instantaneous spring work with friction. Not expressible via current kinematic `spring` piece without dynamic force balance. Must output `"outside": {"kind": "forces"}`.
6. **Fail.** "Funnel" piece does not exist in the schema. Non-linear geometry. Must output `"outside": {"kind": "other", "why": "unsupported geometry: funnel"}`.
7. **Fail.** Malformed distractor/nonsense input ("bike with a 30 kg price tag", rolling up stairs). Schema lacks staircase geometry. Must reject with `"outside": {"kind": "other"}`.
8. **Fail.** Accelerating non-inertial reference frame for platform + relative landing calculation. Schema `moves` handles uniform speed or constant vehicle velocity, but platform has moving launch/landing boundary conditions not tied to an anchor.
9. **Fail.** "Passes over a small bump" is undefined geometrically in the course DSL. If bump is ignored, course lacks `hill` transition directly to horizontal launch without an explicit `ramp` or `cliff`.
10. **Fail.** Vertical impact onto a spring/trampoline where depress distance requires energy balance equation ($mg(h+x) = \frac{1}{2}kx^2$). Schema `piece: spring` only allows horizontal wall buffers.
11. **Fail.** Inelastic impact onto a moving surface involving impulse, friction, and shear velocity changes. Must output `"outside": {"kind": "collision-only"}`.
12. **Pass.** Course: `slope` (angle: 25, length: 15), `spring` (gap: 0). Story handles slide $\rightarrow$ spring compression $\rightarrow$ rebound.
13. **Fail.** Underspecified height. Prompt states: "Never invent a number the question does not give." Height is missing entirely and cannot be resolved without a `?` anchor or given fall time.
14. **Pass.** Course: `ramp` (angle: 45), `ground`. Skateboarder starts at `ramp.lip`, `launch: {speed: 10, angle: 45}`.
15. **Pass.** Matches Example 5 in the prompt exactly. Course: `slope` (angle: 30, length: 5, mu: 0.2), `spring` (gap: 2, k: 500).
16. **Pass.** Course: `cliff` (height: 0.9, is: "table"), `ground`. Ball starts at edge, launch speed 3. Engine evaluates range vs 1.2 m.
17. **Pass.** Course: `slope` (angle: 25, length: 8), `drop` (height: 2), `water`. Penguin slides, launches off drop, splashes in water.
18. **Fail.** Two independent active bodies with spatial offsets (tourist starting 20 m away, target catch height 1.8 m). Schema lacks explicit initial coordinate offset for moving catchers.
