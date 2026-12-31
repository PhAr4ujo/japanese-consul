import { Component, useCallback, useEffect, useState, type ReactNode } from 'react'
import { Canvas, advance } from '@react-three/fiber'
import { R } from './kit'
import { Scene } from './Scene'
import { opening } from './opening'
import { lite } from './preload'
import { getPlace } from '../lib/router'

class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? null : this.props.children }
}

/** Phones with 120 Hz screens would draw everything twice as often, for heat and battery but little visible gain. Draw every other time there. */
function useSteadyFrames(on: boolean) {
  useEffect(() => {
    if (!on) return
    let id = 0, last = 0
    const step = (now: number) => {
      id = requestAnimationFrame(step)
      if (now - last < 10.5) return
      last = now
      advance(now / 1000)
    }
    id = requestAnimationFrame(step)
    return () => cancelAnimationFrame(id)
  }, [on])
}

/** Fixed behind the page; it stops rendering while opaque sections cover it. If WebGL fails, the CSS sky remains. */
export default function WorldCanvas({ active }: { active: boolean }) {
  const [ready, setReady] = useState(false)
  const [prepared, setPrepared] = useState(false)
  const onPrepared = useCallback(() => setPrepared(true), [])
  const onReady = useCallback(() => { setReady(true); opening(getPlace().path === '/') }, [])
  useSteadyFrames(lite && active && prepared)
  return (
    <div className="world" data-ready={ready} aria-hidden="true">
      <Guard>
        <Canvas
          flat shadows="percentage" dpr={[1, lite ? 1.5 : 1.75]} frameloop={active && prepared && !lite ? 'always' : 'never'}
          gl={{ antialias: false, powerPreference: 'high-performance' }}
          camera={{ fov: 32, near: 1, far: 170, position: [0, R + 6, 28] }}
        >
          <Scene go={prepared} onPrepared={onPrepared} onReady={onReady} />
        </Canvas>
      </Guard>
    </div>
  )
}
