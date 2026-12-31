import { use, useCallback, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import type { BloomEffect } from 'postprocessing'
import { JP, R, SEA, SOUTH, SP, place, rng } from './kit'
import { Petals } from './flight'
import { Hanabi, flash } from './hanabi'
import { Smoke, Spray, Strollers, Traffic, Train } from './sea'
import { lite, packedWorld } from './preload'
import type { WorldGeometry } from './geometry'
import { paper, planetMaterial, shadowOf, shared } from './material'
import { Ink } from './ink'
import { sampleSky, sky } from './sky'
import { isDark, reducedMotion, world } from './state'
import { localTime } from '../lib/time'

const { damp, lerp, clamp, euclideanModulo } = THREE.MathUtils

const worldGeometry: Promise<WorldGeometry> = packedWorld.then(async (packed) => {
  if (!packed) return (await import('./geometry')).buildWorld(lite)
  return Object.fromEntries(Object.entries(packed).map(([name, { index, attributes }]) => {
    const g = attributes.aAt ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry()
    if (index) g.setIndex(new THREE.BufferAttribute(index.array, index.size))
    for (const [k, a] of Object.entries(attributes)) g.setAttribute(k, a.copies ? new THREE.InstancedBufferAttribute(a.array, a.size) : new THREE.BufferAttribute(a.array, a.size))
    if (g instanceof THREE.InstancedBufferGeometry) g.instanceCount = attributes.aAt.array.length / 3
    return [name, g]
  })) as unknown as WorldGeometry
})

const WHITE = new THREE.Color('#ffffff')

/** Runs first each frame: journey angle, local hour, sky, light and camera. */
function Director() {
  const { camera, scene, size, gl } = useThree()
  const sun = useRef<THREE.DirectionalLight>(null!)
  const fill = useRef<THREE.HemisphereLight>(null!)
  const look = useMemo(() => new THREE.Vector3(), [])
  const ray = useMemo(() => new THREE.Vector3(), [])
  const spHour = useRef(localTime('sp').hour)
  const tick = useRef(0)
  const before = useRef(world.angle)
  const placed = useRef(false)
  const beat = useRef(0)
  const zoom = useRef(world.zoom)
  const lift = useRef(world.viewLift)

  useEffect(() => {
    const { target } = sun.current
    target.position.set(0, R, 0)
    scene.add(target)
    return () => { scene.remove(target) }
  }, [scene])

  useEffect(() => { gl.shadowMap.autoUpdate = false; return () => { gl.shadowMap.autoUpdate = true } }, [gl])

  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05)
    if ((tick.current += dt) > 5) { tick.current = 0; spHour.current = localTime('sp').hour }
    world.gust = damp(world.gust, 0, 1.5, dt)
    if (!world.dragging) world.drag = damp(world.drag, 0, 1.6, dt)
    const target = world.scroll + world.drag + world.intro
    world.angle = reducedMotion ? target : damp(world.angle, target, 7, dt)
    world.speed = damp(world.speed, clamp((world.angle - before.current) / Math.max(dt, 0.001), -4, 4), 5, dt)
    before.current = world.angle
    world.stir = damp(world.stir, 0, 1.8, dt)
    world.hour = euclideanModulo(spHour.current + (world.angle / Math.PI) * 12, 24)

    sampleSky(world.hour)
    if (!reducedMotion) shared.uTime.value += dt
    shared.uNight.value = sky.night
    shared.uHaze.value.copy(sky.low)
    sun.current.color.copy(sky.light)
    sun.current.intensity = sky.sun
    fill.current.color.copy(sky.mid).lerp(WHITE, 0.35)
    fill.current.groundColor.copy(sky.low).multiplyScalar(0.6)
    // Shadows are the heaviest pass: at rest, every other frame is enough, and every fourth on phones.
    beat.current = (beat.current + 1) % (lite ? 4 : 2)
    if (!beat.current || Math.abs(world.speed) > 0.02 || world.unfold < 1) gl.shadowMap.needsUpdate = true
    shared.uAngle.value = world.angle
    shared.uUnfold.value = world.unfold
    shared.uStill.value = reducedMotion ? 1 : 0
    shared.uLight.value.copy(sky.light).lerp(WHITE, 0.35).multiplyScalar(lerp(1, 0.62, sky.night))
    flash.level = damp(flash.level, 0, 4, dt)
    fill.current.intensity = sky.fill + flash.level * 1.6
    const side = Math.cos((world.hour / 24) * Math.PI * 2) // -1 at noon
    sun.current.position.set(lerp(-9, 11, clamp((world.hour - 6) / 12, 0, 1)), R + 13 - side, 13)

    // Frame the horizon for any screen shape: wide screens leave room for text on the left.
    const cam = camera as THREE.PerspectiveCamera
    const aspect = size.width / size.height
    const half = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))
    const wide = aspect > 1
    zoom.current = damp(zoom.current, lerp(world.zoom, 1, world.footer), 5, dt)
    lift.current = damp(lift.current, world.viewLift * (wide ? 1 : 0.15) * (1 - world.footer) + world.lift, 9, dt)
    const dist = (wide ? Math.max(25, 38 / (2 * half * aspect)) : 12.5 / (2 * half * aspect)) / zoom.current
      // Pull back for the opening shot, and a little whenever the planet turns fast.
      + world.dive * (wide ? 46 : 34) + (reducedMotion ? 0 : Math.min(Math.abs(world.speed) * 2.4, 4.5))
    const H = 2 * dist * half
    const cx = wide ? -H * aspect * lerp(0.12, 0.19, world.dive) : 0
    const cy = lerp(R + H * ((wide ? 0.13 : 0.2) - lift.current), 0, world.dive)
    const calm = reducedMotion ? 0 : 1, px = world.pointer.x * calm, py = world.pointer.y * calm
    const ease = world.dive > 0.001 ? 9 : 3, x = cx + px * 0.9, y = cy + 3.2 / zoom.current + py * 0.5
    cam.position.x = placed.current ? damp(cam.position.x, x, ease, dt) : x
    const tilt = world.dive * 0.95
    const high = y + Math.sin(tilt) * dist
    cam.position.y = placed.current ? damp(cam.position.y, high, ease, dt) : high
    placed.current = true
    cam.position.z = Math.cos(tilt) * dist
    cam.lookAt(look.set(cx + px * 0.25, cy, 0))
    if (!reducedMotion) cam.rotateZ(clamp(world.speed * 0.03, -0.06, 0.06))
    cam.updateMatrixWorld()
    ray.set(world.pointer.x, world.pointer.y, 0.5).unproject(cam).sub(cam.position)
    ray.multiplyScalar((2 - cam.position.z) / ray.z).add(cam.position)
    shared.uCursor.value.set(ray.x, ray.y, 2, reducedMotion ? 0 : world.stir)
    shared.uWide.value = wide ? 1 : 0
    shared.uHazeNear.value = dist + 1
    shared.uHazeFar.value = dist + 22
  }, -2)

  return (
    <>
      <hemisphereLight ref={fill} />
      <directionalLight
        ref={sun} castShadow shadow-mapSize={lite ? [1024, 1024] : [2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.03}
        shadow-camera-left={-17} shadow-camera-right={17} shadow-camera-top={14} shadow-camera-bottom={-14}
        shadow-camera-near={1} shadow-camera-far={50}
      />
    </>
  )
}

/** Printed sky with a woodblock gradient (bokashi), stars, a red sun and a pale moon. */
function Sky() {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    depthWrite: false,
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
  // Drawn after the solid things, so the pixels they cover are never painted twice.
  return <mesh material={mat} renderOrder={2} frustumCulled={false}><planeGeometry args={[2, 2]} /></mesh>
}

const wavePeriod = 7.5

function Planet() {
  const group = useRef<THREE.Group>(null!)
  const ship = useRef<THREE.Group>(null!)
  const waves = useRef<THREE.Group>(null!)
  const whale = useRef<THREE.Group>(null!)
  const sides = useRef<(THREE.Group | null)[]>([])
  const shown = useRef(0)
  const geo = use(worldGeometry)
  useMemo(() => { shared.uLeaf.value = lite ? 1.3 : 1 }, [])
  const mats = useMemo(() => ({ paper: paper({ side: THREE.DoubleSide }), shadow: shadowOf(), planet: planetMaterial(), tree: paper({ side: THREE.DoubleSide }, undefined, 'tree'), grass: paper({ side: THREE.DoubleSide }, undefined, 'grass'), leafShadow: shadowOf(undefined, true) }), [])
  const breakers = useMemo(() => Array.from({ length: 4 }, () => {
    const uCurl = { value: 0 }, uAge = { value: 9 }
    return { uCurl, uAge, mat: paper({ side: THREE.DoubleSide }, uCurl), shadow: shadowOf(uCurl) }
  }), [])
  const at = useMemo(() => ({
    ship: place(SEA - 0.03, 0.06, 0.25), whale: place(SOUTH, 0.05),
    waves: [place(SEA - 0.3, 0.02, 0.1, 1.15), place(SEA + 0.2, 0.24, -0.15, 0.5), place(SEA + 0.24, -0.16, 0.1, 0.95), place(SEA - 0.12, 0.3, 0.05, 0.36)],
  }), [])

  useFrame(() => {
    const t = shared.uTime.value
    group.current.rotation.z = world.angle
    // The far side is folded flat behind the horizon: skip it. The first frames draw everything once, so nothing has to load mid-journey.
    shown.current++
    sides.current.forEach((g, i) => { g!.visible = shown.current < 4 || Math.cos(world.angle - (i ? JP : SP)) > (reducedMotion ? -0.6 : -0.22) })
    // The ship climbs each swell bow first.
    ship.current.rotation.set(Math.sin(t * 0.8) * 0.05, 0, Math.sin(t * 1.1) * 0.1)
    ship.current.position.set(Math.sin(t * 0.35) * 0.35, 0.14 + Math.sin(t * 1.1 - 0.9) * 0.2, 0)
    waves.current.children.forEach((c, i) => {
      const turn = (t / wavePeriod + i * 0.29) % 1, w = turn * Math.PI * 2, m = c.children[0]
      // Rise, lean over, break, sink back.
      m.position.set(Math.sin(w - 0.6) * 0.55, Math.sin(w) * 0.3 - 0.2, 0)
      m.scale.set(1, 0.9 + Math.sin(w) * 0.16, 1)
      breakers[i].uCurl.value = 0.12 + Math.sin(w - 1.1) * 0.34
      breakers[i].uAge.value = ((turn - 0.34 + 1) % 1) * wavePeriod
    })
    whale.current.rotation.z = Math.sin(t * 0.8) * 0.12
    whale.current.rotation.x = Math.max(0, Math.sin(t * 0.55)) * 0.7
    whale.current.position.y = Math.sin(t * 0.55) * 0.75 - 0.3
  })
  return (
    <group ref={group}>
      <mesh geometry={geo.ball} material={mats.planet} renderOrder={1} receiveShadow />
      <mesh geometry={geo.isles} material={mats.paper} customDepthMaterial={mats.shadow} castShadow receiveShadow />
      {[[geo.sp, geo.spBloom, geo.spLeaf, geo.spBlade], [geo.jp, geo.jpBloom, geo.jpLeaf, geo.jpBlade]].map(([land, bloom, leaf, blade], i) => (
        <group key={i} ref={(g) => { sides.current[i] = g }}>
          <mesh geometry={land} material={mats.paper} customDepthMaterial={mats.shadow} castShadow receiveShadow />
          {[bloom, leaf].map((g, j) => <mesh key={j} geometry={g} material={mats.tree} customDepthMaterial={mats.leafShadow} castShadow receiveShadow frustumCulled={false} />)}
          <mesh geometry={blade} material={mats.grass} receiveShadow frustumCulled={false} />
        </group>
      ))}
      <Traffic cars={[geo.auto, geo.bus, geo.taxi]} material={mats.paper} />
      <Strollers people={[geo.folk0, geo.folk1, geo.folk2, geo.folk3, geo.folk4]} material={mats.paper} />
      <group matrix={at.ship} matrixAutoUpdate={false}>
        <group ref={ship}><mesh geometry={geo.ship} material={mats.paper} castShadow receiveShadow /><Smoke /></group>
      </group>
      <group ref={waves}>
        {at.waves.map((m, i) => (
          <group key={i} matrix={m} matrixAutoUpdate={false}>
            <group><mesh geometry={geo.wave} material={breakers[i].mat} customDepthMaterial={breakers[i].shadow} castShadow receiveShadow /><Spray age={breakers[i].uAge} /></group>
          </group>
        ))}
      </group>
      <group matrix={at.whale} matrixAutoUpdate={false}><group ref={whale}><mesh geometry={geo.whale} material={mats.paper} castShadow /></group></group>
      <Train cars={[geo.tail, geo.car, geo.car, geo.car, geo.car, geo.nose]} material={mats.paper} />
    </group>
  )
}

/** Mist is solid along its upper edge and dissolves downwards. */
function fade(g: THREE.BufferGeometry) {
  const p = g.attributes.position, c = new Float32Array(p.count * 4)
  for (let i = 0; i < p.count; i++) c.set([1, 1, 1, clamp(0.5 + p.getY(i) * 0.75, 0.12, 1)], i * 4)
  return g.setAttribute('color', new THREE.BufferAttribute(c, 4))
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
      return { geo: fade(new THREE.ShapeGeometry(shapes, 10)), x: -20 + i * 6.6, y: R + 2.6 + r() * 6, z: -9 + (i % 3) * 2.2, v: 0.12 + r() * 0.16, turn: 5 + r() * 4, mat: new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, vertexColors: true }) }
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

/** A few large origami cranes, folded with real creases. They glide more than they flap, and stay clear of the text. */
function Cranes() {
  const ref = useRef<THREE.Group>(null!)
  const { body, wing, mats } = useMemo(() => {
    const tri = (...v: number[][]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3)); g.computeVertexNormals(); return g }
    const back = [0, 0.24, 0], keel = [0, -0.06, 0], chest = [0.36, 0.08, 0], rump = [-0.36, 0.08, 0], l = [0, 0.05, 0.16], r = [0, 0.05, -0.16]
    const n1 = [0.3, 0.1, 0.05], n2 = [0.3, 0.1, -0.05], bend = [0.86, 0.66, 0.045], bend2 = [0.86, 0.66, -0.045], crest = [0.84, 0.72, 0], nape = [0.26, 0.2, 0], beak = [1.12, 0.5, 0], jaw = [0.9, 0.54, 0.025], jaw2 = [0.9, 0.54, -0.025]
    const t1 = [-0.3, 0.1, 0.05], t2 = [-0.3, 0.1, -0.05], tail = [-0.98, 0.72, 0], root = [-0.24, 0.2, 0]
    const body = tri(back, l, chest, back, chest, r, back, rump, l, back, r, rump, keel, chest, l, keel, r, chest, keel, l, rump, keel, rump, r,
      nape, n1, bend, nape, bend, crest, nape, crest, bend2, nape, bend2, n2, n1, n2, bend2, n1, bend2, bend, crest, bend, beak, crest, beak, bend2, bend, jaw, beak, jaw2, bend2, beak, jaw, jaw2, beak, bend, bend2, jaw2, bend, jaw2, jaw, root, tail, t1, root, t2, tail, t1, tail, t2)
    // Wing in two panels with a crease along the leading third.
    const a0 = [0.34, 0, 0], b0 = [0.06, 0.035, 0], c0 = [-0.32, 0, 0], a1 = [0.24, 0.03, 0.62], b1 = [0.02, 0.09, 0.66], c1 = [-0.26, 0.02, 0.56], tip = [-0.12, 0.02, 1.32]
    const wing = tri(a0, a1, b0, b0, a1, b1, b0, b1, c0, c0, b1, c1, a1, tip, b1, b1, tip, c1)
    const mats = ['#fdfbf6', '#fdfbf6', '#ee9fb0', '#f7c84a'].map((color) => new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide, flatShading: true }))
    return { body, wing, mats }
  }, [])
  useFrame(({ size }, dt) => {
    const t = shared.uTime.value + 4, wide = size.width > size.height
    ref.current.children.forEach((c, i) => {
      const o = i * 1.7, turn = t * 0.13 + i * (wide ? 1.571 : Math.PI)
      const near = 1 / world.zoom, x = wide ? (6.2 + Math.sin(turn) * 4.4) * near + world.pointer.x : Math.sin(turn) * 3.4 * near
      const y = R + (wide ? 4.6 : 2.9) * near + Math.sin(t * 0.33 + o * 2) * 0.12 + (wide ? [0, 2, 1, 3][i] * 1.15 : i * 0.8) * near + world.pointer.y * 0.6
      const dx = x - c.position.x
      c.scale.setScalar((0.8 + (i % 2) * 0.14) * near ** 0.75)
      c.visible = wide || i < 2
      c.position.set(damp(c.position.x, x, 1.4, dt), damp(c.position.y, y, 1.4, dt), 2.2 - i * 1.4 * near)
      c.rotation.y = damp(c.rotation.y, (Math.cos(turn) >= 0 ? 0 : Math.PI) + 0.45, 1.3, dt)
      c.rotation.z = clamp(dx * 0.05, -0.2, 0.2) + Math.sin(t * 0.5 + o) * 0.06
      c.rotation.x = Math.sin(t * 0.4 + o) * 0.12
      // A few beats, then a glide.
      const beat = THREE.MathUtils.smoothstep(Math.sin(t * 0.55 + o * 2.1), -0.2, 0.5), flap = -0.28 + Math.sin(t * 4.4 + o) * 0.5 * beat
      c.children[1].rotation.x = flap
      c.children[2].rotation.x = -flap
    })
  })
  return (
    <group ref={ref}>
      {mats.map((m, i) => (
        <group key={i} position={[6, R + 7, 0]} scale={0.8 + (i % 2) * 0.14}>
          <mesh geometry={body} material={m} />
          <mesh geometry={wing} material={m} position={[0, 0.17, 0.03]} />
          <mesh geometry={wing} material={m} position={[0, 0.17, -0.03]} scale={[1, 1, -1]} />
        </group>
      ))}
    </group>
  )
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

/** Lets the graphics driver build every shader in the background before the first frame, so the page stays responsive. */
async function prepare(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
  // Same kind of target the effects draw to: shaders built for the screen itself would have to be built again.
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), depth = new THREE.Scene()
  scene.traverse((o) => { if (o instanceof THREE.Mesh && o.customDepthMaterial) depth.add(new THREE.Mesh(o.geometry, o.customDepthMaterial)) })
  gl.setRenderTarget(target)
  const jobs = [gl.compileAsync(scene, camera), gl.compileAsync(depth, camera)]
  gl.setRenderTarget(null)
  await Promise.race([Promise.all(jobs), new Promise((done) => setTimeout(done, 5000))]).catch(() => {})
  target.dispose()
}

export function Scene({ go, onPrepared, onReady }: { go: boolean; onPrepared: () => void; onReady: () => void }) {
  const { gl, scene, camera } = useThree()
  useEffect(() => { let on = true; prepare(gl, scene, camera).then(() => on && onPrepared()); return () => { on = false } }, [gl, scene, camera, onPrepared])
  const bloom = useRef<BloomEffect>(null)
  const ink = useMemo(() => new Ink(), [])
  const small = useThree((s) => Math.min(s.size.width, s.size.height) < 600)
  // The first frames can stall while the graphics card prepares the scene. Wait for a few smooth ones, so nobody misses the opening.
  useEffect(() => {
    if (!go) return
    let id = 0, last = performance.now(), calm = 0
    const start = last
    const step = (now: number) => {
      calm = now - last < 90 ? calm + 1 : 0
      last = now
      if (calm >= 4 || now - start > 6000) onReady()
      else id = requestAnimationFrame(step)
    }
    id = requestAnimationFrame(step)
    return () => cancelAnimationFrame(id)
  }, [go, onReady])
  // The glow costs a dozen passes. By day it adds nothing, so its passes are skipped.
  const glow = useCallback((e: BloomEffect | null) => {
    bloom.current = e
    if (!e) return
    const update = e.update.bind(e)
    e.update = (...args) => { if (e.intensity > 0.004) update(...args) }
  }, [])
  useFrame(() => { if (bloom.current) bloom.current.intensity = sky.night * 0.75 })
  return (
    <>
      <Director />
      <Pace />
      <Sky />
      <Planet />
      <Mist />
      <Cranes />
      <Petals count={small ? 130 : 300} />
      <Hanabi />
      <EffectComposer multisampling={lite ? 2 : 4}>
        <primitive object={ink} />
        <Bloom ref={glow} mipmapBlur levels={lite ? 5 : 8} luminanceThreshold={0.72} luminanceSmoothing={0.2} intensity={0} radius={0.6} />
      </EffectComposer>
    </>
  )
}
