/** Mutable, frame-rate state shared by scroll, pointer and the 3D scene. Never causes a React render. */
export const world = {
  /** Journey angle set by scroll: 0 São Paulo, π Japan, 2π São Paulo again. */
  scroll: 0,
  /** Extra angle from dragging; springs back after release. */
  drag: 0,
  dragging: false,
  /** Opening spin, eased to 0 on load. */
  intro: 0,
  angle: 0,
  /** Framing of the current page; the footer eases it back to the whole planet (footer 0 to 1). */
  zoom: 1,
  viewLift: 0,
  footer: 0,
  hour: 12,
  pointer: { x: 0, y: 0 },
  gust: 0,
  /** Raises the planet when the footer panel covers the lower part of the screen (fraction of height). */
  lift: 0,
  bursts: [] as { x: number; y: number }[],
}
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches

/** Whether text over the sky should be light. */
export const isDark = (hour: number) => {
  const h = ((hour % 24) + 24) % 24
  return h < 6.3 || h > 17.2
}
