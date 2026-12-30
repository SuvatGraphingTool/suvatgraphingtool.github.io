// hall.js — the physics hall (tools/blender/hall.py), put up in the page.
//
// Its light was worked out in Blender and is one picture over the whole room (lm.webp): the room's own surfaces take
// that and the reflections, and nothing else, except the shadow of whatever stands in it. The floor is polished: the
// room is drawn once more from below it, and laid on faintly.
const LOOK = {   // material: [picture, tint, roughness, metalness]
  floor: ['oak_floor', 0xffffff, 0.34, 0], panel: ['oak', 0xffffff, 0.42, 0], wall: ['plaster', 0x3e6864, 0.9, 0], ceil: ['boards', 0xffffff, 0.8, 0], stone: ['plaster', 0xd6ccba, 0.85, 0], iron: [null, 0x262c32, 0.45, 0.4],
  brass: [null, 0xcea04e, 0.26, 1], white: [null, 0xeeeae0, 0.6, 0], board: ['blackboard', 0xffffff, 0.9, 0], outside: ['outside', 0xffffff, 1, 0], glow: [null, 0xffd696, 0.5, 0], red: [null, 0x962a22, 0.7, 0], green: [null, 0x34543a, 0.7, 0],
  blue: [null, 0x284268, 0.7, 0], cream: [null, 0xe2d0aa, 0.8, 0], leaf: [null, 0x407034, 0.6, 0], clay: [null, 0xb06242, 0.85, 0], sea: [null, 0x46809c, 0.3, 0],
};
export const PICTURES = ['oak_floor', 'oak_floor_n', 'oak', 'plaster', 'boards', 'blackboard', 'outside'];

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
        outgoingLight = mix(outgoingLight, m, fr); }
      #include <opaque_fragment>`).replace(/vec2\(uSize\)/g, 'uSize').replace('uniform float uShade;', 'uniform float uShade; uniform vec2 uSize;');
    if (mirror) sh.uniforms.uSize = mirror.px;
    sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => (mirror ? 'kept-mirror' : 'kept');
  return mat;
}
export function makeHall(THREE, pack, pics, lm, range, mirror) {
  const group = new THREE.Group(); let floor = null; lm.channel = 1; const shade = { value: 0.74 };
  for (const p of pack.parts) {
    const [pic, tint, rough, metal] = LOOK[p.material] || [null, 0xcccccc, 0.7, 0], map = pic ? pics[pic] : null; let mat;
    if (p.material === 'outside') mat = new THREE.MeshBasicMaterial({ map, color: new THREE.Color(1, 1, 1).multiplyScalar(2.1), fog: false });
    else if (p.material === 'glow') mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.8, 0.5).multiplyScalar(3) });
    else {
      mat = new THREE.MeshStandardMaterial({ map, color: tint, roughness: rough, metalness: metal }); mat.userData.shade = shade;
      if (p.material === 'floor') { mat.normalMap = pics.oak_floor_n; mat.normalScale.set(0.35, 0.35); }
      kept(mat, lm, range, p.material === 'floor' ? { ...mirror, size: 'uSize' } : null);
    }
    const m = new THREE.Mesh(p.geometry, mat); m.receiveShadow = true; m.name = p.material; group.add(m); if (p.material === 'floor') floor = m;
  }
  return { group, floor, shade };
}
