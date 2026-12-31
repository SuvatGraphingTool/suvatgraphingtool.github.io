// held.js — the kits by name, empty until they are fetched.
//
// The kits are the bulk of the app (over two hundred files, their engines and
// stages with them) and a page that has just opened needs none of them. So the
// page starts without them and asks for them the moment it is up; js/kits/index.js
// fills this object when it loads. Anything that opens a scenario waits on
// withKits() first: null when they are in, else a promise that they will be.

export const KITS = {};
let coming = null;

/** are they in? */
export const kitsIn = () => Object.keys(KITS).length > 0 && !!KITS.pair;

/** null when they are in; else the fetch, which can be asked for again if it failed */
export function withKits() {
  if (kitsIn()) return null;
  coming ||= import('./index.js').then((m) => { if (!kitsIn()) Object.assign(KITS, m.KITS); return true; },   // (an older index.js still in the browser's cache fills nothing itself)
    (e) => { coming = null; throw e; });
  return coming;
}

/** Every file of theirs named to the browser at once (the list is in index.html, written by
    tools/modulepreload.mjs), so they arrive together and not wave after wave. */
export function hintKits(doc = document) {
  let list = []; try { list = JSON.parse(doc.getElementById('kit-modules')?.textContent || '[]'); } catch { /* no list: they are found by reading */ }
  const f = doc.createDocumentFragment();
  for (const m of list) { const l = doc.createElement('link'); l.rel = 'modulepreload'; l.href = `./${m}`; f.append(l); }
  doc.head.append(f);
}
