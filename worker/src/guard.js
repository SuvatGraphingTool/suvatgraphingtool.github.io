// guard.js — what the reader refuses before any model is asked.
//
// Security review, 29 Dec 2026 (design/security/report.md, SUVAT-01 and -03):
//   - Origin is a browser's word, not proof: any script can send the site's
//     Origin. Since the web RATE_KV binding was renamed NATIVE_RATE_KV
//     (4fb916d), nothing limited a caller that did, so one script could spend
//     every student's day of readings in minutes. webLimit() counts each
//     address in the D1 database the Worker already has, and falls open (with
//     a log line) only if the database itself fails, so the live site never
//     loses the reader to its own limiter.
//   - A body was read whole before its size was checked. readJson() stops at
//     the cap, whatever the request says its length is.

const MINUTE_MS = 60_000, DAY_MS = 86_400_000;

/**
 * Per address, generous enough for a classroom behind one school address
 * (thirty students, a few questions each), small enough that one script
 * cannot drink the shared allowance. Both can be set in wrangler.toml's
 * [vars] as READER_PER_MINUTE and READER_PER_DAY.
 */
export const WEB_PER_MINUTE = 10;
export const WEB_PER_DAY = 150;

/** The body as JSON, read no further than `max` bytes. { body } | { tooBig } | { bad } */
export async function readJson(request, max) {
  const declared = Number(request.headers.get('Content-Length'));
  if (Number.isFinite(declared) && declared > max) return { tooBig: true };
  if (!request.body) return { bad: true };
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) { await reader.cancel().catch(() => {}); return { tooBig: true }; }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) { bytes.set(c, at); at += c.byteLength; }
  try { return { body: JSON.parse(new TextDecoder().decode(bytes)) }; }
  catch { return { bad: true }; }
}

/** An address, kept only as a hash that changes every day (as worker/src/draw.js keeps it). */
export async function addressHash(ip, now) {
  const day = new Date(now).toISOString().slice(0, 10);
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`reader:${day}:${ip}`));
  return [...new Uint8Array(bytes)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
}

const TABLE = `CREATE TABLE IF NOT EXISTS reader_log (ip TEXT NOT NULL, at INTEGER NOT NULL)`;
const INDEX = `CREATE INDEX IF NOT EXISTS reader_log_ip ON reader_log(ip, at)`;

/**
 * Count one reading for this address, or say why not: null, or { message, retryAfter }.
 * No database bound: null (local testing). The table is made on first use if
 * site/schema.sql has not been applied yet.
 */
export async function webLimit(env, ip, { now = Date.now(), ctx = null } = {}) {
  const db = env.DB;
  if (!db) return null;
  const perMinute = Number(env.READER_PER_MINUTE) || WEB_PER_MINUTE;
  const perDay = Number(env.READER_PER_DAY) || WEB_PER_DAY;
  const counts = async (who) => db.prepare(
    'SELECT SUM(at > ?) AS minute, COUNT(*) AS day FROM reader_log WHERE ip = ? AND at >= ?')
    .bind(now - MINUTE_MS, who, now - (now % DAY_MS)).first();
  try {
    const who = await addressHash(ip, now);
    let seen;
    try { seen = await counts(who); }
    catch (e) {
      if (!/no such table/i.test(String(e?.message || e))) throw e;
      await db.batch([db.prepare(TABLE), db.prepare(INDEX)]);
      seen = await counts(who);
    }
    if (Number(seen?.minute || 0) >= perMinute) return { message: 'Slow down a moment — try again in a minute.', retryAfter: 60 };
    if (Number(seen?.day || 0) >= perDay) return { message: "You've used today's AI readings. Type the numbers in instead.", retryAfter: 3600 };
    await db.prepare('INSERT INTO reader_log (ip, at) VALUES (?, ?)').bind(who, now).run();
    // yesterday's rows are no use to anyone: cleared now and then, never on the student's clock
    if (Math.random() < 0.02) {
      const sweep = db.prepare('DELETE FROM reader_log WHERE at < ?').bind(now - 2 * DAY_MS).run().catch(() => {});
      ctx?.waitUntil?.(sweep);
    }
  } catch (e) {
    console.error('reader limit store failed', e?.message || e);
  }
  return null;
}
