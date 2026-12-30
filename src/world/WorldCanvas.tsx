import { Component, useCallback, useState, type ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { R } from './kit'
import { Scene } from './Scene'

class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? null : this.props.children }
}

/** Fixed behind the page; it stops rendering while opaque sections cover it. If WebGL fails, the CSS sky remains. */
export default function WorldCanvas({ active }: { active: boolean }) {
  const [ready, setReady] = useState(false)
  const onReady = useCallback(() => setReady(true), [])
  return (
    <div className="world" data-ready={ready} aria-hidden="true">
      <Guard>
        <Canvas
          flat shadows="percentage" dpr={[1, 1.75]} frameloop={active ? 'always' : 'never'}
          gl={{ antialias: false, powerPreference: 'high-performance' }}
          camera={{ fov: 32, near: 1, far: 120, position: [0, R + 6, 28] }}
        >
          <Scene onReady={onReady} />
        </Canvas>
      </Guard>
    </div>
  )
}
