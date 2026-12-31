// vectors.js — vectors written in i and j, read out of a question: each with its two parts and the words either side.

const fin = (x) => typeof x === 'number' && Number.isFinite(x);
export const num = (s) => { const t = String(s ?? '').replace(/\s+/g, '').replace(/[−–]/g, '-'); return t === '' || t === '+' ? 1 : t === '-' ? -1 : +t; };

/** the vectors in the words, (4i + 7j), and the words without them */
export function vectorsOf(raw) {
  const out = [], rest = raw.replace(/\(?\s*(?:([+\-−–]?\s*\d*\.?\d*)\s*\*?\s*\bi|([+\-−–]?\s*\d+\.?\d*)i)\b\s*(?:([+\-−–])\s*(\d*\.?\d*)\s*j\b)?\s*\)?/g, (m, a, b, s, c, at) => {
    if (!/\d|\(/.test(m)) return m; const x = num(a ?? b), y = s ? num((s === '+' ? '' : '-') + (c ?? '')) : 0; if (!fin(x) || !fin(y)) return m;
    out.push({ x, y, pre: raw.slice(Math.max(0, at - 70), at).toLowerCase(), post: raw.slice(at + m.length, at + m.length + 14).trim().toLowerCase() }); return ' ⟂ '; });
  return { list: out, rest };
}
