// scene.js — the side-on view: a cross-section of the stadium, cut along the
// plane the flight happens in, with the motion standing in it.
//
// Colour carries meaning and nothing else does: velocity is one hue,
// acceleration another, displacement a third. Horizontal and vertical
// components share their quantity's hue and are told apart by a dashed stroke.
// The scenery is deliberately held to low chroma so those hues always win.
//
// TWO COORDINATE SYSTEMS, and it matters which is which:
//   FLIGHT x   metres from the launch point, what the physics talks about
//   SECTION u  metres along the cutting plane, what the world is built in
// They differ by one constant, `u0`, which the launch site supplies. Every
// axis label the student reads is in flight x; every piece of scenery is
// placed in section u. Nothing is ever converted twice.

import { fitCanvas, palette, stroke, arrow, dot, ballSprite, parachutist, ballRadius, markRadius, clearance, fmt, niceStep, clamp, labels, cssVar, moverAt, movers } from './util.js';
import { trackAt } from './tracks.js';
import { timeAbove, lineFacts } from '../core/projectile.js';
import { T, num } from '../notation.js';
import { slice, siteFor, siteMap, deckProfile } from '../world/world.js';
import { D } from '../world/dims.js';
import * as W2 from './world2d.js';
import { BRANCHES, gripY } from './backdrops.js';

export function createCamera() { return { cx: 0, cy: 0, scale: 8, fit: true, touched: false }; }

/**
 * How much of the place survives the wash that pushes it behind the flight.
 *
 * The thing you are meant to be looking at on this screen is the trajectory,
 * and at full strength the stands, seats and roof were competing with it on
 * equal terms. This is low enough that the path and its annotation lines sit
 * clearly in front, and high enough that the stadium is still legible as a
 * place rather than a smear — which matters, because being somewhere real at
 * a scale you can judge is the other half of what the view is for.
 */
const WORLD_BACK = 0.58;

/* ── one view, and the way back to it ──────────────────────────
   There used to be three: Pitch, which rode along beside the ball at a fixed
   26 m span, Stadium, which was the fit, and Wide, which pulled back to the
   road and the station at 900 m. Three cameras to choose between, and the
   choice was never a question a student actually had — they want to see the
   flight. Two of the three could only ever show them less of it: Pitch
   cropped the arc to whatever fitted in 26 m and then moved while they were
   reading it, and Wide shrank a 40 m throw to a scratch on the far side of a
   district nobody had asked about.

   What is left is the fit — the frame autoFit works out below, which holds
   the whole flight and as much of the place as the flight's own size earns —
   and one button that returns to it. Pan and zoom are untouched: the view is
   still yours to move, and this is how you get back, as is a double-click.

   `heldSpan` is cleared deliberately. It exists so that two comparable
   launches get the identical frame (see the long note above autoFit), which
   is right when a flight has just been fired and wrong when somebody has
   asked, in as many words, to see THIS flight framed. */
export function fitView(cam) {
  cam.fit = true;
  cam.touched = false;
  cam.heldSpan = null;
  cam.wantSpan = null;
}

/* ── moving the camera, rather than teleporting it ──────────────────────
   A zoom that jumps is a zoom you have to re-read from scratch; a zoom that
   travels keeps you oriented the whole way. Scale is eased in LOG space,
   because zoom is multiplicative — linear easing crawls at the wide end and
   bolts at the close end. Panning and orbiting stay immediate: a drag is a
   direct manipulation and lag in one feels like a fault. */
/* ── when the camera counts as moving ───────────────────────────────────
   `cam.moving` means the view is travelling. All it does now is keep the
   frame loop asking for frames; it used to turn the scenery cheap as well,
   which is what the long note at the top of drawSection is about.

   It was rewritten from scratch every frame against a threshold a single
   wheel tick straddles: deltaY = 1 gives r ≈ −0.0016, above 0.0008 for
   exactly one frame and below it the next. So the flag alternated true,
   false, true, false between consecutive frames — and anything keyed on it
   alternated with it, which was the flicker.

   It is latched now. Motion sets it; it clears only after the camera has been
   still for DWELL, so it cannot chatter. And it is cleared explicitly in the
   two places that used to leave it stale: the early return below, and the end
   of a drag. easeCamera returns early whenever there is nothing to ease, which
   is most frames, so a flag left true there stayed true indefinitely. */
const DWELL = 180;                       // ms of stillness before it settles

function setMoving(cam, moving) {
  const now = performance.now();
  if (moving) { cam._stillSince = 0; cam.moving = true; return; }
  if (!cam.moving) return;
  if (!cam._stillSince) cam._stillSince = now;
  if (now - cam._stillSince >= DWELL) { cam.moving = false; cam._stillSince = 0; }
}

export function easeCamera(cam, dt) {
  if (!cam.want) { setMoving(cam, false); return cam.moving; }
  const k = 1 - Math.exp(-dt * 9.5);
  let moving = false;
  if (cam.want.scale != null) {
    const r = Math.log(cam.want.scale / cam.scale);
    if (Math.abs(r) > 0.0008) { cam.scale *= Math.exp(r * k); moving = true; }
    else cam.scale = cam.want.scale;
  }
  for (const key of ['cx', 'cy']) {
    if (cam.want[key] == null) continue;
    const d = cam.want[key] - cam[key];
    const span = 40 / cam.scale;
    if (Math.abs(d) > span * 0.002) { cam[key] += d * k; moving = true; }
    else cam[key] = cam.want[key];
  }
  // A travelling camera invalidates the scenery cache on every frame. It used
  // to repaint a cheaper world while it did; it repaints the same one now.
  setMoving(cam, moving);
  // Keep reporting a frame while the dwell runs down, so the camera's last
  // step is never the one that gets dropped.
  return moving || cam.moving;
}
const snapWant = (cam) => { cam.want = { scale: cam.scale, cx: cam.cx, cy: cam.cy }; };

/* ── fitting, once ───────────────────────────────────────────────────────
   The brief is explicit: fit before launch and do not rescale during it. A
   camera that keeps rescaling turns a fast launch and a slow one into the
   same picture, which destroys the one thing the view exists to show.

   That brief is right and it is kept. What was wrong was HOW it was kept: a
   single floor of 96 m, which meant every flight from about 0.1 m to 85 m got
   the identical frame. That is not preserving a comparison. Two throws of
   40 m and 60 m are worth comparing and a 0.4 m one has nothing to do with
   either; giving all three the same picture refuses to show the third at all.

   So the band STICKS rather than being fixed. The frame a flight needs is
   worked out honestly, and then: if the frame already on screen still holds
   this flight, and this flight fills at least 45% of it, the frame does not
   move at all. Launch 60 m and then 30 m and you get the identical picture,
   which is the comparison the brief is protecting and exactly the case it
   cares about. Launch 60 m and then 0.4 m and the band is abandoned, because
   two flights that far apart were never comparable and pretending otherwise
   just hides the second one.

   That is the whole fix. No floor, so nothing is given a frame two hundred
   times its own size; no rescaling during a flight, so a fast launch and a
   slow one of similar size still look like each other; and the scale bar and
   the width caption already on screen say which frame you are in, which is
   what makes leaving the band safe.

   Written up in design/flight-view.md. */

/** The frame this flight needs, or the one already up if it still fits. */
function heldSpan(want, held) {
  return (held && want <= held && want >= held * 0.45) ? held : want;
}

function autoFit(cam, flights, markers, w, h, u0, section) {
  let uLo = u0, uHi = u0, yHi = 0;
  for (const f of flights) {
    if (!f) continue;
    const end = f.pos(f.tMax);
    const reach = isFinite(end.x) ? end.x : f.horiz * f.tMax;
    uLo = Math.min(uLo, u0 + Math.min(0, reach), u0 + Math.min(0, isFinite(f.range) ? f.range : 0));
    uHi = Math.max(uHi, u0 + Math.max(0, reach), u0 + Math.max(0, isFinite(f.range) ? f.range : 0));
    yHi = Math.max(yHi, f.apexHeight, f.params.h);
  }
  if (markers?.obstacle) { uHi = Math.max(uHi, u0 + markers.obstacle.x + 4); uLo = Math.min(uLo, u0 + markers.obstacle.x - 4); yHi = Math.max(yHi, markers.obstacle.height); }
  if (markers?.target)   { uHi = Math.max(uHi, u0 + markers.target.x + 4);   uLo = Math.min(uLo, u0 + markers.target.x - 4);   yHi = Math.max(yHi, markers.target.y); }
  if (markers?.heightLine != null) yHi = Math.max(yHi, markers.heightLine);

  /* THE PLACE IS HALF THE SUBJECT, so the frame has to contain some of it.
     Fitting the flight alone gave a third of the canvas to empty sky, ninety
     pixels to the south stand and four hundred and eighty to the north one.
     The bowl is brought into the fit, weighted so it widens the frame without
     ever shrinking the flight to a scratch. */
  // The flight's own width, used to weight how much of the place is pulled
  // into the frame. It used to be floored at 12 m, which on a half-metre
  // throw pulled in a metre and a half of stadium either side and trebled the
  // frame before anything else had a say.
  const flightSpan = uHi - uLo;
  if (section) {
    let bLo = Infinity, bHi = -Infinity, bTop = 0;
    for (const deck of section.decks) {
      for (const el of deckProfile(deck)) {
        bLo = Math.min(bLo, el.u0, el.u1); bHi = Math.max(bHi, el.u0, el.u1);
        bTop = Math.max(bTop, el.y0, el.y1);
      }
    }
    for (const wing of section.roof.wings) {
      bLo = Math.min(bLo, wing.outerU, wing.inner); bHi = Math.max(bHi, wing.outerU, wing.inner);
    }
    if (isFinite(bLo)) {
      bTop = Math.max(bTop, section.roof.fasciaTop);
      // Pull the frame towards the bowl by at most 45% of the distance. A
      // 20 m throw does not get a 250 m frame; a 100 m one gets its stadium.
      const k = clamp(flightSpan / 170, 0, 0.45);
      uLo += (Math.max(bLo, uLo - flightSpan) - uLo) * k;
      uHi += (Math.min(bHi, uHi + flightSpan) - uHi) * k;
      // The roof used to be forced into the frame at 34% of its height NO
      // MATTER WHAT, which on a two-metre flight meant sixteen metres of
      // stand above a motion you could not see. It is pulled in on the same
      // sliding weight as the width, and at the small end it is not pulled in
      // at all — if you are looking at half a metre you are not looking at
      // the stadium.
      yHi = Math.max(yHi, bTop * clamp((flightSpan - 20) / 120, 0, 1));
    }
  }

  // THE ONE NUMBER THAT DECIDES THE FRAME, and the only place the old 96 m
  // floor lived. A flight with no width at all — thrown straight up — still
  // needs some, so the height has a say in it.
  //
  // There is still a floor, but it is the right one: THE OBJECT'S OWN SIZE.
  // Zooming into a 15 cm flight until it fills the frame puts a football
  // across most of the motion, and a ball bigger than the motion is no more
  // readable than a motion too small to see. Fourteen ball widths is close
  // enough to look at and far enough to still be a ball.
  const FLOOR = D.prop.ball * 14;
  const want = Math.max((uHi - uLo) * 1.2, yHi * 0.9, FLOOR);
  const spanU = heldSpan(want, cam.heldSpan);
  cam.heldSpan = spanU;
  const spanY = Math.max(spanU / 5, yHi * 1.26);
  const sU = (w - 130) / spanU, sY = (h - 128) / spanY;
  const scale = Math.max(0.004, Math.min(sU, sY));
  // The ground sits as low as the chrome below it allows, always. Nothing in
  // this model goes below the ground, so any space under the datum is spent
  // on earth nobody needs to look at.
  const BOTTOM = 74;                      // range bar, its label, the scale bar
  const target = { scale, cx: (uLo + uHi) / 2, cy: (h - BOTTOM - h / 2) / scale };
  cam.fit = false;

  // A FIT TRAVELS. It used to end in snapWant, so the whole thing happened
  // between one frame and the next and a launch was an instant cut — which
  // reads as a bug rather than as a camera. Band changes already ease through
  // easeCamera, so the launch fit goes the same way and the view arrives
  // instead of appearing.
  //
  // The very first fit of a session has nothing to travel FROM — the camera
  // is still at its construction defaults — so that one lands directly.
  //
  // `_plate` is which renderer last fitted this camera, and crossing between
  // the two lands the fit rather than easing it: a beach 28 m wide and a
  // stadium 250 m wide have no journey between them worth watching. See
  // fitPlate in js/render/exhibit.js.
  cam.want = target;
  if (!cam.placed || cam._plate !== false) {
    cam.scale = target.scale; cam.cx = target.cx; cam.cy = target.cy;
  } else setMoving(cam, true);
  cam.placed = true;
  cam._plate = false;
}

export function render(canvas, cam, o) {
  const { traj: f, second, ghost, t, show, markers = {}, scenario, fired = true,
          resolve = null, hover = null, hoverMark = null } = o;
  if (!f) { return null; }
  const { ctx, w, h } = fitCanvas(canvas);
  const P = palette();
  const L = labels();
  const tn = W2.tones();
  const site = siteFor(scenario?.id);
  const { u0 } = siteMap(site);
  const list = [f, second].filter(Boolean);
  const section = slice({ axis: site.axis, at: site.at, dir: site.dir });
  if (cam.fit) autoFit(cam, list, markers, w, h, u0, section);

  /* section coordinates on the left, flight coordinates on the right */
  const su = (u) => w / 2 + (u - cam.cx) * cam.scale;
  const sy = (y) => h / 2 - (y - cam.cy) * cam.scale;
  const pu = (X) => (X - w / 2) / cam.scale + cam.cx;
  const py = (Y) => (h / 2 - Y) / cam.scale + cam.cy;
  const sx = (x) => su(u0 + x);
  const px = (X) => pu(X) - u0;
  const M = (p) => ({ x: sx(p.x), y: sy(p.y) });
  const groundY = sy(0);
  const span = w / cam.scale;

  /* ── the world, painted once and kept ─────────────────────────────── */
  // The key includes the camera, so a pan repaints the world every frame.
  //
  // It used to carry `cam.moving` as well, and ask drawSection for a cheaper
  // world while the pointer was down. Nothing is cheaper now — see the note
  // at the top of drawSection — and a flag in the key that changes nothing in
  // the drawing is worse than useless: the moment the camera settled, the key
  // flipped from 'lo' to 'hi' at the same scale and the same centre, missing
  // the cache and repainting the identical frame.
  const key = [w, h, document.documentElement.dataset.theme, cam.scale.toFixed(4),
               cam.cx.toFixed(2), cam.cy.toFixed(2), scenario?.id].join('|');
  const bg = W2.layer('section', w, h, key, (g) => {
    W2.drawSection({ ctx: g, w, h, span, scale: cam.scale, sx: su, sy, px: pu, py,
                     section, tn, L: null });
  });
  // PUSH THE PLACE BACK. The stands, the seats, the roof and the surfaces are
  // all painted at full strength, and against that the trajectory is one more
  // line among hundreds rather than the subject. The whole world arrives as a
  // single drawImage, which honours globalAlpha, so one number moves all of it
  // at once — no change to world2d.js and no invalidation of the layer cache.
  //
  // It is not erased, because it is half the subject: the comment at the top
  // of autoFit says why a flight is shown somewhere real, and that still
  // holds. A wash of --surface over the top keeps the far detail legible while
  // dropping its contrast, which reads as distance rather than as fog.
  // fitCanvas has already filled the canvas with --surface, so ONE alpha on
  // the drawImage is the whole operation: what lands is WORLD_BACK of the
  // world over (1 − WORLD_BACK) of the surface colour. Washing it a second
  // time with a fillRect squares the effect and erases the place.
  ctx.save();
  ctx.globalAlpha = WORLD_BACK;
  ctx.drawImage(bg, 0, 0, w, h);
  ctx.restore();

  // THE GROUND IS NOT SCENERY. It is the thing the ball hits, so it is
  // painted here, after the wash, at full strength — which is also why it is
  // not inside the cached layer above. See ground() in world2d.js for what
  // used to be down there instead.
  W2.ground({ ctx, w, h, sx: su, sy, tn, section });

  /* ── readability chrome ───────────────────────────────────────────── */
  if (show.grid) metreGrid({ ctx, w, h, su, sy, pu, py, cam, P, L, u0 });
  if (show.ruler !== false) W2.heightRuler({ ctx, w, h, sy, py, scale: cam.scale, tn }, L,
    Math.max(f.apexHeight, f.params.h, D.roof.fasciaTop, markers.heightLine ?? 0));

  /* ── height line, fence, target ───────────────────────────────────── */
  if (markers.heightLine != null) {
    const Y = sy(markers.heightLine);
    const grabbed = hoverMark === 'heightLine';

    // THE REGION IS BOUNDED BY THE CURVE, not by a box around it. It used to
    // be a fillRect from apex height down to the line, which shaded the whole
    // rectangle the arc sits inside — including a large area ABOVE the
    // parabola, outside the curve entirely. The answer the student is being
    // shown is an area under an arc and over a line, so draw that: walk the
    // trajectory between the two crossings and close the path along the line.
    //
    // Sampling through f.pos also fixes a second thing. The old corners were
    // computed as `f.horiz * t`, which ignores a bounce's x-offset, so the
    // band drifted off the path the moment restitution was switched on.
    const bandT = fired ? timeAbove(f, markers.heightLine) : null;
    if (bandT && bandT.above > 1e-9) {
      const n = 96;
      ctx.save(); ctx.globalAlpha = .14; ctx.fillStyle = P.mark;
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const tt = bandT.t1 + ((bandT.t2 - bandT.t1) * i) / n;
        const q = M(f.pos(tt));
        i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y);
      }
      ctx.lineTo(sx(f.pos(bandT.t2).x), Y);
      ctx.lineTo(sx(f.pos(bandT.t1).x), Y);
      ctx.closePath(); ctx.fill(); ctx.restore();
      L.add(`above for ${fmt(bandT.above, 2)} s`,
            sx(f.pos((bandT.t1 + bandT.t2) / 2).x), Y - 24,
            { color: P.mark, align: 'center', pri: 7, size: 18 });
    }
    // the times it is AT the line, which papers ask for as often as the time
    // above it: one to each side, so a straight-up throw's two crossings (one
    // above the other, at the same x) do not land on each other, each saying
    // which way it was going. Not after a bounce: timeAbove follows the first
    // arc only, and the later arcs cross the line again.
    const ends = bandT && bandT.above > 1e-9 && !(f.bounces > 0)
      ? [[bandT.t1, 'up', bandT.t1 > 1e-9], [bandT.t2, 'down', bandT.t2 < f.tMax - 1e-9]].filter((e) => e[2]) : [];

    stroke(ctx, [{ x: 0, y: Y }, { x: w, y: Y }],
           { color: P.mark, width: grabbed ? 3.6 : 2.8, dash: [10, 7], alpha: grabbed ? 1 : .92 });
    ends.forEach(([tt, way], i) => {
      const X = sx(f.pos(tt).x);
      dot(ctx, X, Y, 4.5, { fill: P.surface, stroke: P.mark, width: 2.2 });
      // the answer the question asked for: placed before anything else
      const right = ends.length === 1 ? true : i === 1;
      L.add(`${way} at ${T`t = ${fmt(tt, 2)} [s]`}`, X + (right ? 12 : -12), Y + 20,
            { color: P.mark, align: right ? 'left' : 'right', pri: 13, size: 15, weight: 700, maxPush: 40, push: 'down' });
    });
    const snapped = snapName(markers.heightLine);
    // from a height, also how far above (or below) the start it is: papers
    // give the line that way ("19 m above A")
    const lf = lineFacts(f, markers.heightLine);              // js/core: rule 4
    const rel = !(Math.abs(f.params.h || 0) > 1e-9) ? ''
      : lf.atStart ? 'the height it starts from'
      : `${T`${num(Math.abs(lf.rel), 2, { trim: true })} [m]`} ${lf.rel > 0 ? 'above' : 'below'} the start`;
    const also = [snapped, rel].filter(Boolean).join(', ');
    L.add(`${fmt(markers.heightLine, 1)} m${also ? ` — ${also}` : ''}`,
          w - 12, Y, { color: P.mark, align: 'right', pri: 6, size: 17 });
    heightGrip(ctx, 76, Y, P, grabbed);
  }

  if (markers.obstacle) {
    defensiveWall({ ctx, sx, sy, tn, scale: cam.scale }, markers.obstacle);
    const X = sx(markers.obstacle.x), Yt = sy(markers.obstacle.height);
    stroke(ctx, [{ x: X, y: groundY }, { x: X, y: Yt }], { color: P.mark, width: 4 });
    stroke(ctx, [{ x: X - 22, y: Yt }, { x: X + 22, y: Yt }], { color: P.mark, width: 3 });
    dot(ctx, X, Yt, 7, { fill: P.surface, stroke: P.mark, width: 2.5 });
    const clears = clearsObstacle(f, markers.obstacle);
    if (!fired) L.add(`wall ${fmt(markers.obstacle.height, 2)} m · drag me`, X, Yt - 26, { color: P.mark, align: 'center', pri: 5, size: 16 });
    else L.add(clears ? 'clears it' : 'hits it', X, Yt - 26,
      { color: clears ? P.good : P.bad, align: 'center', pri: 9, weight: 600, size: 19 });
  }

  /* ── the target ───────────────────────────────────────────────────────
     Two different things wear this ring, and labelling them the same way
     teaches the wrong physics.

     A FIXED TARGET is a thing to hit, and hit or missed is the answer.

     AN AIM POINT is not. Where `scenario.aimAtTarget` is set the object at
     the target FALLS the instant the shot leaves, so the ring marks where it
     HUNG — and the shot is supposed to arrive below that ring, by exactly the
     ½gt² both of them fell. Labelling the ring "missed" because the path does
     not pass through it would be calling the whole demonstration a failure at
     the moment it succeeds. So the ring says what it is, the straight line of
     aim is drawn through it, and the verdict comes from the ending card,
     which gets it from js/core/intercept.js. */
  if (markers.target) {
    const p = M(markers.target);
    const aimed = !!scenario?.aimAtTarget;
    if (aimed) {
      // The line the shot was aimed ALONG, from the muzzle through the ring
      // and out the far side — which is where the object would have been
      // caught with no gravity. The gap between it and the arc below is the
      // shared fall, and it is the whole lesson.
      const l = M({ x: 0, y: f.params.h });
      const far = 1.22;                    // a little past, so it reads as a line
      stroke(ctx, [{ x: l.x, y: l.y },
                   { x: l.x + (p.x - l.x) * far, y: l.y + (p.y - l.y) * far }],
             { color: P.faint, width: 1.8, dash: [8, 7], alpha: 0.85 });
      dot(ctx, p.x, p.y, 13, { stroke: P.mark, width: 3 });
      dot(ctx, p.x, p.y, 4, { fill: P.mark });
      L.add(fired ? 'aimed here — it dropped from it' : 'aimed here — drag me',
            p.x, p.y - 28, { color: P.mark, align: 'center', pri: 9, size: 17, weight: 600 });
    } else {
      const hit = fired ? passesThrough(f, markers.target) : null;
      const col = hit == null ? P.mark : hit ? P.good : P.mark;
      dot(ctx, p.x, p.y, 13, { stroke: col, width: 3 });
      dot(ctx, p.x, p.y, 4, { fill: col });
      L.add(hit == null ? 'target — drag me' : hit ? 'hit' : 'missed',
            p.x, p.y - 28, { color: hit ? P.good : col, align: 'center', pri: 9, size: 18, weight: 600 });
    }
  }

  /* ── the gap the subject keeps around itself ──────────────────────────
     THE BALL HAS TO WIN, and being drawn last is not enough to make it. One
     flight crosses sky, lit grass, orange seats, dark concrete, roof fascia
     and bare earth in a single arc, and against two or three of those the
     ball and the ring that finds it were the same tone as whatever they
     happened to be over: measured on a throw from the upper tier, the band
     immediately outside the ring differed from the scenery beyond it by six
     luminance levels out of 255.

     So a soft ring of the page's own background goes down FIRST — before the
     path, before the vectors, before the second object — and everything that
     belongs to the flight is then drawn on top of it. That ordering is the
     whole trick: the gap carries the ball, the last of its trail and the root
     of its velocity arrow as one group, so what reads as standing in front of
     the stand is the thing and its annotation together rather than a ball
     with a pale notch bitten out of its own trail.

     Where the background already IS that colour — the sky, most of the time —
     it costs nothing and shows nothing, which is why it never has to work out
     what is back there. See clearance() in util.js. */
  {
    const mr = markRadius(cam.scale);
    const b0 = M(f.pos(fired ? t : 0));
    clearance(ctx, b0.x, b0.y, mr);
    if (second) {
      const s0 = M(second.pos(clamp(t, 0, second.tMax)));
      clearance(ctx, s0.x, s0.y, mr);
    }
  }

  /* ── second object ──────────────────────────────────────────────────
     BOTH EXPERIMENTS REACH THIS NOW. The released round and the falling
     monkey are each a second flight derived from the first, and this is what
     draws them: the whole path dashed in its own hue, the object itself on
     it, and the scenario's own word for what it is.

     The hue is the one thing that is NOT about a quantity anywhere on this
     canvas, and it is the exception that proves the rule — two balls both
     ringed in velocity orange are two balls you cannot tell apart. */
  if (second) {
    stroke(ctx, second.path(200).map(M), { color: P.second, width: 3.4, dash: [9, 6], alpha: .9 });
    const q = M(second.pos(clamp(t, 0, second.tMax)));
    ballSprite(ctx, q.x, q.y, ballRadius(cam.scale), { ring: P.second });
    L.add(o.secondLabel || 'second object', sx(second.range), groundY - 22,
          { color: P.second, align: 'center', pri: 3, size: 17 });
  }

  /* ── the path ─────────────────────────────────────────────────────── */
  if (ghost && show.path) stroke(ctx, ghost.map(M), { color: P.faint, width: 2.8 });

  // The path is TRACED behind the object as it goes. Nothing is drawn ahead of
  // it, so the student watches the shape appear rather than reading it off.
  if (show.path && fired) {
    const flown = f.path(260, t).concat([{ t, ...f.pos(t) }]).map(M);
    // A casing in the surface colour under the path. The trajectory crosses
    // sky, lit grass, dark seating and bare earth in one stroke; without it
    // there is always some background it nearly matches.
    stroke(ctx, flown, { color: P.surface, width: 6.2, alpha: 0.5 });
    // The path is where it HAS been, so it is the quieter of the two velocity
    // shades and the thinner of the three strokes it used to share a weight
    // with. The vector below sits on top of it in --vel-vec.
    stroke(ctx, flown, { color: P.vel, width: 3.4 });
  }

  /* ── markers at equal time steps ──────────────────────────────────── */
  // `scenario.secondMarks` chose one-second marks instead of ten equal ones.
  // No scenario has ever set it, so only the ten-equal branch was reachable.
  if (fired && show.ticks) {
    const marks = f.ticks(10);
    // Filled, in the path's own hue, ringed in the ground colour — the
    // theme's chart markers. They sit ON the flight, so they are velocity's.
    for (const k of marks) {
      const p = M(k);
      dot(ctx, p.x, p.y, 4.6, { fill: P.vel, stroke: P.surface, width: 2 });
    }
  }

  /* ── greatest height and range ────────────────────────────────────── */
  if (show.apex && f.apexInFlight) {
    const a = M({ x: f.horiz * f.tApex, y: f.apexHeight });
    // an open tick across the curve, so it reads as a place on the path
    stroke(ctx, [{ x: a.x, y: a.y - 9 }, { x: a.x, y: a.y + 9 }], { color: P.ink, width: 2 });
    stroke(ctx, [{ x: a.x - 7, y: a.y }, { x: a.x + 7, y: a.y }], { color: P.ink, width: 2 });
    L.add(`greatest height ${fmt(f.apexHeight, 2)} m`, a.x, a.y - 26, { color: P.ink, align: 'center', pri: 8, size: 19, weight: 600 });
  }

  // A vertical launch has no horizontal displacement to bracket — a bar of
  // zero width labelled 0.00 m is noise, not information.
  // The bracket measures what has HAPPENED, not what is going to. Drawing the
  // full range while the ball is halfway there puts a tick on empty grass
  // 56 m ahead of the object and claims it as a measurement.
  if (show.range && isFinite(f.tFlight) && Math.abs(f.range) > 0.5) {
    const done = fired ? Math.min(f.range, f.horiz * t) : 0;
    const landed = !fired || t >= f.tFlight - 1e-6;
    const value = landed ? f.range : done;
    if (Math.abs(value) > 0.3) {
      const y = groundY + 30, x0 = sx(0), x1 = sx(value);
      // nothing on screen to bracket means nothing worth labelling
      if (Math.max(x0, x1) > 0 && Math.min(x0, x1) < w) {
        stroke(ctx, [{ x: x0, y }, { x: x1, y }], { color: P.muted, width: 2.2 });
        for (const X of [x0, x1]) stroke(ctx, [{ x: X, y: y - 6 }, { x: X, y: y + 6 }], { color: P.muted, width: 2.2 });
        L.add(`${landed ? 'horizontal' : 'so far'} ${fmt(value, 2)} m`,
              clamp((x0 + x1) / 2, 150, w - 150), y + 18,
              { color: P.muted, align: 'center', pri: 7, size: 16, maxPush: 0 });
      }
    }
  }

  /* ── where the velocity turns 90° from the launch ─────────────────── */
  if (scenario?.showPerpendicular) {
    const tp = perpendicularTime(f);
    if (tp != null && tp <= f.tMax) {
      const p = M(f.pos(tp));
      dot(ctx, p.x, p.y, 6, { stroke: P.acc, width: 2.5 });
      L.add(`90° to launch at t = ${fmt(tp, 2)} s`, p.x, p.y - 22, { color: P.acc, align: 'center', pri: 8, size: 18 });
    }
  }

  /* ── the object, and its velocity now ─────────────────────────────── */
  const now = f.pos(fired ? t : 0), v = f.vel(fired ? t : 0), p = M(now);
  const vScale = clamp(cam.scale * 0.5, 1.1, 7);

  if (fired && show.components) {
    const hx = p.x + v.x * vScale, vy = p.y - v.y * vScale;
    // A VERTICAL FLIGHT HAS NO HORIZONTAL COMPONENT, so it gets no arrow and
    // no label. An arrow of zero length under the words "horizontal 0.0" is
    // not a component resolved — it is a reading a student has to dismiss,
    // on every one of the four scenarios that go straight up or down.
    if (Math.abs(v.x) > 1e-9) {
      arrow(ctx, p.x, p.y, hx, p.y, { color: P.velVec, width: 1.9, head: 10, dash: [6, 5] });
      L.add(`horizontal ${fmt(v.x, 1)}`, hx + 8, p.y + 16, { color: P.velVec, pri: 4, maxPush: 40, size: 17 });
    }
    arrow(ctx, p.x, p.y, p.x, vy,  { color: P.velVec, width: 1.9, head: 10, dash: [6, 5] });
    L.add(`vertical ${fmt(v.y, 1)}`, p.x + 10, vy - 14, { color: P.velVec, pri: 4, maxPush: 40, size: 17 });
  }
  // Is the pointer on the OBJECT, as opposed to somewhere else on the arc?
  // That is what the resultant should answer to; pointing at a distant part
  // of the path is about that part of the path, not about this vector.
  const onObject = !!hover && Math.abs(hover.t - (fired ? t : 0)) < 1e-6;

  if (fired && show.velocity && !resolve) {
    const ex = p.x + v.x * vScale, ey = p.y - v.y * vScale;
    // Thinner than the path it is leaving behind, and a shade apart from it:
    // a long shaft with a big head reads as a vector, a fat one reads as a pipe.
    //
    // Under the pointer it LIGHTS UP: brighter within its own hue, a little
    // heavier, a bigger head — and the speed label lifts with it, because the
    // vector and the number are one thing and should answer as one.
    arrow(ctx, p.x, p.y, ex, ey, {
      color: onObject ? P.vel : P.velVec,
      width: onObject ? 3.2 : 2.3,
      head: onObject ? 18 : 14,
    });
    L.add(`velocity ${fmt(Math.hypot(v.x, v.y), 2)} m s⁻¹`, ex + 12, ey - 12,
          { color: onObject ? P.vel : P.velVec, pri: 10, weight: onObject ? 700 : 600,
            size: onObject ? 21 : 19 });
  }
  // THE ACCELERATION IS NOT ALWAYS g. Everywhere but one scenario it is, and
  // this used to read f.params.g and point the arrow down, full stop. A
  // parachute descent has three accelerations — g down, then the canopy's
  // deceleration UP, then nothing at all — so the arrow asks the flight what
  // the acceleration is at this instant and draws that. A flight that does
  // not know is a flight with one acceleration, which is −g.
  const accNow = f.accel ? f.accel(fired ? t : 0) : -f.params.g;
  if (fired && show.acceleration && Math.abs(accNow) > 1e-9) {
    const len = clamp(Math.abs(accNow) * vScale * 0.5, 14, 60);
    const dir = accNow < 0 ? 1 : -1;            // canvas y grows downwards
    arrow(ctx, p.x, p.y, p.x, p.y + len * dir, { color: P.acc, width: 3.4, head: 13 });
    L.add(`${f.accel ? 'a' : 'g'} ${fmt(Math.abs(accNow), 2)} m s⁻² ${accNow < 0 ? 'down' : 'up'}`,
          p.x - 10, p.y + len * dir + (dir > 0 ? 4 : -10),
          { color: P.acc, align: 'right', pri: 5, size: 17 });
  }

  // A PARACHUTIST IS NOT A BALL. Every other scenario throws something round
  // and the sprite is a football; this one drops a person, and drawing her as
  // a ball would be the one piece of the picture that contradicted the card
  // that set it up. The canopy is also the clearest possible statement of
  // which phase she is in — it is simply not there until she pulls.
  if (fired) speedStreaks(ctx, p.x, p.y, v, t, markRadius(cam.scale), P);
  if (f.phases) parachutist(ctx, p.x, p.y, cam.scale, f, fired ? t : 0, P);
  else ballSprite(ctx, p.x, p.y, ballRadius(cam.scale), { ring: P.vel, fired });
  if (fired) sayForces(ctx, L, p.x, p.y, markRadius(cam.scale), f, t, P);

  /* ── resolving, at the instant that was clicked ───────────────────── */
  if (fired && resolve) {
    dot(ctx, p.x, p.y, 15, { stroke: P.vel, width: 2.2 });

    // Displacement first, and lighter: it spans the whole picture, and the
    // velocity is the thing the student actually pointed at.
    if (!resolve.vertical) {
      const l = M({ x: 0, y: f.params.h });
      resolveTriangle(ctx, L, {
        x0: l.x, y0: l.y, dx: p.x - l.x, dy: p.y - l.y,
        color: P.disp, width: 2.4, alpha: 0.95, pri: 12,
        labelX: `horizontal ${fmt(resolve.sx, 1)} m`,
        labelY: `vertical ${fmt(resolve.sy, 1)} m`,
        labelR: `${fmt(resolve.dist, 1)} m from launch`,
      });
    }

    const rs = resolve.speed > 1e-6
      ? clamp(vScale, 150 / resolve.speed, 330 / resolve.speed)
      : vScale;
    if (resolve.vertical) {
      // No horizontal part means no triangle. One arrow, and say why.
      arrow(ctx, p.x, p.y, p.x, p.y - v.y * rs, { color: P.velVec, width: 2.6, head: 14 });
      L.add(`vertical ${fmt(v.y, 1)} m s⁻¹ · no horizontal part`,
            p.x + 14, p.y - (v.y * rs) / 2, { color: P.velVec, pri: 16, size: 17, weight: 600 });
    } else {
      resolveTriangle(ctx, L, {
        x0: p.x, y0: p.y, dx: v.x * rs, dy: -v.y * rs,
        color: P.velVec, width: 2.4, pri: 16, angle: resolve.velocity.angle,
        labelX: `horizontal ${fmt(v.x, 1)} m s⁻¹`,
        labelY: `vertical ${fmt(v.y, 1)} m s⁻¹`,
        labelR: `${fmt(resolve.speed, 2)} m s⁻¹ at ${fmt(resolve.velocity.angle, 1)}°`,
      });
    }
  } else if (fired && hover) {
    // THE RING GOES WHERE THE POINTER IS. `hover` used to be a bare boolean,
    // true for the object OR anywhere along the flown arc, and the ring was
    // drawn at the object regardless — so pointing at a distant part of the
    // path lit up something else entirely, several hundred pixels away.
    const q = onObject ? p : M(f.pos(hover.t));
    dot(ctx, q.x, q.y, onObject ? 19 : 14, { stroke: P.vel, width: onObject ? 2.6 : 2 });
    L.add(onObject ? 'click to resolve' : `resolve at ${fmt(hover.t, 2)} s`, q.x, q.y - 34,
          { color: P.vel, align: 'center', pri: 9, size: 15, weight: 600 });
  }

  /* ── launch point ─────────────────────────────────────────────────── */
  const lp = M({ x: 0, y: f.params.h });
  dot(ctx, lp.x, lp.y, 3.5, { fill: P.strong });

  /* ── scale bar and where we are ───────────────────────────────────── */
  // Bottom RIGHT: the range bracket owns the centre of the earth band, and
  // the two kept colliding, which sent the bracket's label off on a leader.
  const barX = w - 210;
  const bar = W2.scaleBar({ ctx, scale: cam.scale, tn }, barX, h - 28);
  L.add(bar.label, barX + bar.px + 9, h - 28, { color: P.strong, pri: 11, size: 14, bg: false });
  // How wide the frame is, in metres. It used to name the zoom band — Pitch
  // level, Stadium, Wide — which was the name of a button that no longer
  // exists; the width is the part of it that a student can use.
  L.add('1:1', w - 12, h - 50, { color: P.strong, align: 'right', pri: 11, size: 13 });

  L.draw(ctx, w, h);
  cam._map = { sx, sy, px, py, su, pu, u0, ball: { x: p.x, y: p.y } };
  return { sx, sy };
}

/* ── what the forces are doing to it, said on the object ─────────────────
   A drop is the one motion where the picture alone tells you almost nothing.
   A ball on an arc has a shape you can read; a ball going straight down is a
   dot moving down a line, and whether it is gaining speed, losing it, or
   holding one steady looks exactly the same. The numbers are in the HUD, but
   reading two decimal places off a box at the side is not watching.

   So the object says it. Two things, and both of them come off the engine:

   THE STATE, as a label beside the object, in the ACCELERATION hue — because
   the thing being reported is the acceleration, and colour on this site means
   a quantity. There is no acceleration arrow to confuse it with at the moment
   it matters most, because the moment it matters most is when there is none.

   STREAKS, behind it, when it is moving fast. These are a SPEED cue and
   nothing else: they are lanes of faint line trailing the object, longer the
   faster it goes, and they are not a drawing of air. This model has no air in
   it, and a picture that implied otherwise would be the exact kind of lie the
   rest of this file exists to avoid. They are motion blur, which is what a
   fast thing looks like, and they say "fast" rather than "windy".

   ON THE WORD TERMINAL VELOCITY. It is only ever printed when the engine
   actually reports a balanced, unchanging fall — which in this app means the
   steady phase of a parachute descent, where drag has been given a value and
   does balance weight. An ordinary drop NEVER reaches it here and the label
   says so instead, because "it keeps accelerating, and in the real world it
   would not" is the thing a student is owed at that moment. */

/** m s⁻², below which the engine is reporting no resultant force. */
const BALANCED = 0.05;

/**
 * The acceleration the engine is using right now, world-up.
 *
 * A descent changes its acceleration three times and reports it through
 * accel(); everything else in the app has exactly one, which is −g. Asking
 * the flight rather than recomputing it is what keeps this honest when the
 * engine grows a fourth case.
 */
function accelNow(f, t) {
  return typeof f.accel === 'function' ? f.accel(t) : -(f.params?.g ?? 0);
}

function sayForces(ctx, L, x, y, R, f, t, P) {
  const a = accelNow(f, t);
  const v = f.vel(t);
  const sp = Math.hypot(v.x, v.y);
  if (sp < 0.05) return;                       // sitting still says nothing

  const phase = typeof f.at === 'function' ? f.at(t) : null;
  const falling = v.y < -0.05 && Math.abs(v.x) < Math.abs(v.y) * 0.35;
  let text = null, weight = 700, size = 18;

  if (Math.abs(a) <= BALANCED) {
    // NO RESULTANT FORCE. Which of the two reasons it is gets decided by the
    // engine, never guessed: a steady descent is drag balancing weight and
    // has a name, and a field of zero is a different fact about the world.
    text = phase?.key === 'steady'
      ? `terminal velocity · ${fmt(sp, 1)} m s⁻¹, unchanging`
      : falling
        ? `no resultant force · falling at a steady ${fmt(sp, 1)} m s⁻¹`
        : `no resultant force · ${fmt(sp, 1)} m s⁻¹, unchanging`;
  } else if (falling && a < -BALANCED) {
    // STILL SPEEDING UP, and the honest reason it will go on doing so. Held
    // back until it is genuinely quick, so a half-metre drop off a bench does
    // not get a lecture.
    text = `speeding up by ${fmt(-a, 2)} m s⁻¹ every second`;
    weight = 650; size = 17;
  } else if (phase?.key === 'canopy') {
    // The one case the app can slow a fall down in, and the phase that is
    // doing it is the engine's own word for it.
    text = `slowing hard · ${fmt(Math.abs(a), 1)} m s⁻² against the fall`;
  }
  if (!text) return;

  // To the side, because for a vertical motion everything else on the object
  // — the velocity arrow, the acceleration arrow — is directly above or below
  // it. maxPush keeps the label attached to the thing it is about.
  L.add(text, x + R + 16, y, { color: P.acc, align: 'left', pri: 11,
                               size, weight, maxPush: 34 });
}

/**
 * Motion blur: lanes of faint line trailing the object, longer the faster it
 * goes and drifting past as it travels.
 *
 * Measured off the MARK rather than off the metre, like the ball's own gap, so
 * it is the same cue at every zoom instead of vanishing at one end and filling
 * the frame at the other. Kept under a third of an alpha throughout: it is
 * meant to be noticed second, after the motion itself.
 */
function speedStreaks(ctx, x, y, v, t, R, P) {
  const sp = Math.hypot(v.x, v.y);
  if (sp < 6) return;                          // nothing to blur at a jog
  const dx = v.x / sp, dy = -v.y / sp;         // screen-space direction of travel
  const nx = -dy, ny = dx;                     // across it
  const len = clamp(sp * 0.55, R * 1.0, R * 3.8);
  const gap = len * 1.9;
  // SUBTLE IS THE BRIEF, AND ABSENT IS NOT SUBTLE. Measured differentially —
  // a streak lane against a lane far enough out that nothing is ever drawn in
  // it, so the sky behind both is the same and the difference is the ink — the
  // first two passes were laying down two to four levels out of 255 at a fall
  // of 16 m s⁻¹. This lands around a tenth of the range at speed, which is
  // quiet enough to be noticed second and strong enough to be noticed at all.
  // P.faint carries its own low alpha, so this multiplies an already pale ink.
  const strength = clamp((sp - 5) / 14, 0, 1) * 0.55;
  // The drift is a function of t alone, so it advances with the flight's own
  // clock and slows down exactly as much as the playback speed does.
  const drift = (t * sp * 9) % gap;
  ctx.save();
  ctx.strokeStyle = P.faint; ctx.lineCap = 'round'; ctx.setLineDash([]);
  // A HAIRLINE IS NOT A BLUR. At 1.2 px the stroke only partly covered the
  // pixels it crossed, so antialiasing was throwing away most of the alpha
  // before it reached the screen — which is why raising the alpha twice barely
  // moved the measurement. Width is what was missing, not opacity.
  ctx.lineWidth = Math.max(1.7, R * 0.22);
  for (const [lane, phase] of [[-1.55, 0], [-0.55, 0.5], [0.55, 0.22], [1.55, 0.72]]) {
    const ox = nx * lane * R, oy = ny * lane * R;
    for (let k = 0; k < 2; k++) {
      const d0 = R * 1.35 + ((drift + phase * gap + k * gap) % (gap * 2));
      const d1 = d0 + len * 0.8;
      // Fading out with distance is what makes it a trail rather than a comb.
      ctx.globalAlpha = strength * (1 - clamp(d0 / (R * 1.35 + gap * 2), 0, 1));
      ctx.beginPath();
      ctx.moveTo(x - dx * d0 + ox, y - dy * d0 + oy);
      ctx.lineTo(x - dx * d1 + ox, y - dy * d1 + oy);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/* ── the resolve figure ──────────────────────────────────────────────────
   The right-angled triangle every projectile answer starts with: horizontal
   component, vertical component, resultant across the corner. Drawn head to
   tail, so it is a triangle and not a parallelogram — that is the figure the
   mark scheme expects. Dashed is horizontal and solid is vertical, as
   everywhere else on this site. */
function resolveTriangle(ctx, L, A) {
  const { x0, y0, dx, dy, color, width = 3.2, alpha = 1, pri = 14,
          labelX, labelY, labelR, angle = null } = A;
  const cx = x0 + dx, cy = y0;            // the right angle sits here
  const tx = x0 + dx, ty = y0 + dy;       // the tip of the resultant
  if (Math.hypot(dx, dy) < 6) return;

  ctx.save(); ctx.globalAlpha = alpha;
  arrow(ctx, x0, y0, cx, cy, { color, width, head: 11, dash: [7, 5] });
  arrow(ctx, cx, cy, tx, ty, { color, width, head: 11 });
  arrow(ctx, x0, y0, tx, ty, { color, width: width + 1.2, head: 15 });
  ctx.restore();

  // the right angle, marked the way it is marked on paper
  const sq = 10;
  if (Math.abs(dx) > sq * 2 && Math.abs(dy) > sq * 2) {
    const ix = -Math.sign(dx) * sq, iy = Math.sign(dy) * sq;
    stroke(ctx, [{ x: cx + ix, y: cy }, { x: cx + ix, y: cy + iy }, { x: cx, y: cy + iy }],
           { color, width: 1.6, alpha: alpha * 0.85 });
  }

  // the angle to the horizontal, arced at the corner it is measured from
  if (angle != null && Math.abs(dx) > 26 && Math.abs(dy) > 10) {
    const r = Math.min(34, Math.hypot(dx, dy) * 0.38);
    const a1 = Math.atan2(dy, dx);
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.globalAlpha = alpha * 0.9;
    ctx.beginPath(); ctx.arc(x0, y0, r, Math.min(0, a1), Math.max(0, a1)); ctx.stroke();
    ctx.restore();
    L.add(`${fmt(angle, 1)}°`, x0 + Math.cos(a1 / 2) * (r + 16), y0 + Math.sin(a1 / 2) * (r + 16),
          { color, align: 'center', pri: pri - 1, size: 15, weight: 600 });
  }

  // Labels sit on the far side of each leg, so they never cross the arrows.
  const away = dy > 0 ? 23 : -23;
  if (labelX) L.add(labelX, (x0 + cx) / 2, cy - away,
                    { color, align: 'center', pri, size: 16, weight: 600, maxPush: 40 });
  if (labelY) L.add(labelY, cx + (dx > 0 ? 14 : -14), (cy + ty) / 2,
                    { color, align: dx > 0 ? 'left' : 'right', pri, size: 16, weight: 600, maxPush: 40 });
  if (labelR) L.add(labelR, tx + (dx > 0 ? 14 : -14), ty + (dy > 0 ? 16 : -16),
                    { color, align: dx > 0 ? 'left' : 'right', pri: pri + 2, size: 18, weight: 700 });
}

/* ── the metre grid, as an optional overlay ──────────────────────────── */
function metreGrid({ ctx, w, h, su, sy, pu, py, cam, P, L, u0 }) {
  const stepX = niceStep(w / cam.scale, 10);
  const stepY = niceStep(h / cam.scale, 6);
  ctx.save();
  ctx.lineWidth = 1.2; ctx.strokeStyle = P.grid; ctx.globalAlpha = 0.9;
  ctx.beginPath();
  // The grid is pinned to the LAUNCH POINT, not to the world origin, because
  // every number the student reads off it is a distance from the launch.
  // The verticals stop AT THE GROUND, the way the horizontals already do.
  // Running them to the bottom of the canvas drew a metre grid through the
  // earth, which measures nothing and is most of what made below the line
  // look busy.
  const datum = Math.min(h, sy(0));
  for (let x = Math.floor((pu(0) - u0) / stepX) * stepX; x <= pu(w) - u0; x += stepX) {
    const X = Math.round(su(u0 + x)) + 0.5; ctx.moveTo(X, 0); ctx.lineTo(X, datum);
  }
  for (let y = Math.max(0, Math.floor(py(h) / stepY) * stepY); y <= py(0); y += stepY) {
    const Y = Math.round(sy(y)) + 0.5; ctx.moveTo(0, Y); ctx.lineTo(w, Y);
  }
  ctx.stroke();
  ctx.strokeStyle = P.gridMajor; ctx.lineWidth = 2;
  ctx.beginPath();
  const X0 = Math.round(su(u0)) + 0.5;
  if (X0 > 0 && X0 < w) { ctx.moveTo(X0, 0); ctx.lineTo(X0, datum); }
  ctx.stroke();
  ctx.restore();

  for (let x = Math.floor((pu(0) - u0) / stepX) * stepX; x <= pu(w) - u0; x += stepX) {
    const X = su(u0 + x);
    if (X < 70 || X > w - 26) continue;
    L.add(fmt(x, stepX < 1 ? 1 : 0), X, Math.min(h - 56, sy(0) + 18),
          { color: P.muted, align: 'center', pri: -1, bg: false, size: 13 });
  }
}

const SNAPS = [{ y: D.goal.height, name: 'the crossbar' }, { y: D.roof.fasciaTop, name: 'the roof' },
               { y: D.sides.NS.el[0].y1, name: 'the lower tier' }, { y: D.sides.NS.el[6].y0, name: 'the upper tier front' }];
function snapName(y) {
  for (const s of SNAPS) if (Math.abs(y - s.y) < Math.max(0.3, s.y * 0.03)) return s.name;
  return null;
}
/** Dragging the line snaps it onto things you can see. */
export function snapHeight(y) {
  for (const s of SNAPS) if (Math.abs(y - s.y) < Math.max(0.35, s.y * 0.035)) return s.y;
  return y;
}

/** The fence is a defensive wall: four players, shoulder to shoulder. */
function defensiveWall(A, ob) {
  const { ctx, sx, sy, tn, scale } = A;
  const n = 4, wide = D.prop.person.w * 1.35;
  ctx.save(); ctx.globalAlpha = 0.9; ctx.fillStyle = tn.prop;
  const hpx = sy(0) - sy(ob.height);
  if (hpx < 5) { ctx.restore(); return; }
  for (let i = 0; i < n; i++) {
    const X = sx(ob.x) + (i - (n - 1) / 2) * wide * scale;
    const wpx = Math.max(2, D.prop.person.w * scale);
    ctx.beginPath(); ctx.arc(X, sy(ob.height) + hpx * 0.1, Math.max(1, hpx * 0.085), 0, 7); ctx.fill();
    ctx.fillRect(X - wpx / 2, sy(ob.height) + hpx * 0.18, wpx, hpx * 0.82);
  }
  ctx.restore();
}

/**
 * The height line's handle.
 *
 * The line has always been draggable along its whole width — the hit test is
 * an 18 px strip right across the canvas — but it only said so in a label,
 * and only before launch, so after a launch it looked like a fixed annotation.
 * An 8 px dot is not a handle. This is: a grip with ridges, the shape every
 * other draggable divider on a screen has, which grows and fills when the
 * pointer is on it.
 */
function heightGrip(ctx, x, y, P, hot) {
  const wd = hot ? 44 : 38, ht = hot ? 20 : 17;
  ctx.save();
  ctx.beginPath();
  const r = ht / 2;
  ctx.moveTo(x - wd / 2 + r, y - ht / 2);
  ctx.arcTo(x + wd / 2, y - ht / 2, x + wd / 2, y + ht / 2, r);
  ctx.arcTo(x + wd / 2, y + ht / 2, x - wd / 2, y + ht / 2, r);
  ctx.arcTo(x - wd / 2, y + ht / 2, x - wd / 2, y - ht / 2, r);
  ctx.arcTo(x - wd / 2, y - ht / 2, x + wd / 2, y - ht / 2, r);
  ctx.closePath();
  ctx.fillStyle = P.surface; ctx.globalAlpha = hot ? 0.98 : 0.92; ctx.fill();
  ctx.globalAlpha = 1; ctx.strokeStyle = P.mark; ctx.lineWidth = hot ? 3.2 : 2.4; ctx.stroke();
  // three ridges — the universal "take hold of this"
  ctx.strokeStyle = P.mark; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
  ctx.globalAlpha = hot ? 1 : 0.8;
  for (const dy of [-4, 0, 4]) {
    ctx.beginPath(); ctx.moveTo(x - 7, y + dy); ctx.lineTo(x + 7, y + dy); ctx.stroke();
  }
  ctx.restore();
}

/* ── small geometric questions the scene needs answered ─────────────── */

function clearsObstacle(f, ob) {
  if (f.horiz <= 1e-9) return false;
  const t = ob.x / f.horiz;
  if (t > f.tMax) return false;
  return f.pos(t).y > ob.height;
}

/** Does the path pass within a small radius of the target? */
function passesThrough(f, target) {
  const tol = Math.max(0.6, target.x * 0.02);
  let best = Infinity;
  for (let i = 0; i <= 400; i++) {
    const p = f.pos((i / 400) * f.tMax);
    best = Math.min(best, Math.hypot(p.x - target.x, p.y - target.y));
  }
  return best <= tol;
}

/** The instant the velocity is perpendicular to the launch velocity: u·v = 0. */
function perpendicularTime(f) {
  const { g } = f.params;
  if (g <= 1e-9 || f.uy <= 0) return null;
  const t = (f.horiz * f.horiz + f.uy * f.uy) / (g * f.uy);
  return t > 0 ? t : null;
}

export function attachControls(canvas, cam, onChange, getScene, onMarkerMove, onResolve = {}) {
  let drag = false, lx = 0, ly = 0, dragging = null, down = null, hovering = null;

  const active = () => (getScene?.() || {});

  const toWorld = (e) => {
    const r = canvas.getBoundingClientRect();
    const m = cam._map;
    if (!m) return null;
    return { x: m.px(e.clientX - r.left), y: m.py(e.clientY - r.top), sxp: e.clientX - r.left, syp: e.clientY - r.top };
  };

  /** What is under the pointer: the object, a draggable handle, or the arc. */
  const pick = (e) => {
    const { markers, scenario, traj, t, fired, flown = 0 } = active();
    const m = cam._map;
    // anywhere on the trajectory it has flown: Resolve at that moment (js/render/tracks.js)
    if (fired && canvas._tracks?.motion === traj) {
      const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      const on = !moverAt(x, y) && trackAt(canvas, x, y);
      if (on) return { kind: 'ball', t: on.t, stage: true };
    }
    // a library stage draws in its own pixels, so what moves on it says where it is
    // (js/render/util.js noteMover): the same Resolve on it, at the instant on screen
    if (!m || !m.sx) {
      const r = canvas.getBoundingClientRect();
      return fired && moverAt(e.clientX - r.left, e.clientY - r.top) ? { kind: 'ball', t, stage: true } : null;
    }
    const w = toWorld(e);
    if (!w) return null;
    const near = (px, py, r = 26) => Math.hypot(w.sxp - px, w.syp - py) < r;

    // The object comes first: it is what the eye is already on.
    if (traj && fired) {
      // where it was really drawn: a stage with a scale of its own (the bullet's
      // range) says so, and a second round is as much the object as the first
      const b = traj.pos(t), at = m.ball || { x: m.sx(b.x), y: m.sy(b.y) };
      if (near(at.x, at.y) || (m.ball2 && near(m.ball2.x, m.ball2.y))) return { kind: 'ball', t };
    }
    if (scenario?.dragTarget && markers?.target && near(m.sx(markers.target.x), m.sy(markers.target.y))) return { kind: 'target' };
    // any other branch of the tree: a press there brings the monkey to it
    if (scenario?.branches && markers?.target) {
      for (const b of BRANCHES) if (near(m.sx(b.x), m.sy(gripY(b) - 0.25), 24)) return { kind: 'perch', to: { x: b.x, y: b.y } };
    }
    // THE AIM LINE IS A HANDLE. It is the thing the scenario is about, it is
    // already drawn across the frame, and until now the only way to move it
    // was a slider in the bar above — so the one direct manipulation the
    // picture was begging for was the one it did not offer. Grab it anywhere
    // along its length and the angle follows the pointer.
    //
    // It is tested AFTER the target, so a line lying across the monkey still
    // gives you the monkey: you can always pick the thing the line points at.
    //
    // NOT GATED ON `!fired`. An exhibit opens already launched — `state.launched`
    // is true from the moment the scenario is chosen — so a pre-launch-only
    // handle on this scenario is a handle that never exists. Dragging re-solves
    // and rebuilds the flight, exactly as the angle slider does, so there is
    // nothing to protect mid-playback either.
    // Past the muzzle, what has been flown comes first: on a fast shot the arc lies
    // along the line all the way, and it must still answer as every trajectory does.
    const arcAt = () => {
      // (as far as it has ever got: Resolve moves the clock back, and the rest is still its path)
      const to = Math.max(t, flown);
      if (!traj || !fired || !(to > 1e-6)) return null;
      let best = null;
      for (const q of traj.path(170, to)) {
        const dd = Math.hypot(w.sxp - m.sx(q.x), w.syp - m.sy(q.y));
        if (dd < 15 && (!best || dd < best.d)) best = { d: dd, t: q.t };
      }
      return best;
    };
    if (scenario?.aimAtTarget && traj) {
      const o = { x: m.sx(0), y: m.sy(traj.params.h) };
      const dx = w.sxp - o.x, dy = w.syp - o.y;
      const a = -(traj.params.theta || 0) * Math.PI / 180;
      const along = dx * Math.cos(a) + dy * Math.sin(a);
      const off = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a));
      if (along > 24 && off < 16 && !(along > 90 && arcAt())) return { kind: 'aimLine' };
    }
    if (markers?.obstacle && near(m.sx(markers.obstacle.x), m.sy(markers.obstacle.height))) return { kind: 'obstacle' };
    if (scenario?.dragLine && markers?.heightLine != null && Math.abs(w.syp - m.sy(markers.heightLine)) < 18) return { kind: 'heightLine' };

    // Anywhere on the arc already flown gives the same card at that instant —
    // catching a ball mid-flight is a reaction test, and this is not one.
    const best = arcAt();
    return best ? { kind: 'path', t: best.t } : null;
  };

  const isResolve = (k) => k === 'ball' || k === 'path';
  let later = 0, lastUp = -1e9;   // a click, waiting to see it is not a double-click

  // The cursor used to say `grab` for the sky, the height line and the target
  // alike, so a draggable handle felt exactly like empty canvas. Now each
  // kind gets the cursor that describes what it does, and the kind is passed
  // out so the renderer can light the handle up as well.
  const CURSOR = { ball: 'pointer', path: 'pointer', perch: 'pointer', heightLine: 'ns-resize',
                   target: 'move', obstacle: 'move', aimLine: 'crosshair' };
  canvas.addEventListener('pointermove', (e) => {
    if (drag || dragging) return;
    const got = pick(e);
    const k = got?.kind || null;
    canvas.style.cursor = CURSOR[k] || 'grab';
    const hv = isResolve(got?.kind) ? got.t : null;
    if (hv !== hovering) { hovering = hv; onResolve.hover?.(hv); }
    // where the pointer is, for a library stage: what moves may come under it as it plays
    { const r = canvas.getBoundingClientRect(); cam._pointer = { x: e.clientX - r.left, y: e.clientY - r.top }; onChange(); }
    onResolve.mark?.(isResolve(k) ? null : k);
  });

  // A stage that has said nothing of where its object is: a click anywhere on it
  // resolves, so a resting pointer says so.
  let tip = null, tipDue = 0;
  const hideTip = () => { clearTimeout(tipDue); if (tip) tip.hidden = true; };
  canvas.addEventListener('pointerleave', hideTip);
  canvas.addEventListener('pointermove', (e) => {
    hideTip();
    const { traj, fired, resolving } = active(), m = cam._map;
    if (e.pointerType !== 'mouse' || drag || dragging || !traj || !fired || resolving || m?.sx || movers.list.length || traj.wonder) return;
    canvas.style.cursor = 'pointer';
    tipDue = setTimeout(() => {
      if (!tip) { tip = document.createElement('div'); tip.className = 'stage-tip'; tip.textContent = 'click to resolve'; canvas.parentElement.append(tip); }
      const r = canvas.parentElement.getBoundingClientRect();
      tip.style.left = `${e.clientX - r.left}px`; tip.style.top = `${e.clientY - r.top}px`;
      tip.hidden = false;
    }, 250);
  });

  canvas.addEventListener('pointerleave', () => { cam._pointer = null; onChange(); });
  canvas.addEventListener('pointerdown', (e) => {
    hideTip();
    const got = pick(e);
    clearTimeout(later);
    down = { x: e.clientX, y: e.clientY, pick: got };
    dragging = got && !isResolve(got.kind) ? got.kind : null;
    if (dragging === 'perch') { onMarkerMove?.('target', got.to); dragging = 'target'; }   // and it can be carried on from there
    if (dragging) { canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; return; }
    drag = true; lx = e.clientX; ly = e.clientY;
    canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', (e) => {
    if (dragging) { const w = toWorld(e); if (w && onMarkerMove) onMarkerMove(dragging, w); return; }
    if (!drag) return;
    cam.touched = true; cam.moving = true; cam.wantSpan = null;
    cam.cx -= (e.clientX - lx) / cam.scale;
    cam.cy += (e.clientY - ly) / cam.scale;
    snapWant(cam);                        // a drag is direct: no easing
    lx = e.clientX; ly = e.clientY; onChange();
  });
  const end = (e, clicked) => {
    const was = down;
    drag = false; dragging = null; down = null;
    cam.moving = false; cam._stillSince = 0;   // a finished drag is not moving
    canvas.style.cursor = 'grab';
    if (e && canvas.hasPointerCapture?.(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    // A click is a press that did not move. Anything that moved was a pan, and
    // must not open a card nobody asked for.
    if (!clicked || !was || !e || Math.hypot(e.clientX - was.x, e.clientY - was.y) >= 5) return;
    // Held a moment, and a second click soon after is a double-click, which
    // re-frames: neither of its two clicks opens the card.
    const dbl = e.timeStamp - lastUp < 400;
    lastUp = e.timeStamp; clearTimeout(later);
    if (dbl) return;
    if (was.pick && isResolve(was.pick.kind)) { const tt = was.pick.t; later = setTimeout(() => onResolve.click?.(tt), 280); }
    // A library stage picks nothing (its view maps layout only), so a click
    // anywhere on it is a click on the motion: Resolve at the instant shown.
    else if (!cam._map?.sx) later = setTimeout(() => onResolve.click?.(null), 280);
  };
  canvas.addEventListener('pointerup', (e) => end(e, true));
  canvas.addEventListener('pointercancel', (e) => end(e, false));
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault(); cam.touched = true;
    // Zoom about the pointer, so the thing being looked at stays put.
    const r = canvas.getBoundingClientRect();
    const mx = e.clientX - r.left, my = e.clientY - r.top;
    const before = cam._map ? { u: cam._map.pu(mx), y: cam._map.py(my) } : null;
    cam.wantSpan = null;
    const base = cam.want?.scale ?? cam.scale;
    const scale = clamp(base * Math.exp(-e.deltaY * 0.0016), 0.0035, 900);
    cam.moving = true;
    clearTimeout(attachControls._z);
    attachControls._z = setTimeout(() => { cam.moving = false; cam._stillSince = 0; onChange(); }, 220);
    const box = canvas.getBoundingClientRect();
    cam.want = before
      ? { scale, cx: before.u - (mx - box.width / 2) / scale, cy: before.y + (my - box.height / 2) / scale }
      : { scale, cx: cam.cx, cy: cam.cy };
    onChange();
  }, { passive: false });
  canvas.addEventListener('dblclick', () => clearTimeout(later));
  canvas.addEventListener('dblclick', () => { fitView(cam); onChange(); });
  canvas.style.cursor = 'grab';
}
