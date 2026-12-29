// dev-server.mjs — static server for local development.
//
// Sends no-store so ES modules are never cached between edits. GitHub Pages
// serves the same files with its own sensible caching; this is dev only.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const PORT = Number(process.argv[2] || process.env.PORT || 4173);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js':   'text/javascript; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg':  'image/svg+xml',
  '.png':  'image/png',
  '.ico':  'image/x-icon',
};

// DEV ONLY. The design work needs real renders on disk — not approximations —
// so the page can post a canvas PNG here and it lands in shots/. Nothing in
// the app uses this, and GitHub Pages has no such endpoint.
const SHOTS = path.join(ROOT, 'shots');

// The live site's own headers (_headers: the CSP and the rest), so a page that
// breaks them breaks here first. Only the "/*" block is read.
const HEADERS = (() => {
  const out = [];
  let on = false;
  for (const line of fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').split('\n')) {
    if (/^\S/.test(line)) { on = line.trim() === '/*'; continue; }
    const m = on && line.match(/^\s+([\w-]+):\s*(.+)$/);
    // no HSTS for http://localhost, and the CSP's upgrade would send this server's requests to https
    if (m && m[1] !== 'Strict-Transport-Security') out.push([m[1], m[2].replace(/;\s*upgrade-insecure-requests/, '')]);
  }
  return out;
})();
// Only pages on this machine may post a shot; any other site the developer has open may not.
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

http.createServer((req, res) => {
  let url;
  try { url = decodeURIComponent(req.url.split('?')[0]); }
  catch { res.statusCode = 400; return res.end('bad address'); }   // a malformed %-escape once took the server down
  if (req.method === 'POST' && url === '/__shot') {
    const origin = req.headers.origin;
    if (origin && !LOCAL.test(origin)) { res.statusCode = 403; return res.end('forbidden'); }
    const name = (req.headers['x-name'] || 'shot').toString().replace(/[^a-z0-9._-]/gi, '');
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      fs.mkdirSync(SHOTS, { recursive: true });
      const b64 = Buffer.concat(chunks).toString('utf8').replace(/^data:image\/png;base64,/, '');
      fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from(b64, 'base64'));
      if (origin) res.setHeader('Access-Control-Allow-Origin', origin);
      res.end('ok ' + name);
    });
    return;
  }
  let file = path.join(ROOT, url === '/' ? 'index.html' : url);
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) { res.statusCode = 403; return res.end('forbidden'); }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  // /privacy → privacy.html, as Cloudflare and GitHub Pages serve it
  if (!fs.existsSync(file) && !path.extname(file) && fs.existsSync(file + '.html')) file += '.html';
  if (!fs.existsSync(file)) { res.statusCode = 404; return res.end('not found'); }

  res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
  res.setHeader('Cache-Control', 'no-store, must-revalidate');
  for (const [k, v] of HEADERS) res.setHeader(k, v);
  fs.createReadStream(file).pipe(res);
}).listen(PORT, '127.0.0.1', () => console.log(`SUVAT dev server → http://localhost:${PORT}`));
