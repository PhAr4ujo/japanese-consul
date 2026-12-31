import * as THREE from 'three'
import { JP, Kit, detail, SEA, SOUTH, SP, landDistance, place, rng } from './kit'
import { cedar, palm, tree, weeping } from './flora'

const RED = '#c8322f', WHITE = '#f4f1ea', GLASS = '#33517c', LAMP = '#ffd58a', DARK = '#26304a', WOOD = '#6d4a35'

const ico = (r: number, d = 1) => new THREE.IcosahedronGeometry(r, d)
const cyl = (a: number, b: number, h: number, s = 8) => new THREE.CylinderGeometry(a, b, h, s)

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
  const r = rng(seed), k = new Kit().box(w, h, d, color), style = seed % 4
  const floors = Math.floor(h / 0.34), trim = '#fbf8f0', shade = new THREE.Color(color).multiplyScalar(0.72).getStyle()
  k.box(w + 0.1, 0.16, d + 0.1, shade)
  // A shop front with an awning at street level.
  k.box(w * 0.8, 0.2, 0.02, LAMP, { at: [0, 0.03, d / 2 + 0.055], glow: 0.9 })
  k.add(new THREE.BoxGeometry(w * 0.9, 0.02, 0.16), [RED, '#2b6353', '#f2bd2c', '#2a62a6'][seed % 4], { at: [0, 0.27, d / 2 + 0.11], rot: [0.45, 0, 0] })
  if (style === 2) {
    // Curtain wall: glass skin with fine mullions.
    k.box(w + 0.015, h - 0.3, d + 0.015, '#4d749c', { at: [0, 0.2, 0], glow: 0.12 })
    for (let i = 0; i < floors; i++) {
      k.box(w + 0.03, 0.025, d + 0.03, '#d9e4ea', { at: [0, 0.2 + i * 0.34, 0] })
      for (let j = 0; j < 4; j++) if (r() > 0.45) k.box(w / 4.6, 0.26, d + 0.03, '#f0cf86', { at: [(j - 1.5) * (w / 4), 0.25 + i * 0.34, 0], glow: 0.9 })
    }
    for (let j = 0; j <= 4; j++) k.box(0.02, h - 0.2, d + 0.045, '#e6eef1', { at: [(j / 4 - 0.5) * w, 0.2, 0] })
  } else {
    windows(k, w, h, d, r)
    if (style === 0) for (let i = 1; i < floors; i++) {
      // Balconies, some with plants.
      k.box(w * 0.92, 0.03, 0.13, trim, { at: [0, 0.13 + i * 0.34, d / 2 + 0.06] }).box(w * 0.92, 0.09, 0.012, shade, { at: [0, 0.16 + i * 0.34, d / 2 + 0.12] })
      if (r() > 0.5) k.box(0.12, 0.07, 0.06, '#5a9a58', { at: [(r() - 0.5) * w * 0.7, 0.23 + i * 0.34, d / 2 + 0.1] })
    }
    if (style === 1) for (let j = 0; j <= 5; j++) k.box(0.035, h + 0.1, 0.07, trim, { at: [(j / 5 - 0.5) * w, 0, d / 2 + 0.03] }).box(0.07, h + 0.1, 0.035, trim, { at: [w / 2 + 0.03, 0, (j / 5 - 0.5) * d] })
    if (style === 3) for (let i = 1; i <= floors; i += 2) k.box(w + 0.05, 0.035, d + 0.05, trim, { at: [0, 0.11 + i * 0.34, 0] })
  }
  // Roof: parapet, machinery, then a garden, a water tank or a stepped crown.
  for (const z of [-1, 1]) k.box(w + 0.05, 0.1, 0.035, trim, { at: [0, h, (z * d) / 2] }).box(0.035, 0.1, d + 0.05, trim, { at: [(z * w) / 2, h, 0] })
  k.box(0.16, 0.1, 0.12, '#a9b3b8', { at: [w * 0.22, h, -d * 0.2] })
  if (style === 3) k.box(w * 0.66, 0.34, d * 0.66, color, { at: [0, h, 0] }).box(w * 0.72, 0.03, d * 0.72, trim, { at: [0, h + 0.34, 0] }).box(w * 0.36, 0.28, d * 0.36, color, { at: [0, h + 0.37, 0] })
  else if (style === 0) {
    k.box(w * 0.9, 0.05, d * 0.9, '#6f9b55', { at: [0, h, 0] })
    for (let i = 0; i < 26; i++) k.leaf('leaf', new THREE.Vector3((r() - 0.5) * w * 0.8, h + 0.07 + r() * 0.1, (r() - 0.5) * d * 0.8), new THREE.Vector3(r() - 0.5, 1, r() - 0.5).normalize(), new THREE.Color(r() > 0.5 ? '#6faa58' : '#3f7d4d'), 0.12)
  } else {
    k.add(cyl(0.13, 0.13, 0.2, 14), '#c9b79c', { at: [-w * 0.2, h + 0.2, 0], soft: 1 }).add(new THREE.ConeGeometry(0.15, 0.09, 14), shade, { at: [-w * 0.2, h + 0.34, 0], soft: 1 })
    for (const x of [-0.08, 0.08]) k.box(0.02, 0.12, 0.02, DARK, { at: [-w * 0.2 + x, h, 0] })
  }
  if (r() > 0.4) k.add(cyl(0.012, 0.025, 0.8, 5), DARK, { at: [w * 0.1, h + 0.7, 0] }).add(ico(0.035, 1), '#ff5b4e', { at: [w * 0.1, h + 1.1, 0], glow: 1 })
  return k
}

/** Sé Cathedral: twin spires, a rose window and a green copper dome. */
function cathedral() {
  const k = new Kit(), stone = '#dcd5c4', dark = '#b9b19d'
  k.box(1.25, 1.35, 2, stone, { at: [0, 0, -0.5] }).box(1.4, 0.1, 2.2, dark, { at: [0, 0, -0.45] })
  const gable = new THREE.Shape().moveTo(-0.65, 0).lineTo(0, 0.5).lineTo(0.65, 0).closePath()
  k.add(new THREE.ExtrudeGeometry(gable, { depth: 1.9, bevelEnabled: false }), '#8fa39a', { at: [0, 1.35, -1.45] })
  k.add(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 20).rotateX(Math.PI / 2), '#3d5f8c', { at: [0, 1.12, 0.52], glow: 0.7 }).add(new THREE.TorusGeometry(0.25, 0.03, 6, 20), WHITE, { at: [0, 1.12, 0.54] })
  for (let i = 0; i < 8; i++) k.add(new THREE.BoxGeometry(0.46, 0.012, 0.02), WHITE, { at: [0, 1.12, 0.55], rot: [0, 0, (i / 8) * Math.PI] })
  k.box(0.3, 0.6, 0.06, WOOD, { at: [0, 0, 0.5] })
  for (const x of [-0.72, 0.72]) {
    k.box(0.42, 2.3, 0.42, stone, { at: [x, 0, 0.35] })
    for (let i = 0; i < 4; i++) { k.box(0.13, 0.32, 0.44, '#3d5f8c', { at: [x, 0.35 + i * 0.48, 0.35], glow: 0.5 }).box(0.48, 0.04, 0.48, dark, { at: [x, 0.76 + i * 0.48, 0.35] }) }
    k.add(new THREE.ConeGeometry(0.29, 1.25, 8), '#8fa39a', { at: [x, 2.92, 0.35] })
    for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.add(new THREE.ConeGeometry(0.06, 0.36, 4), stone, { at: [x + i * 0.17, 2.46, 0.35 + j * 0.17] })
    k.box(0.025, 0.24, 0.025, '#c69a45', { at: [x, 3.52, 0.35] }).box(0.12, 0.025, 0.025, '#c69a45', { at: [x, 3.64, 0.35] })
  }
  k.add(cyl(0.4, 0.42, 0.4, 8), stone, { at: [0, 1.8, -0.85] })
  k.add(new THREE.SphereGeometry(0.42, 16, 8, 0, 6.283, 0, 1.57), '#6f9c8c', { at: [0, 2, -0.85], scale: [1, 1.3, 1], soft: 1 }).add(new THREE.ConeGeometry(0.06, 0.4, 6), '#c69a45', { at: [0, 2.7, -0.85] })
  return k
}

/** Someone out for a walk under a wagasa, the oiled-paper umbrella. */
function walker(seed: number) {
  const r = rng(seed * 17), k = new Kit(), robe = ['#2a62a6', '#7b4a86', '#2b6353', '#b5483f', '#38507d'][seed % 5], wagasa = [RED, '#f3b3c0', '#f2bd2c', '#2f66ad', '#f4f1ea'][Math.floor(r() * 5)]
  k.add(cyl(0.035, 0.075, 0.24, 8), robe, { at: [0, 0.12, 0], soft: 1 }).box(0.09, 0.035, 0.08, '#f2bd2c', { at: [0, 0.13, 0] }).add(ico(0.045, 1), '#f0c9a4', { at: [0, 0.28, 0], soft: 1 }).add(ico(0.048, 1), '#26202a', { at: [0, 0.295, -0.012], soft: 1 })
  k.add(cyl(0.006, 0.006, 0.3, 4), WOOD, { at: [0.05, 0.3, 0.02] })
  const top = new THREE.Vector3(0.05, 0.47, 0.02), pos: [number[], number[]] = [[], []]
  for (let i = 0; i < 16; i++) { const p = (j: number) => [top.x + Math.cos(j * 0.3927) * 0.2, 0.39, top.z + Math.sin(j * 0.3927) * 0.2]; pos[i % 4 === 3 ? 1 : 0].push(top.x, top.y, top.z, ...p(i + 1), ...p(i)) }
  pos.forEach((v, i) => k.add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)), i ? '#fbfaf6' : wagasa))
  return k
}

export const buildWalker = (seed: number) => walker(seed).build()

export function buildAuto(color: string, bus = false) {
  const m = new Kit(), l = bus ? 0.72 : 0.36
  m.box(l, bus ? 0.24 : 0.09, 0.17, color, { at: [0, 0.04, 0] })
  if (bus) m.box(l + 0.005, 0.09, 0.175, '#dfe9ee', { at: [0, 0.15, 0], glow: 0.7 }).box(l, 0.02, 0.18, '#f2bd2c', { at: [0, 0.1, 0] })
  else m.box(l * 0.55, 0.07, 0.15, '#33517c', { at: [-0.02, 0.13, 0] }).box(l * 0.5, 0.012, 0.155, color, { at: [-0.02, 0.2, 0] })
  for (const x of [-l * 0.31, l * 0.31]) for (const z of [-0.08, 0.08]) m.add(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 10).rotateX(Math.PI / 2), '#222838', { at: [x, 0.04, z] })
  for (const z of [-0.055, 0.055]) m.box(0.012, 0.03, 0.035, '#fff3c4', { at: [l / 2, 0.075, z], glow: 1 }).box(0.012, 0.03, 0.035, '#ff4a3d', { at: [-l / 2, 0.075, z], glow: 0.8 })
  return m.build()
}

/** Grass and small flowers over a land mass, except where `bare` says so. */
function meadow(k: Kit, centre: number, seed: number, tones: string[], flowers: string[], bare: (a: number, b: number) => boolean) {
  const r = rng(seed), colors = tones.map((c) => new THREE.Color(c)), petals = flowers.map((c) => new THREE.Color(c))
  for (let i = 0; i < 2600; i++) {
    const a = (r() - 0.5) * 1.24, b = (r() - 0.35) * 0.8, m = place(centre + a, b)
    if (landDistance(centre + a, b, centre) > 0.88 || b < -0.1 || bare(a, b)) continue
    const one = new Kit(), up = new THREE.Vector3((r() - 0.5) * 0.3, 1, (r() - 0.5) * 0.3).normalize()
    if (i % 9 === 0) one.leaf('bloom', new THREE.Vector3(0, 0.07, 0), up, petals[Math.floor(r() * petals.length)], 0.045 + r() * 0.02)
    else one.leaf('blade', new THREE.Vector3(), up, colors[Math.floor(r() * colors.length)], 0.1 + r() * 0.1)
    k.put(one, m)
  }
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
  for (let i = 0; i <= 14; i++) k.box(0.025, 0.87, 1.56, '#f4f1ea', { at: [-1.68 + i * 0.24, 0.92, 0] })
  k.box(3.56, 0.05, 1.58, '#c4cccd', { at: [0, 0.92, 0] }).box(3.56, 0.05, 1.58, '#c4cccd', { at: [0, 1.75, 0] })
  k.box(4.6, 0.08, 2.1, '#d9d2c4')
  for (let i = 0; i < 12; i++) k.box(0.012, 0.083, 2.1, '#b5ad9c', { at: [-2.1 + i * 0.38, 0, 0] })
  for (let i = 0; i < 6; i++) k.put(walker(i + 3), new THREE.Matrix4().makeTranslation(-1.5 + i * 0.58, 0.08, 0.35 + (i % 3) * 0.22))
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
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.1, h + 0.06, 0.1, '#fffdf6', { at: [(x * w) / 2, y, (z * w) / 2] })
    for (const u of [-0.27, 0.27]) k.box(0.045, h + 0.04, w + 0.06, '#fffdf6', { at: [u * w, y, 0] }).box(w + 0.06, h + 0.04, 0.045, '#fffdf6', { at: [0, y, u * w] })
    k.box(w + 0.1, 0.07, w + 0.1, '#ddd6c6', { at: [0, y + h - 0.03, 0] })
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
  // The decks slope down to the ground at both ends, following the curve of the planet.
  const deck = (x: number, h: number) => h * (1 - THREE.MathUtils.smoothstep(Math.abs(x), 1.5, 3.3)) - (x * x) / 40
  for (const [z, h] of [[0.35, 0.8], [-0.35, 1]]) for (let i = 0; i < 22; i++) {
    const x = -3.3 + i * 0.3, y0 = deck(x, h), y1 = deck(x + 0.3, h), len = Math.hypot(0.3, y1 - y0) + 0.02
    k.add(new THREE.BoxGeometry(len, 0.1, 0.5), '#9aa3ad', { at: [x + 0.15, (y0 + y1) / 2, z], rot: [0, 0, Math.atan2(y1 - y0, 0.3)] })
    if (i % 4 === 1 && y0 > 0.25) k.box(0.1, y0 + 0.2, 0.3, '#b9c0c6', { at: [x + 0.15, -0.2, z] })
  }
  for (let i = 0; i < 9; i++) {
    const y = 1.9 + i * 0.2, x = 0.6 + i * 0.22
    k.beam([-0.45 + (3.6 - y) * 0.12, y, 0], [-x, deck(x, 0.8) + 0.05, 0.35], 0.014, '#f2bd2c', 0.25)
    k.beam([0.45 - (3.6 - y) * 0.12, y, 0], [x, deck(x, 1) + 0.05, -0.35], 0.014, '#f2bd2c', 0.25)
  }
  return k
}

/** Vermilion gate. In São Paulo it stands in Liberdade; in Japan, in the sea. */
function torii(s = 1) {
  const k = new Kit()
  for (const x of [-0.8, 0.8]) {
    k.add(cyl(0.085, 0.11, 2, 16), RED, { at: [x, 1, 0], rot: [0, 0, x > 0 ? 0.04 : -0.04], soft: 1 })
    k.add(cyl(0.14, 0.15, 0.2, 10), DARK, { at: [x * 1.04, 0.1, 0] })
  }
  k.box(2.0, 0.12, 0.12, RED, { at: [0, 1.45, 0] }).box(0.16, 0.36, 0.1, RED, { at: [0, 1.55, 0] })
  const beam = (w: number, h: number, up: number) => {
    const g = new THREE.BoxGeometry(w, h, 0.22, 10, 1, 1), p = g.attributes.position
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.pow(Math.abs(p.getX(i)) / (w / 2), 2.4) * up)
    return g
  }
  k.add(beam(2.5, 0.16, 0.14), RED, { at: [0, 1.97, 0] }).add(beam(2.72, 0.1, 0.18), DARK, { at: [0, 2.1, 0] })
  // Shimenawa rope with paper streamers, and the name plate.
  for (let i = 0; i < 12; i++) { const y = (t: number) => 1.42 - Math.sin((t / 12) * Math.PI) * 0.17, x = (t: number) => -0.72 + (t / 12) * 1.44; k.beam([x(i), y(i), 0.1], [x(i + 1), y(i + 1), 0.1], 0.035, i % 2 ? '#d9bd84' : '#c7a666') }
  for (const x of [-0.45, -0.15, 0.15, 0.45]) for (let j = 0; j < 3; j++) k.box(0.075, 0.09, 0.008, '#fdfcf8', { at: [x + (j % 2 ? 0.03 : -0.01), 1.4 - Math.sin((x / 1.44 + 0.5) * Math.PI) * 0.17 - (j + 1) * 0.08, 0.115 + j * 0.008] })
  k.box(0.2, 0.3, 0.03, '#c69a45', { at: [0, 1.56, 0.1] }).box(0.15, 0.24, 0.035, DARK, { at: [0, 1.59, 0.102] })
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
  k.put(masp(), place(SP + 0.03, 0.055, -0.06))
  k.put(bridge(), place(SP + 0.45, 0.02, -0.25, 0.8))
  k.put(cathedral(), place(SP + 0.3, 0.035, -0.12, 0.72))
  k.put(torii(0.72), place(SP - 0.33, 0.09, 0.35))
  for (let i = 0; i < 4; i++) k.put(suzuran(), place(SP - 0.43 + i * 0.055, 0.2, 0.3))
  // Avenue trees.
  for (let i = 0; i < 16; i++) {
    const a = -0.47 + i * 0.062
    k.put(tree(i % 3 === 1 ? 'green' : 'ipe', i, 0.68 + r() * 0.3), place(SP + a, 0.225 + r() * 0.07, r() * 6))
  }
  for (let i = 0; i < 9; i++) k.put(palm(i, 1.1 + r() * 0.5), place(SP - 0.4 + i * 0.1 + r() * 0.04, 0.35 + r() * 0.05, r() * 6))
  for (let i = 0; i < 6; i++) { const a = -0.42 + i * 0.16; if (Math.abs(a - 0.3) > 0.07) k.put(tree('ipe', 60 + i, 0.55), place(SP + a, -0.045, r() * 6)) }
  meadow(k, SP, 5, ['#5f8f3f', '#7fae4c', '#4b7d3c'], ['#ffd34f', '#fff6dc', '#e8743b'], (_, b) => b < 0.19)
  return k
}

/* ---------- Japan ---------- */

/** Mount Fuji, carved: erosion gullies run from the crater, snow lingers inside them, and indigo deepens towards the top. */
function fuji() {
  const seg = detail.lite ? 112 : 176, rings = detail.lite ? 46 : 78, H = 6.7, B = 6.7
  const cover: number[] = [], white: number[] = []
  const rid = (x: number) => 1 - Math.abs(Math.sin(x)), pos: number[] = [], col: number[] = [], idx: number[] = []
  const pick = (h: string) => new THREE.Color(h), forest = pick('#3e7263'), low = pick('#7ba3c0'), mid = pick('#3f6f9f'), high = pick('#1d3f72'), snow = pick('#ffffff'), cold = pick('#b9cee6'), rust = pick('#8a6f86')
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) {
    const t = j / rings, a = (i / seg) * Math.PI * 2, w = a + 0.05 * Math.sin(t * 9 + a * 3) + 0.02 * Math.sin(t * 23 + a * 5)
    const g = 0.5 * rid(w * 9 + Math.sin(t * 4) * 0.5) + 0.3 * rid(w * 19 + 1.7 + t * 2) + 0.2 * rid(w * 37 + t * 5)
    let rad = 0.86 + (B - 0.86) * Math.pow(1 - t, 1.5)
    rad -= (1 - g) * (0.05 + rad * 0.085) * Math.min(1, t * 6 + 0.2) * (1 - 0.72 * t * t)
    let y = t * H + (t > 0.97 ? Math.sin(a * 3) * 0.1 + Math.sin(a * 5 + 1) * 0.06 : 0)
    y -= (rad * rad) / 32.6 + 0.12 // the foot follows the curve of the planet
    pos.push(Math.cos(a) * rad, y, Math.sin(a) * rad)
    const line = 0.5 + (g - 0.45) * 0.42 + 0.05 * Math.sin(a * 3 + 1) + 0.025 * Math.sin(a * 13)
    const c = low.clone().lerp(mid, Math.min(1, t / 0.3)).lerp(high, THREE.MathUtils.smoothstep(t, 0.22, 0.62))
    c.lerp(rust, 0.16 * THREE.MathUtils.smoothstep(t, 0.35, 0.55)).multiplyScalar(0.78 + g * 0.5)
    c.lerp(forest, (1 - THREE.MathUtils.smoothstep(t + (g - 0.5) * 0.1, 0.03, 0.15)) * 0.9)
    const w2 = snow.clone().lerp(cold, THREE.MathUtils.clamp((0.62 - g) * 1.7, 0, 1))
    cover.push(t - line); white.push(w2.r, w2.g, w2.b)
    col.push(c.r, c.g, c.b)
    if (i < seg && j < rings) { const p = j * (seg + 1) + i, q = p + seg + 1; idx.push(p, q, p + 1, p + 1, q, q + 1) }
  }
  const crater = pos.length / 3
  pos.push(0, H - 0.45, 0); col.push(cold.r, cold.g, cold.b); white.push(cold.r, cold.g, cold.b); cover.push(1)
  for (let i = 0; i < seg; i++) idx.push(rings * (seg + 1) + i, crater, rings * (seg + 1) + i + 1)
  const smooth = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  smooth.setIndex(idx)
  smooth.computeVertexNormals()
  const nor = smooth.attributes.normal.array as ArrayLike<number>
  // Both sides of the seam share one set of normals.
  const sum = (j: number) => { const p = j * (seg + 1) * 3, q = p + seg * 3; for (let i = 0; i < 3; i++) (nor as Float32Array)[p + i] = (nor as Float32Array)[q + i] = (nor[p + i] + nor[q + i]) / 2 }
  for (let j = 0; j <= rings; j++) sum(j)
  // Every triangle is cut where the snow begins, so the edge is a clean brush line and not a staircase.
  type P = { p: number[]; n: number[]; rock: number[]; snow: number[]; f: number }
  const at = (i: number): P => ({ p: pos.slice(i * 3, i * 3 + 3), n: [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]], rock: col.slice(i * 3, i * 3 + 3), snow: white.slice(i * 3, i * 3 + 3), f: cover[i] })
  const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t)
  const out = { p: [] as number[], n: [] as number[], c: [] as number[] }
  for (let i = 0; i < idx.length; i += 3) {
    const tri = [at(idx[i]), at(idx[i + 1]), at(idx[i + 2])]
    for (const up of [true, false]) {
      const poly: P[] = []
      tri.forEach((a, j) => {
        const b = tri[(j + 1) % 3]
        if (a.f >= 0 === up) poly.push(a)
        if (a.f >= 0 !== b.f >= 0) { const t = a.f / (a.f - b.f); poly.push({ p: mix(a.p, b.p, t), n: mix(a.n, b.n, t), rock: mix(a.rock, b.rock, t), snow: mix(a.snow, b.snow, t), f: 0 }) }
      })
      for (let j = 1; j + 1 < poly.length; j++) for (const v of [poly[0], poly[j], poly[j + 1]]) { out.p.push(...v.p); out.n.push(...v.n); out.c.push(...(up ? v.snow : v.rock)) }
    }
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(out.p, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(out.n, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(out.c, 3))
  return g
}

/** Kawara roof: concave tiled slopes with raised ribs, thick eaves, sweeping corners and gilded hip ends. */
function tiled(hx: number, hz: number, h: number, lift: number, top: number, ribs: number, tone = '#2c3650') {
  const NU = detail.lite ? 6 : 10, NV = detail.lite ? 3 : 5, steps = detail.lite ? 2 : 4, face: number[] = [], rib: number[] = [], under: number[] = [], edge: number[] = [], min = Math.min(hx, hz), k = new Kit()
  const at = (s: number, u: number, v: number, up = 0) => {
    const inset = v * (1 - top) * min, X = hx - inset, Z = hz - inset, y = lift * Math.abs(u) ** 3 * (1 - v) ** 2 + h * v ** 1.35 + up
    return s === 0 ? [u * X, y, Z] : s === 1 ? [X, y, -u * Z] : s === 2 ? [-u * X, y, -Z] : [-X, y, u * Z]
  }
  const quad = (out: number[], a: number[], b: number[], c: number[], d: number[]) => out.push(...a, ...b, ...c, ...a, ...c, ...d)
  for (let s = 0; s < 4; s++) {
    for (let i = 0; i < NU; i++) {
      const u = (i / NU) * 2 - 1, w = ((i + 1) / NU) * 2 - 1
      for (let j = 0; j < NV; j++) quad(face, at(s, u, j / NV), at(s, w, j / NV), at(s, w, (j + 1) / NV), at(s, u, (j + 1) / NV))
      quad(edge, at(s, u, 0, -0.045), at(s, w, 0, -0.045), at(s, w, 0, 0.012), at(s, u, 0, 0.012))
      quad(under, at(s, u, 0, -0.045), at(s, w, 0, -0.045), at(s, w * 0.9, 0.42, -h * 0.42 ** 1.35 - 0.01), at(s, u * 0.9, 0.42, -h * 0.42 ** 1.35 - 0.01))
    }
    const n = Math.max(4, Math.round((detail.lite ? 0.6 : 1) * ribs * (s % 2 ? hz : hx) / Math.max(hx, hz)))
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n) * 2 - 1, du = 0.26 / n
      for (let j = 0; j < steps; j++) {
        const v = j / steps, w = (j + 1) / steps
        quad(rib, at(s, u - du, v, 0.003), at(s, u, v, 0.03), at(s, u, w, 0.03), at(s, u - du, w, 0.003))
        quad(rib, at(s, u, v, 0.03), at(s, u + du, v, 0.003), at(s, u + du, w, 0.003), at(s, u, w, 0.03))
      }
      // Rafter ends under the eave.
      const p = at(s, u, 0.03, -0.06); k.add(new THREE.BoxGeometry(0.028, 0.028, 0.028), '#d9c9a8', { at: [p[0], p[1], p[2]] })
    }
    for (let j = 0; j < 4; j++) k.beam(at(s, 1, j / 4, 0.02) as [number, number, number], at(s, 1, (j + 1) / 4, 0.02) as [number, number, number], 0.026, '#46536f')
    const e = at(s, 1, 0, 0.03); k.add(ico(0.045, 1), '#d3a548', { at: [e[0], e[1], e[2]], soft: 1 })
  }
  const add = (v: number[], c: string) => k.add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)), c)
  add(face, tone); add(rib, '#53617f'); add(edge, '#1d2438'); add(under, '#8f3a30')
  const inset = (1 - top) * min
  k.box((hx - inset) * 2 + 0.03, 0.05, (hz - inset) * 2 + 0.03, '#46536f', { at: [0, h - 0.015, 0] })
  return k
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
  const k = new Kit()
  // Stone terrace with steps.
  k.box(2.5, 0.14, 2.5, '#a8a298').box(2.2, 0.12, 2.2, '#c6beb0', { at: [0, 0.14, 0] })
  for (let i = 0; i < 3; i++) k.box(0.6, 0.09 * (3 - i), 0.12, '#b8b0a2', { at: [0, 0, 1.3 + i * 0.12] })
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.put(toro(), new THREE.Matrix4().makeTranslation(x * 1.02, 0.26, z * 1.02).scale(new THREE.Vector3(0.6, 0.6, 0.6)))
  let y = 0.26
  for (let i = 0; i < 5; i++) {
    const w = 1.3 - i * 0.15, f = w / 2
    k.box(w, 0.52, w, '#f7f1e4', { at: [0, y, 0] })
    // Balcony with railing.
    k.box(w + 0.42, 0.04, w + 0.42, RED, { at: [0, y - 0.01, 0] })
    for (const s of [-1, 1]) for (const lift of [0.09, 0.15]) k.box(w + 0.42, 0.018, 0.018, RED, { at: [0, y + lift, s * (f + 0.2)] }).box(0.018, 0.018, w + 0.42, RED, { at: [s * (f + 0.2), y + lift, 0] })
    for (let j = 0; j <= 6; j++) for (const s of [-1, 1]) { const u = (j / 6 - 0.5) * (w + 0.4); k.box(0.022, 0.18, 0.022, RED, { at: [u, y, s * (f + 0.2)] }).box(0.022, 0.18, 0.022, RED, { at: [s * (f + 0.2), y, u] }) }
    for (const u of [-1, -0.36, 0.36, 1]) for (const s of [-1, 1]) k.add(cyl(0.035, 0.035, 0.52, 8), RED, { at: [u * f, y + 0.26, s * f], soft: 1 }).add(cyl(0.035, 0.035, 0.52, 8), RED, { at: [s * f, y + 0.26, u * f], soft: 1 })
    // Gold-studded doors in the middle bay, green lattice windows beside them.
    for (const turn of [0, 1, 2, 3]) {
      const side = new Kit().box(w * 0.3, 0.38, 0.02, '#8f2a26', { at: [0, 0.05, f + 0.012] }).box(0.012, 0.38, 0.03, '#d3a548', { at: [0, 0.05, f + 0.015] })
      for (const x of [-0.68, 0.68]) {
        side.box(w * 0.22, 0.22, 0.012, LAMP, { at: [x * f, 0.15, f + 0.008], glow: 1 })
        for (let j = 0; j < 5; j++) side.box(0.012, 0.22, 0.02, '#2f6b58', { at: [x * f + (j / 4 - 0.5) * w * 0.2, 0.15, f + 0.014] })
      }
      side.box(w, 0.035, 0.03, RED, { at: [0, 0.44, f + 0.01] })
      for (let j = 0; j < 5; j++) side.box(0.07, 0.07, 0.16, j % 2 ? '#d3a548' : RED, { at: [(j / 4 - 0.5) * w * 0.92, 0.47, f + 0.06] })
      k.put(side, new THREE.Matrix4().makeRotationY((turn * Math.PI) / 2))
    }
    const half = f + 0.5
    k.put(tiled(half, half, 0.36, 0.2, 0.42, 15), new THREE.Matrix4().makeTranslation(0, y + 0.55, 0))
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.box(0.006, 0.09, 0.006, DARK, { at: [x * half * 0.96, y + 0.56, z * half * 0.96] }).add(new THREE.ConeGeometry(0.03, 0.06, 8), '#d3a548', { at: [x * half * 0.96, y + 0.54, z * half * 0.96] })
    y += 0.86
  }
  k.add(cyl(0.025, 0.045, 1.45, 8), '#c69a45', { at: [0, y + 0.55, 0], soft: 1 }).add(ico(0.12, 2), '#c69a45', { at: [0, y + 0.1, 0], scale: [1, 0.6, 1], soft: 1 })
  for (let i = 0; i < 9; i++) k.add(new THREE.TorusGeometry(0.13 - i * 0.007, 0.014, 6, 18), '#d3a548', { at: [0, y + 0.3 + i * 0.075, 0], rot: [Math.PI / 2, 0, 0], soft: 1 })
  return k.add(ico(0.05, 2), '#e8bd5c', { at: [0, y + 1.3, 0], scale: [1, 1.4, 1], soft: 1 })
}

/** A white castle keep on a curved stone base, with gables and golden shachi on the ridge. */
function castle() {
  const k = new Kit(), r = rng(8)
  for (let i = 0; i < 7; i++) {
    const w = 2.5 - 0.85 * (1 - (1 - i / 7) ** 1.7)
    k.box(w, 0.13, w * 0.86, i % 2 ? '#8f918c' : '#a3a49c', { at: [0, i * 0.13, 0] })
    for (let j = 0; j < 8; j++) k.box(0.16 + r() * 0.12, 0.1, 0.03, ['#7f827e', '#b5b4aa', '#999a92'][j % 3], { at: [(j / 7 - 0.5) * (w - 0.3), i * 0.13 + 0.015, w * 0.43] })
  }
  let y = 0.91
  const tiers: [number, number, number][] = [[1.55, 0.5, 1.25], [1.18, 0.46, 0.95], [0.82, 0.48, 0.66]]
  tiers.forEach(([w, h, d], i) => {
    k.box(w, h, d, '#fdfbf4', { at: [0, y, 0] }).box(w + 0.02, 0.13, d + 0.02, '#4a3f3b', { at: [0, y, 0] }).box(w + 0.03, 0.025, d + 0.03, '#d8d0c0', { at: [0, y + 0.13, 0] })
    const n = 5 - i
    for (let j = 0; j < n; j++) for (const s of [-1, 1]) { const x = (j / Math.max(1, n - 1) - 0.5) * w * 0.74; k.box(0.11, 0.15, 0.012, '#33302f', { at: [x, y + 0.22, s * (d / 2 + 0.006)], glow: 0 }).box(0.035, 0.15, 0.02, LAMP, { at: [x, y + 0.22, s * (d / 2 + 0.008)], glow: 1 }) }
    y += h
    k.put(tiled(w / 2 + 0.3, d / 2 + 0.3, i === 2 ? 0.46 : 0.26, 0.13, i === 2 ? 0.12 : 0.5, 14, '#3a4763'), new THREE.Matrix4().makeTranslation(0, y, 0))
    // Triangular gable over the middle.
    const g = new THREE.Shape().moveTo(-0.34, 0).quadraticCurveTo(-0.12, 0.08, 0, 0.36).quadraticCurveTo(0.12, 0.08, 0.34, 0).closePath(), z = d / 2 + 0.2 - i * 0.03, s = 1 - i * 0.18
    k.add(new THREE.ExtrudeGeometry(g, { depth: 0.26, bevelEnabled: false }), '#3a4763', { at: [0, y + 0.05, z - 0.2], scale: [s, s, 1] }).add(new THREE.ShapeGeometry(g), '#fdfbf4', { at: [0, y + 0.06, z + 0.065], scale: [s * 0.7, s * 0.7, 1] }).add(ico(0.03, 1), '#d3a548', { at: [0, y + 0.13, z + 0.08] })
    y += i === 2 ? 0.46 : 0.2
  })
  k.box(0.62, 0.08, 0.09, '#46536f', { at: [0, y - 0.02, 0] })
  for (const x of [-0.29, 0.29]) k.add(new THREE.TorusGeometry(0.075, 0.028, 6, 10, 2.6), '#e0b04c', { at: [x, y + 0.08, 0], rot: [0, x > 0 ? 0 : Math.PI, 0], soft: 1 })
  return k
}

/** Machiya town house: lattice front, glowing shoji, a noren over the door and a tiled roof. */
function house(seed: number) {
  const r = rng(seed), k = new Kit(), w = 0.95 + r() * 0.3, tall = seed % 3 === 0, d = 0.72, cloth = ['#2a62a6', RED, '#2b6353', '#7b4a86'][seed % 4]
  k.box(w + 0.16, 0.05, d + 0.2, '#a9a79f')
  const floor = (y: number, ww: number, dd: number, h: number) => {
    k.box(ww, h, dd, '#efe6d4', { at: [0, y, 0] }).box(ww + 0.02, 0.03, dd + 0.02, WOOD, { at: [0, y + h - 0.03, 0] })
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.04, h, 0.04, WOOD, { at: [(x * ww) / 2, y, (z * dd) / 2] })
    k.box(ww * 0.86, h * 0.68, 0.012, '#ffe2a6', { at: [0, y + 0.04, dd / 2 + 0.006], glow: 0.9 })
    for (let j = 0; j <= 9; j++) k.box(0.012, h * 0.68, 0.02, WOOD, { at: [(j / 9 - 0.5) * ww * 0.86, y + 0.04, dd / 2 + 0.012] })
    for (const v of [0.25, 0.5]) k.box(ww * 0.86, 0.01, 0.02, WOOD, { at: [0, y + 0.04 + h * v, dd / 2 + 0.013] })
  }
  floor(0.05, w, d, 0.44)
  for (let j = 0; j < 3; j++) k.box(0.085, 0.13, 0.01, cloth, { at: [w * 0.22 + (j - 1) * 0.092, 0.28, d / 2 + 0.05], sway: 0.25 })
  k.add(new THREE.SphereGeometry(0.05, 10, 8), '#ff8a4c', { at: [-w * 0.36, 0.33, d / 2 + 0.1], scale: [1, 1.3, 1], glow: 1, soft: 1 })
  if (tall) {
    k.put(tiled(w / 2 + 0.16, d / 2 + 0.2, 0.1, 0.03, 0.6, 9, '#4a5570'), new THREE.Matrix4().makeTranslation(0, 0.5, 0))
    floor(0.58, w * 0.82, d * 0.8, 0.34)
  }
  const s = tall ? 0.86 : 1
  return k.put(tiled((w / 2 + 0.2) * s, (d / 2 + 0.22) * s, 0.34, 0.07, 0.06, 12, seed % 2 ? '#3d4a66' : '#55493f'), new THREE.Matrix4().makeTranslation(0, tall ? 0.93 : 0.5, 0))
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

export const TRACK = { b: 0.012, half: 0.56, lift: 0.8 }

/** One shinkansen car; end cars get the long nose. */
export function buildCar(nose: -1 | 0 | 1) {
  const k = new Kit(), s = new THREE.Shape()
  const front = nose ? 0.62 : 0.48
  s.moveTo(-0.48, 0).lineTo(-0.48, 0.36).lineTo(nose ? 0.1 : front, 0.36)
  if (nose) s.quadraticCurveTo(0.4, 0.33, front, 0.08)
  s.lineTo(front, 0).closePath()
  const m = new Kit().add(new THREE.ExtrudeGeometry(s, { depth: 0.34, bevelEnabled: false }), '#fbfaf6', { at: [0, 0, -0.17] })
  m.box(0.96, 0.05, 0.36, '#2a62a6', { at: [0, 0.1, 0] })
  for (let i = 0; i < 5; i++) m.box(0.09, 0.08, 0.36, LAMP, { at: [-0.38 + i * 0.15, 0.2, 0], glow: 1 })
  return k.put(m, new THREE.Matrix4().makeRotationY(nose < 0 ? Math.PI : 0)).build()
}

export function buildJapan() {
  const k = new Kit(), r = rng(7)
  k.add(fuji(), '#fff', { soft: 1 })
  const mountain = new Kit().put(k, place(JP + 0.02, -0.422), false)
  mountain.put(pagoda(), place(JP + 0.29, 0.115, 0.5, 0.84))
  mountain.put(castle(), place(JP - 0.36, 0.1, 0.32, 0.84))
  // The gate stands on dry land, on the path that leads up to the pagoda.
  mountain.put(torii(0.8), place(JP + 0.355, 0.235, 0.5))
  mountain.put(taikobashi(), place(JP - 0.1, 0.24, 0.3, 0.9))
  const river = (b: number) => -0.1 + 0.05 * Math.sin((b - 0.24) * 12)
  // One house left of the stream, four to the right, with a gap between roofs and clear of the mountain.
  for (let i = 0; i < 5; i++) mountain.put(house(i), place(JP + [-0.235, -0.066, 0.018, 0.102, 0.184][i], 0.09 + (i % 2) * 0.012, (r() - 0.5) * 0.16, 0.8))
  for (let i = 0; i < 5; i++) mountain.put(toro(), place(JP + 0.06 + i * 0.05, 0.19 + (i % 2) * 0.05, 0.4))
  mountain.put(walker(41), place(JP - 0.1, 0.24, 0.3, 1, 0.66))
  mountain.put(weeping(3, 0.95), place(JP - 0.215, 0.27, 1))
  for (let i = 0; i < 24; i++) {
    const a = -0.5 + (i / 23) * 1.0 + r() * 0.03, b = i % 2 ? 0.15 + r() * 0.05 : 0.31 + r() * 0.07
    if ((Math.abs(a - 0.29) < 0.08 || Math.abs(a + 0.36) < 0.07) && b < 0.24) continue
    if (Math.hypot(a - 0.37, (b - 0.27) * 0.8) < 0.085) continue // keeps the gate and its path in view
    if (Math.abs(a - river(b)) < 0.055 || Math.abs(a + 0.215) < 0.05) continue
    mountain.put(tree('sakura', i + 100, 0.66 + r() * 0.4), place(JP + a, b, r() * 6))
  }
  for (const [a, b, z] of [[-0.45, 0.13, 0.7], [-0.27, 0.13, 0.6], [0.4, 0.13, 0.75], [0.02, 0.27, 0.55]]) mountain.put(tree('matsu', Math.round(a * 100 + 90), z), place(JP + a, b, a * 9))
  // Cedars stand beside the mountain, never inside it.
  for (let i = 0; i < 40; i++) {
    const a = -0.55 + i * 0.028, b = -0.085 - r() * 0.1, tall = 0.8 + r() * 0.65, turn = r() * 6
    if (Math.hypot(a - 0.02, b + 0.422) > 0.43) mountain.put(cedar(tall, i), place(JP + a, b, turn))
  }
  // Garden rocks along the river.
  for (let i = 0; i < 22; i++) { const b = 0.1 + i * 0.017, s = 0.06 + r() * 0.09; mountain.put(new Kit().add(ico(s, 1), ['#8b8f8d', '#a5a79f', '#73797a'][i % 3], { at: [0, s * 0.25, 0], scale: [1.3, 0.7, 1] }), place(JP + river(b) + (i % 2 ? 1 : -1) * (0.026 + r() * 0.01), b, r() * 6)) }
  meadow(mountain, JP, 9, ['#6f9b4e', '#8fb85e', '#5c8a4a'], ['#f3b3c0', '#ffffff', '#b79ad6'], (a, b) => Math.abs(a - river(b)) < 0.035 || b < 0.13)
  // Railway on stilts; the line curves around the foot of the mountain.
  for (let i = 0; i <= 18; i++) {
    const k = new Kit().box(1.12, 0.1, 0.46, '#c9ced2', { at: [0, TRACK.lift - 0.1, 0] }).box(1.12, 0.1, 0.03, '#e6e6e0', { at: [0, TRACK.lift, 0.23] })
    k.box(0.16, TRACK.lift - 0.1, 0.24, '#aeb6bd')
    mountain.put(k, place(JP + (i / 18 - 0.5) * 2 * TRACK.half, TRACK.b))
  }
  // Each end of the line disappears into a wooded hill with a stone portal.
  for (const side of [-1, 1]) {
    const k = new Kit()
    const hill = (x: number, z: number, w: number, h: number, tone: string) => {
      const g = new THREE.IcosahedronGeometry(1, detail.lite ? 2 : 3), p = g.attributes.position
      for (let i = 0; i < p.count; i++) { const [x0, y0, z0] = [p.getX(i), p.getY(i), p.getZ(i)], q = 1 + 0.07 * Math.sin(x0 * 5 + z0 * 4 + w) + 0.05 * Math.sin(z0 * 9 - y0 * 6); p.setXYZ(i, x0 * q, y0 * q, z0 * q) }
      g.deleteAttribute('normal')
      k.add(g, tone, { at: [side * x, -0.25, z], scale: [w, h, w * 0.9] })
      for (let i = 0; i < 13; i++) { const u = i * 2.4, q = 0.2 + 0.68 * Math.sqrt(i / 13); if (Math.cos(u) * q * w + x > -0.1) k.put(cedar(0.55 + r() * 0.4, i + 50), new THREE.Matrix4().makeTranslation(side * (x + Math.cos(u) * q * w), h * Math.sqrt(1 - q * q) - 0.36, Math.sin(u) * q * w * 0.9)) }
    }
    hill(0.42, -0.1, 1.1, 2.3, '#4b8258'); hill(1.0, 0.25, 0.75, 1.35, '#5c9563'); hill(0.25, 0.75, 0.6, 0.95, '#6aa268')
    k.box(0.42, 1.95, 0.86, '#a5a79f', { at: [side * -0.2, -0.1, 0] }).box(0.5, 0.08, 0.96, '#8f918c', { at: [side * -0.2, 1.83, 0] })
    k.box(0.02, 0.5, 0.56, '#1b2233', { at: [side * -0.42, TRACK.lift - 0.02, 0] })
    mountain.put(k, place(JP + side * (TRACK.half + 0.005), TRACK.b))
  }
  return mountain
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
    k.put(new Kit().add(g, '#7c8a86', { at: [0, 0.05, 0] }).add(ico(1, 1).scale(1.2 * s, 0.5 * s, 0.85 * s), '#4f8a6b', { at: [0, 0.55 * s, 0], soft: 1 })
      .put(cedar(1.3 * s, 3), new THREE.Matrix4().makeTranslation(-0.35 * s, 0.85 * s, 0))
      .put(cedar(1.0 * s, 5), new THREE.Matrix4().makeTranslation(0.4 * s, 0.8 * s, 0.2 * s)), place(a, b, r() * 6), false)
  }
  isle(SEA + 0.36, -0.2, 0.9); isle(SEA + 0.47, 0.12, 0.55); isle(SOUTH - 0.3, -0.1, 0.8); isle(SOUTH + 0.34, 0.16, 0.6)
  return k.build()
}

export function buildWhale() {
  const k = new Kit(), skin = '#2c4a78'
  // The stalk narrows upwards, then two swept flukes spread and droop, thin at the tips, with a notch between them.
  const stalk = [[-1.3, 0.62, 0.5], [-0.5, 0.42, 0.34], [0.3, 0.24, 0.22], [0.95, 0.17, 0.13], [1.3, 0.24, 0.08]]
  const pos: number[] = [], quad = (a: number[], b: number[], c: number[], d: number[]) => pos.push(...a, ...b, ...c, ...a, ...c, ...d)
  const ring = ([y, w, d]: number[], j: number) => { const a = (j / 14) * 6.283; return [Math.cos(a) * w, y, Math.sin(a) * d] }
  for (let i = 0; i + 1 < stalk.length; i++) for (let j = 0; j < 14; j++) quad(ring(stalk[i], j), ring(stalk[i], j + 1), ring(stalk[i + 1], j + 1), ring(stalk[i + 1], j))
  k.add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), skin)
  const fin: number[] = [], pale: number[] = [], N = 12
  const low = (t: number) => [t * 1.75, 1.02 + 0.62 * Math.sin(t * 2.2) - 0.18 * t, 0.1 * t], high = (t: number) => { const l = low(t); return [l[0], l[1] + (0.26 + 0.42 * Math.sin(t * 2.4)) * Math.pow(1 - t, 0.55), l[2]] }
  for (const s of [-1, 1]) for (let i = 0; i < N; i++) for (const face of [-1, 1]) {
    const p = (v: number[], t: number, thick: number) => [v[0] * s, v[1], v[2] + face * thick * (1 - t)], t = i / N, u = (i + 1) / N
    const mid = (q: number) => { const l = low(q), h = high(q); return [l[0], (l[1] + h[1]) / 2, l[2]] }
    const out = face > 0 ? pale : fin
    out.push(...p(low(t), t, 0.02), ...p(low(u), u, 0.02), ...p(mid(u), u, 0.1), ...p(low(t), t, 0.02), ...p(mid(u), u, 0.1), ...p(mid(t), t, 0.1))
    out.push(...p(mid(t), t, 0.1), ...p(mid(u), u, 0.1), ...p(high(u), u, 0.02), ...p(mid(t), t, 0.1), ...p(high(u), u, 0.02), ...p(high(t), t, 0.02))
  }
  k.add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(fin, 3)), skin)
  k.add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pale, 3)), '#4a6c9c')
  return k.build()
}
