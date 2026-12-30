import { Color, MathUtils } from 'three'

type Key = { h: number; top: Color; mid: Color; low: Color; light: Color; sun: number; fill: number; night: number }
const k = (h: number, top: string, mid: string, low: string, light: string, sun: number, fill: number, night: number): Key =>
  ({ h, top: new Color(top), mid: new Color(mid), low: new Color(low), light: new Color(light), sun, fill, night })

const keys: Key[] = [
  k(0, '#0b1a3c', '#15305f', '#2f5a92', '#9db9f0', 1.1, 1.0, 1),
  k(4.6, '#0d1e44', '#1a3768', '#4a6b9c', '#9db9f0', 1.1, 1.0, 1),
  k(5.7, '#3f5f98', '#b48bab', '#f4b3a4', '#ffc2a8', 1.7, 1.3, 0.6),
  k(6.8, '#a5c8de', '#dbe6ea', '#fbdccb', '#ffe0c4', 2.3, 1.7, 0.08),
  k(9.5, '#8fc1e0', '#c5dfea', '#eef5f3', '#fff6e6', 2.6, 1.9, 0),
  k(15, '#8fc1e0', '#c5dfea', '#f1f4ec', '#fff3dc', 2.6, 1.9, 0),
  k(16.8, '#a3c3da', '#ecd9c6', '#f8c39a', '#ffd9a8', 2.5, 1.7, 0.05),
  k(17.9, '#3e5489', '#a56c8e', '#f0977a', '#ffab85', 1.9, 1.3, 0.55),
  k(19, '#142650', '#2b4880', '#756f9f', '#a9b8ec', 1.2, 1.05, 1),
  k(20.5, '#0b1a3c', '#15305f', '#2f5a92', '#9db9f0', 1.1, 1.0, 1),
  k(24, '#0b1a3c', '#15305f', '#2f5a92', '#9db9f0', 1.1, 1.0, 1),
]

export const sky = {
  top: new Color(), mid: new Color(), low: new Color(), light: new Color(),
  sun: 0, fill: 0, night: 0,
}

export function sampleSky(hour: number) {
  const h = MathUtils.euclideanModulo(hour, 24)
  let i = 0
  while (keys[i + 1].h < h) i++
  const a = keys[i], b = keys[i + 1]
  const t = (h - a.h) / (b.h - a.h)
  sky.top.lerpColors(a.top, b.top, t)
  sky.mid.lerpColors(a.mid, b.mid, t)
  sky.low.lerpColors(a.low, b.low, t)
  sky.light.lerpColors(a.light, b.light, t)
  sky.sun = MathUtils.lerp(a.sun, b.sun, t)
  sky.fill = MathUtils.lerp(a.fill, b.fill, t)
  sky.night = MathUtils.lerp(a.night, b.night, t)
  return sky
}
