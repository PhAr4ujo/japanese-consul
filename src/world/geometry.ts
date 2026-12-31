import * as THREE from 'three'
import { R, detail, place } from './kit'
import { buildCar, buildIslands, buildJapan, buildSaoPaulo, buildShip, buildAuto, buildWalker, buildWave, buildWhale } from './landmarks'
import { leafShapes } from './flora'

function buildBall() {
  const ball = new THREE.SphereGeometry(R, detail.lite ? 150 : 220, detail.lite ? 110 : 160).rotateX(Math.PI / 2)
  const p = ball.attributes.position, v = new THREE.Vector3(), at = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize()
    at.setFromMatrixPosition(place(Math.atan2(v.x, v.y), Math.asin(THREE.MathUtils.clamp(v.z, -1, 1))))
    v.multiplyScalar(at.length())
    p.setXYZ(i, v.x, v.y, v.z)
  }
  ball.computeVertexNormals()
  return ball
}

export const buildWorld = (lite = false) => {
  detail.lite = lite
  const sp = buildSaoPaulo(), jp = buildJapan()
  const leaves = (k: typeof sp) => (['bloom', 'leaf', 'blade'] as const).map((kind) => k.buildLeaves(kind, leafShapes[kind]()))
  const [spBloom, spLeaf, spBlade] = leaves(sp), [jpBloom, jpLeaf, jpBlade] = leaves(jp)
  return { ball: buildBall(), sp: sp.build(), jp: jp.build(), spBloom, spLeaf, spBlade, jpBloom, jpLeaf, jpBlade, auto: buildAuto('#c8322f'), taxi: buildAuto('#f4f1ea'), bus: buildAuto('#2a62a6', true), folk0: buildWalker(0), folk1: buildWalker(1), folk2: buildWalker(2), folk3: buildWalker(3), folk4: buildWalker(9), ship: buildShip(), wave: buildWave(), isles: buildIslands(), whale: buildWhale(), car: buildCar(0), nose: buildCar(1), tail: buildCar(-1) }
}
export type WorldGeometry = ReturnType<typeof buildWorld>

type Raw = { array: Float32Array | Uint16Array | Uint32Array; size: number; copies?: boolean }
export type Packed = Record<string, { index: Raw | null; attributes: Record<string, Raw> }>

export function pack(world: WorldGeometry) {
  const buffers = new Set<ArrayBuffer>()
  const raw = (a: { array: ArrayLike<number>; itemSize: number }): Raw => {
    const array = a.array as Raw['array']
    buffers.add(array.buffer as ArrayBuffer)
    return { array, size: a.itemSize, copies: a instanceof THREE.InstancedBufferAttribute }
  }
  const packed: Packed = {}
  for (const [name, g] of Object.entries(world)) {
    packed[name] = { index: g.index && raw(g.index), attributes: Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => [k, raw(a as THREE.BufferAttribute)])) }
  }
  return { packed, transfer: [...buffers] }
}
