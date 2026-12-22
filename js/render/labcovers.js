// labcovers.js — the covers of the twenty experiments in js/labs.js, each one
// drawn for its own experiment: the place, who or what is in it, and the one
// moment the punchline is about. They are pictures only: nothing here is
// calculated, and no words are set (the card says them).
//
// Rule 2 holds in a cover as on the stage: a path or a displacement is in the
// displacement hue, a velocity in the velocity hue; across is dashed and up
// or down is solid. A second mover takes the second hue.

const DISP = 'var(--disp)', VEL = 'var(--vel)', SECOND = 'var(--second)';
const r1 = (x) => +x.toFixed(1);

const sky = (id, stops) => `<defs><linearGradient id="cv-${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient></defs><rect width="320" height="180" fill="url(#cv-${id})"/>`;
const cloud = (x, y, s = 1, o = 0.85) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff" opacity="${o}"><ellipse rx="18" ry="6"/><ellipse cx="-8" cy="-4" rx="9" ry="6"/><ellipse cx="5" cy="-6" rx="11" ry="7"/></g>`;
const stars = (pts, o = 0.9) => `<g fill="#fff" opacity="${o}">${pts.map(([x, y, r = 0.9]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;
const hills = (y, far, near) => `<path d="M-10 ${y} Q60 ${y - 22} 130 ${y - 6} T330 ${y - 12} V180 H-10z" fill="${far}"/><path d="M-10 ${y + 12} Q110 ${y - 2} 200 ${y + 8} T330 ${y + 4} V180 H-10z" fill="${near}"/>`;
const tree = (x, y, s = 1, c = '#3f7a45', d = '#2f5f38') => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 V-16" stroke="#5a3d25" stroke-width="4" stroke-linecap="round"/><ellipse cx="0" cy="-24" rx="13" ry="12" fill="${c}"/><ellipse cx="-6" cy="-19" rx="8" ry="7" fill="${d}"/><ellipse cx="5" cy="-29" rx="7" ry="6" fill="${c}"/></g>`;
const pine = (x, y, s = 1, snow = false) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 V-8" stroke="#4a3220" stroke-width="3"/><path d="M-12 -6 L0 -24 L12 -6z M-9 -18 L0 -34 L9 -18z M-6 -29 L0 -42 L6 -29z" fill="#24503c"/>${snow ? '<path d="M-7 -14 L0 -24 L7 -14 Q0 -17 -7 -14z M-5 -25 L0 -34 L5 -25 Q0 -28 -5 -25z M-3 -35 L0 -42 L3 -35 Q0 -37 -3 -35z" fill="#f4f8fb"/>' : ''}</g>`;
const flag = (x, y, c = '#e5484d', h = 22) => `<path d="M${x} ${y} v${-h}" stroke="#f4f1ea" stroke-width="1.6" stroke-linecap="round"/><path d="M${x} ${y - h} l12 4 l-12 5z" fill="${c}"/>`;
const ball = (x, y, r = 4.5, c = '#f2d04a', o = 1) => `<g opacity="${o}"><circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="#1d2733" stroke-width=".8"/><circle cx="${r1(x - r * 0.3)}" cy="${r1(y - r * 0.35)}" r="${r1(r * 0.32)}" fill="#fff" opacity=".7"/></g>`;
const aH = (x, y, len) => { const s = Math.sign(len); return `<path d="M${x} ${y} h${len - 7 * s}" stroke="${VEL}" stroke-width="2.4" stroke-dasharray="4 3"/><path d="M${x + len - 8 * s} ${y - 5} l${9 * s} 5 l${-9 * s} 5z" fill="${VEL}"/>`; };
const aV = (x, y, len) => { const s = Math.sign(len); return `<path d="M${x} ${y} v${len - 7 * s}" stroke="${VEL}" stroke-width="2.4"/><path d="M${x - 5} ${y + len - 8 * s} l5 ${9 * s} l5 ${-9 * s}z" fill="${VEL}"/>`; };
const traj = (d, hue = DISP, dash = '5 4', w = 2.2) => `<path d="${d}" fill="none" stroke="${hue}" stroke-width="${w}" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
/** A fall with a steady speed across: from (x0, y0), R across while it drops H. */
const para = (x0, y0, R, H, n = 16) => `M${Array.from({ length: n + 1 }, (_, i) => `${r1(x0 + (R * i) / n)} ${r1(y0 + H * (i / n) ** 2)}`).join(' L')}`;
const paraAt = (x0, y0, R, H, u) => [r1(x0 + R * u), r1(y0 + H * u * u)];

const ARM = { down: 'M3 -34 L7 -23', up: 'M3 -35 L9 -49', thrown: 'M3 -35 L15 -43', reach: 'M3 -34 L17 -35', drop: 'M3 -34 L15 -31' };
const person = (x, y, { shirt = '#d2452f', legs = '#2b3350', skin = '#e3ad85', hair = '#3a2a1c', dir = 1, arm = 'down', run = false, s = 1 } = {}) => `
  <g transform="translate(${x} ${y}) scale(${dir * s} ${s})" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="${run ? 'M-1 -20 L-9 -10 L-16 -3 M1 -20 L9 -12 L7 -1' : 'M-3 -20 V-1 M3 -20 V-1'}" stroke="${legs}" stroke-width="5"/>
    <path d="M0 -22 V-36" stroke="${shirt}" stroke-width="11"/>
    <path d="${run ? 'M-3 -34 L-12 -28' : 'M-3 -34 L-6 -23'}" stroke="${shirt}" stroke-width="4.2"/>
    <path d="${ARM[arm]}" stroke="${shirt}" stroke-width="4.5"/><circle cx="${ARM[arm].split('L')[1].trim().split(' ')[0]}" cy="${ARM[arm].split('L')[1].trim().split(' ')[1]}" r="2.6" fill="${skin}"/>
    <circle cx="0" cy="-45" r="6" fill="${skin}"/><path d="M-6 -45.5 a6 6 0 0 1 12 -1.5 q-6 -3.5 -12 1.5z" fill="${hair}"/>
  </g>`;
const car = (x, y, c, { dir = 1, s = 1, police = false, rot = 0 } = {}) => `
  <g transform="translate(${x} ${y}) rotate(${rot}) scale(${dir * s} ${s})">
    <ellipse cx="0" cy="0.5" rx="27" ry="2.6" fill="#000" opacity=".28"/>
    <path d="M-25 -4 V-11 Q-25 -14 -21 -14.5 L-13 -16 L-8 -23 Q-7 -24.5 -4 -24.5 H8 Q11 -24.5 13 -22.5 L18 -16 L23 -14.5 Q26 -13.5 26 -10 V-4z" fill="${c}" stroke="#161b24" stroke-width="1"/>
    <path d="M-6 -22.5 H2 V-16 H-11z M4.5 -22.5 H8 L13.5 -16 H4.5z" fill="#cfe6f5" stroke="#161b24" stroke-width=".6"/>
    ${police ? '<path d="M-25 -9.5 H26" stroke="#f4f5f7" stroke-width="3"/><rect x="-2" y="-27.4" width="5" height="3" rx="1" fill="#3e8ed0"/><rect x="3" y="-27.4" width="5" height="3" rx="1" fill="#e5484d"/>' : '<path d="M-24 -9 H25" stroke="#000" stroke-width=".7" opacity=".35"/>'}
    <circle cx="-14" cy="-4" r="5.2" fill="#15171c"/><circle cx="-14" cy="-4" r="2.2" fill="#c9ced6"/><circle cx="15" cy="-4" r="5.2" fill="#15171c"/><circle cx="15" cy="-4" r="2.2" fill="#c9ced6"/>
    <rect x="24" y="-12.5" width="2.4" height="3" rx=".8" fill="#ffe9a6"/><rect x="-25.6" y="-12.5" width="2" height="3" rx=".8" fill="#e5484d"/>
  </g>`;
const road = (y, c = '#3b3f47') => `<rect y="${y}" width="320" height="${180 - y}" fill="${c}"/><path d="M0 ${y} h320" stroke="#9a9ea6" stroke-width="2"/>`;
const skyline = (y, c, lit) => `<g fill="${c}">${[[0, 34, 26], [28, 22, 40], [52, 30, 30], [84, 26, 48], [112, 34, 24], [148, 24, 38], [174, 36, 30], [212, 26, 52], [240, 30, 28], [272, 24, 42], [298, 26, 32]].map(([x, w, h]) => `<rect x="${x}" y="${y - h}" width="${w}" height="${h}"/>`).join('')}</g>${lit ? `<g fill="${lit}">${[[33, 30], [41, 22], [58, 20], [90, 40], [98, 30], [90, 20], [154, 28], [160, 16], [182, 20], [218, 44], [226, 34], [218, 24], [246, 18], [278, 34], [284, 22], [304, 22]].map(([x, h]) => `<rect x="${x}" y="${y - h}" width="3" height="4"/>`).join('')}</g>` : ''}`;

export const LAB_COVERS = {
  /* a ship under sail at sunset; the ball let go at the masthead comes down beside the mast */
  ship: () => `${sky('shp-s', [[0, '#22346c'], [0.58, '#d8866c'], [1, '#f8cf8e']])}
    <circle cx="258" cy="118" r="17" fill="#ffe6b0" opacity=".95"/>${cloud(70, 34, 1, 0.35)}${cloud(232, 52, 0.8, 0.3)}
    <path d="M-4 128 L22 116 L40 128z" fill="#2c3a5c"/><rect x="18" y="98" width="5" height="20" fill="#f1ece0"/><path d="M17 98 h7 l-3.5 -6z" fill="#b8453c"/>
    <rect y="126" width="320" height="54" fill="#1d4a72"/><path d="M0 136 q10 -4 20 0 t20 0 t20 0 M210 140 q10 -4 20 0 t20 0 t20 0 t20 0 M120 160 q10 -4 20 0 t20 0 t20 0 M30 168 q10 -4 20 0 t20 0" fill="none" stroke="#7fb4dc" stroke-width="1.4" opacity=".6"/>
    <path d="M230 126 h56" stroke="#ffe6b0" stroke-width="3" opacity=".5"/>
    <path d="M96 120 Q100 140 118 143 H190 Q208 140 214 118z" fill="#6b4326" stroke="#2c1b0e" stroke-width="1.2"/><path d="M100 127 H210" stroke="#3d2614" stroke-width="1.4"/><path d="M96 120 H214" stroke="#c89a5a" stroke-width="2.5"/>
    <path d="M92 150 q-14 -3 -30 2 M96 143 q-18 -4 -40 0" stroke="#e8f3fb" stroke-width="1.6" fill="none" opacity=".7" stroke-linecap="round"/>
    <path d="M156 120 V30" stroke="#3a2614" stroke-width="3.4" stroke-linecap="round"/><rect x="150" y="38" width="12" height="5" rx="1" fill="#3a2614"/>
    <path d="M153 46 Q104 78 150 113z" fill="#f4ecd8" stroke="#b9ab8a" stroke-width=".8"/><path d="M150 60 Q128 80 147 100" fill="none" stroke="#d9cdb0" stroke-width=".8"/><path d="M156 30 l14 4 l-14 5z" fill="#d2452f"/>
    ${traj('M128 38 Q158 40 166 113', DISP, '2 5', 1.6)}${traj('M166 40 V108', DISP, '', 2)}
    ${ball(166, 40, 3.6, '#f2d04a', 0.35)}${ball(166, 62, 3.6, '#f2d04a', 0.5)}${ball(166, 88, 3.6, '#f2d04a', 0.7)}${ball(166, 114, 4.4)}
    ${aH(222, 110, 30)}`,

  /* a pickup on a desert road, its cannon firing backwards: the ball has no speed left across and just drops */
  backfire: () => `${sky('bkf-s', [[0, '#6aa9e4'], [1, '#f6e4bf']])}${cloud(250, 30, 1.1)}${cloud(60, 44, 0.8, 0.7)}
    <path d="M-4 124 H40 L48 96 H96 L104 124 H170 L180 104 H250 L262 124 H324 V142 H-4z" fill="#c98558"/><path d="M48 96 H96 M180 104 H250" stroke="#e4a877" stroke-width="2"/>
    <rect y="124" width="320" height="18" fill="#dcb57c"/>
    <g fill="#3f7a45"><rect x="282" y="104" width="6" height="26" rx="3"/><rect x="274" y="112" width="5" height="10" rx="2.5"/><rect x="274" y="118" width="10" height="4" rx="2"/><rect x="290" y="108" width="5" height="10" rx="2.5"/><rect x="286" y="114" width="8" height="4" rx="2"/></g>
    ${road(140)}<path d="M0 158 h320" stroke="#e9e3c8" stroke-width="2.2" stroke-dasharray="16 12"/>
    <ellipse cx="208" cy="146.5" rx="52" ry="3" fill="#000" opacity=".28"/>
    <path d="M160 143 V125 H204 V110 Q205 105 210 105 H230 Q236 105 239 110 L245 122 L256 125 Q261 126 261 131 V143z" fill="#c0392b" stroke="#161b24" stroke-width="1.1"/>
    <path d="M208 109 H229 Q233 109 235 112 L240 122 H208z" fill="#cfe6f5" stroke="#161b24" stroke-width=".7"/><path d="M160 133 H261" stroke="#000" opacity=".3" stroke-width=".8"/>
    <g fill="#15171c"><circle cx="178" cy="143" r="7.5"/><circle cx="240" cy="143" r="7.5"/></g><g fill="#c9ced6"><circle cx="178" cy="143" r="3"/><circle cx="240" cy="143" r="3"/></g>
    <rect x="259" y="128" width="2.6" height="4" rx="1" fill="#ffe9a6"/>
    <path d="M196 122 L164 117" stroke="#161b24" stroke-width="8.5" stroke-linecap="round"/><path d="M196 122 L164 117" stroke="#5b6472" stroke-width="6" stroke-linecap="round"/><rect x="186" y="118" width="12" height="8" rx="2" fill="#2b2f38"/>
    <g fill="#fff" opacity=".8"><circle cx="154" cy="114" r="5"/><circle cx="148" cy="109" r="3.5"/><circle cx="150" cy="120" r="3"/></g>
    ${traj('M138 112 V134', DISP, '', 2)}${ball(138, 110, 4, '#f2d04a', 0.45)}${ball(138, 122, 4, '#f2d04a', 0.7)}${ball(138, 135, 4.6)}
    ${aH(266, 116, 32)}${aH(128, 98, -32)}`,


  /* two throws from one hand, one low and one high, come down on the same flag */
  twoangles: () => `${sky('two-s', [[0, '#4f98de'], [1, '#e9f4fb']])}${cloud(92, 30, 0.9, 0.7)}${cloud(286, 44, 0.8, 0.6)}
    ${hills(140, '#93c47a', '#73ab5c')}${tree(300, 140, 0.8)}
    ${person(40, 156, { shirt: '#e08a2e', arm: 'thrown' })}
    <ellipse cx="270" cy="156" rx="16" ry="4" fill="none" stroke="#fff" stroke-width="1.6"/><ellipse cx="270" cy="156" rx="8" ry="2" fill="#fff" opacity=".6"/>${flag(270, 156, '#e5484d', 26)}
    ${traj('M56 112 Q163 56 270 154')}${traj('M56 112 Q163 -52 270 154', SECOND)}
    <path d="M56 112 l22 -11.5 M56 112 l12 -21" stroke="#fff" stroke-width="1.2" opacity=".8"/><path d="M74 102.5 a20 20 0 0 0 -8 -10" fill="none" stroke="#fff" stroke-width="1.2" opacity=".8"/>
    ${ball(163, 94.5, 4.4)}${ball(163, 40.5, 4.4, '#f39a4a')}`,

  /* a fan of throws at the same speed: the one at 45° reaches the far flag */
  bestangle: () => `${sky('bst-s', [[0, '#4a78cc'], [0.72, '#f0be88'], [1, '#f8e1b4']])}${cloud(250, 40, 1, 0.5)}
    <path d="M-4 132 H324 V150 H-4z" fill="#3c6b4c"/><g fill="#2f5a40">${[10, 34, 60, 92, 124, 150, 182, 214, 246, 270, 300].map((x, i) => `<ellipse cx="${x}" cy="131" rx="${14 + (i % 3) * 3}" ry="${8 + (i % 2) * 3}"/>`).join('')}</g>
    <rect y="146" width="320" height="34" fill="#6ea85a"/><path d="M0 160 h320" stroke="#fff" stroke-width="1" opacity=".35"/>
    ${person(36, 158, { shirt: '#b8453c', arm: 'thrown' })}
    <g opacity=".55">${traj('M52 116 Q106 102 160 152', '#fff', '3 4', 1.4)}${traj('M52 116 Q145 62 239 152', '#fff', '3 4', 1.4)}${traj('M52 116 Q145 -46 239 152', '#fff', '3 4', 1.4)}${traj('M52 116 Q106 -86 160 152', '#fff', '3 4', 1.4)}</g>
    ${traj('M52 116 Q160 8 268 152', DISP, '5 4', 2.6)}
    <path d="M52 116 h26" stroke="#fff" stroke-width="1.2" opacity=".8"/><path d="M76 116 a24 24 0 0 0 -7 -17" fill="none" stroke="#fff" stroke-width="1.4"/>
    ${flag(160, 154, '#f4f1ea', 12)}${flag(239, 154, '#f4f1ea', 12)}${flag(268, 154, '#e5484d', 26)}
    ${ball(160, 71, 4.6)}`,

  /* a sea cliff at sunset: thrown up, flat and down at one speed, into the water */
  cliff: () => `${sky('clf-s', [[0, '#2a2960'], [0.55, '#cf5f7c'], [1, '#f8b468']])}
    <circle cx="262" cy="150" r="20" fill="#ffd9a0"/>${cloud(214, 60, 1, 0.3)}
    <rect y="150" width="320" height="30" fill="#22446c"/><path d="M236 156 h52 M246 164 h32" stroke="#ffd9a0" stroke-width="2" opacity=".55"/>
    <path d="M-4 96 H92 Q99 98 97 106 L106 150 V180 H-4z" fill="#5d4a40"/><path d="M-4 114 H99 M-4 134 H103" stroke="#3f3029" stroke-width="1.2" opacity=".7"/>
    <path d="M-4 96 H92" stroke="#5f8f4a" stroke-width="5" stroke-linecap="round"/>
    <path d="M104 150 q6 -6 12 0 q6 -5 12 0" fill="none" stroke="#e8f3fb" stroke-width="1.6" opacity=".8"/>
    ${person(72, 94, { shirt: '#f1ece0', legs: '#1d2733', arm: 'thrown' })}
    ${traj('M88 52 Q112 64 148 148')}${traj('M88 52 Q160 44 200 148', SECOND)}${traj('M88 52 Q170 -40 246 148')}
    <g fill="none" stroke="#e8f3fb" stroke-width="1.4"><ellipse cx="148" cy="152" rx="9" ry="2.4"/><ellipse cx="200" cy="152" rx="9" ry="2.4"/><ellipse cx="246" cy="152" rx="9" ry="2.4"/></g>
    ${ball(148, 146, 4)}${ball(200, 146, 4, '#f39a4a')}${ball(246, 146, 4)}
    <path d="M286 44 q5 -5 10 0 q5 -5 10 0 M250 30 q4 -4 8 0 q4 -4 8 0" fill="none" stroke="#1d1830" stroke-width="1.4"/>`,

  /* two cars brake at the same line: the one going twice as fast leaves marks four times as long */
  stopping: () => `${sky('stp-s', [[0, '#86a6c8'], [1, '#e4ebf1']])}${cloud(80, 30, 1.1, 0.8)}${cloud(240, 44, 0.9, 0.7)}
    ${skyline(112, '#7f93ab')}<rect y="110" width="320" height="8" fill="#a9b3bd"/>
    ${road(116)}<path d="M0 148 h320" stroke="#e9e3c8" stroke-width="2.2" stroke-dasharray="16 12"/>
    <path d="M40 116 V180" stroke="#f4f1ea" stroke-width="4"/><path d="M34 112 l6 -14 l6 14z" fill="#f08a24"/><path d="M36.5 106 h7" stroke="#fff" stroke-width="2"/>
    <g stroke="#14161a" stroke-width="2.6" opacity=".8" stroke-linecap="round"><path d="M42 131 H86 M42 139 H86"/><path d="M42 163 H256 M42 171 H256"/></g>
    <g fill="#f4f1ea"><rect x="92" y="109" width="2.5" height="8"/><rect x="144" y="109" width="2.5" height="8"/><rect x="196" y="109" width="2.5" height="8"/><rect x="248" y="109" width="2.5" height="8"/></g>
    ${car(108, 140, '#3e8ed0', { s: 0.86 })}${car(278, 172, '#e5484d', { s: 0.86 })}`,



  /* Galileo's hoop on a workshop bench: beads let go together down three wires are always on one circle */
  chords: () => `${sky('chd-s', [[0, '#ece5d2'], [1, '#d6cab0']])}
    <rect x="18" y="20" width="62" height="70" fill="#bcd6ea" stroke="#7a5a36" stroke-width="4"/><path d="M49 20 V90 M18 55 H80" stroke="#7a5a36" stroke-width="2.5"/><path d="M22 86 q14 -22 28 -8 q10 -14 26 6 V88 H22z" fill="#8fb07a" opacity=".8"/>
    <rect x="236" y="48" width="74" height="5" fill="#7a5a36"/><g><rect x="242" y="26" width="7" height="22" fill="#8a3b34"/><rect x="250" y="30" width="6" height="18" fill="#3f6a8a"/><rect x="257" y="24" width="8" height="24" fill="#b9892f"/><rect x="266" y="32" width="6" height="16" fill="#4d7a52"/></g>
    <path d="M286 48 v-12 h8 v12z" fill="#f4ecd8"/><path d="M290 36 q-3 -5 0 -9 q3 4 0 9z" fill="#f39a2e"/>
    <rect y="150" width="320" height="30" fill="#8a6238"/><path d="M0 150 h320" stroke="#b98a52" stroke-width="3"/><path d="M0 164 h320 M90 150 v30 M220 150 v30" stroke="#6d4a28" stroke-width="1"/>
    <path d="M132 150 h56 l-6 -6 h-44z" fill="#4a3220"/><path d="M160 144 V140" stroke="#4a3220" stroke-width="5"/>
    <circle cx="160" cy="86" r="56" fill="none" stroke="#7a5a1c" stroke-width="5.5"/><circle cx="160" cy="86" r="56" fill="none" stroke="#d9a941" stroke-width="3.4"/><path d="M118 50 a56 56 0 0 1 38 -19" fill="none" stroke="#f6dc8a" stroke-width="1.4"/>
    <g stroke="#59606c" stroke-width="1.5"><path d="M160 30 L212.6 105.2"/><path d="M160 30 L174.5 140.1"/><path d="M160 30 L117.1 122"/></g>
    <circle cx="160" cy="60.8" r="30.8" fill="none" stroke="${DISP}" stroke-width="1.8" stroke-dasharray="4 4"/>
    ${ball(188.9, 71.4, 5, '#e5484d')}${ball(168, 90.6, 5, '#3e8ed0')}${ball(136.4, 80.6, 5, '#30a46c')}
    <circle cx="160" cy="30" r="3.4" fill="#2b2f38"/>`,


  /* two throws at dusk: twice the speed goes four times as high */
  twice: () => `${sky('twc-s', [[0, '#39478c'], [0.6, '#de8878'], [1, '#f9d69c']])}${stars([[40, 18], [120, 10], [250, 22], [296, 12]], 0.6)}
    ${hills(140, '#4f6a58', '#3d5a44')}${tree(30, 148, 1.1, '#2f5a40', '#24483a')}${tree(292, 150, 1, '#2f5a40', '#24483a')}
    ${person(112, 158, { shirt: '#2f6fc0', arm: 'up' })}${person(200, 158, { shirt: '#e08a2e', arm: 'up' })}
    <path d="M70 88 H170 M70 108 H170 M158 28 H260 M158 108 H260" stroke="#fff" stroke-width="1" stroke-dasharray="3 4" opacity=".7"/>
    ${traj('M121 106 V90', DISP, '', 2.4)}${traj('M209 106 V30', SECOND, '', 2.4)}
    <g stroke="#fff" stroke-width="1.4"><path d="M214 28 h8 M214 48 h8 M214 68 h8 M214 88 h8 M214 108 h8"/><path d="M126 88 h8 M126 108 h8"/></g>
    ${ball(121, 88, 4.6, '#c8e03a')}${ball(209, 28, 4.6, '#c8e03a')}`,

  /* a stone tower at dawn and one ball, caught every second: 1, 3, 5, 7 */
  odd: () => `${sky('odd-s', [[0, '#5f86d6'], [0.7, '#f3c9a8'], [1, '#f9e6c8']])}${cloud(238, 40, 1.1, 0.6)}${cloud(40, 60, 0.8, 0.5)}
    ${hills(140, '#86b870', '#6a9f58')}${tree(266, 148, 1)}${tree(292, 152, 0.8)}
    <path d="M88 150 V22 h6 v-6 h7 v6 h7 v-6 h7 v6 h7 v-6 h6 v6 h4 V150z" fill="#b9b2a4" stroke="#6f695e" stroke-width="1.2"/>
    <path d="M88 44 H132 M88 70 H132 M88 96 H132 M88 122 H132 M100 22 V44 M118 44 V70 M104 70 V96 M120 96 V122 M106 122 V150" stroke="#8f887b" stroke-width=".9"/>
    <path d="M106 54 a4 4 0 0 1 8 0 v9 h-8z M106 106 a4 4 0 0 1 8 0 v9 h-8z" fill="#3a3530"/><path d="M104 150 v-14 a6 6 0 0 1 12 0 v14z" fill="#5a3d25"/>
    <path d="M110 16 V4" stroke="#3a3530" stroke-width="1.4"/><path d="M110 4 l11 3 l-11 4z" fill="#e5484d"/>
    ${traj('M146 20 V146', DISP, '', 2)}
    <g><rect x="160" y="20" width="7" height="8" fill="${DISP}"/><rect x="160" y="28" width="7" height="24" fill="${DISP}" opacity=".55"/><rect x="160" y="52" width="7" height="40" fill="${DISP}"/><rect x="160" y="92" width="7" height="56" fill="${DISP}" opacity=".55"/></g>
    <path d="M154 20 h18 M154 28 h18 M154 52 h18 M154 92 h18 M154 148 h18" stroke="#fff" stroke-width="1.2"/>
    ${ball(146, 20, 4, '#f2d04a', 0.4)}${ball(146, 28, 4, '#f2d04a', 0.5)}${ball(146, 52, 4, '#f2d04a', 0.65)}${ball(146, 92, 4, '#f2d04a', 0.8)}${ball(146, 146, 4.8)}`,

  /* the same jump twice: a field on Earth, and the Moon, six times as high */
  moonjump: () => `${sky('mnj-s', [[0, '#5aa2e6'], [1, '#e2f0fb']])}
    ${cloud(50, 34, 0.9)}<path d="M-4 150 Q60 138 164 150 V180 H-4z" fill="#73ab5c"/>${tree(24, 148, 1)}
    <path d="M52 152 h60" stroke="#fff" stroke-width="1" stroke-dasharray="3 4" opacity=".8"/><path d="M52 140 h60" stroke="#fff" stroke-width="1" stroke-dasharray="3 4" opacity=".8"/>
    ${person(86, 140, { shirt: '#d2452f', arm: 'up' })}${traj('M118 152 V140', DISP, '', 2.6)}
    <rect x="160" width="160" height="180" fill="#070a14"/>${stars([[176, 20], [200, 52, 1.2], [226, 16], [254, 70], [300, 24, 1.2], [310, 96], [186, 96], [280, 50]])}
    <circle cx="282" cy="34" r="13" fill="#3e79c8"/><path d="M272 30 q6 -6 12 -2 q4 4 9 1 M274 40 q8 -3 14 2" stroke="#e8f3fb" stroke-width="2.4" fill="none" opacity=".8"/><path d="M276 26 q4 3 2 8 q5 2 3 7" stroke="#4f9a5a" stroke-width="3" fill="none" opacity=".8"/>
    <path d="M160 150 Q230 140 324 152 V180 H160z" fill="#8f939c"/><g fill="#6f737c"><ellipse cx="196" cy="164" rx="12" ry="3"/><ellipse cx="270" cy="170" rx="16" ry="3.5"/><ellipse cx="300" cy="158" rx="8" ry="2"/></g>
    <path d="M206 152 h64 M206 80 h64" stroke="#fff" stroke-width="1" stroke-dasharray="3 4" opacity=".8"/>
    <g transform="translate(238 80)" stroke-linecap="round" fill="none"><path d="M-4 -20 V-2 M4 -20 V-2" stroke="#e6e8ec" stroke-width="6.5"/><rect x="-9" y="-40" width="18" height="21" rx="5" fill="#f4f5f7" stroke="#9aa0aa" stroke-width=".8"/><rect x="-13" y="-38" width="5" height="15" rx="2" fill="#c9ced6"/>
      <path d="M8 -36 L16 -46 M-8 -36 L-16 -46" stroke="#f4f5f7" stroke-width="5.5"/><circle cx="0" cy="-47" r="8" fill="#f4f5f7" stroke="#9aa0aa" stroke-width=".8"/><path d="M-5 -49 a5.5 5 0 0 1 10 0 v3 a5.5 4 0 0 1 -10 0z" fill="#d9a441"/><path d="M-4 -30 h8" stroke="#d2452f" stroke-width="2"/><path d="M-6 -1 h5 M1 -1 h6" stroke="#9aa0aa" stroke-width="3.5"/></g>
    ${traj('M278 152 V80', DISP, '', 2.6)}<path d="M160 0 V180" stroke="#fff" stroke-width="2"/>`,

  /* a pulley on a lab stand with two nearly equal masses: gravity, slowed until a stopwatch can follow it */
  atwood: () => `${sky('atw-s', [[0, '#e6e3d6'], [1, '#cfcab6']])}
    <path d="M0 20 h320 M0 60 h320 M0 100 h320" stroke="#c2bca6" stroke-width="1"/><path d="M40 0 v150 M120 0 v150 M200 0 v150 M280 0 v150" stroke="#c2bca6" stroke-width="1" opacity=".6"/>
    <rect y="150" width="320" height="30" fill="#7a5a3c"/><path d="M0 150 h320" stroke="#a98058" stroke-width="3.5"/>
    <rect x="222" y="144" width="60" height="7" rx="2" fill="#3a4250"/><path d="M252 146 V18 H160" fill="none" stroke="#59606c" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M160 18 V30" stroke="#3a4250" stroke-width="3"/>
    <circle cx="160" cy="38" r="15" fill="#d9a941" stroke="#7a5a1c" stroke-width="1.6"/><circle cx="160" cy="38" r="11" fill="none" stroke="#7a5a1c" stroke-width="1"/><path d="M160 27 V49 M149 38 H171 M152.2 30.2 L167.8 45.8 M167.8 30.2 L152.2 45.8" stroke="#7a5a1c" stroke-width="1"/><circle cx="160" cy="38" r="2.6" fill="#3a4250"/>
    <path d="M145 38 V104 M175 38 V68" stroke="#2b2f38" stroke-width="1.4"/>
    <rect x="133" y="104" width="24" height="26" rx="3" fill="#b8453c" stroke="#161b24" stroke-width="1"/><path d="M137 112 h16 M137 120 h16" stroke="#7d2a24" stroke-width="1.4"/>
    <rect x="165" y="68" width="20" height="22" rx="3" fill="#3e79c8" stroke="#161b24" stroke-width="1"/><path d="M169 76 h12 M169 83 h12" stroke="#274f8a" stroke-width="1.4"/>
    ${aV(120, 104, 22)}${aV(198, 92, -22)}
    <rect x="84" y="20" width="9" height="130" fill="#f1e6b8" stroke="#8a7a3c" stroke-width=".8"/><path d="${Array.from({ length: 13 }, (_, i) => `M84 ${30 + i * 10} h${i % 2 ? 4 : 6}`).join(' ')}" stroke="#5f5426" stroke-width="1"/>
    <g transform="translate(42 112)"><path d="M0 -22 v-6 M-4 -29 h8" stroke="#3a4250" stroke-width="3" stroke-linecap="round"/><circle r="21" fill="#f4f5f7" stroke="#3a4250" stroke-width="3"/><path d="M0 -17 v3 M0 14 v3 M-17 0 h3 M14 0 h3" stroke="#3a4250" stroke-width="1.4"/><path d="M0 0 L9 -11" stroke="#e5484d" stroke-width="2" stroke-linecap="round"/><circle r="2" fill="#3a4250"/></g>
    <path d="M286 150 v-16 l-7 -14 h20 l-7 14 v16z" fill="#bfe0ee" stroke="#6a8a9a" stroke-width="1" opacity=".9"/><path d="M282 138 h14 l3 12 h-20z" fill="#6fc2a0" opacity=".8"/>`,





  /* a winter road: on the dry lane the car stops short; on the ice it slides on and on */
  ice: () => `${sky('ice-s', [[0, '#5a7cae'], [1, '#e9eef5']])}${cloud(240, 30, 1.1, 0.7)}
    <path d="M-10 110 Q60 84 140 104 T330 96 V124 H-10z" fill="#f4f8fb"/><path d="M-10 118 Q120 104 330 116 V124 H-10z" fill="#dfe9f1"/>
    ${pine(24, 114, 1.1, true)}${pine(52, 110, 0.8, true)}${pine(286, 112, 1.1, true)}${pine(306, 108, 0.75, true)}${pine(196, 106, 0.7, true)}
    <rect y="118" width="320" height="30" fill="#3b3f47"/><path d="M0 118 h320" stroke="#eef3f7" stroke-width="3"/>
    <rect y="148" width="320" height="32" fill="#bcd8ea"/><path d="M0 148 h320" stroke="#e9e3c8" stroke-width="2" stroke-dasharray="16 12"/>
    <g stroke="#fff" stroke-width="1.5" opacity=".8" stroke-linecap="round"><path d="M60 156 l22 -4 M120 172 l30 -5 M190 154 l18 -3 M232 174 l26 -4 M20 170 l14 -2"/></g>
    <path d="M38 118 V180" stroke="#f4f1ea" stroke-width="4"/>
    <path d="M30 116 l8 -15 l8 15z" fill="#fff" stroke="#e5484d" stroke-width="2.2" stroke-linejoin="round"/><path d="M38 105 v8 M34.5 107 l7 4 M41.5 107 l-7 4" stroke="#3e79c8" stroke-width="1.2"/>
    <g stroke="#14161a" stroke-width="2.6" opacity=".8" stroke-linecap="round"><path d="M40 134 H68 M40 141 H68"/></g>
    <g stroke="#7fa8c4" stroke-width="2" opacity=".9" stroke-linecap="round" stroke-dasharray="10 6"><path d="M40 164 H258 M40 172 H258"/></g>
    ${car(92, 143, '#3e8ed0', { s: 0.84 })}${car(282, 174, '#e5484d', { s: 0.84, rot: -7 })}
    <g fill="#fff" opacity=".9">${[[70, 30], [110, 56], [150, 22], [180, 70], [214, 44], [268, 66], [300, 28], [40, 62], [130, 88], [250, 92]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.5"/>`).join('')}</g>`,
};

/* THE SAME PLACES, BEHIND THE STAGE. The far scenery of each cover, with nothing in it that has to
   stand at a measured place: the sky, what is on the horizon, the ground's colour. The horizon is at
   y = 150 of 180; js/render/lab.js lays it on the stage's own ground line and draws everything that
   is measured (the tower, the cliff, the movers) over it at the true scale. */
export const LAB_BACK = {
  ship: { top: '#22346c', ground: '#1d4a72', art: () => `${sky('bk-a', [[0, '#22346c'], [0.58, '#d8866c'], [1, '#f8cf8e']])}
    <circle cx="262" cy="130" r="15" fill="#ffe6b0" opacity=".95"/>${cloud(70, 52, 1, 0.32)}${cloud(214, 74, 0.8, 0.28)}${cloud(150, 30, 0.7, 0.2)}
    <path d="M-4 148 L20 138 L40 148z" fill="#2c3a5c"/><rect x="17" y="124" width="4" height="15" fill="#f1ece0"/><path d="M16 124 h6 l-3 -5z" fill="#b8453c"/>
    <rect y="146" width="320" height="34" fill="#1d4a72"/><path d="M236 149 h52" stroke="#ffe6b0" stroke-width="2" opacity=".5"/>
    <path d="M0 154 q10 -3 20 0 t20 0 t20 0 M200 158 q10 -3 20 0 t20 0 t20 0 t20 0 M110 168 q10 -3 20 0 t20 0 t20 0 M26 174 q10 -3 20 0 t20 0" fill="none" stroke="#7fb4dc" stroke-width="1" opacity=".55"/>` },
  backfire: { top: '#6aa9e4', ground: '#dcb57c', art: () => `${sky('bk-b', [[0, '#6aa9e4'], [1, '#f6e4bf']])}${cloud(250, 56, 1.1)}${cloud(60, 74, 0.8, 0.7)}${cloud(150, 40, 0.6, 0.5)}
    <path d="M-4 140 H40 L48 118 H96 L104 140 H170 L180 124 H250 L262 140 H324 V150 H-4z" fill="#c98558"/><path d="M48 118 H96 M180 124 H250" stroke="#e4a877" stroke-width="1.6"/>
    <rect y="140" width="320" height="40" fill="#dcb57c"/>
    <g fill="#3f7a45"><rect x="292" y="128" width="4" height="18" rx="2"/><rect x="286" y="134" width="4" height="7" rx="2"/><rect x="286" y="138" width="8" height="3" rx="1.5"/><rect x="298" y="131" width="4" height="7" rx="2"/><rect x="295" y="135" width="6" height="3" rx="1.5"/></g>
    <g fill="#3f7a45"><rect x="22" y="132" width="3.4" height="14" rx="1.7"/><rect x="17" y="136" width="3" height="6" rx="1.5"/><rect x="17" y="140" width="7" height="2.6" rx="1.3"/></g>` },
  twoangles: { top: '#4f98de', ground: '#73ab5c', art: () => `${sky('bk-c', [[0, '#4f98de'], [1, '#e9f4fb']])}${cloud(92, 50, 0.9, 0.75)}${cloud(250, 70, 0.8, 0.65)}${cloud(180, 34, 0.6, 0.5)}
    <path d="M-10 146 Q60 124 130 140 T330 134 V152 H-10z" fill="#93c47a"/><rect y="150" width="320" height="30" fill="#73ab5c"/>${tree(306, 150, 0.7)}${tree(292, 151, 0.5, '#4c8a50')}${tree(8, 151, 0.6)}` },
  bestangle: { top: '#4a78cc', ground: '#6ea85a', art: () => `${sky('bk-d', [[0, '#4a78cc'], [0.72, '#f0be88'], [1, '#f8e1b4']])}${cloud(250, 60, 1, 0.5)}${cloud(90, 78, 0.8, 0.4)}
    <g fill="#2f5a40">${[10, 34, 60, 92, 124, 150, 182, 214, 246, 270, 300].map((x, i) => `<ellipse cx="${x}" cy="146" rx="${14 + (i % 3) * 3}" ry="${7 + (i % 2) * 3}"/>`).join('')}</g>
    <rect y="148" width="320" height="32" fill="#6ea85a"/>` },
  cliff: { top: '#2a2960', ground: '#22446c', art: () => `${sky('bk-e', [[0, '#2a2960'], [0.55, '#cf5f7c'], [1, '#f8b468']])}
    <circle cx="262" cy="150" r="20" fill="#ffd9a0"/>${cloud(200, 70, 1, 0.3)}${cloud(110, 44, 0.8, 0.22)}
    <rect y="150" width="320" height="30" fill="#22446c"/><path d="M236 156 h52 M246 163 h32" stroke="#ffd9a0" stroke-width="1.6" opacity=".55"/>
    <path d="M286 64 q5 -5 10 0 q5 -5 10 0 M250 50 q4 -4 8 0 q4 -4 8 0" fill="none" stroke="#1d1830" stroke-width="1.2"/>` },
  stopping: { top: '#86a6c8', ground: '#8a949e', art: () => `${sky('bk-f', [[0, '#86a6c8'], [1, '#e4ebf1']])}${cloud(80, 52, 1.1, 0.8)}${cloud(240, 66, 0.9, 0.7)}${skyline(150, '#7f93ab')}<rect y="150" width="320" height="30" fill="#8a949e"/>` },
  twice: { top: '#39478c', ground: '#3d5a44', art: () => `${sky('bk-g', [[0, '#39478c'], [0.6, '#de8878'], [1, '#f9d69c']])}${stars([[40, 38], [120, 30], [250, 42], [296, 32], [190, 22], [70, 60]], 0.6)}
    <path d="M-10 146 Q60 122 130 138 T330 132 V152 H-10z" fill="#4f6a58"/><rect y="150" width="320" height="30" fill="#3d5a44"/>${tree(10, 151, 0.7, '#2f5a40', '#24483a')}${tree(308, 151, 0.7, '#2f5a40', '#24483a')}` },
  odd: { top: '#5f86d6', ground: '#6a9f58', art: () => `${sky('bk-h', [[0, '#5f86d6'], [0.7, '#f3c9a8'], [1, '#f9e6c8']])}${cloud(238, 60, 1.1, 0.6)}${cloud(60, 80, 0.8, 0.5)}
    <path d="M-10 146 Q60 124 130 140 T330 134 V152 H-10z" fill="#86b870"/><rect y="150" width="320" height="30" fill="#6a9f58"/>${tree(300, 151, 0.7)}${tree(284, 151, 0.5)}
    <path d="M40 70 q4 -4 8 0 q4 -4 8 0 M70 56 q3 -3 6 0 q3 -3 6 0" fill="none" stroke="#3a3f5a" stroke-width="1"/>` },
  ice: { top: '#5a7cae', ground: '#eef3f7', art: () => `${sky('bk-i', [[0, '#5a7cae'], [1, '#e9eef5']])}${cloud(240, 52, 1.1, 0.7)}${cloud(90, 70, 0.8, 0.5)}
    <path d="M-10 140 Q60 116 140 134 T330 126 V152 H-10z" fill="#f4f8fb"/><path d="M-10 147 Q120 136 330 146 V152 H-10z" fill="#dfe9f1"/>
    ${pine(24, 146, 0.9, true)}${pine(46, 143, 0.65, true)}${pine(288, 145, 0.9, true)}${pine(306, 142, 0.6, true)}${pine(196, 140, 0.55, true)}${pine(120, 141, 0.5, true)}
    <rect y="150" width="320" height="30" fill="#eef3f7"/>
    <g fill="#fff" opacity=".9">${[[70, 50], [110, 76], [150, 42], [180, 90], [214, 64], [268, 86], [300, 48], [40, 82], [130, 108], [250, 112]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1"/>`).join('')}</g>` },
  chords: { top: '#ece5d2', ground: '#8a6238', art: () => `${sky('bk-j', [[0, '#ece5d2'], [1, '#d6cab0']])}
    <path d="M0 40 h320 M0 80 h320 M0 120 h320" stroke="#cfc6ae" stroke-width=".6"/><path d="M40 0 v150 M120 0 v150 M200 0 v150 M280 0 v150" stroke="#cfc6ae" stroke-width=".6" opacity=".6"/>
    <rect x="14" y="52" width="46" height="52" fill="#bcd6ea" stroke="#7a5a36" stroke-width="3"/><path d="M37 52 V104 M14 78 H60" stroke="#7a5a36" stroke-width="1.8"/><path d="M17 101 q10 -16 20 -6 q8 -10 20 4 V102 H17z" fill="#8fb07a" opacity=".8"/>
    <rect x="256" y="76" width="56" height="4" fill="#7a5a36"/><g><rect x="261" y="60" width="5" height="16" fill="#8a3b34"/><rect x="267" y="63" width="4.500" height="13" fill="#3f6a8a"/><rect x="272.500" y="58" width="6" height="18" fill="#b9892f"/><rect x="279.500" y="64" width="4.500" height="12" fill="#4d7a52"/></g>
    <path d="M296 76 v-9 h6 v9z" fill="#f4ecd8"/><path d="M299 67 q-2.400 -4 0 -7 q2.400 3 0 7z" fill="#f39a2e"/>
    <rect y="150" width="320" height="30" fill="#8a6238"/><path d="M0 150 h320" stroke="#b98a52" stroke-width="2.400"/><path d="M0 163 h320 M90 150 v30 M220 150 v30" stroke="#6d4a28" stroke-width=".8"/>` },
  atwood: { top: '#ece5d2', ground: '#8a6238', art: () => `${sky('bk-k', [[0, '#ece5d2'], [1, '#d6cab0']])}
    <path d="M0 40 h320 M0 80 h320 M0 120 h320" stroke="#cfc6ae" stroke-width=".6"/><path d="M40 0 v150 M120 0 v150 M200 0 v150 M280 0 v150" stroke="#cfc6ae" stroke-width=".6" opacity=".6"/>
    <rect x="14" y="52" width="46" height="52" fill="#bcd6ea" stroke="#7a5a36" stroke-width="3"/><path d="M37 52 V104 M14 78 H60" stroke="#7a5a36" stroke-width="1.8"/><path d="M17 101 q10 -16 20 -6 q8 -10 20 4 V102 H17z" fill="#8fb07a" opacity=".8"/>
    <rect x="256" y="76" width="56" height="4" fill="#7a5a36"/><g><rect x="261" y="60" width="5" height="16" fill="#8a3b34"/><rect x="267" y="63" width="4.500" height="13" fill="#3f6a8a"/><rect x="272.500" y="58" width="6" height="18" fill="#b9892f"/><rect x="279.500" y="64" width="4.500" height="12" fill="#4d7a52"/></g>
    <path d="M296 76 v-9 h6 v9z" fill="#f4ecd8"/><path d="M299 67 q-2.400 -4 0 -7 q2.400 3 0 7z" fill="#f39a2e"/>
    <rect y="150" width="320" height="30" fill="#8a6238"/><path d="M0 150 h320" stroke="#b98a52" stroke-width="2.400"/><path d="M0 163 h320 M90 150 v30 M220 150 v30" stroke="#6d4a28" stroke-width=".8"/>` },
};
