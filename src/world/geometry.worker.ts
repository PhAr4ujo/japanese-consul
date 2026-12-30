import { buildWorld, pack } from './geometry'

const { packed, transfer } = pack(buildWorld())
;(self as unknown as { postMessage(m: unknown, t: Transferable[]): void }).postMessage(packed, transfer)
