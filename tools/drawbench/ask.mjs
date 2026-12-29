// ask.mjs — the draw-anything bench's way to ask other models, OFFLINE, for development only.
//
// Keys come from ~/.config/suvat-dev/keys.env (the owner's own, never committed, never sent to the
// site): GEMINI_API_KEY for the Gemini API, CF_ACCOUNT_ID + CF_API_TOKEN for Workers AI on the
// owner's PERSONAL Cloudflare account (its own free allowance, not the live site's).
//
//   const text = await ask('gemini-3.8-flash', prompt, { json: true });
//   const text = await ask('@cf/openai/gpt-oss-120b', prompt);

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const keys = {};
try {
  for (const line of fs.readFileSync(path.join(os.homedir(), '.config/suvat-dev/keys.env'), 'utf8').split('\n')) {
    const m = /^([A-Z_]+)=(.*)$/.exec(line.trim()); if (m) keys[m[1]] = m[2].trim();
  }
} catch { /* no keys: ask() throws when called */ }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Ask one model one thing. Retries rate limits. Returns the text. */
export async function ask(model, prompt, { json = false, system = '', temperature = 0.9, maxTokens = 8192, tries = 4 } = {}) {
  for (let i = 0; ; i++) {
    try {
      if (model.startsWith('@cf/')) return await askCF(model, prompt, { system, temperature, maxTokens, json });
      return await askGemini(model, prompt, { json, system, temperature, maxTokens });
    } catch (e) {
      if (i + 1 >= tries || !/429|503|500|overloaded|rate|timeout|fetch failed/i.test(String(e.message))) throw e;
      await sleep(4000 * (i + 1) ** 2);
    }
  }
}

async function askGemini(model, prompt, { json, system, temperature, maxTokens }) {
  if (!keys.GEMINI_API_KEY) throw new Error('no GEMINI_API_KEY in ~/.config/suvat-dev/keys.env');
  const body = { contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature, maxOutputTokens: maxTokens, ...(json ? { responseMimeType: 'application/json' } : {}) } };
  if (system) body.systemInstruction = { parts: [{ text: system }] };
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': keys.GEMINI_API_KEY }, body: JSON.stringify(body), signal: AbortSignal.timeout(240000) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${r.status} ${d.error?.message || ''}`);
  return (d.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
}

async function askCF(model, prompt, { system, temperature, maxTokens, json }) {
  if (!keys.CF_API_TOKEN || !keys.CF_ACCOUNT_ID) throw new Error('no CF_API_TOKEN / CF_ACCOUNT_ID in ~/.config/suvat-dev/keys.env');
  const messages = [...(system ? [{ role: 'system', content: system }] : []), { role: 'user', content: prompt }];
  const body = { messages, temperature, max_tokens: maxTokens, ...(json ? { response_format: { type: 'json_object' } } : {}) };
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${keys.CF_ACCOUNT_ID}/ai/run/${model}`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${keys.CF_API_TOKEN}` }, body: JSON.stringify(body), signal: AbortSignal.timeout(240000) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.success === false) throw new Error(`${r.status} ${(d.errors || []).map((e) => e.message).join('; ')}`);
  const res = d.result || {};
  if (typeof res.response === 'string') return res.response;
  if (res.response && typeof res.response === 'object') return JSON.stringify(res.response);
  const c = res.choices?.[0]?.message;
  return c?.content ?? res.output_text ?? JSON.stringify(res);
}

/** The first JSON value in a model's text (it may wrap it in prose or a code fence). */
export function firstJSON(text) {
  const s = String(text);
  // whichever kind of bracket comes first is the outer value
  const order = s.indexOf('{') >= 0 && (s.indexOf('[') < 0 || s.indexOf('{') < s.indexOf('[')) ? ['{', '['] : ['[', '{'];
  for (const open of order) {
    const i = s.indexOf(open);
    if (i < 0) continue;
    const close = open === '[' ? ']' : '}';
    for (let j = s.lastIndexOf(close); j > i; j = s.lastIndexOf(close, j - 1)) {
      try { return JSON.parse(s.slice(i, j + 1)); } catch { /* shorter */ }
    }
  }
  return null;
}
