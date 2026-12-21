// recap.js — "Let's see what happened": the screen an experiment ends on.
//
// An experiment is over in a second or two, and the thing it was for goes by
// with it. So when it ends, the stage is given room beside a card and the
// motion is gone over again, slowly, a beat at a time: where it started, the
// moments that matter, where it ended. Each beat moves the stage to its own
// instant, says one thing in a sentence, and adds a row to a table of what
// the engine had worked out by then. The last beat is the punchline, with the
// one line of physics that makes it so.
//
// A kit gives it as recap(solved) (js/kits/*); the monkey and the bullet are
// built in js/app.js. Nothing is calculated here (rule 4): every number in a
// beat came from an engine, already typeset.
//
//   { title, cols: [heading…], beats: [{ t, h, say, eq?, row?: [cell…] }], punch, why? }
//
// A cell is a string, or { v, hot: true } for the cells the punchline is about.

const SLOW = 1500;      // ms the stage takes to go from one beat to the next, whatever the real time between them

export function initRecap({ $, setTime, getTime, onOpen, onClose, again }) {
  let data = null, at = 0, raf = 0, auto = false, autoTimer = 0;
  const root = $('recap'), wrap = root.closest('.canvas-wrap');
  const say = (el, html) => { el.innerHTML = html; };   // (in Arabic the page's own observer turns it)

  function stop() { cancelAnimationFrame(raf); raf = 0; clearTimeout(autoTimer); autoTimer = 0; }

  /** Take the stage from where it is to time `to`, slowly, then call `then`. */
  function glide(to, then) {
    cancelAnimationFrame(raf);
    const from = getTime(), t0 = performance.now(), ms = Math.abs(to - from) < 1e-6 ? 0 : SLOW;
    const step = (now) => {
      const u = ms ? Math.min(1, (now - t0) / ms) : 1, e = u < 0.5 ? 2 * u * u : 1 - ((-2 * u + 2) ** 2) / 2;
      setTime(from + (to - from) * e);
      if (u < 1) raf = requestAnimationFrame(step); else { raf = 0; then?.(); }
    };
    raf = requestAnimationFrame(step);
  }

  function paint() {
    const b = data.beats[at], last = at === data.beats.length - 1;
    $('recap-dots').innerHTML = data.beats.map((x, i) => `<li><button type="button" data-beat="${i}" aria-current="${i === at}" aria-label="${i + 1}"></button></li>`).join('');
    say($('recap-beat'), `<p class="recap-step">${at + 1} / ${data.beats.length}</p><h3 class="recap-bh">${b.h}</h3><p class="recap-say">${b.say}</p>${b.eq ? `<p class="recap-eq">${b.eq}</p>` : ''}`);
    const rows = data.beats.map((x, i) => (x.row ? { i, row: x.row } : null)).filter(Boolean);
    say($('recap-table'), rows.length ? `<thead><tr>${data.cols.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.map(({ i, row }) =>
      `<tr data-beat="${i}" data-on="${i <= at}" aria-current="${i === at}">${row.map((c) => (typeof c === 'object' ? `<td data-hot="${!!c.hot}">${c.v}</td>` : `<td>${c}</td>`)).join('')}</tr>`).join('')}</tbody>` : '');
    $('recap-table').hidden = !rows.length;
    const p = $('recap-punch'); p.hidden = !last; if (last) say(p, data.punch);
    $('recap-back').disabled = at === 0;
    $('recap-next').hidden = last; $('recap-again').hidden = !last;
    $('recap-auto').setAttribute('aria-pressed', String(auto));
  }

  function goTo(i, then) {
    at = Math.max(0, Math.min(data.beats.length - 1, i));
    paint();
    glide(data.beats[at].t, then);
  }

  function play() {
    auto = true; paint();
    const next = () => {
      if (!auto || !data) return;
      if (at >= data.beats.length - 1) { auto = false; paint(); return; }
      autoTimer = setTimeout(() => goTo(at + 1, next), 1100);
    };
    if (at >= data.beats.length - 1) goTo(0, next); else next();
  }

  function open(d) {
    stop(); data = d; at = 0; auto = false;
    say($('recap-title'), d.title);
    const real = $('recap-real');
    real.hidden = !d.why; real.open = false;
    if (d.why) say($('recap-why'), `<p>${d.why.lead || ''}</p><ul>${(d.why.items || []).map(([k, v]) => `<li><b>${k}</b> — ${v}</li>`).join('')}</ul><p>${d.why.caveat || ''}</p>`);
    if (d.why) say($('recap-real-h'), d.why.title || '');
    root.hidden = false; wrap.dataset.recap = 'on';
    onOpen?.();
    // it opens by going over the whole thing once, slowly, from the start; any press takes over
    setTime(d.beats[0].t);
    paint();
    play();
  }

  function close(quiet = false) {
    if (root.hidden) return;
    stop(); data = null; auto = false;
    root.hidden = true; delete wrap.dataset.recap;
    if (!quiet) onClose?.();
  }

  $('recap-next').addEventListener('click', () => { auto = false; stop(); goTo(at + 1); });
  $('recap-back').addEventListener('click', () => { auto = false; stop(); goTo(at - 1); });
  $('recap-auto').addEventListener('click', () => { if (auto) { auto = false; stop(); paint(); } else play(); });
  $('recap-again').addEventListener('click', () => { close(true); again(); });
  $('recap-close').addEventListener('click', () => close());
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-beat]');
    if (b && data) { auto = false; stop(); goTo(+b.dataset.beat); }
  });
  root.addEventListener('keydown', (e) => {
    if (!data) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); $('recap-next').click(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); $('recap-back').click(); }
  });

  return { open, close, isOpen: () => !root.hidden };
}
