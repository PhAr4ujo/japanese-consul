import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { R, rng } from './kit'
import { shared } from './material'
import { world } from './state'

/** Light a burst throws on the landscape; the Director lets it fade. */
export const flash = { level: 0 }

const STARS = 110, TRAIL = 6, POOL = 6, RISE = 0.55

/** Hanabi: a shell climbs from the horizon and opens as a peony, a ringed flower or a willow, each spark drawing its tail. */
export function Hanabi() {
  const next = useRef(0)
  const { camera } = useThree()
  const { geo, mat } = useMemo(() => {
    const r = rng(12), n = STARS * TRAIL * POOL, dir = new Float32Array(n * 3), info = new Float32Array(n * 3)
    let i = 0
    for (let slot = 0; slot < POOL; slot++) for (let star = 0; star < STARS; star++) {
      const kind = slot % 3, ring = star % 3 === 0
      const u = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - u * u)
      let d = [q * Math.cos(a), u, q * Math.sin(a)].map((v) => v * (ring ? 0.5 : 0.94 + r() * 0.1))
      if (kind === 1 && ring) { const b = (star / STARS) * 6.283; d = [Math.cos(b) * 1.5, Math.sin(b) * 0.42, Math.sin(b) * 1.2] }
      for (let k = 0; k < TRAIL; k++, i++) { dir.set(d, i * 3); info.set([slot, ring ? 1 : 0, k / TRAIL], i * 3) }
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(dir, 3))
    geo.setAttribute('aInfo', new THREE.BufferAttribute(info, 3))
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uFrom: { value: Array.from({ length: POOL }, () => new THREE.Vector4(0, 0, 0, 9)) }, uDpr: { value: 1 }, uNight: shared.uNight },
      vertexShader: /* glsl */ `
        attribute vec3 aInfo; uniform vec4 uFrom[${POOL}]; uniform float uDpr, uNight; varying float vA; varying vec3 vC;
        void main(){
          vec4 f = uFrom[int(aInfo.x)]; float kind = mod(aInfo.x, 3.), willow = step(1.5, kind);
          float t = f.w - ${RISE} - aInfo.z * mix(.2, .5, willow);
          vec3 p; float size;
          if (f.w < ${RISE}) {
            // One bright shell with a short tail.
            float c = clamp((f.w - aInfo.z * .16) / ${RISE}, 0., 1.); c = 1. - (1. - c) * (1. - c);
            p = vec3(f.x + sin(c * 14.) * .05, mix(${(R - 1).toFixed(1)}, f.y, c), f.z); size = .8 * (1. - aInfo.z); vA = (1. - aInfo.z) * .5 * step(.001, f.w);
          } else {
            float e = 1. - exp(-max(t, 0.) * mix(2.8, 1.9, willow));
            p = f.xyz + position * e * mix(2.9, 3.1, willow) - vec3(0., mix(.4, .85, willow) * t * t, 0.);
            float life = mix(2., 2.9, willow);
            float twinkle = mix(1., .55 + .45 * sin(f.w * 30. + position.x * 90.), smoothstep(.8, 1.5, t));
            vA = smoothstep(life, life * .35, t) * step(0., t) * (1. - aInfo.z * .85) * twinkle;
            size = mix(1.05, .35, smoothstep(.2, life, t)) * (1. - aInfo.z * .6);
          }
          vec3 a = kind < .5 ? vec3(1., .45, .58) : kind < 1.5 ? vec3(.45, .78, 1.) : vec3(1., .66, .2);
          vC = mix(a, vec3(1., .93, .74), max(aInfo.y * .85, smoothstep(.25, 0., t))) * mix(1., 1.35, uNight);
          vec4 mv = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
          gl_PointSize = uDpr * (170. / -mv.z) * size * step(.004, vA);
        }`,
      fragmentShader: `varying float vA; varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; gl_FragColor = vec4(vC, vA * smoothstep(.5, .3, d));
        #include <colorspace_fragment>
      }`,
    })
    return { geo, mat }
  }, [])
  useFrame(({ gl }, raw) => {
    const slots = mat.uniforms.uFrom.value as THREE.Vector4[], dt = Math.min(raw, 0.05)
    mat.uniforms.uDpr.value = gl.getPixelRatio()
    for (const s of slots) {
      if (s.w < RISE && s.w + dt >= RISE) flash.level = shared.uNight.value
      s.w += dt
    }
    for (const b of world.bursts.splice(0)) {
      const ray = new THREE.Vector3(b.x, b.y, 0.5).unproject(camera).sub(camera.position).normalize()
      const p = camera.position.clone().addScaledVector(ray, -camera.position.z / ray.z)
      slots[next.current++ % POOL].set(p.x, p.y, 0, 0.002)
    }
  })
  return <points geometry={geo} material={mat} frustumCulled={false} />
}
