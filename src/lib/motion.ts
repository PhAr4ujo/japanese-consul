import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import Lenis from 'lenis'
import { reducedMotion } from '../world/state'

gsap.registerPlugin(ScrollTrigger, useGSAP)

let lenis: Lenis | null = null
export function startScroll() {
  if (reducedMotion) return () => {}
  const l = (lenis = new Lenis({ lerp: 0.12 }))
  l.on('scroll', ScrollTrigger.update)
  const raf = (t: number) => l.raf(t * 1000)
  gsap.ticker.add(raf)
  gsap.ticker.lagSmoothing(0)
  return () => { gsap.ticker.remove(raf); l.destroy(); lenis = null }
}
export function scrollTo(target: number | string | HTMLElement, duration = 1.4) {
  const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target
  if (el === null) return
  if (lenis) lenis.scrollTo(el, { duration })
  else window.scrollTo({ top: typeof el === 'number' ? el : el.getBoundingClientRect().top + scrollY })
}
/** Instant move, used while the curtain hides the page. */
export function jumpTo(y: number) {
  lenis?.resize()
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true })
  else window.scrollTo(0, y)
}
export const pauseScroll = (stop: boolean) => (stop ? lenis?.stop() : lenis?.start())

export { gsap, ScrollTrigger, useGSAP }
