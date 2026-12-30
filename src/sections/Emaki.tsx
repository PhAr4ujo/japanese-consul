import { t } from '../lib/router'
import { useRef, useState, type FocusEvent } from 'react'
import type { Db, News } from '../lib/data'
import { A } from '../ui/A'
import { formatDate } from '../lib/time'
import { ScrollTrigger, gsap, scrollTo, useGSAP } from '../lib/motion'

function Photo({ n }: { n: News }) {
  const [failed, setFailed] = useState(false)
  return (
    <span className="photo" style={{ aspectRatio: n.ratio }} data-failed={failed}>
      {!failed && <img src={n.image} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} />}
    </span>
  )
}

/** News on a painted handscroll: scrolling down unrolls it sideways. Touch screens simply swipe. */
export function Emaki({ db }: { db: Db }) {
  const root = useRef<HTMLElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const trigger = useRef<ScrollTrigger | null>(null)

  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add('(min-width: 900px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)', () => {
      const dist = () => track.current!.scrollWidth - innerWidth
      root.current!.dataset.pinned = 'true'
      const tween = gsap.fromTo(track.current, { x: 0 }, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: { trigger: root.current, pin: true, start: 'top top', end: () => `+=${dist()}`, scrub: true, invalidateOnRefresh: true },
      })
      gsap.fromTo('.roller', { '--turn': '0px' }, { '--turn': () => `${-dist() * 0.8}px`, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top top', end: () => `+=${dist()}`, scrub: true } })
      trigger.current = tween.scrollTrigger!
      return () => { trigger.current = null; delete root.current?.dataset.pinned }
    })
  }, { scope: root })

  // Keyboard: bring a focused story into view by moving the page, not the clipped track.
  const reveal = (e: FocusEvent<HTMLElement>) => {
    const st = trigger.current
    if (!st || !e.target.matches(':focus-visible')) return
    root.current!.scrollLeft = 0
    const b = e.target.getBoundingClientRect()
    if (b.left < 80 || b.right > innerWidth - 120) {
      const x = -Number(gsap.getProperty(track.current, 'x')) + b.left - innerWidth / 3
      scrollTo(gsap.utils.clamp(st.start, st.end, st.start + x), 0.6)
    }
  }

  return (
    <section ref={root} id="noticias" className="emaki" onFocus={reveal}>
      <div className="emaki-window" tabIndex={-1}>
        <div ref={track} className="emaki-track">
          <div className="emaki-open">
            <span className="tate" lang="ja" aria-hidden="true">便り</span>
            <h2>{t("Notícias", "新着情報")}</h2>
            <p>{t("Encontros entre o consulado e as comunidades do interior, da capital e do Japão.", "管轄地域の各地と日本を結ぶ、総領事館の活動をお伝えします。")}</p>
          </div>
          {db.news.map((n) => (
            <a key={n.href} className="story" href={n.href} target="_blank" rel="noopener">
              <Photo n={n} />
              <time dateTime={n.date}>{formatDate(n.date, { day: 'numeric', month: 'long' })}{t(', ', '　')}{n.place}</time>
              <h3>{n.title}</h3>
            </a>
          ))}
          <div className="bulletins">
            <h3>{t("Comunicados", "お知らせ")}</h3>
            <ul>{db.bulletins.map((b) => (
              <li key={b.href}><time dateTime={b.date}>{formatDate(b.date, { day: 'numeric', month: 'short' })}</time><A href={b.href}>{b.title}</A></li>
            ))}</ul>
          </div>
        </div>
      </div>
      <div className="roller" aria-hidden="true" />
    </section>
  )
}
