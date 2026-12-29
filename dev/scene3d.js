// dev/scene3d.js — the draw-anything bench: open one of the nine demonstrations (js/scene/demos.js)
// in a large box, as openScene draws any scene description (js/render/scene3d.js).
//
//   /dev/scene3d.html?demo=car-window | train | well | plane | skier | spring | pendulum | goat-bus | crane

import { DEMOS } from '../js/scene/demos.js';
import { openScene } from '../js/render/scene3d.js';
import { num } from '../js/notation.js';

const $ = (id) => document.getElementById(id);
const keys = Object.keys(DEMOS);
const want = new URLSearchParams(location.search).get('demo');
const key = DEMOS[want] ? want : keys[0];
const demo = DEMOS[key];

// the demonstrations, one link each
for (const k of keys) {
  const a = document.createElement('a');
  a.href = `?demo=${encodeURIComponent(k)}`; a.textContent = DEMOS[k].title;
  if (k === key) a.setAttribute('aria-current', 'page');
  $('demos').append(a);
}
document.title = `${demo.title} — draw anything`;
$('prompt').textContent = demo.prompt;
$('source').textContent = JSON.stringify(demo.scene, null, 1);

const s = await openScene({ scene: demo.scene, title: demo.title }, $('stage'));
if (!s.ok) {
  const p = document.createElement('p'); p.className = 'why'; p.textContent = s.reason; $('stage').append(p);
} else {
  // what the engine found, and what it took without being told (the engine's own words: rule 4)
  const res = s.solved.scene || {};
  const li = (ul, html) => { const x = document.createElement('li'); x.innerHTML = html; ul.append(x); };
  const unit = { depth: 'm', height: 'm', length: 'm', gap: 'm', angle: '°', speed: 'm/s', time: 's' };
  for (const a of res.answers || []) {
    const q = a.ask?.q || '', who = a.ask?.thing ? ` of the ${esc(a.ask.thing)}` : '';
    li($('answers'), a.ok === false ? `${esc(q)}${who}: not found` : `${esc(q)}${who}: ${Number.isFinite(a.value) ? num(+a.value.toFixed(3)) : esc(String(a.value ?? ''))}${a.unit ? ` ${esc(a.unit)}` : ''}`);
  }
  for (const [k, v] of Object.entries(res.solved || {})) {
    const m = /^course\.(\d+)\.(\w+)$/.exec(k), piece = m ? demo.scene.course[+m[1]]?.piece : null;
    li($('answers'), `${m ? `the ${esc(piece || 'piece')}’s ${esc(m[2])}` : esc(k)} (found from what was given): ${Number.isFinite(v) ? num(+v.toFixed(3)) : esc(String(v))}${m && unit[m[2]] ? ` ${unit[m[2]]}` : ''}`);
  }
  for (const a of res.assumed || []) li($('assumed'), esc(a));
  if (!$('answers').children.length) li($('answers'), 'Nothing asked.');
  if (!$('assumed').children.length) li($('assumed'), 'Nothing: every number was given.');
  let on = true;
  $('play').addEventListener('click', () => { on = !on; on ? s.play() : s.pause(); $('play').textContent = on ? 'Pause' : 'Play'; });
  $('again').addEventListener('click', () => { s.seek(0); s.play(); on = true; $('play').textContent = 'Pause'; });
  $('view').addEventListener('click', () => s.resetView());
}

function esc(x) { return String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
