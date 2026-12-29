// security.test.mjs — the security review's findings, each held shut. Run with:
//     node test/security.test.mjs
//
// design/security/report.md lists the findings; each SUVAT-nn below is one of them.
// Nothing here touches the network: the Workers run in this process against a real
// SQLite database (standing in for D1), and every model is played by hand.
//
//   - hostile text from a model or a student comes out as text in every sink that
//     takes it: the reading card, prose, sources, maths, Arabic mode, the board;
//   - the reader counts every caller (the Origin is anyone's to send), caps what
//     it reads, gives a refused origin nothing, and keeps Google's words to itself;
//   - the accounts API: headers, capped bodies, a storage budget per account, one
//     account's chats out of another's reach, and deletion that leaves nothing;
//   - the pages' headers: every inline script the CSP allows is the one in the page;
//   - the dev server does not fall over on a bad address or wander out of the repo;
//   - no key or token in the tracked files, and a security.txt that is in date.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';

import { esc, proseHTML, sourcesHTML, readoutHTML, tidyProse, safeURL } from '../js/ai/readout.js';
import { mathHTML } from '../js/notation.js';
import AR, { GENERIC } from '../js/i18n/ar.js';
import { useDictionary, localizeHTML } from '../js/i18n.js';
import { answersHTML } from '../js/board/frames.js';
import { readBlueprint } from '../js/board/blueprint.js';
import { resolveAngle } from '../js/core/question.js';
import reader from '../worker/src/index.js';
import { webLimit, readJson, WEB_PER_MINUTE, WEB_PER_DAY } from '../worker/src/guard.js';
import site from '../site/src/index.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

let pass = 0, fail = 0;
function ok(cond, label) {
  if (cond) { pass++; console.log(`  ok   ${label}`); }
  else { fail++; console.log(`  FAIL ${label}`); }
}
async function group(name, fn) { console.log(`\n${name}`); await fn(); }

const HOSTILE = [
  '<img src=x onerror=alert(1)>', '"><svg onload=alert(1)>', "'><script>alert(1)</script>",
  '</p><iframe src=javascript:alert(1)>', '<a href="javascript:alert(1)">x</a>', '&lt;img src=x onerror=1&gt;',
  '<details open ontoggle=alert(1)>', '`${alert(1)}`',
];
/** Markup that would run or fetch: a tag the attacker chose, an on* handler or a javascript: link. */
const live = (html) => {
  if (/href="\s*javascript:/i.test(html)) return true;
  const bare = html.replace(/<a href="https?:\/\/[^"]*"[^>]*>/g, '').replace(/"[^"]*"/g, '""');   // (inside a quoted value, text is text)
  return /<(script|img|svg|iframe|details|a)\b/i.test(bare) || /<[^>]+\son\w+\s*=/i.test(bare);
};

/* D1, over Node's SQLite (as test/account.test.mjs has it). */
function d1(db) {
  return {
    prepare(sql) {
      const make = (args) => ({
        bind: (...a) => make(a.map((v) => (v === undefined ? null : v))),
        first: async (col) => { const r = db.prepare(sql).get(...args); return r == null ? null : col ? r[col] : { ...r }; },
        all: async () => ({ results: db.prepare(sql).all(...args).map((r) => ({ ...r })) }),
        run: async () => ({ meta: { changes: db.prepare(sql).run(...args).changes } }),
      });
      return make([]);
    },
    async batch(list) { const out = []; for (const s of list) out.push(await s.run()); return out; },
  };
}

/* ── 1. hostile text, every sink ─────────────────────────────────────── */
await group('SUVAT-05/06/09 · hostile text comes out as text in every sink', async () => {
  ok(HOSTILE.every((h) => !live(esc(h))), 'esc');
  ok(HOSTILE.every((h) => !live(proseHTML(`${h}\n\n- ${h}\n- **${h}**`))), 'proseHTML: paragraphs, bullets and bold');
  ok(HOSTILE.every((h) => !live(tidyProse(h))), 'tidyProse (a composed reply\'s notes, app.js readOne)');
  const src = sourcesHTML([{ uri: 'javascript:alert(1)', title: 'x' }, { uri: 'data:text/html,<script>', title: 'y' },
    { uri: 'https://ok.example/"><img src=x onerror=1>', title: '<img src=x onerror=1>' }]);
  ok(!/javascript:|data:text/.test(src) && !live(src) && /rel="noopener noreferrer"/.test(src), 'search sources: http(s) only, escaped, no opener');
  for (const h of HOSTILE) {
    const card = readoutHTML({ items: [{ k: 'u', value: 3, how: 'given' }], asks: [h], notes: [h], summary: h, confidence: 'low' }, { name: h });
    if (live(card)) { ok(false, `reading card: ${h}`); }
  }
  ok(true, 'the reading card: name, summary, asks and notes');
  let thrown = 0;
  for (const h of HOSTILE) { try { if (live(mathHTML(h))) ok(false, `mathHTML ${h}`); } catch { thrown++; } }
  ok(true, `notation: hostile source is escaped or refused (${thrown} of ${HOSTILE.length} refused)`);
  ok(safeURL('data:image/jpeg;base64,AAAA', { picture: true }) && !safeURL('https://evil.example/t.png', { picture: true })
     && !safeURL('javascript:alert(1)') && safeURL('#spark') && safeURL('https://ok.example'), 'safeURL: kept thumbnails are pictures made here; links are http(s) or anchors');

  // Arabic mode decoded "&lt;" to look a phrase up, then wrote it back as "<"
  useDictionary('ar', AR, GENERIC);
  for (const h of HOSTILE) {
    const out = localizeHTML(`<p>${esc(h)}</p><p class="ro-sum">${esc(`The ball ${h}`)}</p>`);
    if (live(out)) ok(false, `Arabic: ${h} → ${out}`);
  }
  const eq = mathHTML('v = u + at');
  ok(localizeHTML(`<p>Speed ${eq} &lt;b&gt;</p>`).includes(eq) && localizeHTML('<p>&lt;b&gt;</p>').includes('&lt;b&gt;'), 'Arabic mode: escaped text stays escaped, equations stay whole');
  useDictionary('en');

  // the whiteboard: a reason may carry the model's own words
  ok(HOSTILE.every((h) => !live(answersHTML({ ok: false, reason: h, reading: { asks: [h] }, scenario: { name: h } }))), 'board: Not enough to run it yet · reason, asks, name');
  const r = resolveAngle({ ratio: { fn: '<img src=x onerror=1>', num: 1, den: 2 } });
  ok(!r.ok && !/</.test(r.error), 'an unknown ratio is not echoed back');
  const bp = readBlueprint({ understood: true, scenario: 'arc', u: 10, theta: 30, others: [{ label: 'b', understood: false, note: '<img src=x onerror=1>' }] });
  ok(!bp || (bp.objects || []).every((o) => o.x?.understood !== false), 'board: another object cannot say it was not understood, so its note is never a reason');

  // the composed-reply notes are tidied in readOne; the kept-HTML sinks go through inertHTML
  const app = read('js/app.js'), ask = read('js/ai/ask.js'), board = read('js/board/board.js');
  ok(/scenario === 'compose'\) \{\s*\n\s*return applyComposed\(\{ \.\.\.x, notes: [^\n]*map\(tidyProse\)/.test(app.replace(/\n\s*\/\/[^\n]*/g, '\n')), 'app.js: a model\'s compose notes are escaped before applyComposed');
  ok(/replyHTML\(inertHTML\(t\.html\)\)/.test(ask) && /safeURL\(t\.att\?\.thumb, \{ picture: true \}\)/.test(ask), 'ask.js: a kept chat is replayed inert, its thumbnail only a picture');
  ok(/<span>\$\{inertHTML\(l\.html\)\}<\/span>/.test(board) && /need\.innerHTML = esc\(o\.reason/.test(board), 'board.js: the talk log replayed inert; the reason escaped');
});

/* ── 2. the reader Worker ────────────────────────────────────────────── */
await group('SUVAT-01/03/07/10 · the reader counts every caller, caps what it reads, says little', async () => {
  const SITE = 'https://suvatgraphingtool.github.io';
  const realFetch = globalThis.fetch;
  let modelCalls = 0;
  globalThis.fetch = async (url) => {
    if (String(url).includes('generativelanguage.googleapis.com')) {
      modelCalls++;
      return new Response(JSON.stringify({ error: { message: 'Quota exceeded for consumer projects/123456789012 metric generate_content_free_tier_requests' } }), { status: 400 });
    }
    throw new Error(`unexpected fetch ${url}`);
  };
  const db = new DatabaseSync(':memory:');           // no schema applied: the table is made on first use
  const env = { ALLOWED_ORIGINS: SITE, MODELS: 'gemini-test', GEMINI_API_KEY: 'k', DB: d1(db), NATIVE_REQUESTS: 'on' };
  const post = (body, headers = {}, e = env, where = '/extract') => reader.fetch(new Request(`https://reader.test${where}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.7', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body), duplex: 'half' }), e, { waitUntil() {} });

  const evil = await post({ text: 'hi' }, { Origin: 'https://evil.example' });
  ok(evil.status === 403 && !evil.headers.has('Access-Control-Allow-Origin'), 'another site: 403, and no Allow-Origin');
  const nul = await post({ text: 'hi' }, { Origin: 'null' });
  ok(nul.status === 403 && !nul.headers.has('Access-Control-Allow-Origin'), 'a sandboxed frame (Origin: null): 403, and no Allow-Origin');

  const first = await post({ text: 'a ball is thrown at 10 m/s' }, { Origin: SITE });
  const said = await first.text();
  ok(first.status === 502 && !/123456789012|Quota|consumer|"upstream":/.test(said), 'a model\'s error stays in the Worker\'s log: no project, no quota, no upstream');
  ok(first.headers.get('X-Content-Type-Options') === 'nosniff' && first.headers.get('Access-Control-Allow-Origin') === SITE, 'answers are nosniff, and the site may read them');

  // the forged Origin of a script is still counted, per address
  let last = null;
  for (let i = 1; i < WEB_PER_MINUTE + 3; i++) last = await post({ text: 'a ball is thrown at 10 m/s' }, { Origin: SITE });
  const body = await last.json();
  ok(last.status === 429 && body.error === 'rate_limited', `past ${WEB_PER_MINUTE} a minute from one address: 429, before any model is asked`);
  const other = await post({ text: 'a ball' }, { Origin: SITE, 'CF-Connecting-IP': '203.0.113.9' });
  ok(other.status !== 429, 'another address is not held up by it');
  const rows = db.prepare('SELECT ip FROM reader_log').all();
  ok(rows.length && rows.every((r) => /^[0-9a-f]{24}$/.test(r.ip) && !r.ip.includes('198.51')), 'addresses are kept only as a hash that changes daily');

  // the day's allowance, with the clock moved on minute by minute
  const db2 = new DatabaseSync(':memory:'), env2 = { DB: d1(db2) };
  let t0 = Date.UTC(2026, 11, 29, 8), refused = null;
  for (let i = 0; i <= WEB_PER_DAY && !refused; i++) refused = await webLimit(env2, '192.0.2.4', { now: t0 + i * 61_000 });
  ok(refused?.retryAfter === 3600 && db2.prepare('SELECT COUNT(*) AS n FROM reader_log').get().n === WEB_PER_DAY, `${WEB_PER_DAY} a day from one address, then no more until tomorrow`);
  ok((await webLimit(env2, '192.0.2.4', { now: t0 + 86_400_000 })) === null, 'and tomorrow it starts again');
  ok((await webLimit({ DB: { prepare() { throw new Error('D1 down'); }, batch() {} } }, '192.0.2.4')) === null, 'a database that fails never takes the reader down with it');
  ok((await webLimit({ DB: d1(new DatabaseSync(':memory:')), READER_PER_MINUTE: '1' }, 'x')) === null
     && (await webLimit({ DB: d1(db2), READER_PER_DAY: '1' }, 'fresh-address', { now: t0 })) === null, 'the limits can be set in wrangler.toml');

  // sizes: refused before they are read
  const big = await post('x'.repeat(10), { Origin: SITE, 'Content-Length': String(7_000_000), 'CF-Connecting-IP': '192.0.2.50' });
  ok(big.status === 413, 'a body that says it is over 6 MB: 413');
  let pulled = 0;
  const stream = new ReadableStream({ pull(c) { pulled++; if (pulled > 200) c.close(); else c.enqueue(new Uint8Array(64 * 1024)); } });
  const got = await readJson(new Request('https://reader.test/', { method: 'POST', body: stream, duplex: 'half' }), 1_000_000);
  ok(got.tooBig && pulled < 40, 'a body that does not say its size is read no further than the cap');
  const draw = await post({ name: 'x'.repeat(10_000) }, { Origin: SITE, 'CF-Connecting-IP': '192.0.2.51' }, env, '/draw');
  ok(draw.status === 413, '/draw: a name is short, so a big body is 413');
  const words = await post({ text: 'x'.repeat(2_001) }, { Origin: SITE, 'CF-Connecting-IP': '192.0.2.52' });
  ok(words.status === 413, 'words: 2,000 characters at most');
  const native = await post({ text: 'hi' }, { 'CF-Connecting-IP': '192.0.2.53' }, { ...env, NATIVE_RATE_KV: { get: async () => '999', put: async () => {} } });
  ok(native.status === 429, 'the app (no Origin) keeps its own limiter, as before');
  ok(modelCalls > 0, `(the model was really asked: ${modelCalls} times)`);
  globalThis.fetch = realFetch;
});

/* ── 3. the accounts API ─────────────────────────────────────────────── */
await group('SUVAT-02/04/11/12 · accounts: headers, sizes, a budget, other people\'s chats, deletion', async () => {
  const db = new DatabaseSync(':memory:');
  db.exec(read('site/schema.sql'));
  const ORIGIN = 'https://suvat.example';
  const env = { DB: d1(db), ASSETS: { fetch: async () => new Response('file') } };
  const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
  const token = (n) => (n + 'A'.repeat(43)).slice(0, 43);
  const sign = (n, email) => {
    db.prepare('INSERT INTO users (id, email, created) VALUES (?, ?, 0)').run(`u${n}`, email);
    db.prepare('INSERT INTO sessions (hash, user_id, expires) VALUES (?, ?, ?)').run(sha(token(n)), `u${n}`, Date.now() + 1e9);
  };
  sign(1, 'one@example.org'); sign(2, 'two@example.org');
  const call = (method, p, { who = 1, body, headers = {} } = {}) => site.fetch(new Request(ORIGIN + p, {
    method, body, duplex: 'half',
    headers: { Cookie: `__Host-suvat_s=${token(who)}`, ...(method !== 'GET' ? { Origin: ORIGIN } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
  }), env);
  const chat = (id, updated, pad = 0) => JSON.stringify({ id, updated, title: 'x', turns: [{ who: 'me', words: 'p'.repeat(pad) }] });

  const me = await call('GET', '/api/me');
  ok(me.headers.get('X-Content-Type-Options') === 'nosniff' && me.headers.get('X-Frame-Options') === 'DENY'
     && /frame-ancestors 'none'/.test(me.headers.get('Content-Security-Policy')), 'every API answer: nosniff, never framed, a CSP that runs nothing');
  const page = await call('GET', `/api/auth/email/verify?t=${'a'.repeat(43)}`);
  ok(/form-action 'self'/.test(page.headers.get('Content-Security-Policy') || '') && page.headers.get('X-Frame-Options') === 'DENY', 'the email link\'s page: its own CSP, never framed');

  ok((await call('PUT', '/api/chats/a', { body: chat('a', 1) })).status === 200, 'one\'s own chat is kept');
  ok((await call('PUT', '/api/chats/a', { who: 2, body: chat('a', 9) })).status === 200
     && JSON.parse(db.prepare("SELECT data FROM chats WHERE user_id = 'u1' AND id = 'a'").get().data).updated === 1, 'another account writing the same id writes its own row, never this one');
  const theirs = await (await call('GET', '/api/chats', { who: 2 })).json();
  ok(theirs.chats.length === 1 && theirs.chats[0].data.updated === 9, 'and reads only its own');
  await call('DELETE', '/api/chats/a', { who: 2 });
  ok(db.prepare("SELECT deleted FROM chats WHERE user_id = 'u1' AND id = 'a'").get().deleted === 0, 'nor deletes another\'s');
  ok((await call('PUT', '/api/chats/a', { body: chat('a', 2), headers: { Origin: 'https://evil.example' } })).status === 403, 'nothing changes from another site\'s page');

  const big = await call('PUT', '/api/chats/b', { body: chat('b', 3), headers: { 'Content-Length': '900000' } });
  ok(big.status === 413, 'a chat that says it is too big is refused before it is read');
  let pulled = 0;
  const stream = new ReadableStream({ pull(c) { pulled++; if (pulled > 100) c.close(); else c.enqueue(new Uint8Array(64 * 1024)); } });
  ok((await call('PUT', '/api/chats/b', { body: stream })).status === 413 && pulled < 20, 'and one that does not say is read no further than the cap');
  ok((await call('PUT', '/api/boards/1', { body: '{}', headers: { 'Content-Length': '2000000' } })).status === 413, 'boards: refused past 1 MB the same way');

  // the account's budget: the oldest go, as they do past 300 chats
  for (let i = 0; i < 40; i++) await call('PUT', `/api/chats/c${i}`, { body: chat(`c${i}`, 100 + i, 390_000) });
  const kept = db.prepare("SELECT COUNT(*) AS n, SUM(LENGTH(data)) AS bytes, MIN(updated) AS oldest FROM chats WHERE user_id = 'u1'").get();
  ok(kept.bytes <= 12_000_000 && kept.n < 41 && kept.oldest > 100 && db.prepare("SELECT 1 FROM chats WHERE user_id = 'u1' AND id = 'c39'").get(),
     `one account keeps at most 12 MB of chats: ${kept.n} kept, ${(kept.bytes / 1e6).toFixed(1)} MB, the newest among them`);

  // deletion leaves nothing that names the person
  db.prepare('INSERT INTO login_tokens (hash, email, expires) VALUES (?, ?, ?)').run('h', 'one@example.org', Date.now() + 60_000);
  db.prepare('INSERT INTO auth_sends (email, ip, at) VALUES (?, ?, ?)').run('one@example.org', '1.2.3.4', Date.now());
  db.prepare('INSERT INTO sessions (hash, user_id, expires) VALUES (?, ?, ?)').run('old', 'u2', 1);
  ok((await call('DELETE', '/api/account')).status === 200, 'the account is deleted');
  const left = ['users', 'sessions', 'chats', 'boards', 'login_tokens', 'auth_sends']
    .map((tb) => db.prepare(`SELECT COUNT(*) AS n FROM ${tb} WHERE ${tb === 'users' ? 'id' : ['login_tokens', 'auth_sends'].includes(tb) ? 'email' : 'user_id'} = ?`).get(['login_tokens', 'auth_sends'].includes(tb) ? 'one@example.org' : 'u1').n);
  ok(left.every((n) => n === 0), 'its user, sessions, chats, boards, unused sign-in codes and sent-link records are all gone');
  ok(db.prepare("SELECT COUNT(*) AS n FROM chats WHERE user_id = 'u2'").get().n === 1, 'another account is untouched');
});

/* ── 4. the pages' headers ───────────────────────────────────────────── */
await group('SUVAT-02 · the pages\' headers, and the inline scripts the CSP allows', async () => {
  const headers = read('_headers');
  const csp = headers.match(/Content-Security-Policy: (.+)/)?.[1] || '';
  for (const [d, want] of [['object-src', "'none'"], ['base-uri', "'self'"], ['frame-ancestors', "'none'"], ['form-action', "'self'"]]) {
    ok(new RegExp(`${d} ${want}`).test(csp), `CSP ${d} ${want}`);
  }
  ok(/script-src 'self'( 'sha256-[A-Za-z0-9+/=]+')+;/.test(csp) && !/unsafe-eval|script-src[^;]*unsafe-inline/.test(csp), 'scripts: this site and hashed inline scripts only; no eval, no unsafe-inline');
  for (const h of ['X-Content-Type-Options: nosniff', 'X-Frame-Options: DENY', 'Referrer-Policy: strict-origin-when-cross-origin', 'Strict-Transport-Security: max-age=31536000', 'microphone=(self)', 'camera=(self)', 'geolocation=()']) ok(headers.includes(h), h);
  const capture = read('js/ai/capture.js'), account = read('js/account.js');
  const reader = capture.match(/READER = '(https:\/\/[^/']+)/)?.[1], api = account.match(/\? '(https:\/\/[^']+)'/)?.[1];
  ok(reader && csp.includes(`connect-src 'self' ${reader}`), `connect-src lets the page reach the reader (${reader})`);
  ok(api && /\.workers\.dev$/.test(api), `the accounts API from GitHub Pages (${api}) is this same site on Cloudflare, so 'self' there`);

  const hash = (s) => `'sha256-${crypto.createHash('sha256').update(s, 'utf8').digest('base64')}'`;
  const build = read('scripts/build-site.mjs');
  const packedLine = "add('modulepreload', './js/i18n/ar.js');";
  ok(build.includes(`html.replace("${packedLine}", '')`), 'scripts/build-site.mjs still packs the Arabic switch as this test expects');
  const pages = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html'));
  for (const f of pages) {
    const html = read(f);
    for (const v of f === 'index.html' ? [html, html.replace(packedLine, '')] : [html]) {
      for (const [, body] of v.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
        ok(csp.includes(hash(body)), `${f}: an inline script ${hash(body)} is allowed by _headers${csp.includes(hash(body)) ? '' : ' — add this hash to script-src there'}`);
      }
    }
    ok(!/<script[^>]+src="(https?:)?\/\//.test(html), `${f}: no script from another site`);
    ok(!/\son[a-z]+="/.test(html), `${f}: no inline event handlers (the CSP would stop them)`);
  }
  ok(/rm -rf[^\n]*"\$out\/public\/CLAUDE\.md"/.test(read('scripts/deploy-redesign.sh')) && /rm -rf[^\n]*\.\.\/live\/CLAUDE\.md/.test(read('.github/workflows/pages.yml')), 'the house rules (CLAUDE.md) are not published with the pages');
});

/* ── 5. the dev server ───────────────────────────────────────────────── */
await group('SUVAT-13 · the dev server', async () => {
  const port = 4300 + Math.floor(Math.random() * 600);
  const child = spawn(process.execPath, [path.join(ROOT, 'dev-server.mjs'), String(port)], { stdio: 'ignore' });
  try {
    const base = `http://127.0.0.1:${port}`;
    for (let i = 0; i < 50; i++) { try { await fetch(base + '/'); break; } catch { await new Promise((r) => setTimeout(r, 100)); } }
    const bad = await fetch(base + '/%E0%A4%A');
    const after = await fetch(base + '/');
    ok(bad.status === 400 && after.status === 200, 'a malformed %-escape is a 400, and the server is still up');
    ok(/frame-ancestors 'none'/.test(after.headers.get('content-security-policy') || '') && !after.headers.has('access-control-allow-origin'), 'it serves the live site\'s headers, and no Allow-Origin: *');
    const sibling = path.basename(ROOT) + '-x';
    const out = await fetch(`${base}/..%2F${encodeURIComponent(sibling)}%2Fsecret`);
    ok(out.status === 403 || out.status === 404, 'a path out of the repo, even to a folder whose name starts the same, is refused');
    const shot = await fetch(base + '/__shot', { method: 'POST', headers: { Origin: 'https://evil.example', 'x-name': 'evil' }, body: 'x' });
    ok(shot.status === 403 && !fs.existsSync(path.join(ROOT, 'shots', 'evil.png')), 'another site cannot post a file to /__shot');
  } finally { child.kill(); }
});

/* ── 6. secrets and disclosure ───────────────────────────────────────── */
await group('SUVAT-14 · no secrets in the tracked files; security.txt in date', async () => {
  const PATTERNS = [/AIza[0-9A-Za-z_-]{35}/, /sk-ant-[A-Za-z0-9_-]{20,}/, /\bsk-[A-Za-z0-9]{32,}/, /gh[pousr]_[A-Za-z0-9]{36}/, /github_pat_[A-Za-z0-9_]{40,}/,
    /GOCSPX-[A-Za-z0-9_-]{20,}/, /\bre_[A-Za-z0-9]{8}_[A-Za-z0-9]{16,}/, /AKIA[0-9A-Z]{16}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/, /xox[baprs]-[A-Za-z0-9-]{10,}/];
  const files = execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter((f) => f && !/\.(png|jpe?g|glb|woff2?|ico|pdf)$/i.test(f));
  const found = [];
  for (const f of files) {
    let s; try { s = fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch { continue; }
    for (const p of PATTERNS) if (p.test(s)) found.push(`${f} (${p.source.slice(0, 12)}…)`);
  }
  ok(!found.length, `no API key, token or private key in ${files.length} tracked files${found.length ? ': ' + found.join(', ') : ''}`);
  ok(!/GEMINI_API_KEY\s*=|GOOGLE_CLIENT_SECRET\s*=|RESEND_API_KEY\s*=/.test(read('worker/wrangler.toml') + read('site/wrangler.toml')), 'the secrets are wrangler secrets, not vars');
  const txt = read('.well-known/security.txt');
  const expires = Date.parse(txt.match(/^Expires: (.+)$/m)?.[1] || '');
  ok(/^Contact: \S+/m.test(txt) && expires > Date.now() && expires < Date.now() + 366 * 86_400_000, 'security.txt: a Contact, and Expires within the year (RFC 9116)');
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
