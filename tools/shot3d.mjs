#!/usr/bin/env node
// shot3d.mjs — a picture of an experiment's 3D stage, from where you say, for looking at.
//
//   node dev-server.mjs 4190 &                               (a server of your own, from the repo root)
//   node tools/shot3d.mjs --port 4190 --id two-angles --out /tmp/a.png
//        [--yaw 40] [--pitch 10] [--zoom 1.5]   added to that experiment's own camera (degrees; zoom > 1 is closer)
//        [--wide | --follow]                    the whole scene, or close on the movers (default: the experiment's own)
//        [--at 1.2]                             start it and take the picture this many seconds in (default: before it starts)
//        [--view 2d]                            the flat stage instead
//        [--size 1280x800] [--light]            the window; the light theme
//        [--gate]                               leave the Start experiment veil up
//
// Headless Chrome with software WebGL (there is no GPU in headless here), driven by playwright-core from
// tools/verify. NOT BETWEEN 23:00 AND 06:00: browsers are closed on this machine then, and that is not to be worked round.

import { chromium } from '/home/tr/Projects/SUVAT-new/tools/verify/node_modules/playwright-core/index.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
const has = (k) => process.argv.includes(`--${k}`);
const hour = new Date().getHours();
if (hour >= 23 || hour < 6) { console.error('shot3d: no browsers between 23:00 and 06:00 on this machine.'); process.exit(3); }
const port = arg('port', '4190'), id = arg('id'), out = arg('out', `/tmp/shot3d-${id}.png`), [W, H] = arg('size', '1280x800').split('x').map(Number);
if (!id) { console.error('usage: shot3d.mjs --id <experiment> [--port n] [--yaw d] [--pitch d] [--zoom z] [--wide|--follow] [--at s] [--view 2d] [--out file]'); process.exit(2); }
const cam = { cam: { yaw: +arg('yaw', 0), pitch: +arg('pitch', 0), zoom: +arg('zoom', 1) } };
if (has('wide')) cam.wide = true; if (has('follow')) cam.wide = false;

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage();
const bad = []; page.on('pageerror', (e) => bad.push('ERR ' + String(e).slice(0, 400))); page.on('console', (m) => { if (m.type() === 'error' && !/api\/me|favicon/.test(m.text())) bad.push('console: ' + m.text().slice(0, 400)); });
const frames = (ms) => page.evaluate((ms) => new Promise((res) => { const t0 = performance.now(); const f = () => (performance.now() - t0 > ms ? res() : requestAnimationFrame(f)); requestAnimationFrame(f); }), ms);
try {
  await page.addInitScript((c) => { window.__cam3d = c; }, cam);
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' }); await frames(600);
  if (has('light')) { await page.click('#theme-btn'); await frames(300); }
  await page.evaluate(() => document.querySelector('#nav-fun').click()); await frames(400);
  await page.click(`.xcard[data-id="${id}"]:visible`); await frames(3600);
  // past the veil an experiment opens behind (index.html #exp-gate), unless the picture is of the veil itself
  if (!has('gate') && await page.locator('#exp-gate:visible').count()) { await page.click('#exp-gate-go'); await frames(500); }
  if (arg('view') === '2d') { await page.mouse.click(290, H - 154); await frames(500); }
  const at = +arg('at', 0);
  if (at > 0) { await page.keyboard.press('Space'); await frames(at * 1000); await page.keyboard.press('Space'); await frames(150); }
  await page.screenshot({ path: out });
  console.log(`${out}${bad.length ? '\n' + bad.slice(0, 8).join('\n') : '  (no page errors)'}`);
} finally { await browser.close(); }
