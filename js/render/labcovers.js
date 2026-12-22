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

  /* a ball thrown straight up in a meadow: leaving and coming back, the same arrow */
  upback: () => `${sky('upb-s', [[0, '#58a2e6'], [1, '#e4f2fb']])}${cloud(60, 36)}${cloud(256, 58, 0.9, 0.7)}
    ${hills(138, '#8fc177', '#6ea85a')}${tree(40, 142, 1.2)}${tree(284, 146, 1)}${tree(262, 140, 0.7, '#4c8a50')}
    <g fill="#f6e36a"><circle cx="96" cy="162" r="1.6"/><circle cx="210" cy="168" r="1.6"/><circle cx="236" cy="158" r="1.6"/><circle cx="70" cy="170" r="1.6"/></g>
    ${person(150, 156, { shirt: '#2f6fc0', arm: 'up' })}
    ${traj('M150 86 Q161 6 172 86', DISP, '', 1.8)}
    ${ball(161, 46, 4, '#c8e03a', 0.4)}${ball(150, 96, 4.6, '#c8e03a')}${ball(172, 96, 4.6, '#c8e03a')}
    ${aV(138, 100, -34)}${aV(184, 64, 34)}`,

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

  /* night in the city: the police car, started from rest, is level with the speeder and going twice as fast */
  chase: () => `${sky('chs-s', [[0, '#0b1030'], [1, '#2c3d70']])}${stars([[30, 20], [78, 12, 1.2], [130, 30], [180, 14], [226, 26, 1.2], [290, 18], [262, 44], [50, 48]])}
    <circle cx="272" cy="34" r="12" fill="#f3efd8"/><circle cx="267" cy="31" r="12" fill="#101638"/>
    ${skyline(124, '#141b3c', '#f6d67a')}<rect y="122" width="320" height="8" fill="#232a44"/>
    ${road(128, '#22252d')}<path d="M0 154 h320" stroke="#d9d3b8" stroke-width="2.2" stroke-dasharray="16 12"/>
    <path d="M200 128 V84 q0 -6 8 -6 h8" fill="none" stroke="#596079" stroke-width="2.4"/><ellipse cx="218" cy="79" rx="5" ry="2" fill="#ffe9a6"/><path d="M218 80 L196 128 H240z" fill="#ffe9a6" opacity=".1"/>
    <circle cx="166" cy="110" r="16" fill="#3e8ed0" opacity=".28"/><circle cx="176" cy="110" r="14" fill="#e5484d" opacity=".25"/>
    ${car(168, 146, '#f4f5f7', { police: true, s: 0.95 })}${car(170, 174, '#f2c230', { s: 0.95 })}
    <path d="M118 160 h20 M110 168 h26" stroke="#fff" stroke-width="1.4" opacity=".45" stroke-linecap="round"/><path d="M96 130 h36 M104 138 h28 M90 122 h30" stroke="#fff" stroke-width="1.6" opacity=".6" stroke-linecap="round"/>
    ${aH(200, 138, 62)}${aH(202, 166, 34)}`,

  /* the bus pulls away from its stop and the runner behind it is not quite fast enough */
  bus: () => `${sky('bus-s', [[0, '#8ec0ec'], [1, '#f5ead8']])}${cloud(60, 30, 1)}${cloud(280, 38, 0.8, 0.7)}
    <g><rect x="0" y="72" width="70" height="58" fill="#e7c9a0"/><rect x="70" y="60" width="64" height="70" fill="#d9a48c"/><rect x="134" y="78" width="76" height="52" fill="#c9d4c0"/><rect x="210" y="64" width="58" height="66" fill="#e9d9b8"/><rect x="268" y="74" width="56" height="56" fill="#cfa9a0"/></g>
    <g fill="#5c7f9c" opacity=".85">${[[10, 82], [30, 82], [50, 82], [80, 70], [100, 70], [118, 70], [80, 92], [118, 92], [146, 88], [168, 88], [190, 88], [220, 74], [244, 74], [220, 96], [278, 84], [300, 84]].map(([x, y]) => `<rect x="${x}" y="${y}" width="10" height="12" rx="1"/>`).join('')}</g>
    <path d="M0 110 h70 v-6 h-70z M134 112 h76 v-6 h-76z" fill="#b8453c"/><rect y="128" width="320" height="10" fill="#c9c3b6"/>
    ${road(136)}<path d="M0 164 h320" stroke="#e9e3c8" stroke-width="2.2" stroke-dasharray="16 12"/>
    <path d="M40 136 V96" stroke="#3a4250" stroke-width="2.6"/><rect x="30" y="86" width="20" height="14" rx="3" fill="#2f6fc0" stroke="#fff" stroke-width="1.2"/><rect x="35" y="90" width="10" height="5" rx="1" fill="#fff"/>
    <ellipse cx="236" cy="158.5" rx="66" ry="3.2" fill="#000" opacity=".28"/>
    <rect x="172" y="102" width="128" height="52" rx="6" fill="#d9462f" stroke="#161b24" stroke-width="1.2"/><rect x="172" y="138" width="128" height="8" fill="#f4f1ea"/>
    <g fill="#cfe6f5" stroke="#161b24" stroke-width=".7"><rect x="194" y="108" width="20" height="20" rx="2"/><rect x="218" y="108" width="20" height="20" rx="2"/><rect x="242" y="108" width="20" height="20" rx="2"/><rect x="266" y="108" width="28" height="22" rx="2"/></g>
    <rect x="176" y="108" width="14" height="42" rx="2" fill="#8f2b1c" stroke="#161b24" stroke-width=".7"/><path d="M183 108 V150" stroke="#161b24" stroke-width=".7"/>
    <g fill="#15171c"><circle cx="204" cy="155" r="8"/><circle cx="276" cy="155" r="8"/></g><g fill="#c9ced6"><circle cx="204" cy="155" r="3.2"/><circle cx="276" cy="155" r="3.2"/></g>
    <g fill="#fff" opacity=".6"><circle cx="164" cy="150" r="4"/><circle cx="156" cy="146" r="3"/><circle cx="150" cy="150" r="2"/></g>
    ${person(118, 160, { shirt: '#2f9a6a', run: true, arm: 'reach' })}<path d="M84 132 h16 M80 142 h14 M86 152 h10" stroke="#fff" stroke-width="1.6" opacity=".7" stroke-linecap="round"/>
    ${aH(134, 118, 26)}${aH(304, 118, 14)}`,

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

  /* two timber slopes from one height: the blocks reach the bottom at one speed */
  ramps: () => `${sky('rmp-s', [[0, '#6fb0e8'], [1, '#e6f2fa']])}${cloud(64, 34, 1)}${cloud(270, 30, 0.9, 0.7)}
    ${hills(136, '#9ccb84', '#78b062')}${tree(22, 150, 1.1)}${tree(304, 150, 0.9)}
    <path d="M150 60 L108 150 H150z" fill="#c99a5e" stroke="#6d4a28" stroke-width="1.4"/><path d="M150 60 L292 150 H150z" fill="#d8ad72" stroke="#6d4a28" stroke-width="1.4"/>
    <path d="M150 60 V150 M129 105 H150 M118 128 H150 M150 105 H221 M150 128 H257 M186 83 V150 M222 106 V150 M258 129 V150" stroke="#6d4a28" stroke-width="1" opacity=".7"/>
    <path d="M150 60 V150" stroke="${DISP}" stroke-width="2.2"/><path d="M144 60 h12 M144 150 h12" stroke="${DISP}" stroke-width="2"/>
    <g transform="translate(118 122) rotate(-65)"><rect x="-8" y="-12" width="16" height="12" rx="2" fill="#3e8ed0" stroke="#161b24" stroke-width="1"/></g>
    <g transform="translate(264 129) rotate(32.4)"><rect x="-8" y="-12" width="16" height="12" rx="2" fill="#e5484d" stroke="#161b24" stroke-width="1"/></g>
    <g transform="translate(126 78) rotate(115)">${aH(0, 0, 30)}</g><g transform="translate(214 86) rotate(32.4)">${aH(0, 0, 30)}</g>`,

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

  /* two balls roll off one table: the faster lands further out, at the same moment */
  tablespeed: () => `${sky('tbl-s', [[0, '#efe6d2'], [1, '#dccfb4']])}
    <rect x="196" y="18" width="70" height="52" fill="#bcd6ea" stroke="#7a5a36" stroke-width="4"/><path d="M231 18 V70 M196 44 H266" stroke="#7a5a36" stroke-width="2.5"/>
    <rect y="150" width="320" height="30" fill="#8a6238"/><path d="M0 150 h320" stroke="#b98a52" stroke-width="3"/><path d="M0 165 h320 M60 150 v15 M150 165 v15 M240 150 v15" stroke="#6d4a28" stroke-width="1"/>
    <path d="M-4 62 H94 v8 H-4z" fill="#a9763f" stroke="#5a3d1e" stroke-width="1.2"/><path d="M78 70 V150 M12 70 V150" stroke="#7a5430" stroke-width="7"/><path d="M12 124 H78" stroke="#7a5430" stroke-width="4"/>
    <path d="M94 57 H318 M94 85 H318 M94 119 H318" stroke="#8a7a5c" stroke-width="1" stroke-dasharray="2 5" opacity=".8"/>
    ${traj(para(94, 57, 58, 89))}${traj(para(94, 57, 170, 89), SECOND)}
    ${[0.56, 0.835].map((u) => { const a = paraAt(94, 57, 58, 89, u), b = paraAt(94, 57, 170, 89, u); return `<path d="M${a[0]} ${a[1]} H${b[0]}" stroke="#fff" stroke-width="1.4"/>${ball(a[0], a[1], 4, '#3e8ed0', 0.55)}${ball(b[0], b[1], 4, '#e5484d', 0.55)}`; }).join('')}
    ${ball(152, 145.5, 4.8, '#3e8ed0')}${ball(264, 145.5, 4.8, '#e5484d')}`,

  /* dropped a second apart from a bridge: the space between them keeps opening */
  gap: () => `${sky('gap-s', [[0, '#5d9ee0'], [1, '#e6f2fa']])}${cloud(250, 34, 1, 0.8)}
    <path d="M-4 72 H70 L84 180 H-4z M324 72 H250 L236 180 H324z" fill="#7b6a58"/><path d="M-4 72 H70 M250 72 H324" stroke="#5f8f4a" stroke-width="5"/>
    <path d="M-4 104 H76 M-4 140 H80 M244 104 H324 M240 140 H324" stroke="#5a4c3e" stroke-width="1.2" opacity=".8"/>
    ${tree(26, 70, 0.9)}${tree(296, 70, 0.9)}
    <rect x="84" y="164" width="152" height="16" fill="#2f6f9f"/><path d="M96 170 q8 -3 16 0 t16 0 M170 174 q8 -3 16 0 t16 0" fill="none" stroke="#bfe0f2" stroke-width="1.4" opacity=".8"/>
    <path d="M60 72 Q160 44 260 72 V80 Q160 54 60 80z" fill="#c9c0b0" stroke="#6f695e" stroke-width="1.2"/><path d="M60 67 Q160 39 260 67" fill="none" stroke="#6f695e" stroke-width="2"/><path d="M90 65 v-6 M125 58 v-6 M160 55 v-6 M195 58 v-6 M230 65 v-6" stroke="#6f695e" stroke-width="1.6"/>
    ${person(196, 57, { shirt: '#b8453c', arm: 'drop', s: 0.66 })}
    ${traj('M212 66 V152', DISP, '', 1.8)}${traj('M228 66 V118', SECOND, '', 1.8)}
    ${ball(212, 86, 4, '#f2d04a', 0.45)}${ball(228, 72, 4, '#f39a4a', 0.45)}${ball(212, 150, 4.8)}${ball(228, 118, 4.8, '#f39a4a')}
    <g stroke="#fff" stroke-width="1.5" fill="none"><path d="M238 72 h7 v14 h-7"/><path d="M238 118 h12 v32 h-12"/></g>`,

  /* night, a rooftop: one ball is let go, and another is thrown down hard enough to catch it */
  after: () => `${sky('aft-s', [[0, '#0d1436'], [1, '#33427c']])}${stars([[150, 30], [176, 54, 1.2], [60, 70], [30, 30], [100, 22, 1.2], [214, 62]])}
    <circle cx="60" cy="74" r="13" fill="#f3efd8"/>
    ${skyline(152, '#141b3c', '#f6d67a')}
    <g transform="translate(320 0) scale(-1 1)">
      <rect x="-4" y="58" width="112" height="122" fill="#2a3358" stroke="#161b33" stroke-width="1.2"/><rect x="-4" y="52" width="118" height="8" fill="#3a4470"/>
      <g fill="#f6d67a">${[[10, 72], [34, 72], [82, 72], [10, 98], [58, 98], [82, 98], [34, 124], [58, 124]].map(([x, y]) => `<rect x="${x}" y="${y}" width="12" height="14" rx="1"/>`).join('')}</g>
      <g fill="#1b2244">${[[58, 72], [34, 98], [10, 124], [82, 124]].map(([x, y]) => `<rect x="${x}" y="${y}" width="12" height="14" rx="1"/>`).join('')}</g>
      ${person(94, 52, { shirt: '#e08a2e', legs: '#10142a', arm: 'drop', s: 0.7 })}
      ${traj('M124 54 V134', DISP, '', 1.8)}${traj('M140 54 V134', SECOND, '', 1.8)}
      ${ball(124, 70, 4, '#f2d04a', 0.4)}${ball(124, 100, 4, '#f2d04a', 0.6)}${ball(140, 84, 4, '#f39a4a', 0.5)}
      ${ball(124, 136, 4.8)}${ball(140, 136, 4.8, '#f39a4a')}
      <path d="M132 126 l2 -7 l2 7 l7 2 l-7 2 l-2 7 l-2 -7 l-7 -2z" fill="#fff" opacity=".9"/>
      ${aV(110, 108, 16)}${aV(154, 92, 34)}
    </g>
    <rect y="152" width="320" height="28" fill="#1b2038"/><path d="M0 152 h320" stroke="#4a5378" stroke-width="2"/>`,

  /* a canyon at sunset, a ramp, and a car in the air over the gap */
  stunt: () => `${sky('stn-s', [[0, '#3a2a5e'], [0.5, '#df6f5c'], [1, '#f9c278']])}
    <circle cx="170" cy="118" r="22" fill="#ffe0a6" opacity=".95"/>
    <path d="M-4 112 H30 L38 92 H78 L86 112 M240 108 L248 90 H290 L298 108 H324" fill="none" stroke="#8a4a4a" stroke-width="0"/><path d="M-4 118 V100 H30 L38 84 H76 L84 100 H120 V118z M214 118 V104 H240 L248 86 H288 L296 104 H324 V118z" fill="#8f4a48" opacity=".7"/>
    <path d="M-4 116 H122 L112 180 H-4z" fill="#b5653f"/><path d="M324 122 H212 L222 180 H324z" fill="#b5653f"/>
    <path d="M-4 134 H118 M-4 156 H115 M216 140 H324 M219 160 H324" stroke="#8a4630" stroke-width="1.3" opacity=".8"/>
    <path d="M122 116 L112 180 H222 L212 122 V180 H122z" fill="#3a1f2c"/><path d="M118 176 q24 -8 50 0 t52 0" fill="none" stroke="#6fa8c8" stroke-width="2.5" opacity=".8"/>
    <path d="M-4 116 H122" stroke="#d98a58" stroke-width="3"/><path d="M212 122 H324" stroke="#d98a58" stroke-width="3"/>
    <path d="M78 116 L122 96 V116z" fill="#e8c547" stroke="#5a4a12" stroke-width="1.2"/><path d="M94 116 V109 M108 116 V102.5" stroke="#5a4a12" stroke-width="1.2"/>
    <path d="M212 122 L244 122 L212 112z" fill="#e8c547" stroke="#5a4a12" stroke-width="1.2"/>
    ${traj('M122 94 Q172 30 232 112')}
    <g fill="#f4e6d0" opacity=".7"><circle cx="112" cy="92" r="5"/><circle cx="103" cy="97" r="4"/><circle cx="96" cy="103" r="3"/></g>
    ${car(172, 62, '#e5484d', { s: 0.9, rot: -8 })}
    ${aH(204, 46, 30)}`,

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
