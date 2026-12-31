import { useSyncExternalStore } from 'react'
import type { Lang } from './meta'
import { stories } from './stories'

export type { Lang }
export type Place = { kanji: string; color: string; angle: number; zoom: number; lift: number }

/** Every page is a place on the planet: angle along the journey, how close, and how high it sits. */
export const places: Record<string, Place> = {
  '/': { kanji: '帰', color: '#16305c', angle: 0, zoom: 1, lift: 0 },
  '/visto': { kanji: '旅', color: '#16305c', angle: Math.PI - 0.06, zoom: 1.06, lift: 0.12 },
  '/passaporte': { kanji: '証', color: '#2a62a6', angle: Math.PI / 2 - 0.03, zoom: 1.3, lift: 0.13 },
  '/registros': { kanji: '家', color: '#2b6353', angle: Math.PI - 0.24, zoom: 1.75, lift: 0.12 },
  '/bolsas': { kanji: '学', color: '#f4bf2f', angle: Math.PI + 0.17, zoom: 1.45, lift: 0.12 },
  '/cultura': { kanji: '縁', color: '#f3b3c0', angle: -0.3, zoom: 1.75, lift: 0.12 },
  '/noticias': { kanji: '便', color: '#2a62a6', angle: 0.02, zoom: 1.1, lift: 0.12 },
  ...Object.fromEntries(Object.entries(stories).map(([slug, place]) => [`/noticias/${slug}`, place])),
}

/** Japanese lives under /ja with the same paths; Portuguese has no prefix. */
export function parse(pathname: string): { path: string; lang: Lang } {
  const ja = /^\/ja(\/|$)/.test(pathname)
  const rest = (ja ? pathname.slice(3) : pathname).replace(/\/+$/, '') || '/'
  return { path: places[rest] ? rest : '/', lang: ja ? 'ja' : 'pt' }
}

type Current = ReturnType<typeof parse>
let current: Current = parse(location.pathname)
const mark = () => { document.documentElement.lang = current.lang === 'ja' ? 'ja' : 'pt-BR' }
mark()

const subs = new Set<() => void>()
export const setPlace = (p: Current) => { current = p; mark(); subs.forEach((s) => s()) }
export const getPlace = () => current
export const usePlace = () => useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb) }, getPlace)

/** Picks the text for the current language. Call it while rendering, never at module level. */
export const t = <T,>(pt: T, ja: T): T => (current.lang === 'ja' ? ja : pt)
export const localize = (href: string, lang = current.lang) => (lang === 'ja' ? `/ja${href}` : href)

type Go = (href: string, push: boolean) => void
let handler: Go = () => {}
export const onNavigate = (fn: Go) => { handler = fn }
/** Takes a full address, already localized. */
export const navigate = (href: string) => handler(href, true)
addEventListener('popstate', () => handler(location.pathname + location.hash, false))
history.scrollRestoration = 'manual'
