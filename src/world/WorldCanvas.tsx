import { Component, useCallback, useState, type ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { R } from './kit'
import { Scene } from './Scene'
import { opening } from './opening'
import { getPlace } from '../lib/router'

class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? null : this.props.children }
}

/** Fixed behind the page; it stops rendering while opaque sections cover it. If WebGL fails, the CSS sky remains. */
export default function WorldCanvas({ active }: { active: boolean }) {
  const [ready, setReady] = useState(false)
  const [prepared, setPrepared] = useState(false)
  const onPrepared = useCallback(() => setPrepared(true), [])
  const onReady = useCallback(() => { setReady(true); opening(getPlace().path === '/') }, [])
  return (
    <div className="world" data-ready={ready} aria-hidden="true">
      <Guard>
        <Canvas
          flat shadows="percentage" dpr={[1, 1.75]} frameloop={active && prepared ? 'always' : 'never'}
          gl={{ antialias: false, powerPreference: 'high-performance' }}
          camera={{ fov: 32, near: 1, far: 170, position: [0, R + 6, 28] }}
        >
          <Scene go={prepared} onPrepared={onPrepared} onReady={onReady} />
        </Canvas>
      </Guard>
    </div>
  )
}
