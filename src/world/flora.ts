import * as THREE from 'three'
import { Kit, detail, rng } from './kit'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const UP = V(0, 1, 0)

/** One tapering piece of trunk or branch. */
function limb(k: Kit, a: THREE.Vector3, b: THREE.Vector3, r1: number, r2: number, color: string) {
  const g = new THREE.CylinderGeometry(r2, r1, a.distanceTo(b) * 1.06, detail.lite ? 4 : 6, 1, true)
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize()))
  const m = a.clone().add(b).multiplyScalar(0.5)
  k.add(g, color, { at: [m.x, m.y, m.z], soft: 1 })
}

type Species = {
  bark: string; core: string; low: string; high: string; kind: 'bloom' | 'leaf'
  size: number; per: number; limbs: number; spread: number; trunk: number; puff: number; flat: number; bend: number
}
const species = {
  sakura: { bark: '#4d3530', core: '#b8607c', low: '#e07f9f', high: '#fff0f2', kind: 'bloom', size: 0.09, per: 84, limbs: 5, spread: 1.25, trunk: 0.66, puff: 0.3, flat: 0.7, bend: 0.3 },
  ipe: { bark: '#5d4738', core: '#a96c0c', low: '#e0920f', high: '#ffe56a', kind: 'bloom', size: 0.094, per: 80, limbs: 5, spread: 1.05, trunk: 0.76, puff: 0.3, flat: 0.8, bend: 0.2 },
  green: { bark: '#4b3b30', core: '#275540', low: '#2f6b48', high: '#8fbf62', kind: 'leaf', size: 0.13, per: 84, limbs: 5, spread: 1.05, trunk: 0.68, puff: 0.32, flat: 0.82, bend: 0.2 },
  matsu: { bark: '#59403a', core: '#1f4a3f', low: '#245646', high: '#5f9a68', kind: 'leaf', size: 0.1, per: 60, limbs: 5, spread: 1.35, trunk: 0.85, puff: 0.36, flat: 0.32, bend: 0.75 },
} satisfies Record<string, Species>

/** A tree grown from a trunk: branches fork, and each tip carries a cloud of separate blossoms or leaves. */
export function tree(kind: keyof typeof species, seed: number, size = 1) {
  const s: Species = species[kind], r = rng(seed * 97 + 13), k = new Kit()
  const low = new THREE.Color(s.low), high = new THREE.Color(s.high)
  const cloud = (c: THREE.Vector3, rad: number) => {
    k.add(new THREE.IcosahedronGeometry(rad * 0.6, detail.lite ? 0 : 1), s.core, { at: [c.x, c.y, c.z], scale: [1, s.flat, 1], sway: 0.6, soft: 1 })
    const all = Math.round(s.per * 1.3)
    for (let i = 0; i < all; i++) {
      const inner = i >= s.per // a darker second layer hides the core
      const u = r() * 1.95 - 0.97, a = r() * 6.283, q = Math.sqrt(Math.max(0, 1 - u * u)), d = V(Math.cos(a) * q, u, Math.sin(a) * q)
      const reach = rad * (inner ? 0.7 : 0.88 + r() * 0.24)
      const n = d.clone().add(V(r() - 0.5, r() - 0.3, r() - 0.5).multiplyScalar(0.55)).normalize()
      k.leaf(s.kind, V(c.x + d.x * reach, c.y + d.y * reach * s.flat, c.z + d.z * reach), n,
        inner ? low.clone().lerp(new THREE.Color(s.core), 0.55) : low.clone().lerp(high, THREE.MathUtils.clamp(0.42 + d.y * 0.42 + (r() - 0.5) * 0.45, 0, 1)), s.size * (inner ? 1.5 : 0.75 + r() * 0.5))
    }
  }
  const grow = (from: THREE.Vector3, dir: THREE.Vector3, len: number, rad: number, depth: number) => {
    let p = from.clone(), d = dir.clone()
    for (let i = 0; i < 3; i++) {
      d.add(V(r() - 0.5, 0.05, r() - 0.5).multiplyScalar(s.bend)).normalize()
      const q = p.clone().addScaledVector(d, len / 3)
      limb(k, p, q, rad * (1 - i * 0.16), rad * (0.84 - i * 0.16), s.bark)
      p = q
    }
    if (!depth) { cloud(p, s.puff * (0.85 + r() * 0.35)); return }
    const turn = r() * 6.28
    for (let i = 0; i < s.limbs; i++) {
      const a = turn + (i / s.limbs) * 6.283 + (r() - 0.5) * 0.5
      grow(p, V(Math.cos(a) * s.spread, 0.62 + r() * 0.35, Math.sin(a) * s.spread).normalize(), 0.4 + r() * 0.2, rad * 0.52, depth - 1)
    }
    cloud(p.clone().add(V((r() - 0.5) * 0.2, 0.46 + r() * 0.1, (r() - 0.5) * 0.2)), s.puff * 1.05)
  }
  // Roots flare into the ground.
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + r(); limb(k, V(Math.cos(a) * 0.15, -0.02, Math.sin(a) * 0.15), V(0, 0.2, 0), 0.02, 0.05, s.bark) }
  grow(V(), V((r() - 0.5) * 0.3, 1, (r() - 0.5) * 0.3).normalize(), s.trunk, 0.09, 1)
  return new Kit().put(k, new THREE.Matrix4().makeScale(size, size, size))
}

/** Shidare-zakura: a weeping cherry whose blossoms hang in strands. */
export function weeping(seed: number, size = 1) {
  const r = rng(seed), k = new Kit(), low = new THREE.Color('#df7f9f'), high = new THREE.Color('#ffe3ea')
  let p = V()
  for (const q of [V(0.08, 0.5, 0), V(-0.04, 1, 0.05), V(0.06, 1.5, 0)]) { limb(k, p, q, 0.11 - p.y * 0.04, 0.11 - q.y * 0.04, '#4d3530'); p = q }
  for (let i = 0; i < 34; i++) {
    const a = i * 2.4 + r() * 0.3, out = 0.3 + r() * 0.72, top = 1.75 + r() * 0.3 - out * 0.25
    const tip = V(Math.cos(a) * out, top, Math.sin(a) * out)
    limb(k, p, tip, 0.025, 0.01, '#4d3530')
    const len = 0.55 + r() * 0.85, n = Math.floor(len / 0.055)
    for (let j = 0; j < n; j++) {
      const t = j / n, bow = 1 + Math.sin(t * 1.6) * 0.16
      k.leaf('bloom', V(tip.x * bow + (r() - 0.5) * 0.07, top - t * len, tip.z * bow + (r() - 0.5) * 0.07), V(Math.cos(a), 0.4, Math.sin(a)).normalize(),
        low.clone().lerp(high, 1 - t * 0.8 + (r() - 0.5) * 0.3), 0.075 * (1 - t * 0.35))
    }
  }
  for (let i = 0; i < 260; i++) {
    const a = r() * 6.283, q = Math.sqrt(r()) * 0.95, n = V(Math.cos(a) * q * 0.6, 1, Math.sin(a) * q * 0.6).normalize()
    k.leaf('bloom', V(Math.cos(a) * q, 2.06 - q * q * 0.42 + (r() - 0.5) * 0.2, Math.sin(a) * q), n, low.clone().lerp(high, 0.5 + r() * 0.5), 0.085)
  }
  return new Kit().put(k, new THREE.Matrix4().makeScale(size, size, size))
}

/** Sugi: a cedar in jagged drooping tiers, like cut paper. */
export function cedar(h: number, seed = 1) {
  const r = rng(seed * 31 + 7), k = new Kit(), tiers = 6, tones = ['#1f4d45', '#265a4d', '#2e6856', '#37765f', '#438467', '#549372']
  limb(k, V(), V(0, h * 0.4, 0), 0.07, 0.045, '#4d3a30')
  for (let i = 0; i < tiers; i++) {
    const n = 11, rad = (0.44 - i * 0.062) * (0.85 + h * 0.15), y = h * (0.2 + i * 0.125), top = V(0, y + h * 0.24, 0), pos: number[] = [], turn = r() * 6
    const at = (j: number) => { const a = turn + (j / (n * 2)) * 6.283, tip = j % 2 === 0; const q = rad * (tip ? 1 + r() * 0.1 : 0.62); return V(Math.cos(a) * q, y + (tip ? -0.05 : 0.05), Math.sin(a) * q) }
    const ring = Array.from({ length: n * 2 }, (_, j) => at(j))
    ring.forEach((p, j) => { const q = ring[(j + 1) % ring.length]; pos.push(top.x, top.y, top.z, q.x, q.y, q.z, p.x, p.y, p.z) })
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    k.add(g, tones[i], { sway: 0.25 })
  }
  return k
}

/** Palm with feathered fronds. */
export function palm(seed: number, h: number) {
  const r = rng(seed), k = new Kit(), lean = V((r() - 0.5) * 0.35, 0, (r() - 0.5) * 0.35)
  const at = (t: number) => V(lean.x * t * t, h * t, lean.z * t * t)
  for (let i = 0; i < 6; i++) limb(k, at(i / 6), at((i + 1) / 6), 0.062 - i * 0.004, 0.05 - i * 0.004, i % 2 ? '#a68a6a' : '#957757')
  const top = at(1), pos: [number[], number[]] = [[], []]
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * 6.283 + r() * 0.3, d = V(Math.cos(a), 0, Math.sin(a)), side = V(-d.z, 0, d.x), len = 0.62 + r() * 0.16, rise = 0.35 + r() * 0.35
    const rib = (t: number) => top.clone().addScaledVector(d, t * len).add(V(0, rise * t - (rise + 0.42) * t * t, 0))
    for (let j = 0; j < 10; j++) {
      const t = j / 10, p = rib(t), q = rib(t + 0.1), w = 0.17 * Math.sin((t * 0.85 + 0.12) * Math.PI)
      for (const s of [-1, 1]) { const e = p.clone().lerp(q, 1.6).addScaledVector(side, w * s).add(V(0, -w * 0.45, 0)); pos[i % 2].push(p.x, p.y, p.z, q.x, q.y, q.z, e.x, e.y, e.z) }
    }
  }
  pos.forEach((v, i) => k.add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)), i ? '#3c7f4c' : '#62a35a', { sway: 0.6 }))
  return k
}

/** Shapes that are repeated thousands of times. Each lies on the xy plane and faces +z. */
export const leafShapes = {
  bloom() {
    const p: number[] = [], c: number[] = []
    for (let i = 0; i < 5; i++) {
      const at = (o: number, l: number, z: number) => { const a = (i / 5) * 6.283 + o; return [Math.cos(a) * l, Math.sin(a) * l, z] }
      const m = [0, 0, 0], l = at(-0.5, 0.72, 0.16), t = at(0, 1, 0.3), r = at(0.5, 0.72, 0.16)
      p.push(...m, ...l, ...t, ...m, ...t, ...r)
      for (const edge of [0, 1, 1, 0, 1, 1]) c.push(...(edge ? [1, 1, 1] : [0.82, 0.5, 0.5]))
    }
    return { p, c }
  },
  leaf() {
    const p: number[] = [], c: number[] = []
    for (let i = 0; i < 3; i++) {
      const at = (o: number, l: number, z: number) => { const a = i * 2.1 + o; return [Math.cos(a) * l, Math.sin(a) * l, z] }
      const m = [0, 0, 0], l = at(-0.42, 0.55, 0.12), t = at(0, 1, 0.05), r = at(0.42, 0.55, 0.12)
      p.push(...m, ...l, ...t, ...m, ...t, ...r)
      c.push(...[0.75, 0.9, 1, 0.75, 1, 1.1].flatMap((v) => [v, v, v]))
    }
    return { p, c }
  },
  blade() {
    const p: number[] = [], c: number[] = []
    for (const [a, h, lean] of [[0.3, 1, 0.25], [2.4, 0.75, 0.4], [4.4, 0.85, 0.3]]) {
      const x = Math.cos(a), y = Math.sin(a)
      p.push(-y * 0.1, x * 0.1, 0, y * 0.1, -x * 0.1, 0, x * lean, y * lean, h)
      c.push(0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 1.15, 1.15, 1.15)
    }
    return { p, c }
  },
}
