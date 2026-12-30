import type { Packed } from './geometry'

/** The planet is modelled in a background thread, so the page stays responsive meanwhile. Null means: build it here instead. */
export const packedWorld = new Promise<Packed | null>((resolve) => {
  try {
    const w = new Worker(new URL('./geometry.worker.ts', import.meta.url), { type: 'module' })
    w.onmessage = (e: MessageEvent<Packed>) => { resolve(e.data); w.terminate() }
    w.onerror = () => { resolve(null); w.terminate() }
  } catch { resolve(null) }
})
