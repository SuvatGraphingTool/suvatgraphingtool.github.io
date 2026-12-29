// board/voice.js — talking to the whiteboard, and hearing it answer.
//
// The user, 29 Dec: "Build a voice pipeline as well. Use what's free." Both
// halves are the browser's own Web Speech API, which costs nothing and needs
// no key and no server of ours:
//
//   hearing   SpeechRecognition (webkitSpeechRecognition in Chrome, Edge and
//             Safari). Chrome sends the audio to Google's speech service for
//             free; there is no quota to spend and nothing touches the
//             reader's daily allowance. Firefox has none: the mic is hidden.
//   speaking  speechSynthesis, with the voices already on the device. Local,
//             free, and in every modern browser.
//
// What is heard goes into the box, exactly as if it were typed, and is sent
// when the student stops speaking. Nothing here decides what was meant —
// that is js/board/talk.js — and nothing here calculates.

import { lang } from '../i18n.js';
import { sentences } from './talk.js';

const Rec = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
const synth = globalThis.speechSynthesis || null;

export const canListen = !!Rec;
export const canSpeak = !!(synth && globalThis.SpeechSynthesisUtterance);

const tongue = () => (lang() === 'ar' ? 'ar-SA' : 'en-GB');

/* The voice: one for the language on show, a natural-sounding one where the
   device has it. The list arrives late in Chrome, hence voiceschanged. */
let voices = [];
function loadVoices() { try { voices = synth?.getVoices() || []; } catch { voices = []; } }
if (canSpeak) { loadVoices(); synth.addEventListener?.('voiceschanged', loadVoices); }
function pickVoice() {
  const want = tongue(), base = want.slice(0, 2);
  const fit = voices.filter((v) => v.lang?.replace('_', '-').toLowerCase().startsWith(base));
  if (!fit.length) return null;
  const score = (v) => (v.lang.replace('_', '-') === want ? 4 : 0)
    + (/natural|neural|online|enhanced|premium/i.test(v.name) ? 3 : 0)
    + (/google/i.test(v.name) ? 2 : 0) + (v.localService ? 0 : 1);
  return [...fit].sort((a, b) => score(b) - score(a))[0];
}

/**
 * Listen once: the words as they are heard, then the whole of it when the
 * student stops.
 * @param on.heard(text)   the words so far, as they come
 * @param on.done(text)    what was said, once they stop ('' if nothing)
 * @param on.error(code)   'not-allowed', 'no-speech', 'network', …
 * @returns {{stop()}}|null — null where the browser cannot listen
 */
export function listen({ heard, done, error } = {}) {
  if (!Rec) return null;
  const rec = new Rec();
  rec.lang = tongue();
  rec.interimResults = true;
  rec.continuous = false;          // it ends itself when the student stops talking
  rec.maxAlternatives = 1;
  let said = '', ended = false;
  rec.onresult = (e) => {
    said = '';
    for (const r of e.results) said += r[0].transcript;
    heard?.(said.trim());
  };
  rec.onerror = (e) => { if (e.error !== 'aborted') error?.(e.error); };
  rec.onend = () => { if (ended) return; ended = true; done?.(said.trim()); };
  try { rec.start(); } catch { ended = true; error?.('busy'); return null; }
  return { stop() { try { rec.stop(); } catch { /* already stopped */ } } };
}

/**
 * Read a reply aloud, a sentence at a time (some browsers cut a long
 * utterance off part-way through).
 * @param text   the reply as it should be read — talk.js's `say`
 * @param on.end()  told once it has all been said, or been hushed
 */
let speaking = 0;
export function speak(text, { end } = {}) {
  if (!canSpeak) { end?.(); return; }
  hush();
  const me = ++speaking;
  const parts = sentences(text);
  const voice = pickVoice();
  if (!parts.length || (lang() === 'ar' && !voice)) { end?.(); return; }   // no Arabic voice here: the subtitles say it
  let left = parts.length;
  const finish = () => { if (me === speaking && --left <= 0) end?.(); };
  for (const p of parts) {
    const u = new SpeechSynthesisUtterance(p);
    u.lang = voice?.lang || tongue();
    if (voice) u.voice = voice;
    u.rate = 1.02;
    u.onend = finish; u.onerror = finish;
    synth.speak(u);
  }
}
/** Stop talking at once — the student has started to speak, or typed. */
export function hush() {
  speaking++;
  try { synth?.cancel(); } catch { /* nothing to stop */ }
}
export const isSpeaking = () => !!synth?.speaking;
