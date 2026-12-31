import * as THREE from 'three'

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

type Opt = { at?: [number, number, number]; rot?: [number, number, number]; scale?: [number, number, number]; glow?: number; sway?: number; soft?: number }
export type LeafKind = 'bloom' | 'leaf' | 'blade'
type Leaf = { kind: LeafKind; p: THREE.Vector3; n: THREE.Vector3; c: THREE.Color; size: number; base: THREE.Vector4 }

/** Phones get lighter models: fewer facets on the largest shapes and fewer, slightly larger leaves. */
export const detail = { lite: false }

type Part = { g: THREE.BufferGeometry; color: THREE.Color; m: THREE.Matrix4; glow: number; sway: number; soft: number; base: THREE.Vector4 }
const NOWHERE = new THREE.Vector4(0, 0, 0, 0), CUBE = new THREE.BoxGeometry(1, 1, 1)

/** Collects coloured shapes into one geometry, so a whole region is a single draw call. Shapes are only referenced until build() writes them out once. */
export class Kit {
  private parts: Part[] = []
  private leaves: Leaf[] = []

  /** One blossom, leaf or tuft; thousands are drawn as copies of a single shape. */
  leaf(kind: LeafKind, p: THREE.Vector3, n: THREE.Vector3, c: THREE.Color, size: number) {
    this.leaves.push({ kind, p, n, c, size, base: new THREE.Vector4() })
  }

  add(geo: THREE.BufferGeometry, color: string, { at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], glow = 0, sway = 0, soft = 0 }: Opt = {}) {
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale))
    this.parts.push({ g: geo, color: new THREE.Color(color), m, glow, sway, soft, base: NOWHERE })
    return this
  }
  box(w: number, h: number, d: number, color: string, o: Opt = {}) {
    const [x, y, z] = o.at ?? [0, 0, 0]
    const [i, j, k] = o.scale ?? [1, 1, 1]
    return this.add(CUBE, color, { ...o, at: [x, y + h / 2, z], scale: [w * i, h * j, d * k] })
  }
  /** Beam between two points. */
  beam(p: [number, number, number], q: [number, number, number], r: number, color: string, glow = 0) {
    const a = new THREE.Vector3(...p), b = new THREE.Vector3(...q)
    const g = new THREE.CylinderGeometry(r, r, a.distanceTo(b), 6)
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()))
    const m = a.add(b).multiplyScalar(0.5)
    return this.add(g, color, { at: [m.x, m.y, m.z], glow })
  }
  /** Stands a model somewhere. aBase keeps its foot and a random delay; negative means it swells up instead of hinging. */
  put(other: Kit, m: THREE.Matrix4, hinge = true) {
    const foot = new THREE.Vector3().setFromMatrixPosition(m)
    const seed = 0.05 + 0.95 * Math.abs((Math.sin(foot.x * 12.9 + foot.y * 78.2 + foot.z * 37.7) * 4375.85) % 1)
    const base = new THREE.Vector4(foot.x, foot.y, foot.z, hinge ? seed : -seed)
    for (const p of other.parts) this.parts.push({ ...p, m: m.clone().multiply(p.m), base })
    const s = m.getMaxScaleOnAxis()
    for (const l of other.leaves) this.leaves.push({
      kind: l.kind, c: l.c, size: l.size * s, p: l.p.clone().applyMatrix4(m), n: l.n.clone().transformDirection(m),
      base,
    })
    return this
  }
  buildLeaves(kind: LeafKind, shape: { p: number[]; c: number[] }) {
    // Shuffled, so that drawing only the first part thins every tree evenly on small screens.
    const r = rng(404), all = this.leaves.filter((l) => l.kind === kind).map((l) => ({ l, o: r() })).sort((a, b) => a.o - b.o).map((x) => x.l)
    if (detail.lite) all.length = Math.round(all.length * 0.55)
    const g = new THREE.InstancedBufferGeometry(), n = all.length
    g.setAttribute('position', new THREE.Float32BufferAttribute(shape.p, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(shape.c, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(shape.p.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3))
    const each = (name: string, size: number, f: (l: Leaf) => number[]) => g.setAttribute(name, new THREE.InstancedBufferAttribute(Float32Array.from(all.flatMap(f)), size))
    each('aAt', 3, (l) => l.p.toArray())
    each('aN', 3, (l) => l.n.toArray())
    each('aCol', 3, (l) => l.c.toArray())
    each('aSize', 2, (l) => [l.size, r() * 6.283])
    each('aBase', 4, (l) => l.base.toArray())
    g.instanceCount = n
    return g
  }
  build() {
    let n = 0
    for (const { g } of this.parts) n += g.index ? g.index.count : g.attributes.position.count
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), base = new Float32Array(n * 4)
    const glow = new Float32Array(n), sway = new Float32Array(n), soft = new Float32Array(n), nm = new THREE.Matrix3()
    let o = 0
    for (const part of this.parts) {
      const { g, m: { elements: e }, color, base: f } = part, index = g.index?.array, P = g.attributes.position.array, N = g.attributes.normal?.array, C = g.attributes.color?.array
      const count = index ? index.length : P.length / 3, k = nm.getNormalMatrix(part.m).elements
      glow.fill(part.glow, o, o + count); sway.fill(part.sway, o, o + count); soft.fill(part.soft, o, o + count)
      for (let i = 0; i < count; i++) {
        const s = (index ? index[i] : i) * 3, d = (o + i) * 3, b = (o + i) * 4, x = P[s], y = P[s + 1], z = P[s + 2]
        pos[d] = e[0] * x + e[4] * y + e[8] * z + e[12]
        pos[d + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]
        pos[d + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]
        if (N) {
          const u = N[s], v = N[s + 1], w = N[s + 2], a = k[0] * u + k[3] * v + k[6] * w, c = k[1] * u + k[4] * v + k[7] * w, h = k[2] * u + k[5] * v + k[8] * w, l = Math.sqrt(a * a + c * c + h * h) || 1
          nor[d] = a / l; nor[d + 1] = c / l; nor[d + 2] = h / l
        } else if (i % 3 === 2) {
          // No normals of its own: one flat normal for the whole facet.
          const q = d - 6, r = d - 3, ax = pos[d] - pos[r], ay = pos[d + 1] - pos[r + 1], az = pos[d + 2] - pos[r + 2], bx = pos[q] - pos[r], by = pos[q + 1] - pos[r + 1], bz = pos[q + 2] - pos[r + 2]
          const a = ay * bz - az * by, c = az * bx - ax * bz, h = ax * by - ay * bx, l = Math.sqrt(a * a + c * c + h * h) || 1
          for (let j = q; j <= d; j += 3) { nor[j] = a / l; nor[j + 1] = c / l; nor[j + 2] = h / l }
        }
        if (C) { col[d] = C[s]; col[d + 1] = C[s + 1]; col[d + 2] = C[s + 2] } else { col[d] = color.r; col[d + 1] = color.g; col[d + 2] = color.b }
        base[b] = f.x; base[b + 1] = f.y; base[b + 2] = f.z; base[b + 3] = f.w
      }
      o += count
    }
    const out = new THREE.BufferGeometry()
    for (const [name, array, size] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['aGlow', glow, 1], ['aSway', sway, 1], ['aSoft', soft, 1], ['aBase', base, 4]] as const) out.setAttribute(name, new THREE.BufferAttribute(array, size))
    return out
  }
}
