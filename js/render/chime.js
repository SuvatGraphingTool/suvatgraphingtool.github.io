// chime.js — a struck bell, synthesised: the one sound on the site, for the
// one experiment that is heard (Galileo's bells).
//
// STAGING, NOT PHYSICS. The engine says when each bell rings; this only makes
// the sound at that moment. A bell's partials are not whole multiples of its
// fundamental, which is what makes it a bell and not a note: five sines, each
// dying away at its own rate.
//
// A browser allows sound only after the person has pressed something, so
// `arm()` is called from the press that lets the ball go.

let ac = null, out = null, live = [];
let on = true;
try { on = localStorage.getItem('suvat-sound') !== 'off'; } catch {}

export const soundOn = () => on;
export function setSound(v) { on = !!v; try { localStorage.setItem('suvat-sound', on ? 'on' : 'off'); } catch {} if (!on) hush(); }

/** Wake the audio, from inside a press. Safe to call every time. */
export function arm() {
  if (!on || typeof window === 'undefined') return false;
  try {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ac = new AC(); out = ac.createGain(); out.gain.value = 0.5; out.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
    return true;
  } catch { return false; }
}

const PARTIALS = [[0.5, 0.25, 2.2], [1, 1, 1.6], [2.0, 0.55, 1.0], [2.76, 0.4, 0.7], [5.4, 0.18, 0.35]];
/** Strike a bell of pitch `hz`, `after` seconds from now. */
export function strike(hz, after = 0) {
  if (!on || !ac || !out) return;
  const t0 = ac.currentTime + Math.max(0, after);
  for (const [mult, gain, life] of PARTIALS) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.value = hz * mult;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.16 * gain, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + life);
    o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + life + 0.05);
    live.push(o);
    o.onended = () => { live = live.filter((x) => x !== o); };
  }
}
/** Silence everything struck or still to be struck. */
export function hush() {
  for (const o of live) { try { o.stop(); } catch {} }
  live = [];
}
