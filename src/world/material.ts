import * as THREE from 'three'
import { lite } from './preload'

export const shared = {
  uTime: { value: 0 },
  uNight: { value: 0 },
  uHaze: { value: new THREE.Color('#eef5f3') },
  uHazeNear: { value: 26 },
  uHazeFar: { value: 50 },
  uAngle: { value: 0 },
  uUnfold: { value: 1 },
  uStill: { value: 0 },
  /** Colour of paper things that have no lights of their own. */
  uLight: { value: new THREE.Color('#ffffff') },
  /** Cursor on the plane where petals and cranes fly; w is how briskly it moves. */
  uCursor: { value: new THREE.Vector4(0, 0, 0, 0) },
  uWide: { value: 1 },
  /** Leaves grow a little when fewer are drawn. */
  uLeaf: { value: 1 },
}

/** Vertex code shared by the colour and the shadow pass, so shadows unfold too. */
const fold = /* glsl */ `
  attribute vec4 aBase;
  uniform float uAngle, uUnfold, uStill;
  float back(float x){ x -= 1.; return 1. + 2.9 * x * x * x + 1.9 * x * x; }
  vec3 popUp(vec3 p){
    float l = length(aBase.xyz);
    if (l < 1.) return p;
    vec3 n = aBase.xyz / l; float seed = abs(aBase.w);
    float d = atan(n.x, n.y) - uAngle; d = abs(atan(sin(d), cos(d)));
    float near = max(clamp((1. + seed * .08 - d) / .27, 0., 1.), uStill);
    float r = min(near, clamp(uUnfold * 2.8 - d * 1.5 - seed * .75, 0., 1.) + uStill);
    if (r >= 1.) return p;
    float s = back(r); vec3 q = p - aBase.xyz;
    if (aBase.w > 0.) {
      vec3 t = normalize(vec3(n.y, -n.x, 0.)); float g = (1. - s) * -1.5;
      q = q * cos(g) + cross(t, q) * sin(g) + t * dot(t, q) * (1. - cos(g));
      return aBase.xyz + q * smoothstep(0., .45, r);
    }
    float h = dot(q, n);
    return aBase.xyz + n * h * s + (q - n * h) * smoothstep(0., .6, r);
  }`
/** The great waves lean over and their paper sheets slide against each other. */
const curl = /* glsl */ `
  uniform float uCurl;
  vec3 breaking(vec3 p){
    float k = smoothstep(.4, 3.3, p.y), g = -uCurl * k * k; vec2 c = vec2(.1, 1.1), q = p.xy - c;
    p.xy = c + vec2(q.x * cos(g) - q.y * sin(g), q.x * sin(g) + q.y * cos(g));
    p.x += sin(uTime * 1.1 + p.z * 7.) * .13; p.y += cos(uTime * 1.3 + p.z * 6.) * .06;
    return p;
  }`

/** Places one copy of a petal, leaf or blade: aAt where, aN facing, aSize size and spin. */
const leafy = /* glsl */ `
  attribute vec3 aAt, aN; attribute vec2 aSize; uniform float uLeaf;
  vec3 leafAt(vec3 v, float stands){
    vec3 n = normalize(aN), t = normalize(cross(n, vec3(.31, .22, .92))), b = cross(n, t); float c = cos(aSize.y), s = sin(aSize.y);
    vec3 p = aAt + ((t * c + b * s) * v.x + (b * c - t * s) * v.y + n * v.z) * aSize.x * uLeaf;
    float move = mix(1., v.z * 1.3, stands);
    p.xz += move * .6 * vec2(sin(uTime * 1.3 + aAt.x * .8 + aAt.z), cos(uTime + aAt.z)) * .06;
    p += move * n * sin(uTime * 2.6 + aSize.y * 9. + aAt.x * 2.) * .008;
    return p;
  }`

export function shadowOf(uCurl?: { value: number }, leaves = false) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, uCurl && { uCurl })
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n uniform float uTime; ${fold} ${uCurl ? curl : ''} ${leaves ? leafy : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed = ${uCurl ? 'breaking(transformed)' : leaves ? 'popUp(leafAt(position, 0.))' : 'popUp(transformed)'};`)
  }
  m.customProgramCacheKey = () => `shadow${!!uCurl}${leaves}`
  return m
}

const common = /* glsl */ `
  uniform float uTime, uNight, uHazeNear, uHazeFar;
  uniform vec3 uHaze;
  varying vec3 vObj;
  varying float vDist;
  float hash(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float vnoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
    return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
`

/** Paper: flat facets, a little washi fibre, lamps that light at night, haze with distance. */
export function paper(params: THREE.MeshLambertMaterialParameters = {}, uCurl?: { value: number }, leaves: '' | 'tree' | 'grass' = '') {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...params })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, uCurl && { uCurl })
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        ${leaves ? 'const float aGlow = 0.; const float aSoft = 1.; attribute vec3 aCol;' : 'attribute float aGlow, aSway, aSoft;'}
        uniform float uTime; varying float vGlow, vH; varying vec4 vSoft; varying vec3 vObj; varying float vDist;
        ${fold} ${uCurl ? curl : ''} ${leaves ? leafy : ''}`)
      .replace('#include <color_vertex>', `#include <color_vertex>
        ${leaves ? 'vColor.rgb *= aCol;' : ''}`)
      .replace('#include <beginnormal_vertex>', leaves ? 'vec3 objectNormal = normalize(aN);' : '#include <beginnormal_vertex>')
      .replace('#include <defaultnormal_vertex>', `#include <defaultnormal_vertex>
        vSoft = vec4(transformedNormal, aSoft);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${leaves ? `transformed = leafAt(position, ${leaves === 'grass' ? '1.' : '0.'});` : 'transformed.xz += aSway * vec2(sin(uTime * 1.3 + position.x * .8 + position.z), cos(uTime + position.z)) * .06;'}
        vGlow = aGlow; vObj = transformed;
        vH = length(aBase.xyz) > 1. ? dot(transformed - aBase.xyz, normalize(aBase.xyz)) : 1.;
        transformed = ${uCurl ? 'breaking' : 'popUp'}(transformed);`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vDist = -mvPosition.z;`)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        ${common}
        varying float vGlow, vH; varying vec4 vSoft;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${leaves && lite ? '' : 'diffuseColor.rgb *= .94 + .1 * vnoise(vObj * vec3(26., 9., 26.));'}
        // Bokashi: colour deepens towards the ground, as a printer wipes the block.
        diffuseColor.rgb *= mix(vec3(.62, .66, .8), vec3(1.), smoothstep(-.02, ${leaves === 'grass' ? '.05' : '.55'}, vH));`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        if (vSoft.w > .5) normal = normalize(vSoft.xyz);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += vColor.rgb * vGlow * uNight * 1.7;`)
      .replace('#include <opaque_fragment>', `
        outgoingLight = mix(outgoingLight, uHaze, smoothstep(uHazeNear, uHazeFar, vDist) * .7);
        #include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => `paper${!!uCurl}${leaves}`
  return m
}

/** The planet: sea printed with seigaiha waves, land in layered paper contours. */
export function planetMaterial() {
  const m = new THREE.MeshLambertMaterial({ color: '#ffffff' })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vObj; varying float vDist, vSwell; uniform float uTime;
        float coast(float a, float b, float c){ float d = a - c; d = atan(sin(d), cos(d)); return length(vec2(d / .66, b / .5)); }
        float swell(vec3 n){
          float a = atan(n.x, n.y), b = asin(clamp(n.z, -1., 1.));
          float open = smoothstep(1.12, 1.6, min(coast(a, b, 0.), coast(a, b, 3.14159265))) * smoothstep(1.05, .7, abs(b)); // calm at the poles, where the pattern would pinch
          return open * (sin(a * 30. - uTime * 1.1 + b * 7.) * .1 + sin(a * 17. + b * 23. + uTime * .8) * .06 + sin(b * 31. - uTime * .9) * .04);
        }`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        { vec3 n = normalize(position), t = normalize(vec3(n.y, -n.x, 1e-4)), u = cross(n, t); float e = .012;
          vSwell = swell(n);
          objectNormal = normalize(objectNormal - (t * (swell(normalize(n + t * e)) - vSwell) + u * (swell(normalize(n + u * e)) - vSwell)) / (e * 16.)); }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vObj = position; transformed += normalize(position) * vSwell;`)
      .replace('#include <project_vertex>', '#include <project_vertex>\n vDist = -mvPosition.z;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        ${common}
        varying float vSwell;
        const vec3 lamps[17] = vec3[17](vec3(-0.430, 0.200, 0.050), vec3(-0.375, 0.200, 0.050), vec3(-0.320, 0.200, 0.050), vec3(-0.265, 0.200, 0.050), vec3(0.030, 0.100, 0.120), vec3(3.202, 0.190, 0.035), vec3(3.252, 0.240, 0.035), vec3(3.302, 0.190, 0.035), vec3(3.352, 0.240, 0.035), vec3(3.402, 0.190, 0.035), vec3(2.907, 0.128, 0.050), vec3(3.076, 0.140, 0.050), vec3(3.160, 0.128, 0.050), vec3(3.244, 0.140, 0.050), vec3(3.326, 0.128, 0.050), vec3(3.432, 0.200, 0.100), vec3(2.782, 0.170, 0.080));
        float land(float a, float b, float c){
          float d = a - c; d = atan(sin(d), cos(d));
          return length(vec2(d / .66, b / .5)) + .05 * sin(d * 19.) + .04 * sin(b * 27. + d * 9.);
        }
        float seigaiha(vec2 p){
          float row = ceil((p.y - .5) / .25);
          for (int i = 0; i < 5; i++) {
            float r = row + float(i);
            float off = mod(r, 2.) * .5;
            float cx = floor(p.x - off + .5) + off;
            float d = distance(p, vec2(cx, r * .25));
            if (d < .5) return d;
          }
          return 0.;
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 n = normalize(vObj);
        float a = atan(n.x, n.y), b = asin(n.z);
        float dSP = land(a, b, 0.), dJP = land(a, b, 3.14159265);
        float d = min(dSP, dJP);
        vec2 wp = vec2(a * 48. / 3.14159265 * .875, -b * 13.4);
        // Derivative of the smooth coordinate, not of the stepped pattern, so edges stay clean.
        float w = min(length(fwidth(vec2(n.x, n.y))) * 13.4 * 8., 4.) * .75 + .02;
        wp.y += sin(uTime * .5 + a * 14.) * .05;
        float ring = seigaiha(wp);
        float line = smoothstep(.25 + w, .25 - w, abs(fract(ring * 7.) - .5)) * smoothstep(.95, .3, w);
        // Near the poles the pattern would pinch, so a flat print takes over.
        float polar = smoothstep(.88, 1.02, abs(b));
        if (polar > 0.) line = mix(line, smoothstep(.25 + w, .25 - w, abs(fract(seigaiha(vec2(n.x, -n.y) * 13.4) * 7.) - .5)) * smoothstep(.95, .3, w), polar);
        vec3 deep = vec3(.028, .125, .33), shallow = vec3(.075, .29, .55);
        vec3 sea = mix(shallow, deep, smoothstep(1., 2.1, d));
        sea = mix(sea, mix(sea, vec3(.62, .82, .9), .5), line);
        // Crests catch the light, and glints wink across the water.
        sea = mix(sea, vec3(.42, .68, .82), smoothstep(.02, .24, vSwell) * .16);
        float glint = step(.965, hash(floor(vec3(a * 150., b * 150., 1.)))) * pow(.5 + .5 * sin(uTime * 2.2 + hash(floor(vec3(a * 150., b * 150., 7.))) * 40.), 12.);
        sea += glint * vec3(.5, .5, .42) * smoothstep(1.1, 1.3, d);
        // Two sheets of foam run up the beach and slide back.
        float lap = .03 * sin(uTime * .9 + a * 22. + b * 9.);
        sea = mix(sea, vec3(.55, .78, .87), smoothstep(.012, 0., abs(d - 1.17 - lap * 1.6)) * .8);
        sea = mix(sea, vec3(.8, .92, .94), smoothstep(1.085 + lap, 1.07 + lap, d));
        vec3 sand = vec3(.89, .77, .52);
        vec3 gSP = vec3(.27, .47, .19), gJP = vec3(.36, .53, .27);
        vec3 grass = dSP < dJP ? gSP : gJP;
        grass = mix(grass, grass * 1.22, step(.55, d));
        grass = mix(grass, grass * 1.18, step(.8, d));
        grass *= .9 + .22 * vnoise(vObj * 5.);
        vec3 ground = mix(grass, sand, smoothstep(.92, .925, d));
        // Paulista avenue: patterned pavement, asphalt, lane marks.
        float aSP = atan(sin(a), cos(a)), past = max(abs(aSP) - .44, 0.);
        // The avenue ends in a turning circle, still on the grass.
        float street = max(length(vec2(past, b - .157)) - .016 * smoothstep(.03, 0., abs(abs(aSP) - .44)), 0.);
        if (dSP < .97) {
          float wavy = step(.5, fract(a * 42. + .35 * sin(b * 260.)));
          ground = mix(ground, mix(vec3(.82, .8, .74), vec3(.22, .24, .3), wavy * .55), smoothstep(.027, .026, street));
          ground = mix(ground, vec3(.09, .1, .15), smoothstep(.0175, .0168, street));
          ground = mix(ground, vec3(.85, .8, .6), smoothstep(.0011, .0006, abs(b - .157)) * step(.45, fract(a * 26.)) * step(abs(aSP), .42));
          float zebra = step(abs(aSP + .06), .014) * step(.5, fract(b * 170.)); ground = mix(ground, vec3(.85), zebra * step(street, .0165));
        }
        // Lamps and windows spill warm light on the ground at night.
        float pool = 0.;
        if (uNight > .01 && d < 1.) for (int i = dSP < dJP ? 0 : 5; i < (dSP < dJP ? 5 : 17); i++) { vec2 q = vec2(a - lamps[i].x, b - lamps[i].y); q.x = atan(sin(q.x), cos(q.x)); pool += exp(-dot(q, q) / (lamps[i].z * lamps[i].z) * 2.2); }
        // A stream runs from the foot of Fuji, under the red bridge, to the sea.
        float aJP = atan(sin(a - 3.14159265), cos(a - 3.14159265)), bed = abs(aJP + .1 - .05 * sin((b - .24) * 12.));
        float wide = .012 + .03 * smoothstep(.05, .5, b), flow = step(dJP, 1.) * smoothstep(.07, .1, b);
        ground = mix(ground, sand * .92, smoothstep(wide + .009, wide + .007, bed) * flow);
        vec3 water = mix(vec3(.16, .45, .62), vec3(.06, .24, .47), smoothstep(wide, 0., bed));
        water = mix(water, vec3(.75, .9, .94), smoothstep(.75, .95, sin(b * 150. - uTime * 2.4 + sin(aJP * 160.) * 1.6)) * .55);
        ground = mix(ground, water, smoothstep(wide, wide - .0015, bed) * flow);
        diffuseColor.rgb = mix(ground, sea, smoothstep(1., 1.004, d));
        diffuseColor.rgb *= .94 + .1 * vnoise(vObj * 14.);
        vec3 lit = (diffuseColor.rgb + .06) * vec3(1.5, .82, .32) * min(pool, 1.3) * uNight * .85;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += lit;`)
      .replace('#include <opaque_fragment>', `
        outgoingLight = mix(outgoingLight, uHaze, smoothstep(uHazeNear, uHazeFar, vDist) * .7);
        #include <opaque_fragment>`)
  }
  return m
}
