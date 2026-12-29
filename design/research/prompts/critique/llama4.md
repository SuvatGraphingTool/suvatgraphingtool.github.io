# @cf/meta/llama-4-scout-17b-16e-instruct on the reader prompt

I'll provide a harsh review of the prompt.

**12 likely ways a model following it will produce a WRONG scene:**

1. **Wrong frame of reference**: Student question: "A car is moving at 20 m/s. A ball is thrown at 10 m/s relative to the car." Model wrongly writes: `{"things": [{"id": "car", "is": "car", "moves": {"speed": 20}}, {"id": "ball", "is": "ball", "launch": {"speed": 10}}]}`. Fix: Add "relative to" clarification.
2. **Wrong stage order**: Student question: "A block slides down a ramp, then up a slope." Model wrongly writes: `{"course": [{"piece": "slope", ...}, {"piece": "ramp", ...}]}`. Fix: Ensure correct order of course pieces.
3. **Wrong sign of an angle**: Student question: "A force acts at -30° to the horizontal." Model wrongly writes: `{"links": [{"id": "force", ... "angle": 30}]}`. Fix: Use correct sign for angle.
4. **Invented numbers**: Student question: "A ball is thrown with unknown speed." Model wrongly writes: `{"things": [{"id": "ball", "is": "ball", "launch": {"speed": 10}}]}`. Fix: Leave out unknown numbers.
5. **Misread "relative to"**: Student question: "A velocity is 5 m/s relative to the ground." Model wrongly writes: `{"things": [{"id": "thing", "is": "thing", "moves": {"speed": 5}}]}`. Fix: Clarify reference frame.
6. **Wrong piece**: Student question: "A block slides down a hill." Model wrongly writes: `{"course": [{"piece": "slope", ...}]}`. Fix: Use correct course piece (e.g., "hill" instead of "slope").
7. **Missed units**: Student question: "A length is 5 cm." Model wrongly writes: `{"course": [{"piece": "ramp", "length": 5}]}`. Fix: Convert units (e.g., 0.05 m).
8. **Wrong ask**: Student question: "Find the time it takes for a ball to travel 10 m." Model wrongly writes: `{"asks": [{"q": "distance", ...}]}`. Fix: Use correct ask (e.g., "time" instead of "distance").
9. **Outside the schema**: Student question: "A pulley system with multiple masses." Model wrongly writes: `{"scene": {...}}` instead of `{"outside": {"kind": "pulley", ...}}`. Fix: Use correct outside schema.
10. **Wrong link**: Student question: "A spring connects two blocks." Model wrongly writes: `{"links": [{"id": "spring", ... "holds": ["block1"]}]}`. Fix: Use correct link (e.g., "holds": ["block1", "block2"]).
11. **Missing story**: Student question: "A block is released from rest, then slides down a ramp." Model wrongly writes: `{"things": [{"id": "block", ...}]}`. Fix: Add story stages.
12. **Incorrect given**: Student question: "A number is unknown, but another number is given." Model wrongly writes: `{"given": [{"thing": "thing", ...}]}`. Fix: Use correct given facts.

**Schema limitations and proposed additions:**

1. **Pulleys**: Add a "pulley" piece and a "connected" link type.
2. **Circular motion**: Add a "circle" piece and a " centripetal" force type.
3. **Moments**: Add a "moment" ask type.

**Ambiguous instructions and proposed rewrites:**

1. **Clarify "relative to"**: Rewrite: "When describing motion, specify the reference frame for velocities and accelerations."
2. **Specify angle signs**: Rewrite: "Angles are measured from the horizontal, positive counterclockwise."

**Worked examples:**

1. Student question: "A car travels 10 m at 20 m/s. What is its time?" 
Model reply: `{"restate": "A car travels 10 m at 20 m/s.", "scene": {"course": [{"piece": "ground"}], "things": [{"id": "car", "is": "car", "moves": {"speed": 20}}], "asks": [{"q": "time", "thing": "car"}]}}`
2. Student question: "A block slides down a 30° ramp with μ = 0.2. What is its acceleration?" 
Model reply: `{"restate": "A block slides down a 30° ramp with μ = 0.2.", "scene": {"course": [{"piece": "ramp", "angle": 30, "mu": 0.2}], "things": [{"id": "block", "is": "block"}], "asks": [{"q": "acceleration", "thing": "block"}]}}`
3. Student question: "A ball is thrown at 10 m/s at 45° to the horizontal. What is its range?" 
Model reply: `{"restate": "A ball is thrown at 10 m/s at 45° to the horizontal.", "scene": {"course": [{"piece": "ground"}], "things": [{"id": "ball", "is": "ball", "launch": {"speed": 10, "angle": 45}}], "asks": [{"q": "range", "thing": "ball"}]}}`

**Test questions that would fail and why:**

1. **yo so my mate lobs a phone out the bus window lol how far does it go if the bus is doing 40 mph and he throws it at 5 m/s backwards?**: Fails due to incorrect frame of reference and unit conversion.
2. **A block of mass 4 kg is pulled up a rough 30-degree incline by a parallel rope with tension 30 N. If mu = 0.25, what is its velocity after 2 seconds starting from rest?**: Fails due to missing story stages and incorrect force application.
...

Please provide the student question you'd like me to attempt. I'll respond with a JSON scene.
