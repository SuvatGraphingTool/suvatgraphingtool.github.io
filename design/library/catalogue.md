# The past-paper catalogue

The working record behind the **Past-paper library** on the home screen. Every
A-level SUVAT question looked at is here: where it was set, what it asks in our
own words, and what became of it. **No question text is stored here or anywhere
in the repo.** Papers are copyrighted, so an entry is a reference, a link, a
paraphrase written for this file and the numbers the paper gives.

The library holds **new scenarios only**. A question one of the original twelve
can already do is marked *covered* here and never appears on screen. A question
that needs a new object, motion or set-up becomes an iteration: a scenario of its
own, with its own engine, stage, graphs and working, built from reusable pieces
(see [`../components.md`](../components.md)).

## Status

| status | meaning |
|---|---|
| **built** | a library scenario was made for it; its section below says how and why |
| **covered** | one of the original twelve can already do it. Catalogue only — never on screen |
| **candidate** | found by the 28 October sweep as something the twelve cannot do. Re-checked before it is built |
| **out** | it needs a topic outside constant-acceleration SUVAT. The reason is given |

Scope: anything constant-acceleration SUVAT can solve — projectiles, vertical
motion, straight-line motion, vectors in **i** and **j**, travel graphs, and two
objects meeting or overtaking. Forces and F = ma, friction, connected particles,
momentum, variable acceleration and energy are out.

## Questions

The first 84 rows come from the 28 October sweep, read in their own PDFs with
answers from the published mark schemes. Their statuses were re-assessed for
this library: *covered* names the one of the twelve that does it.

| # | board | paper | session | Q | link | paraphrase (our words, the paper's numbers) | g | status |
|---|---|---|---|---|---|---|---|---|
| 1 | AQA | MM1B (legacy M1) | Jun 2014 | 1 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-AQA/June%202014%20QP%20-%20M1%20AQA.PDF) | Car at 14 m/s accelerates 0.8 m/s² for 12 s; find final speed, distance (then a force part) | 9.8 | **covered** by `road` |
| 2 | AQA | MM1B | Jun 2014 | 6 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-AQA/June%202014%20QP%20-%20M1%20AQA.PDF) | Bullet fired 2° above horizontal at target 420 m away, hits after 1.8 s; find V and drop below centre | 9.8 | **covered**: arc, but the target is reached at a stated time, not on landing: needs a "where is it at t" readout |
| 3 | AQA | MM1B | Jun 2014 | 7 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-AQA/June%202014%20QP%20-%20M1%20AQA.PDF) | Two particles with different constant accelerations start apart; show they collide, find where | – | **built**: `do-they-collide` (A at 20i + 20j after 10 s; collide at t = 14, at 16.8i + 28j) |
| 4 | AQA | MM1B | Jun 2012 | 3 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-AQA/June%202012%20QP%20-%20M1%20AQA.pdf) | Car braking from 20 m/s, at 10 m/s after 75 m; find a, stopping time (then force parts) | 9.8 | **covered** by `road` |
| 5 | AQA | MM1B | Jun 2012 | 7 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-AQA/June%202012%20QP%20-%20M1%20AQA.pdf) | a = 0.1i−0.2j from origin with u = −i+3j; when due east; speed when heading south-east | – | **built**: `vectors-ij` (due east at 30 s; south-east at 20 s, 1.41 m s⁻¹) |
| 6 | AQA | MM1B | Jun 2012 | 8 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-AQA/June%202012%20QP%20-%20M1%20AQA.pdf) | 22.4 m/s launch, apex after 2 s; angle, max height, range, time above 5 m, min speed | 9.8 | **covered**: time-above, once θ is worked from the 2 s to the top (sin θ = 0.875); no box takes a time to the top |
| 7 | AQA | MM1B | Jan 2013 | 1 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-AQA/January%202013%20QP%20-%20M1%20AQA.PDF) | Decelerate 20→12 m/s over 640 m, then accelerate 1820 m in 70 s; times, a, final speed, average speed | – | **built**: `stage-by-stage` (40 s; −0.2; 0.4; 40 m s⁻¹; 22.4 m s⁻¹) |
| 8 | AQA | MM1B | Jan 2013 | 7 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-AQA/January%202013%20QP%20-%20M1%20AQA.PDF) | Starts at 13.6i, u = 6i+2.4j, a = −0.8i+0.1j; distance from O when moving north-west | – | **built**: `vectors-ij` (north-west at 12 s, 45.6 m from O) |
| 9 | AQA | MM1B | Jan 2013 | 8 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-AQA/January%202013%20QP%20-%20M1%20AQA.PDF) | Golf ball hits a wall 38.4 m away at 3 m height after 2.4 s; find V and angle | 9.8 | **built**: `over-the-wall` (uₓ = 16, V = 20.6, α = 39.1°) |
| 10 | AQA | 7357/2 | Jun 2018 | 16 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/AQA/Paper-2/QP/June%202018%20QP.pdf) | 35° launch lands 10 m below start; 1.5 s to apex; find u and flight time | 9.81 | **built**: `from-a-height`, with the time to the top (u = 25.6, 3.57 s) |
| 11 | AQA | 7357/2 | Jun 2019 | 13 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/AQA/Paper-2/QP/June%202019%20QP.pdf) | Dropped from h; show v = √(2gh); h = 18 m but measured v = 20, so is the sensor faulty? | 9.8 | **covered** by `dropped` |
| 12 | AQA | 7357/2 | Jun 2022 | 12 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/AQA/Paper-2/QP/June%202022%20QP.pdf) | MCQ: speed u becomes 4u in 5 s; a in terms of u | – | **covered**: multiple choice in terms of u, no numbers to type |
| 13 | AQA | 7357/2 | Jun 2022 | 13 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/AQA/Paper-2/QP/June%202022%20QP.pdf) | 7 m/s at θ; show h = 2.5 sin²θ; max h for θ ≤ 60° | 9.8 | **covered**: symbolic in θ; arc shows any one θ |
| 14 | AQA | 7357/2 | Jun 2023 | 13 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/AQA/Paper-2/QP/June%202023%20QP.pdf) | Falling ball passes M at u and N at 3u; time M to N; bound on height of M | g | **built**: `past-two-marks` (2u⁄g; MN = 4u²⁄g) |
| 15 | AQA | 7357/2 | Jun 2023 | 20 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/AQA/Paper-2/QP/June%202023%20QP.pdf) | Ball thrown from 1.8 m at 14 m/s, 60°; dog starts 0.2 s later from rest, catches it at 0.3 m; find dog's acceleration | 9.8 | **built**: `catch-it` (caught at 2.59 s, 18.15 m out; a = 6.34) |
| 16 | Edexcel | 6677/01 M1 | Jan 2012 | 5 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/January%202012%20QP.pdf) | Stone up and back in 3 4/7 s; find u, max height, time at least 6.6 m above A | 9.8 | **covered** by `time-above` |
| 17 | Edexcel | 6677/01 M1 | Jan 2012 | 6 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/January%202012%20QP.pdf) | 885 m trip: accelerate over T/3 s to 15 m/s, steady T s, brake at 2.5 m/s²; find T, a | – | **built**: `journey-stages` (T = 48, a = 0.9375) |
| 18 | Edexcel | 6677/01 M1 | Jan 2012 | 7 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/January%202012%20QP.pdf) | Two boats at constant velocity; when is P due west of Q, and how far apart then | – | **built**: `two-in-a-plane` (t = 1.25 h, 13.5 km apart) |
| 19 | Edexcel | 6677/01 M1 | Jun 2013 | 4 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/June%202013%20QP.pdf) | Passes A at u, B 10 s later at 34 m/s, AB = 240 m; find u, time to midpoint | – | **covered** by `road` |
| 20 | Edexcel | 6677/01 M1 | Jun 2013 | 5 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/June%202013%20QP.pdf) | Car between lights 2145 m, 120 s; motorbike leaves 10 s later, passes car at 990 m | – | **built**: `journey-stages` does the car (T = 75); `two-on-a-road` the motorbike (50 s, a = 0.792) |
| 21 | Edexcel | 6677/01 M1 | Jun 2015 | 2 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/June%202015%20QP.pdf) | Stone up at 19.6 m/s; max height; time above 14.7 m | 9.8 | **covered** by `time-above` |
| 22 | Edexcel | 6677/01 M1 | Jun 2015 | 7 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/June%202015%20QP.pdf) | Train: accelerate 0.5, steady V, decelerate 0.25; 5 min, 6.3 km; find V (V < 50) | – | **built**: `journey-stages` (V = 30, V = 70 rejected) |
| 23 | Edexcel | 6677/01 M1 | Jun 2017 | 6 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/June%202017%20QP.pdf) | Cyclist passes A, 5 s later B at 10 m/s, AB = 40 m; find a, time to midpoint | – | **covered** by `road` |
| 24 | Edexcel | 6677/01 M1 | Jun 2017 | 7 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/June%202017%20QP.pdf) | Two ships at constant velocity; bearing; times when 10 km apart | – | **built**: `two-in-a-plane` (bearing 103°; t = 0 and 0.32 h) |
| 25 | Edexcel | 9MA0/03 | Jun 2018 | 8 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/Edexcel/Paper-3/QP/June%202018%20QP.pdf) | Constant a found from two positions; at A the acceleration switches; time until moving north-east | – | **built**: `two-moments` (a = 1.5i − 2j, 2.5 m s⁻²; north-east 2.5 s after A) |
| 26 | Edexcel | 9MA0/03 | Jun 2018 | 10 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/Edexcel/Paper-3/QP/June%202018%20QP.pdf) | Ball thrown from 2 m, apex 3 m, hits target 20 m away at 0.75 m; find angle, time | 9.8 | **built**: `over-the-wall` (α = 14.0°, 1.13 s to T) |
| 27 | Edexcel | 9MA0/32 | Oct 2020 | 2 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/Edexcel/Paper-3/QP/October%202020%20QP%20(Mech).pdf) | a = 4i−5j, u = −2i+2j from O; velocity at t = 2; when it passes (λ, −4.5) | – | **built**: `vectors-ij` (v = 6i − 8j; λ = 2.88) |
| 28 | Edexcel | 9MA0/32 | Oct 2020 | 5 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/Edexcel/Paper-3/QP/October%202020%20QP%20(Mech).pdf) | From a 25 m cliff at 45°, lands 100 m out; show U = 28; greatest height | 9.8 | **built**: `from-a-height` (a setting scene: the cliff over the sea; U = 28, greatest height 45 m) |
| 29 | Edexcel | 9MA0/32 | Jun 2022 | 5 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/Edexcel/Paper-3/QP/June%202022%20QP%20(Mech).pdf) | Golf ball range 120 m, max height 10 m; show U² sin α cos α = 588 and U² = 1960 | 9.8 | **covered**: arc, but range and greatest height are given and neither is a box |
| 30 | Edexcel | 9MA0/32 | Jun 2023 | 1 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/Edexcel/Paper-3/QP/June%202023%20QP%20(Mech).pdf) | From rest at 3.2 m/s² for 5 s; speed and distance | – | **covered** by `road` |
| 31 | Edexcel | 9MA0/32 | Jun 2023 | 4 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/Edexcel/Paper-3/QP/June%202023%20QP%20(Mech).pdf) | a = 2.4i+j, passes A then B 5 s later; when it reaches C(4, c) | – | **built**: `vectors-ij` (speed at B 4.47 m s⁻¹; it passes x = 4 at t = 10 s, where c = 10) |
| 32 | Edexcel | 9MA0/32 | Jun 2023 | 5 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/Edexcel/Paper-3/QP/June%202023%20QP%20(Mech).pdf) | 28 m/s from ground through a point 40 m across and 20 m up; two angles; greatest possible height | 9.8 | **built**: `over-the-wall` (tan α = 1 or 3; greatest height 36 m) |
| 33 | Edexcel | 8MA0/02 (AS) | Jun 2018 | 6 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/Edexcel/AS-Paper-2/QP/June%202018%20QP.pdf) | Ball leaves hand 2 m up at 9 m/s upward; time to hit ground | 10 | **covered** by `up` |
| 34 | Edexcel | 8MA0/02 (AS) | Jun 2018 | 7 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/Edexcel/AS-Paper-2/QP/June%202018%20QP.pdf) | Train: 0.3 m/s² for 80 s, steady, −0.5 m/s²; total 4800 m; total time | – | **built**: `journey-stages` (264 s) |
| 35 | Edexcel | 8MA0/22 (AS) | Jun 2019 | 1 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/Edexcel/AS-Paper-2/QP/June%202019%20QP%20(Mech).pdf) | Parachutist: free fall 3 s, then −12 m/s² for 2 s, then steady to ground; 550 m; find T | 10 | **built**: `parachute-stages` (30 and 6 m s⁻¹; 78.2 s steady; T = 83.2 s) |
| 36 | Edexcel | 8MA0/22 (AS) | Jun 2022 | 1 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/Edexcel/AS-Paper-2/QP/June%202022%20QP%20(Mech).pdf) | Thrown up from 1.8 m, lands at 10 m/s; find U and T | 10 | **covered** by `up` |
| 37 | Edexcel | 8MA0/22 (AS) | Jun 2022 | 2 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/Edexcel/AS-Paper-2/QP/June%202022%20QP%20(Mech).pdf) | Train max 25 m/s, braking time 4× accelerating time, 700 s, 15 km; speed at t = 572 | – | **built**: `journey-stages` (t = 40 s, a = 0.625, 20 m/s at 572 s) |
| 38 | Edexcel | 8MA0/22 (AS) | Jun 2023 | 1 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/Edexcel/AS-Paper-2/QP/June%202023%20QP%20(Mech).pdf) | Two children race and finish together at 27.5 s; race length; Sam's top speed X | – | **built**: `two-on-a-road` (X = 3.92) |
| 39 | Edexcel | 8MA0/22 (AS) | Jun 2023 | 2 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/Edexcel/AS-Paper-2/QP/June%202023%20QP%20(Mech).pdf) | Up at 39.2 m/s, hits ground 10 s later; height of O; time with speed ≤ 24.5 | 9.8 | **covered** by `up` |
| 40 | Edexcel | IAL WME01 | Jan 2019 | 2 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/Edexcel-IAL/Mechanics/M1/QP/January%202019%20QP.pdf) | Two birds leave nests; B is south-west of A at t = 4; find B's speed | – | **built**: `two-in-a-plane` (bearing 319°; p = −0.5, B at 1.12 m s⁻¹) |
| 41 | Edexcel | IAL WME01 | Jan 2019 | 6 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/Edexcel-IAL/Mechanics/M1/QP/January%202019%20QP.pdf) | Train 270 s, 4.5 km, accelerates 60 s, brakes 30 s; V; halfway time; times at V/4 | – | **built**: `journey-stages` (V = 20, 142.5 s, 15 s and 262.5 s) |
| 42 | Edexcel | IAL WME01 | Oct 2021 | 3 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/Edexcel-IAL/Mechanics/M1/QP/October%202021%20QP.pdf) | Car at 25 m/s, sign 48 m ahead; three braking models, one with a 0.2 s reaction delay | – | **built**: `three-models` (7 m s⁻¹; 2.77 s; 2.58 s) |
| 43 | Edexcel | IAL WME01 | Oct 2021 | 6 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/Edexcel-IAL/Mechanics/M1/QP/October%202021%20QP.pdf) | Ball up from A above ground; v-t graph zero at 2.5 s; lands at 7 s; speed and height | 9.8 | **built**: `from-a-height`, the time to the top and the time to land (u = 24.5, h = 68.6 m) |
| 44 | Edexcel | IAL WME01 | Oct 2021 | 8 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/Edexcel-IAL/Mechanics/M1/QP/October%202021%20QP.pdf) | Ship leaves port at 7:00; lighthouse due east at 8:48, north-east at 9:00; find it | – | **built**: `two-in-a-plane` (v = 10i − 5j; lighthouse 19i; due south at 19i − 1.5j) |
| 45 | Edexcel | IAL WME01 | Jun 2022 | 2 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/Edexcel-IAL/Mechanics/M1/QP/June%202022%20QP.pdf) | Passes P, Q 10 s later at 28 m/s, PQ = 220; a; distance in the 5th second | – | **covered** by `road` |
| 46 | Edexcel | IAL WME01 | Jun 2022 | 6 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/Edexcel-IAL/Mechanics/M1/QP/June%202022%20QP.pdf) | Velocity known at t = 1 and t = 4; speed at t = 3.5 | – | **built**: `two-moments` (a = 2i − 4j; v = 4i − 6j; 7.21 m s⁻¹) |
| 47 | Edexcel | IAL WME01 | Jun 2022 | 7 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/Edexcel-IAL/Mechanics/M1/QP/June%202022%20QP.pdf) | 100 m race, finish together; Ajaz's time; Beth's T; difference in finishing speed | – | **built**: `two-on-a-road` (27.5 s, T = 3.915, speeds differ by 0.085) |
| 48 | OCR A | H240/03 | Jun 2019 | 7 | [paper](https://www.ocr.org.uk/Images/621201-question-paper-pure-mathematics-and-mechanics.pdf) | Cyclist from rest at 1.5 m/s² for 4 s, then steady; distance in 10 s | – | **built**: `stage-by-stage` (12 + 36 = 48 m) |
| 49 | OCR A | H240/03 | Jun 2019 | 8 | [paper](https://www.ocr.org.uk/Images/621201-question-paper-pure-mathematics-and-mechanics.pdf) | Flight 2.4 s, horizontal velocity 5d/3, just clears a wall at d; speed 16 over the wall | 9.8 | **built** → `in-the-air-over-a-wall` |
| 50 | OCR A | H240/03 | Jun 2022 | 9 | [paper](https://www.ocr.org.uk/Images/676849-question-paper-pure-mathematics-and-mechanics.pdf) | A overtakes B (12 m/s) at 20 m/s, slows to 8 m/s over 30 s; when B re-overtakes | – | **built**: `two-on-a-road` (B overtakes at t = 45 s) |
| 51 | OCR A | H240/03 | Jun 2022 | 13 | [paper](https://www.ocr.org.uk/Images/676849-question-paper-pure-mathematics-and-mechanics.pdf) | Just clears a wall of height a/2 at x = a, lands at 4a; angle; a from a speed of 54.6 m/s; max height | 9.8 | **built**: `wall-in-a-letter` (tan θ = 2/3, 33.7°; a = 70.2; H = 2a/3 = 46.8 m) |
| 52 | OCR A | H240/03 | Jun 2023 | 8 | [paper](https://www.ocr.org.uk/Images/703870-question-paper-pure-mathematics-and-mechanics.pdf) | a = 3i−2j, v = 6i at t = 4; speed at t = 0 | – | **built**: `vectors-ij` (u = −6i + 8j, speed 10) |
| 53 | OCR A | H240/03 | Jun 2023 | 12 | [paper](https://www.ocr.org.uk/Images/703870-question-paper-pure-mathematics-and-mechanics.pdf) | 39 m/s from 20 m up, sin θ = 5/13; max height; time to land (part (d) out of scope) | 10 | **covered** by `platform-angle` |
| 54 | OCR | 4728 M1 (legacy) | Jun 2011 | 4 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-OCR/June%202011%20QP%20-%20M1%20OCR.pdf) | Driver's v-t graph: car trip, then walks back to a shop, later jogs to the car; time in shop | – | **built**: `there-and-back` (2.5 and 7.5 m s⁻²; 225 m; 13 s in the shop) |
| 55 | OCR | 4728 M1 | Jun 2014 | 1 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-OCR/June%202014%20QP%20-%20M1%20OCR.pdf) | Thrown down at 3.5 from 5 m; rebounds and passes start 0.87 s later; rebound speed | 9.8 | **built** → `back-past-the-start` |
| 56 | OCR | 4728 M1 | Jun 2014 | 5 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-OCR/June%202014%20QP%20-%20M1%20OCR.pdf) | x-t graph with speed 4 or rest; show T = 1.75; velocities; distance in 10 s | – | **built**: `xt-graph` (T = 1.75; −4, 4, 4; 25 m; t = 12 after it) |
| 57 | OCR MEI | H640/01 | Jun 2018 | 9 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/OCR-MEI/Paper-1/QP/June%202018%20QP.pdf) | Thrown horizontally at 14 m/s from a 5 m window over a 2 m fence; trajectory; range of d | 9.8 | **built**: `over-the-wall` (1.01 s; y = 5 − 0.025x²; clears for d up to 10.95 m) |
| 58 | OCR MEI | H640/01 | Jun 2018 | 14 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/OCR-MEI/Paper-1/QP/June%202018%20QP.pdf) | 5 to 11.4 m/s in 4 s, uniform, then steady at 17.8; displacement in 20 s | – | **built**: `stage-by-stage` (a = 1.6; steady from t = 8; 304.8 m). Model B, (v)–(vi), is calculus: out |
| 59 | OCR MEI | H640/01 | Jun 2019 | 9 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/OCR-MEI/Paper-1/QP/June%202019%20QP.pdf) | Cannonball 100 m/s at 25°; greatest height; range | 9.8 | **covered** by `arc` |
| 60 | OCR MEI | H640/01 | Jun 2022 | 7 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/OCR-MEI/Paper-1/QP/June%202022%20QP.pdf) | Thrown from 5 m above origin with velocity (14, 7); position vector; landing distance | 9.8 | **covered**: up and off a platform, but given as velocity components (14, 7), not a speed and an angle |
| 61 | WJEC | 1300U40-1 Unit 4 | Jun 2019 | 10 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/WJEC/Unit-4/June%202019%20QP%20-%20Unit%204%20WJEC%20Maths%20A-level.pdf) | Tennis serve (30i − 1.4j) from 2.4 m over a 0.9 m net; landing speed; clearance | 9.8 | **built**: `over-the-wall` (30.8 m s⁻¹; net 12 m out, cleared by 0.156 m) |
| 62 | WJEC | 1300U40-1 Unit 4 | Jun 2022 | 10 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/WJEC/Unit-4/June%202022%20QP%20-%20Unit%204%20WJEC%20Maths%20A-level.pdf) | 35 m/s golf shot just clears a treetop (100, 20); two values of tan θ; distance short of the flag at 130 | 9.8 | **built**: `over-the-wall` (tan θ = 1 or 1.5; 5 m short of the flag) |
| 63 | CIE | 9709/41 | May/Jun 2019 | 2 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_s19_qp_41.pdf) | Up at 25 m/s from 3 m; time to top; time above 23 m; h if above h for exactly 1 s | 10 | **covered** by `time-above` |
| 64 | CIE | 9709/42 | Oct/Nov 2019 | 2 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_w19_qp_42.pdf) | Tractor v-t graph, 4 segments, starts at U; find V, then U from 375 m | – | **built**: `stage-by-stage` (V = 8 from stage 3 run back; U = 6 from the whole distance) |
| 65 | CIE | 9709/42 | Oct/Nov 2019 | 5 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_w19_qp_42.pdf) | A up at 20 m/s from ground; B dropped from 40 m 1 s later; collision height; speed difference | 10 | **built**: `pair-vertical` |
| 66 | CIE | 9709/42 | May/Jun 2021 | 6 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_s21_qp_42.pdf) | A up at 30 m/s; B dropped from 15 m above at the same instant; they coalesce; two landing times | 10 | **built**: `pair-vertical`, the collision (0.5 s, 13.75 m). What C does after coalescing is momentum: out |
| 67 | CIE | 9709/43 | May/Jun 2017 | 3 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_s17_qp_43.pdf) | Train to 25 m/s in T s, braking at twice that rate, 180 s, 3300 m; braking distance | – | **built**: `journey-stages` (T = 64, 400 m braking) |
| 68 | CIE | 9709/43 | May/Jun 2017 | 5 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_s17_qp_43.pdf) | Up at 12 m/s; a second particle from the same point 2 s later at 20 m/s; when and where they collide | 10 | **built**: `pair-vertical` |
| 69 | AQA Physics | 7408/1 | Jun 2019 | 04.3 | [paper](https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2019/june/AQA-74081-QP-JUN19.PDF) | Catapult releases a rock horizontally at 18 m/s from 7.5 m; range | 9.81 | **covered** by `platform` |
| 70 | OCR A Physics | H556/01 | Jun 2019 | 19(a) | [paper](https://pmt.physicsandmathstutor.com/download/Physics/A-level/Past-Papers/OCR-A/Paper-1/QP/June%202019%20QP.pdf) | 18 m/s, 0.50 s reaction, stops in 38 m; deceleration | – | **built**: `stage-by-stage` (9 m thinking; 29 m braking; 5.59 m s⁻²) |
| 71 | CIE Physics | 9702/22 | Oct/Nov 2018 | 1 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Physics%20(9702)/9702_w18_qp_22.pdf) | Golf ball 6.0 m/s with vertical component 4.8, apex at 0.49 s; component-time sketches; max height | 9.81 | **candidate**: component–time sketches of a projectile; the graphs show them, but the question gives a component, not a speed |
| 72 | Edexcel Physics | 9PH0/01 | Jun 2018 | 18(b) | [paper](https://pmt.physicsandmathstutor.com/download/Physics/A-level/Past-Papers/Edexcel/Paper-1/QP/June%202018%20QP.pdf) | Ball bearing rolls off a bench through two foil strips 0.50 m apart, 0.14 s; speed; is a strip 8 cm lower hit at its centre? | 9.81 | **built**: `off-the-bench` (3.57 m s⁻¹; drops 0.0961 m, so 0.0161 m below the centre) |
| 73 | Edexcel | 6677/01 M1 | Jun 2015 | 8 | [paper](see) | 4 kg on a rough incline with a pulley to a hanging 0.5 kg | 9.8 | **out**: connected particles, friction on an incline |
| 74 | Edexcel | 6677/01 M1 | Jun 2013 | 8 | — | 2m on a smooth table, 3m hanging over a pulley | 9.8 | **out**: connected particles over a pulley |
| 75 | Edexcel | 6677/01 M1 | Jan 2012 | 8 | — | 4 kg pushed up a rough 30° slope at 16 m/s; R, μ; distance after the force is removed | 9.8 | **partly**: R and μ come from the push, a forces question (out); the last part, after the push is removed, is a particle sent up a rough slope — what `up-a-rough-slope`'s engine does |
| 76 | Edexcel | 8MA0/22 (AS) | Jun 2019 | 2 | — | Pulley: 0.8 kg on a table, 0.6 kg hanging 0.4 m above the floor; a = 4.2; time to reach the pulley | 9.8 | **out**: connected particles over a pulley |
| 77 | OCR MEI | H640/01 | Jun 2019 | 16 | — | 2 kg down a 20° slope at 1.4 m/s; smooth model vs rough model | 9.8 | **out**: forces on a slope |
| 78 | OCR | 4728 M1 | Jun 2014 | 7 | — | Two tied particles projected down a 30° slope at 0.6 m/s, a = 0.9 | 9.8 | **out**: forces on a slope; only part (i) is SUVAT |
| 79 | OCR | 4728 M1 | Jun 2011 | 2 | — | Pulley, 0.45 kg and m kg, 0.36 m above a surface, a = 0.98 | 9.8 | **out**: connected particles over a pulley |
| 80 | CIE | 9709/41 | May/Jun 2019 | 6 | — | Connected particles on a smooth slope, pulley, energy method | 10 | **out**: connected particles, energy |
| 81 | CIE | 9709/42 | May/Jun 2021 | 7 | — | Piecewise acceleration a(t), no jumps in velocity | – | **out**: variable acceleration a(t), calculus |
| 82 | OCR A | H240/03 | Jun 2018 | 11 | — | v = kt + 0.03t² for 20 s, then constant 1.3 m/s² up to 25 m/s | – | **out**: variable acceleration, calculus |
| 83 | Edexcel | 9MA0/32 | Jun 2023 | 3 | — | v = (t² − 3t + 7)i + (2t² − 3)j | – | **out**: variable acceleration in i and j, calculus |
| 84 | OCR A Physics | H556/01 | Jun 2019 | 17 | — | Hollow ball falling with drag, v-t curve tangent | 9.81 | **out**: air resistance and a v–t curve |
| 85 | AQA | 7357/2 | Jun 2018 | 12 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/AQA/Paper-2/QP/June%202018%20QP.pdf) | v–t graph of straight pieces above and below the axis; greatest acceleration; when back at the start | – | **built**: `vt-graph` (3 m s⁻²; t = 8 and 14) |
| 86 | WJEC | 1300U40-1 Unit 4 | Jun 2018 | 9 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/WJEC/Unit-4/June%202018%20QP%20-%20Unit%204%20WJEC%20Maths%20A-level.pdf) | P from A, AB its range; Q from B a second later, same speed and angle; height where they collide | 9.8 | **built**: `thrown-towards` (53.0 m; 6.43 m at t = 1.75 s) |
| 87 | WJEC | 1300U40-1 Unit 4 | Jun 2023 | 8 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/WJEC/Unit-4/June%202023%20QP%20-%20Unit%204%20WJEC%20Maths%20A-level.pdf) | Kicked at 23 m/s, 18° at a wall 8 m away with a window 1.1–2.2 m up; does it strike it, does it break at 21 m/s? | 9.8 | **built**: `over-the-wall`, a wall it hits with a window (1.94 m up, 22.2 m s⁻¹: strikes it and breaks it) |
| 88 | WJEC | 2300U20-1 Unit 2 (AS) | Jun 2018 | 11 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/WJEC/Unit-2/June%202018%20QP%20-%20Unit%202%20WJEC%20Maths%20AS-level.pdf) | Steady 15 m/s for 2 min, rest at B in 12 s; reverses 2 m/s² for 8 s then slows at 1.6 to rest at C | – | **built**: `stage-by-stage` (AB = 1890 m; B to C in 18 s) |
| 89 | WJEC | 2300U20-1 Unit 2 (AS) | Jun 2019 | 8 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/WJEC/Unit-2/June%202019%20QP%20-%20Unit%202%20WJEC%20Maths%20AS-level.pdf) | Kicked up from 0.9 m to 10.9 m: u = 14; time to the ground; in an 11.5 m sports hall, does a lighter ball hit the ceiling? | 9.8 | **built**: `under-the-ceiling` (u = 14; 2.9 s; turns 0.6 m below the ceiling) |
| 90 | AQA | 7357/2 | Jun 2024 | 16 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/AQA/Paper-2/QP/June%202024%20QP.pdf) | Two apples at rest on different branches fall at the same instant; first lands at 0.5 s, second 0.1 s later; show the vertical distance between them is about 54 cm | 9.8 | **built** → `two-apples` |
| 91 | AQA | 7357/2 | Jun 2024 | 19 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/AQA/Paper-2/QP/June%202024%20QP.pdf) | A toy shoots balls up at 7 m/s: verify a 2.5 m greatest height; then between 0° and 11° from the vertical, the least greatest height k | 9.8 | **covered** by the twelve: `up` gives the 2.5 m greatest height straight up; `arc` at 79° to the horizontal (11° from the vertical) gives 2.41 m — the least, since the vertical part of 7 m s⁻¹ is smallest at the widest angle |
| 92 | OCR MEI | H640/01 | Jun 2024 | 14 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/OCR-MEI/Paper-1/QP/June%202024%20QP.pdf) | From a bridge, a ball thrown just as a runner at a steady 4 m/s passes below; caught 2.4 s later, 3.6 m below the throw; the vertical component, then the speed and angle | 9.8 | **built** → `from-the-bridge` |
| 93 | OCR MEI | H640/01 | Jun 2023 | 15 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/OCR-MEI/Paper-1/QP/June%202023%20QP.pdf) | A projectile from level ground: show the range is 2u² sin θ cos θ / g; the acute angles for which the greatest height exceeds the range | – | **built** → `higher-than-far` |
| 94 | Edexcel | IAL WME01 | Jun 2015 | 4 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/Edexcel-IAL/Mechanics/M1/QP/June%202015%20QP.pdf) | A stone dropped from h; one second later another thrown down at 19.6 m/s from the same height; both land together: h | 9.8 | **built** → `land-together` |
| 95 | CIE | 9709/42 | Oct/Nov 2020 | 5 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_w20_qp_42.pdf) | Thrown up at 40 m/s beside a building, above its roof for 4 s: h; a second from the roof at 20 m/s one second later: when level | 10 | **built** → `above-the-roof` |
| 96 | CIE | 9709/41 | May/Jun 2016 | 1 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_s16_qp_41.pdf) | A lift up from rest at 0.9 m/s² for 3 s, steady 6 s, slowing to rest in 4 s: v–t sketch, total distance | – | **built** → `the-lift` (a setting: the journey's engine in a lift shaft) |
| 97 | Edexcel | 6677/01 M1 | Jan 2008 | 2 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/January%202008%20QP.pdf) | A firework rocket from rest rises 27 m in 3 s at constant a, then burns out: a, its speed at 3 s, its height at 5 s | 9.8 | **built** → `firework-rocket` |
| 98 | Edexcel | 6677/01 M1 | Jun 2005 | 1 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/June%202005%20QP.pdf) | An aircraft from A at 2 m/s, constant a, leaves the 1.2 km runway at C 20 s later at 74 m/s: a, BC | – | **built** → `take-off` (a setting: the twelve's SUVAT on an airfield, and the runway left over) |
| 99 | AQA | MM1B | Jun 2009 | 4 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-AQA/June%202009%20QP%20-%20M1%20AQA.pdf) | A boat crosses a 16 m river flowing at 1.2 m/s straight to the point opposite in 10 s: resultant speed, speed through the water, angle to the bank | – | **built** → `across-the-river` |
| 100 | AQA | MM1B | Jun 2010 | 5 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-AQA/June%202010%20QP%20-%20M1%20AQA.pdf) | An aeroplane flies due north at 100 m/s relative to air moving due east at 30 m/s: resultant speed, bearing | – | **built** → `flying-in-a-wind` |
| 101 | AQA | MM1B | Jun 2013 | 8 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-AQA/June%202013%20QP%20-%20M1%20AQA.pdf) | A helicopter at constant height passes over a lighthouse with a given velocity and constant acceleration (i east, j north): position vector, does it pass over a rock, when; average velocity; is its size the average speed | – | **built** → `over-the-rock` |
| 102 | AQA | MM1B | Jun 2011 | 7 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-AQA/June%202011%20QP%20-%20M1%20AQA.pdf) | A helicopter hovering over a lighthouse sets off with constant acceleration: speed and bearing at a time; how long until it is a given distance from its start | – | **built** → `over-the-rock` |
| 103 | CIE | 9709/41 | May/Jun 2017 | 5 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/CIE/Paper-M1/QP/June%202017%20(v1)%20QP%20-%20M1.pdf) | Constant deceleration along ABCD, speeds 20, 12, 6 at A, B, C: ratio AB : BC; rests at D with AD = 80, find BC | – | **built** → `down-the-ice` |
| 104 | Edexcel | 6677/01 M1 | Jan 2005 | 5 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/January%202005%20QP.pdf) | A stone on ice along ABC against a 0.3 N resistance, 20 then 16 m/s over 24 m; speed at C 30 m on; show m = 0.1 kg; the wall's 2.4 N s impulse, time back to rest | – | **built** → `back-off-the-boards` |
| 105 | AQA | MM1B | Jan 2012 | 6 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-AQA/January%202012%20QP%20-%20M1%20AQA.pdf) | A cyclist freewheels down a slope, 4 to 10 m/s over 50 m: a, time; 70 kg: resultant force; the slope's angle with no resistance, then against 30 N | 9.8 | **built** → `freewheeling` |
| 106 | CIE | 9709/41 | May/Jun 2017 | 2 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/CIE/Paper-M1/QP/June%202017%20(v1)%20QP%20-%20M1.pdf) | 0.8 kg projected at 12 m/s up a rough 10° plane, μ = 0.4: the acceleration; the distance up the plane to rest | 10 | **built** → `up-a-rough-slope` |
| 117 | CIE | 9709/04 | specimen for 2017 | 2 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/CIE/Paper-M1/QP/Specimen%20QP%20-%20M1.pdf) | 0.5 kg from rest down a smooth 30° slope: time to 2.5 m/s; after 3 m onto rough level ground with 1 N friction: distance to rest | 10 | **built** → `down-and-across` |
| 118 | Edexcel | 6677 M1 | Nov 2002 | 5 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/Combined%20QP%20(Reduced).pdf) | A 10 kg suitcase down a rough 20° ramp, 10 m/s at A, 8 m/s 5 m on: the deceleration, μ, the greatest length of the ramp | 9.8 | **built** → `down-and-across` |
| 119 | CIE | 9709/42 | May/Jun 2019 | 4 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_s19_qp_42.pdf) | A 1250 kg car, driving force 1200 N, resistance 350 N, on a road with sin α = 0.05: its speed after 100 m from rest driven up the hill, and driven down it | 10 | **built** → `up-and-down-the-hill` |
| 120 | CIE | 9709/43 | May/Jun 2015 | 4 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_s15_qp_43.pdf) | A 12 000 kg lorry up a 500 m hill rising 25 m, 24 then 16 m/s, resistance 7500 N: the driving force (by energy in the paper; by SUVAT and F = ma here) | 10 | **built** → `up-and-down-the-hill` |
| 121 | CIE | 9709/41 | Oct/Nov 2014 | 6 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_w14_qp_41.pdf) | 3 kg falls from rest 5 m to a liquid 4 m deep, accelerating at 5.5 m/s² in it: the resistance; the v–t graph to the bottom | 10 | **built** → `into-the-water` |
| 122 | CIE | 9709/42 | Oct/Nov 2015 | 2 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_w15_qp_42.pdf) | Released from rest at H; passes 35 m above the ground at V − 10, reaches it at V: find V and H | 10 | **built** → `last-stretch` |
| 123 | Edexcel | 6677/01 M1 | Jun 2016 | 4 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/June%202016%20QP.pdf) | Train M passes N at X (40 and 30 m/s); N holds 25 s, M holds T s, both brake to rest beside Y together; XY 975 m: T | – | **built** → `passed-at-x` |
| 124 | Edexcel | 6677/01 M1 | Jun 2010 | 5 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/Combined%20QP%20(Reduced).pdf) | Car P at 25 passes Q at 20; Q brakes from 25 s, P from T; both stop at X 800 m on together: T | – | **built** → `passed-at-x` |
| 125 | Edexcel | 6677/01 M1 | Jun 2006 | 7 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/June%202006%20QP.pdf) | A ship at constant velocity on course for a submerged rock (it would hit at 1500) turns due north at 1400: speed, bearing, the rock, its position after the turn, when due east of the rock, its distance at 1600 | – | **built** → `change-of-course` |
| 126 | OCR | 4728 M1 | Jan 2011 | 5 | [paper](https://expert-tuition.co.uk/wp-content/uploads/2019/08/jan-2011-q-19.pdf) | P projected down a smooth slope at 4.9 (a = 4.9) as Q is let go at Y level with X; they collide below Y: the distances in T, θ, T = 2/3, the speeds | 9.8 | **built** → `slope-and-drop` |
| 127 | OCR | 4728 M1 | Jun 2015 | 3 | [paper](https://expert-tuition.co.uk/wp-content/uploads/2019/08/2015-q-7.pdf) | A cycles at 20 for 1 h, leaves the bicycle, walks at 5; B walks at 4, finds it, cycles at 15; they arrive together: A's cycling distance, B's walking time, T, the journey | – | **built** → `one-bicycle` |
| 128 | CIE | 9709/41 | Oct/Nov 2018 | 6 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_w18_qp_41.pdf) | Projected up a rough 3° slope past P, Q, R; PQ = QR = 0.8 m in 0.6 s and 1 s: deceleration ⅔, u = 23/15, μ | 10 | **built** → `timed-up-the-slope` |
| 129 | AQA | MM1B | Jan 2010 | 4 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-AQA/January%202010%20QP%20-%20M1%20AQA.PDF) | A 0.5 kg ball let go from 15 m: its landing speed with no air resistance; with a constant 0.9 N: a = 8, the landing speed; why it is not constant | 9.8 | **built** → `with-air-resistance` |
| 130 | OCR | 4728 M1 | Jan 2009 | 6 | [paper](https://expert-tuition.co.uk/wp-content/uploads/2019/08/jan-2009-q-17.pdf) | Parcels 2.5 m above a trolley: dropped (time, speed); slid down a ramp at 60° to the vertical, μ = 0.2, 2 kg: the speed at the trolley | 9.8 | **built** → `drop-or-ramp` |
| 131 | Edexcel | 6677/01 M1 | Jan 2011 | 4 | — | 2 kg particle under a constant force: velocity 2i − 5j at t = 0 and 7i + 10j at t = 5; speed at t = 0, F, when parallel to i | — | **built** → `pushed-by-a-force` |
| 132 | Edexcel | 6677/01 M1 | Jun 2008 | 3 | — | 0.4 kg particle accelerating at 6i + 8j: its angle with i, the size of F, the velocity at t = 5 from 9i − 10j | — | **built** → `pushed-by-a-force` |
| 133 | owner-supplied (physics; board unknown) | online exam, paper unknown | unknown | 4 | — (a screenshot the owner sent) | A cricket ball struck at 23.8 m s⁻¹, 50.0° above the horizontal; a fielder on the boundary 55.0 m away catches it only below 3 m above the height it was struck from: can it be caught? | 9.81 | **built** → `boundary-catch` |
| 134 | owner-supplied (physics; board unknown) | online exam, paper unknown | unknown | 5 | — (the same screenshot) | The same ball, 0.140 kg: show that its momentum just after the hit is about 3.3 N s | — | **built** → `boundary-catch` |
| 114 | Edexcel | 6677 M1 | Nov 2004 | 7 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/Combined%20QP%20(Reduced).pdf) | A 30 kg sledge pulled along level ground by a rope at 20°, 150 N, μ = 0.2: the normal reaction, the acceleration; let go at 12 m/s: how far it slides | 9.8 | **built** → `pulled-by-a-rope` |
| 115 | Edexcel | 6677/01 M1 | Jun 2005 | 4 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/Combined%20QP%20(Reduced).pdf) | A 2 kg box pulled up a rough 20° plane by a rope along the slope, 18 N, μ = 0.6: the normal reaction, the acceleration | 9.8 | **built** → `pulled-by-a-rope` (no release speed: the stage shows the pull alone, for its own 3 s) |
| 116 | Edexcel | 6677 M1 | Jan 2001 | 7 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/Combined%20QP%20(Reduced).pdf) | A 78 kg sledge pulled up a slope (tan α = 5/12, μ = 0.25) accelerating at 0.5 m/s²: the tension; the rope breaks: the acceleration back down after it stops | 9.8 | **built** → `pulled-by-a-rope` (tan α as given; no release speed: the pull alone, then the slide back worked) |
| 112 | Edexcel | 6677 M1 | Jun 2002 | 6 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/Combined%20QP%20(Reduced).pdf) | A lift with an 80 kg man rises 27 m from rest: 2 m/s² to 3 m/s, steady for T s, slows to rest in 2.5 s: v–t sketch, T, a–t sketch; 120 kg lift: the cable's tension speeding up, the floor's force on the man slowing | 9.8 | **built** → `lift-cable-floor` |
| 113 | Edexcel | 6677/01 M1 | Jun 2013 | 2 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/Combined%20QP%20(Reduced).pdf) | A 950 kg lift with a 50 kg woman, moving up and slowing at 2 m/s²: the tension, the floor's force on her | 9.8 | **candidate**: the forces are `lift-cable-floor`'s, but the paper gives no journey to play: needs a one-stage mode |
| 109 | Edexcel | 6677/01 M1 | Jan 2013 | 4 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/Combined%20QP%20(Reduced).pdf) | An 800 kg lifeboat let go from rest down a 50 m ramp at 15°, 12.6 m/s at the end: the coefficient of friction | 9.8 | **built** → `down-a-rough-slope` |
| 110 | Edexcel | 6677 M1 | Jan 2004 | 3 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/Combined%20QP%20(Reduced).pdf) | A loose tile slides from rest down a 30° roof, μ = 0.4: its acceleration; its speed at the edge 3 m on; the acceleration for twice the mass | 9.8 | **built** → `down-a-rough-slope` |
| 111 | Edexcel | 6677/01 M1 | Jan 2010 | 5 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/Combined%20QP%20(Reduced).pdf) | (a), (b): 0.8 kg released from rest on a rough 30° plane moves 2.7 m in 3 s: its acceleration, μ ((c), held by a horizontal force, is equilibrium: out) | 9.8 | **built** → `down-a-rough-slope` |
| 107 | Edexcel | 6677 M1 | Jan 2003 | 7 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/Combined%20QP%20(Reduced).pdf) | Ball projected up from 1.5 m above the ground, rising 25.6 m above its start: show u = 22.4; time to the ground; 0.6 kg sinks 2.5 cm into soft ground: the constant resistance | 9.8 | **built** → `into-soft-ground` |
| 108 | Edexcel | 6677/01 M1 | Jun 2012 | 5 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/Combined%20QP%20(Reduced).pdf) | (c) only (the link is the combined M1 file, Jun 2012 inside it): 4 kg particle reaching soft ground at 28 m/s against a 5000 N resistance: how far it sinks ((a), (b) were already covered by `from-a-height`) | 9.8 | **built** → `into-soft-ground` |
| 135 | CAIE | 9709/42 | Jun 2019 | 5 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_s19_qp_42.pdf) | 0.4 kg and 0.2 kg hanging over a smooth pulley, both 0.5 m up: a = 10/3, the tension; the greatest height of the lighter | 10 | **built** → `over-a-pulley` |
| 136 | CAIE | 9709/43 | Nov 2018 | 5 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_w18_qp_43.pdf) | 0.3 kg and 0.5 kg hanging over a pulley, Q reaches the floor in 0.6 s: a, h; P's speed then; the time until the string is taut again | 10 | **built** → `over-a-pulley` |
| 137 | CAIE | 9709/41 | Jun 2018 | 7 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_s18_qp_41.pdf) | 0.8 kg and 1.2 kg on the 45° and 30° faces of a wedge, over a pulley at the top: the speed after 0.4 m (smooth); μ for limiting equilibrium (rough) | 10 | **built** → `over-a-pulley` |
| 138 | CAIE | 9709/41 | Jun 2017 | 7 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_s17_qp_41.pdf) | 0.8 kg and 1.2 kg on planes at 30° and 60° over a pulley: a and T (smooth); μ for limiting equilibrium (rough) | 10 | **built** → `over-a-pulley` |
| 139 | Edexcel | 6677 M1 | Jun 2003 | 1 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/Combined%20QP%20(Reduced).pdf) | A 40 kg plank on pivots at A and C (3 m), a man of 80 kg, equal reactions: R; where he stands | 9.8 | **built** → `plank-on-two-supports` |
| 140 | Edexcel | 6677 M1 | Jan 2007 | 2 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/Combined%20QP%20(Reduced).pdf) | A 120 N plank, 3 m, on supports C (1 m) and D, R_D = 80: CD; a rock at B, on the point of tilting about D: its weight, R_D | — | **built** → `plank-on-two-supports` |
| 141 | Edexcel | 6677 M1 | Nov 2002 | 4 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/Combined%20QP%20(Reduced).pdf) | An 80 N plank on supports at A and C (2 m), a 20 N rock at B, R_C = 90: the length; a support moved, one reaction three times the other: where | — | **built** → `plank-on-two-supports` ((b), a modelling word, out) |
| 142 | CAIE | 9709/41 | Jun 2018 | 4 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_s18_qp_41.pdf) | s = t³ − 4t² + 4t: v in terms of t; when at instantaneous rest; the minimum velocity | — | **built** → `variable-acceleration` |
| 143 | CAIE | 9709/41 | Jun 2017 | 6 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_s17_qp_41.pdf) | v = qt + rt², v = 4 at t = 1 and 2: a at t = 0.5; when at rest; at O when t = 3, how far from O at t = 0 | — | **built** → `variable-acceleration` |
| 144 | Edexcel | 6677 M1 | Jan 2007 | 1 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/Combined%20QP%20(Reduced).pdf) | A 24 N weight on two strings, one horizontal (Q), one at 30° (P): P, Q | — | **built** → `held-in-equilibrium` |
| 145 | CAIE | 9709/41 | Jun 2017 | 3 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_s17_qp_41.pdf) | A 25 N particle held by strings over two pulleys at 30° and 40° to the vertical: the hanging weights A, B | — | **built** → `held-in-equilibrium` |
| 146 | Edexcel | 6677 M1 | Jan 2005 | 4 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/Combined%20QP%20(Reduced).pdf) | 2.5 kg on a rough 20° plane (μ 0.4), a force X up the plane, on the point of moving up: R, X; the force removed: does it stay? | 9.8 | **built** → `held-in-equilibrium` |
| 147 | Edexcel | 6677 M1 | Jan 2003 | 5 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/Combined%20QP%20(Reduced).pdf) | 1.5 kg on a rough 30° plane (μ 1/3), a string at 20° to the plane, about to move up: T | 9.8 | **built** → `held-in-equilibrium` |
| 148 | Edexcel | 6677 M1 | Nov 2002 | 6 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/Combined%20QP%20(Reduced).pdf) | Trucks 1500 kg at 10 and 2500 kg at 5, P at 4 after: Q's speed; P braked by 500 N: AB; how far apart when P stops | — | **built** → `a-direct-collision` |
| 149 | Edexcel | 6677 M1 | Jun 2003 | 2 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M1/Papers-Edexcel/QP/Combined%20QP%20(Reduced).pdf) | 0.12 kg given an impulse to 3 m/s, hits 0.08 kg at rest, 1.2 after: the impulse, B's speed, the impulse on B | — | **built** → `a-direct-collision` |
| 150 | CAIE | 9709/41 | Jun 2018 | 6 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_s18_qp_41.pdf) | A 1250 kg car, 850 N resistance: the power at 36 m/s; the steady speed up a hill at 63 kW; down it at 20 kW, the work against the resistance | 10 | **built** → `driven-at-a-power` |
| 151 | CAIE | 9709/43 | Nov 2018 | 6 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_w18_qp_43.pdf) | A 3200 kg van at 36 kW, a = 0.2 at 20 m/s: the resistance; the power for 30 m/s up a 1.5° hill; the engine cut: how far to rest | 10 | **built** → `driven-at-a-power` |
| 152 | CAIE | 9709/51 | Jun 2018 | 5 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_s18_qp_51.pdf) | 0.7 kg on an elastic string (0.5 m, 20 N) on a smooth 30° plane, 1.8 J kinetic and 1.8 J elastic at A: OA; the greatest speed | 10 | **built** → `on-an-elastic-string` |
| 153 | CAIE | 9709/51 | Jun 2017 | 6 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_s17_qp_51.pdf) | 0.15 kg on an elastic string (0.4 m, 12 N), AP = 0.5 m, in a horizontal circle: ω and θ; EPE − KE | 10 | **built** → `round-a-horizontal-circle` |
| 154 | CAIE | 9709/51 | Jun 2017 | 3 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_s17_qp_51.pdf) | A solid hemisphere (0.56 m) with a hemisphere (0.28 m) cut from it: its centre of mass; a hemisphere put back: its weight | — | **built** → `centre-of-mass` |
| 155 | CAIE | 9709/51 | Jun 2016 | 3 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_s16_qp_51.pdf) | 0.4 kg from rest down a smooth 30° plane against 0.8e^(−x) N: v dv/dx; v at x = 0.6 | 10 | **built** → `force-that-changes` |
| 156 | CAIE | 9709/51 | Nov 2018 | 4 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_w18_qp_51.pdf) | 0.5 kg on a smooth surface, an elastic string to A and a resistance 24x²: v dv/dx; greatest speed 4.5, the initial speed | — | **built** → `force-that-changes` |
| 157 | CAIE | 9709/51 | Jun 2014 | 6 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_s14_qp_51.pdf) | 0.6 kg falls from rest against 3v N, 1.95 m/s at the ground: the time; then sent across a smooth floor at 1.95 against 3v: how far | 10 | **built** → `against-a-resistance-kv` |
| 158 | CAIE | 9709/51 | Nov 2012 | 3 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_w12_qp_51.pdf) | 0.2 kg from rest against 0.8v N: a = 10 − 4v; v at t = 0.6 | 10 | **built** → `against-a-resistance-kv` |
| 159 | CAIE | 9709/51 | Jun 2013 | 4 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_s13_qp_51.pdf) | 0.2 kg projected down at 4 m/s against 0.09v N: a = 10 − 0.45v; v at t = 1.5 | 10 | **built** → `against-a-resistance-kv` |
| 160 | CAIE | 9231/31 | Nov 2022 | 4 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20-%20Further%20(9231)/9231_w22_qp_31.pdf) | 0.5 kg driven by 50 N against 2v² N from 3 m/s: v in terms of t (partial fractions); the limit as t grows | — | **built** → `against-a-resistance-kv` |
| 161 | Edexcel | M3 | Jun 2015 | 7 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M3/Papers-Edexcel/June%202015%20QP%20-%20M3%20Edexcel.pdf) | A particle flicked at √(gr)/2 off the top of a smooth sphere on the floor: v²; where it leaves (cos α = 3/4); with r = 0.5, where it lands, AC | 9.8 | **built** → `round-a-vertical-circle` |
| 162 | Edexcel | M3 | Jun 2012 | 5 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M3/Papers-Edexcel/June%202012%20QP%20-%20M3%20Edexcel.pdf) | Released from rest on a smooth sphere at cos α = 3/5: v²; the speed when it loses contact (cos θ = 2/5) | — | **built** → `round-a-vertical-circle` |
| 163 | Edexcel | M3 | Jun 2014 | 6 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M3/Papers-Edexcel/June%202014%20QP%20-%20M3%20Edexcel.pdf) | On a string from the lowest point at U: U² ≥ 5ag for a complete circle; with U = 3√(ag), greatest tension over least, k = 5/2 | — | **built** → `round-a-vertical-circle` |
| 164 | CAIE | 9231/31 | Jun 2022 | 2 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20-%20Further%20(9231)/9231_s22_qp_31.pdf) | On a string from cos α = 4/5 below O at √(3ga), upwards: where the string first goes slack (cos θ = 7/15 from the upward vertical) | — | **built** → `round-a-vertical-circle` |
| 165 | CAIE | 9231/31 | Nov 2022 | 5 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20-%20Further%20(9231)/9231_w22_qp_31.pdf) | On a string, sent straight down at √(ag/3) from level with O; at Q the tension is 11mg/6: k = 4/3, cos θ = 1/2; detached there, its greatest height (a) | — | **built** → `round-a-vertical-circle` |
| 166 | CAIE | 9709/51 | Jun 2015 | 7 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_s15_qp_51.pdf) | A 21 N prism (rectangle on a right isosceles triangle) on a rough 45° plane, held by a horizontal P: its centre; the least P (2.5); μ (0.787); P grows: topples at 26 before it slides | — | **built** → `slide-or-topple` |
| 167 | CAIE | 9709/52 | Nov 2018 | 2 | [paper](https://papers.xtremepape.rs/CAIE/AS%20and%20A%20Level/Mathematics%20(9709)/9709_w18_qp_52.pdf) | A cone on a cylinder (each 0.3 m radius, 0.4 m high) on a floor, kW at its vertex at 30° to the upward vertical: its centre (0.525 m from the vertex); the greatest k (0.455) | — | **built** → `slide-or-topple` |
| 168 | Edexcel | M3 | Jun 2010 | 4 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M3/Papers-Edexcel/June%202010%20QP%20-%20M3%20Edexcel.pdf) | A cylinder (2l, 6l) with a cone (l, 4l) cut from one end, on a rough plane, open face up: its centre; on the point of toppling, θ = 34.8° | — | **built** → `slide-or-topple` |
| 169 | Edexcel | M3 | Jun 2011 | 3 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M3/Papers-Edexcel/June%202011%20QP%20-%20M3%20Edexcel.pdf) | A cylinder (3l, 5l) and a hemisphere twice as dense on its end, standing on its other end: its centre; on the point of toppling, θ = 36.1° | — | **built** → `slide-or-topple` |
| 170 | Edexcel | 6678/01 M2 | Jun 2018 | 6 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M2/Papers-Edexcel/June%202018%20QP%20-%20M2%20Edexcel.pdf) | 0.5 kg, v = (4t − 3t²)i + (t² − 8t − 40)j: the force at t = 3 (√50 N); the acceleration when moving in the direction −i − j (t = 5, −26i + 2j); AB from t = 1 to t = 2 | — | **built** → `vectors-in-t` |
| 171 | Edexcel | 6678/01 M2 | Jun 2012 | 1 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M2/Papers-Edexcel/June%202012%20QP%20-%20M2%20Edexcel.pdf) | v = (3t² − 1)i + (4t − t²)j: |a| at t = 1 (√40); from r = i at t = 0, r at t = 3 (25i + 9j) | — | **built** → `vectors-in-t` |
| 172 | Edexcel | 6678/01 M2 | Jun 2014 | 2 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M2/Papers-Edexcel/June%202014%20QP%20-%20M2%20Edexcel.pdf) | a = (3t² − 4t)i + (6t − 5)j, v = 11i + 10j at t = 3: v in t; the speed when moving parallel to i (2) | — | **built** → `vectors-in-t` |
| 173 | Edexcel | 9MA0/32 | Jun 2023 | 3 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/Edexcel/Paper-3/QP/June%202023%20QP%20%28Mech%29.pdf) | v = (t² − 3t + 7)i + (2t² − 3)j: the speed at t = 0 (√58); parallel to i + j (t = 2); a in t; a perpendicular to i (t = 1.5) | — | **built** → `vectors-in-t` |
| 174 | Edexcel | 9MA0/32 | Oct 2020 | 3 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/Edexcel/Paper-3/QP/October%202020%20QP%20%28Mech%29.pdf) | a = (1 − 4t)i + (3 − t²)j, v = 36i at t = 0: v at t = 4; perpendicular to i (t = 4.5); r = (t² − t)i + 3tj: speed 5 at t = 2.5 | — | **built** → `vectors-in-t` |
| 175 | Edexcel | 6678/01 M2 | Jan 2009 | 2 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M2/Papers-Edexcel/January%202009%20QP%20-%20M2%20Edexcel.pdf) | A 25 kg, 4 m ladder, rough ground (μ = 11⁄25), smooth wall, a 75 kg man 2.8 m up, about to slip: friction (44g); the angle (56°) | 9.8 | **built** → `ladder-against-a-wall` |
| 176 | Edexcel | 6678/01 M2 | Jan 2013 | 3 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M2/Papers-Edexcel/January%202013%20QP%20-%20M2%20Edexcel.pdf) | An 18 kg, 5 m ladder at tan α = 4⁄3, a 60 kg woman 3 m up, about to slip: μ = 45⁄104 | 9.8 | **built** → `ladder-against-a-wall` |
| 177 | Edexcel | 6678/01 M2 | Jun 2015 | 4 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M2/Papers-Edexcel/June%202015%20QP%20-%20M2%20Edexcel.pdf) | A ladder, rough wall (1⁄3) and rough ground, both limiting, tan θ = 5⁄3: μ = 3⁄11 | — | **built** → `ladder-against-a-wall` |
| 178 | Edexcel | 9MA0/32 | Oct 2020 | 4 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/Edexcel/Paper-3/QP/October%202020%20QP%20%28Mech%29.pdf) | A ladder of length 6a on a smooth rail 4a up at AC = 5a, limiting: the rail force 9Mg⁄25; μ = 18⁄49 | — | **built** → `ladder-against-a-wall` |
| 179 | Edexcel | 9MA0/32 | Jun 2023 | 6 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/Edexcel/Paper-3/QP/June%202023%20QP%20%28Mech%29.pdf) | A rod on rough ground against a smooth wall, tan θ = 3⁄4, limiting: S = ½Mg cot θ; μ = 2⁄3; the force at A (√13⁄3)Mg | — | **built** → `ladder-against-a-wall` |
| 180 | Edexcel | 6678/01 M2 | Jun 2009 | 4 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M2/Papers-Edexcel/June%202009%20QP%20-%20M2%20Edexcel.pdf) | A 3 kg, 1.5 m rod hinged horizontal, a strut from 0.5 m below A to 0.5 m along: the thrust (62.4 N); the hinge force (46.5 N at 18.4° below) | 9.8 | **built** → `ladder-against-a-wall` |
| 181 | Edexcel | 6678/01 M2 | Jun 2012 | 3 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/M2/Papers-Edexcel/June%202012%20QP%20-%20M2%20Edexcel.pdf) | A 5 kg, 4 m rod hinged at 25° above the horizontal, a force at B at 40° to it: the force (35 N); the hinge’s vertical part (40 N up) | 9.8 | **built** → `ladder-against-a-wall` |
| 182 | Edexcel | 9MA0/03 | Jun 2018 | 9 | [paper](https://pmt.physicsandmathstutor.com/download/Maths/A-level/Papers/Edexcel/Paper-3/QP/June%202018%20QP.pdf) | A plank against a rough wall held horizontal by a rope at tan α = 3⁄4, a 3M block at x: T; x from the wall force; its direction; the rope breaks at 5Mg: x ≤ 5a⁄3 | — | **built** → `ladder-against-a-wall` |

## Built, and why it is built the way it is

### `against-a-resistance-kv` — Against a resistance kv

**Papers.** CAIE 9709/51 Jun 2014 Q6, Nov 2012 Q3, Jun 2013 Q4; 9231/31 Nov 2022 Q4. The
resistance kv, left unbuilt in Phase 3 of the mechanics build plan; built 29 Dec.

**Why a new engine.** `js/core/resisted.js`: Newton's second law with the speed in it, a(v) =
A − k₁v ⁄ m − k₂v² ⁄ m, where A is the weight's part (a fall, a slope, a throw upwards) and any
driving force. The variables separate, and each pure case is integrated exactly the way the
mark schemes do it: a logarithm for kv, partial fractions for kv² below or above the terminal
speed, 1 ⁄ v when nothing drives it, an arctangent going up against both the weight and kv².
Two resistances together are integrated numerically. It refuses what cannot happen: a speed
beyond the terminal speed, the terminal speed itself (only ever approached), a coasting particle
"stopping", a distance it never reaches. A throw upwards is two motions — up with both forces
against it, down with the resistance turned round — so it comes back slower than it went.

**What it looks like.** A short fall is a ball bearing sinking through a tall cylinder of oil
in a laboratory, past rubber-band markers; a long fall or a throw is outdoors; motion on the
level is a motor boat on a lake, coasting or driven, past buoys. Images at equal steps of time
close up to a steady spacing — the terminal speed made visible. A card plots the resistance
against the speed with the push forwards as a level line: they cross at the terminal speed.

### `round-a-vertical-circle` — Round a vertical circle

**Papers.** Edexcel M3 Jun 2015 Q7, Jun 2012 Q5, Jun 2014 Q6; CAIE 9231/31 Jun 2022 Q2, Nov
2022 Q5. Vertical circles, left unbuilt in Phase 3; built 29 Dec.

**Why a new engine.** `js/core/vcircle.js`: one model for every exam setting — a string, a rod,
a bead on a wire, the inside of a smooth sphere or cylinder, the outside of a smooth sphere (on
the floor, or a hemisphere on its flat face). Energy gives the speed at any angle, Newton's
second law towards the centre the tension or reaction. Because both are linear in cos θ, the
leaving angle, the turning angle and the speed at the top come out exactly; the engine decides
which happens first: it goes right round, swings back (a string never goes slack below the level
of O), goes slack or leaves the surface, or just balances at the top. After it leaves, it is a
projectile until the floor (outside), or until the string is taut again or it meets the surface
(inside) — where the model honestly stops, because the jerk is not in it. A string can be cut at
an asked point (the paper's 'becomes detached'). Speeds can be given as √(k a g), so papers set in
a and g alone are solved with a = 1.

**What it looks like.** A steel bracket on a laboratory wall with the pin at O, the string or rod
to a red bob; a wire hoop on a retort stand; a cut-away drum; a polished sphere on the floor.
The angle from the vertical the paper uses, the weight and the tension or reaction to one scale,
the moment it leaves pulsed, the flight after it drawn, AC measured. A card plots the force
against the angle round the circle, its zero marked.

### `vectors-in-t` — Variable acceleration in i and j

**Papers.** Edexcel M2 Jun 2018 Q6, Jun 2012 Q1, Jun 2014 Q2; 9MA0/32 Jun 2023 Q3, Oct 2020 Q3.
The most common mechanics topic on Edexcel's Paper 3 that the library did not cover; built 29 Dec.

**Why a new engine.** `js/core/vcalc.js`, on the two it joins: `calculus.js` (polynomials in t,
one line) and `plane.js` (i and j, the compass). The paper gives r, v or a as a vector of
polynomials; each component is differentiated, or integrated with one constant vector fixed by a
known value, the three rows a mark scheme wants. Every question is one component equation or one
relation between the two, solved for t: parallel to i (v_y = 0), perpendicular to i (v_x = 0),
parallel to a vector (cross-multiplied, either way along it), in the direction of a vector (that
way only — the opposite root is rejected and said), due north of O, a speed (|v|² a polynomial),
the least speed (v · a = 0), the acceleration parallel to i or j, and the vector AB between two
times. A root where it is at rest has no direction and is rejected, in words. At a time asked:
v, the speed, a, |a|, F = ma and |F|, r and the distance from O, each substituted.

**What it looks like.** A warehouse floor from above — polished concrete in its cast bays, saw-cut
joints, a walkway, pallets of cartons round the edges kept off the path — and a delivery robot
following its program nose first. The motion is the plane's own stage (`js/render/vectors.js`,
`drawPlane`), now drawing the acceleration as it is at the moment shown, since here it changes.

### `ladder-against-a-wall` — A ladder against a wall (and a rod hinged to one)

**Papers.** Edexcel M2 Jan 2009 Q2, Jan 2013 Q3, Jun 2015 Q4, Jun 2009 Q4, Jun 2012 Q3; 9MA0/32
Oct 2020 Q4, Jun 2023 Q6; 9MA0/03 Jun 2018 Q9. Moments with forces that are not parallel: the
plank on two supports (`beam.js`) could not do them; built 29 Dec.

**Why a new engine.** `js/core/ladder.js`. A ladder: R and F at the foot, S (and a rough wall's
friction) at the top, or one force N at right angles to the ladder where it rests on a rail;
resolve twice and take moments about the foot. On the point of slipping F = μR (and F_w = μ_w S,
both limiting, as the papers take it), so each question is one unknown: the least μ, the angle,
or how far up the person can climb. With a rough wall and friction not limiting the forces are
not fixed by statics; whether it stays is then whether the least μ with both limiting is enough,
which is what it says. A hinged rod: moments about the hinge give the string's force (a strut
below the hinge comes out as a thrust), resolving gives the hinge's two components, its size and
its angle; a breaking tension gives how far out the load can go.

**What it looks like.** A garden path and the brick wall of a house, a wooden ladder, a
decorator climbing it (or the ladder's top on a steel barrier rail); a shop's café sign hung
from a hinged bracket with its chain (or strut) to the wall. Every force in ink where it acts,
to one scale, with its size; θ at the foot; the foot pulses on the point of slipping, and a
ladder that cannot stand slides. As the person climbs, the graphs show the friction needed
rising to meet μR.

### `slide-or-topple` — Slide or topple?

**Papers.** CAIE 9709/51 Jun 2015 Q7, 9709/52 Nov 2018 Q2; Edexcel M3 Jun 2010 Q4, Jun 2011 Q3.
Toppling, left unbuilt in Phase 3; built 29 Dec.

**Why a new engine.** `js/core/topple.js`: a body standing on one face — a block, a solid of
revolution built of `com.js` pieces (now with a relative density per piece), any prism given by
its cross-section's corners, or a stated centre of mass — on a rough plane or a floor, with or
without a force P anywhere on it in any direction. The plane's push is one normal force R at a
point s of the base and one friction force F. Resolving gives R and F, moments about the lower
edge give R·s; equilibrium needs R ≥ 0, 0 ≤ s ≤ b, |F| ≤ μR. All five are linear in P, so the
forces that keep it standing are one interval: the engine finds both ends and which condition
gives way at each — the least force that stops it toppling, the force at which it topples or
slides first, or that no force in that direction can hold it. Tilting the plane, it compares
tan α = μ with tan α = x_G ⁄ y_G.

**What it looks like.** A hinged oak ramp with a grit strip and a screw jack (or the floor), the
body as the paper's cross-section through G — oak, painted steel, or hatched cast iron with a
cut-away piece hollow. G and the vertical through it, the push, R where it acts now and F; the
plane tilts or P grows until it goes, then it tips about its edge or slides. A card shows R's
point moving along the base and the friction needed against μR.

### `force-that-changes` — A force that changes with distance

**Papers.** CAIE 9709/51 Jun 2016 Q3; Nov 2018 Q4. Variable force and resisted motion,
Phase 3 of the mechanics build plan.

**Why a new engine.** `js/core/varforce.js`: a force c₀ + c₁x + c₂x² + B e^(−kx) (and the
weight's part down a slope); v dv/dx = F ⁄ m integrated exactly, the constant from one
speed (at O, at a point, or the greatest); the speed anywhere, where it is fastest and
where it stops; the motion in time by RK4.

**What it looks like.** A track or a ramp, the force on the particle drawn where it is
and changing, and the force against x on a card.

### `centre-of-mass` — Centre of mass

**Papers.** CAIE 9709/51 Jun 2017 Q3. Centres of mass, Phase 3 of the mechanics
build plan.

**Why a new engine.** `js/core/com.js`: up to three standard pieces on one axis
(hemisphere, cone, cylinder, semicircular and rectangular laminae, particle), added
or cut away, of one material or each with its own weight; Σ W x ⁄ Σ W, or the weight
of one piece from the centre of the whole.

**What it looks like.** A cross-section through the axis to scale, the hollow left
where a piece is cut away, each piece's centre, G with its distance from O.

### `round-a-horizontal-circle` — Round a horizontal circle

**Papers.** CAIE 9709/51 Jun 2017 Q6. Circular motion, Phase 3 of the mechanics
build plan.

**Why a new engine.** `js/core/circular.js`: a conical pendulum on an inextensible or
an elastic string; T cos θ = mg and T sin θ = mω²r (so T = mω²L); any one of the
angle, ω, v, T, r or the depth fixes the rest, and an elastic string's tension comes
from Hooke's law; the energies.

**What it looks like.** Seen a little from above: the string sweeping a cone, the
particle going round in front of and behind the axis, the radius, depth and angle
marked, the forces and their sum towards the centre on a card.

### `on-an-elastic-string` — On an elastic string

**Papers.** CAIE 9709/51 Jun 2018 Q5. Elastic strings and simple harmonic motion,
Phase 3 of the mechanics build plan.

**Why a new engine.** `js/core/elastic.js`: Hooke's law and elastic energy for a
particle on a string from O, hanging or on a smooth plane; the balance point and the
greatest speed by energy; the turning points (bisected); SHM's ω, period and
amplitude when the string stays taut; and the motion integrated (RK4), so a string
that goes slack is followed exactly.

**What it looks like.** A ramp with a peg (or a clamp stand), the string taut and
thin or slack and loose, the marks along the line, energy bars trading kinetic,
elastic and height.

### `driven-at-a-power` — Driven at a power

**Papers.** CAIE 9709/41 Jun 2018 Q6; 9709/43 Nov 2018 Q6. Work, energy and power,
Phase 2 of the mechanics build plan.

**Why a new engine.** `js/core/power.js`: the driving force P ⁄ v and Newton's second
law along a level road or a hill give any one of power, speed, acceleration and
resistance; the engine cut gives a constant deceleration to rest; the work–energy
principle over a stretch gives the work against a resistance that is not constant.
The motion at constant power (a ⁄ v is not constant) is integrated numerically.

**What it looks like.** A country road at the hill's true angle, the camera riding
with the car, posts going by; the driving force, resistance and weight's part along
the road on the car; a speedometer; brake lights when the engine is cut.

### `a-direct-collision` — A direct collision

**Papers.** Edexcel 6677 M1 Nov 2002 Q6; Jun 2003 Q2. Momentum and collisions, and
restitution, Phase 2 of the mechanics build plan.

**Why a new engine.** `js/core/collision.js`: conservation of momentum with one
more fact (a velocity after, coalescing, or e by Newton's law of restitution), or a
mass from both velocities after; refuses what cannot happen (passing through, e
over 1); the impulse on each, the kinetic energy lost; a braking force afterwards
to rest and how far apart they are then.

**What it looks like.** Goods trucks on a siding (or two balls on a smooth table
for small masses) close, meet with a flash at the marked point and part; a braked
truck sparks to rest; a card adds the momentum up before and after.

### `held-in-equilibrium` — Held in equilibrium

**Papers.** Edexcel 6677 M1 Jan 2007 Q1, Jan 2005 Q4, Jan 2003 Q5; CAIE 9709/41
Jun 2017 Q3. Statics of a particle and friction at the point of slipping, Phase 1
of the mechanics build plan.

**Why a new engine.** `js/core/statics.js` resolves in two directions for two
unknowns: two strings' tensions (angles from the horizontal or the vertical, over
pulleys or not), or on a rough plane the normal reaction and the force (along the
plane, horizontal, or at an angle) or the coefficient of friction, at the limit
the paper names; and whether it stays when the force is removed.

**What moves.** On a plane the force is ramped up to its limit (staging): a gauge
shows the friction needed against μR, flipping from up the plane to down it as the
force grows, until it is at the limit and the stage says so.

### `variable-acceleration` — Variable acceleration

**Papers.** CAIE 9709/41 Jun 2018 Q4; 9709/41 Jun 2017 Q6. Calculus in kinematics,
Phase 1 of the mechanics build plan: no SUVAT, because a is not constant.

**Why a new engine.** `js/core/calculus.js` takes s, v or a as a polynomial in t
(coefficients up to t⁴, some unknown and fixed by values at chosen times),
differentiates down and integrates back with a constant from one known value, and
finds what the papers ask: the instants at rest, the least or greatest velocity, a
time's s, v and a, the distance travelled. `js/notation.js` gained the integral
sign (`int`), so the working reads as the mark scheme does.

**What it looks like.** A laboratory air track and its glider, O and a scale, the
glider going out, turning, coming back; its path drawn above the track with each
turn ringed; the three polynomials on a card in their quantities' colours.

### `plank-on-two-supports` — A plank on two supports

**Papers.** Edexcel 6677 M1 Jun 2003 Q1; Jan 2007 Q2; Nov 2002 Q4 (a), (c).
Moments, Phase 1 of the mechanics build plan.

**Why a new engine.** Equilibrium of a rigid body: resolve vertically and take
moments, two equations for two unknowns. `js/core/beam.js` takes the plank, two
supports, a particle and a person, the one quantity to find and the one thing
the paper says about the reactions (a size, equal, a ratio, on the point of
tilting), and solves them together. The working takes moments about the support
whose reaction is not wanted, as the mark schemes do.

**What moves.** Equilibrium has no motion, so the stage gives it one that
teaches: the person walks along the plank, the reactions follow at every step
(on the graphs too), and where one reaches zero the plank tips about the other
support. A rock is put down at its moment.

### `over-a-pulley` — Over a pulley

**Papers.** CAIE 9709/42 Jun 2019 Q5; 9709/43 Nov 2018 Q5; 9709/41 Jun 2018 Q7;
9709/41 Jun 2017 Q7 (g = 10). Connected particles is the first topic of Phase 1
of the mechanics build plan: a whole topic, no longer an out-of-scope part.

**Why a new engine.** Nothing in the library has two bodies joined by a string:
one tension, one acceleration, found from Newton's second law for each along its
own line. `js/core/pulley.js` takes each particle hanging, on a table or on a
face at its own angle, smooth or rough; finds which way it moves (or that
friction holds it, and the μ for limiting equilibrium); and when the falling one
meets the floor, the other alone: free under g if it hangs (to the string taut
again), or up its plane to rest.

**What it looks like.** A laboratory: a pulley on a beam for two hanging masses,
or at the top of a wooden wedge or the edge of a table; slotted masses or
wooden blocks; the string over the wheel, slack and sagging after the landing;
a thud and dust at the floor; the free-body diagram of each on a card.

### `pair-vertical` — Two in one vertical line

**Papers.** CIE 9709/42 Oct/Nov 2019 Q5 (A up at 20 from the ground, B dropped
from 40 m one second later: collision 8.75 m up, speeds differ by 10). CIE
9709/43 May/Jun 2017 Q5 (two projected up from O, at 12 and then 20 two seconds
later: t = 1/7 s after the second, 2.76 m up). CIE 9709/42 May/Jun 2021 Q6, its
collision only (up at 30, one let go 15 m above at the same instant: 0.5 s,
13.75 m); the rest of that question is momentum.

**Why the twelve cannot.** Every one of them is one object, or a second object
derived from the first at the same instant (the released round, the monkey).
None has two independent motions with two start times, and none asks when two
heights are equal.

**How it is solved.** Up positive, heights from the ground, one clock. Each
particle is SUVAT with a = −g from the moment it sets off:
y = h + u(t − t₀) − ½g(t − t₀)². Set the two equal. When both are free the t²
terms cancel — both fall with the same g, so relative to each other neither
accelerates — and the meeting is one linear equation. The height and both
velocities follow.

**What moves, in which phases.** Each particle is held where it starts until
its own start time, then free, then at rest on the ground. That is a motion in
stages (`js/core/stages.js`), and the meeting is the first root of the
difference of two piecewise quadratics while both are above the ground. Held
counts: a particle can be reached before it is let go.

**The stage.** One vertical line, tall rather than wide. A height scale, the
ground, a tower with a ledge for any particle that starts above the ground. A
and B on the line; each one's equal-time marks on its own side so the two
strobe pictures read against each other; velocity arrows in the velocity hue,
solid because vertical; the gap between them as a solid teal bracket; a burst
and a line across at the meeting height once it has happened.

**Graphs.** Height–time (two parabolas that cross at the meeting),
velocity–time (two parallel lines once both are free: the reason the t² terms
cancel), acceleration–time (B is 0 while held, then −g).

**Working.** Each height multiplied out, the two set equal, the cancelling,
t, the height, both velocities with signs, then the speed difference and the
closing speed.

**What the student varies.** Each particle's start height, signed initial
velocity and start time, and g (9.81, 9.8 or 10 one press away).

**What makes it general.** Any two vertical motions on one line: up then
dropped, up then up, dropped then thrown down, both at once, one released late,
on any g including none. It can fail — one lands first, they are never in the
air together, one stays above the other — and says which, because the meeting is
found, never constructed (the old "Two that collide" card was removed for being
built so it could not miss; see `design/presets.md`).

### `journey-stages` — A journey in stages

Replaced `journey-3`, "A journey in three stages", on 29 Oct 2026: the three-stage
trapezium is one case of it, and every paper below still solves the same way.

**Papers.** Edexcel 6677/01 M1 Jun 2012 Q4 (a car holds 20 m s⁻¹ for 25 s, brakes
at 0.4 to 8, holds 8 for 60 s, speeds up to 20 at B; 1960 m: braking 30 s, 155 s in
all). Edexcel 6677/01 M1 Jun 2011 Q4 (a girl's 400 m in 84 s: 4 s up to 5 m s⁻¹, 60 s
steady, 20 s slowing to V: 310 m in the first 64 s, V = 4, 0.05 m s⁻²). Edexcel 6677/01 M1 Jun 2015 Q7 (a₁ = 0.5, a₃ = 0.25, 5 min, 6.3 km:
V = 30, the root 70 rejected). Edexcel 8MA0/22 Jun 2022 Q2 (V = 25, braking four
times as long as accelerating, 700 s, 15 km: 40 s, 0.625 m s⁻², 20 m s⁻¹ at
572 s). CIE 9709/43 May/Jun 2017 Q3 (V = 25, deceleration twice the
acceleration, 180 s, 3300 m: T = 64, 400 m braking). Edexcel 8MA0/02 Jun 2018
Q7 (0.3 for 80 s, then −0.5, 4800 m: 264 s). Edexcel IAL WME01 Jan 2019 Q6
(60 s and 30 s, 270 s, 4.5 km: V = 20, halfway at 142.5 s, V⁄4 at 15 s and
262.5 s). Edexcel M1 Jan 2012 Q6 (accelerating for a third of the steady time,
885 m: T = 48, a = 0.9375). Edexcel M1 Jun 2013 Q5(b), the car (T = 75).

**Why the twelve cannot.** The road takes one stretch of constant acceleration.
None of the twelve has a motion that changes its acceleration twice on a
schedule, and none takes a whole time and a whole distance as the givens.
The parachute has three stages but they are set by a deceleration and a
terminal speed, falling under g.

**How it is solved.** By hand: one quantity is the unknown — V when the paper
leaves it out, otherwise the time the paper names (t₁ for "four times as
long", t₂ for "a third of the steady time") — and every stage's time is
written in terms of it. The leftover equation, almost always the area
D = ½(T + t₂)V, finds it: linear when V is given, a quadratic in V when not,
whose second root makes a stage's time negative and is rejected for that
reason, in the working. Then each stage's distance (two triangles and a
rectangle), and the questions about a moment: the speed at a time, the time at
a distance (halfway), the two times at a speed.

**What moves.** One traveller, stages of constant acceleration in a row,
built on the stages engine (`js/core/stages.js`).

**The stage.** The paper's own speed–time sketch — speeds on the speed axis,
the times of the changes on the time axis, dashed lines to each corner — filling
with the displacement colour as the clock runs, each stage's area named once
passed, each stage bracketed with its time; and below it the way from A to B as
the question has it (traffic lights for a car from or to rest, stations for a
train, a running track with its start and finish), the stretches marked, the
traveller, its equal-time marks and its velocity and acceleration.

**Graphs.** Displacement–time (two parabolic ends and a straight middle),
velocity–time (the paper's graph, area shaded), acceleration–time (a step per stage).
All dashed: the motion is along a horizontal track.

**What the student varies.** How many stages (2 to 6) and what each does —
speeds up, holds its speed, slows down — then any of: the speed at A, each
stage's end speed, rate and time, the whole time and distance, a relation
between two stages' times or rates (k × another), and up to three questions:
speed and distance at a time, time at a distance, every time at a speed. More
than enough is checked against itself. The traveller (car, train, runner,
cyclist, motorcycle) is the picture only.

**What makes it general.** Any journey of steady-rate stages along a line,
starting and ending at any speed, whatever one thing the paper leaves out —
including the trapezium, the triangle and the quadratic in V. Not yet: a stage
that goes backwards (OCR 4728 Jun 2011 Q4's walk back to the shop), or a
journey with two unknowns that need two equations at once.

### `two-on-a-road` — Two on a road, or on two tracks

**Papers.** OCR A H240/03 Jun 2022 Q9 (A at 20 m s⁻¹ slows to 8 over 30 s and
holds it; B steady at 12: A decelerates at 0.4, and B overtakes at t = 45 s).
Edexcel M1 Jun 2013 Q5(c, d), the motorbike (leaves the lights 10 s after the
car, from rest at constant a, passes it at 990 m: 50 s, a = 0.792 = 99⁄125).
Edexcel 8MA0/22 Jun 2023 Q1 (Pat 5 s to 4 m s⁻¹, Sam at 1 m s⁻² to X, both
27.5 s: X = 3.92). Edexcel IAL WME01 Jun 2022 Q7 (Ajaz at 0.8 to 4 m s⁻¹,
Beth at 1 m s⁻² for T s, 100 m together: 27.5 s, T = 3.915, speeds differ by
0.085). Edexcel M1 Jun 2016 Q4 (train M passes train N at the trackside point X
at 40 and 30 m s⁻¹; M holds 40 for T s, N holds 30 for 25 s, each then brakes
uniformly to rest beside Y, the same time from X to Y, XY = 975 m: T = 8.75).
Edexcel M1 Jun 2010 Q5 (car P at 25 passes car Q at 20; P brakes from T, Q from
25 s, both stop at X 800 m on at the same instant: T = 9).

**Why the twelve cannot.** The road has one vehicle and one stretch of
constant acceleration. Nothing among the twelve has two independent motions on
one line, and the vertical pair (`pair-vertical`) has both under g.

**How it is solved.** Each of the two is a motion in stages — waiting until
its start, changing speed at a constant rate for a while, then holding a speed
— and every moment they are level is found by the stages engine as the roots
of a piecewise quadratic. When the paper hides one number (an acceleration, a
speed reached, the time spent reaching it), the other's time at the line (or
place at the time) is worked out first, and the hidden one comes from one
equation — the area under its speed–time graph — linear in a, a quadratic in V
or in the time, as the mark schemes write it (½T × T + T(27.5 − T) = 100). The
root that would need longer to reach its speed than there is time is rejected,
and says so.

**The stage.** Both speed–time graphs on one pair of axes (A in the velocity
hue, B in the second-object stone, both dashed: along the road), with each
moment they are level marked; below, the road in two lanes, the start, the line
the paper names, equal-time marks, the gap between their fronts and each
meeting across both lanes.

**Graphs.** Displacement–time (the two curves crossing where they are level,
ringed), velocity–time, acceleration–time, both on each, broken at every change
of acceleration.

**Coming to rest at the line (added 29 Oct 2026).** Each may hold its first
speed for T s before it changes speed, and may be marked to end its change at
the line (to rest there, with V blank). The line then fixes its rate from the
area, s = uT + ½ut, and the other one's time to the line, with
s = uT + ½u(t − T), gives the hidden T (975 = 40T + ½ × 40(40 − T), T = 8.75).
The two stopping together is one event, not "the same motion twice". The stage
shades the area under each line so far (displacement hue, A solid, B hatched),
rings where the two lines cross (the same speed), drops each T to the time
axis, and can be drawn as two trains on parallel tracks between the trackside
posts X and Y.

**What the student varies.** For each: when it sets off, its starting speed,
how long it holds it, a head start, and any two of its acceleration, the speed
it changes to and the time that takes (one alone: it keeps accelerating), or
that it comes to rest at the line. Optionally one of those to find, from a line
or a time at which they are level. And whether it is drawn as cars or trains.

**What makes it general.** Any two side by side whose speed changes once,
before or after a held speed: overtaking, catching up, a delayed start, a race
to a line, finishing together, braking to rest together.
Not yet: a vehicle with three stages of its own all the way to B (the car in
J13 brakes at the end; the meeting at 990 m comes before that, so it does not
matter here) — the stages engine already takes those.

### `vectors-ij` — Moving in a plane, in i and j

**Papers.** AQA MM1B Jun 2012 Q7 (from O, u = −i + 3j, a = 0.1i − 0.2j: due
east of O at 30 s; moving south-east at 20 s with v = i − j, 1.41 m s⁻¹). AQA
MM1B Jan 2013 Q7 (from 13.6i, u = 6i + 2.4j, a = −0.8i + 0.1j: moving
north-west at 12 s, at 28i + 36j, 45.6 m from O). Edexcel 9MA0/32 Oct 2020 Q2
(u = −2i + 2j, a = 4i − 5j: v at t = 2 is 6i − 8j; passes (λ, −4.5) at 1.8 s,
λ = 2.88). OCR A H240/03 Jun 2023 Q8 (a = 3i − 2j, v = 6i at t = 4: u =
−6i + 8j, speed 10).

**Why the twelve cannot.** Every one of the twelve is a projectile in a
vertical plane under g, or one line. None takes a velocity or an acceleration
as a vector, and none asks for a direction of motion or a direction from O.

**How it is solved.** v = u + at and r = r₀ + ut + ½at², each two SUVAT
equations side by side. A direction of motion is one relation between the two
velocity components (due east: v_y = 0; south-east: vₓ = −v_y), linear in t,
checked for pointing the right way; a direction from O the same for the
position, a quadratic; a coordinate is one component equation; a speed is
vₓ² + v_y² = S². A velocity at a later time is run back: u = v − aT.

**The stage.** A map from above, i east and j north at one scale, the
path in the path colour, the position vector from O (displacement), the
velocity arrow with its components when asked (i dashed, j solid), the
acceleration, a north arrow, each answer ringed with its time.

**Graphs.** Position, velocity and acceleration against time, each as its i
part (dashed) and j part (solid).

**What the student varies.** Start, initial velocity (or a velocity at a
given later time) and acceleration as i and j parts; questions: a time, an x
or y coordinate, a speed, a direction of motion, a direction from O.

**What makes it general.** Every one-particle i–j question with constant
acceleration. Not yet: two particles in i and j (ships, birds — Edexcel M1
Jan 2012 Q7, Jun 2017 Q7, IAL Jan 2019 Q2), a bearing in degrees, or a
direction given as a vector rather than a compass point.

### `over-the-wall` — Over the wall, through the point

**Papers.** Edexcel 9MA0/32 Jun 2023 Q5 (28 m s⁻¹ from the ground through a
point 40 m across and 20 m up: tan²α − 4 tan α + 3 = 0, so tan α = 1 or 3;
the greatest possible height on the way is 36 m). WJEC Unit 4 Jun 2022 Q10
(35 m s⁻¹ just over a treetop at (100, 20): tan θ = 1 or 1.5; landing short
of the flag at 130 m, at best by 5 m). AQA MM1B Jan 2013 Q8 (hits a wall
38.4 m away, 3 m up, after 2.4 s: horizontal velocity 16 m s⁻¹, V = 20.6 m s⁻¹,
α = 39.1°). Edexcel 9MA0/03 Jun 2018 Q10 (from 2 m, greatest height 3 m,
target 20 m out at 0.75 m: α = 14.0°, 1.13 s to the target). WJEC Unit 4 Jun
2019 Q10 (served at 30i − 1.4j from 2.4 m: lands at 30.8 m s⁻¹; above the
0.9 m net at 0.4 s, 12 m out, clearing it by 0.156 m). OCR MEI H640/01 Jun
2018 Q9 (thrown horizontally at 14 m s⁻¹ from 5 m: down in 1.01 s; path
y = 5 − 0.025x²; a 2 m fence is cleared anywhere up to 10.95 m out); with
"Thrown from" set to a window and the thing to clear a fence, it is drawn as
a house with a window and a garden fence.

WJEC Unit 4 Jun 2023 Q8 (kicked at 23 m s⁻¹, 18°, at a wall 8 m away with a
window from 1.1 to 2.2 m: it hits 1.94 m up at 22.2 m s⁻¹, so it strikes the
window and, at 21 m s⁻¹ or more, breaks it) — a wall it hits, with a window.

**Why the twelve cannot.** The twelve launch a projectile and report where it
lands and how high it goes. None has a point the flight must pass, so none can
say whether it clears a wall or by how much, none solves for the angle or the
speed from a point (a quadratic in tan θ with two roots), none takes a launch
from the time to a point or from the greatest height, and none writes the
path as an equation in x.

**How it is solved.** x = uₓt and y = h₀ + u_y t − ½gt², read at the point.
Given the launch: t = d/uₓ, then y, then y − H. Finding the angle: the path
y = h₀ + x tan θ − gx²(1 + tan²θ)/(2u²) at (d, H) is a quadratic in tan θ,
put in whole numbers when it has them; no real root says the highest it can be
there. Finding the speed: u² = gd²/(2cos²θ (h₀ + d tan θ − H)), refused when
the point is on or above the straight line at θ. From the time T: uₓ = d/T and
u_y from the vertical equation. From the greatest height: u_y² = 2g(H_max − h₀),
the times at the point's height (a root at or before launch rejected, and
said), and uₓ = d/t. A wall, net or tree that is not cleared is hit, and the
flight stops there. Where a wall of that height could stand comes from the
times the path is at that height.

**The stage.** Side on at one scale both ways, so angles are true: the ground
with distances, a stand for a raised launch, the angle at the launch, the wall
(or net, tree, wall it hits, target ring) with its height and distance as
dimension lines, a flag when the paper has one. The path flown in the path
colour; a second answer faint beside it, with its angle. At the point, a
marker says how much it clears by, or where it hits. Velocity with components
(across dashed, up solid), acceleration, greatest height when asked.

**Graphs.** Displacement, velocity and acceleration against time, each as its
across part (dashed) and up part (solid), the moment at the point ringed.

**What the student varies.** Launch height, speed and angle or the two
components; the point's distance (or the time it is above it) and height, and
what stands there; which number to find (angle, speed, or both from a time or
a greatest height); which of two answers to fly; a mark on the ground.

**What makes it general.** Every one-point projectile question on level
ground. Not yet: symbolic papers (OCR H240/03 Jun 2019 Q8; OCR H240/03 Jun
2022 Q13, where the wall and the landing are in terms of a), and a launch fixed
by two points rather than one point and one number.

### `flying-in-a-wind` — Flying in a wind

**Papers.** AQA MM1B Jun 2010 Q5 (due north at 100 m s⁻¹ through air moving due
east at 30 m s⁻¹: 104.4 m s⁻¹ over the ground on a bearing of 017°).

**Why the twelve cannot.** No scenario adds a velocity through a medium to the
medium's own, and none answers in bearings. `across-the-river` is the same
idea across a channel; this one is open sky, any headings, and bearings.

**How it is solved.** js/core/wind.js: a bearing θ is sin θ i + cos θ j; the
velocity over the ground is V(sin θ, cos θ) + W(sin φ, cos φ); its size and its
bearing tan⁻¹(v_x⁄v_y). Given a track instead, the heading that cancels the
wind across it.

**The stage.** From above: farmland below with cloud shadows drifting with the
wind; the airliner pointing on its heading while it moves along its track,
a contrail behind; a compass and the velocity triangle on a card, both fixed
while the map pans.

**Parts.** (a) `R`, 104.4; (b) `bearing`, 017°.

### `down-and-across` — Down the slope and across the flat

**Papers.** Cambridge 9709/04 specimen (for 2017) Q2 (0.5 kg from rest down a smooth 30°
slope, g = 10: 0.5 s to 2.5 m s⁻¹; after 3 m onto level ground with 1 N of friction: 7.5 m to
rest). Edexcel 6677 M1 Nov 2002 Q5 (a 10 kg suitcase down a rough 20° ramp, 10 then 8 m s⁻¹
5 m apart: a = −3.6 m s⁻², μ = 0.755, the ramp at most 13.9 m long).

**Why the others cannot.** `down-a-rough-slope` starts from rest and ends at the bottom;
here the motion goes on along the level with a second friction, or (moving at the top)
slows down the slope and may stop on it.

**How it is solved.** js/core/runout.js: on the slope m g sin α − F = ma (F = μ m g cos α, a
stated force, or none); or two speeds give a and then μ. v² = u² + 2as to the bottom (or to
rest), then on the level −F = ma and SUVAT to rest.

**The stage.** A snowy hill and its flat with the rough slope's sledge and pines, its track
in the snow; or a loading dock, a chequer-plate ramp and a warehouse floor with a suitcase.
The angle at the foot, the slope's length beside it, its speed at the bottom, a dashed ruler
of the run-out on the level.

### `passed-at-x` — Overtaken at X, stopped together at Y

**Papers.** Edexcel 6677/01 M1 Jun 2016 Q4 (M passes N beside X at 40 and 30 m s⁻¹; N holds
30 for 25 s, M holds 40 for T s, both brake uniformly to rest beside Y at the same moment,
XY = 975 m: T = 8.75). Edexcel 6677/01 M1 Jun 2010 Q5 (cars at 25 and 20, X 800 m on: T = 9).

**Why it is its own scenario.** The engine is `two-on-a-road`'s (js/core/overtake.js), and
it was listed there; but the reader sent these papers to `two-trains`, which starts both
from rest, and the stage opened on a different example. This one opens on the papers' own
trains already moving at X, its parts are theirs, and the reader is told which is which.

**How it is solved.** Each distance is the area under its own speed–time graph: the train
whose hold is given gives the common time; the other's trapezium then gives its hold.

### `pushed-by-a-force` — A constant force, in i and j

**Papers.** Edexcel M1 Jan 2011 Q4 (2 kg; 2i − 5j at t = 0, 7i + 10j at t = 5: √29 = 5.39 m s⁻¹;
a = i + 3j, F = 2i + 6j N; parallel to i at t = 5⁄3 s). Edexcel M1 Jun 2008 Q3 (0.4 kg, a = 6i + 8j:
53° to i, F = 2.4i + 3.2j, 4 N; from 9i − 10j, 39i + 30j at t = 5).

**Why the others cannot.** `vectors-ij` is given the acceleration; here it comes from two
velocities and the time between them, or from the force and the mass — F = ma as a vector
equation — and the force itself, its size and its angle with i, are asked.

**How it is solved.** js/core/force.js: a = (v − u) ÷ t, or a = F ÷ m; F = ma; |F| from Pythagoras
and cos θ = Fₓ ÷ |F|; |u| likewise; then js/core/plane.js for the motion (v = u + at, r = ut + ½at²,
each in i and j) and each moment asked.

**The stage.** A frozen lake from above (`frozenLake`, js/render/hovercraft.js): ice with black-ice
patches, drifted snow, cracks and skate marks, a snowy shore with reeds and pines kept off the
path; a model hovercraft (`hovercraftTop`) with its nose along the force and its fan blowing back,
the force drawn from it in ink. The motion, the axes and the moments asked are the plane's own stage
(`drawPlane`, js/render/vectors.js, now open to a backdrop and a body).

### `drop-or-ramp` — Dropped, or slid down a ramp

**Papers.** OCR 4728 Jan 2009 Q6 (parcels 2.5 m above a trolley: dropped, 0.714 s and 7 m s⁻¹;
down a ramp at 60° to the vertical, μ = 0.2, 2 kg: R = 16.97, F = 3.39, a = 3.2, 5 m, 5.66 m s⁻¹).

**Why the others cannot.** `down-a-rough-slope` finds μ from a run down a slope; `from-a-height`
drops. Here one height is taken both ways and the two compared, the ramp given by its angle to the
vertical.

**How it is solved.** js/core/dropramp.js: s = ½gt², v² = 2gh; R = mg cos θ, F = μR,
mg sin θ − F = ma, s = h ÷ sin θ, v² = 2as.

**The stage.** A warehouse loading bay (`loadingBay`, now shared from js/render/runout.js): the
dock and a steel ramp in grip tape down to a flatbed trolley; a conveyor's end at the same height
over a second trolley; the parcels from figures.js; each trolley jolts as its parcel lands; a card
with the forces on the parcel on the ramp.

### `with-air-resistance` — With and without air resistance

**Papers.** AQA MM1B Jan 2010 Q4 (0.5 kg ball from rest, 15 m: 17.1 m s⁻¹ with none; 0.9 N
constant: a = 8, 15.5 m s⁻¹; why the resistance is not constant).

**Why the others cannot.** `from-a-height` falls at g; `into-the-water` adds a resistance only in
the water, after a free fall. Here one fall is modelled twice and compared.

**How it is solved.** js/core/airdrag.js: v² = u² + 2gh with none; mg − R = ma, then
v² = u² + 2ah with it — or R from a or from the landing speed.

**The stage.** A city street side on, the ball let go from the roof of a block: beside it a ghost
of it falling with no air resistance, landing first; the ball's weight and the resistance drawn on
it while it falls, air streaming past; dust and a speed plate as each lands.

### `timed-up-the-slope` — Up a rough slope, timed

**Papers.** Cambridge 9709/41 Oct/Nov 2018 Q6 (up a rough 3° slope past P, Q, R; PQ = QR = 0.8 m
in 0.6 s and 1 s: a = −⅔, u = 23/15, μ = 0.0144 with g = 10).

**Why the others cannot.** `past-the-posts` times two stretches on a level road and stops at u
and a; `up-a-rough-slope` starts from a speed and μ. Here the timing gives the motion, and F = ma
along the slope turns that into μ.

**How it is solved.** js/core/slopegates.js: s = ut + ½at² for P to Q and for P to R, solved
together; −mg sin θ − μ mg cos θ = ma for μ; at rest it slides back only if tan θ > μ.

**The stage.** A lab: a board faced in sandpaper on the bench, propped at the true angle, a
spring launcher at its foot, light gates at P, Q, R whose beams turn green as the block breaks them,
wired to a timer that shows each stretch's time; PQ and QR marked under the board; where it stops
a pulse, and if friction cannot hold it, it slides back.

### `one-bicycle` — Two travellers, one bicycle

**Papers.** OCR 4728 Jun 2015 Q3 (A cycles at 20 km h⁻¹ for 1 h then walks at 5; B walks at 4
to the bicycle, then cycles at 15; they arrive together: 20 km, 5 h, T = 7, 50 km).

**Why the others cannot.** `two-on-a-road` changes a speed at a time or a place given in the
question; here B's change comes where A's ends, and the finish is fixed only by their arriving
together. `there-and-back` is one traveller.

**How it is solved.** js/core/bicycle.js: D = A's ride × its time; B reaches it at D ÷ B's walk;
equal whole distances at T, D + A's walk (T − t_A) = D + B's ride (T − t_B), give T, then J.
Refused: B reaching the bicycle before it is left, B riding no faster than A walks.

**The stage.** A country road side on through hills, a fingerpost at the start, a village and a
chequered line at the finish, marker posts numbered under the road. A cycles in the far lane,
leaves the bicycle on its stand at the verge and walks on; B walks in the near lane, picks it up
(a pulse each time it changes hands) and rides; both pulse together at the finish.

### `slope-and-drop` — Down the slope, and straight down

**Papers.** OCR 4728 Jan 2011 Q5 (P sent down a smooth slope from X at 4.9 m s⁻¹ with a = 4.9;
Q let go from rest at Y, level with X; they collide on the slope below Y: θ = 30°, T = ⅔ s,
8.17 and 6.53 m s⁻¹).

**Why the others cannot.** `pair-vertical` and `two-up-letters` meet on one vertical line; the
slope scenarios have one particle. Here one runs down a slope and one falls, and the meeting is
fixed by geometry: Q's fall equals P's drop.

**How it is solved.** js/core/slopedrop.js: a = g sin θ (F = ma on a smooth slope) gives θ from
a or a from θ; s_P = uT + ½aT², y_Q = wT + ½gT²; below Y, y_Q = s_P sin θ, a quadratic with one
root at T = 0, the other the meeting; then v = u + at for each and XY = s_P cos θ.

**The stage.** A physics lab side on: an aluminium air track tilted on a timber trestle, a spring
launcher at X and a red glider with its card flag; a clamp stand on the floor holding an
electromagnet at Y, the steel ball under it, its pilot lamp going out as it lets go. The level
XY and θ at X; P's run and Q's fall in their colours; a flash and a ring at C with T.

### `change-of-course` — A change of course

**Papers.** Edexcel M1 June 2006 Q7 (a ship at (−2.5i + 6j) km h⁻¹ from 16i + 5j at noon would
hit a submerged rock at 1500; it turns due north at 5 km h⁻¹ at 1400: 6.5 km h⁻¹, 337°,
R = 8.5i + 23j, r = 11i + (17 + 5t)j, due east of R at 1512, 4.72 km from it at 1600).

**Why the others cannot.** `two-in-a-plane` moves two things at one constant velocity each
from t = 0; `over-the-rock` has one constant acceleration. Here one ship has two velocities, one
after the other, on a 24-hour clock, and the rock is fixed by when the first course would reach it.

**How it is solved.** js/core/course.js: r = r₀ + vt on the first course; the rock is where that
puts the ship at the time it would hit; at the turn r₁ = r₀ + v t_c, then r = r₁ + v₂t with t
counted from the turn. Due east (or any compass direction) of the rock is one linear relation in
t on each course, the first that falls inside its course; a distance is the length of r − R.
Clock times are hours past midnight inside, printed back as the paper writes them (1512).

**The stage.** The sea from above at one scale, a coast kept off the course with the
coastguard's radar station on it (its scanner turning, a sweep across the water); the submerged
rock (paler shallows, the rock dark under the water, weed, surge breaking over it) and the
isolated-danger buoy moored beside it; the ship and its wake, a foam trail curling round the
turn. The old course runs on faintly to the rock; before the turn the station's warning goes out
in rings; the turn, the moment due east and the time asked each pulse, with the line from the
rock drawn in and its time.

### `last-stretch` — The last stretch of a fall

**Papers.** Cambridge 9709/42 Oct/Nov 2015 Q2 (released from rest; 35 m above the ground its
speed is V − 10, at the ground V, g = 10: V = 40, H = 80 m).

**Why the others cannot.** `past-two-marks` takes two of the speeds, the time and the
distance between two marks as numbers; here the speeds are tied by a difference in one
unknown, V, and the scale comes from that. Nothing else solves for the ground speed from the
last stretch alone.

**How it is solved.** js/core/lastfall.js: down positive, a = g. Over the last stretch
v² = u² + 2as with V unknown (V² = (V − d)² + 2gp, or V = k × the speed at the point), or
s = ut + ½at² when the stretch's time is given; then v² = u² + 2as from the release for H.

**The stage.** An old stone tower over the fields (or an inland cliff), a marker on its wall
at the point; the stone falling past it; the height and the point's height as dimension
lines; the speeds at the point and at the ground on plates.

### `into-the-water` — Into the water

**Papers.** Cambridge 9709/41 Oct/Nov 2014 Q6 (3 kg falls from rest 5 m to the surface of a
liquid 4 m deep, g = 10; in the liquid it accelerates at 5.5 m s⁻²: the resistance 13.5 N; the
velocity–time graph, 10 m s⁻¹ at 1 s, 12 m s⁻¹ at the bottom at 1.36 s).

**Why the others cannot.** `into-soft-ground` slows to rest in the ground and has no bottom to
reach; nothing goes on through a medium of a given depth, still speeding up, to the bottom.

**How it is solved.** js/core/tank.js: down positive. v² = u² + 2gh to the surface; in the
liquid m g − R = m a (the resistance from the acceleration, or the other way); then
v² = u² + 2aD to the bottom, or to rest short of it when it slows.

**The stage.** An indoor pool cut away: a diving platform's tower and ladder, the deep end's
tiles, a lane rope; a diving brick let go from the platform's edge, a splash, bubbles behind
it. Or a laboratory: a clamp stand over a tall graduated cylinder of oil on a bench, a ball
bearing. The height and the depth as dimension lines; the speeds at the surface and at the
bottom on flags; the forces on a card.

### `up-and-down-the-hill` — Up the hill and down it

**Papers.** Cambridge 9709/42 May/Jun 2019 Q4 (a 1250 kg car, 1200 N of driving force against
350 N, sin α = 0.05, g = 10: after 100 m from rest, 6 m s⁻¹ up the hill and 15.4 m s⁻¹ down it).
Cambridge 9709/43 May/Jun 2015 Q4 (a 12 000 kg lorry slows from 24 to 16 m s⁻¹ up a 500 m hill
whose top is 25 m higher, against 7500 N: the driving force, 9660 N).

**Why the others cannot.** `freewheeling` has no driving force and goes one way, down;
`down-a-rough-slope` and `down-and-across` slide under gravity alone. Nothing drives a vehicle
against a resistance on a slope, or compares the two ways.

**How it is solved.** js/core/drive.js: along the road, the way it drives positive,
D − R ∓ m g sin α = ma (minus up the hill, plus down it), then v² = u² + 2as and v = u + at.
Given the speed at the end too, v² = u² + 2as gives a first, and F = ma the force left out.
sin α may be given, or α, or the height risen over the distance (sin α = h ÷ s).

**The stage.** A country road climbing a hillside from a village at its foot, a stone wall
and trees along it, a crash barrier and a hill sign; marker posts at the ends of the distance;
one car driven up in the near lane and one down in the far lane, outlined as its graph line
is. The angle at the foot (drawn at 7° when it is flatter, and said so), the distance as a
ruler under the road, a height risen at the top; each one's speed where its distance ends;
the forces along the road on each on a card.

### `pulled-by-a-rope` — Pulled by a rope

**Papers.** Edexcel 6677 M1 Nov 2004 Q7 (30 kg sledge, rope at 20°, 150 N, μ = 0.2:
R = 243 N, a = 3.08 m s⁻²; let go at 12 m s⁻¹, 36.7 m to rest).

**Why the others cannot.** `up-a-rough-slope` and `down-a-rough-slope` have friction
but no applied force; here a rope pulls at an angle, so the normal reaction is
less than the weight, and the motion has two stages with different forces.

**How it is solved.** js/core/rope.js: across the surface R + T sin θ = m g cos α;
along it T cos θ − m g sin α − μR = ma (or the tension from a given a). Let go,
R = m g cos α and −m g sin α − μR = ma; SUVAT to rest; on a slope μ against tan α.

**The stage.** A snowfield with pines, the sledge (rough-slope's) on its track, a
person walking ahead with the rope at its angle; let go, they stop and the rope
drops, the sledge slides on to a ring. A free-body card: T along the rope, R, the
weight and friction while pulled; no T once let go.

### `lift-cable-floor` — The lift, its cable and its floor

**Papers.** Edexcel 6677 M1 Jun 2002 Q6 (from rest at 2 m s⁻² to 3 m s⁻¹, steady,
then to rest in 2.5 s, 27 m in all: T = 7 s; with a 120 kg lift and an 80 kg man,
the tension speeding up 2360 N, the floor on the man slowing 688 N).

**Why `the-lift` cannot.** It is the motion alone: no masses, no cable, no
floor. Here the motion is the first half, and F = ma in each stage the second —
on lift and passenger together for the cable, on the passenger alone for the
floor.

**How it is solved.** js/core/cable.js: the journey's engine for the stages and
the steady time from the area; then T − (M + m)g = (M + m)a and R − mg = ma
with each stage's acceleration.

**The stage.** The lift's: the building cut away, the shaft, the car on its
cables with the passenger, the enlarged car with its floor indicator; beside
it, a card with the two free-body diagrams, their arrows to one scale, changing
as the stages change — the tension above the weight speeding up, equal to it at
a steady speed, below it slowing down.

### `down-a-rough-slope` — Down a rough slope

**Papers.** Edexcel 6677/01 M1 Jan 2013 Q4 (an 800 kg lifeboat let go from rest
down a 50 m slipway at 15°, 12.6 m s⁻¹ at the end: μ = 0.100). Edexcel 6677 M1
Jan 2004 Q3 (a tile from rest down a 30° roof, μ = 0.4: a = 1.51 m s⁻², 3.01 m s⁻¹
at the edge 3 m on; the same a for twice the mass). Edexcel 6677/01 M1 Jan 2010
Q5 (a), (b) (0.8 kg from rest on a 30° plane, 2.7 m in 3 s: a = 0.6 m s⁻²,
μ = 0.507).

**Why the twelve cannot, nor `up-a-rough-slope`.** None of the twelve has
friction; `up-a-rough-slope` sends its particle up the slope, and never finds μ
from the motion. Here it is let go from rest down the slope, and the papers go
either way: from μ to the run, or from the run to μ.

**How it is solved.** js/core/slide.js: with μ, R = m g cos α, F = μR and
m g sin α − F = ma give a, then the twelve's solver does the run from rest. Without
μ, two of the distance, time and end speed give a from rest, then
m g sin α − μ m g cos α = ma gives μ.

**The stage.** Three places, chosen in the values: a lifeboat station on a
headland, its boathouse doors open on a concrete slipway on piles running into
a moving sea, the lifeboat sliding down and splashing in at the end; a house,
its tiled roof at the slope's angle, a loose tile sliding to the gutter; a
wooden wedge on a lab bench with a block and a rubber stop. The run is marked
under the slope, the angle at the foot, the forces on a card.

### `into-soft-ground` — Into soft ground

**Papers.** Edexcel 6677 M1 Jan 2003 Q7 (projected up from 1.5 m above the
ground, greatest height 25.6 m above the start: u = 22.4, 4.64 s to the ground;
0.6 kg sinking 2.5 cm: R = 6380 N). Edexcel 6677/01 M1 Jun 2012 Q5 (from 17.5 m,
landing at 28 m s⁻¹: u = 21; 19 m above the start at 1.30 s and 2.99 s; 4 kg
against 5000 N sinks 0.316 m).

**Why the twelve cannot.** The flight is theirs, but none of them goes on into
the ground: a second stage whose acceleration comes from forces, the weight
less a resistance, and lasts a few thousandths of a second.

**How it is solved.** js/core/sink.js: up positive in the air, the launch speed
from v² = u² + 2as; −h = ut − ½gt² for the time; v² = u² + 2as for the landing
speed. In the ground, down positive: m g − R = ma gives a from R, then
0 = v² + 2as the depth; or the depth gives a, and then R.

**The stage.** A field, cut away at the front to show its soil, with a soft wet
patch where the ball comes down; the thrower on the ground, the hand at A (or
on a tower for a higher A); the greatest height and any asked-about height
marked across, ringed when passed. Mud thrown up where it lands. A magnifier
at the corner enlarges the soil there and, once the ball has stopped, replays
the sink slowed down, with R up, the weight down, and the depth it reaches. The
a–t graph leaves out the huge, brief deceleration in the ground and says so.

### `up-a-rough-slope` — Up a rough slope

**Papers.** CIE 9709/41 May/Jun 2017 Q2 (0.8 kg at 12 m s⁻¹ up a rough plane at
10°, μ = 0.4, g = 10: R = 7.88 N, F = 3.15 N, a = −5.68 m s⁻², 12.7 m to rest).

**Why the twelve cannot.** None of them has friction: the normal reaction, F =
μR, and a deceleration made of two forces along a slope — nor the turn at the
top, where friction either holds it or reverses and acts up the slope.

**How it is solved.** js/core/rough.js: R = m g cos α, F = μR, then
−m g sin α − F = ma (the mass cancels, so it may be left out); v² = u² + 2as
and v = u + at to rest; μ against tan α for whether it stays; if not,
−m g sin α + μ m g cos α = ma back down, and the speed and time back to the
start.

**The stage.** A snowy hillside side on at its true angle, pines heavy with
snow, snow falling; a wooden sledge on its runners sliding up, its track in
the snow, a ring where it stops and "friction holds it" or "too steep"; the
forces along the slope on a card, the friction turning round on the way down.

**Parts.** (a) `a`, −5.68; (b) `sUp`, 12.7.

### `freewheeling` — Freewheeling downhill

**Papers.** AQA MM1B Jan 2012 Q6 (4 to 10 m s⁻¹ over 50 m down a slope:
a = 0.84 m s⁻², 7.14 s; on 70 kg, 58.8 N; α = 4.92° with no resistance, 7.44°
against 30 N).

**Why the twelve cannot.** The run is SUVAT, which the road would do; but none
of them takes the next step the paper asks for, F = ma along a slope, to the
resultant force and the angle that gives it — with and without a resistance.

**How it is solved.** js/core/hill.js: the twelve's `solve` from any three of
the five; F = ma; then m g sin α = ma, and m g sin α − R = ma, for the angle,
refused when sin α would not be between 0 and 1. Given the angle instead, the
same equation gives a, and SUVAT the rest.

**The stage.** Side on, at the slope's true angle: sky and far trees, the
hillside, a lane with posts at the top and at 50 m, the cyclist on a road bike
leaning with the slope; the angle marked at the foot; the forces along the
slope on a card fixed to the screen.

**Parts.** (a) `a`, 0.84; (b) `t`, 7.14; (c) `F`, 58.8; (d) `alpha0`, 4.92°;
(e) `alphaR`, 7.44°.

### `back-off-the-boards` — Back off the boards

**Papers.** Edexcel M1 Jan 2005 Q5 (a stone on ice, 20 m s⁻¹ at A and 16 m s⁻¹
at B, AB = 24 m, against 0.3 N: a = 3 m s⁻², √220 ≈ 14.8 m s⁻¹ at C, AC = 30 m;
m = 0.1 kg; the wall's impulse 2.4 N s sends it back at 9.17 m s⁻¹, at rest
3.06 s later).

**Why the twelve cannot.** None of them turns a stated resistance into an
acceleration, and none takes an impulse at a wall to turn a motion round. Both
are one-step links the build rules now allow (F = ma; I = m(v − u)).

**How it is solved.** js/core/wall.js: v² = u² − 2as over AB for a, then over
AC for the speed at the wall (refused if it stops first); F = ma for the mass
(or the resistance); the impulse through js/core/impulse.js's `impulseLink`,
towards the wall positive and the impulse back; then v = u − at and
v² = u² − 2as back to rest, and where it rests from A.

**The stage.** The rink from above (js/render/ice.js's `rink` and `stoneTop`),
ending in padded boards at C. B lights with its speed; at C the boards flash
and the impulse is drawn back towards A with its size; the velocity arrow
turns round; where it rests is ringed and the distance back dimensioned.

**Parts.** (a) `a`, 3; (b) `vC`, 14.8; (c) `m`, 0.1; (d) `tBack`, 3.06.

### `down-the-ice` — Down the ice

**Papers.** CIE 9709/41 May/Jun 2017 Q5 (speeds 20, 12 and 6 m s⁻¹ at A, B and
C under a constant deceleration: AB : BC = 64 : 27; at rest at D with AD = 80 m,
so a = 2.5 m s⁻² and BC = 21.6 m).

**Why the twelve cannot.** Every one of them needs the acceleration, or enough
numbers to find it, before it gives a distance. Here the paper gives only
speeds, and asks for a ratio in which the acceleration cancels; the scale comes
afterwards, from one more number.

**How it is solved.** js/core/ice.js: v² = u² − 2as on each stretch gives each
distance as a number over a (AB = 128⁄a, BC = 54⁄a); their ratio in lowest
whole terms; then a from whichever one more number is given (AD, AB, BC or a
itself), and every distance and time. With none, the answers stay over a, and
the stage and readouts say so.

**The stage.** A curling sheet from above: pebbled ice between the boards, the
lines A, B and C across it, the house round D. The granite stone with its red
handle turns as it slides; each line lights with the speed it had there; the
distances are dimensioned under the sheet, in metres or over a.

**Parts.** (a) `ratio`, 64⁄27 = 2.370; (b) `a`, 2.5; (c) `BC`, 21.6.

### `over-the-rock` — Over the rock

**Papers.** AQA MM1B Jun 2013 Q8 (over a lighthouse at 500i + 200j with
velocity −17.5i − 27j and acceleration 0.5i + 0.6j: level with a rock at
200i − 400j east–west at 30 s and 40 s, over it only at 40 s; average velocity
−7.5i − 15j; its size is not the average speed). AQA MM1B Jun 2011 Q7 (from
hovering, 0.5i + 0.375j: 12.5 m s⁻¹ on 053° after 20 s; 500 m out after 40 s).

**Why the twelve cannot.** Nothing among them moves in a plane seen from
above. `vectors-ij` has the vector equations but not these questions: whether
it passes over a point (both coordinates at one instant), how long until it is
a distance from its start, an average velocity and an average speed.

**How it is solved.** js/core/heli.js on plane.js's motion. Over the rock: the
i equation gives the candidate times, the j equation picks the one where both
agree. A distance from the start: from rest ½|a|t² = D; otherwise
|ut + ½at²| = D, its first positive root. Average velocity is displacement over
time; average speed is the path length (the speed integrated) over time. They
are equal only on a straight path that never turns back.

**The stage.** The sea from above: the lighthouse on its rock, the rock in its
surf, a red-and-white coastguard helicopter with its rotor turning, its shadow
and downwash on the water. The path faint in full and strong to now; at 30 s
the north–south line through the rock (level, not over); at 40 s the rock
flashes and the straight line from the lighthouse draws in as the average
velocity; the circle of the distance from the start; a compass fixed while the
map pans.

**Parts.** Jun 2013: (a) `answers.P.t`, 40; (b) `answers.P.avs`, 16.8, the size
of −7.5i − 15j; (c) `answers.P.sp`, 17.0, against it: not the same, the path
curves. Jun 2011, from hovering, no rock: (d) `answers.T.speed`, 12.5; (e)
`answers.T.bearing`, 053°; (f) `answers.D.t`, 40.

### `across-the-river` — Across the river

**Papers.** AQA MM1B Jun 2009 Q4 (a river 16 m wide flowing at 1.2 m s⁻¹; a
boat goes straight across from A to B opposite in 10 s: resultant 1.6 m s⁻¹,
2.0 m s⁻¹ through the water, steered at 53.1° to the bank).

**Why the twelve cannot.** Nothing among them adds two velocities: the boat's
through the water and the water's over the ground. Relative velocity is a
type of its own.

**How it is solved.** js/core/river.js: constant velocities (a = 0). Straight
across, the along parts cancel: v = d⁄t across, V² = v² + w², tan α = v⁄w.
With a heading given, the components give the time across and the drift.

**The stage.** The river from above: grassy banks with trees, landing stages
at A and B, ripples drifting downstream; the boat pointing upstream of
straight across while it moves along its resultant, its wake behind; the
width as a bracket, the current dashed (along), and the velocity triangle
beside the river.

**Parts.** (a) `R`, 1.6; (b) `V`, 2.0; (c) `alpha`, 53.1°; (d) out.

### `take-off` — Take-off

**Papers.** Edexcel M1 Jun 2005 Q1 (from A at 2 m s⁻¹ along a 1.2 km runway AB,
constant acceleration, airborne at C 20 s later at 74 m s⁻¹: a = 3.6 m s⁻²,
AC = 760 m, BC = 440 m).

**Why it is built.** A setting: the take-off run is the twelve's one stretch
of SUVAT, but the place is an airfield, and the paper asks for the runway
left over, CB, which the road does not.

**How it is solved.** js/core/runway.js: the twelve's `solve` (js/core/suvat.js)
from any three of u, v, a, t, s, with its own working; BC = AB − AC.

**The stage.** An airfield side on: a hangar, a control tower, a windsock;
the runway with threshold stripes, a centre line and edge lights; a twin-jet
(drawn larger than life, and saying so) rolling from A, rotating and lifting
off at C with a ring; AC and BC as brackets; velocity and acceleration dashed
(horizontal).

**Parts.** (a) `a`, 3.6; (b) `BC`, 440 m.

### `firework-rocket` — The firework rocket

**Papers.** Edexcel M1 Jan 2008 Q2 (from rest it rises 27 m in 3 s at constant
acceleration, then burns out: a = 6 m s⁻², 18 m s⁻¹ at burn-out, 43.4 m up at
t = 5 s).

**Why the twelve cannot.** They launch with a speed and fly under g alone;
here the first stage is driven by the rocket's own acceleration, and the free
flight starts where that stage ends.

**How it is solved.** js/core/rocket.js: s = ½aT² and v = aT for the burn
(from whichever of s, a or v is given); then a = −g from the burn-out height
and speed: the top from v² = u² + 2as, the landing and any asked height from
s = ut + ½at².

**The stage.** A field at dusk, a launch stake; a flame and streaming sparks
while it burns, a puff at burn-out, a smoke trail after; a burst of stars at
the top; the spent stick landing; the burn-out height across, the height as a
bracket; velocity and acceleration arrows (vertical, solid), the acceleration
flipping at burn-out; the asked moment ringed.

**Parts.** (a) `a`, 6; (b) `v1`, 18; (c) `atY`, 43.4 m.

### `the-lift` — The lift

**Papers.** CIE 9709/41 May/Jun 2016 Q1 (a lift up from rest at 0.9 m s⁻² for
3 s, steady for 6 s, then slowing uniformly to rest in 4 s: top speed
2.7 m s⁻¹, total distance 25.65 m).

**Why it is built.** A setting scenario: the physics is `journey-stages`'
(three stages, rest to rest), but the place is a lift shaft and the motion is
vertical — the journey's road would not look like the paper.

**How it is solved.** js/core/journey.js `solveJourney` with the three-stage
names (a1, t1, t2, t3): the trapezium and its area.

**The stage.** A building cut away: floors every 3 m with rooms, windows,
landing doors and floor numbers; the dark shaft, the pulley, the cables and a
counterweight going down as the car goes up; a lit steel car with a
passenger; the height risen as a bracket; velocity and acceleration arrows
(vertical, solid); a ring at each change of stage and at the stop.

**Parts.** (i) the v–t sketch → the graph; (ii) `f.range`, 25.65 m.

### `above-the-roof` — Above the roof

**Papers.** CIE 9709/42 Oct/Nov 2020 Q5 ((a) up at 40 m s⁻¹ beside a building,
above its roof for 4 s: h = 60 m; (b) a second particle up from the roof at
20 m s⁻¹ one second later: level at t = 3.5 s).

**Why the twelve cannot.** They find when a throw is at a given height; here
the height is the unknown, fixed by how long the throw spends above it.
`pair-vertical` takes the building's height as given.

**How it is solved.** js/core/roof.js: the top at u/g; above the roof for T,
so at the roof's level T/2 either side of it; s = ut + ½at² at the first gives
h. Then js/core/pair.js `solvePair` with A from the ground and B from the
roof: equal heights, one linear equation in t.

**The stage, graphs.** The vertical pair's (js/render/column.js): the lit brick
tower, a person on the roof, the meeting ringed at the balls.

**Parts.** (a) `h`, 60 m; (b) `meet.t`, 3.5 s, using (a).

### `land-together` — Land together

**Papers.** Edexcel IAL WME01 Jun 2015 Q4 (a stone let go from rest at height
h; one second later another thrown straight down at 19.6 m s⁻¹ from the same
height; both hit the ground together: T = 1.5 s, h = 11.025 m).

**Why the twelve cannot.** They fly one object from a height they are given;
here the height is the unknown, fixed by two falls that end at the same
instant. `pair-vertical` finds when two meet in the air, not two that land
together.

**How it is solved.** js/core/together.js: down positive, ½gT² for the first
and U(T − d) + ½g(T − d)² for the second; equal, the T² terms cancel:
T(U − gd) = Ud − ½gd², then h = ½gT². Refused unless U > gd. Given h instead,
T from the first fall and U from the second.

**The stage.** A stone tower on a green (js/render/heights.js `tower`), two
people on its battlements with their hands at h; the first lets go, the second
waits the delay and throws; both stones strike the grass together with dust
and rings; h as a bracket; each velocity solid (vertical).

**Parts.** One: h → the engine's `h` (11.0 m).

### `higher-than-far` — Higher than it goes far

**Papers.** OCR MEI H640/01 Jun 2023 Q15 ((a) the range of a projectile from
level ground is 2u² sin θ cos θ⁄g; (b) the greatest height exceeds the range
for 76.0° < θ < 90°).

**Why the twelve cannot.** They fly one throw with numbers; this compares two
lengths for every angle at once and answers with a set of angles, in which the
speed and g cancel.

**How it is solved.** js/core/heightrange.js: the time of flight from s = 0,
the range across, the greatest height from v_y = 0; H > kR reduces to
tan θ > 4k. One throw (u, θ) gives the drawing and its numbers.

**The stage.** A park with a ball launcher on a tripod, its barrel at θ; a
faint fan of arcs at 15°–75° at the same speed, each named; the threshold arc
dashed and named; the throw flown with H and R as brackets side by side; dust
where it lands; a verdict at the end.

**Parts.** (a) a show-that, answered by the working's range step (and `R` for
the throw drawn); (b) `thStar`, 76.0°.

### `from-the-bridge` — From the bridge, to the runner

**Papers.** OCR MEI H640/01 Jun 2024 Q14 (a ball thrown from a footbridge as a
runner at a steady 4 m s⁻¹ passes beneath, caught 2.4 s later 3.6 m below the
point of projection: vertical component 10.26 m s⁻¹, speed 11.0 m s⁻¹, angle
68.7°).

**Why the twelve cannot.** They take the throw and say where it lands; here
the throw is the unknown, and its horizontal part comes from a second body —
the runner who keeps pace with it. `catch-it` takes a known throw and finds
the catcher.

**How it is solved.** js/core/bridge.js: across, the ball and the runner start
level and meet at the catch, so u_x = V; up, s = ut + ½at² with s = −drop at
t = T gives u_y; then u = √(u_x² + u_y²) and tan α = u_y⁄u_x. The twelve's
`flight` draws it from the point of projection.

**The stage.** Side on along the road: a concrete footbridge end on (deck,
parapet, pier), lamp posts, the road; the thrower on the deck with her hand
at the point of projection, the runner (in stone) passing beneath and running
on to the catch; the path in the displacement hue, the ball's velocity (across
dashed, up solid) and the runner's (across, dashed); the drop as a bracket, a
ring at the catch, the distance along the road.

**Parts.** (a) out (modelling, in words); (b) `uy`; (c) `u` and `alpha`.

### `two-apples` — Two apples, one tree

**Papers.** AQA 7357/2 Jun 2024 Q16 (two apples at rest on different branches
fall at the same instant; the first lands after 0.5 s, the second 0.1 s
later: they hung 1.225 m and 1.764 m up, 0.539 m — about 54 cm — apart).

**Why the twelve cannot.** They drop one thing from a height they are given;
here two fall together, the paper gives their times to the ground, and the
answer is the distance between the heights they hung at. `pair-vertical`
takes heights and asks when two meet; these never meet.

**How it is solved.** js/core/apples.js: for each apple s = ½gt² from rest
(or t = √(2h/g) from a height), the second's time as the first's plus "later",
and d = s₂ − s₁; v = gt at each landing.

**The stage.** An orchard side on, to scale: an apple tree whose two limbs
reach out over the apples' twigs, a leafy crown with more apples in it, park
trees behind; each apple falls straight down from its twig, its fall so far
dashed, its velocity solid (vertical), landing in the grass with dust and a
ring; the heights and d as brackets, d in centimetres as the paper asks.

**Parts.** One: show that d ≈ 54 → the engine's `d` (0.539 m) and `dCm` (53.9).

**Graphs.** Height–time for both (the gap constant until the first lands);
velocity–time, the two lines on top of each other until the first stops;
acceleration −g for each until it lands.

### `in-the-air-over-a-wall` — In the air for a time, over a wall

**Papers.** OCR H240/03 Jun 2019 Q8 (projected from level ground, lands after
2.4 s; horizontal velocity (5/3)d m s⁻¹; it just clears a wall d from O and
passes over it at 16 m s⁻¹: lands 4d away, vertical component 11.76 m s⁻¹,
wall 5.292 m high, d = 8.93 m).

**Why the twelve cannot.** They take numbers for the launch; here the launch
is fixed by a time of flight and a velocity in a letter, the wall's height
falls out without the letter, and the letter is found last from a speed
part-way through the flight. `wall-in-a-letter` fixes its launch by two
points in a letter, not by a time.

**How it is solved.** js/core/flighttime.js: x = Ut across with U = kd; up,
s = 0 at the landing gives the vertical component gT/2; the time to the wall
is m/k, so its height is a number; v² = U² + v_y² over the wall gives U, and
U = kd gives d. The twelve's `flight` then draws it.

**The stage, graphs.** The wall-in-a-letter's (js/render/clears.js), labelled
in d, with the wall's height in metres since it has no d in it.

### `back-past-the-start` — Back past the start

**Papers.** OCR 4728 M1 Jun 2014 Q1 (a ball thrown down at 3.5 m s⁻¹ from
5 m above horizontal ground rebounds and passes its starting point 0.87 s
after the bounce: it hits at 10.5 m s⁻¹ and rebounds at 10.0 m s⁻¹).

**Why the twelve cannot, nor the bounce as it was.** The stadium's bounce is a
restitution slider; the library's bounce took the rebound as a speed, a height
or a fraction. Here the rebound is the unknown, found from where the ball is a
time after the impact.

**How it is solved.** The bounce engine (js/core/bounce.js) with one more way
to fix the bounce: `T`, the time after the impact at which it is at the height
`y`. From the ground, y = wT − ½gT² gives the rebound speed w; the rest is the
bounce as before — the fall (v² = u² + 2as), the fraction kept, and every
moment it is at y. The run stops as it passes y after the bounce.

**The stage, graphs.** The bounce's courtyard and its graphs, unchanged.

### `bounce` — A ball that bounces

**Papers.** Edexcel M1 Jun 2014 Q3 (released from rest 2 m above horizontal
ground, rises to 1.5 m after the bounce: 6.26 m s⁻¹ just before, 5.42 m s⁻¹
just after, a velocity–time sketch down positive, 1.75 s to the second
impact; (c) the impulse on the 0.3 kg ball, found from the two speeds,
3.5 N s). Edexcel M1 Jun 2018 Q4 (thrown down from A, 2.5 m up, rebounds at
10 m s⁻¹: (a) the throw speed, 24 m s⁻¹, from an impulse of 7 N s on 0.2 kg —
which gives the impact speed, 25 m s⁻¹; (b) 0.11 s from the impact to B, 1 m
up; (c) a velocity–time sketch from A to B).

**Why the twelve cannot.** The stadium's bounce is a restitution slider on a
projectile: it never takes a rebound speed or a rebound height, never says the
speeds either side of an impact, never answers when the ball is at a height
after a bounce, and its graphs join the impact with a line.

**How it is solved.** A staged motion (js/core/stages.js): `toLevel` for the
first flight, `rebound` for each one after it, the velocity jumping at each
impact. The throw is any two of the height, the throw speed and the impact
speed (v² = u² + 2as); the bounce is any one of the rebound speed, the height
it rises to (0 = u² + 2as at the top) or the fraction it keeps. Times between
impacts are 2u⁄g; a height is s = ut + ½at² in the flight it falls in, every
root kept that is in the run.

**The stage.** A balcony on a brick wall at the start height over a hard court;
the ball at a real size sitting on the ground at impact, its shadow, a squash
and a burst as it lands; the start height and each rebound height as
displacement brackets; B as a lime line with its times ringed; each impact's
speeds in and out; the sign convention stated with an arrow.

**Graphs.** Height–time (arcs with cusps at the ground); velocity–time in the
paper's convention, the line stopping at each impact and starting again on the
other side of zero, a dashed upright between, as the mark schemes sketch it;
acceleration ±g, broken at each impact.

**What the student varies.** Released, thrown down or thrown up; height, throw
speed, impact speed; rebound speed, rebound height or fraction; impacts to
watch (1 to 6); a height to ask about, and whether the run stops the first
time it is there after the bounce; up or down positive; g.

**What makes it general.** Every one-ball vertical bounce question where the
rebound is given. Not yet: a rebound found from a later event (OCR 4728 Jun
2014 Q1, row 55: passes its start 0.87 s after the throw — the rebound speed is
the unknown). An impulse is in, as the one momentum step at the bounce
(`js/core/impulse.js`): it finds the impact speed, the rebound, or itself.

### `from-a-height` — From a cliff or a tower

**Papers.** Edexcel M1 Jun 2010 Q6 (thrown up at 14.7 m s⁻¹ from 49 m above the
ground: greatest height 60.0 m, lands at 34.3 m s⁻¹ after 5 s). Edexcel M1 Jun
2012 Q5 (thrown up from 17.5 m, lands at 28 m s⁻¹: U = 21, and 19 m above the
start at 1.30 s and 2.99 s; the part in the water is another topic). Edexcel
9MA0/32 Oct 2020 Q5 (from a 25 m cliff at 45°, lands 100 m out: U = 28,
greatest height 45 m).

**Why it is built.** A SETTING scene: the twelve's engine already solves these
(`solveLaunch`), but none of the twelve shows a cliff over the sea or a tower,
so the throw started floating in the air with nothing under it. The user's
standard is that the scene looks like the place in the question.

**How it is solved.** By the twelve's own solver and flight; the times at a
height are `timeAbove`. No physics is new.

**The stage.** Side on at one scale both ways: sky, a rock cliff with strata
and grass over the sea's swell, or a stone tower on level ground; the thrower
at the edge; the height and the landing distance as dimension lines; a height
asked about as a marker line, ringed where it is crossed; velocity with its
components (across dashed, up solid), acceleration, greatest height when asked.

**What the student varies.** The place, its height, the angle (90 up, 0
across, −90 down) and the speed — or instead the landing speed, how far out,
the time, or the time to the top (u sin θ = gt); the height may be left blank
when the time in the air is given; and a height above the throw to ask about.
Also: Edexcel IAL WME01 Oct 2021 Q6 (v = 0 at 2.5 s, lands at 7 s: u = 24.5,
the start 68.6 m up) and AQA 7357/2 Jun 2018 Q16 (35°, top after 1.5 s, lands
10 m below: u = 25.6, 3.57 s).

**What makes it general.** Every throw from a height onto level sea or ground —
and the same scene as a bridge over a river, a diving board over a pool, a
well (straight down to its water) and a rising balloon that lets a stone go
(it starts moving up at the balloon's speed). A table edge is `off-the-bench`.

### `catch-it` — Thrown, chased and caught

**Papers.** AQA 7357/2 Jun 2023 Q20 (a ball thrown from 1.8 m at 14 m s⁻¹, 60°;
a dog sets off from rest 0.2 s later and catches it 0.3 m above the sand:
caught at t = 2.59 s, 18.15 m out, so a = 6.34 m s⁻²).

**Why the twelve cannot.** Each of the twelve is one object. None has a second
moving along the ground after a projectile, starting later, to meet it.

**How it is solved.** The twelve's `flight` for the ball; the later root of
the vertical equation at the catch height gives the time; x = uₓt the place;
the dog's one equation, over its own running time t − t₀, the hidden number.

**The stage.** A beach: sky, a strip of sea, sand; the thrower standing with
the launch height marked; the dog waiting, then galloping out with its
velocity along the sand (dashed); the ball's arc with its velocity and
components; the catch ringed with its time, height and distance.

**What the student varies.** The throw (height, speed, angle), the catch
height, and the dog's delay, starting speed and acceleration — any one of the
three can be the number to find.

### `there-and-back` — There and back: a graph in segments

**Papers.** OCR 4728 M1 Jun 2011 Q4 (a car from rest to 15 m s⁻¹ in 6 s,
steady for 11 s, to rest in 2 s; the driver walks back at 2 m s⁻¹ for 20 s
to a shop, then jogs back at 5 m s⁻¹, at the car 60 s after the start:
accelerations 2.5 and 7.5 m s⁻², the car travels 225 m, 13 s in the shop).

**Why the twelve cannot.** None takes a motion as a graph of segments, and
none goes back the other way, stops, and sets off again.

**How it is solved.** Each segment is constant acceleration: a = (v − u)/t,
s = ½(u + v)t. A moving segment's missing time from where it ends (the area
from the segment it returns to sums to zero); a stop's from the total time.

**The stage.** The (t, v) graph on the stage, shaded as it is swept, above a
road with the car, its driver on foot, and the shop.

**What the student varies.** Up to six segments: who moves, the velocity each
starts at (a jump) and ends at, its time; the total time; where it ends.

### `parachute-stages` — A parachute jump in stages

**Papers.** Edexcel 8MA0/22 (AS) Jun 2019 Q1 (free fall for 3 s, then
slowing at 12 m s⁻² for 2 s, then steady to the ground; 550 m, g = 10: 30 and
6 m s⁻¹, 78.2 s at the steady speed, T = 83.2 s).

**Why it is built.** The twelve's parachute takes a steady speed and the air's
effect; this paper gives a braking time instead, which is three stages of
constant acceleration — the library's journey in stages, read downwards. No
new physics; a new scene: the drop drawn to scale from an aircraft to fields.

**The stage.** Sky, the aircraft, the fields, a height ruler, the jumper in
free fall and under the canopy, a marker where each stage begins.

**What the student varies.** g, the height or the total time, the free fall's
time or speed, the braking's rate and time or the steady speed.

### `two-in-a-plane` — Two ships, in i and j

**Papers.** Edexcel M1 Jan 2012 Q7 (boats at −4i + 8j from 2i − 8j and
18i + 12j − t(6i + 8j): P due west of Q at t = 1.25 h, 13.5 km apart). Edexcel
M1 Jun 2017 Q7 (ships at 9i − 2j and 4i + 8j from 9i + 10j and i + 4j:
bearing 103°, 10 km apart at t = 0 and 0.32 h). Edexcel IAL WME01 Jan 2019 Q2
(birds from 20i − 17j at −6i + 7j and from −8i + 9j at p(i + 2j); B south-west
of A at t = 4: bearing 319°, p = −0.5, B at 1.12 m s⁻¹).

Edexcel IAL WME01 Oct 2021 Q8 (a ship from −2i + 9j at 7 am, at 4i + 6j at
7.36: v = 10i − 5j; a lighthouse due east at 8.48 and north-east at 9: at 19i;
the ship due south of it at 19i − 1.5j).

**Why the twelve cannot.** None has two objects in a plane; the library's
"Moving in a plane" has one. A velocity can come from two positions, and a fixed point (a
lighthouse) from two sightings: where the two lines of sight cross.

**How it is solved.** Δ = r_A − r_B is linear in t: a compass direction is one
relation between its parts (linear), a distance is |Δ|² = d² (quadratic), and p
enters linearly at the given time. Bearings from tan⁻¹ by quadrant.

**The stage.** A map from above at one scale: sea (or sky), both tracks, ships
or birds pointing their way, the vector from B to A, each moment ringed, north.

### `three-models` — Braking for a sign: three models

**Papers.** Edexcel IAL WME01 Oct 2021 Q3 (25 m s⁻¹, a sign 48 m ahead,
braking at 6 m s⁻²: model 1 reaches it at 7 m s⁻¹; model 2, braking to 13 and
holding, at t = 2.77 s; model 3, after 0.2 s at full speed, at t = 2.58 s).

**Why it is built.** Each model is three stages of constant acceleration — the
library's journey engine solves each — but no scenario shows one question
under several models side by side, which is what the paper is about.

**The stage.** Three lanes of one road, the same car in each, the same
speed-limit sign; one clock; each car's time and speed at the sign.


### `off-the-bench` — Off the bench, through the foil

**Papers.** Edexcel 9PH0/01 Jun 2018 Q18(b)(iii)(iv) (a ball bearing leaves a
bench and breaks two foil strips 0.50 m apart, 0.14 s apart: 3.6 m s⁻¹; the
second strip's centre is 8.0 cm lower, but it has dropped about 9.6 cm there,
so it is not broken at its centre). Parts (i)(ii), the capacitor, are out.

**Why it is built.** The speed comes from a timing between two strips, then
the drop at the second is compared with where a strip was set: no scenario
times a speed between two gates or asks whether a point is hit at its centre,
and none is set at a bench or a table.

**The stage.** Side on, measured from the edge: the end of a laboratory bench
with the launcher on it, each strip on a clamp stand with its centre marked and
torn where the ball goes through; the gap and how much lower as dimension
lines; where it breaks the second ringed, with how far from the centre. As a
table: a table, the floor, the height and how far out it lands.

**What the student varies.** Bench or table; the speed, or the strips' gap and
time, or the height and how far out it lands; how much lower the second strip
is; the height of the edge; g.

### `wall-in-a-letter` — Over the wall, in a letter

**Papers.** OCR A H240/03 Jun 2022 Q13(b)(c)(d) (from O on level ground it
just clears a wall half of a high, a from O, and lands 3a beyond it: the angle
33.7°; with a speed of 54.6 m s⁻¹, a = 70.2; the greatest height 2a/3 = 46.8 m).
Part (a), deriving the path, is its first working row; (e) is the model card.

**Why it is built.** Every length is a letter, and the launch is fixed by two
points on the path rather than given: `over-the-wall` takes numbers and one
point. Here the letter cancels and the angle is found from the shape alone.

**The stage.** Side on: sky, level ground, O with the angle, a brick wall the
path just grazes, where it lands, the greatest height; each length labelled in
the letter and in metres at once.

**What the student varies.** Where the wall is, how high, and how far beyond it
it lands (each a multiple of a); then the speed, or a; g.

### `stage-by-stage` — Stage by stage along a line

**Papers.** AQA MM1B Jan 2013 Q1 (a car slows uniformly from 20 to 12 m s⁻¹
over 640 m, then speeds up uniformly over 1820 m in 70 s: 40 s; a deceleration
of 0.2 m s⁻²; 0.4 m s⁻²; 40 m s⁻¹; an average of 22.4 m s⁻¹ over 2460 m).
OCR A H240/03 Jun 2019 Q7 (a cyclist from rest at 1.5 m s⁻² for 4 s, then
steady: 48 m in 10 s). OCR A Physics H556/01 Jun 2019 Q19(a) (18 m s⁻¹, a
0.50 s reaction, stopped in 38 m in all: 5.59 m s⁻²). CIE 9709/42 Oct/Nov 2019
Q2 (a tractor in four stages from U: up to V in 5 s, steady 25 s, up to 12 at
0.8 m s⁻² in 5 s, to rest in 15 s; 375 m in all: V = 8 carried back from the
third stage, U = 6 from the whole distance). Edexcel IAL WME01 Oct 2023
Q2 (an acceleration–time graph from A at 8 m s⁻¹: −0.5 for 4 s, 0 for 6 s, 1.2 for
10 s, each a stage of a and t: v = 18 at B; AB = 184 m). OCR MEI H640/01 Jun 2018
Q14(i)–(iv) (from 5 to 11.4 m s⁻¹ in 4 s, uniform, until 17.8 m s⁻¹, then
steady: a = 1.6, steady from t = 8, 304.8 m in 20 s with the whole time filling
the steady stage). WJEC AS Unit 2 Jun 2018 Q11 (steady at 15 m s⁻¹ for 2
minutes, to rest at B in 12 s: AB = 1890 m; then reversing at 2 m s⁻² for 8 s and
slowing at 1.6 m s⁻² to rest at C: 18 s from B to C, the velocity below the axis).

**Why it is built.** Each stage is a SUVAT question of its own, but the next
one starts where the last ended, and a stage may be short of a number the
whole distance or time supplies. `journey-stages` is rest to rest in three set
stages; `there-and-back` is a graph of given speeds. Neither solves a stage
from whatever three it is given.

**The stage.** Side on at one scale: the race track (or road, or rails), a
numbered post where each stage begins, each stage's distance and time under
it, what it does over each, the speeds at the posts, the vehicle moving.

**What the student varies.** Car, cyclist or train; up to four stages, any
three of s, u, v, a, t each (a start left blank carries the last end); the
whole distance or time.

### `do-they-collide` — Two on a surface: do they collide?

**Papers.** AQA MM1B Jun 2014 Q7 (A from O with velocity 4i + 2j and
acceleration −0.4i; B from 11.2i with 0.4i + 0.6j and 0.2j: A is at 20i + 20j
after 10 s; the j parts are equal at t = 0 and 14, the i parts at t = 14 too, so
they collide there, at 16.8i + 28j).

**Why it is built.** `vectors-ij` is one particle; `two-in-a-plane` is two at
constant velocities. Two with accelerations make each part a quadratic, and a
collision needs the two parts' roots to agree.

**The stage.** From above at one scale both ways: the surface, grid and axes,
both curved paths, a puck for each with its velocity, the collision ringed with
its time and position.

**What the student varies.** Each particle's start, velocity and acceleration
in i and j; a time to give both positions at.

### `two-moments` — In i and j, known from two moments

**Papers.** Edexcel 9MA0/03 Jun 2018 Q8 (from O with 2i − 3j, at 7i − 10j two
seconds later: a = 1.5i − 2j, of size 2.5 m s⁻²; then a new acceleration
4i + 8.8j from that point: moving north-east 2.5 s later). Edexcel IAL WME01
Jun 2022 Q6 (velocity −i + 4j at t = 1 and 5i − 8j at t = 4: a = 2i − 4j; at
t = 3.5, v = 4i − 6j and the speed 7.21 m s⁻¹).

**Why it is built.** `vectors-ij` is given the acceleration (and one
velocity); these papers give two moments instead and the acceleration has to
come out of them, and in 9MA0/03 it then changes partway through.

**The stage.** From above at one scale both ways: the plane, grid, O and
north; the path in the displacement hue; the second moment marked, with the
change; the asked moments ringed; the puck with its velocity and acceleration.

**What the student varies.** The start, a velocity (at any time), the
acceleration or not; the second moment (a position or a velocity, and when);
a new acceleration; a time to ask about; a compass direction.

### `xt-graph` — Read the displacement–time graph

**Papers.** OCR 4728 M1 Jun 2014 Q5 (a (t, x) graph of straight pieces, the
speed 4 m s⁻¹ or at rest: from 5 m to 0 by t = 3, so T = 1.75; velocities −4, 4
and 4 at t = 2, 8, 9; 25 m travelled in 10 s; after t = 10, x = 20t − t² − 96, so
the speed is 4 again at t = 12).

**Why it is built.** `there-and-back` reads a velocity–time graph; nothing
reads a displacement–time graph, where a velocity is a gradient and a flat
piece is standing still, nor joins one to a motion given as a formula.

**The stage.** The (t, x) graph above as the paper draws it, the line below
with A and the particle moving on it, one clock.

**What the student varies.** The start and up to six corners, one time
blank; the speed of the moving pieces; velocities at three times; the
formula after the graph and a speed to find.

### `robots-closest` — Two robots on a floor: when are they closest?

**Papers.** Edexcel IAL WME01 Jun 2023 Q8 (a 50 m square floor, centre O; R
from −2i + j to 9i + 23j in 11 s, so i + 2j; S from the corner C at −i − j:
SR = (2t − 27)i + (3t − 24)j, least at t = 126⁄13 ≈ 9.69 s, about 9.15 m).

**Why it is built.** `two-in-a-plane` finds when two are due a direction or a
given distance apart; nothing finds the least distance, and nothing is set on
a floor with edges.

**The stage.** From above: the tiled floor ABCD with O, two robots and their
tracks, the vector between them now, the closest moment ringed.

**What the student varies.** Each robot's start and velocity (R's from a later
position and time instead); the floor's side.

### `two-up-letters` — Two thrown up, in letters

**Papers.** Edexcel IAL WME01 Jan 2020 Q3 (P up from O at U; at its greatest
height H, Q up from O at ½U: H = U²⁄(2g); they collide U⁄g after Q is projected,
at O itself).

**Why it is built.** `pair-vertical` takes numbers and treats the start as the
ground; here every answer is in U and g, and O is only a point they can meet
at. Run in units of U⁄g and U²⁄g, each answer is a number times its letters.

**The stage.** One vertical line through O, P and Q side by side, H marked in
letters, the collision ringed with τ and the height in letters.

**What the student varies.** Q's speed as a multiple of U; Q at P's top or a
multiple of U⁄g later; numbers for U and g, optionally.

### `two-trains` — Two trains, one journey

**Papers.** Edexcel IAL WME01 Jan 2014 Q8 (A: ⅔ m s⁻² for 30 s, steady 120 s,
slows over 30 s; B: speeds up for 90 s and slows for 90 s; both 180 s station
to station: 3000 m, so B's acceleration is 10⁄27 m s⁻²; the same speed at
t = 54 and 126; 73.3 m apart at t = 96).

**Why it is built.** `two-on-a-road` finds when two are level; this asks when
their speeds are equal and how far apart they are, with one train's hidden
acceleration fixed by the other's distance. `journey-stages` is one train.

**The stage.** Side on: two parallel tracks between two stations, both trains,
the gap between them, the moments of equal speed.

**What the student varies.** Up to three stages for each train (what it does,
for how long, its rate, its end speed); a time to ask the gap at.

### `past-the-posts` — Past the posts, one acceleration

**Papers.** Edexcel IAL WME01 Jun 2016 Q1 (a car with constant acceleration
passes P; it covers 76 m in the next 4 s and a further 219 m in the next 6 s:
76 = 4u + 8a and 295 = 10u + 50a, so a = 3.5 m s⁻², u = 12 m s⁻¹).

**Why it is built.** `stage-by-stage` solves each stretch from three of its
own numbers; here every stretch has only two, and it is the one acceleration
shared by all of them that makes a pair of simultaneous equations.

**The stage.** The stage-by-stage road with posts P, Q, R: each stretch's
distance and time under it, the car passing, the speed at each post.

**What the student varies.** Up to three stretches (distance and time); the
speed at P or the acceleration, when the paper gives one; car, cyclist or train.

### `vt-graph` — Read the velocity–time graph

**Papers.** AQA 7357/2 Jun 2018 Q12 (a 20 s velocity–time graph of straight
pieces above and below the axis: the greatest acceleration has size 3 m s⁻²; it
is back at its starting position at t = 8 and t = 14).

**Why it is built.** `there-and-back` is a story of a car and a walk with
hidden times; nothing reads a bare velocity–time graph for its steepest
gradient and the moments the area returns to zero.

**The stage.** The (t, v) graph above with its area shaded as time runs, the
line below with the object moving on it.

**What the student varies.** The start velocity and up to eight corners; a
displacement to find the times of (0 by default); a time to ask about.

### `past-two-marks` — Falling past two marks

**Papers.** AQA 7357/2 Jun 2023 Q13 (a ball falls freely past M at u and N at
3u: M to N takes 2u⁄g, and MN = 4u²⁄g; the app says M is higher than that
above the ground, as N is above it).

**Why it is built.** The twelve drop from a height to the ground; nothing
starts the clock part-way down, works between two marks the ball passes, or
puts those in letters. In numbers it is the window problem: the time to pass
a window of known height gives the speed at its top, and how far above it the
ball was let go.

**The stage.** A building wall with a window from M to N (or a cliff with two
marks), the ball dropped from rest above, each mark ringed as it passes.

**What the student varies.** Numbers or letters; two of the speeds at M and
N, the time and the distance; M's height above the ground; window or cliff.

### `thrown-towards` — Thrown towards each other

**Papers.** WJEC 1300U40-1 Unit 4 Jun 2018 Q9 (P from A at 24.5 m s⁻¹, 30°,
AB its range, 53.0 m; Q from B a second later at the same speed and angle:
level across at t = 1.75 s, both 6.43 m up, so they collide 6.43 m above the
ground).

**Why it is built.** `do-they-collide` starts both together on a surface;
`catch-it` has one runner on the ground. Here two projectiles fly at each
other in one plane, one launched later.

**The stage.** Side on: level ground, a thrower at each end, both paths, the
collision ringed (or the gap when they pass).

**What the student varies.** Each one's speed, angle and height; when B is
thrown; AB, or AB as A's range.

### `under-the-ceiling` — Under the ceiling

**Papers.** WJEC AS Unit 2 Jun 2019 Q8 (kicked straight up from 0.9 m, its
greatest height 10.9 m: u = 14 m s⁻¹, 2.9 s to the ground; in a sports hall with
an 11.5 m ceiling, a lighter ball at the same speed rises the same 10.9 m and
does not reach it).

**Why it is built.** The twelve throw up outdoors; nothing has a ceiling to
reach, or asks when and how fast it is met.

**The stage.** A sports hall side on: the floor, the ceiling with its beams,
the kicker, the ball up and down, the ceiling moment ringed.

**What the student varies.** The height it leaves from; its speed or its
greatest height; the ceiling's height.

### `boundary-catch` — A catch on the boundary

**Papers.** Not from a board's archive: the owner supplied it as a screenshot of an
online physics exam (question 4, 5 marks, and question 5, 1 mark); the board, the
paper and the session are not known, and are recorded as unknown rather than
guessed. A cricket ball struck at 23.8 m s⁻¹, 50.0° above the horizontal; a fielder
on the boundary 55.0 m away can catch it only if it arrives less than 3 m above the
height it was struck from. (Q4) Can it be caught? t = 55.0 ÷ (23.8 cos 50°) =
3.595 s; the height then 23.8 sin 50° × t − ½gt² = 2.15 m with g = 9.81 (2.21 m
with 9.8): under 3 m, so yes. (Q5) With m = 0.140 kg, p = mv = 3.332 ≈ 3.3 N s.

**Why the others cannot.** `over-the-wall` reads a projectile at one point and
says whether it clears a top; here the question is the opposite — whether it
arrives *below* a height at a distance, with a third outcome (back down before the
boundary, never reaching the fielder on the full) — and it adds the one-step link
p = mv. Built new, as the library rule says, on target.js's `flight`.

**How it is solved.** js/core/boundary.js: uₓ = u cos θ, u_y = u sin θ; t = d ÷ uₓ;
y = u_y t − ½gt²; caught if 0 ≤ y < L, over if y ≥ L, short if it is back at its own
height (y = 0) before the boundary. Then H = u_y² ÷ 2g, T = 2u_y ÷ g, R = uₓT on
level ground (56.9 m here: it would have come down just over the rope), and
p = mv just after the hit. The verdict is typeset by the engine as an exam answer.

**The stage.** The composer's cricket ground (js/render/places.js `cricket`, now
taking `pavilionX`): the square, the stumps, the outfield in mown bands. New in
js/render/cricket.js: a batter in whites, pads with their canes and straps, gloves
and a helmet with its grille, the bat with grip, splice and blade, swung through
the ball as the clock starts and on into the follow-through; a fielder in whites
and a sun hat on the rope, ready, rising to the height the engine found and closing
the hands on it, or leaping at a ball over the reach, or stooping at one that falls
short; the rope as an arc of the oval; the boards and a raked stand with its crowd,
roof and floodlight. The reach is a band at the boundary, the height there a
dimension in the displacement's hue, the 55 m a dimension along the ground. At the
true scale a person is a few pixels, so two lenses show the batter (the swing, θ)
and the boundary (the reach, the fielder, the catch with its burst) enlarged.

**What the student varies.** u, θ, the distance to the boundary, the reach L, the
mass (optional, for p), g. u = 26 carries the fielder (12.4 m up at the rope, down
67.9 m out); u = 20 comes down 40.2 m out, 14.8 m short.
