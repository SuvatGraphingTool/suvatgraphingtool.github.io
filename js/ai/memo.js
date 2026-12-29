// memo.js — a question asked before is not sent to the reader again.
//
// Every reader call spends the shared allowance (worker/README.md), and a
// student often asks the same typed question twice: after a reload, after
// going back to change a number. So a fresh typed question (not a photo, not a
// follow-up in a conversation, not a web search) is kept with the reader's
// answer in this browser, and the same words asked again are answered from it.
//
// It lives in localStorage, which can be missing, full or refused (a private
// window): then nothing is kept and every question goes to the reader, as it
// always did. Nothing here changes what the reader says; it only remembers it.

const KEY = 'suvat.memo.v1';
/** How many answers are kept: the oldest goes first. */
export const KEEP = 40;
/** How long an answer is kept: the reader and the library change. */
export const DAYS = 14;

/** The words that make two questions the same: case, spacing and the full stop at the end don't count. */
export function keyOf(text, { mode = '', lang = 'en' } = {}) {
  if (typeof text !== 'string') return '';
  const words = text.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').replace(/[\s.?!]+$/, '').trim();
  return words.length < 8 ? '' : `${lang}|${mode}|${words}`;
}

const load = (store) => { try { const v = JSON.parse(store.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
const save = (store, list) => { try { store.setItem(KEY, JSON.stringify(list)); } catch { /* full or refused: keep nothing */ } };
const storeOf = (store) => { if (store) return store; try { return globalThis.localStorage || null; } catch { return null; } };

/** The kept answer to this question, or null. */
export function recall(key, { store, now = Date.now() } = {}) {
  const s = storeOf(store); if (!key || !s) return null;
  const hit = load(s).find((e) => e.k === key && now - e.at < DAYS * 864e5);
  return hit ? hit.v : null;
}

/** Keep the reader's answer to this question (only an answer that worked). */
export function remember(key, value, { store, now = Date.now() } = {}) {
  const s = storeOf(store); if (!key || !s || !value || value.ok === false) return;
  const list = load(s).filter((e) => e.k !== key && now - e.at < DAYS * 864e5);
  list.unshift({ k: key, at: now, v: value });
  save(s, list.slice(0, KEEP));
}
