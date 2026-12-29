// shots.js — the five shots every 3D scene plays, as a function of the time.
//
// One film grammar for every scene, so a scene Ask Suvat composes looks like it
// came from the same film as one built by hand (the mechanics build plan, "The
// look"):
//
//   1 establish  the whole place, wide, as the motion begins
//   2 follow     close on the movers, going with them
//   3 moment     closer, and slowed, around the instant the question is about
//   4 flatten    when it is over, the camera swings square-on: the paper's own
//                side view, where the working and the arrows are read
//   5 replay     the scrub bar and the ending (the app's own; nothing here)
//
// Nothing here moves a mover (rule 4). It says only where the camera is and how
// fast the clock is played; the engine's time is never changed, and a slowed
// clock is said on the stage. Every answer is a pure function of t (and, for the
// flatten, of how long ago the motion ended), so the scrub bar can go anywhere.

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
const fin = (x) => typeof x === 'number' && isFinite(x);

/** How slow the clock goes at the height of a moment. */
export const SLOWEST = 0.3;
/** How long the swing to the side view takes, in real seconds. */
export const FLATTEN_S = 1.4;

/**
 * A film for a motion: its length and the instants it is about.
 * @param {{ tMax: number, moments?: number[], still?: boolean }} o — `moments` are engine times
 *        (a landing, a meeting, an impact); the end of the motion is always one. `still`: never slow the clock.
 */
export function filmOf({ tMax, moments = [], still = false }) {
  if (!(fin(tMax) && tMax > 0)) return null;
  const all = [...moments.filter((m) => fin(m) && m > 0 && m <= tMax), tMax];
  const ms = [...new Set(all.map((m) => Math.round(m * 1e6) / 1e6))].sort((a, b) => a - b);
  // the establishing shot: a fifth of the motion, never more than 1.2 s of it
  const est = Math.min(1.2, tMax * 0.2);
  // the run-up to a moment: an eighth of the motion, at most half a second
  const lead = Math.min(0.5, tMax * 0.12);
  return { tMax, moments: ms, est, lead, still: !!still };
}

/** How near a moment t is: 0 far from every one, 1 on one. Only the run-up counts, and a little after. */
function nearness(film, t) {
  let best = 0;
  for (const m of film.moments) {
    const before = (m - t) / film.lead, after = (t - m) / (film.lead * 0.35);
    const u = t <= m ? 1 - before : 1 - after;
    best = Math.max(best, smooth(u));
  }
  return best;
}

/**
 * The shot at time t.
 * @param film      from filmOf
 * @param t         engine time
 * @param sinceDone real seconds since the motion ended, or null while it is going
 * @returns {{ shot: string, wide: number, flat: number, zoom: number, slow: number, drift: number, crane: number }}
 *          wide 0 (close on the movers) to 1 (the whole place); flat 0 (the place's
 *          own angle) to 1 (square-on, the paper's view); zoom ≥ 1 closer; slow the
 *          clock's rate (1 = as played)
 */
export function shotAt(film, t, sinceDone = null) {
  if (!film) return { shot: 'follow', wide: 0, flat: 0, zoom: 1, slow: 1, drift: 0, crane: 0 };
  const est = 1 - smooth(t / film.est);
  const near = nearness(film, t);
  const flat = sinceDone == null ? 0 : smooth(sinceDone / FLATTEN_S);
  const wide = Math.max(est, flat);
  const zoom = 1 + 0.3 * near * (1 - flat);
  const slow = sinceDone == null && !film.still ? 1 - (1 - SLOWEST) * near : 1;
  const shot = flat > 0.5 ? 'flatten' : near > 0.5 ? 'moment' : est > 0.5 ? 'establish' : 'follow';
  // the camera's own slow move, so no shot is ever quite still: an arc round the motion from one side to the other over
  // its whole length (−1 to 1, eased at both ends), and a crane down from a little higher while the place is established
  const u = clamp(t / film.tMax, 0, 1), drift = (smooth(u) * 2 - 1) * (1 - flat), crane = est;
  return { shot, wide, flat, zoom, slow, drift, crane };
}

/** The clock's rate at t while the motion is going (1 where nothing is slowed). */
export const rateAt = (film, t) => (film ? shotAt(film, t, null).slow : 1);
