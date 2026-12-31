import { useEffect, useRef } from 'react'
import { flushSync } from 'react-dom'
import { allNews, loadDb, peekDb, storyHref } from '../lib/data'
import { pageTitle } from '../lib/meta'
import { getPlace, onNavigate, parse, places, setPlace } from '../lib/router'
import { ScrollTrigger, gsap, jumpTo, pauseScroll, scrollTo } from '../lib/motion'
import { settle, unfold } from '../world/opening'
import { reducedMotion, world } from '../world/state'

const STRIPS = 5
/** Changing language has its own cloth: the sun on white, or Brazil (伯) in its green and yellow. */
const flags = { ja: { color: '#ffffff', ink: '#c62f2c', kanji: '日' }, pt: { color: '#2b6353', ink: '#f4bf2f', kanji: '伯' } }

const setTitle = () => { const { path, lang } = getPlace(); const db = peekDb(lang); document.title = pageTitle(path, lang, db && allNews(db).find((n) => n.slug && storyHref(n) === path)?.title) }

/** Section being read, so that changing language keeps the reader's place. */
const reading = () => {
  if (scrollY < innerHeight * 0.5) return ''
  const past = [...document.querySelectorAll('main section[id]')].filter((s) => s.getBoundingClientRect().top < innerHeight * 0.5)
  return past.length ? `#${past.at(-1)!.id}` : ''
}

/** Changing pages means walking through a shop curtain: it drops, the world turns behind it, it parts. */
export function Passage() {
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = root.current!, strips = [...el.querySelectorAll<HTMLElement>('i')], kanji = el.querySelector<HTMLElement>('b')!
    let busy: gsap.core.Timeline | null = null, trip = 0
    const saved = new Map<string, number>()
    const key = (p = getPlace()) => p.lang + p.path

    const arrive = (to: ReturnType<typeof parse>, hash: string, y: number) => {
      flushSync(() => setPlace(to))
      settle()
      Object.assign(world, { scroll: places[to.path].angle, drag: 0, lift: 0, footer: 0 })
      unfold(0.45)
      setTitle()
      ScrollTrigger.refresh()
      const target = hash && document.getElementById(decodeURIComponent(hash.slice(1)))
      jumpTo(target ? target.getBoundingClientRect().top + scrollY - 80 : y)
      document.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true })
      document.fonts.ready.then(() => ScrollTrigger.refresh())
    }
    const clear = () => { busy?.kill(); busy = null; gsap.set(el, { visibility: 'hidden' }); pauseScroll(false) }

    onNavigate(async (href, push) => {
      const url = new URL(href, location.origin), to = parse(url.pathname), from = getPlace(), id = ++trip
      if (busy) clear()
      if (push) history.pushState(null, '', href)
      if (key(to) === key(from)) {
        dispatchEvent(new Event('hashchange'))
        scrollTo(url.hash ? url.hash : 0)
        return
      }
      const translating = to.path === from.path
      saved.set(key(from), scrollY)
      const y = push ? 0 : saved.get(key(to)) ?? 0, hash = url.hash || (translating && push ? reading() : '')
      const ready = loadDb(to.lang)
      const land = () => ready.then(() => { if (id === trip) arrive(to, hash, y); return id === trip }, () => { location.assign(href); return false })
      if (reducedMotion) { land(); return }

      const p = places[to.path], cloth = translating ? flags[to.lang] : { color: p.color, ink: /f4bf2f|f3b3c0/.test(p.color) ? '#16305c' : '#fff', kanji: p.kanji }
      el.style.setProperty('--cloth', cloth.color)
      el.style.setProperty('--ink', cloth.ink)
      kanji.textContent = cloth.kanji
      pauseScroll(true)
      gsap.set(strips, { clearProps: 'all' })
      const tl = busy = gsap.timeline({ onComplete: () => { gsap.set(el, { visibility: 'hidden' }); busy = null } })
      tl.set(el, { visibility: 'visible' })
        .fromTo(strips, { yPercent: -104 }, { yPercent: 0, duration: 0.46, ease: 'power3.out', stagger: { each: 0.045, from: 'center' } })
        .fromTo(kanji, { opacity: 0, scale: 0.86 }, { opacity: 1, scale: 1, duration: 0.3, ease: 'power2.out' }, '<0.25')
        .add(() => { tl.pause(); land().then((ok) => { if (ok) tl.resume() }) })
        .to({}, { duration: 0.32 })
        .add(() => pauseScroll(false))
        .to(kanji, { opacity: 0, scale: 1.25, duration: 0.3, ease: 'power2.in' })
        .to(strips, {
          x: (i) => `${(i - 2 || 0.4) * 38}vw`, rotate: (i) => (i - 2 || 0.4) * -9, yPercent: -34,
          duration: 0.8, ease: 'power2.in', stagger: { each: 0.05, from: 'center' },
        }, '<0.08')
    })
    // First load may be a deep link.
    setTitle()
    if (getPlace().path !== '/' || location.hash) requestAnimationFrame(() => arrive(getPlace(), location.hash, 0))
    return () => onNavigate(() => {})
  }, [])

  return <div ref={root} className="passage" aria-hidden="true">{Array.from({ length: STRIPS }, (_, i) => <i key={i} />)}<b lang="ja" /></div>
}
