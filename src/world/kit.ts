import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export const R = 16
export const SP = 0
export const SEA = Math.PI / 2
export const JP = Math.PI
export const SOUTH = Math.PI * 1.5

/** Deterministic random, so the world is the same on every visit. */
export function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** 0 at the centre of a land mass, 1 at its coast. Mirrored in GLSL in material.ts. */
export function landDistance(a: number, b: number, centre: number) {
  let da = a - centre
  da = Math.atan2(Math.sin(da), Math.cos(da))
  return Math.hypot(da / 0.66, b / 0.5) + 0.05 * Math.sin(da * 19) + 0.04 * Math.sin(b * 27 + da * 9)
}
export const LIFT = 0.32
export function groundHeight(a: number, b: number) {
  const d = Math.min(landDistance(a, b, SP), landDistance(a, b, JP))
  return R + LIFT * (1 - THREE.MathUtils.smoothstep(d, 0.93, 1))
}

/** Matrix that stands something on the planet: a = along the journey, b = towards the viewer. */
export function place(a: number, b: number, yaw = 0, scale = 1, lift = 0) {
  const n = new THREE.Vector3(Math.sin(a) * Math.cos(b), Math.cos(a) * Math.cos(b), Math.sin(b))
  const x = new THREE.Vector3(Math.cos(a), -Math.sin(a), 0)
  const z = new THREE.Vector3().crossVectors(x, n)
  const m = new THREE.Matrix4().makeBasis(x, n, z)
  m.setPosition(n.multiplyScalar(groundHeight(a, b) + lift))
  return m.multiply(new THREE.Matrix4().makeRotationY(yaw)).scale(new THREE.Vector3(scale, scale, scale))
}

type Opt = { at?: [number, number, number]; rot?: [number, number, number]; scale?: [number, number, number]; glow?: number; sway?: number }

/** Collects coloured shapes into one geometry, so a whole region is a single draw call. */
export class Kit {
  private parts: THREE.BufferGeometry[] = []

  add(geo: THREE.BufferGeometry, color: string, { at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], glow = 0, sway = 0 }: Opt = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone()
    g.applyMatrix4(new THREE.Matrix4().compose(
      new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale)))
    const n = g.attributes.position.count
    if (!g.attributes.color) {
      const c = new THREE.Color(color)
      const arr = new Float32Array(n * 3)
      for (let i = 0; i < n; i++) c.toArray(arr, i * 3)
      g.setAttribute('color', new THREE.BufferAttribute(arr, 3))
    }
    g.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(n).fill(glow), 1))
    g.setAttribute('aSway', new THREE.BufferAttribute(new Float32Array(n).fill(sway), 1))
    g.deleteAttribute('uv')
    if (!g.attributes.normal) g.computeVertexNormals()
    this.parts.push(g)
    return this
  }
  box(w: number, h: number, d: number, color: string, o: Opt = {}) {
    const [x, y, z] = o.at ?? [0, 0, 0]
    return this.add(new THREE.BoxGeometry(w, h, d), color, { ...o, at: [x, y + h / 2, z] })
  }
  /** Beam between two points. */
  beam(p: [number, number, number], q: [number, number, number], r: number, color: string, glow = 0) {
    const a = new THREE.Vector3(...p), b = new THREE.Vector3(...q)
    const g = new THREE.CylinderGeometry(r, r, a.distanceTo(b), 6)
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()))
    const m = a.add(b).multiplyScalar(0.5)
    return this.add(g, color, { at: [m.x, m.y, m.z], glow })
  }
  put(other: Kit, m: THREE.Matrix4) {
    for (const p of other.parts) this.parts.push(p.clone().applyMatrix4(m))
    return this
  }
  build() {
    return mergeGeometries(this.parts)!
  }
}
