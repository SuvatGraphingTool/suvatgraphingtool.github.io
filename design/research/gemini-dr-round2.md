# Gemini Deep Research, round 2 — every A-level mechanics question, mapped

Asked 30 Dec 2026 in Gemini (Deep Research), report "A-Level Mechanics Coverage Map"
(https://gemini.google.com/app/8295e9dc37214cc1). A digest: what it found, then what it means
for Ask Suvat. Its numbers ("typical magnitudes") are its own heuristics unless it cites a paper.

## The finding

Every examinable mechanics question across A-level Maths (Edexcel 9MA0, AQA 7357, OCR H240,
OCR MEI H640), IAL M1–M3, Further Maths (Edexcel 9FM0, AQA 7367, OCR Y543, MEI Y421/Y431) and
A-level Physics (AQA 7408, OCR H556, Edexcel 9PH0) falls into **55 archetypes in 11 topics**, plus
3 extras (damping and resonance, rotational dynamics, dimensional analysis).

A staged constant-acceleration engine with instant impulse/restitution collisions covers **29 of
the 55**: most of single-subject A-level Maths. The other 26 need four small modules:

1. **Closed-form parametric** — uniform circles (C1–C3), SHM (E3), calculus trajectories (V1–V2).
2. **Fixed-step RK4 + bisection events** — a(v), a(x), constant power F = P/v, kv / kv² drag,
   variable force and impulse pulses (V3, I5, W2–W5, X1); elastic strings going slack (E2, E4);
   vertical circles and leaving a sphere, switching to a projectile when T or R reaches 0 (C4–C6).
3. **Event detection** — string slack, losing contact, a hanging mass hitting the floor (T → 0),
   tipping.
4. **Statics / sketch solver** — beams, ladders, hinges, pegs, couples, bead on a string, elastic
   equilibrium, centres of mass, topple-or-slide (F6, M1–M5, E1, CM1–CM4, X3).

g: 9.8 for every Maths board, **9.81 for Physics**; the reader should tag which, unless the
question gives g.

Modelling words map to flags: particle, rod, lamina, uniform, light, inextensible, smooth
(μ = 0), rough, bead, peg/pulley.

## The 55, and the module each needs

| Topic | Archetypes | Staged engine? |
|---|---|---|
| Kinematics | K1 one-stage SUVAT · K2 multi-stage journey and graphs · K3 vertical throw/drop (+ bounce) · K4 two meeting/overtaking | yes |
| Variable acceleration | V1 s, v, a in t · V2 r(t) in i, j · V3 a = f(v) or f(x) | no — parametric / RK4 |
| Projectiles | P1 ground to ground · P2 from a height · P3 over a wall/net, at a target · P4 onto an inclined plane · P5 released from a moving carrier | yes |
| Forces | F1 plane, smooth/rough, pushed at an angle · F2 lift and scales · F3 tow bar, trailer, decoupling (negative T is thrust) · F4 Atwood (heavier hits floor → slack → lighter rises freely) · F5 table-edge / slope pulley · F7 parachute, constant resistance | yes |
| | F6 bead on a string | no — statics |
| Moments | M1 beam on supports, tilting · M2 ladder · M3 hinged rod and cable · M4 rod on a peg · M5 couples | no — statics |
| Momentum | I1 coalesce · I2 restitution · I3 successive impacts, wall rebounds · I4 vector impulse · I6 oblique wall · I7 oblique spheres · I8 recoil, explosion | yes |
| | I5 variable impulse ∫F dt | no — RK4/quadrature |
| Energy | W1 work–energy on a rough slope | yes (+ energy readout) |
| | W2 constant power · W3 swing/track with drag · W4 kv, kv² · W5 F(x) | no — RK4 |
| Circular | C1 horizontal circle · C2 conical pendulum, bowl · C3 banked track | no — parametric |
| | C4 vertical circle on a string/loop · C5 rod/bead · C6 leaving a sphere, hump bridge | no — RK4 + events |
| Elastic / SHM | E1 equilibrium | statics |
| | E2 bungee, catapult · E3 SHM · E4 free fall then SHM | parametric / RK4 + events |
| Centres of mass | CM1 particles, laminas · CM2 solids of revolution · CM3 suspended body · CM4 topple or slide | statics |
| Vectors, relative | RV1 vector SUVAT, bearings · RV2 closest approach · RV3 interception · RV4 river, crosswind | yes |

Rules it says mark schemes punish: clamp braking at v = 0 (no reversal without a force that
reverses it); e relates speeds, so e = √(h_after / h_before); in a pulley, split the phase the
instant the hanging mass lands; at T ≤ 0 or R ≤ 0 on a circle, leave on the tangent.

## Student wording it lists (for the alias table)

lorry/HGV/truk/lory, lift/elevator/elavator, chucked/lobbed/yeeted/slung, slop/rampp/inclined
plain, pully/puley/pegg/strng/tenion, aeroplane/plane/proppeler/propellor/helicoopter/ballon,
lader/plnak/heinge/equilibruim, bungie/bunji/elastc/modulous/natural lenght/extention,
spehre/sfere/colision/collison/restituton/obliqe, resistence/air resitance/driveing/breking,
releasd/droped/snaped/rebond/colided/stuck togther/coalesed.

## Where Ask Suvat stands against it (30 Dec)

- **Staged engine** (`js/scene/engine.js`: fly, drive, ride, slide, swing, spring, wait, fire):
  K1–K4, P1–P3, P5, F1, F2, F7, I1–I3, I6, RV1, RV4 are drawn. `swing` and `spring` already
  integrate a pendulum and a spring, so C4 and E2/E3 are partly there.
- **Sketch path** (`js/scene/sketch.js`, 38 laws in `laws.js`): anything with laws and no course
  — statics, pulleys, circles, power — is solved and drawn in 2D, not animated in 3D.
- **Gaps to build, in order of how often they come up:** P4 projectile onto a slope; F4/F5
  pulleys animated with the slack phase; C1–C3 circles animated; E3/E4 SHM and bungee;
  W2/W4 power and drag (RK4); M1–M4 statics as a proper picture; V1–V2 calculus motion;
  RV2/RV3 closest approach and interception.
