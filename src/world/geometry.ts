import * as THREE from 'three'
import { R, place } from './kit'
import { buildIslands, buildJapan, buildSaoPaulo, buildShip, buildWave, buildWhale } from './landmarks'

function buildBall() {
  const ball = new THREE.SphereGeometry(R, 220, 160).rotateX(Math.PI / 2)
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

export const buildWorld = () => ({ ball: buildBall(), sp: buildSaoPaulo(), jp: buildJapan(), ship: buildShip(), wave: buildWave(), isles: buildIslands(), whale: buildWhale() })
export type WorldGeometry = ReturnType<typeof buildWorld>

type Raw = { array: Float32Array | Uint16Array | Uint32Array; size: number }
export type Packed = Record<string, { index: Raw | null; attributes: Record<string, Raw> }>

export function pack(world: WorldGeometry) {
  const buffers = new Set<ArrayBuffer>()
  const raw = (a: { array: ArrayLike<number>; itemSize: number }): Raw => {
    const array = a.array as Raw['array']
    buffers.add(array.buffer as ArrayBuffer)
    return { array, size: a.itemSize }
  }
  const packed: Packed = {}
  for (const [name, g] of Object.entries(world)) {
    packed[name] = { index: g.index && raw(g.index), attributes: Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => [k, raw(a as THREE.BufferAttribute)])) }
  }
  return { packed, transfer: [...buffers] }
}
