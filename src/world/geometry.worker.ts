import { buildWorld, pack } from './geometry'

const { packed, transfer } = pack(buildWorld(self.name === 'lite'))
;(self as unknown as { postMessage(m: unknown, t: Transferable[]): void }).postMessage(packed, transfer)
