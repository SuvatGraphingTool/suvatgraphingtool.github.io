// place.js — where the experiments stand: the physics hall (tools/blender/hall.py), or the harbour yard (yard.py), put up in the page.
//
// A place's light was worked out in Blender and is one picture over the whole of it (lm.webp): its own surfaces take that
// and the reflections, and nothing else, except the shadow of whatever stands in it. The hall's floor is polished: the
// room is drawn once more from below it, and laid on faintly. The yard has three sides, a warehouse, a quay and a farm:
// it is turned so that the one wanted is behind what is done, and each has its own light.
const HALL = {   // material: [picture, tint, roughness, metalness, the picture's normals]
  floor: ['oak_floor', 0xffffff, 0.34, 0, 'oak_floor_n', 0.35], panel: ['oak', 0xffffff, 0.42, 0], wall: ['plaster', 0x3e6864, 0.9, 0], ceil: ['boards', 0xffffff, 0.8, 0], stone: ['plaster', 0xd6ccba, 0.85, 0], iron: [null, 0x262c32, 0.45, 0.4],
  brass: [null, 0xcea04e, 0.26, 1], white: [null, 0xeeeae0, 0.6, 0], outside: ['outside', 0xffffff, 1, 0], glow: [null, 0xffd696, 0.5, 0], red: [null, 0x962a22, 0.7, 0], green: [null, 0x34543a, 0.7, 0],
  blue: [null, 0x284268, 0.7, 0], cream: [null, 0xe2d0aa, 0.8, 0], leaf: [null, 0x407034, 0.6, 0], clay: [null, 0xb06242, 0.85, 0], sea: [null, 0x46809c, 0.3, 0],
};
const YARD = {
  setts: ['setts', 0xffffff, 0.72, 0, 'setts_n', 0.9], brick: ['brick', 0xffffff, 0.9, 0], rubble: ['rubble', 0xffffff, 0.95, 0, 'rubble_n', 0.9], stone: ['plaster', 0xcec6b4, 0.85, 0], lime: ['plaster', 0xf4f0e6, 0.9, 0], door: ['paint', 0x2c6854, 0.5, 0], bluep: ['paint', 0x2c6096, 0.5, 0], redp: ['paint', 0xac3026, 0.5, 0], whitep: [null, 0xf0eee6, 0.5, 0],
  timber: ['oak', 0xceb08c, 0.7, 0], crate: ['boards', 0xdebe92, 0.8, 0], slate: ['paint', 0x5c6674, 0.65, 0], iron: [null, 0x282e34, 0.5, 0.3], glass: [null, 0x283c4a, 0.08, 0], grass: ['grass', 0xffffff, 0.95, 0], blade: [null, 0x70923a, 0.8, 0], leaf: [null, 0x4a7630, 0.75, 0], bark: [null, 0x624e3c, 0.9, 0],
  water: [null, 0x22545f, 0.07, 0, 'ripple_n', 0.35], sack: [null, 0xc8b082, 0.95, 0], ropec: [null, 0xc4a670, 0.95, 0], orange: [null, 0xe26022, 0.6, 0], sky: ['sky', 0xffffff, 1, 0],
};
const BARE = /outside|sky/, side = (light, turn, sun) => ({ name: 'yard', pack: 'yard/yard.pack', light: `yard/${light}`, look: YARD, turn, shade: 0.66, sky: 1.12, exposure: 1.0, far: 150,
  // (its walls, and the quay's edge: how far each is from the middle, and which way)
  walls: [[0, 4.4], [120, 5.6], [-120, 5.6]].map(([a, d]) => { const b = (a * Math.PI) / 180 + turn; return [-Math.sin(b), -Math.cos(b), d]; }),
  key: { colour: 0xffe9c8, power: 3.3, from: sun, far: 30 }, rim: { colour: 0xcfe2ff, power: 0.55 }, fill: { sky: 0xcfe0ff, ground: 0x8a7a66, power: 0.55 } });
/** Every place there is, by the name a scene asks for it (scenes/index.js). */
export const PLACES = {
  hall: { name: 'hall', pack: 'hall/hall.pack', light: 'hall', look: HALL, turn: 0, shade: 0.74, mirror: true, sky: 2.1, exposure: 1.06, far: 80, walls: [[1, 0, 8], [-1, 0, 8], [0, 1, 7.6], [0, -1, 4.6]], key: { colour: 0xfff4e6, power: 1.9, from: [-1.6, 8.5, 2.6], far: 14 }, rim: { colour: 0xffd9a8, power: 1.7 }, fill: { sky: 0xdfe9ff, ground: 0x9a6a44, power: 0.35 } },
  stores: side('a', 0, [-6.6, 7.9, 7.4]), quay: side('b', (-120 * Math.PI) / 180, [-6.6, 7.9, 7.4]), farm: side('c', (120 * Math.PI) / 180, [6.6, 7.9, 7.4]),
};
/** The pictures a place's materials are made of. (Those the hall has are in its folder; the yard's own are in its.) */
export const pictures = (P) => { const inHall = new Set(Object.values(HALL).flatMap((l) => [l[0], l[4]])); return [...new Set(Object.values(P.look).flatMap((l) => [l[0], l[4]]).filter(Boolean))].map((n) => [n, `${inHall.has(n) ? 'hall' : 'yard'}/${n}.webp`]); };

/** Turn a standard material into one lit by the kept light alone. */
function kept(mat, lm, range, mirror) {
  mat.lightMap = lm; mat.lightMapIntensity = 1; mat.onBeforeCompile = (sh) => {
    sh.uniforms.uMirror = mirror ? mirror.tex : { value: null }; sh.uniforms.uShade = mat.userData.shade || { value: 0.6 };
    let f = sh.fragmentShader;
    f = f.replace('#include <common>', `#include <common>\nuniform sampler2D uMirror; uniform float uShade;`);
    f = f.replace('#include <lights_fragment_begin>', `
      vec3 geometryPosition = -vViewPosition; vec3 geometryNormal = normal; vec3 geometryViewDir = normalize(vViewPosition); vec3 geometryClearcoatNormal = vec3(0.0);
      vec3 iblIrradiance = vec3(0.0); vec3 irradiance = vec3(0.0); vec3 radiance = vec3(0.0); vec3 clearcoatRadiance = vec3(0.0); float stood = 1.0;
      #if defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 )
        { DirectionalLightShadow d = directionalLightShadows[0]; stood = receiveShadow ? getShadow( directionalShadowMap[0], d.shadowMapSize, d.shadowBias, d.shadowRadius, vDirectionalShadowCoord[0] ) : 1.0; }
      #endif`);
    f = f.replace('#include <lights_fragment_maps>', `
      vec3 kept = pow(texture2D( lightMap, vLightMapUv ).rgb, vec3(2.2)) * ${range.toFixed(3)}; kept *= mix(1.0 - uShade, 1.0, stood);
      irradiance += kept * PI; float open = clamp(dot(kept, vec3(0.45)) + 0.12, 0.0, 1.0);
      #ifdef USE_ENVMAP
        radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * open;
      #endif`);
    if (mirror) f = f.replace('#include <opaque_fragment>', `
      { vec2 q = gl_FragCoord.xy / vec2(${mirror.size}); q.x = 1.0 - q.x; vec2 b = (normal.xz) * 0.012; float fr = 0.05 + 0.60 * pow(1.0 - max(dot(geometryViewDir, geometryNormal), 0.0), 4.0); vec3 m = vec3(0.0); float s = 0.0022;
        m += texture2D(uMirror, q + b).rgb * 0.28; m += texture2D(uMirror, q + b + vec2(0.0, s * 2.0)).rgb * 0.18; m += texture2D(uMirror, q + b - vec2(0.0, s * 2.0)).rgb * 0.18;
        m += texture2D(uMirror, q + b + vec2(s, s * 4.0)).rgb * 0.09; m += texture2D(uMirror, q + b + vec2(-s, -s * 4.0)).rgb * 0.09; m += texture2D(uMirror, q + b + vec2(s * 2.0, 0.0)).rgb * 0.09; m += texture2D(uMirror, q + b - vec2(s * 2.0, 0.0)).rgb * 0.09;
        m = min(m, vec3(0.42));   // (a window is so bright that its reflection would stand on the boards like a ghost)
        outgoingLight = mix(outgoingLight, m, fr); }
      #include <opaque_fragment>`).replace(/vec2\(uSize\)/g, 'uSize').replace('uniform float uShade;', 'uniform float uShade; uniform vec2 uSize;');
    if (mirror) sh.uniforms.uSize = mirror.px;
    sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => `${mirror ? 'kept-mirror' : 'kept'}${range.toFixed(3)}`;
  return mat;
}
/** The stores' loading gantry hangs over the middle of the yard: facing the water or the farm, it would be a black bar in the sky. */
function noGantry(geo) {
  const g = geo.index ? geo.clone() : geo, pos = g.attributes.position, ix = g.index; if (!ix) return g; const keep = [];
  for (let i = 0; i < ix.count; i += 3) { const v = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; if (!v.every((k) => pos.getY(k) > 4.8 && Math.abs(pos.getX(k)) < 2.6 && Math.abs(pos.getZ(k)) < 5.2)) keep.push(...v); }
  g.setIndex(keep); return g;
}
/** Put a place up: its mesh, each material lit by the kept light, and the floor that shines if it has one. */
export function makePlace(THREE, P, pack, pics, lm, range, mirror) {
  const group = new THREE.Group(); let floor = null; lm.channel = 1; const shade = { value: P.shade };
  for (const p of pack.parts) {
    const [pic, tint, rough, metal, bumps, deep] = P.look[p.material] || [null, 0xcccccc, 0.7, 0], map = pic ? pics[pic] : null, polished = P.mirror && p.material === 'floor'; let mat;
    if (BARE.test(p.material)) mat = new THREE.MeshBasicMaterial({ map, color: new THREE.Color(1, 1, 1).multiplyScalar(P.sky), fog: false, side: THREE.DoubleSide });
    else if (p.material === 'glow') mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.8, 0.5).multiplyScalar(3) });
    else {
      mat = new THREE.MeshStandardMaterial({ map, color: tint, roughness: rough, metalness: metal, side: /leaf|blade|slate|sack/.test(p.material) ? THREE.DoubleSide : THREE.FrontSide }); mat.userData.shade = shade;
      if (bumps) { mat.normalMap = pics[bumps]; mat.normalScale.set(deep, deep); }
      if (/leaf|blade/.test(p.material)) mat.envMapIntensity = 0.8; else kept(mat, lm, range, polished ? { ...mirror, size: 'uSize' } : null);
    }
    const m = new THREE.Mesh(P.turn && p.material === 'iron' ? noGantry(p.geometry) : p.geometry, mat); m.receiveShadow = true; m.name = p.material; group.add(m); if (polished) floor = m;
  }
  group.rotation.y = P.turn; return { group, floor, shade };
}
