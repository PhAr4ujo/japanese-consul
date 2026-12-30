import * as THREE from 'three'

export const shared = {
  uTime: { value: 0 },
  uNight: { value: 0 },
  uHaze: { value: new THREE.Color('#eef5f3') },
  uHazeNear: { value: 26 },
  uHazeFar: { value: 50 },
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
export function paper(params: THREE.MeshLambertMaterialParameters = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...params })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aGlow; attribute float aSway;
        uniform float uTime; varying float vGlow; varying vec3 vObj; varying float vDist;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vGlow = aGlow; vObj = position;
        transformed.xz += aSway * vec2(sin(uTime * 1.3 + position.x * .8 + position.z), cos(uTime + position.z)) * .06;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vDist = -mvPosition.z;`)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        ${common}
        varying float vGlow;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= .94 + .1 * vnoise(vObj * vec3(26., 9., 26.));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += vColor.rgb * vGlow * uNight * 1.7;`)
      .replace('#include <opaque_fragment>', `
        outgoingLight = mix(outgoingLight, uHaze, smoothstep(uHazeNear, uHazeFar, vDist) * .7);
        #include <opaque_fragment>`)
  }
  return m
}

/** The planet: sea printed with seigaiha waves, land in layered paper contours. */
export function planetMaterial() {
  const m = new THREE.MeshLambertMaterial({ color: '#ffffff' })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n varying vec3 vObj; varying float vDist;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vObj = position;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n vDist = -mvPosition.z;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        ${common}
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
        vec3 deep = vec3(.028, .125, .33), shallow = vec3(.075, .29, .55);
        vec3 sea = mix(shallow, deep, smoothstep(1., 2.1, d));
        sea = mix(sea, mix(sea, vec3(.62, .82, .9), .5), line);
        sea = mix(sea, vec3(.8, .92, .94), smoothstep(1.075, 1.06, d));
        vec3 sand = vec3(.89, .77, .52);
        vec3 gSP = vec3(.27, .47, .19), gJP = vec3(.36, .53, .27);
        vec3 grass = dSP < dJP ? gSP : gJP;
        grass = mix(grass, grass * 1.22, step(.55, d));
        grass = mix(grass, grass * 1.18, step(.8, d));
        vec3 ground = mix(grass, sand, smoothstep(.92, .925, d));
        diffuseColor.rgb = mix(ground, sea, smoothstep(1., 1.004, d));
        diffuseColor.rgb *= .94 + .1 * vnoise(vObj * 14.);`)
      .replace('#include <opaque_fragment>', `
        outgoingLight = mix(outgoingLight, uHaze, smoothstep(uHazeNear, uHazeFar, vDist) * .7);
        #include <opaque_fragment>`)
  }
  return m
}
