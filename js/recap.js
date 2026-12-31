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
//   { title, cols: [heading…], units?, beats: [{ t, h, eq?, say, row?: [cell…], nums? }], punch, because?, why?, uses?, asks? }
//
// `eq` is a beat's maths, and stands over what it says. `because` is why it came out so, in one short line: given it, the
// last beat ends on that, because the title has already said what happened. `uses` are the formulas it rests on and where a student
// meets each ([{ f, at }]); `asks` the questions they are likely to have, already answered ([{ q, a }]).
//
// A cell is a string, or { v, hot: true } for the cells the punchline is about.
// `nums` are the same numbers bare (without the time), and `units` what each is in:
// given those, each column is also drawn as a bar that grows from beat to beat, on
// one scale for every column in the same unit, so that two that are equal look it.

const SLOW = 2600;      // ms the stage takes to go from one beat to the next, whatever the real time between them

/** What the experiment was, in plain words, for Ask Suvat: its name, its punchline, each step as it was said,
    and, in a talk that has already begun, the last thing asked and answered. */
const plain = (html) => String(html || '').replace(/<br>/g, '; ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/ ([.,;:])/g, '$1').trim();
export function askWords(d, question, before = null) {
  const steps = d.beats.map((b, i) => `${i + 1}. ${plain(b.h)}: ${plain(b.say)}`).join(' ').slice(0, before ? 820 : 1080);
  return [
    'A student has just run a mechanics demonstration on a teaching site and is asking about it. Answer as a patient physics teacher.',
    `The demonstration ended: ${plain(d.title)} What it shows: ${plain(d.punch)}${d.because ? ` Why: ${plain(d.because)}` : ''}`,
    `What happened, step by step: ${steps}`,
    ...(before ? [`Before this they asked: ${plain(before.q).slice(0, 100)} You said: ${plain(before.a).slice(0, 220)}`] : []),
    `The student asks: ${plain(question).slice(0, 240)}`,
    'Answer the question directly, in at most four short sentences of plain words a 16-year-old follows. Use only GCSE and A-level physics, and only the numbers given above. If a formula helps, say it in words. No Markdown, no headings.',
  ].join('\n').slice(0, 1990);
}

/** Asked of any experiment, after the ones it brings itself (asks: [{ q, a }], answered from the engine's numbers). */
const ASKS = ['Explain it more simply', 'Which formula is this?', 'Where would I see this in real life?'];

export function initRecap({ $, setTime, getTime, onOpen, onClose, onSize, again, ask, prose }) {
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
    say($('recap-beat'), `<p class="recap-step">${at + 1} / ${data.beats.length}</p><h3 class="recap-bh">${b.h}</h3>${b.eq ? `<p class="recap-eq">${b.eq}</p>` : ''}<p class="recap-say">${b.say}</p>`);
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
    const p = $('recap-punch'); p.hidden = !last; if (last) say(p, data.because ? `<small>Why</small>${data.because}` : data.punch);
    $('recap-back').disabled = at === 0; root.dataset.step = at + 1;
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
    // (where the step has its own line of maths, that line says the number, and the words are not pushed out of sight to show it twice)
    table.style.display = ''; if (over()) { if (data.beats[at].eq) table.style.display = 'none'; else table.scrollIntoView?.({ block: 'end' }); }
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
    setTime(0);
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
    const uses = $('recap-uses'); uses.hidden = !d.uses?.length;
    say(uses, (d.uses || []).map((u) => `<span class="use">${u.f}<small>${u.at}</small></span>`).join(''));
    talk = []; asking++; $('recap-chat').hidden = !ask; $('recap-q').value = ''; $('recap-ask-go').disabled = false; openChat(false); drawTalk();
    root.hidden = false; wrap.dataset.recap = 'on';
    onOpen?.();
    // it opens on the first step and waits there: every step after it is the student's own press
    setTime(d.beats[0].t);
    paint();
  }

  function close(quiet = false) {
    if (root.hidden) return;
    stop(); data = null; auto = false; asking++; talk = [];
    root.hidden = true; $('recap-chat').hidden = true; delete wrap.dataset.recap; delete wrap.dataset.chat;
    if (!quiet) onClose?.();
  }

  $('recap-next').addEventListener('click', () => { auto = false; stop(); goTo(at + 1); });
  $('recap-back').addEventListener('click', () => { auto = false; stop(); goTo(at - 1); });
  $('recap-auto').addEventListener('click', () => { if (data) replay(); });
  $('recap-again').addEventListener('click', () => { close(true); again(); });
  $('recap-close').addEventListener('click', () => close());

  /* ── Ask Suvat about this experiment ─────────────────────────────────────
     A panel under the scene. A question it was given with its answer is answered at once, from the engine's numbers;
     one in the student's own words goes to the reader, with what the engine worked out. The talk stays until the
     experiment is left. */
  let asking = 0, talk = [];
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function openChat(on) { $('recap-chat').dataset.open = String(on); wrap.dataset.chat = on ? 'open' : 'idle'; onSize?.(); }
  function drawTalk() {
    const log = $('recap-ans'), asked = talk.map((x) => x.key);
    log.hidden = !talk.length;
    say(log, talk.map((x) => `<p class="q">${x.q}</p><div class="a" data-busy="${!!x.busy}"><span class="ai-orb sm" aria-hidden="true"><svg viewBox="0 0 48 48"><use href="#spark"/></svg></span><div>${x.busy ? '<p class="think">Thinking it through…</p>' : x.a}</div></div>`).join(''));
    // the last question asked at the top of the log, so that its answer is read from its first line
    if (talk.length && log.querySelectorAll) { const q = [...log.querySelectorAll('.q')].pop(); log.scrollTop = q ? q.offsetTop - log.offsetTop : 0; }
    const own = (data?.asks || []).map((x, i) => ({ key: `own${i}`, q: x.q })), more = ASKS.slice(0, own.length ? 1 : 3).map((q, i) => ({ key: `any${i}`, q }));
    say($('recap-asks'), [...own, ...more].filter((x) => !asked.includes(x.key)).map((x) => `<button type="button" class="rask" data-ask="${x.key}">${x.q}</button>`).join(''));
  }
  async function put(q, key = '', a = null) {
    if (!data || !ask || talk.at(-1)?.busy) return;
    const d = data, mine = ++asking, turn = { q, key, a, busy: a == null }, before = talk.at(-1);
    talk.push(turn); openChat(true); drawTalk();
    if (a != null) return;
    $('recap-ask-go').disabled = true;
    let r; try { r = await ask(askWords(d, q, before)); } catch { r = null; }
    if (mine !== asking || data !== d) return;
    const ok = r?.ok && r.answer;
    turn.busy = false; turn.a = ok ? (prose ? prose(r.answer) : `<p>${esc(r.answer)}</p>`) : '<p>Suvat could not answer just now. Try again in a moment.</p>';
    if (!ok) turn.key = '';               // (its button comes back, to press again)
    $('recap-ask-go').disabled = false; drawTalk();
  }
  $('recap-ask').addEventListener('submit', (e) => {
    e.preventDefault?.();
    const q = String($('recap-q').value || '').trim();
    if (!q || talk.at(-1)?.busy) return;
    $('recap-q').value = ''; put(esc(q));
  });
  $('recap-asks').addEventListener('click', (e) => {
    const key = e.target.closest('[data-ask]')?.dataset.ask; if (!key || !data) return;
    const i = +key.slice(3), own = key.startsWith('own') ? data.asks[i] : null;
    put(own ? own.q : ASKS[i], key, own ? own.a : null);
  });
  $('recap-chat').addEventListener('click', (e) => { if (!e.target.closest('#recap-chat-x')) openChat(true); });
  $('recap-chat-x').addEventListener('click', () => openChat(false));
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
