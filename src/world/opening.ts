import { gsap } from '../lib/motion'
import { isDark, reducedMotion, world } from './state'

/** The page of the pop-up book opens: everything near the viewer stands up, from the centre outwards. */
export function unfold(delay = 0, duration = 2.2) {
  if (reducedMotion) return
  world.unfold = 0
  gsap.to(world, { unfold: 1, duration, delay, ease: 'none', overwrite: 'auto' })
}

const land = () => unfold(0, 2.4)
let done = false
/** Runs when the 3D is really on screen, so slow devices do not miss it. */
export function opening(home: boolean) {
  if (done || reducedMotion) return
  done = true
  if (!home || scrollY > 50) { unfold(0.1); return }
  // Seen from above, the voyage runs from Japan, across the ocean, to São Paulo.
  world.intro = -Math.PI * 0.86
  world.angle = world.intro
  world.dive = 1
  gsap.to(world, { intro: 0, duration: 3, ease: 'power3.inOut' })
  gsap.to(world, { dive: 0, duration: 2.9, ease: 'power3.inOut' })
  gsap.delayedCall(1.45, land)
  gsap.delayedCall(4.1, () => {
    if (scrollY < 50 && isDark(world.hour)) [[0.3, 0.62], [0.72, 0.42], [0.52, 0.8]].forEach(([x, y], i) => gsap.delayedCall(i * 0.45, () => world.bursts.push({ x, y })))
  })
}

/** Leaving a page cancels whatever is left of the opening shot. */
export function settle() {
  gsap.killTweensOf(land)
  gsap.killTweensOf(world, 'intro,dive')
  Object.assign(world, { intro: 0, dive: 0 })
}
