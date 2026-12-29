// readout.js — "here is what I read", as the student sees it.
//
// The card between the AI reader and the flight. It shows the scenario the
// reader picked and every value it is about to put in a box, each tagged with
// where it came from, and then what the ENGINE made of them — the engine's
// own words, from js/core/solve.js. Nothing on this card is calculated here.
//
// Every value is set through js/notation.js (CLAUDE.md rule 1), and every
// string the model wrote — the summary, what the question asks for — is
// escaped, because it is somebody else's text going into innerHTML.

import { M, num } from '../notation.js';

/**
 * HTML kept from before — a saved chat's replies (localStorage, and an account's
 * copy on the server), the whiteboard's talk log — made inert before it is shown
 * again. It was the app's own markup when it was kept, but storage is not proof
 * of that: a reply kept before a fix, or a record changed by hand, is replayed
 * here, so nothing in it may run (security review, SUVAT-08). Parsed in a
 * <template>, where nothing loads or runs; elements that can run or fetch are
 * dropped, and so is every on* attribute and any link that is not http(s), a
 * page anchor, or a picture held in the page itself.
 */
const DEAD = 'script,iframe,frame,frameset,object,embed,link,meta,style,base,form,input,textarea,select,noscript,template,portal,foreignObject,animate,set,animateMotion,animateTransform,handler,listener';
const URLISH = new Set(['href', 'xlink:href', 'src', 'srcset', 'action', 'formaction', 'poster', 'background', 'data', 'ping', 'srcdoc']);
export const safeURL = (v, { picture = false } = {}) => {
  const s = String(v ?? '').trim();
  if (picture) return /^(data:image\/(png|jpeg|webp|gif);base64,|blob:)/i.test(s);
  return /^(#|https?:\/\/)/i.test(s);
};
export function inertHTML(html) {
  const doc = globalThis.document;
  if (!doc) return esc(html);                 // (no page to parse it with: shown as text)
  const t = doc.createElement('template');
  t.innerHTML = String(html ?? '');
  for (const el of t.content.querySelectorAll(DEAD)) el.remove();
  for (const el of t.content.querySelectorAll('*')) {
    for (const a of [...el.attributes]) {
      const n = a.name.toLowerCase();
      if (n.startsWith('on') || n === 'srcdoc' || n === 'formaction'
          || (URLISH.has(n) && n !== 'srcdoc' && !safeURL(a.value, { picture: n === 'src' && el.localName === 'img' }))) el.removeAttribute(a.name);
    }
  }
  return t.innerHTML;
}

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const HOW = { given: 'in the question', worked: 'worked out', assumed: 'assumed', chosen: 'your choice', paper: 'assumed · Edexcel’s value' };

/** One value, as maths. */
function valueHTML(it) {
  const x = it.value;
  switch (it.k) {
    case 's': return M`s = ${num(x, 2, { trim: true })} [m]`;
    case 'u': return M`u = ${num(x, 2, { trim: true })} [m s^-1]`;
    case 'v': return M`v = ${num(x, 2, { trim: true })} [m s^-1]`;
    case 't': return M`t = ${num(x, 2, { trim: true })} [s]`;
    case 'g': return M`g = ${num(x, 2, { trim: true })} [m s^-2]`;
    case 'a': return M`a = ${num(x, 2, { trim: true })} [m s^-2]`;
    case 'nth': return `${M`${num(x, 2, { trim: true })} [m]`} in second ${it.n}`;
    case 'at': return `asks about ${M`t = ${num(x, 2, { trim: true })} [s]`}`;
    case 'mark': return it.mid ? 'times it at the mid-point' : `times it at ${M`${num(x, 2, { trim: true })} [m]`} from the start`;
    case 'h': return M`h = ${num(x, 2, { trim: true })} [m]`;
    case 'theta': return M`theta = ${num(x, 1, { trim: true })}°`;
    case 'line': return `a line ${M`${num(x, 2, { trim: true })} [m]`} up`;
    case 'tOpen': return `free fall for ${M`${num(x, 2, { trim: true })} [s]`}`;
    case 'aChute': return `slows at ${M`${num(x, 2, { trim: true })} [m s^-2]`} once open`;
    case 'vTerm': return `then falls steadily at ${M`${num(x, 2, { trim: true })} [m s^-1]`}`;
    default: return '';
  }
}

/** Where a worked value came from, in the question's own terms. */
function fromHTML(it) {
  if (it.ratio) {
    const n = num(it.ratio.num, 2, { trim: true }), d = num(it.ratio.den, 2, { trim: true });
    if (it.ratio.fn === 'sin') return M`sin theta = ${n}/${d}`;
    if (it.ratio.fn === 'cos') return M`cos theta = ${n}/${d}`;
    return M`tan theta = ${n}/${d}`;
  }
  if (it.rise != null) return `from a greatest height of ${M`${num(it.rise, 2, { trim: true })} [m]`} above the launch`;
  if (it.vertical) return 'thrown straight up';
  if (it.k === 'line') return 'how long it spends above it';
  if (it.how === 'assumed' && it.k === 'g') return 'on Earth';
  if (it.how === 'assumed' && it.k === 'h') return 'it starts on the ground';
  return '';
}

/**
 * @param reading  the result of toApp() in js/core/question.js
 * @param o.name   the scenario's name, from js/scenarios.js
 * @param o.solved the engine's answer for those values, or null
 * @param o.above  the engine's timeAbove() for a line, with `line`, or null
 * @param o.flight the engine's flight (js/core/projectile.js), for a launch: what it found is said
 */
export function readoutHTML(reading, { name, solved, above, flight } = {}) {
  const rows = reading.items.map((it) => {
    const from = fromHTML(it);
    return `<li class="ro-row" data-how="${it.how}">
      <span class="ro-val">${valueHTML(it)}</span>
      <span class="ro-how">${HOW[it.how]}${from ? ` · ${from}` : ''}</span></li>`;
  }).join('');

  const asks = reading.asks.length
    ? `<p class="ro-asks"><b>It asks for</b> ${reading.asks.map(esc).join(', ')}</p>` : '';
  const unsure = reading.confidence === 'low'
    ? '<p class="ro-warn">Parts of this were hard to read. Check every number before you trust it.</p>' : '';
  const notes = (reading.notes || []).map((n) => `<p class="ro-warn">${esc(n)}</p>`).join('');

  let engine = '';
  if (solved?.ok) {
    const said = flightHTML(flight);
    // with the flight said in a sentence, the rearrangements that found it
    // ("t = (v − u)/a → t = 4.08") would say t twice, the second without its unit
    const rows = (Array.isArray(solved.derived) ? solved.derived : []).filter((x) => !(said && /→/.test(x)));
    const rest = rows.length || said ? resultsHTML([...rows, ...(said ? [said.replace(/^./, (c) => c.toUpperCase())] : [])]) : 'nothing else was needed.';
    let line = '';
    if (above) {
      const L = M`${num(above.line, 2, { trim: true })} [m]`;
      line = above.above > 1e-9 && above.crosses === 2
        ? `<br><b>Above ${L}</b> from ${M`t = ${num(above.t1, 2, { trim: true })} [s]`} to ${
            M`t = ${num(above.t2, 2, { trim: true })} [s]`}, so for ${M`${num(above.above, 2, { trim: true })} [s]`}.`
        : above.above > 1e-9
          ? `<br><b>Above ${L}</b> for ${M`${num(above.above, 2, { trim: true })} [s]`}.`
          : `<br><b>It never gets ${L} up.</b>`;
    }
    engine = `<div class="ro-engine" data-ok="true"><b>The engine works out the rest:</b> ${rest}${line}</div>`;
  } else if (solved) {
    engine = `<div class="ro-engine" data-ok="false"><b>Nearly there.</b> ${solved.reason || ''} Just tell me here, or say “use your own”.</div>`;
  }

  return `<p class="ro-eyebrow">Read as</p>
    <h3 class="ro-name">${esc(name)}</h3>
    ${reading.summary ? `<p class="ro-sum">${esc(reading.summary)}</p>` : ''}
    <ul class="ro-list">${rows}</ul>
    ${asks}${unsure}${notes}${engine}`;
}

/** What the engine found, one result to a line: a list, so a phone wraps each on its own. */
export function resultsHTML(list) {
  const rows = (list || []).filter(Boolean);
  // each line a sentence of its own: "It hits the water…"
  return rows.length ? `<ul class="ro-res">${rows.map((x) => `<li>${String(x).replace(/^[a-z]/, (c) => c.toUpperCase())}</li>`).join('')}</ul>` : '';
}

/** The flight, as the engine found it: in the air for how long, where and how fast it lands,
    how high it gets. Every number is the engine's (rule 4); none is said that it did not find. */
function flightHTML(f) {
  if (!f || !(f.tFlight > 0) || !isFinite(f.tFlight)) return '';
  const n = (x) => num(x, 2, { trim: true });
  const out = Math.abs(f.range) > 1e-9 ? ` and lands ${M`${n(f.range)} [m]`} out` : '';
  const at = isFinite(f.vLanding) ? `${out ? ',' : ' and lands'} at ${M`${n(f.vLanding)} [m s^-1]`}` : '';
  const top = f.apexRise > 1e-9 && isFinite(f.apexHeight) ? ` At its highest it is ${M`${n(f.apexHeight)} [m]`} above the ground.` : '';
  return `it is in the air for ${M`t = ${n(f.tFlight)} [s]`}${out}${at}.${top}`;
}

/* ── Solve: the engine's own working, as a numbered solution ─────────────
   Every title, formula, substitution and result here comes from js/core/ or
   js/working.js — the same steps the working panel shows — so the chat
   claims nothing the engine did not compute (rule 4), and every piece of it
   is already typeset (rule 1). This only lays them out. */
export function solutionHTML(steps, { moment } = {}) {
  const shown = (steps || []).filter((st) => !st.skip && st.rows?.length);
  if (!shown.length) return '';
  const items = shown.map((st) => `<li><div class="ro-step-h">${st.title}</div>${
    st.rows.map((r) => `<div class="ro-step-row"><div>${r.f}</div><div>${r.s}</div>${
      r.r ? `<div class="ro-step-r">${r.r}</div>` : ''}</div>`).join('')}${
    st.note ? `<div class="ro-step-n">${st.note}</div>` : ''}</li>`).join('');
  return `<p class="ro-answer-h">Worked solution</p><ol class="ro-steps">${items}</ol>${
    moment?.text ? `<p class="ro-sum">${moment.text}</p>` : ''}`;
}

/* ── Search: the model's own prose, made safe and set properly ───────────
   The one reply the model writes itself. Escaped first — it is somebody
   else's text going into innerHTML — then the habits rule 1 forbids are
   turned into what this site prints (v^2 → v², sqrt → √, * → ×, a hyphen
   before a number → a minus sign), and the lightest markdown is honoured:
   paragraphs, bullets and bold. */
/** One line of the model's prose, escaped and tidied: no ^2, no sqrt, no hyphen for a minus. */
export const tidyProse = (s) => esc(s)
    .replace(/\bm\/s(\^2|²)/g, 'm s⁻²').replace(/\bm\/s\b/g, 'm s⁻¹')
    .replace(/\^\(?-1\)?/g, '⁻¹').replace(/\^\(?-2\)?/g, '⁻²').replace(/\^2\b/g, '²').replace(/\^3\b/g, '³')
    .replace(/\bsqrt\s*\(/g, '√(').replace(/ \* /g, ' × ').replace(/ \/ /g, ' ÷ ').replace(/&lt;=/g, '≤').replace(/&gt;=/g, '≥')
    .replace(/(^|[\s(=])-(\d)/g, '$1−$2')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
export function proseHTML(text) {
  const tidy = tidyProse;
  const blocks = String(text || '').trim().split(/\n\s*\n/);
  return blocks.map((b) => {
    const lines = b.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length && lines.every((l) => /^[-*•]\s+/.test(l))) {
      return `<ul>${lines.map((l) => `<li>${tidy(l.replace(/^[-*•]\s+/, ''))}</li>`).join('')}</ul>`;
    }
    return `<p>${tidy(lines.join(' '))}</p>`;
  }).join('');
}
export function sourcesHTML(sources) {
  const ok = (sources || []).filter((s) => /^https?:\/\//.test(s.uri));
  if (!ok.length) return '';
  return `<ul class="ro-src">${ok.map((s) => `<li><a href="${esc(s.uri)}" target="_blank" rel="noopener noreferrer">${esc(s.title || s.uri)}</a></li>`).join('')}</ul>`;
}
