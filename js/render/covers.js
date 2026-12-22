// covers.js — the cover of each experiment: the place it opens into, in
// miniature, with the moment the student causes caught in it.
//
// A cover is a picture, not a diagram, so the place has its own colours here
// (as a kit's thumb does); what is a quantity still takes the quantity's hue
// from the theme — the fall in the displacement colour, a velocity in the
// velocity colour, the thing to hit in the mark colour (rule 2).
//
// 320 × 180, drawn to be cropped a little at either side.

import { LAB_SOLVERS } from '../core/labs.js';
import { LAB_COVERS } from './labcovers.js';

const svg = (body) => `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${body}</svg>`;

/** A hand side on: forefinger behind, thumb in front; (x, y) the pinch, dir −1 arm to the left. */
const hand = (x, y, dir, sleeve, closed) => `
  <g transform="translate(${x} ${y}) scale(${-dir} 1)">
    <rect x="-112" y="-2" width="68" height="27" rx="5" fill="${sleeve}"/>
    <path d="M-46 11 H-30" stroke="#e3ad85" stroke-width="20" stroke-linecap="round"/>
    <path d="M-16 0 H12" stroke="#b9805a" stroke-width="9.5" stroke-linecap="round"/><path d="M-16 0 H12" stroke="#eab892" stroke-width="7.5" stroke-linecap="round"/>
    <rect x="-36" y="-5" width="30" height="26" rx="8" fill="#eab892" stroke="#b9805a" stroke-width="1"/>
  </g>`;
const thumb = (x, y, dir, closed) => `
  <g transform="translate(${x} ${y}) scale(${-dir} 1)">
    <path d="M-20 12 L-7 ${closed ? 8 : 15} L${closed ? 7 : 1} ${closed ? 5 : 18}" fill="none" stroke="#b9805a" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M-20 12 L-7 ${closed ? 8 : 15} L${closed ? 7 : 1} ${closed ? 5 : 18}" fill="none" stroke="#f0c29c" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;

const COVERS = {
  /* a half-metre rule, let go above, falling through an open hand */
  ruler: () => {
    const ticks = [];
    for (let i = 0; i <= 26; i++) ticks.push(`<path d="M171 ${150 - i * 5} h-${i % 5 ? 4 : 8}" stroke="#2a1d08" stroke-width="${i % 5 ? 0.8 : 1.3}"/>`);
    return svg(`
    <defs><linearGradient id="cv-ru-w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2e0d2"/><stop offset="1" stop-color="#c9c6b5"/></linearGradient>
      <linearGradient id="cv-ru-r" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e9c877"/><stop offset=".5" stop-color="#f6dc93"/><stop offset="1" stop-color="#cfa652"/></linearGradient></defs>
    <rect width="320" height="180" fill="url(#cv-ru-w)"/>
    <rect y="118" width="320" height="62" fill="#aebdb6" opacity=".55"/><rect y="115" width="320" height="4" fill="#a9a691"/>
    <rect x="34" y="26" width="74" height="62" fill="#f1eee6"/><rect x="39" y="31" width="64" height="52" fill="#a9c6dc"/><path d="M39 70 q16 -14 32 0 t32 0 v13 h-64z" fill="#9fae8a"/><path d="M71 31 v52 M39 55 h64" stroke="#f1eee6" stroke-width="3"/>
    <rect x="-10" y="128" width="130" height="12" rx="3" fill="#33383e"/><rect x="-10" y="140" width="112" height="40" fill="#a37f59"/>
    ${hand(160, 28, 1, '#f4f5f7')}
    ${hand(160, 118, -1, '#35598f')}
    <rect x="147" y="20" width="26" height="131" fill="url(#cv-ru-r)" stroke="#7a5a1c" stroke-width="1"/>
    ${ticks.join('')}
    <rect x="124" y="20" width="23" height="131" fill="#fbf9f2" stroke="#bdb7a6" stroke-width=".8"/>
    <path d="M147 143 h-6 M147 122 h-6 M147 88 h-6 M147 40 h-6" stroke="#2b2b33" stroke-width="1.1"/>
    ${thumb(160, 28, 1, false)}
    ${thumb(160, 118, -1, false)}
    <path d="M196 118 V148" stroke="var(--disp)" stroke-width="3" stroke-linecap="round"/><path d="M190 142 l6 9 l6 -9z" fill="var(--disp)"/>
    <path d="M188 118 h16 M188 151 h16" stroke="var(--disp)" stroke-width="1" stroke-dasharray="2 3" opacity=".7"/>
    <path d="M134 158 v10 M160 160 v12 M186 158 v10" stroke="#8b8674" stroke-width="2" stroke-linecap="round" opacity=".7"/>`);
  },

  /* a supply plane over a snowfield, the crate under it, the camp ahead */
  airdrop: () => svg(`
    <defs><linearGradient id="cv-ad-s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d8fc4"/><stop offset=".7" stop-color="#bcd6ea"/><stop offset="1" stop-color="#e9f1f6"/></linearGradient></defs>
    <rect width="320" height="180" fill="url(#cv-ad-s)"/>
    <path d="M-10 132 L40 84 L66 108 L104 62 L150 118 L186 90 L232 126 L270 96 L330 134 V150 H-10z" fill="#8fa9c4"/>
    <path d="M40 84 L52 96 L44 100 L34 96z M104 62 L120 82 L106 86 L94 78z M186 90 L198 102 L186 106 L178 100z M270 96 L284 108 L270 110 L260 106z" fill="#f6fafc"/>
    <path d="M-10 140 Q80 126 160 138 T330 136 V180 H-10z" fill="#f4f8fb"/><path d="M-10 158 Q120 146 330 160 V180 H-10z" fill="#e3ecf3"/>
    <g fill="#d2452f"><path d="M232 146 l12 -16 l12 16z"/><path d="M262 148 l10 -13 l10 13z" fill="#e0a13a"/></g>
    <path d="M244 130 v16 M272 135 v13" stroke="#7a2a1c" stroke-width="1"/>
    <path d="M214 146 V118" stroke="#4a4f57" stroke-width="1.6"/><path d="M214 118 h14 l-4 5 l4 5 h-14z" fill="#e5484d"/>
    <ellipse cx="214" cy="148" rx="20" ry="4.5" fill="none" stroke="var(--mark)" stroke-width="2.2"/><path d="M206 148 h16 M214 145 v6" stroke="var(--mark)" stroke-width="1.6"/>
    <path d="M52 42 Q140 44 214 146" fill="none" stroke="var(--disp)" stroke-width="2" stroke-dasharray="5 4" opacity=".9"/>
    <path d="M131 44 V72" stroke="#2b3440" stroke-width="1.2" stroke-dasharray="3 3"/>
    <g transform="translate(131 34)">
      <path d="M-34 0 Q-30 -9 -10 -9 H22 Q36 -8 40 0 Q36 6 22 6 H-22 Q-32 5 -34 0z" fill="#f2f4f6" stroke="#48525e" stroke-width="1"/>
      <path d="M-34 0 L-46 -14 H-38 L-24 -4z" fill="#d2452f"/><path d="M-8 -9 L4 -16 H18 L10 -9z" fill="#c9d1d9" stroke="#48525e" stroke-width=".8"/>
      <rect x="-16" y="-12" width="40" height="4" rx="2" fill="#d2452f"/>
      <path d="M20 -5 h10 M2 -5 h10" stroke="#5c7895" stroke-width="3" stroke-linecap="round"/>
      <path d="M-6 6 v7 M14 6 v7 M-14 14 h36" stroke="#48525e" stroke-width="1.6" stroke-linecap="round"/>
      <circle cx="42" cy="0" r="1.6" fill="#48525e"/><path d="M42 -11 V11" stroke="#48525e" stroke-width="1" opacity=".6"/>
    </g>
    <g transform="translate(131 80)"><rect x="-8" y="-7" width="16" height="14" fill="#b98a4e" stroke="#6e4d24" stroke-width="1"/><path d="M-8 0 h16 M0 -7 v14" stroke="#6e4d24" stroke-width="1"/></g>
    <path d="M148 80 h20" stroke="var(--vel)" stroke-width="2.4" stroke-dasharray="4 3"/><path d="M166 75 l9 5 l-9 5z" fill="var(--vel)"/>
    <path d="M131 92 v15" stroke="var(--vel)" stroke-width="2.4"/><path d="M126 105 l5 9 l5 -9z" fill="var(--vel)"/>`),

  /* a long beam on trestles, four bells over its groove at 1, 4, 9, 16 */
  bells: () => {
    const at = (u) => ({ x: 34 + u * 250, y: 58 + u * 64 });
    const bell = (u) => { const p = at(u); return `<g transform="translate(${p.x} ${p.y}) rotate(14.4)">
      <path d="M-9 -1 V-22 Q0 -30 9 -22 V-1" fill="none" stroke="#6b5a3a" stroke-width="1.6"/>
      <path d="M-6.5 -8 Q-6 -19 0 -19 Q6 -19 6.5 -8 L8 -5 H-8z" fill="#d9a441" stroke="#8a6420" stroke-width=".9"/><circle cx="0" cy="-4.5" r="1.8" fill="#8a6420"/>
      <path d="M-3 -16 Q-4 -11 -4 -8" stroke="#f6dc93" stroke-width="1.2" fill="none"/></g>`; };
    return svg(`
    <defs><linearGradient id="cv-be-w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6d3ac"/><stop offset="1" stop-color="#cdb486"/></linearGradient></defs>
    <rect width="320" height="180" fill="url(#cv-be-w)"/>
    <path d="M222 14 h62 v70 h-62z" fill="#6a4a2c"/><path d="M228 20 h50 v58 h-50z" fill="#bfd6e2"/><path d="M228 60 q12 -10 25 0 t25 0 v18 h-50z" fill="#8ea37a"/><path d="M253 20 v58 M228 46 h50" stroke="#6a4a2c" stroke-width="3"/>
    <rect y="150" width="320" height="30" fill="#8a6a46"/><path d="M0 150 h320" stroke="#5c4226" stroke-width="2"/>
    <path d="M0 160 h320 M40 150 l-14 30 M120 150 l-6 30 M200 150 l6 30 M280 150 l14 30" stroke="#6f5334" stroke-width="1" opacity=".7"/>
    <path d="M62 150 L70 74 M78 150 L70 74 M246 150 L254 122 M262 150 L254 122" stroke="#5c4226" stroke-width="5" stroke-linecap="round"/>
    <path d="M26 52 L300 122 L298 132 L24 62z" fill="#b98a52" stroke="#6e4d24" stroke-width="1"/><path d="M26 52 L300 122" stroke="#e6c48c" stroke-width="2"/>
    ${[1 / 16, 4 / 16, 9 / 16, 1].map(bell).join('')}
    <circle cx="${at(0.36).x}" cy="${at(0.36).y - 6}" r="6" fill="#8c6a3a" stroke="#4a3618" stroke-width="1"/><circle cx="${at(0.36).x - 2}" cy="${at(0.36).y - 8}" r="2" fill="#e8c98c"/>
    <path d="M${at(0.02).x} ${at(0.02).y - 22} L${at(0.3).x} ${at(0.3).y - 22}" stroke="var(--disp)" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M${at(0.3).x - 9} ${at(0.3).y - 30} l11 8 l-13 3z" fill="var(--disp)"/>
    <path d="M198 26 V96" stroke="#4a3618" stroke-width="1.2"/><circle cx="198" cy="100" r="6" fill="#c9a04a" stroke="#6e4d24"/>`);
  },

  /* Hadley plain: an astronaut, a hammer and a feather level with each other */
  moondrop: () => svg(`
    <rect width="320" height="180" fill="#07080d"/>
    ${[[20, 18], [58, 40], [96, 12], [140, 30], [176, 16], [212, 44], [250, 10], [300, 34], [34, 66], [118, 58], [284, 70], [232, 80]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 0.7 : 1.1}" fill="#fff" opacity="${i % 2 ? 0.6 : 0.9}"/>`).join('')}
    <circle cx="268" cy="38" r="15" fill="#4d7fbd"/><path d="M256 34 q8 -8 16 -4 q6 4 10 0 M257 44 q10 2 14 -3" stroke="#e8f0f6" stroke-width="2.4" fill="none" opacity=".85"/><path d="M268 23 a15 15 0 0 0 0 30 a22 22 0 0 1 0 -30z" fill="#07080d" opacity=".55"/>
    <path d="M-10 126 Q50 96 110 116 T230 108 T330 122 V180 H-10z" fill="#6f7178"/>
    <path d="M-10 142 Q90 128 180 140 T330 138 V180 H-10z" fill="#9a9ca3"/><path d="M-10 160 Q120 150 330 162 V180 H-10z" fill="#b9bbc1"/>
    <ellipse cx="60" cy="158" rx="14" ry="3" fill="#7d7f86"/><ellipse cx="250" cy="166" rx="18" ry="3.5" fill="#8b8d94"/><ellipse cx="196" cy="150" rx="8" ry="2" fill="#7d7f86"/>
    <g transform="translate(60 112)"><path d="M-16 20 L-22 34 M16 20 L22 34" stroke="#b9a25a" stroke-width="2.2"/><rect x="-16" y="0" width="32" height="20" fill="#c9b266" stroke="#6e6233" stroke-width="1"/><rect x="-10" y="-12" width="20" height="12" fill="#d9dce2" stroke="#6b6f78" stroke-width="1"/><path d="M-26 34 h8 M18 34 h8" stroke="#8d7c3e" stroke-width="2.4" stroke-linecap="round"/></g>
    <g transform="translate(160 150)">
      <path d="M-9 0 V-22 M9 0 V-22" stroke="#e9ebef" stroke-width="9" stroke-linecap="round"/><path d="M-13 1 h10 M5 1 h10" stroke="#8b8d94" stroke-width="5" stroke-linecap="round"/>
      <rect x="-15" y="-52" width="30" height="34" rx="8" fill="#f3f4f7" stroke="#8b8d94" stroke-width="1"/><rect x="-19" y="-50" width="8" height="26" rx="3" fill="#d9dce2"/>
      <path d="M-14 -44 L-40 -42 M14 -44 L40 -42" stroke="#f3f4f7" stroke-width="8" stroke-linecap="round"/><circle cx="-41" cy="-42" r="4.6" fill="#c9ccd3"/><circle cx="41" cy="-42" r="4.6" fill="#c9ccd3"/>
      <circle cx="0" cy="-62" r="11" fill="#f3f4f7" stroke="#8b8d94" stroke-width="1"/><path d="M-7 -65 a8 7 0 0 1 14 0 v5 a8 6 0 0 1 -14 0z" fill="#c9962e"/><path d="M-4 -66 q3 -3 7 -1" stroke="#fff3c9" stroke-width="1.4" fill="none"/>
      <path d="M-4 -40 h8 M-4 -34 h8" stroke="#b33" stroke-width="1.6"/>
    </g>
    <g transform="translate(119 126)"><path d="M0 -8 V10" stroke="#8a5a2c" stroke-width="2.6" stroke-linecap="round"/><rect x="-6" y="-13" width="12" height="7" rx="1.5" fill="#aeb3bb" stroke="#5d626b" stroke-width=".8"/></g>
    <g transform="translate(201 126) rotate(8)"><path d="M0 -12 V10" stroke="#e8e2d2" stroke-width="1"/><path d="M0 -12 Q7 -4 0 7 Q-7 -4 0 -12z" fill="#b8a68a" stroke="#6e6250" stroke-width=".6"/></g>
    <path d="M119 108 V118 M201 108 V118" stroke="var(--disp)" stroke-width="1.6" stroke-dasharray="2 3"/>
    <path d="M106 137 H214" stroke="var(--mark)" stroke-width="1.4" stroke-dasharray="4 4"/>
    <path d="M136 122 V140" stroke="var(--vel)" stroke-width="2.4"/><path d="M131 138 l5 9 l5 -9z" fill="var(--vel)"/>
    <path d="M184 122 V140" stroke="var(--vel)" stroke-width="2.4"/><path d="M179 138 l5 9 l5 -9z" fill="var(--vel)"/>`),

  /* a cart on a track, the ball it fired above it, the funnel under where it will land */
  cart: () => svg(`
    <defs><linearGradient id="cv-ca-w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dedccf"/><stop offset="1" stop-color="#c8c5b4"/></linearGradient></defs>
    <rect width="320" height="180" fill="url(#cv-ca-w)"/>
    <rect y="104" width="320" height="76" fill="#aebdb6" opacity=".5"/>
    <rect x="-10" y="136" width="340" height="12" rx="3" fill="#33383e"/><rect x="-10" y="148" width="340" height="40" fill="#a37f59"/><path d="M60 148 v32 M170 148 v32 M270 148 v32" stroke="#7d5e3c" stroke-width="1.4"/>
    <rect x="6" y="126" width="308" height="6" fill="#c3c8cf" stroke="#6e757e" stroke-width=".8"/><path d="M6 127 h308" stroke="#fff" stroke-width="1" opacity=".8"/>
    <path d="M30 132 v4 M290 132 v4" stroke="#4a505a" stroke-width="5"/>
    <path d="M150 100 V126 M150 100 h10" stroke="#4a505a" stroke-width="3"/><rect x="158" y="96" width="9" height="9" rx="2" fill="#e5484d"/>
    <path d="M92 104 Q160 -8 228 104" fill="none" stroke="var(--disp)" stroke-width="2" stroke-dasharray="5 4"/>
    <g opacity=".4"><rect x="72" y="108" width="40" height="13" rx="3" fill="#3c64a6"/><path d="M84 108 l3 -9 h10 l3 9z" fill="#c9962e"/><circle cx="80" cy="123" r="4" fill="#22262b"/><circle cx="104" cy="123" r="4" fill="#22262b"/></g>
    <g transform="translate(208 0)"><rect x="0" y="108" width="40" height="13" rx="3" fill="#3c64a6" stroke="#22406e" stroke-width="1"/><path d="M11 108 l4 -10 h10 l4 10z" fill="#d9a441" stroke="#8a6420" stroke-width=".9"/><circle cx="8" cy="123" r="4.5" fill="#22262b"/><circle cx="32" cy="123" r="4.5" fill="#22262b"/><circle cx="8" cy="123" r="1.5" fill="#c3c8cf"/><circle cx="32" cy="123" r="1.5" fill="#c3c8cf"/></g>
    <circle cx="172" cy="50" r="7" fill="#c9ced6" stroke="#5a6068" stroke-width="1"/><circle cx="169.5" cy="47.5" r="2.2" fill="#fff"/>
    <path d="M182 50 h22" stroke="var(--vel)" stroke-width="2.4" stroke-dasharray="4 3"/><path d="M202 45 l9 5 l-9 5z" fill="var(--vel)"/>
    <path d="M252 114 h22" stroke="var(--vel)" stroke-width="2.4" stroke-dasharray="4 3"/><path d="M272 109 l9 5 l-9 5z" fill="var(--vel)"/>`),

  /* a farmyard: the archer, the aim straight at the apple, and the arrow passing under it */
  bow: () => svg(`
    <defs><linearGradient id="cv-bw-s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fb8de"/><stop offset=".75" stop-color="#d6e6f2"/><stop offset="1" stop-color="#eef2ea"/></linearGradient>
      <linearGradient id="cv-bw-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fae5e"/><stop offset="1" stop-color="#6c8f45"/></linearGradient></defs>
    <rect width="320" height="180" fill="url(#cv-bw-s)"/>
    <path d="M-10 142 Q50 120 120 136 T250 128 T330 138 V150 H-10z" fill="#a9c39a" opacity=".8"/>
    <g fill="#5f8a4a"><circle cx="34" cy="112" r="24"/><circle cx="16" cy="124" r="18"/><circle cx="52" cy="124" r="16"/></g><rect x="31" y="126" width="5" height="24" fill="#5a4028"/>
    <rect x="-10" y="146" width="340" height="40" fill="url(#cv-bw-g)"/>
    <path d="M70 146 v-10 M110 146 v-10 M150 146 v-10 M190 146 v-10 M230 146 v-10 M62 139 H262 M62 143 H262" stroke="#7a5a3a" stroke-width="1.6" opacity=".8"/>
    <rect x="262" y="34" width="70" height="38" fill="#5d6776"/><path d="M262 44 h70 M262 54 h70 M262 64 h70" stroke="#3f4753" stroke-width="1"/>
    <rect x="266" y="72" width="66" height="76" fill="#b5493e"/><path d="M278 72 v76 M290 72 v76 M302 72 v76 M314 72 v76" stroke="#8a342c" stroke-width="1"/>
    <rect x="262" y="34" width="7" height="114" fill="#ead9b4" stroke="#8d7a55" stroke-width=".8"/>
    <rect x="284" y="84" width="24" height="22" fill="#5a211c" stroke="#f1ece0" stroke-width="2"/><path d="M284 84 l24 22 M308 84 l-24 22" stroke="#f1ece0" stroke-width="1.4"/>
    <path d="M70 108 L262 78" stroke="#2b3440" stroke-width="1.3" stroke-dasharray="5 4"/>
    <path d="M70 108 Q170 92 262 122" fill="none" stroke="var(--disp)" stroke-width="2.2"/>
    <path d="M250 80 V119" stroke="var(--disp)" stroke-width="2.2"/><path d="M245 80 h10 M245 119 h10" stroke="var(--disp)" stroke-width="2"/>
    <path d="M246 119 L266 123" stroke="#d8c39a" stroke-width="2.2"/><path d="M246 116 l-6 1.5 l5 4z" fill="#d2452f"/>
    <path d="M265 72 H258" stroke="#3a2a16" stroke-width="1.4"/><circle cx="257" cy="78" r="5.5" fill="#d8322a" stroke="#7c1410" stroke-width="1"/><ellipse cx="260" cy="71.5" rx="3" ry="1.3" fill="#5c9a3c" transform="rotate(-25 260 71.5)"/><circle cx="255" cy="76" r="1.4" fill="#fff" opacity=".7"/>
    <g stroke-linecap="round">
      <path d="M50 150 L56 128 L64 150" stroke="#2f3340" stroke-width="5" fill="none"/>
      <path d="M56 130 L58 108" stroke="#5f8a6b" stroke-width="9"/>
      <path d="M58 109 L72 107" stroke="#c98f6a" stroke-width="3.6"/><path d="M58 110 L50 104 L60 103" stroke="#c98f6a" stroke-width="3.4" fill="none"/>
      <circle cx="60" cy="99" r="5" fill="#c98f6a"/><path d="M55.5 97 q4.5 -6 9 0" fill="#3a2a20" stroke="none"/>
      <path d="M70 88 Q82 108 74 128" fill="none" stroke="#5a3a22" stroke-width="2.6"/><path d="M70 88 L60 104 L74 128" fill="none" stroke="#f4f1ea" stroke-width=".9"/>
      <path d="M60 105 L84 104" stroke="#d8c39a" stroke-width="1.8"/><path d="M84 104 l-4 -2 v4z" fill="#c9ced6" stroke="none"/>
    </g>`),

  /* a showground, the light going: the cannon, the dummy at the top of its arc, the net where the range says */
  cannonball: () => svg(`
    <defs><linearGradient id="cv-cb-s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#27335c"/><stop offset=".6" stop-color="#b2648a"/><stop offset="1" stop-color="#f3b27a"/></linearGradient>
      <linearGradient id="cv-cb-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a7ad0"/><stop offset="1" stop-color="#1c2c5e"/></linearGradient></defs>
    <rect width="320" height="180" fill="url(#cv-cb-s)"/>
    <path d="M-10 146 Q70 128 150 140 T330 134 V152 H-10z" fill="#4b3a5c" opacity=".7"/>
    <g opacity=".85"><path d="M108 144 V118 L134 78 L160 118 L186 78 L212 118 V144z" fill="#e9dcc6"/>
      <path d="M118 144 V118 L134 78 L128 118 V144z M140 144 V118 L134 78 L150 118 V144z M170 144 V118 L186 78 L180 118 V144z M192 144 V118 L186 78 L202 118 V144z" fill="#b8453c"/>
      <path d="M108 118 H212" stroke="#e8c547" stroke-width="3"/><path d="M134 78 V66 M186 78 V66" stroke="#2b2b33" stroke-width="1.4"/><path d="M134 66 l12 3 l-12 4z M186 66 l12 3 l-12 4z" fill="#e8c547"/>
      <path d="M154 144 q6 -20 12 0z" fill="#f6c873"/></g>
    <rect x="-10" y="144" width="340" height="40" fill="#3f5a3a"/><ellipse cx="46" cy="150" rx="44" ry="5" fill="#c9a46a" opacity=".6"/>
    <path d="M146 68 Q200 88 310 60" fill="none" stroke="#f1ece0" stroke-width=".8" opacity=".7"/>
    <g><path d="M160 74 l8 2 l-5 8z" fill="#e5484d"/><path d="M182 80 l8 1 l-4 8z" fill="#e8c547"/><path d="M206 82 l8 0 l-4 8z" fill="#3e8ed0"/><path d="M232 81 l8 -1 l-3 9z" fill="#f1ece0"/><path d="M258 77 l8 -2 l-3 9z" fill="#30a46c"/><path d="M284 70 l8 -2 l-2 9z" fill="#e5484d"/></g>
    <path d="M76 108 Q168 -2 262 118" fill="none" stroke="var(--disp)" stroke-width="2" stroke-dasharray="5 4"/>
    <g transform="translate(46 132) rotate(-40)"><path d="M-8 -9 L52 -7 V7 L-8 9 A9 9 0 0 1 -8 -9z" fill="url(#cv-cb-b)" stroke="#0f1838" stroke-width="1"/>
      <path d="M2 -9 v18 M28 -8 v16 M49 -7 v14" stroke="#e8c547" stroke-width="3"/><path d="M15 -3 l1.6 3.4 l3.6 .3 l-2.8 2.4 l.9 3.6 l-3.3 -2 l-3.3 2 l.9 -3.6 l-2.8 -2.4 l3.6 -.3z" fill="#f2d27a"/><ellipse cx="52" cy="0" rx="2.4" ry="6.4" fill="#0a0a0c"/></g>
    <rect x="22" y="140" width="40" height="9" rx="2" fill="#2a3a6a"/><g fill="none" stroke="#e8c547" stroke-width="2"><circle cx="30" cy="150" r="6.5"/><circle cx="54" cy="150" r="6.5"/></g>
    <g transform="translate(170 50) rotate(-2)" stroke-linecap="round">
      <path d="M-4 1 L-22 4 M-4 -1 L-22 -3" stroke="#1d2733" stroke-width="6.5"/><path d="M-4 1 L-22 4" stroke="#b4bcc8" stroke-width="4.2"/><path d="M-4 -1 L-22 -3" stroke="#f4f5f7" stroke-width="4.2"/>
      <path d="M-6 0 H10" stroke="#1d2733" stroke-width="10"/><path d="M-6 0 H10" stroke="#f4f5f7" stroke-width="7.6"/><path d="M-7 0 H10" stroke="#d2452f" stroke-width="1.8"/>
      <path d="M8 0 L22 -3 M8 1 L21 4" stroke="#1d2733" stroke-width="5.4"/><path d="M8 0 L22 -3 M8 1 L21 4" stroke="#f4f5f7" stroke-width="3.2"/>
      <circle cx="15" cy="0" r="5" fill="#d2452f" stroke="#1d2733" stroke-width="1"/><path d="M11.5 -1.5 a3.6 3.6 0 0 1 7 0" fill="none" stroke="#f6f2e8" stroke-width="1.5"/>
    </g>
    <path d="M197 50 h18" stroke="var(--vel)" stroke-width="2.4" stroke-dasharray="4 3"/><path d="M213 45 l9 5 l-9 5z" fill="var(--vel)"/>
    <g stroke="#e3e6ea" stroke-width="2.4" stroke-linecap="round" fill="none"><path d="M236 146 L242 116 L248 146 M276 146 L282 116 L288 146"/></g>
    <path d="M242 118 Q262 126 282 118" fill="none" stroke="#fbf7ea" stroke-width="2"/>
    <path d="M242 118 l5 7 l5 -5 l5 7 l5 -6 l5 6 l5 -7 l5 5 l5 -7" fill="none" stroke="#fbf7ea" stroke-width="1" opacity=".8"/>
    <circle cx="242" cy="115" r="2.2" fill="#e5484d"/><circle cx="282" cy="115" r="2.2" fill="#e5484d"/>
    <path d="M250 152 h24 M250 152 l5 -4 M250 152 l5 4 M274 152 l-5 -4 M274 152 l-5 4" stroke="#f4f1ea" stroke-width="1.6" stroke-linecap="round" fill="none"/>`),

  /* dusk in the jungle: the thrower, the line of the aim, the monkey letting go */
  monkey: () => svg(`
    <defs><linearGradient id="cv-mo-s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2147"/><stop offset=".6" stop-color="#b4563f"/><stop offset="1" stop-color="#f2a65a"/></linearGradient></defs>
    <rect width="320" height="180" fill="url(#cv-mo-s)"/>
    <circle cx="96" cy="118" r="20" fill="#ffd9a0" opacity=".9"/>
    <path d="M-10 130 Q60 104 130 124 T330 116 V180 H-10z" fill="#3a2a3a"/>
    <path d="M-10 150 Q120 138 330 152 V180 H-10z" fill="#1f2a22"/>
    <path d="M246 180 Q240 110 252 44" stroke="#2a1c14" stroke-width="12" fill="none" stroke-linecap="round"/>
    <path d="M250 70 Q214 58 190 64 M252 52 Q290 40 314 50 M250 96 Q286 92 306 104" stroke="#2a1c14" stroke-width="6" fill="none" stroke-linecap="round"/>
    <g fill="#1f3a2a"><ellipse cx="252" cy="34" rx="46" ry="20"/><ellipse cx="196" cy="56" rx="30" ry="13"/><ellipse cx="302" cy="44" rx="30" ry="14"/><ellipse cx="300" cy="100" rx="26" ry="11"/></g>
    <g transform="translate(206 84)"><path d="M0 -18 V-6" stroke="#5a3a22" stroke-width="3" stroke-linecap="round"/><ellipse cx="0" cy="2" rx="8" ry="10" fill="#6e4a2c"/><circle cx="0" cy="-10" r="7" fill="#6e4a2c"/><ellipse cx="0" cy="-9" rx="4" ry="3.5" fill="#d9b48c"/><path d="M7 6 q10 4 6 14" stroke="#6e4a2c" stroke-width="2.4" fill="none"/></g>
    <g transform="translate(40 150)"><path d="M-5 0 V-20 M5 0 V-20" stroke="#14100e" stroke-width="5" stroke-linecap="round"/><rect x="-8" y="-40" width="16" height="22" rx="5" fill="#14100e"/><circle cx="0" cy="-47" r="6.5" fill="#14100e"/><path d="M6 -36 L20 -46" stroke="#14100e" stroke-width="5" stroke-linecap="round"/></g>
    <path d="M60 104 L206 76" stroke="#fff" stroke-width="1.4" stroke-dasharray="5 5" opacity=".8"/>
    <path d="M60 104 Q140 82 206 112" fill="none" stroke="var(--vel)" stroke-width="2.4"/>
    <path d="M206 96 V112" stroke="var(--second)" stroke-width="2" stroke-dasharray="3 3"/>
    <path d="M128 85 q8 -6 14 2 q-8 2 -14 -2z" fill="#f5d34a" stroke="#8a6a12" stroke-width=".8"/>
    <circle cx="206" cy="112" r="6" fill="none" stroke="var(--mark)" stroke-width="2"/>`),

  /* the night workshop: the string, the pistol, one round fired and one let go */
  bullet: () => svg(`
    <defs><radialGradient id="cv-bu-l" cx=".3" cy=".1" r="1"><stop offset="0" stop-color="#3a3530"/><stop offset="1" stop-color="#121013"/></radialGradient></defs>
    <rect width="320" height="180" fill="url(#cv-bu-l)"/>
    <path d="M0 150 H320 V180 H0z" fill="#1c191b"/><path d="M0 150 H320" stroke="#3a3436" stroke-width="2"/>
    <path d="M40 0 L70 0 L104 150 L6 150z" fill="#ffd9a0" opacity=".06"/>
    <g opacity=".5" stroke="#3a3436" stroke-width="1"><path d="M0 40 h320 M0 80 h320 M0 120 h320 M80 0 v150 M160 0 v150 M240 0 v150"/></g>
    <path d="M62 96 V150 M38 150 h48" stroke="#0c0b0d" stroke-width="6" stroke-linecap="round"/>
    <g transform="translate(92 58)"><rect x="-52" y="-9" width="58" height="13" rx="2" fill="#2b3038"/><path d="M-50 4 L-58 34 H-42 L-34 4z" fill="#2b3038"/><rect x="-52" y="-9" width="58" height="2" fill="#4a515c"/><path d="M-36 6 q4 12 16 6" stroke="#2b3038" stroke-width="2.6" fill="none"/></g>
    <path d="M36 84 H102" stroke="#9aa1ab" stroke-width="3"/><circle cx="36" cy="84" r="4" fill="none" stroke="#9aa1ab" stroke-width="2"/>
    <path d="M32 84 Q20 80 10 86" stroke="#f1ece2" stroke-width="2.6" fill="none" stroke-linecap="round"/><rect x="0" y="80" width="14" height="10" rx="5" fill="#9a6633"/>
    <path d="M100 55 H300" stroke="var(--vel)" stroke-width="2" stroke-dasharray="6 4"/>
    <path d="M100 55 Q210 58 300 148" fill="none" stroke="var(--vel)" stroke-width="2.4"/>
    <path d="M112 62 V148" stroke="var(--second)" stroke-width="2.2" stroke-dasharray="4 4"/>
    ${[[0.25, 6], [0.5, 23], [0.75, 52], [1, 93]].map(([u, d]) => `<circle cx="${100 + u * 200}" cy="${55 + d}" r="4" fill="#e3b341"/><circle cx="112" cy="${55 + d}" r="4" fill="#d9d2c4"/><path d="M116 ${55 + d} H${96 + u * 200}" stroke="#fff" stroke-width=".8" stroke-dasharray="2 4" opacity=".45"/>`).join('')}`),
};

/** The cover named, as an SVG string. Each copy's gradients get ids of their own: the same
    cover is on Home and on the experiments page, one of them always hidden, and a
    gradient inside what is hidden paints nothing. */
let copies = 0;
/* A cover for one of the twenty (js/labs.js), drawn from its own motion: the place's colours, what
   stands there in outline, and each mover's path as the engine gives it, with where it ends. */
const LAB_SKY = { field: ['#8fb8de', '#e3eef5', '#7ea257'], road: ['#9bbbd8', '#e6edf2', '#4a4f57'], ice: ['#a9c6e0', '#eef4f8', '#dfe9f1'], sea: ['#7fb1d8', '#dcebf5', '#2f6f9f'], lab: ['#e2e0d2', '#cfccba', '#a37f59'], earthmoon: ['#0a0e18', '#1b2233', '#8a8d94'] };
function labCover(id) {
  if (LAB_COVERS[id]) return svg(LAB_COVERS[id]());
  const r = LAB_SOLVERS[id]?.({});
  if (!r?.ok) return COVERS.cart();
  const f = r.f, b = f.scene.box, [top, low, ground] = LAB_SKY[f.scene.backdrop] || LAB_SKY.field;
  const k = Math.min(292 / (b.xHi - b.xLo), 124 / (b.yHi - Math.min(b.yLo, 0))), ox = 14 + (292 - (b.xHi - b.xLo) * k) / 2;
  const X = (x) => +(ox + (x - b.xLo) * k).toFixed(1), Y = (y) => +(150 - y * k).toFixed(1);
  const out = [`<defs><linearGradient id="cv-lb-s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${low}"/></linearGradient></defs>`,
    '<rect width="320" height="180" fill="url(#cv-lb-s)"/>', `<rect y="150" width="320" height="30" fill="${ground}"/>`];
  for (const p of f.scene.props) {
    if (p.kind === 'cliff') out.push(`<path d="M-4 ${Y(p.h)} H${X(p.x)} V150 H-4z" fill="#9a8a70"/><path d="M-4 ${Y(p.h)} H${X(p.x)}" stroke="#6f9a48" stroke-width="4"/>`);
    else if (p.kind === 'tower') out.push(`<rect x="${X(p.x) - 20}" y="${Y(p.h)}" width="20" height="${150 - Y(p.h)}" fill="#8f8a80" stroke="#5f5b54"/>`);
    else if (p.kind === 'table') out.push(`<path d="M-4 ${Y(p.h)} H${X(p.x)} v6 H-4z" fill="#8a6a44"/><path d="M${X(p.x) - 10} ${Y(p.h) + 6} V150" stroke="#6a4f30" stroke-width="5"/>`);
    else if (p.kind === 'ramp') out.push(`<path d="M${X(p.x0)} ${Y(p.y0)} L${X(p.x1)} 150 H${X(p.x0)}z" fill="#c79a5e" stroke="#7a5a2c"/>`);
    else if (p.kind === 'ring') out.push(`<circle cx="${X(p.cx)}" cy="${Y(p.cy)}" r="${(p.r * k).toFixed(1)}" fill="none" stroke="#9a7226" stroke-width="3"/>`);
    else if (p.kind === 'wire') out.push(`<path d="M${X(p.x0)} ${Y(p.y0)} L${X(p.x1)} ${Y(p.y1)}" stroke="#4a505a" stroke-width="1.6"/>`);
    else if (p.kind === 'gap') out.push(`<path d="M-4 ${Y(p.h)} H${X(p.x0)} V150 H-4z M${X(p.x1)} ${Y(p.h)} H324 V150 H${X(p.x1)}z" fill="#9a8a70"/>`);
    else if (p.kind === 'pulley') out.push(`<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="9" fill="#d9a441" stroke="#7a5a1c" stroke-width="1.5"/><path d="M${X(p.x)} ${Y(p.y) - 9} V8" stroke="#4a4f57" stroke-width="3"/>`);
  }
  if (f.scene.backdrop === 'earthmoon') out.push('<rect width="160" height="150" fill="#9cc3e4"/><rect y="150" width="160" height="30" fill="#7ea257"/><path d="M160 0 V180" stroke="#fff" stroke-width="1.5" opacity=".6"/>');
  for (const m of f.bodies) {
    const hue = m.second ? 'var(--second)' : 'var(--disp)', t1 = Math.min(m.tEnd, f.tMax), pts = [];
    for (let i = 0; i <= 24; i++) { const q = m.pos(m.t0 + ((t1 - m.t0) * i) / 24); pts.push(`${X(q.x)} ${(Y(q.y) - 4 - (m.lane ? -9 : 0)).toFixed(1)}`); }
    const e = pts[pts.length - 1].split(' '), s0 = pts[0].split(' ');
    if (m.sprite === 'mass') out.push(`<path d="M${s0[0]} ${s0[1]} V${Y(f.scene.props[0].y)}" stroke="#2f3742" stroke-width="1.2"/>`);
    out.push(`<path d="M${pts.join(' L')}" fill="none" stroke="${hue}" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="${m.sprite === 'ship' ? '2 5' : '0'}"/>`,
      `<circle cx="${s0[0]}" cy="${s0[1]}" r="3" fill="#fff" stroke="${hue}" stroke-width="1.6"/>`, `<circle cx="${e[0]}" cy="${e[1]}" r="5.5" fill="${hue}" stroke="#fff" stroke-width="1.4"/>`);
  }
  return svg(out.join(''));
}

export function cover(name) {
  const n = ++copies;
  if (name.startsWith('lab:')) return labCover(name.slice(4)).replace(/\bcv-([a-z]+-[a-z])\b/g, `cv${n}-$1`);
  return (COVERS[name] || COVERS.ruler)().replace(/\bcv-([a-z]+-[a-z])\b/g, `cv${n}-$1`);
}
