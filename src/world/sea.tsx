import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { JP, SP, place, rng } from './kit'
import { TRACK } from './landmarks'
import { shared } from './material'
import { reducedMotion } from './state'

const { smoothstep } = THREE.MathUtils
const uDpr = { value: 1 }

const disc = /* glsl */ `
  varying float vA; uniform vec3 uLight;
  void main(){ if (length(gl_PointCoord - .5) > .5 || vA < .02) discard; gl_FragColor = vec4(vec3(.97, .96, .93) * uLight, vA);
    #include <colorspace_fragment>
  }`

/** Moving things stand up and lie down with the scenery around them. */
const near = (a: number) => reducedMotion ? 1 : smoothstep(1 - Math.abs(Math.atan2(Math.sin(a - shared.uAngle.value), Math.cos(a - shared.uAngle.value))), 0, 0.22)

function dots(count: number, seed: number, uniforms: Record<string, THREE.IUniform>, body: string) {
  const r = rng(seed), geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
  geo.setAttribute('aRnd', new THREE.BufferAttribute(Float32Array.from({ length: count * 4 }, r), 4))
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...shared, ...uniforms, uDpr },
    vertexShader: `attribute vec4 aRnd; uniform float uTime, uDpr, uAge, uStill, uWide; varying float vA;
      void main(){ vec3 p; float size; ${body}
        vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
        // On phones the upper part of the screen belongs to the text.
        if (uWide < .5) vA *= smoothstep(.14, 0., gl_Position.y / gl_Position.w);
        gl_PointSize = size * length(modelViewMatrix[0].xyz) * uDpr * 1000. / -mv.z; }`,
    fragmentShader: disc,
  })
  return { geo, mat }
}

/** Foam thrown off the crest each time a great wave breaks. */
export function Spray({ age }: { age: { value: number } }) {
  const { geo, mat } = useMemo(() => dots(90, 5, { uAge: age }, /* glsl */ `
    float t = max(uAge - aRnd.x * .9, 0.), along = aRnd.y;
    p = vec3(.5 + along * 1.7, 2.9 - along * along * .5, .1 + aRnd.w * .4);
    p += vec3(.6 + aRnd.z * 1.5, .3 + aRnd.w * .9, (aRnd.z - .5) * 1.2) * t - vec3(0., 1.9 * t * t, 0.);
    size = (.03 + aRnd.z * aRnd.z * .08) * step(.001, t); vA = smoothstep(1.3, .5, t) * step(.001, t) * (1. - uStill);`), [age])
  return <points geometry={geo} material={mat} frustumCulled={false} />
}

/** Steam from the Kasato Maru, trailing behind her. */
export function Smoke() {
  const { geo, mat } = useMemo(() => dots(34, 8, { uAge: { value: 0 } }, /* glsl */ `
    float t = fract(uTime * .11 + aRnd.x);
    p = vec3(-.08 - t * 3.6 - t * t * 1.6, 2.3 + t * 1.7 + sin(t * 7. + aRnd.y * 6.) * .16, (aRnd.z - .5) * t * .9);
    size = .1 + t * (.35 + aRnd.w * .3); vA = smoothstep(0., .06, t) * (1. - t) * .85;`), [])
  useFrame(({ gl, size }) => { uDpr.value = (gl.getPixelRatio() * size.height) / 575 })
  return <points geometry={geo} material={mat} frustumCulled={false} />
}

/** The shinkansen crosses Japan, curving past the foot of Fuji. */
export function Train({ cars, material }: { cars: THREE.BufferGeometry[]; material: THREE.Material }) {
  const ref = useRef<THREE.Group>(null!)
  useFrame(() => {
    const run = reducedMotion ? 0.86 : (shared.uTime.value % 12) / 6.5, end = TRACK.half
    ref.current.children.forEach((c, i) => {
      const a = -end - 0.02 + run * (end * 2 + 0.4) - (cars.length - 1 - i) * 0.0605
      const size = smoothstep(end - Math.abs(a), -0.02, 0) * smoothstep(shared.uUnfold.value, 0.75, 0.95) * near(JP + a)
      c.visible = size > 0.01
      if (c.visible) c.matrix.copy(place(JP + a, TRACK.b, 0, size, TRACK.lift))
    })
  })
  return <group ref={ref}>{cars.map((g, i) => <mesh key={i} geometry={g} material={material} matrixAutoUpdate={false} castShadow />)}</group>
}

/** Cars and a bus on Paulista avenue. They turn round in the circle at each end. */
export function Traffic({ cars, material }: { cars: THREE.BufferGeometry[]; material: THREE.Material }) {
  const ref = useRef<THREE.Group>(null!)
  useFrame(() => ref.current.children.forEach((c, i) => {
    const end = 0.44, bend = 0.055, loop = 4 * end + 2 * bend, s = (shared.uTime.value * 0.02 + i * (loop / 8)) % loop
    const first = s < loop / 2, q = first ? s : s - loop / 2, turn = Math.max(0, (q - 2 * end) / bend) * Math.PI
    // Lanes part near the circles to give the turn some room.
    const along = Math.min(q, 2 * end) - end, r = 0.0085 + 0.009 * smoothstep(Math.abs(along), end - 0.07, end), way = first ? 1 : -1
    const a = SP + way * (along + Math.sin(turn) * r), size = near(a) * smoothstep(shared.uUnfold.value, 0.8, 1)
    c.visible = size > 0.01
    if (c.visible) c.matrix.copy(place(a, 0.157 + way * Math.cos(turn) * r, (first ? 0 : Math.PI) + turn, size))
  }))
  return <group ref={ref}>{Array.from({ length: 8 }, (_, i) => <mesh key={i} geometry={cars[[0, 1, 2, 0, 2, 2, 1, 0][i]]} material={material} matrixAutoUpdate={false} castShadow />)}</group>
}

/** People stroll to and fro, pausing before they turn back. Paths keep clear of trees, lanterns and the stream. */
export function Strollers({ people, material }: { people: THREE.BufferGeometry[]; material: THREE.Material }) {
  const ref = useRef<THREE.Group>(null!)
  const paths = useMemo(() => [
    ...Array.from({ length: 10 }, (_, i) => ({ a: SP - 0.38 + i * 0.084, b: i % 2 ? 0.181 : 0.1335, far: 0.05 })),
    ...[-0.46, -0.37, -0.29, 0, 0.09, 0.18, 0.27, 0.37].map((a, i) => ({ a: JP + a, b: (i % 2 ? 0.272 : 0.285), far: 0.036 })),
  ], [])
  useFrame(() => ref.current.children.forEach((c, i) => {
    const { a, b, far } = paths[i], t = (shared.uTime.value / (far * 420) + i * 0.37) % 1
    const leg = t < 0.5 ? smoothstep(t, 0.02, 0.45) : 1 - smoothstep(t, 0.52, 0.95), going = t > 0.02 && t < 0.45 || t > 0.52 && t < 0.95
    const x = a + (leg - 0.5) * 2 * far, step = shared.uTime.value * 7 + i, size = near(x) * smoothstep(shared.uUnfold.value, 0.8, 1) * 0.95
    const face = t < 0.5 ? smoothstep(t, 0, 0.03) : 1 - smoothstep(t, 0.49, 0.53)
    c.visible = size > 0.01
    if (!c.visible) return
    c.matrix.copy(place(x, b, -Math.PI / 2 + face * Math.PI, size, going ? Math.abs(Math.sin(step)) * 0.022 : 0))
    if (going) c.matrix.multiply(sway.makeRotationZ(Math.sin(step) * 0.06))
  }))
  return <group ref={ref}>{paths.map((_, i) => <mesh key={i} geometry={people[i % people.length]} material={material} matrixAutoUpdate={false} castShadow />)}</group>
}
const sway = new THREE.Matrix4()
