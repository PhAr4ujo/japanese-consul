import { useMemo } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { JP, R, SP, rng } from './kit'
import { shared } from './material'
import { sky } from './sky'
import { world } from './state'

const { clamp, lerp } = THREE.MathUtils

/** Copies of one small paper shape, all moved by the graphics card. */
function many(base: THREE.BufferGeometry, count: number, seed: number) {
  const g = new THREE.InstancedBufferGeometry(), r = rng(seed)
  for (const [k, a] of Object.entries(base.attributes)) g.setAttribute(k, a)
  g.setIndex(base.index)
  g.instanceCount = count
  for (const name of ['aSeed', 'aRnd']) g.setAttribute(name, new THREE.InstancedBufferAttribute(Float32Array.from({ length: count * 4 }, r), 4))
  return g
}

const paperLight = /* glsl */ `
  varying vec3 vPos; varying vec3 vTint; uniform vec3 uLight, uHaze; uniform float uHazeNear, uHazeFar; varying float vDist;
  void main(){
    vec3 n = normalize(cross(dFdx(vPos), dFdy(vPos)));
    float l = .74 + .3 * abs(dot(n, normalize(vec3(.35, .8, .5))));
    gl_FragColor = vec4(mix(vTint * uLight * l, uHaze, smoothstep(uHazeNear, uHazeFar, vDist) * .6), 1.);
    #include <colorspace_fragment>
  }`

/** Ipê petals over São Paulo, sakura petals over Japan. The cursor stirs them into an eddy. */
export function Petals({ count }: { count: number }) {
  const { geo, mat, tones } = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(0, -0.1).bezierCurveTo(0.1, -0.04, 0.09, 0.07, 0.025, 0.1).lineTo(0, 0.075).lineTo(-0.025, 0.1).bezierCurveTo(-0.09, 0.07, -0.1, -0.04, 0, -0.1)
    const base = new THREE.ShapeGeometry(s, 4)
    const mat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { ...shared, uDrift: { value: 0 }, uAmount: { value: 1 }, uColor: { value: new THREE.Color() } },
      vertexShader: /* glsl */ `
        attribute vec4 aSeed, aRnd; uniform float uTime, uDrift, uAmount, uWide; uniform vec4 uCursor; uniform vec3 uColor;
        varying vec3 vPos, vTint; varying float vDist;
        mat3 spin(vec3 r){ vec3 s = sin(r), c = cos(r);
          return mat3(c.y*c.z, c.y*s.z, -s.y, s.x*s.y*c.z - c.x*s.z, s.x*s.y*s.z + c.x*c.z, s.x*c.y, c.x*s.y*c.z + s.x*s.z, c.x*s.y*s.z - s.x*c.z, c.x*c.y); }
        void main(){
          float v = .35 + aRnd.x * .55, a = aRnd.y * 6.28, size = .6 + aSeed.w * .8, t = uTime;
          vec3 p = vec3(aSeed.x * 34., aSeed.y * 13. - t * v, aSeed.z * 15. - 5.);
          p.x = mod(p.x + t * .5 + uDrift * (.6 + size * .6) + sin(t * v + a) * .8, 34.) - 17.;
          p.y = ${(R - 0.8).toFixed(1)} + mod(p.y, 13.);
          // Gusts travel through the cloud of petals as visible waves.
          float gust = sin(p.x * .35 - t * .9 + p.z * .3); p.y += gust * .5; p.x += gust * .3;
          vec2 to = p.xy - uCursor.xy; float f = exp(-dot(to, to) * .16) * uCursor.w;
          p.xy += (vec2(-to.y, to.x) * 1.1 + normalize(to + 1e-3) * .9) * f; p.z += f * 1.5;
          // Fewer petals behind the text.
          vec4 seen = projectionMatrix * viewMatrix * vec4(p, 1.); vec2 on = seen.xy / seen.w;
          float quiet = uWide > .5 ? smoothstep(.05, -.25, on.x) : smoothstep(-.05, .15, on.y);
          size *= step(aRnd.z, uAmount) * mix(1., step(aRnd.w, .16), quiet);
          p += spin(vec3(t * v * 2.4 + a, t * v * 1.3 + a, t * .8 + f * 3.)) * position * size;
          vTint = uColor * (.9 + aRnd.w * .2);
          vPos = p; vec4 mv = viewMatrix * vec4(p, 1.); vDist = -mv.z - 6.; gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: paperLight,
    })
    return { geo: many(base, count, 77), mat, tones: ['#ffcf45', '#f3b3c0'].map((c) => new THREE.Color(c)) }
  }, [count])
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05), u = mat.uniforms
    const near = (c: number) => Math.max(0, Math.cos(world.angle - c)), jp = near(JP), sp = near(SP)
    u.uDrift.value += dt * (world.gust - (shared.uStill.value ? 0 : world.speed * 3))
    u.uAmount.value = clamp(Math.max(jp, sp) * 1.6 - 0.2, 0, 1) * (1 - world.dive)
    u.uColor.value.copy(tones[jp > sp ? 1 : 0]).multiplyScalar(lerp(1.05, 1.25, sky.night))
  })
  return <mesh geometry={geo} material={mat} frustumCulled={false} />
}
