import * as THREE from 'three'
import { JP, Kit, SEA, SOUTH, SP, place, rng } from './kit'

const RED = '#c8322f', WHITE = '#f4f1ea', GLASS = '#33517c', LAMP = '#ffd58a', DARK = '#26304a', WOOD = '#6d4a35'

const ico = (r: number, d = 1) => new THREE.IcosahedronGeometry(r, d)
const cyl = (a: number, b: number, h: number, s = 8) => new THREE.CylinderGeometry(a, b, h, s)

/* ---------- Trees ---------- */

function tree(seed: number, tones: string[], size = 1) {
  const r = rng(seed), k = new Kit()
  k.add(cyl(0.05, 0.1, 0.9, 6), WOOD, { at: [0, 0.45, 0], rot: [0, 0, (r() - 0.5) * 0.2] })
  const n = 5 + Math.floor(r() * 2)
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2 + r()
    const d = i === 0 ? 0 : 0.36
    k.add(ico(0.36 + r() * 0.14), tones[i % tones.length], {
      at: [Math.cos(t) * d, 1.05 + r() * 0.3 + (i === 0 ? 0.25 : 0), Math.sin(t) * d], scale: [1, 0.8, 1], sway: 0.6,
    })
  }
  const out = new Kit()
  return out.put(k, new THREE.Matrix4().makeScale(size, size, size))
}
const ipe = (s: number, z = 1) => tree(s, ['#f6bf26', '#ffd34f', '#eaa91b'], z)
const sakura = (s: number, z = 1) => tree(s, ['#f4b6c4', '#fbd3da', '#eb9db0'], z)
const green = (s: number, z = 1) => tree(s, ['#3f7d4d', '#5a9a58', '#2f6b4b'], z)

function pine(h: number) {
  const k = new Kit().add(cyl(0.05, 0.08, h * 0.4, 6), WOOD, { at: [0, h * 0.2, 0] })
  for (let i = 0; i < 3; i++)
    k.add(new THREE.ConeGeometry(0.42 - i * 0.1, h * 0.4, 7), ['#2c6152', '#357062', '#437f6c'][i], { at: [0, h * (0.42 + i * 0.22), 0], sway: 0.3 })
  return k
}

function palm(seed: number, h: number) {
  const r = rng(seed), k = new Kit().add(cyl(0.04, 0.07, h, 6), '#a68a6a', { at: [0, h / 2, 0] })
  for (let i = 0; i < 7; i++) {
    const t = (i / 7) * Math.PI * 2 + r()
    const leaf = new THREE.PlaneGeometry(0.62, 0.15, 3, 1)
    const p = leaf.attributes.position
    for (let j = 0; j < p.count; j++) p.setY(j, p.getY(j) * (1 - Math.abs(p.getX(j)) * 1.4))
    for (let j = 0; j < p.count; j++) p.setZ(j, -Math.pow(p.getX(j) + 0.31, 2) * 0.9)
    leaf.rotateX(-Math.PI / 2).translate(0.31, 0, 0).rotateY(t)
    k.add(leaf, i % 2 ? '#3f7d4d' : '#5a9a58', { at: [0, h, 0], sway: 0.6 })
  }
  return k
}

/* ---------- São Paulo ---------- */

function windows(k: Kit, w: number, h: number, d: number, r: () => number, base = 0) {
  const pane = new THREE.PlaneGeometry(0.13, 0.17)
  const rows = Math.floor(h / 0.34)
  const face = (width: number, at: (u: number, y: number) => [number, number, number], ry: number) => {
    const cols = Math.max(1, Math.floor(width / 0.24))
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++) {
        const lit = r() > 0.42
        k.add(pane, lit ? '#e8b968' : GLASS, { at: at((j - (cols - 1) / 2) * 0.24, base + 0.26 + i * 0.34), rot: [0, ry, 0], glow: lit ? 0.9 : 0 })
      }
  }
  face(w, (u, y) => [u, y, d / 2 + 0.008], 0)
  face(d, (u, y) => [w / 2 + 0.008, y, -u], Math.PI / 2)
  face(d, (u, y) => [-w / 2 - 0.008, y, u], -Math.PI / 2)
}

function tower(seed: number, w: number, h: number, d: number, color: string) {
  const r = rng(seed), k = new Kit().box(w, h, d, color)
  windows(k, w, h, d, r)
  k.box(w * 0.5, 0.22, d * 0.5, color, { at: [0, h, 0] })
  if (r() > 0.45) k.add(cyl(0.015, 0.03, 0.9, 5), DARK, { at: [0, h + 0.6, 0] })
  return k
}

/** Two red porticoes holding up a glass box, with the free span underneath. */
function masp() {
  const k = new Kit()
  for (const z of [-0.55, 0.55]) {
    k.box(4.1, 0.26, 0.24, RED, { at: [0, 1.95, z] })
    for (const x of [-1.93, 1.93]) k.box(0.24, 1.95, 0.24, RED, { at: [x, 0, z] })
  }
  k.box(3.5, 0.85, 1.5, '#dfe6e6', { at: [0, 0.92, 0] })
  for (let i = 0; i < 14; i++) k.box(0.19, 0.6, 1.53, i % 3 ? GLASS : '#e8b968', { at: [-1.56 + i * 0.24, 1.05, 0], glow: i % 3 ? 0.12 : 0.9 })
  k.box(4.6, 0.08, 2.1, '#d9d2c4')
  return k
}

/** The stepped white crown of the Altino Arantes tower. */
function altinoArantes() {
  const k = new Kit(), r = rng(9)
  const steps: [number, number][] = [[1.35, 2.6], [1.0, 1.0], [0.68, 0.7], [0.38, 0.5]]
  let y = 0
  for (const [w, h] of steps) {
    k.box(w, h, w, WHITE, { at: [0, y, 0] })
    if (w > 0.5) windows(k, w, h, w, r, y)
    y += h
  }
  k.add(cyl(0.02, 0.04, 1.1, 5), DARK, { at: [0, y + 0.55, 0] })
  k.add(ico(0.07, 0), '#ff6b5e', { at: [0, y + 1.1, 0], glow: 1 })
  return k
}

/** Copan: one long wave of concrete with horizontal brise-soleil. */
function copan() {
  const k = new Kit()
  const wave = (depth: number) => {
    const s = new THREE.Shape(), n = 26, L = 3.4
    const f = (t: number) => Math.sin(t * Math.PI * 2) * 0.42
    for (let i = 0; i <= n; i++) s[i ? 'lineTo' : 'moveTo']((i / n - 0.5) * L, f(i / n) + depth)
    for (let i = n; i >= 0; i--) s.lineTo((i / n - 0.5) * L, f(i / n) - depth)
    return s
  }
  const slab = (d: number, h: number) => new THREE.ExtrudeGeometry(wave(d), { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2)
  for (let i = 0; i < 11; i++) {
    k.add(slab(0.3, 0.18), i % 4 === 1 ? '#e8b968' : '#6b7f9e', { at: [0, i * 0.27, 0], glow: i % 4 === 1 ? 0.6 : 0.05 })
    k.add(slab(0.4, 0.08), '#ece6da', { at: [0, i * 0.27 + 0.19, 0] })
  }
  return k
}

/** Octávio Frias bridge: the X mast with yellow stays. */
function bridge() {
  const k = new Kit()
  const top = 3.7
  k.beam([-0.75, 0, 0], [0.5, top, 0], 0.1, '#dcdcd6').beam([0.75, 0, 0], [-0.5, top, 0], 0.1, '#dcdcd6')
  k.box(5, 0.1, 0.5, '#9aa3ad', { at: [0, 0.75, 0.35] }).box(5, 0.1, 0.5, '#9aa3ad', { at: [0, 0.95, -0.35] })
  for (let i = 0; i < 9; i++) {
    const y = 1.9 + i * 0.2, x = 0.6 + i * 0.22
    k.beam([-0.45 + (3.6 - y) * 0.12, y, 0], [-x, 0.85, 0.35], 0.014, '#f2bd2c', 0.25)
    k.beam([0.45 - (3.6 - y) * 0.12, y, 0], [x, 1.05, -0.35], 0.014, '#f2bd2c', 0.25)
  }
  return k
}

/** Vermilion gate. In São Paulo it stands in Liberdade; in Japan, in the sea. */
function torii(s = 1) {
  const k = new Kit()
  for (const x of [-0.8, 0.8]) {
    k.add(cyl(0.085, 0.11, 2, 10), RED, { at: [x, 1, 0], rot: [0, 0, x > 0 ? 0.04 : -0.04] })
    k.add(cyl(0.14, 0.15, 0.2, 10), DARK, { at: [x * 1.04, 0.1, 0] })
  }
  k.box(2.0, 0.12, 0.12, RED, { at: [0, 1.45, 0] }).box(0.16, 0.36, 0.1, RED, { at: [0, 1.55, 0] })
  const beam = (w: number, h: number, up: number) => {
    const g = new THREE.BoxGeometry(w, h, 0.22, 10, 1, 1), p = g.attributes.position
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.pow(Math.abs(p.getX(i)) / (w / 2), 2.4) * up)
    return g
  }
  k.add(beam(2.5, 0.16, 0.14), RED, { at: [0, 1.97, 0] }).add(beam(2.72, 0.1, 0.18), DARK, { at: [0, 2.1, 0] })
  return new Kit().put(k, new THREE.Matrix4().makeScale(s, s, s))
}

/** Lily-of-the-valley street lamp, the symbol of Liberdade. */
function suzuran() {
  const k = new Kit().add(cyl(0.025, 0.04, 1.5, 6), RED, { at: [0, 0.75, 0] })
  k.box(0.62, 0.035, 0.035, RED, { at: [0, 1.44, 0] })
  for (const x of [-0.29, 0, 0.29]) k.add(ico(0.1), '#fff1cf', { at: [x, x ? 1.34 : 1.56, 0], glow: 1 })
  return k
}

export function buildSaoPaulo() {
  const k = new Kit(), r = rng(42)
  const tones = ['#e9e4d8', '#cfd8dd', '#e3c9b4', '#b9c7d4', '#f1ead9', '#d6b7a5']
  // Skyline, two rows deep, lower towards the coast.
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 13; i++) {
      const a = -0.5 + i * 0.083 + (row % 2) * 0.04 + (r() - 0.5) * 0.02
      const b = -0.13 - row * 0.085
      if (row === 0 && (Math.abs(a - 0.21) < 0.12 || Math.abs(a + 0.17) < 0.055)) continue
      const h = (1.3 + r() * 2.5) * (1 - Math.abs(a) * 0.85)
      k.put(tower(row * 40 + i, 0.6 + r() * 0.35, h, 0.6 + r() * 0.25, tones[Math.floor(r() * tones.length)]), place(SP + a, b, (r() - 0.5) * 0.3))
    }
  k.put(altinoArantes(), place(SP - 0.17, -0.12))
  k.put(copan(), place(SP + 0.21, -0.1, -0.15, 0.95))
  k.put(masp(), place(SP + 0.03, 0.07, -0.06))
  k.put(bridge(), place(SP + 0.45, 0.02, -0.25, 0.8))
  k.put(torii(0.72), place(SP - 0.33, 0.12, 0.35))
  for (let i = 0; i < 4; i++) k.put(suzuran(), place(SP - 0.41 + i * 0.055, 0.2 - (i % 2) * 0.1, 0.3))
  // Avenue trees.
  for (let i = 0; i < 17; i++) {
    const a = -0.47 + i * 0.058
    if (Math.abs(a + 0.33) < 0.06) continue
    const kind = i % 3
    k.put(kind === 1 ? green(i, 0.8) : ipe(i, 0.72 + r() * 0.4), place(SP + a, 0.17 + r() * 0.09, r() * 6))
  }
  for (let i = 0; i < 9; i++) k.put(palm(i, 1.1 + r() * 0.5), place(SP - 0.4 + i * 0.1 + r() * 0.04, 0.31 + r() * 0.05, r() * 6))
  for (let i = 0; i < 7; i++) k.put(ipe(60 + i, 0.6), place(SP - 0.45 + i * 0.15, -0.045, r() * 6))
  return k.build()
}

/* ---------- Japan ---------- */

function fuji() {
  const seg = 40, rings = 16, H = 5.9, B = 5.8
  const v = (i: number, j: number) => {
    const t = j / rings, a = (i / seg) * Math.PI * 2
    const ridge = 1 + (0.05 * Math.sin(a * 9) + 0.035 * Math.sin(a * 17 + 1)) * (1 - t * 0.6)
    const rad = (0.6 + (B - 0.6) * Math.pow(1 - t, 1.75)) * ridge
    return new THREE.Vector3(Math.cos(a) * rad, t * H + (j === rings ? Math.sin(a * 5) * 0.08 : 0), Math.sin(a) * rad)
  }
  const pos: number[] = [], col: number[] = []
  const low = new THREE.Color('#6f93b4'), high = new THREE.Color('#2c5688'), snow = new THREE.Color('#fbfaf6')
  const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
    const m = a.clone().add(b).add(c).divideScalar(3), t = m.y / H, ang = Math.atan2(m.z, m.x)
    const line = 0.62 + 0.09 * Math.sin(ang * 9) + 0.05 * Math.sin(ang * 21)
    const color = t > line ? snow : low.clone().lerp(high, Math.min(1, t / 0.55))
    for (const p of [a, b, c]) { pos.push(p.x, p.y, p.z); col.push(color.r, color.g, color.b) }
  }
  for (let j = 0; j < rings; j++)
    for (let i = 0; i < seg; i++) {
      const a = v(i, j), b = v(i + 1, j), c = v(i + 1, j + 1), d = v(i, j + 1)
      tri(a, d, b); tri(b, d, c)
    }
  const peak = new THREE.Vector3(0, H - 0.25, 0)
  for (let i = 0; i < seg; i++) tri(v(i, rings), peak, v(i + 1, rings))
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.computeVertexNormals()
  return g
}

/** Square hipped roof whose corners sweep upward. */
function roof(half: number, h: number, lift: number, top = 0.2) {
  const n = 8, edge: THREE.Vector3[] = [], crown: THREE.Vector3[] = []
  for (let s = 0; s < 4; s++)
    for (let i = 0; i < n; i++) {
      const u = (i / n) * 2 - 1, y = Math.pow(Math.abs(u), 3) * lift
      const q = new THREE.Vector3(u, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), (s * Math.PI) / 2)
      edge.push(new THREE.Vector3(q.x * half, y, q.z * half))
      crown.push(new THREE.Vector3(q.x * half * top, h, q.z * half * top))
    }
  const pos: number[] = []
  const tri = (...p: THREE.Vector3[]) => p.forEach((x) => pos.push(x.x, x.y, x.z))
  const down = new THREE.Vector3(0, -0.07, 0), N = edge.length, cap = new THREE.Vector3(0, h, 0), under = new THREE.Vector3(0, 0.05, 0)
  for (let i = 0; i < N; i++) {
    const a = edge[i], b = edge[(i + 1) % N], c = crown[(i + 1) % N], d = crown[i]
    const m1 = a.clone().lerp(d, 0.5).add(new THREE.Vector3(0, -h * 0.12, 0)), m2 = b.clone().lerp(c, 0.5).add(new THREE.Vector3(0, -h * 0.12, 0))
    tri(a, b, m2); tri(a, m2, m1); tri(m1, m2, c); tri(m1, c, d); tri(d, c, cap)
    const a2 = a.clone().add(down), b2 = b.clone().add(down)
    tri(a2, b2, b); tri(a2, b, a); tri(b2, a2, under)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.computeVertexNormals()
  return g
}

function pagoda() {
  const k = new Kit().box(2.3, 0.22, 2.3, '#bcb5a8')
  let y = 0.22
  for (let i = 0; i < 5; i++) {
    const w = 1.35 - i * 0.16
    k.box(w, 0.52, w, WHITE, { at: [0, y, 0] })
    for (const x of [-1, -0.33, 0.33, 1]) k.box(0.07, 0.52, w + 0.05, RED, { at: [(x * w) / 2, y, 0] }).box(w + 0.05, 0.52, 0.07, RED, { at: [0, y, (x * w) / 2] })
    k.box(0.24, 0.3, w + 0.03, LAMP, { at: [0, y + 0.06, 0], glow: 1 })
    k.box(w + 0.35, 0.05, w + 0.35, RED, { at: [0, y + 0.02, 0] })
    k.add(roof(w * 0.5 + 0.55, 0.4, 0.2, 0.42), DARK, { at: [0, y + 0.52, 0] })
    y += 0.86
  }
  k.add(cyl(0.03, 0.05, 1.3, 6), '#c69a45', { at: [0, y + 0.55, 0] })
  for (let i = 0; i < 5; i++) k.add(new THREE.TorusGeometry(0.12 - i * 0.012, 0.02, 5, 12), '#c69a45', { at: [0, y + 0.35 + i * 0.13, 0], rot: [Math.PI / 2, 0, 0] })
  return k
}

function house(seed: number) {
  const r = rng(seed), k = new Kit(), w = 0.9 + r() * 0.3
  k.box(w, 0.42, 0.7, '#efe6d4')
  k.box(0.24, 0.26, 0.72, LAMP, { at: [-0.16, 0.06, 0], glow: 1 }).box(0.05, 0.42, 0.74, WOOD, { at: [0.14, 0, 0] })
  return k.add(roof(0.56, 0.46, 0.1, 0.3), r() > 0.4 ? '#3d4a66' : '#6d5b4c', { at: [0, 0.42, 0], scale: [1.25, 1, 1] })
}

function toro() {
  return new Kit().box(0.3, 0.1, 0.3, '#a9a79f').box(0.1, 0.42, 0.1, '#bdbab0', { at: [0, 0.1, 0] })
    .box(0.24, 0.05, 0.24, '#a9a79f', { at: [0, 0.52, 0] }).box(0.17, 0.17, 0.17, LAMP, { at: [0, 0.57, 0], glow: 1 })
    .add(roof(0.22, 0.14, 0.05, 0.15), '#a9a79f', { at: [0, 0.76, 0] })
}

/** Arched vermilion garden bridge. */
function taikobashi() {
  const k = new Kit(), n = 9
  const p = (i: number, z: number, y = 0): [number, number, number] => {
    const t = (i / n) * 2 - 1
    return [t * 1.1, 0.7 * (1 - t * t) + y, z]
  }
  for (let i = 0; i < n; i++) {
    const [x, y] = p(i + 0.5, 0)
    k.add(new THREE.BoxGeometry(0.27, 0.06, 0.6), '#d8523f', { at: [x, y, 0], rot: [0, 0, -Math.atan((0.7 * 2 * (((i + 0.5) / n) * 2 - 1)) / 1.1)] })
    for (const z of [-0.3, 0.3]) k.beam(p(i, z, 0.32), p(i + 1, z, 0.32), 0.025, RED)
  }
  for (let i = 0; i <= n; i += 1.5) for (const z of [-0.3, 0.3]) k.beam(p(i, z, 0), p(i, z, 0.38), 0.028, RED)
  return k
}

export function buildJapan() {
  const k = new Kit(), r = rng(7)
  k.add(fuji(), '#fff')
  const mountain = new Kit().put(k, place(JP + 0.02, -0.27))
  mountain.put(pagoda(), place(JP + 0.27, 0.03, 0.5, 0.86))
  mountain.put(torii(1.05), place(JP - 0.52, 0.46, 0.35, 1, -0.35))
  mountain.put(taikobashi(), place(JP - 0.1, 0.24, 0.3, 0.9))
  for (let i = 0; i < 7; i++) mountain.put(house(i), place(JP - 0.36 + i * 0.066, 0.05 + r() * 0.07, (r() - 0.5) * 1.2))
  for (let i = 0; i < 6; i++) mountain.put(toro(), place(JP + 0.1 + i * 0.05, 0.22 + (i % 2) * 0.05, 0.4))
  for (let i = 0; i < 24; i++) {
    const a = -0.5 + (i / 23) * 1.0 + r() * 0.03, b = i % 2 ? 0.13 + r() * 0.07 : 0.29 + r() * 0.07
    if (Math.abs(a - 0.27) < 0.07 && b < 0.2) continue
    if (Math.abs(a + 0.1) < 0.09 && b > 0.2) continue
    mountain.put(sakura(i + 100, 0.72 + r() * 0.42), place(JP + a, b, r() * 6))
  }
  for (let i = 0; i < 26; i++) mountain.put(pine(0.9 + r() * 0.6), place(JP - 0.52 + i * 0.041, -0.05 - r() * 0.12, r() * 6))
  return mountain.build()
}

/* ---------- Oceans ---------- */

export function buildShip() {
  const k = new Kit()
  const hull = new THREE.Shape()
  hull.moveTo(-2.5, 0.75).lineTo(-2.25, -0.25).lineTo(2.1, -0.25).quadraticCurveTo(2.5, 0.2, 2.75, 0.95).lineTo(1.7, 0.72).lineTo(-1.8, 0.66).closePath()
  const layer = (d: number, color: string, y = 0, s = 1) =>
    k.add(new THREE.ExtrudeGeometry(hull, { depth: d, bevelEnabled: false }), color, { at: [0, y, -d / 2], scale: [s, 1, 1] })
  layer(0.85, '#2b2f42')
  k.box(4.3, 0.14, 0.88, RED, { at: [-0.1, -0.24, 0] }).box(4.5, 0.05, 0.9, WHITE, { at: [-0.05, 0.6, 0] })
  k.box(2.1, 0.32, 0.62, WHITE, { at: [-0.1, 0.68, 0] }).box(1.3, 0.26, 0.5, '#efe3cc', { at: [0.05, 1.0, 0] })
  for (let i = 0; i < 7; i++) k.box(0.13, 0.12, 0.65, LAMP, { at: [-0.95 + i * 0.28, 0.78, 0], glow: 1 })
  k.add(cyl(0.2, 0.22, 1, 14), '#d9a441', { at: [0, 1.7, 0], rot: [0, 0, 0.08] }).add(cyl(0.21, 0.21, 0.24, 14), '#2b2f42', { at: [-0.04, 2.12, 0], rot: [0, 0, 0.08] })
  for (const x of [-1.6, 1.55]) k.add(cyl(0.025, 0.045, 2.4, 6), WOOD, { at: [x, 1.8, 0], rot: [0, 0, 0.05] })
  k.beam([-1.66, 2.95, 0], [1.49, 2.95, 0], 0.008, DARK).beam([1.49, 2.95, 0], [2.7, 0.95, 0], 0.008, DARK).beam([-1.66, 2.95, 0], [-2.45, 0.75, 0], 0.008, DARK)
  // Signal flags between the masts.
  const flags = [RED, '#f2bd2c', '#2f66ad', WHITE, '#f3b3c0', '#3f7d4d']
  for (let i = 0; i < 12; i++) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.09, 0, 0, 0.09, 0, 0, 0, -0.24, 0], 3))
    k.add(g, flags[i % 6], { at: [-1.45 + i * 0.255, 2.94, 0], sway: 0.5 })
  }
  return k.build()
}

/** A curling wave as three sheets of cut paper, after Hokusai. */
export function buildWave() {
  const k = new Kit()
  const body = (s: number) => {
    const w = new THREE.Shape()
    w.moveTo(-4.2 * s, -1).bezierCurveTo(-2.6 * s, 0.1, -1.6 * s, 0.7 * s, -0.8 * s, 2.0 * s)
    w.bezierCurveTo(-0.3 * s, 3.0 * s, 0.9 * s, 3.5 * s, 1.9 * s, 2.55 * s)
    w.bezierCurveTo(1.3 * s, 2.7 * s, 0.75 * s, 2.45 * s, 0.7 * s, 1.75 * s)
    w.bezierCurveTo(0.7 * s, 0.7 * s, 2 * s, 0.1, 3.6 * s, -1).closePath()
    return w
  }
  const cut = (s: number, z: number, color: string, y = 0, x = 0) =>
    k.add(new THREE.ExtrudeGeometry(body(s), { depth: 0.1, bevelEnabled: false, curveSegments: 14 }), color, { at: [x, y, z] })
  cut(1, 0, '#eef5f4'); cut(0.95, 0.14, '#7fb2d0', -0.02, -0.02); cut(0.88, 0.28, '#2f66ad', -0.05, -0.05); cut(0.76, 0.42, '#1c3f7c', -0.1, -0.1)
  // Foam fingers along the crest.
  const r = rng(3)
  for (let i = 0; i < 26; i++) {
    const t = i / 25, x = -0.7 + t * 2.7, y = 2.1 + Math.sin(t * Math.PI * 0.82 + 0.1) * 1.1 - t * 0.1
    k.add(new THREE.CylinderGeometry(0.16 + r() * 0.12, 0.16 + r() * 0.12, 0.13, 9).rotateX(Math.PI / 2), i % 3 ? '#fbfaf6' : '#d8e9ee', { at: [x, y, 0.02 + r() * 0.4] })
  }
  for (let i = 0; i < 9; i++) k.add(ico(0.05 + r() * 0.05, 0), '#fbfaf6', { at: [1.7 + r() * 1.1, 1.5 + r() * 1.4, 0.2 + r() * 0.3] })
  return k.build()
}

export function buildIslands() {
  const k = new Kit(), r = rng(21)
  const isle = (a: number, b: number, s: number) => {
    const g = ico(1, 1).scale(1.5 * s, 0.8 * s, 1.1 * s)
    k.put(new Kit().add(g, '#7c8a86', { at: [0, 0.05, 0] }).add(ico(1, 1).scale(1.2 * s, 0.5 * s, 0.85 * s), '#4f8a6b', { at: [0, 0.55 * s, 0] })
      .put(pine(1.3 * s), new THREE.Matrix4().makeTranslation(-0.35 * s, 0.85 * s, 0))
      .put(pine(1.0 * s), new THREE.Matrix4().makeTranslation(0.4 * s, 0.8 * s, 0.2 * s)), place(a, b, r() * 6))
  }
  isle(SEA + 0.36, -0.2, 0.9); isle(SEA + 0.47, 0.12, 0.55); isle(SOUTH - 0.3, -0.1, 0.8); isle(SOUTH + 0.34, 0.16, 0.6)
  return k.build()
}

export function buildWhale() {
  const k = new Kit(), s = new THREE.Shape()
  s.moveTo(0, 0).bezierCurveTo(0.2, 0.9, 1.1, 1.25, 1.75, 0.95).bezierCurveTo(1.3, 0.75, 0.75, 0.35, 0.3, -0.9).lineTo(-0.3, -0.9)
  s.bezierCurveTo(-0.75, 0.35, -1.3, 0.75, -1.75, 0.95).bezierCurveTo(-1.1, 1.25, -0.2, 0.9, 0, 0)
  k.add(new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1 }), '#2c4a78', { at: [0, 0.6, 0] })
  return k.build()
}
