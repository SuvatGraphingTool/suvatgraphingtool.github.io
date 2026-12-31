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
//   { title, cols: [heading…], units?, beats: [{ t, h, say, eq?, row?: [cell…], nums? }], punch, why? }
//
// A cell is a string, or { v, hot: true } for the cells the punchline is about.
// `nums` are the same numbers bare (without the time), and `units` what each is in:
// given those, each column is also drawn as a bar that grows from beat to beat, on
// one scale for every column in the same unit, so that two that are equal look it.

const SLOW = 2600;      // ms the stage takes to go from one beat to the next, whatever the real time between them

/** What the experiment was, in plain words, for Ask Suvat: its name, its punchline, each step as it was said. */
const plain = (html) => String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/ ([.,;:])/g, '$1').trim();
export function askWords(d, question) {
  const steps = d.beats.map((b, i) => `${i + 1}. ${plain(b.h)}: ${plain(b.say)}`).join(' ').slice(0, 1250);
  return [
    'A student has just run a mechanics demonstration on a teaching site and is asking about it. Answer as a patient physics teacher.',
    `The demonstration ended: ${plain(d.title)} What it shows: ${plain(d.punch)}`,
    `What happened, step by step: ${steps}`,
    `The student asks: ${String(question).slice(0, 240)}`,
    'Answer the question directly, in at most four short sentences of plain words a 16-year-old follows. Use only the numbers given above. No formula unless it is asked for. Finish by saying in one sentence what the demonstration shows. No Markdown, no headings.',
  ].join('\n').slice(0, 1990);
}

export function initRecap({ $, setTime, getTime, onOpen, onClose, again, ask, prose }) {
  let data = null, at = 0, raf = 0, auto = false, autoTimer = 0, scale = [];
  const root = $('recap'), wrap = root.closest('.canvas-wrap');
  const say = (el, html) => { el.innerHTML = html; };   // (in Arabic the page's own observer turns it)

  function stop() { cancelAnimationFrame(raf); raf = 0; clearTimeout(autoTimer); autoTimer = 0; }

  /** Take the stage from where it is to time `to`, slowly, then call `then`. */
  function glide(to, then, ms0 = SLOW) {
    cancelAnimationFrame(raf);
    const from = getTime(), t0 = performance.now(), ms = Math.abs(to - from) < 1e-6 ? 0 : ms0;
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
    const sc = $('recap-beat').parentElement; if (sc && 'scrollTop' in sc) sc.scrollTop = 0;
    const rows = data.beats.map((x, i) => (x.row && !x.same ? { i, row: x.row, proof: !!x.proof } : null)).filter(Boolean);
    say($('recap-table'), rows.length ? `<thead><tr>${data.cols.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.map(({ i, row, proof }) =>
      `<tr data-beat="${i}" data-proof="${proof}" data-on="${i <= at}" aria-current="${i === at}">${row.map((c) => (typeof c === 'object' ? `<td data-hot="${!!c.hot}">${c.v}</td>` : `<td>${c}</td>`)).join('')}</tr>`).join('')}</tbody>` : '');
    $('recap-table').hidden = !rows.length;
    // the bars: how long each is is only a picture of the engine's number, on a scale shared by a unit
    for (const el of $('recap-bars').children) {
      const j = +el.dataset.col, v = b.nums?.[j], cell = b.row?.[j + 1];
      el.querySelector('i').style.width = `${v == null ? 0 : Math.max(1.5, (Math.abs(v) / scale[j]) * 100)}%`;
      el.querySelector('.rbar-v').innerHTML = cell == null ? '' : typeof cell === 'object' ? cell.v : cell;
    }
    const p = $('recap-punch'); p.hidden = !last; if (last) say(p, data.punch);
    $('recap-back').disabled = at === 0;
    $('recap-next').hidden = last; $('recap-again').hidden = !last;
    fitTable();
  }

  /** The row this step is about is always in sight. Where the card is too short for everything, the bars go first
      (the table says the same numbers), then the steps not reached yet, then the ones between the start and here. */
  function fitTable() {
    const table = $('recap-table'), bars = $('recap-bars'), box = $('recap-beat').parentElement, rows = table.querySelectorAll ? [...table.querySelectorAll('tbody tr')] : [];
    bars.style.display = ''; for (const r of rows) r.style.display = '';
    if (!rows.length || !box?.getBoundingClientRect) return;
    const now = rows.filter((r) => +r.dataset.beat <= at).pop() || rows[0], over = () => now.getBoundingClientRect().bottom > box.getBoundingClientRect().bottom - (box.scrollHeight > box.clientHeight + 3 ? 22 : 4);
    if (over()) bars.style.display = 'none';
    if (over()) for (const r of rows) if (+r.dataset.beat > at) r.style.display = 'none';
    // (a row that carries the proof outlasts the row it started from)
    { const n = rows.indexOf(now), first = rows.slice(1, n).some((r) => r.dataset.proof === 'true') ? 0 : -1; for (let i = n - 1; i > 0 && over(); i--) if (rows[i].dataset.proof !== 'true') rows[i].style.display = 'none'; if (first === 0 && over()) rows[0].style.display = 'none'; }
    if (over()) table.scrollIntoView?.({ block: 'end' });
    // (the bars say again what the table says, so they go first; what is still too long for the card fades out at its foot)
    const long = () => box.scrollHeight > box.clientHeight + 3;
    if (long()) bars.style.display = 'none';
    // (one row from between is given up if that makes room for all of the rest)
    { const r = rows.slice(1, rows.indexOf(now)).filter((x) => x.style.display !== 'none' && x.dataset.proof !== 'true').pop(); if (long() && r && rows.length > 3) { r.style.display = 'none'; if (long()) r.style.display = ''; } }
    box.dataset.more = long() ? 'true' : 'false';
  }

  function goTo(i, then) {
    at = Math.max(0, Math.min(data.beats.length - 1, i));
    paint();
    glide(data.beats[at].t, then);
  }

  /** Show me again: the motion from the very start up to this step, slowly. On the
      first step there is nothing before it, so it is the whole motion, and back. */
  function replay() {
    stop();
    const n = data.beats.length, first = at === 0, to = data.beats[first ? n - 1 : at].t;
    setTime(data.beats[0].t);
    autoTimer = setTimeout(() => glide(to, first ? () => { autoTimer = setTimeout(() => setTime(data.beats[0].t), 900); } : null, SLOW * Math.max(1, Math.min(first ? n - 1 : at, 2))), 350);
  }

  function open(d) {
    stop(); data = d; at = 0; auto = false;
    say($('recap-title'), d.title);
    // one bar for each column, made once so that its length can glide from beat to beat
    const hasNums = d.beats.some((x) => x.nums) && d.units;
    scale = (d.units || []).map((u, j) => Math.max(1e-9, ...d.beats.flatMap((x) => (x.nums || []).filter((_, i) => d.units[i] === u).map(Math.abs))));
    $('recap-bars').hidden = !hasNums;
    $('recap-bars').innerHTML = hasNums ? d.units.map((u, j) => `<div class="rbar" data-col="${j}" data-hot="${d.beats.some((x) => typeof x.row?.[j + 1] === 'object' && x.row[j + 1].hot)}"><span class="rbar-k">${d.cols[j + 1]}</span><span class="rbar-track"><i></i></span><span class="rbar-v"></span></div>`).join('') : '';
    const real = $('recap-real');
    real.hidden = !d.why; real.open = false;
    if (d.why) say($('recap-why'), `<p>${d.why.lead || ''}</p><ul>${(d.why.items || []).map(([k, v]) => `<li><b>${k}</b> — ${v}</li>`).join('')}</ul><p>${d.why.caveat || ''}</p>`);
    if (d.why) say($('recap-real-h'), d.why.title || '');
    $('recap-ans').hidden = true; $('recap-ans').innerHTML = ''; $('recap-ask').hidden = !ask; asking = 0;
    root.hidden = false; wrap.dataset.recap = 'on';
    onOpen?.();
    // it opens on the first step and waits there: every step after it is the student's own press
    setTime(d.beats[0].t);
    paint();
  }

  function close(quiet = false) {
    if (root.hidden) return;
    stop(); data = null; auto = false; asking++;
    root.hidden = true; delete wrap.dataset.recap;
    if (!quiet) onClose?.();
  }

  $('recap-next').addEventListener('click', () => { auto = false; stop(); goTo(at + 1); });
  $('recap-back').addEventListener('click', () => { auto = false; stop(); goTo(at - 1); });
  $('recap-auto').addEventListener('click', () => { if (data) replay(); });
  $('recap-again').addEventListener('click', () => { close(true); again(); });
  $('recap-close').addEventListener('click', () => close());
  // Ask Suvat about this experiment: the question goes with what the engine worked out, and the answer is shown above the table
  let asking = 0;
  $('recap-ask').addEventListener('submit', async (e) => {
    e.preventDefault?.();
    const q = String($('recap-q').value || '').trim(), box = $('recap-ans'), mine = ++asking, d = data;
    if (!q || !d || !ask) return;
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    box.hidden = false; box.dataset.busy = 'true';
    say(box, `<p class="q">${esc(q)}</p><p class="who">Ask Suvat</p><div class="a"><p>Thinking it through…</p></div>`);
    const sc = box.parentElement; if (sc && 'scrollTop' in sc) sc.scrollTop = 0;
    $('recap-ask-go').disabled = true;
    let r; try { r = await ask(askWords(d, q)); } catch { r = null; }
    if (mine !== asking || data !== d) return;
    $('recap-ask-go').disabled = false; box.dataset.busy = 'false';
    const body = r?.ok && r.answer ? (prose ? prose(r.answer) : `<p>${esc(r.answer)}</p>`) : `<p>${esc('Ask Suvat could not answer just now. Try again in a moment.')}</p>`;
    say(box, `<p class="q">${esc(q)}</p><p class="who">Ask Suvat</p><div class="a">${body}</div>`);
    if (r?.ok) $('recap-q').value = '';
  });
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
