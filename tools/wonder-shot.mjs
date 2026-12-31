#!/usr/bin/env node
// wonder-shot.mjs — the 3D of an experiment beyond SUVAT, drawn by the page's own stage in node, with no browser.
//   node tools/wonder-shot.mjs <wonder> --at armed,0.5,50%,end [--set push=2,th=30] [--yaw 20 --pitch 5 --zoom 1.2] [--wide|--close] [--size 1000x626] [--out file.png]
// --page lays the page's own words, bars and controls over it (js/render/wonder.js; the readout cards at the top are the page's
// and are not drawn); --flat draws the 2D view; --hold pulls the handle; --cover writes the experiment's card picture
// (--crop x,y,k: only that part of it, k of its width, from the full-size drawing).
// It needs a WebGL for node, which is not in the repo: `npm i gl@8 pngjs` in ~/.cache/wonders/gl, and Pillow in ~/.cache/wonders/venv.
// The picture is the real one (textures, shadows, tone) but for what WebGL 1 lacks: smoother edges and the floor's finer polish.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const ROOT = path.resolve(import.meta.dirname, '..'), HOME = path.join(os.homedir(), '.cache/wonders'), rq = createRequire(path.join(HOME, 'gl/x.js'));
const createGL = rq('gl'), { PNG } = rq('pngjs'), arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; }, has = (k) => process.argv.includes(`--${k}`);
const id = process.argv[2], [W, H] = arg('size', '1000x626').split('x').map(Number), SS = +arg('ss', 2), out = arg('out', path.join(HOME, `${id}.png`));
const PAGE = has('page') || has('flat'); let dom = null; if (PAGE) { dom = await import(`${ROOT}/tools/stageshot/canvas2svg.mjs`); dom.installDom('dark'); }
const THREE = await import(`${ROOT}/vendor/three/three.module.min.js`), { make } = await import(`${ROOT}/js/render/wonder3d/stage.js`), { WONDER_SOLVERS } = await import(`${ROOT}/js/core/wonders.js`);
// (WebGL 1 cannot ask a texture its size: the bones' texture is 12 across for the person's 19)
THREE.ShaderChunk.skinning_pars_vertex = `#ifdef USE_SKINNING
uniform mat4 bindMatrix; uniform mat4 bindMatrixInverse; uniform highp sampler2D boneTexture;
mat4 getBoneMatrix( const in float i ) { float j = i * 4.0, x = mod( j, 12.0 ), y = floor( j / 12.0 ), d = 1.0 / 12.0; y = d * ( y + 0.5 );
  return mat4( texture2D( boneTexture, vec2( d * ( x + 0.5 ), y ) ), texture2D( boneTexture, vec2( d * ( x + 1.5 ), y ) ), texture2D( boneTexture, vec2( d * ( x + 2.5 ), y ) ), texture2D( boneTexture, vec2( d * ( x + 3.5 ), y ) ) ); }
#endif`;
const gl = createGL(W * SS, H * SS, { preserveDrawingBuffer: true, antialias: false }), ge = gl.getExtension.bind(gl);
gl.getExtension = (n) => (n === 'OES_texture_half_float' ? { HALF_FLOAT_OES: gl.FLOAT } : n === 'OES_texture_half_float_linear' ? ge('OES_texture_float_linear') : /WEBGL_color_buffer_float|EXT_color_buffer/.test(n) ? {} : ge(n));
const canvas = { width: W * SS, height: H * SS, style: {}, addEventListener() {}, removeEventListener() {} };
const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: false }); renderer.debug.checkShaderErrors = true;
const io = {
  bytes: async (p) => { const b = fs.readFileSync(path.join(ROOT, p)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); },
  async picture(p) {
    const src = path.join(ROOT, p), raw = path.join(HOME, 'raw', p.replace(/\//g, '_') + '.rgba'); fs.mkdirSync(path.dirname(raw), { recursive: true });
    if (!fs.existsSync(raw) || fs.statSync(raw).mtimeMs < fs.statSync(src).mtimeMs) execFileSync(path.join(HOME, 'venv/bin/python'), ['-c', `import sys, os\nfrom PIL import Image\ni=Image.open(sys.argv[1]).convert('RGBA')\nw=2**round(__import__('math').log2(i.width));h=2**round(__import__('math').log2(i.height));i=i.resize((w,h)) if (w,h)!=i.size else i\nt=sys.argv[2]+str(os.getpid())\nwith open(t,'wb') as o: o.write(w.to_bytes(4,'little')+h.to_bytes(4,'little')+i.tobytes())\nos.replace(t,sys.argv[2])`, src, raw]);
    const b = fs.readFileSync(raw), w = b.readUInt32LE(0), h = b.readUInt32LE(4), t = new THREE.DataTexture(new Uint8Array(b.subarray(8)), w, h, THREE.RGBAFormat); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  },
};
const wonder = PAGE ? await import(`${ROOT}/js/render/wonder.js`) : null, { KITS } = PAGE ? await import(`${ROOT}/js/kits/index.js`) : {};
const t0 = performance.now(), st = await make({ renderer, io, half: false, pixelRatio: SS }), set = Object.fromEntries((arg('set', '') || '').split(',').filter(Boolean).map((x) => { const [k, v] = x.split('='); return [k, +v]; }));
const r = PAGE ? KITS[`wonder-${id}`].solve({ g: 9.81, ...set }) : WONDER_SOLVERS[id](set); if (wonder) { wonder.useStage(st); wonder.rig.view = has('flat') ? '2d' : '3d'; Object.assign(wonder.rig.cam, { yaw: +arg('yaw', 0), pitch: +arg('pitch', 0), zoom: +arg('zoom', 1) }); wonder.rig.wide = has('wide') ? true : null; } if (!r.ok) { console.error(r.reason); process.exit(1); }
await st.ready(id);
const f = r.f, ats = arg('at', 'armed').split(','), cols = Math.min(+arg('cols', 2), ats.length), rows = Math.ceil(ats.length / cols), sheet = new PNG({ width: W * cols, height: H * rows });
for (const [i, a] of ats.entries()) {
  const armed = a === 'armed', t = armed ? 0 : a === 'end' ? f.tMax : a.endsWith('%') ? (parseFloat(a) / 100) * f.tMax : parseFloat(a);
  let over = null;
  if (PAGE) {
    const cv = dom.makeCanvas(W, H), rig = wonder.rig; rig.phase = armed ? 'armed' : a === 'end' ? 'done' : 'running'; rig.at = performance.now() - 2000; rig.drag = armed && has('hold') ? { x: 0, y: 0, moved: true } : null;
    KITS[`wonder-${id}`].render(cv, null, { traj: f, t, fired: true, playing: !armed });
    const tmp = path.join(HOME, 'raw', `${process.pid}-${id}-${i}`); fs.mkdirSync(path.dirname(tmp), { recursive: true }); fs.writeFileSync(`${tmp}.svg`, has('flat') ? cv.svg() : cv.svg().replace(/<rect x="0" y="0" width="\d+" height="\d+" fill="#[0-9A-Fa-f]{6}"[^>]*\/>/, ''));   /* (the page's own first wash of colour would hide the 3D) */
    execFileSync('python3', [`${ROOT}/tools/stageshot/svg2png.py`, `${tmp}.svg`, `${tmp}.png`]); over = PNG.sync.read(fs.readFileSync(`${tmp}.png`));
  } else st.draw({ f, t, now: 1000 + t * 1000, w: W, h: H, armed, done: a === 'end', since: a === 'end' ? 1 : 0, cam: { yaw: +arg('yaw', 0), pitch: +arg('pitch', 0), zoom: +arg('zoom', 1) }, wide: has('wide') ? true : has('close') ? false : null });
  const px = new Uint8Array(W * SS * H * SS * 4); gl.readPixels(0, 0, W * SS, H * SS, gl.RGBA, gl.UNSIGNED_BYTE, px);
  const ox = (i % cols) * W, oy = Math.floor(i / cols) * H;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 4; c++) { let s = 0; for (let dy = 0; dy < SS; dy++) for (let dx = 0; dx < SS; dx++) s += px[(((H - 1 - y) * SS + dy) * W * SS + x * SS + dx) * 4 + c]; const o = ((oy + y) * W * cols + ox + x) * 4 + c, k = over ? (y * over.width + x) * 4 : 0, al = over ? over.data[k + 3] / 255 : 0; sheet.data[o] = c === 3 ? 255 : (has('flat') ? 0 : s / (SS * SS)) * (1 - al) + (over ? over.data[k + c] * al : 0); }
}
fs.writeFileSync(out, PNG.sync.write(sheet));
if (has('cover')) { const to = `${ROOT}/assets/3d/wonders/covers/${id}.webp`; fs.mkdirSync(path.dirname(to), { recursive: true }); execFileSync(path.join(HOME, 'venv/bin/python'), ['-c', 'import sys\nfrom PIL import Image\ni=Image.open(sys.argv[1]).convert("RGB")\nx,y,k=[float(v) for v in sys.argv[3].split(",")]\nW,H=i.size\nw=W*k\ni.crop((int(x*W),int(y*H),int(x*W+w),int(y*H+w*9/16))).resize((640,360),Image.LANCZOS).save(sys.argv[2],quality=86,method=6)', out, to, arg('crop', '0,0,1')]); } console.log(out, `${Math.round(performance.now() - t0)} ms`, 'tMax', f.tMax.toFixed(2), 'err', gl.getError());
process.exit(0);
