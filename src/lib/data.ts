import type { Lang } from './router'

export type Link = { title: string; href: string }
export type Slot = { from: string; to: string; note?: string; days?: number[] }
export type Counter = { id: string; name: string; booking: boolean; slots: Slot[]; bookingNote?: string; info: string; book?: { label: string; href: string } }
export type Service = {
  id: string; kanji: string; reading: string; title: string; summary: string
  counter: string; email: string; color: string; keywords: string; links: Link[]; guide: { label: string; href: string }
}
export type LifeEvent = {
  id: string; kanji: string; name: string; todoke: string; deadline: 'birth' | '3m' | null
  lead: string; warning?: string; docs: string[]; notes: string[]; links: Link[]
}
export type Grant = {
  id: string; name: string; ja: string; duration: string; monthly: string; needs: string[]; note: string; official: string
  window: { from: [number, number]; to: [number, number]; label: string; forecast: boolean }
}
/** A page of ours under /noticias. href is the official original. */
export type Story = {
  slug: string; date: string; title: string; href: string; place?: string; image?: string; ratio?: number
  lead: string; body: string[]; list?: string[]; photos: { src: string; caption: string; ratio?: number }[]; links?: Link[]
}
export type News = Story & { place: string; image: string; ratio: number }
/** Some notices only point to one of our guides. */
export type Notice = Story | { slug?: undefined; date: string; title: string; href: string }
export type Db = {
  meta: { source: string; capturedAt: string; notice: string }
  office: {
    name: string; nameJa: string; address: string[]; transit: string[]; parking: string
    phone: string; phoneHref: string; phoneHours: string; email: string; jurisdiction: string
    mapHref: string; mapPdf: string; entryPdf: string; bookingHref: string; japaneseSite: string
  }
  counters: Counter[]
  holidays: { date: string; name: string }[]
  alerts: { id: string; level: 'urgent' | 'info'; title: string; body: string; href: string }[]
  services: Service[]
  scholarships: { id: string; title: string; audience: string; detail: string; href: string }[]
  audiences: { id: string; label: string }[]
  news: News[]
  bulletins: Notice[]
  visa: {
    short: Link[]; work: Link[]; study: Link[]; holiday: Link[]; yonsei: Link[]; forms: Link[]
    family: { title: string; plain: string | null; certified: string }[]
    fees: { name: string; value: string }[]; feesNote: string
    evisa: string; exemptions: string; nomad: string; source: string; updated: string
  }
  passport: { form: string; photo: string; consent: string; fees: string; track: string; trackHelp: string; source: string; updated: string }
  records: { source: string; updated: string; events: LifeEvent[] }
  grants: { source: string; updated: string; common: string[]; items: Grant[] }
  culture: {
    source: string; updated: string; items: string[]; rules: string[]; hours: string; models: Link[]
    apc: { form: string; email: string; source: string; limit: string; areas: string[]; who: string; not: string }
  }
  sites: { title: string; items: (Link & { kanji: string; detail: string })[] }[]
  footer: { links: Link[]; social: Link[] }
}

export const storyHref = (n: Notice) => (n.slug ? `/noticias/${n.slug}` : n.href)
/** News and notices together, newest first. */
export const allNews = (db: Db): Notice[] => [...db.news, ...db.bulletins].sort((a, b) => b.date.localeCompare(a.date))

/** The only place that knows where data comes from. Point it at a real API later. */
const files = { pt: 'db.json', ja: 'db.ja.json' }
const loaded: Partial<Record<Lang, Db>> = {}
export async function loadDb(lang: Lang): Promise<Db> {
  if (loaded[lang]) return loaded[lang]
  // index.html already asked for the first language; use that answer once.
  const w = window as { __db?: { file: string; res: Promise<Response> } }
  const early = w.__db?.file === files[lang] ? w.__db.res : null
  delete w.__db
  const res = await (early ?? fetch(`${import.meta.env.BASE_URL}${files[lang]}`))
  if (!res.ok) throw new Error(`${files[lang]}: ${res.status}`)
  return (loaded[lang] = await res.json())
}
/** Data already loaded for a language; the curtain only opens once it is here. */
export const peekDb = (lang: Lang) => loaded[lang]
