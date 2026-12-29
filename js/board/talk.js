// board/talk.js — what the whiteboard says back.
//
// The user, 29 Dec: saying "hey" to the whiteboard drew a box that read
// "Suvat could not build that one". A hello is not a failed build. So every
// message is first sorted here:
//
//   chat     small talk — a hello, a thank-you, "what can you do?" — answered
//            on the spot, in this browser, with no call to the reader at all
//   command  "clear the board", "open it", "fit" — done on the board
//   motion   something moving, with numbers or the words for it: the board
//            sketches a box at once while the reader lays it out
//   ask      anything else: sent to the reader, with no box drawn, and its
//            answer is either a board after all or a reply in words
//
// What comes back from the reader is settled here too (settle): a board, a
// reply in words, or a problem said plainly — and only a board draws a box.
//
// THE AI ONLY READS AND TALKS. A reply that carries a number carries the
// engine's number (headline, from js/core/ through blueprint.js), set through
// js/notation.js (rules 1 and 4).
//
// Pure: no DOM, no network. test/talk.test.mjs runs it in node.

import { readBlueprint } from './blueprint.js';
import { tidyProse } from '../ai/readout.js';
import { M, num } from '../notation.js';
import { t, lang } from '../i18n.js';

const n2 = (x) => num(x, 2, { trim: true });

/* ── sorting a message ─────────────────────────────────────────────────── */
const clean = (s) => String(s || '').toLowerCase()
  .replace(/[’']/g, '').replace(/[!?.,;:…"“”()؟،]+/g, ' ').replace(/\s+/g, ' ').trim();

const GREET = /^(hey+|hi+|hiya|hello+|helo|yo|sup|wass?up|whats up|good (morning|afternoon|evening|day)|morning|evening|salam|salaam|as?salamu? ?alaikum|مرحبا|مرحباً|أهلا|اهلا|أهلاً|هلا|السلام عليكم|سلام)( (there|suvat|سوفات))?$/;
const HOW = /^(how are (you|u)|how r u|hows it going|how is it going|you ok|كيف حالك|كيفك|شلونك)( suvat| today)?$/;
const THANKS = /^(thanks|thank you|thank u|thx|ty|cheers|ta|nice|cool|great|awesome|perfect|ok|okay|k|got it|lovely|brilliant|amazing|شكرا|شكراً|مشكور|تمام|حلو|ممتاز)( (so much|a lot|suvat|very much|سوفات))?$/;
const BYE = /^(bye|goodbye|see you|see ya|cya|later|good night|night|مع السلامة|باي|تصبح على خير)( (suvat|سوفات))?$/;
const HELP = /^(help|help me|what can you do|what do you do|what are you|who are you|what is this|how does this work|how do (i|you) use (this|it)|what is suvat|whats suvat|ماذا يمكنك أن تفعل|ماذا تستطيع أن تفعل|ماذا تفعل|من أنت|ما هذا|ساعدني|كيف أستخدم هذا)( suvat| سوفات)?$/;

const CLEAR = /^(please )?(clear|wipe|erase|empty|reset)( the| my| this)?( (whole )?(board|whiteboard|it|everything|all))?( please)?$|^(امسح|نظف|افرغ)( السبورة)?$/;
const OPEN = /^(please )?(open|play|run|show|enlarge|expand|launch|start)( (it|that|this|me|that one|this one|the (last|latest|newest) (one|board|box|scenario)|the (scenario|motion|box)))?( (up|again|please|on the stage))?$|^(افتح|شغل)( ها| الموقف)?$/;
const FIT = /^(fit|fit it|fit all|zoom out|show (me )?everything|show (it )?all|show the whole board)$/;

const QUESTION = /^(why|what|whats|how|when|where|which|who|is|are|does|do|did|can|could|would|should|will|explain|tell me|describe why|ما|ماذا|لماذا|كيف|متى|أين|هل|اشرح)(?=\s|$)/;
const MOTION = /\d|[٠-٩]|\b(throw|threw|thrown|toss|kick|drop|fell|fall|falls|falling|fire|fired|shoot|shot|launch|launched|project|projected|projectile|ball|stone|rock|car|train|bus|lorry|truck|cyclist|bike|runner|brake|brakes|braking|accelerat\w*|decelerat\w*|speed|velocity|skydiv\w*|parachut\w*|bullet|arrow|cannon|cliff|bridge|tower|building|well|rest|height|angle|degrees|metres|meters|seconds|lift|rocket|jump|jumps|jumped|dive|diver|serve|hit|slide|slides|roll|rolls|monkey|horizontal|vertical|upwards|downwards|motion)\b|يقذف|قذف|سقط|يسقط|كرة|حجر|سيارة|سرعة|تسارع|ارتفاع|زاوية|مقذوف|جرف|جسر/;

/**
 * What the student said, sorted.
 * @param words  the message as typed or heard
 * @param o.hasBoard  whether there is a box on the board to open or fit
 * @returns {{kind:'chat', reply}|{kind:'command', act:'clear'|'open'|'fit'}|{kind:'motion'}|{kind:'ask'}|{kind:'none'}}
 */
export function intent(words, { hasBoard = false } = {}) {
  const s = clean(words);
  if (!s) return { kind: 'none' };
  const short = s.split(' ').length <= 7 && !/\d|[٠-٩]/.test(s);
  if (short) {
    if (CLEAR.test(s)) return hasBoard ? { kind: 'command', act: 'clear' } : { kind: 'chat', reply: say(EMPTY) };
    if (OPEN.test(s)) return hasBoard ? { kind: 'command', act: 'open' } : { kind: 'chat', reply: say(EMPTY) };
    if (FIT.test(s)) return hasBoard ? { kind: 'command', act: 'fit' } : { kind: 'chat', reply: say(EMPTY) };
    if (GREET.test(s)) return { kind: 'chat', reply: say(HELLO) };
    if (HOW.test(s)) return { kind: 'chat', reply: say(FINE) };
    if (THANKS.test(s)) return { kind: 'chat', reply: say(WELCOME) };
    if (BYE.test(s)) return { kind: 'chat', reply: say(GOODBYE) };
    if (HELP.test(s)) return { kind: 'chat', reply: say(HELPS) };
  }
  // A question — "why is the range the same for 30 and 60?" — may be answered in
  // words, so no box is sketched for it up front; if the reader makes a board
  // of it after all, the box is drawn then.
  if (QUESTION.test(s) || /[?؟]\s*$/.test(String(words).trim())) return { kind: 'ask' };
  return MOTION.test(s) ? { kind: 'motion' } : { kind: 'ask' };
}

/* The few things Suvat says without asking anyone. Short, as the user asked
   of every line on a card (22 Dec). */
const HELLO = 'Hey! Tell me something that moves — a ball kicked, a stone dropped, a car braking — and I’ll put it on the board.';
const FINE = 'All good, thanks. What shall we put on the board?';
const WELCOME = 'Any time. Describe another motion whenever you like.';
const GOODBYE = 'Bye for now. Your board is kept.';
const HELPS = 'I’m Suvat. Describe a motion and I’ll build its board: the stage, the graphs and the working. Click a stage to open it as a full scenario.';
const EMPTY = 'There’s nothing on the board yet. Describe a motion and I’ll build one.';

/** One of Suvat's own lines, in the language on show: { html, say }. */
export function own(line) { return say(line); }
function say(line) {
  const s = t(line);
  return { html: tidyProse(s), say: spoken(s) };
}

/* ── what the reader sent back ─────────────────────────────────────────── */
/**
 * The reader's answer, settled: a board to build, a reply in words, or a
 * problem. Only 'build' draws a box.
 * @param res  readText's result: { ok, extraction } | { ok:false, error, message }
 * @returns {{kind:'build', bp}|{kind:'chat', reply}|{kind:'error', reply}}
 */
export function settle(res) {
  if (!res?.ok) return { kind: 'error', reply: say(res?.message || 'Could not read that.') };
  const bp = readBlueprint(res.extraction);
  if (bp.ok) return { kind: 'build', bp };
  if (bp.chat) return { kind: 'chat', reply: modelSays(bp.error) };
  return { kind: 'chat', reply: say('I didn’t catch anything moving in that. Tell me what’s thrown, dropped or driven, and the numbers.') };
}

/** The model's own words, escaped and tidied of computer maths (rule 1). */
export function modelSays(text) {
  const s = String(text || '').replace(/\s*\n+\s*/g, ' ').replace(/^[-*•]\s+/, '').trim()
    // a product written as code: 3*4 is 3 × 4, 2*a*s is 2as, and in Arabic
    // the letters are set apart, never joined into a word (2 ت ف)
    .replace(/(\d)\s*\*\s*(?=\d)/g, '$1 × ')
    .replace(/([A-Za-z0-9)])\*(?=[A-Za-z(])/g, '$1')
    .replace(/([\u0600-\u06FF0-9₀-₉)])\s*\*\s*(?=[\u0600-\u06FF(])/g, '$1 ');
  return { html: tidyProse(s), say: spoken(s) };
}

/**
 * What Suvat says once a board is up: its name, the engine's headline number
 * and how to open it. Every number in it is the engine's.
 * @param bp     the blueprint built
 * @param board  solveBoard's answer for it
 * @param first  the first board this visit, so the how-to is said once
 */
export function builtReply(bp, board, { first = true } = {}) {
  const html = [], said = [];
  const title = String(bp.title || '').replace(/[.!?]+$/, '');
  if (title) { html.push(`${tidyProse(title)}.`); said.push(`${title}.`); }
  const ok = board.objects.find((o) => o.ok);
  const head = ok ? headline(ok) : null;
  if (head) { html.push(head.html); said.push(head.say); }
  if (board.objects.some((o) => !o.ok)) {
    const s = t('A number is missing: put it in on the Given note.');
    html.push(tidyProse(s)); said.push(s);
  } else if (first) {
    const s = t('Click the stage to open it as a full scenario.');
    html.push(tidyProse(s)); said.push(s);
  }
  return { html: html.join(' '), say: spoken(said.join(' ')) };
}

/**
 * The one number worth saying aloud, from the engine (rule 4).
 * @returns {{html, say}|null}
 */
export function headline(o) {
  if (!o?.ok || !o.traj) return null;
  const f = o.traj, sc = o.scenario || {};
  if (sc.road) {
    const T = f.params?.t;
    if (!isFinite(T)) return null;
    return { html: t('It takes {t}.', { t: M`${n2(T)} [s]` }), say: t('It takes {t} seconds.', { t: n2(T) }) };
  }
  if (sc.descent) {
    if (!isFinite(f.tMax)) return null;
    return { html: t('It lands after {t}.', { t: M`${n2(f.tMax)} [s]` }), say: t('It lands after {t} seconds.', { t: n2(f.tMax) }) };
  }
  if (o.verdict?.kind === 'caught') {
    return { html: t('It is caught after {t}.', { t: M`${n2(o.verdict.t)} [s]` }), say: t('It is caught after {t} seconds.', { t: n2(o.verdict.t) }) };
  }
  if (isFinite(f.range) && Math.abs(f.range) > 1e-6 && isFinite(f.tFlight)) {
    return { html: t('It lands {x} away, after {t}.', { x: M`${n2(f.range)} [m]`, t: M`${n2(f.tFlight)} [s]` }),
             say: t('It lands {x} metres away, after {t} seconds.', { x: n2(f.range), t: n2(f.tFlight) }) };
  }
  if (isFinite(f.tFlight)) {
    return { html: t('It lands after {t}.', { t: M`${n2(f.tFlight)} [s]` }), say: t('It lands after {t} seconds.', { t: n2(f.tFlight) }) };
  }
  return null;
}

/* ── for the voice ─────────────────────────────────────────────────────── */
/**
 * A line as it should be read aloud: no markup, and units in words, so a
 * speech engine says "metres per second" rather than "m s".
 */
export function spoken(text) {
  let s = String(text || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;|&apos;/g, '’').replace(/&quot;/g, '"');
  if (lang() !== 'ar') {
    s = s.replace(/(\d)\s*(m\/s²|m\/s\^2|m s⁻²|ms⁻²)/g, '$1 metres per second squared')
      .replace(/(\d)\s*(m\/s|m s⁻¹|ms⁻¹)/g, '$1 metres per second')
      .replace(/(\d)\s*km\/h/g, '$1 kilometres per hour')
      .replace(/(\d)\s*°/g, '$1 degrees').replace(/(\d)\s*m\b/g, '$1 metres').replace(/(\d)\s*s\b/g, '$1 seconds')
      .replace(/−(?=\d)/g, 'minus ');
  } else {
    s = s.replace(/−(?=\d)/g, 'سالب ');
  }
  return s.replace(/[‌⁦⁩]/g, '').replace(/\s+/g, ' ').trim();
}

/** A reply cut into sentences, so each can be spoken on its own (a long
    utterance is cut off by some browsers part-way through). */
export function sentences(text) {
  const s = String(text || '').trim();
  if (!s) return [];
  // (a full stop inside a number, 38.3, is not the end of a sentence)
  return s.split(/(?<=[.!?؟])\s+/).map((x) => x.trim()).filter(Boolean);
}
