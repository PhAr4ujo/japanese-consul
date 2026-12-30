import { use, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import type { BloomEffect } from 'postprocessing'
import { JP, R, SEA, SOUTH, SP, place, rng } from './kit'
import { packedWorld } from './preload'
import type { WorldGeometry } from './geometry'
import { paper, planetMaterial, shared } from './material'
import { sampleSky, sky } from './sky'
import { isDark, reducedMotion, world } from './state'
import { localTime } from '../lib/time'

const { damp, lerp, clamp, euclideanModulo } = THREE.MathUtils

const worldGeometry: Promise<WorldGeometry> = packedWorld.then(async (packed) => {
  if (!packed) return (await import('./geometry')).buildWorld()
  return Object.fromEntries(Object.entries(packed).map(([name, { index, attributes }]) => {
    const g = new THREE.BufferGeometry()
    if (index) g.setIndex(new THREE.BufferAttribute(index.array, index.size))
    for (const [k, a] of Object.entries(attributes)) g.setAttribute(k, new THREE.BufferAttribute(a.array, a.size))
    return [name, g]
  })) as unknown as WorldGeometry
})

const WHITE = new THREE.Color('#ffffff')

/** Runs first each frame: journey angle, local hour, sky, light and camera. */
function Director() {
  const { camera, scene, size } = useThree()
  const sun = useRef<THREE.DirectionalLight>(null!)
  const fill = useRef<THREE.HemisphereLight>(null!)
  const look = useMemo(() => new THREE.Vector3(), [])
  const spHour = useRef(localTime('sp').hour)
  const tick = useRef(0)
  const zoom = useRef(world.zoom)
  const lift = useRef(world.viewLift)

  useEffect(() => {
    const { target } = sun.current
    target.position.set(0, R, 0)
    scene.add(target)
    return () => { scene.remove(target) }
  }, [scene])

  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05)
    if ((tick.current += dt) > 5) { tick.current = 0; spHour.current = localTime('sp').hour }
    if (!world.dragging) world.drag = damp(world.drag, 0, 1.6, dt)
    world.gust = damp(world.gust, 0, 1.5, dt)
    const target = world.scroll + world.drag + world.intro
    world.angle = reducedMotion ? target : damp(world.angle, target, 7, dt)
    world.hour = euclideanModulo(spHour.current + (world.angle / Math.PI) * 12, 24)

    sampleSky(world.hour)
    if (!reducedMotion) shared.uTime.value += dt
    shared.uNight.value = sky.night
    shared.uHaze.value.copy(sky.low)
    sun.current.color.copy(sky.light)
    sun.current.intensity = sky.sun
    fill.current.color.copy(sky.mid).lerp(WHITE, 0.35)
    fill.current.groundColor.copy(sky.low).multiplyScalar(0.6)
    fill.current.intensity = sky.fill
    const side = Math.cos((world.hour / 24) * Math.PI * 2) // -1 at noon
    sun.current.position.set(lerp(-9, 11, clamp((world.hour - 6) / 12, 0, 1)), R + 13 - side, 13)

    // Frame the horizon for any screen shape: wide screens leave room for text on the left.
    const cam = camera as THREE.PerspectiveCamera
    const aspect = size.width / size.height
    const half = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))
    const wide = aspect > 1
    zoom.current = damp(zoom.current, lerp(world.zoom, 1, world.footer), 5, dt)
    lift.current = damp(lift.current, world.viewLift * (1 - world.footer) + world.lift, 9, dt)
    const dist = (wide ? Math.max(25, 38 / (2 * half * aspect)) : 12.5 / (2 * half * aspect)) / zoom.current
    const H = 2 * dist * half
    const cx = wide ? -H * aspect * 0.12 : 0
    const cy = R + H * ((wide ? 0.13 : 0.2) - lift.current)
    const px = reducedMotion ? 0 : world.pointer.x, py = reducedMotion ? 0 : world.pointer.y
    cam.position.x = damp(cam.position.x, cx + px * 0.9, 3, dt)
    cam.position.y = damp(cam.position.y, cy + 3.2 / zoom.current + py * 0.5, 3, dt)
    cam.position.z = dist
    cam.lookAt(look.set(cx + px * 0.25, cy, 0))
    shared.uHazeNear.value = dist + 1
    shared.uHazeFar.value = dist + 22
  }, -2)

  return (
    <>
      <hemisphereLight ref={fill} />
      <directionalLight
        ref={sun} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.03}
        shadow-camera-left={-17} shadow-camera-right={17} shadow-camera-top={14} shadow-camera-bottom={-14}
        shadow-camera-near={1} shadow-camera-far={50}
      />
    </>
  )
}

/** Printed sky with a woodblock gradient (bokashi), stars, a red sun and a pale moon. */
function Sky() {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    depthWrite: false, depthTest: false,
    uniforms: {
      uTop: { value: sky.top }, uMid: { value: sky.mid }, uLow: { value: sky.low },
      uNight: shared.uNight, uTime: shared.uTime, uAspect: { value: 1 }, uSpin: { value: 0 }, uHorizon: { value: 0.4 }, uShade: { value: isDark(world.hour) ? 1 : 0 },
      uSun: { value: new THREE.Vector3() }, uMoon: { value: new THREE.Vector3() },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: /* glsl */ `
      varying vec2 vUv; uniform vec3 uTop, uMid, uLow, uSun, uMoon; uniform float uNight, uTime, uAspect, uSpin, uHorizon, uShade;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){
        float y = (vUv.y - uHorizon) / (1. - uHorizon);
        float grain = n(vUv * vec2(18. * uAspect, 260.)) * .5 + n(vUv * vec2(90. * uAspect, 40.)) * .5;
        y += (grain - .5) * .035;
        vec3 c = mix(uLow, uMid, smoothstep(-.05, .42, y));
        c = mix(c, uTop, smoothstep(.35, 1., y));
        vec2 p = vec2((vUv.x - .5) * uAspect, vUv.y - .5);
        // At dawn and dusk the glow stays near the sun; the sky behind the text keeps its indigo.
        float side = uAspect > 1. ? smoothstep(.12, -.42, p.x) : smoothstep(-.12, .1, p.y);
        c = mix(c, mix(vec3(.045, .075, .22), uTop, .35), side * uShade * .88);
        // Stars turn with the planet.
        vec2 s = p + vec2(0., .9); float cs = cos(uSpin), sn = sin(uSpin); s = mat2(cs, sn, -sn, cs) * s * 34.;
        vec2 id = floor(s); float r = h(id);
        vec2 o = fract(s) - .5 - (vec2(h(id + 3.), h(id + 7.)) - .5) * .7;
        float star = step(.86, r) * smoothstep(.055 + .05 * h(id + 9.), .0, length(o)) * (.65 + .35 * sin(uTime * 1.5 + r * 90.));
        c += star * uNight * smoothstep(.1, .5, y) * vec3(1., .95, .82);
        float px = fwidth(p.x) * 1.2;
        float sd = length(p - uSun.xy);
        vec3 red = mix(vec3(.75, .045, .06), vec3(.86, .13, .07), smoothstep(-uSun.z, uSun.z, p.y - uSun.y));
        c = mix(c, red * (.95 + .1 * grain), smoothstep(uSun.z + px, uSun.z - px, sd));
        float md = length(p - uMoon.xy);
        c += uNight * .16 * exp(-max(md - uMoon.z, 0.) * 9.) * vec3(.9, .9, .75);
        vec3 moon = vec3(.95, .9, .72) * (.92 + .1 * n(p * 26.));
        c = mix(c, moon, smoothstep(uMoon.z + px, uMoon.z - px, md));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }), [])
  useFrame(({ size }) => {
    const u = mat.uniforms, aspect = size.width / size.height, h = world.hour
    u.uAspect.value = aspect
    u.uShade.value = damp(u.uShade.value, isDark(h) ? 1 : 0, 5, 0.016)
    u.uSpin.value = world.angle * 0.35
    const wide = aspect > 1
    const x0 = wide ? 0.02 : -0.5 * aspect, x1 = wide ? 0.5 * aspect + 0.06 : 0.5 * aspect + 0.05
    const arc = (t: number, r: number, v: THREE.Vector3) => v.set(lerp(x0, x1, t), -0.22 + Math.sin(clamp(t, 0, 1) * Math.PI) * (wide ? 0.46 : 0.17), r)
    const day = (h - 6) / 12, night = euclideanModulo(h - 18, 24) / 12
    if (day > -0.08 && day < 1.08) arc(day, wide ? 0.12 : 0.075, u.uSun.value); else u.uSun.value.set(9, 9, 0.1)
    if (night < 1.05) arc(night, wide ? 0.07 : 0.05, u.uMoon.value); else u.uMoon.value.set(9, 9, 0.05)
  }, -1)
  return <mesh material={mat} renderOrder={-10} frustumCulled={false}><planeGeometry args={[2, 2]} /></mesh>
}

function Planet() {
  const group = useRef<THREE.Group>(null!)
  const ship = useRef<THREE.Group>(null!)
  const waves = useRef<THREE.Group>(null!)
  const whale = useRef<THREE.Group>(null!)
  const geo = use(worldGeometry)
  const mats = useMemo(() => ({ paper: paper({ side: THREE.DoubleSide }), planet: planetMaterial() }), [])
  const at = useMemo(() => ({
    ship: place(SEA - 0.03, 0.06, 0.25), whale: place(SOUTH, 0.05),
    waves: [place(SEA - 0.3, 0.02, 0.1, 1.15), place(SEA + 0.2, 0.24, -0.15, 0.5), place(SEA + 0.24, -0.16, 0.1, 0.95), place(SEA - 0.12, 0.3, 0.05, 0.36)],
  }), [])

  useFrame(() => {
    const t = shared.uTime.value
    group.current.rotation.z = world.angle
    ship.current.rotation.set(0, 0, Math.sin(t * 0.9) * 0.05)
    ship.current.position.y = 0.12 + Math.sin(t * 1.1) * 0.08
    waves.current.children.forEach((c, i) => {
      const m = c.children[0]
      m.rotation.z = Math.sin(t * 0.7 + i * 1.7) * 0.07
      m.position.set(Math.sin(t * 0.55 + i) * 0.25, Math.cos(t * 0.7 + i * 1.7) * 0.14 - 0.1, 0)
    })
    whale.current.rotation.z = Math.sin(t * 0.8) * 0.12
    whale.current.position.y = Math.sin(t * 0.6) * 0.3 - 0.1
  })
  return (
    <group ref={group}>
      <mesh geometry={geo.ball} material={mats.planet} receiveShadow />
      {[geo.sp, geo.jp, geo.isles].map((g, i) => <mesh key={i} geometry={g} material={mats.paper} castShadow receiveShadow />)}
      <group matrix={at.ship} matrixAutoUpdate={false}>
        <group ref={ship}><mesh geometry={geo.ship} material={mats.paper} castShadow receiveShadow /></group>
      </group>
      <group ref={waves}>
        {at.waves.map((m, i) => (
          <group key={i} matrix={m} matrixAutoUpdate={false}><mesh geometry={geo.wave} material={mats.paper} castShadow receiveShadow /></group>
        ))}
      </group>
      <group matrix={at.whale} matrixAutoUpdate={false}><group ref={whale}><mesh geometry={geo.whale} material={mats.paper} castShadow /></group></group>
    </group>
  )
}

/** Suyari-gasumi: the flat, round-ended mist bands of Japanese screens. */
function Mist() {
  const ref = useRef<THREE.Group>(null!)
    const bands = useMemo(() => {
    const r = rng(5)
    const bar = (w: number, h: number, x: number, y: number) => {
      const s = new THREE.Shape(), q = h / 2
      s.moveTo(x - w / 2 + q, y - q).lineTo(x + w / 2 - q, y - q).absarc(x + w / 2 - q, y, q, -Math.PI / 2, Math.PI / 2, false)
      s.lineTo(x - w / 2 + q, y + q).absarc(x - w / 2 + q, y, q, Math.PI / 2, Math.PI * 1.5, false)
      return s
    }
    return Array.from({ length: 7 }, (_, i) => {
      const shapes = [bar(5 + r() * 3, 0.5, 0, 0), bar(3 + r() * 3, 0.5, 1.4 + r(), 0.49), bar(2.5 + r() * 2, 0.5, -1.2 - r(), -0.49)]
      return { geo: new THREE.ShapeGeometry(shapes, 10), x: -20 + i * 6.6, y: R + 2.6 + r() * 6, z: -9 + (i % 3) * 2.2, v: 0.12 + r() * 0.16, turn: 5 + r() * 4, mat: new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }) }
    })
  }, [])
  useFrame(({ size }) => {
    const wide = size.width > size.height
    ref.current.children.forEach((c, i) => {
      const b = bands[i]
      c.position.set(euclideanModulo(b.x + shared.uTime.value * b.v - world.angle * b.turn * 2 + 24, 48) - 24, b.y, b.z)
      b.mat.color.copy(sky.low).lerp(WHITE, 0.55 * (1 - sky.night * 0.85))
      // Dissolve before reaching the headline.
      const clear = wide ? THREE.MathUtils.smoothstep(c.position.x, -6, 1) : 1 - THREE.MathUtils.smoothstep(c.position.y, R + 5, R + 7)
      b.mat.opacity = lerp(0.88, 0.34, sky.night) * clear
    })
  })
  return <group ref={ref}>{bands.map((b, i) => <mesh key={i} geometry={b.geo} material={b.mat} />)}</group>
}

/** Paper cranes that keep pace with the traveller and lean towards the cursor. */
function Cranes() {
  const ref = useRef<THREE.Group>(null!)
  const { body, wing, mats } = useMemo(() => {
    const tri = (v: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g }
    const body = tri([
      -0.12, 0, 0.13, 0.4, 0.1, 0, -0.12, 0.2, 0, -0.12, 0, -0.13, -0.12, 0.2, 0, 0.4, 0.1, 0, -0.12, 0, 0.13, -0.12, 0, -0.13, 0.4, 0.1, 0,
      0.3, 0.05, 0.03, 0.95, 0.62, 0, 0.3, 0.14, -0.03, 0.95, 0.62, 0, 0.83, 0.55, 0.02, 1.16, 0.44, 0,
      -0.1, 0.03, 0.04, -0.95, 0.6, 0, -0.1, 0.16, -0.04,
    ])
    const wing = tri([-0.2, 0, 0, 0.36, 0, 0, 0.16, 0.1, 0.62, -0.2, 0, 0, 0.16, 0.1, 0.62, -0.12, 0.1, 0.56, 0.16, 0.1, 0.62, -0.05, 0.02, 1.25, -0.12, 0.1, 0.56])
    const mats = ['#fbfaf6', '#f3b3c0', '#fbfaf6', '#f7c84a', '#fbfaf6', '#c5dfea'].map((color) => new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide, flatShading: true }))
    return { body, wing, mats }
  }, [])
  useFrame((_, dt) => {
    const t = shared.uTime.value + 4
    ref.current.children.forEach((c, i) => {
      const o = i * 1.05
      const x = 3.4 + Math.sin(t * 0.17 + o * 0.6) * 5.5 - (i % 3) * 1.5 + world.pointer.x * 2
      const y = R + 6.3 + Math.sin(t * 0.4 + o * 2) * 0.5 + (i % 3) * 0.75 + world.pointer.y * 0.8
      const dx = x - c.position.x
      c.position.set(damp(c.position.x, x, 1.4, dt), damp(c.position.y, y, 1.4, dt), 2.5 - i * 1.1)
      const dir = Math.cos(t * 0.17 + o * 0.6) >= 0 ? 0 : Math.PI
      c.rotation.y = damp(c.rotation.y, dir + 0.35, 1.6, dt)
      c.rotation.z = clamp(dx * 0.05, -0.2, 0.2)
      const flap = Math.sin(t * (3.6 + (i % 3) * 0.5) + o) * 0.55 - 0.15
      c.children[1].rotation.x = flap
      c.children[2].rotation.x = -flap
    })
  })
  return (
    <group ref={ref}>
      {mats.map((m, i) => (
        <group key={i} position={[4, R + 7, 0]} scale={0.62 + (i % 2) * 0.12}>
          <mesh geometry={body} material={m} castShadow />
          <mesh geometry={wing} material={m} position={[0, 0.12, 0.05]} castShadow />
          <mesh geometry={wing} material={m} position={[0, 0.12, -0.05]} scale={[1, 1, -1]} castShadow />
        </group>
      ))}
    </group>
  )
}

/** Ipê petals over São Paulo, sakura petals over Japan, blown by the cursor. */
function Petals({ count = 120 }) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  const { geo, mat, seeds, tones } = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(0, -0.1).bezierCurveTo(0.1, -0.04, 0.09, 0.07, 0.025, 0.1).lineTo(0, 0.075).lineTo(-0.025, 0.1).bezierCurveTo(-0.09, 0.07, -0.1, -0.04, 0, -0.1)
    const r = rng(77)
    return {
      geo: new THREE.ShapeGeometry(s, 5), mat: new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
      seeds: Array.from({ length: count }, () => ({ x: r() * 30 - 15, y: r() * 11, z: r() * 13 - 3, s: 0.6 + r() * 0.8, v: 0.35 + r() * 0.5, p: r() * 6.28, drift: 0 })),
      tones: ['#ffcf45', '#f3b3c0'].map((c) => new THREE.Color(c)),
    }
  }, [count])
  const tmp = useMemo(() => new THREE.Object3D(), [])
  const color = useMemo(() => new THREE.Color(), [])
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05), t = shared.uTime.value
    const near = (c: number) => Math.max(0, Math.cos(world.angle - c))
    const jp = near(JP), sp = near(SP), amount = clamp(Math.max(jp, sp) * 1.6 - 0.2, 0, 1)
    color.lerpColors(tones[0], tones[1], jp > sp ? 1 : 0)
    mat.color.copy(color).multiplyScalar(lerp(1, 0.6, sky.night))
    seeds.forEach((p, i) => {
      p.drift += dt * world.gust * (0.6 + p.s)
      const y = euclideanModulo(p.y - t * p.v, 11)
      tmp.position.set(euclideanModulo(p.x + t * 0.45 + p.drift + Math.sin(t * p.v + p.p) * 0.6 + 15, 30) - 15, R - 0.5 + y, p.z)
      tmp.rotation.set(t * p.v * 2 + p.p, t * p.v + p.p, t * 0.7)
      tmp.scale.setScalar(i / count < amount ? p.s : 0)
      tmp.updateMatrix()
      ref.current.setMatrixAt(i, tmp.matrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[geo, mat, count]} frustumCulled={false} />
}

/** Hanabi: clicking the sky opens a firework by night and a flower of petals by day. */
function Hanabi() {
  const N = 130, POOL = 6
  const ref = useRef<THREE.Points>(null!)
  const next = useRef(0)
  const { camera } = useThree()
  const { geo, mat } = useMemo(() => {
    const r = rng(12), n = N * POOL, dir = new Float32Array(n * 3), tint = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      const u = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - u * u), ring = i % 3 === 0 ? 0.55 : 1
      dir.set([q * Math.cos(a) * ring, u * ring, q * Math.sin(a) * ring], i * 3)
      tint[i] = i % 3 === 0 ? 1 : 0
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    geo.setAttribute('aDir', new THREE.BufferAttribute(dir, 3))
    geo.setAttribute('aTint', new THREE.BufferAttribute(tint, 1))
    geo.setAttribute('aSlot', new THREE.BufferAttribute(Float32Array.from({ length: n }, (_, i) => Math.floor(i / N)), 1))
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uFrom: { value: Array.from({ length: POOL }, () => new THREE.Vector4(0, 0, 0, 9)) }, uDpr: { value: 1 }, uNight: shared.uNight },
      vertexShader: /* glsl */ `
        attribute vec3 aDir; attribute float aTint, aSlot; uniform vec4 uFrom[${POOL}]; uniform float uDpr, uNight; varying float vA; varying vec3 vC;
        void main(){ vec4 f = uFrom[int(aSlot)]; float t = f.w, e = 1. - exp(-t * 2.6);
          vec3 p = f.xyz + aDir * e * 2.5 + vec3(0., -.42 * t * t, 0.);
          vA = smoothstep(2.1, .7, t) * step(.001, t);
          float k = mod(aSlot, 3.);
          vec3 a = k < 1. ? vec3(1., .72, .2) : k < 2. ? vec3(1., .45, .58) : vec3(.55, .82, 1.);
          vC = mix(a, vec3(1., .96, .86), aTint) * mix(1., 1.7, uNight);
          vec4 mv = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
          gl_PointSize = uDpr * (150. / -mv.z) * mix(1., .4, smoothstep(.4, 2., t)) * (vA > 0. ? 1. : 0.); }`,
      fragmentShader: `varying float vA; varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; gl_FragColor = vec4(vC, vA);
        #include <colorspace_fragment>
      }`,
    })
    return { geo, mat }
  }, [])
  useFrame(({ gl }, dt) => {
    const slots = mat.uniforms.uFrom.value as THREE.Vector4[]
    mat.uniforms.uDpr.value = gl.getPixelRatio()
    for (const s of slots) s.w += Math.min(dt, 0.05)
    for (const b of world.bursts.splice(0)) {
      const ray = new THREE.Vector3(b.x, b.y, 0.5).unproject(camera).sub(camera.position).normalize()
      const p = camera.position.clone().addScaledVector(ray, -camera.position.z / ray.z)
      slots[next.current++ % POOL].set(p.x, p.y, 0, 0.002)
    }
  })
  return <points ref={ref} geometry={geo} material={mat} frustumCulled={false} />
}

/** Slow device: draw fewer pixels rather than fewer frames. Drops in steps and never climbs back, to avoid flicker. */
function Pace() {
  const setDpr = useThree((s) => s.setDpr)
  const m = useRef({ n: 0, time: 0, dpr: 0 })
  useFrame(({ gl }, dt) => {
    const s = m.current
    if (dt > 0.25) return // Coming back from another tab or section.
    s.n++
    s.time += dt
    if (s.time < 1.5) return
    const slow = s.time / s.n > 1 / 38
    s.dpr ||= gl.getPixelRatio()
    if (slow && s.dpr > 0.8) setDpr((s.dpr = Math.max(0.8, s.dpr * 0.8)))
    s.n = s.time = 0
  })
  return null
}

export function Scene({ onReady }: { onReady: () => void }) {
  const bloom = useRef<BloomEffect>(null!)
  useEffect(() => { const id = requestAnimationFrame(() => requestAnimationFrame(onReady)); return () => cancelAnimationFrame(id) }, [onReady])
  useFrame(() => { if (bloom.current) bloom.current.intensity = sky.night * 0.75 })
  return (
    <>
      <Director />
      <Pace />
      <Sky />
      <Planet />
      <Mist />
      <Cranes />
      <Petals />
      <Hanabi />
      <EffectComposer multisampling={4}>
        <Bloom ref={bloom} mipmapBlur luminanceThreshold={0.72} luminanceSmoothing={0.2} intensity={0} radius={0.6} />
      </EffectComposer>
    </>
  )
}
